// Runs the server the way a new user does: npx, from an empty folder, with an empty home and an
// empty npm cache, then asks it for a branch through the MCP client.
//
//   npm run check:npx -- github:kamalesansam/ifsc-mcp#<commit>
//
// It starts the server twice. The first start fetches the dataset. The second must find it kept.

import { mkdir, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const spec = process.argv[2] ?? "github:kamalesansam/ifsc-mcp";
/** The longest wait for one step. The whole check takes well under a minute when the network is well. */
const LIMIT_MS = 60_000;
const root = await mkdtemp(join(tmpdir(), "ifsc-npx-"));
const cwd = join(root, "empty");
const home = join(root, "home");
await Promise.all([cwd, home].map((dir) => mkdir(dir)));

async function start(): Promise<{ answered: number; branch: number; said: string }> {
  const began = performance.now();
  const seconds = (): number => Math.round((performance.now() - began) / 100) / 10;
  const transport = new StdioClientTransport({
    command: "npx",
    // npm 12 refuses packages from git unless the command line allows them.
    args: ["--yes", "--allow-git=root", spec],
    cwd,
    env: {
      PATH: process.env["PATH"] ?? "",
      HOME: home,
      npm_config_cache: join(root, "npm"),
      npm_config_update_notifier: "false",
    },
    stderr: "pipe",
  });
  let said = "";
  transport.stderr?.on("data", (bytes: Buffer) => (said += bytes.toString()));
  const client = new Client({ name: "ifsc-npx-check", version: "0.1.0" });
  try {
    await client.connect(transport, { timeout: LIMIT_MS });
    const answered = seconds();
    const { tools } = await client.listTools();
    if (tools.length !== 4) throw new Error(`Expected 4 tools, found ${tools.length}`);
    const reply = await client.callTool(
      { name: "lookup_ifsc", arguments: { ifsc: "HDFC0CAACOB" } },
      { timeout: LIMIT_MS },
    );
    const bank = (reply.structuredContent as { bank?: string } | undefined)?.bank;
    if (bank !== "Akhand Anand Co.op Bank")
      throw new Error(`Unexpected reply: ${JSON.stringify(reply)}`);
    return { answered, branch: seconds(), said };
  } catch (err) {
    console.error(said);
    throw err;
  } finally {
    await client.close();
  }
}

try {
  const first = await start();
  if (!first.said.includes("Fetching the IFSC dataset"))
    throw new Error("The first start did not fetch the dataset");
  const second = await start();
  if (second.said.includes("Fetching the IFSC dataset"))
    throw new Error("The second start fetched the dataset again");
  const left = await readdir(cwd);
  if (left.length > 0) throw new Error(`The folder is not empty any more: ${left.join(", ")}`);
  for (const [name, run] of Object.entries({ first, second }))
    console.log(
      `${name} start: connected after ${run.answered} s, first branch after ${run.branch} s`,
    );
} finally {
  await rm(root, { recursive: true, force: true });
}
