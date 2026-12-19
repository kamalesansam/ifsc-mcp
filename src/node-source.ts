// The dataset read from disk, for the server and the tests.

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Chunk, DatasetIndex, DataSource, PlaceFile } from "./core/dataset.ts";

export function fileSource(dir: string): DataSource {
  let index: Promise<DatasetIndex> | undefined;
  const chunks = new Map<string, Promise<Chunk>>();
  const read = async <T>(path: string): Promise<T> =>
    JSON.parse(await readFile(join(dir, path), "utf8")) as T;
  return {
    index: () => (index ??= read<DatasetIndex>("index.json")),
    chunk: (bank, n) => {
      const key = `${bank}/${n}`;
      let c = chunks.get(key);
      if (!c) {
        c = read<Chunk>(`${key}.json`);
        chunks.set(key, c);
      }
      return c;
    },
    places: (bank, state) => read<PlaceFile>(`${bank}/state-${state}.json`),
  };
}
