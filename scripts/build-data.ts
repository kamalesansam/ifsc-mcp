// Downloads the pinned dataset release, checks both files against their SHA-256, checks every
// row, and writes the compact index and chunks to public/data, where the page and the server
// read them. Run: npm run data

import { mkdir, rm, writeFile } from "node:fs/promises";
import { makeIndex } from "./compact.ts";
import { loadRelease } from "./load.ts";
import { CHUNK_ROWS, readPin } from "./source.ts";

const OUT = "public/data";

const pin = await readPin();
const { banks } = await loadRelease(pin);
const { tag, published, url } = pin;
const { sha256 } = pin.assets.byBank;
const index = makeIndex({ tag, published, url, sha256 }, banks, CHUNK_ROWS);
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
  `wrote ${index.branches} branches of ${index.banks.length} banks in ${files} chunks and ${placeFiles} place files, release ${tag} (sha256 ${sha256.slice(0, 12)})`,
);
