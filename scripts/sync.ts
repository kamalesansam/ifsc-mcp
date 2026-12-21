// Keeps the pinned release up to date.
//
//   npm run sync                       look for a newer release; if there is one, check it, compare
//                                      it with the pin, write the report and move the pin
//   npm run sync -- compare A B        write the report for two releases, leaving the pin alone
//   npm run sync -- verify             rebuild every report in reports/ and fail on any difference

import { appendFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { diffReleases } from "./diff.ts";
import { fetchWithRetry } from "./download.ts";
import { DOWNLOADS, type LoadedRelease, loadRelease } from "./load.ts";
import { makeReport, type Report, reportMarkdown } from "./report.ts";
import { compareTags, type Pin, pinFromRelease, pinSchema, readPin, writePin } from "./source.ts";

const API = "https://api.github.com/repos/razorpay/ifsc/releases";
const REPORTS = "reports";

async function release(which: string): Promise<Pin> {
  const token = process.env["GITHUB_TOKEN"];
  const reply = await fetchWithRetry(
    `${API}/${which}`,
    {
      accept: "application/vnd.github+json",
      "user-agent": "ifsc-mcp-sync",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    (body) => JSON.parse(new TextDecoder().decode(body)) as unknown,
  );
  return pinFromRelease(reply);
}

async function build(from: Pin, to: Pin): Promise<Report> {
  const before = await loadRelease(from, DOWNLOADS);
  const after: LoadedRelease = await loadRelease(to, DOWNLOADS);
  return makeReport(before, after, diffReleases(before.banks, after.banks));
}

const asJson = (report: Report): string => `${JSON.stringify(report, null, 1)}\n`;

async function save(report: Report): Promise<void> {
  await mkdir(REPORTS, { recursive: true });
  await writeFile(`${REPORTS}/${report.to.tag}.json`, asJson(report));
  await writeFile(`${REPORTS}/${report.to.tag}.md`, reportMarkdown(report));
}

const summary = ({ from, to, diff }: Report): string =>
  `${from.tag} to ${to.tag}: ${diff.added.length} added, ${diff.removed.length} removed, ${diff.changed} changed, ${diff.after} branches`;

/** Hands values to the next steps of the workflow. */
async function output(values: Record<string, string>): Promise<void> {
  const file = process.env["GITHUB_OUTPUT"];
  if (!file) return;
  await appendFile(
    file,
    Object.entries(values)
      .map(([k, v]) => `${k}=${v}\n`)
      .join(""),
  );
}

async function update(): Promise<void> {
  const pin = await readPin();
  const newest = await release("latest");
  if (compareTags(newest.tag, pin.tag) <= 0) {
    const replaced =
      newest.assets.byBank.sha256 !== pin.assets.byBank.sha256 ||
      newest.assets.list.sha256 !== pin.assets.list.sha256;
    if (newest.tag === pin.tag && replaced)
      throw new Error(`The files of ${pin.tag} were replaced upstream after they were pinned`);
    console.log(`${pin.tag} is pinned and the newest release is ${newest.tag}. Nothing to do.`);
    await output({ changed: "false" });
    return;
  }
  const report = await build(pin, newest);
  await save(report);
  await writePin(newest);
  console.log(summary(report));
  await output({ changed: "true", tag: newest.tag });
}

async function compare(from: string | undefined, to: string | undefined): Promise<void> {
  if (!from || !to) throw new Error("compare needs two release tags");
  const report = await build(await release(`tags/${from}`), await release(`tags/${to}`));
  await save(report);
  console.log(summary(report));
}

async function verify(): Promise<void> {
  const files = (await readdir(REPORTS)).filter((f) => f.endsWith(".json"));
  if (files.length === 0) throw new Error(`No reports in ${REPORTS}`);
  for (const name of files) {
    const path = `${REPORTS}/${name}`;
    const kept = await readFile(path, "utf8");
    const { from, to } = JSON.parse(kept) as Report;
    const report = await build(pinSchema.parse(from), pinSchema.parse(to));
    const markdown = await readFile(path.replace(/json$/, "md"), "utf8");
    if (asJson(report) !== kept || reportMarkdown(report) !== markdown)
      throw new Error(`${path} is not what its two releases give`);
    console.log(`${summary(report)}. Matches ${path}`);
  }
}

const [command, ...args] = process.argv.slice(2);
if (command === undefined) await update();
else if (command === "compare") await compare(args[0], args[1]);
else if (command === "verify") await verify();
else throw new Error(`Unknown command ${command}`);
