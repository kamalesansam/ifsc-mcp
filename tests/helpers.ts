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

/**
 * One more real row, kept apart so the fixture's counts stand: the list names HDFC Bank, and the
 * branch name is that of the co-operative bank whose branch it is.
 */
export const bankInBranchName: Record<string, UpstreamBranch> = {
  HDFC0CPD182: {
    BANK: "HDFC Bank",
    IFSC: "HDFC0CPD182",
    MICR: "412174060",
    BRANCH: "PUNE DISTRICT CENTRAL COOP BANK",
    ADDRESS: "A P KAPURHOL TAL BHOR DIST PUNE",
    STATE: "MAHARASHTRA",
    CONTACT: "+912118274159",
    UPI: true,
    RTGS: true,
    CITY: "PUNE",
    CENTRE: "PUNE",
    DISTRICT: "PUNE",
    NEFT: true,
    IMPS: true,
    SWIFT: "HDFCINBB",
    ISO3166: "IN-MH",
  },
};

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

function header(name: string, size: number, type = "0"): Uint8Array {
  const h = new Uint8Array(512);
  const put = (text: string, at: number) => h.set(new TextEncoder().encode(text), at);
  put(name, 0);
  put(size.toString(8).padStart(11, "0"), 124);
  put(type, 156);
  return h;
}

/** An uncompressed tar archive of [name, body, type] files, for the reader and the download tests. */
export function tar(files: [string, string, string?][]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const [name, body, type] of files) {
    const data = new TextEncoder().encode(body);
    parts.push(header(name, data.length, type));
    const padded = new Uint8Array(Math.ceil(data.length / 512) * 512);
    padded.set(data);
    parts.push(padded);
  }
  parts.push(new Uint8Array(1024));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
