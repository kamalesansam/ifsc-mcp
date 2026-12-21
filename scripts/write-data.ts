// Writes the index, the chunks and the place files of checked banks to a folder.

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { DatasetIndex } from "../src/core/dataset.ts";
import { type CompactBank, makeIndex } from "./compact.ts";

/** Writes the index last, so a folder that has one is complete. */
export async function writeData(
  dir: string,
  release: DatasetIndex["release"],
  banks: CompactBank[],
  chunkRows: number,
): Promise<DatasetIndex> {
  const index = makeIndex(release, banks, chunkRows);
  for (const bank of banks) {
    const folder = join(dir, bank.entry.code);
    await mkdir(folder, { recursive: true });
    await Promise.all([
      ...bank.chunks.map((chunk, n) =>
        writeFile(join(folder, `${n}.json`), JSON.stringify(chunk)),
      ),
      ...bank.places.map((file, n) =>
        writeFile(join(folder, `state-${n}.json`), JSON.stringify(file)),
      ),
    ]);
  }
  await writeFile(join(dir, "index.json"), JSON.stringify(index));
  return index;
}
