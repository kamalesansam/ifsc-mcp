// Plays a recorded JSON-RPC session to the real server, line by line over stdio, on the fixture
// dataset. No MCP client sits between, so a test sees exactly the bytes a client would parse.

import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { writeDataDir } from "./helpers.ts";

export interface Message {
  id?: number;
  [key: string]: unknown;
}

export interface Session {
  about: string;
  /** A notification has no reply. */
  exchanges: { send: Message; reply?: Message }[];
}

export const SESSIONS = new URL("sessions/", import.meta.url);

export const sessionNames = (): string[] =>
  readdirSync(SESSIONS)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.slice(0, -".json".length));

export const readSession = (name: string): Session =>
  JSON.parse(readFileSync(new URL(`${name}.json`, SESSIONS), "utf8")) as Session;

/** Sends every message of a session, one at a time, and returns it with the server's replies. */
export async function play(session: Session): Promise<Session> {
  const dir = mkdtempSync(join(tmpdir(), "ifsc-session-"));
  writeDataDir(dir);
  const server = spawn(process.execPath, ["src/server.ts"], {
    env: { ...process.env, IFSC_DATA_DIR: dir },
    stdio: ["pipe", "pipe", "inherit"],
    timeout: 20_000,
  });
  try {
    const lines = createInterface({ input: server.stdout })[Symbol.asyncIterator]();
    const exchanges: Session["exchanges"] = [];
    for (const { send } of session.exchanges) {
      server.stdin.write(`${JSON.stringify(send)}\n`);
      if (send.id === undefined) {
        exchanges.push({ send });
        continue;
      }
      const line = await lines.next();
      if (line.done) throw new Error(`The server stopped before it answered ${send.id}`);
      const reply = JSON.parse(line.value) as Message;
      if (reply.id !== send.id)
        throw new Error(`Expected the answer to ${send.id}, got ${line.value}`);
      exchanges.push({ send, reply });
    }
    return { about: session.about, exchanges };
  } finally {
    server.kill();
    rmSync(dir, { recursive: true, force: true });
  }
}
