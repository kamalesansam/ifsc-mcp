// Reads one pinned release from download to checked banks. The dataset build and the sync both
// go through here, so a release the sync proposes has passed every check the build makes.

import { gunzipSync } from "node:zlib";
import { type CompactBank, compactBank, expandList, reconcile } from "./compact.ts";
import { fetchAsset, type RetryOptions } from "./download.ts";
import { checkBankFile, unknownFields } from "./schema.ts";
import { CHUNK_ROWS, type Pin } from "./source.ts";
import { readTar } from "./tar.ts";

/** Where the scripts of this repo keep downloads. An installed server keeps them in the user's cache. */
export const DOWNLOADS = "data/cache";

export interface LoadedRelease {
  pin: Pin;
  banks: CompactBank[];
  /** Fields the release carries that the schema does not know. */
  newFields: string[];
}

export async function loadRelease(
  pin: Pin,
  downloads: string,
  options: RetryOptions = {},
): Promise<LoadedRelease> {
  const archive = gunzipSync(await fetchAsset(pin.assets.byBank, downloads, options));
  const list = JSON.parse(
    new TextDecoder().decode(await fetchAsset(pin.assets.list, downloads, options)),
  ) as Record<string, (string | number)[]>;
  const banks: CompactBank[] = [];
  const newFields = new Set<string>();
  for (const entry of readTar(archive)) {
    const code = /(?:^|\/)([A-Z]{4})\.json$/.exec(entry.name)?.[1];
    if (!code) continue;
    const file = checkBankFile(code, JSON.parse(new TextDecoder().decode(entry.data)));
    for (const name of unknownFields(file)) newFields.add(name);
    banks.push(compactBank(code, file, CHUNK_ROWS));
  }
  reconcile(banks, expandList(list));
  return { pin, banks, newFields: [...newFields].toSorted() };
}
