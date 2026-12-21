import { createHash } from "node:crypto";
import { mkdtemp, readdir, readFile, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Pin, readPin } from "../scripts/source.ts";
import { findBranch } from "../src/core/dataset.ts";
import { fileSource } from "../src/node-source.ts";
import { cacheRoot, ensureData, folderFor, LAYOUT, lazySource } from "../src/user-data.ts";
import { fixture, memorySource, tar } from "./helpers.ts";

const archive = gzipSync(
  tar(
    Object.entries(fixture).map(([code, file]) => [`by-bank/${code}.json`, JSON.stringify(file)]),
  ),
);
const list = Buffer.from(
  JSON.stringify(
    Object.fromEntries(
      Object.entries(fixture).map(([code, file]) => [
        code,
        Object.keys(file).map((ifsc) => ifsc.slice(5)),
      ]),
    ),
  ),
);
const sha = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");

/** The real pin, pointed at a release made of the fixture. */
async function fixturePin(): Promise<Pin> {
  const pin = await readPin();
  return {
    ...pin,
    assets: {
      byBank: { ...pin.assets.byBank, sha256: sha(archive), bytes: archive.length },
      list: { ...pin.assets.list, sha256: sha(list), bytes: list.length },
    },
  };
}

function github(): { calls: string[]; fetch: typeof globalThis.fetch } {
  const calls: string[] = [];
  return {
    calls,
    fetch: async (input) => {
      const url = String(input);
      calls.push(url);
      return new Response(url.endsWith(".tar.gz") ? archive : list);
    },
  };
}

let root: string;
let pin: Pin;
const said: string[] = [];
const log = (line: string): void => void said.push(line);

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "ifsc-cache-"));
  pin = await fixturePin();
  said.length = 0;
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("ensureData", () => {
  it("fetches the release once, and answers from the kept folder after that", async () => {
    const { calls, fetch } = github();
    const dir = await ensureData(root, pin, log, { fetch });
    expect(calls).toHaveLength(2);
    expect(said[0]).toContain(pin.tag);
    expect(await findBranch(fileSource(dir), "HDFC", "CAACOB")).toMatchObject({
      bank: "Akhand Anand Co.op Bank",
    });
    expect(await ensureData(root, pin, log, { fetch })).toBe(dir);
    expect(calls).toHaveLength(2);
    expect(await readdir(join(root, "downloads"))).toEqual([]);
  });

  it("lets two servers that start together end with one good folder", async () => {
    const { fetch } = github();
    const [a, b] = await Promise.all([
      ensureData(root, pin, log, { fetch }),
      ensureData(root, pin, log, { fetch }),
    ]);
    expect(a).toBe(b);
    expect((await readdir(root)).toSorted()).toEqual(["downloads", folderFor(pin)]);
  });

  it("keeps nothing when the files are not the pinned ones", async () => {
    const fetch = async (): Promise<Response> => new Response("something else");
    const options = { fetch, attempts: 2, sleep: async (): Promise<void> => {} };
    await expect(ensureData(root, pin, log, options)).rejects.toThrow(/SHA-256/);
    await expect(stat(join(root, folderFor(pin)))).rejects.toThrow(/ENOENT/);
  });

  // A server reads folders written by older versions, so a new layout needs a new folder name.
  it("writes the files that LAYOUT stands for", async () => {
    const dir = await ensureData(root, pin, log, { fetch: github().fetch });
    const hash = createHash("sha256");
    const files = (await readdir(dir, { recursive: true })).filter((f) => f.endsWith(".json"));
    for (const file of files.toSorted()) {
      const body = await readFile(join(dir, file), "utf8");
      // Compression differs between Node versions, and the archive's digest with it.
      hash.update(`${file}\n${body.replaceAll(sha(archive), "archive")}\n`);
    }
    const known: Record<number, string> = { 1: "18581ce22f090f35" };
    expect(hash.digest("hex").slice(0, 16), "The layout changed: raise LAYOUT").toBe(known[LAYOUT]);
  });
});

describe("cacheRoot", () => {
  it.each([
    [{ XDG_CACHE_HOME: "/x" }, "darwin", "/x/ifsc-mcp"],
    [{ XDG_CACHE_HOME: "relative" }, "linux", "/home/a/.cache/ifsc-mcp"],
    [{}, "linux", "/home/a/.cache/ifsc-mcp"],
    [{}, "darwin", "/home/a/Library/Caches/ifsc-mcp"],
  ] as const)("reads %j on %s as %s", (env, platform, expected) => {
    expect(cacheRoot(env, platform, "/home/a")).toBe(expected);
  });
});

describe("lazySource", () => {
  it("opens once for calls made together", async () => {
    const open = vi.fn(async () => memorySource());
    const source = lazySource(open);
    await Promise.all([source.index(), source.chunk("SBIN", 0), source.places("SBIN", 0)]);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("tries again on the next call after a failure", async () => {
    const open = vi
      .fn(async () => memorySource())
      .mockRejectedValueOnce(new Error("no connection"));
    const source = lazySource(open);
    await expect(source.index()).rejects.toThrow("no connection");
    await expect(source.index()).resolves.toMatchObject({ release: { tag: "v2.0.62" } });
  });
});
