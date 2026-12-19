// Turns the upstream per-bank files into the compact index and chunks the tools read, checking
// every row on the way. Kept apart from the download so the tests can run it on fixtures.

import type {
  BankEntry,
  Chunk,
  DatasetIndex,
  PlaceFile,
  Release,
  Row,
} from "../src/core/dataset.ts";
import { encodeSystems } from "../src/core/dataset.ts";
import { parseIfsc } from "../src/core/ifsc.ts";

/** One branch as the upstream by-bank files give it. A few rows also carry lower-case upi or imps keys; the upper-case ones are read. */
export interface UpstreamBranch {
  BANK: string | null;
  IFSC: string;
  BRANCH: string;
  ADDRESS: string;
  CITY: string;
  DISTRICT: string;
  STATE: string;
  MICR?: string | number | null;
  CONTACT?: string | number | null;
  SWIFT?: string | null;
  UPI?: boolean;
  RTGS?: boolean;
  NEFT?: boolean;
  IMPS?: boolean;
}

export interface CompactBank {
  entry: BankEntry;
  chunks: Chunk[];
  /** One place file per state, in the order of `entry.states`. */
  places: PlaceFile[];
}

// A few upstream values are numbers (a MICR or a phone number written without quotes).
const text = (value: string | number | null | undefined): string =>
  (value === null || value === undefined ? "" : String(value)).trim();
const optional = (value: string | number | null | undefined): string | null => {
  const t = text(value);
  return t === "" ? null : t;
};

export function compactBank(
  code: string,
  file: Record<string, UpstreamBranch>,
  chunkRows: number,
): CompactBank {
  const counts = new Map<string | null, number>();
  const parsed: { branchPart: string; b: UpstreamBranch }[] = [];
  for (const [key, b] of Object.entries(file)) {
    const p = parseIfsc(key);
    if (!p.ok || p.ifsc !== key) throw new Error(`${code}: ${key} is not a well-formed IFSC`);
    if (p.bank !== code) throw new Error(`${code}: ${key} belongs to another bank's file`);
    if (b.IFSC !== key) throw new Error(`${code}: the row under ${key} says ${b.IFSC}`);
    counts.set(b.BANK, (counts.get(b.BANK) ?? 0) + 1);
    parsed.push({ branchPart: p.branch, b });
  }
  if (parsed.length === 0) throw new Error(`${code}: no branches`);
  parsed.sort((x, y) => (x.branchPart < y.branchPart ? -1 : x.branchPart > y.branchPart ? 1 : 0));
  // The bank a code belongs to is the name most of its branches carry; the rest are co-operative
  // banks that use this bank's code for their branches.
  const named = [...counts].filter((c): c is [string, number] => c[0] !== null);
  const name = named.toSorted((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0] ?? null;
  const chunks: Chunk[] = [];
  for (let i = 0; i < parsed.length; i += chunkRows) {
    const names: (string | null)[] = [];
    const rows: Row[] = parsed.slice(i, i + chunkRows).map(({ branchPart, b }) => {
      let n = names.indexOf(b.BANK);
      if (n === -1) n = names.push(b.BANK) - 1;
      const systems = {
        upi: b.UPI === true,
        rtgs: b.RTGS === true,
        neft: b.NEFT === true,
        imps: b.IMPS === true,
      };
      return [
        branchPart,
        n,
        text(b.BRANCH),
        text(b.ADDRESS),
        text(b.CITY),
        text(b.DISTRICT),
        text(b.STATE),
        optional(b.MICR),
        optional(b.CONTACT),
        optional(b.SWIFT),
        encodeSystems(systems),
      ];
    });
    chunks.push({ names, rows });
  }
  const { states, places } = placeFiles(chunks);
  return {
    entry: {
      code,
      name,
      branches: parsed.length,
      chunks: chunks.map((c) => c.rows[0]?.[0] ?? ""),
      states,
    },
    chunks,
    places,
  };
}

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * For each state the bank's rows name, every city and district value with the chunks that hold
 * it. The release fills the two fields inconsistently (a town is in one, its district in the
 * other, or both hold the same name), so a place is matched against both.
 */
export function placeFiles(chunks: Chunk[]): { states: string[]; places: PlaceFile[] } {
  const byState = new Map<string, Map<string, Set<number>>>();
  chunks.forEach((chunk, n) => {
    for (const row of chunk.rows) {
      const [, , , , city, district, state] = row;
      let places = byState.get(state);
      if (!places) {
        places = new Map();
        byState.set(state, places);
      }
      for (const place of new Set([city, district])) {
        if (place === "") continue;
        let at = places.get(place);
        if (!at) {
          at = new Set();
          places.set(place, at);
        }
        at.add(n);
      }
    }
  });
  const states = [...byState.keys()].toSorted(byText);
  const places = states.map((state) =>
    [...(byState.get(state) ?? new Map<string, Set<number>>())]
      .toSorted((a, b) => byText(a[0], b[0]))
      .map(([place, at]): [string, number[]] => [place, [...at].toSorted((a, b) => a - b)]),
  );
  return { states, places };
}

/** The release's own list of codes: bank code to branch parts, where all-digit parts may be numbers. */
export function expandList(list: Record<string, (string | number)[]>): Set<string> {
  const codes = new Set<string>();
  for (const [bank, parts] of Object.entries(list)) {
    for (const part of parts)
      codes.add(`${bank}0${typeof part === "number" ? String(part).padStart(6, "0") : part}`);
  }
  return codes;
}

/** Fails unless the compacted banks hold exactly the codes of the release's list. */
export function reconcile(banks: CompactBank[], listed: Set<string>): void {
  let seen = 0;
  for (const { entry, chunks } of banks) {
    for (const chunk of chunks) {
      for (const row of chunk.rows) {
        const ifsc = `${entry.code}0${row[0]}`;
        if (!listed.has(ifsc))
          throw new Error(`${ifsc} is in the by-bank files but not in the release's list`);
        seen++;
      }
    }
  }
  if (seen !== listed.size)
    throw new Error(`The by-bank files hold ${seen} codes and the release's list ${listed.size}`);
}

export function makeIndex(release: Release, banks: CompactBank[], chunkRows: number): DatasetIndex {
  const entries = banks.map((b) => b.entry).toSorted((a, b) => (a.code < b.code ? -1 : 1));
  const stats = { runByOtherBank: 0, unnamedBranches: 0, unnamedBanks: 0 };
  for (const { entry, chunks } of banks) {
    if (entry.name === null) stats.unnamedBanks++;
    for (const chunk of chunks) {
      for (const row of chunk.rows) {
        const name = chunk.names[row[1]] ?? null;
        if (name === null) stats.unnamedBranches++;
        else if (name !== entry.name) stats.runByOtherBank++;
      }
    }
  }
  return {
    release,
    branches: entries.reduce((n, b) => n + b.branches, 0),
    chunkRows,
    stats,
    banks: entries,
  };
}
