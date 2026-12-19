// The dataset fetched from the site, one file per request, with a sentence after 8 s and a
// clean failure the page can offer to retry.

import type { Chunk, DatasetIndex, DataSource, PlaceFile } from "./core/dataset.ts";

export function siteSource(base: string, onSlow: () => void): DataSource {
  let index: Promise<DatasetIndex> | undefined;
  const chunks = new Map<string, Promise<Chunk>>();
  const places = new Map<string, Promise<PlaceFile>>();
  const get = async <T>(path: string): Promise<T> => {
    const timer = setTimeout(onSlow, 8000);
    try {
      const res = await fetch(`${base}${path}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
      return (await res.json()) as T;
    } finally {
      clearTimeout(timer);
    }
  };
  // A failed request is forgotten, so "Try again" asks again.
  const remember = <T>(
    map: Map<string, Promise<T>>,
    key: string,
    load: () => Promise<T>,
  ): Promise<T> => {
    let p = map.get(key);
    if (!p) {
      p = load();
      p.catch(() => map.delete(key));
      map.set(key, p);
    }
    return p;
  };
  return {
    index: () => {
      if (!index) {
        index = get<DatasetIndex>("index.json");
        index.catch(() => {
          index = undefined;
        });
      }
      return index;
    },
    chunk: (bank, n) => remember(chunks, `${bank}/${n}`, () => get<Chunk>(`${bank}/${n}.json`)),
    places: (bank, state) =>
      remember(places, `${bank}/${state}`, () => get<PlaceFile>(`${bank}/state-${state}.json`)),
  };
}
