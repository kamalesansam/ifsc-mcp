import { createHash } from "node:crypto";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAsset, fetchWithRetry } from "../scripts/download.ts";

const URL_ = "https://github.com/razorpay/ifsc/releases/download/v2.0.62/IFSC.json";

/** Answers each call with the next reply, and records the waits between them. */
function server(...replies: (Response | Error)[]) {
  const waits: number[] = [];
  let calls = 0;
  return {
    waits,
    calls: () => calls,
    options: {
      fetch: async () => {
        const reply = replies[calls++];
        if (reply === undefined) throw new Error("more calls than replies");
        if (reply instanceof Error) throw reply;
        return reply;
      },
      sleep: async (ms: number) => {
        waits.push(ms);
      },
    },
  };
}
const text = (b: Uint8Array): string => new TextDecoder().decode(b);

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchWithRetry", () => {
  it("tries again after a dropped connection and a 503, waiting longer each time", async () => {
    const s = server(
      new TypeError("fetch failed"),
      new Response("", { status: 503 }),
      new Response("ok"),
    );
    await expect(fetchWithRetry(URL_, {}, text, s.options)).resolves.toBe("ok");
    expect(s.waits).toEqual([2000, 4000]);
  });

  it("waits as long as the server asks, up to a minute", async () => {
    const busy = (after: string): Response =>
      new Response("", { status: 429, headers: { "retry-after": after } });
    const s = server(busy("7"), busy("3600"), new Response("ok"));
    await fetchWithRetry(URL_, {}, text, s.options);
    expect(s.waits).toEqual([7000, 60_000]);
  });

  it("does not repeat a request that cannot succeed", async () => {
    const s = server(new Response("", { status: 404 }));
    await expect(fetchWithRetry(URL_, {}, text, s.options)).rejects.toThrow(/HTTP 404/);
    expect(s.calls()).toBe(1);
  });

  it("gives up after the last try and says why", async () => {
    const down = (): Response => new Response("", { status: 500 });
    const s = server(down(), down(), down());
    await expect(fetchWithRetry(URL_, {}, text, { ...s.options, attempts: 3 })).rejects.toThrow(
      /try 3 of 3\): HTTP 500/,
    );
    expect(s.waits).toHaveLength(2);
  });
});

describe("fetchAsset", () => {
  const body = "the whole file";
  const asset = {
    url: URL_,
    sha256: createHash("sha256").update(body).digest("hex"),
    bytes: body.length,
  };
  const folder = (): Promise<string> => mkdtemp(join(tmpdir(), "ifsc-cache-"));

  it("downloads a damaged file again, and keeps only the good copy", async () => {
    const cache = await folder();
    const s = server(new Response("the who"), new Response(body));
    expect(text(await fetchAsset(asset, cache, s.options))).toBe(body);
    expect(await readFile(join(cache, asset.sha256), "utf8")).toBe(body);
    await fetchAsset(asset, cache, s.options);
    expect(s.calls()).toBe(2);
  });

  it("replaces a cached copy that no longer matches", async () => {
    const cache = await folder();
    await writeFile(join(cache, asset.sha256), "cut sho");
    const s = server(new Response(body));
    expect(text(await fetchAsset(asset, cache, s.options))).toBe(body);
  });

  it("fails when the file never matches its digest", async () => {
    const s = server(new Response("x"), new Response("x"));
    await expect(fetchAsset(asset, await folder(), { ...s.options, attempts: 2 })).rejects.toThrow(
      /SHA-256 is/,
    );
  });
});
