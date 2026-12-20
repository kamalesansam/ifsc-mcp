import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compactBank, makeIndex, type CompactBank } from "../scripts/compact.ts";
import type { UpstreamBranch } from "../scripts/schema.ts";
import type { DatasetIndex, DataSource } from "../src/core/dataset.ts";

// Real rows from release v2.0.62 (MIT): three State Bank of India branches, one with a phone
// number written as a number, two HDFC Bank branches, a co-operative bank that uses an HDFC code,
// and a bank whose rows carry no name.
export const fixture = JSON.parse(
  readFileSync(new URL("fixtures/by-bank.json", import.meta.url), "utf8"),
) as Record<string, Record<string, UpstreamBranch>>;

export const release = {
  tag: "v2.0.62",
  published: "2026-09-01",
  url: "https://github.com/razorpay/ifsc/releases/tag/v2.0.62",
  sha256: "test",
};

/** Two rows per chunk, so lookups cross chunk boundaries. */
export function fixtureBanks(chunkRows = 2): CompactBank[] {
  return Object.entries(fixture).map(([code, file]) => compactBank(code, file, chunkRows));
}

export function memorySource(banks = fixtureBanks()): DataSource & { reads: string[] } {
  const index: DatasetIndex = makeIndex(release, banks, 2);
  const reads: string[] = [];
  return {
    reads,
    index: async () => index,
    chunk: async (bank, n) => {
      reads.push(`${bank}/${n}`);
      const chunk = banks.find((b) => b.entry.code === bank)?.chunks[n];
      if (!chunk) throw new Error(`no chunk ${bank}/${n}`);
      return chunk;
    },
    places: async (bank, state) => {
      reads.push(`${bank}/state-${state}`);
      const file = banks.find((b) => b.entry.code === bank)?.places[state];
      if (!file) throw new Error(`no place file ${bank}/state-${state}`);
      return file;
    },
  };
}

export function writeDataDir(dir: string, banks = fixtureBanks()): void {
  for (const bank of banks) {
    mkdirSync(join(dir, bank.entry.code), { recursive: true });
    bank.chunks.forEach((chunk, n) =>
      writeFileSync(join(dir, bank.entry.code, `${n}.json`), JSON.stringify(chunk)),
    );
    bank.places.forEach((file, n) =>
      writeFileSync(join(dir, bank.entry.code, `state-${n}.json`), JSON.stringify(file)),
    );
  }
  writeFileSync(join(dir, "index.json"), JSON.stringify(makeIndex(release, banks, 2)));
}
