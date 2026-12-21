// Fetching with retries. Failures that can pass (no connection, a timeout, 408, 429, 5xx, a file
// that arrives damaged) are tried again with growing waits; a 404 is not.

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Asset } from "./source.ts";

export interface RetryOptions {
  attempts?: number;
  fetch?: typeof globalThis.fetch;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
}

/** An answer that trying again will not change. */
class Final extends Error {}

const passing = (status: number): boolean => status === 408 || status === 429 || status >= 500;

/** The longest wait between two tries, whatever the server asks for. */
const MAX_WAIT_MS = 60_000;

/** Fetches a URL and hands the body to `check`, which may throw to have the file fetched again. */
export async function fetchWithRetry<T>(
  url: string,
  headers: Record<string, string>,
  check: (body: Uint8Array) => T,
  options: RetryOptions = {},
): Promise<T> {
  const {
    attempts = 5,
    fetch = globalThis.fetch,
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    timeoutMs = 120_000,
  } = options;
  for (let attempt = 1; ; attempt++) {
    let wait = 2 ** attempt * 1000;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) {
        if (!passing(res.status)) throw new Final(`HTTP ${res.status}`);
        const asked = Number(res.headers.get("retry-after")) * 1000;
        if (asked > 0) wait = asked;
        throw new Error(`HTTP ${res.status}`);
      }
      return check(new Uint8Array(await res.arrayBuffer()));
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      if (err instanceof Final || attempt >= attempts)
        throw new Error(`Could not fetch ${url} (try ${attempt} of ${attempts}): ${reason}`, {
          cause: err,
        });
      wait = Math.min(wait, MAX_WAIT_MS);
      console.warn(`${url}: ${reason}. Trying again in ${wait / 1000} s`);
      await sleep(wait);
    }
  }
}

function assertDigest(bytes: Uint8Array, asset: Asset): void {
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== asset.sha256) throw new Error(`SHA-256 is ${digest}, expected ${asset.sha256}`);
}

/** The asset's bytes, from the cache when its copy still matches the digest, else downloaded. */
export async function fetchAsset(
  asset: Asset,
  cacheDir: string,
  options: RetryOptions = {},
): Promise<Uint8Array> {
  const path = join(cacheDir, asset.sha256);
  try {
    const cached = new Uint8Array(await readFile(path));
    assertDigest(cached, asset);
    return cached;
  } catch {
    // Nothing cached, or a damaged copy: download it.
  }
  const bytes = await fetchWithRetry(
    asset.url,
    {},
    (body) => {
      assertDigest(body, asset);
      return body;
    },
    options,
  );
  await mkdir(cacheDir, { recursive: true });
  // A name of its own, so two downloads at once never write the same file.
  const part = `${path}.${randomUUID()}.part`;
  await writeFile(part, bytes);
  await rename(part, path);
  return bytes;
}
