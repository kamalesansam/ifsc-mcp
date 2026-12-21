// Downloads the pinned dataset release, checks both files against their SHA-256, checks every
// row, and writes the compact index and chunks to public/data, where the page reads them.
// Run: npm run data

import { rm } from "node:fs/promises";
import { DOWNLOADS, loadRelease } from "./load.ts";
import { CHUNK_ROWS, readPin } from "./source.ts";
import { writeData } from "./write-data.ts";

const OUT = "public/data";

const pin = await readPin();
const { banks } = await loadRelease(pin, DOWNLOADS);
const { tag, published, url } = pin;
const { sha256 } = pin.assets.byBank;
await rm(OUT, { recursive: true, force: true });
const index = await writeData(OUT, { tag, published, url, sha256 }, banks, CHUNK_ROWS);
const files = banks.reduce((n, b) => n + b.chunks.length, 0);
const placeFiles = banks.reduce((n, b) => n + b.places.length, 0);
console.log(
  `wrote ${index.branches} branches of ${index.banks.length} banks in ${files} chunks and ${placeFiles} place files, release ${tag} (sha256 ${sha256.slice(0, 12)})`,
);
