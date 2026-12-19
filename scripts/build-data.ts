// Downloads the pinned dataset release, checks both files against their SHA-256, checks every
// row, and writes the compact index and chunks to public/data, where the page and the server
// read them. Run: npm run data

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import {
  type CompactBank,
  compactBank,
  expandList,
  makeIndex,
  reconcile,
  type UpstreamBranch,
} from "./compact.ts";
import { ASSETS, CHUNK_ROWS, RELEASE } from "./source.ts";
import { readTar } from "./tar.ts";

const CACHE = "data/cache";
const OUT = "public/data";

async function download(name: string, asset: { url: string; sha256: string }): Promise<Uint8Array> {
  const path = `${CACHE}/${RELEASE.tag}-${name}`;
  let bytes: Uint8Array | undefined = existsSync(path)
    ? new Uint8Array(await readFile(path))
    : undefined;
  for (let attempt = 1; bytes === undefined; attempt++) {
    try {
      const res = await fetch(asset.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      bytes = new Uint8Array(await res.arrayBuffer());
      await mkdir(CACHE, { recursive: true });
      await writeFile(path, bytes);
    } catch (err) {
      if (attempt === 4) throw new Error(`Could not download ${asset.url}: ${String(err)}`);
      const wait = 2 ** attempt * 1000;
      console.warn(`download of ${name} failed (${String(err)}), trying again in ${wait / 1000} s`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== asset.sha256)
    throw new Error(`${name}: SHA-256 is ${digest}, expected ${asset.sha256}`);
  return bytes;
}

const archive = gunzipSync(await download("by-bank.tar.gz", ASSETS.byBank));
const list = JSON.parse(
  new TextDecoder().decode(await download("IFSC.json", ASSETS.list)),
) as Record<string, (string | number)[]>;

const banks: CompactBank[] = [];
for (const entry of readTar(archive)) {
  const match = /(?:^|\/)([A-Z]{4})\.json$/.exec(entry.name);
  if (!match?.[1]) continue;
  const file = JSON.parse(new TextDecoder().decode(entry.data)) as Record<string, UpstreamBranch>;
  banks.push(compactBank(match[1], file, CHUNK_ROWS));
}
reconcile(banks, expandList(list));

const index = makeIndex({ ...RELEASE, sha256: ASSETS.byBank.sha256 }, banks, CHUNK_ROWS);
await rm(OUT, { recursive: true, force: true });
for (const bank of banks) {
  await mkdir(`${OUT}/${bank.entry.code}`, { recursive: true });
  await Promise.all([
    ...bank.chunks.map((chunk, n) =>
      writeFile(`${OUT}/${bank.entry.code}/${n}.json`, JSON.stringify(chunk)),
    ),
    ...bank.places.map((file, n) =>
      writeFile(`${OUT}/${bank.entry.code}/state-${n}.json`, JSON.stringify(file)),
    ),
  ]);
}
await writeFile(`${OUT}/index.json`, JSON.stringify(index));
const files = banks.reduce((n, b) => n + b.chunks.length, 0);
const placeFiles = banks.reduce((n, b) => n + b.places.length, 0);
console.log(
  `wrote ${index.branches} branches of ${index.banks.length} banks in ${files} chunks and ${placeFiles} place files, release ${RELEASE.tag} (sha256 ${ASSETS.byBank.sha256.slice(0, 12)})`,
);
