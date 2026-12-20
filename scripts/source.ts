// The dataset release this build reads: a pin of two files by SHA-256, kept in release.json so
// the sync can move it. A new release is always a reviewed change to that file.

import { readFile, writeFile } from "node:fs/promises";
import * as z from "zod";

const PIN_FILE = new URL("release.json", import.meta.url);

/** Rows per chunk file. A lookup reads the index and one chunk. */
export const CHUNK_ROWS = 500;

const asset = z.strictObject({
  url: z.url({ protocol: /^https$/, hostname: /^github\.com$/ }),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  bytes: z.int().positive(),
});

/** Digits and dots only, because the tag also names a branch and files. */
const tag = z.string().regex(/^v\d+(\.\d+)+$/);

export const pinSchema = z.strictObject({
  tag,
  published: z.iso.date(),
  url: z.url(),
  assets: z.strictObject({ byBank: asset, list: asset }),
});

export type Asset = z.infer<typeof asset>;
export type Pin = z.infer<typeof pinSchema>;

export async function readPin(): Promise<Pin> {
  return pinSchema.parse(JSON.parse(await readFile(PIN_FILE, "utf8")));
}

export async function writePin(pin: Pin): Promise<void> {
  await writeFile(PIN_FILE, `${JSON.stringify(pin, null, 2)}\n`);
}

// The part of GitHub's release reply the pin needs.
const releaseReply = z.object({
  tag_name: tag,
  published_at: z.iso.datetime(),
  html_url: z.url(),
  draft: z.boolean(),
  prerelease: z.boolean(),
  assets: z.array(
    z.object({
      name: z.string(),
      size: z.number(),
      state: z.string(),
      digest: z.string().nullish(),
      browser_download_url: z.string(),
    }),
  ),
});

/** Turns GitHub's description of a release into a pin. Throws when a file or its digest is missing. */
export function pinFromRelease(reply: unknown): Pin {
  const release = releaseReply.parse(reply);
  if (release.draft || release.prerelease)
    throw new Error(`${release.tag_name} is a draft or a prerelease`);
  const pick = (name: string): Asset => {
    const found = release.assets.find((a) => a.name === name);
    if (!found) throw new Error(`${release.tag_name} has no file called ${name}`);
    if (found.state !== "uploaded")
      throw new Error(`${release.tag_name}: ${name} is still ${found.state}`);
    if (!found.digest?.startsWith("sha256:"))
      throw new Error(`${release.tag_name}: GitHub reports no SHA-256 for ${name}`);
    return {
      url: found.browser_download_url,
      sha256: found.digest.slice("sha256:".length),
      bytes: found.size,
    };
  };
  return pinSchema.parse({
    tag: release.tag_name,
    published: release.published_at.slice(0, 10),
    url: release.html_url,
    assets: { byBank: pick("by-bank.tar.gz"), list: pick("IFSC.json") },
  });
}

/** Orders tags by their numbers, so v2.0.9 comes before v2.0.10 and v2.0.47 before v2.0.47.1. */
export function compareTags(a: string, b: string): number {
  const parts = (t: string): number[] => t.slice(1).split(".").map(Number);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? -1) - (y[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
}
