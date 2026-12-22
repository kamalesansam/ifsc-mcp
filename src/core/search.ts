// Branch search within one bank: by state, by city or district, and by words in the branch name
// or address, ranked and paged. The place files let a search read only the chunks that hold the
// place, so a search for one town in one state reads one or two files, not the whole bank.

import {
  type BankEntry,
  type Branch,
  type DatasetIndex,
  type DataSource,
  decodeRow,
} from "./dataset.ts";
import { mapLimit, READS_AT_ONCE } from "./pool.ts";

export interface SearchQuery {
  bank: string;
  state?: string | undefined;
  place?: string | undefined;
  text?: string | undefined;
  limit?: number | undefined;
  cursor?: string | undefined;
}

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

export interface SearchHit {
  branch: Branch;
  score: number;
}

export interface SearchOutcome {
  bank: BankEntry;
  state: string | null;
  place: string | null;
  words: string[];
  /** Every match, ranked; the tool returns one page of it. */
  hits: SearchHit[];
  /** Chunks read, out of the bank's chunks. */
  filesRead: number;
  /** Place files read. */
  placeFilesRead: number;
  offset: number;
  limit: number;
  nextCursor: string | null;
}

export class SearchError extends Error {}

/** Capitals and single spaces, the way the dataset writes its places. */
export function fold(text: string): string {
  return text.trim().replace(/\s+/g, " ").toUpperCase();
}

/** Resolves a four-letter code, or part of a name that names exactly one bank. */
export function resolveBank(index: DatasetIndex, query: string): BankEntry {
  const q = fold(query);
  if (q === "") throw new SearchError("Name a bank by its four-letter code or part of its name.");
  const byCode = index.banks.find((b) => b.code === q);
  if (byCode) return byCode;
  const named = index.banks
    .filter((b) => b.name !== null && fold(b.name).includes(q))
    .toSorted((a, b) => b.branches - a.branches || (a.code < b.code ? -1 : 1));
  const [only, ...rest] = named;
  if (!only) throw new SearchError(`No bank's code or name matches "${query.trim()}".`);
  if (rest.length === 0) return only;
  const shown = named
    .slice(0, 3)
    .map((b) => `${b.name} (${b.code})`)
    .join(", ");
  const more = named.length > 3 ? ` and ${named.length - 3} more` : "";
  throw new SearchError(
    `${named.length} banks match "${query.trim()}": ${shown}${more}. Give the four-letter code.`,
  );
}

/** True when the name begins with these words: "BANGALORE" begins "BANGALORE URBAN", not "BANGALOREAN". */
export function beginsWith(name: string, words: string): boolean {
  if (!name.startsWith(words)) return false;
  const next = name.charAt(words.length);
  return next === "" || !/[A-Z0-9]/.test(next);
}

/** A place matches when the city or the district is the name, or begins with it. */
function placeMatch(value: string, place: string): "exact" | "start" | undefined {
  if (value === place) return "exact";
  if (beginsWith(value, place)) return "start";
  return undefined;
}

/** The whole words of a branch's name and address. */
function wordsOf(text: string): Set<string> {
  return new Set(
    fold(text)
      .split(/[^A-Z0-9]+/)
      .filter(Boolean),
  );
}

/**
 * The ranking, highest first, ties broken by code:
 * 4 when the branch name is the searched words (or the place when no words are given),
 * 1 when it begins with them, and 2 more when the city or district is the place exactly.
 */
export function score(branch: Branch, place: string | null, words: string[]): number {
  let s = 0;
  const name = fold(branch.branch);
  const target = words.length > 0 ? words.join(" ") : place;
  if (target !== null) {
    if (name === target) s += 4;
    else if (beginsWith(name, target)) s += 1;
  }
  if (place !== null && (fold(branch.city) === place || fold(branch.district) === place)) s += 2;
  return s;
}

// FNV-1a over the search, so a cursor cannot be carried to a different search.
function fingerprint(parts: (string | null)[]): string {
  let h = 0x811c9dc5;
  for (const ch of JSON.stringify(parts)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

function readCursor(cursor: string | undefined, expected: string): number {
  if (cursor === undefined || cursor === "") return 0;
  const match = /^(\d{1,7})\.([0-9a-z]{1,7})$/.exec(cursor);
  if (!match) throw new SearchError("The cursor is not one this server gave out.");
  if (match[2] !== expected)
    throw new SearchError("The cursor belongs to another search. Start again without a cursor.");
  return Number(match[1]);
}

async function chunksFor(
  source: DataSource,
  bank: BankEntry,
  stateIndex: number | undefined,
  place: string | null,
): Promise<{ chunks: number[]; placeFilesRead: number }> {
  if (stateIndex === undefined && place === null)
    return { chunks: bank.chunks.map((_, n) => n), placeFilesRead: 0 };
  const states = stateIndex === undefined ? bank.states.map((_, n) => n) : [stateIndex];
  const files = await mapLimit(states, READS_AT_ONCE, (n) => source.places(bank.code, n));
  const wanted = new Set<number>();
  for (const file of files) {
    for (const [name, at] of file) {
      if (place === null || placeMatch(fold(name), place) !== undefined)
        for (const n of at) wanted.add(n);
    }
  }
  return { chunks: [...wanted].toSorted((a, b) => a - b), placeFilesRead: files.length };
}

export async function search(source: DataSource, query: SearchQuery): Promise<SearchOutcome> {
  const index = await source.index();
  const bank = resolveBank(index, query.bank);
  const state = query.state === undefined || fold(query.state) === "" ? null : fold(query.state);
  const place = query.place === undefined || fold(query.place) === "" ? null : fold(query.place);
  const words = query.text === undefined ? [] : [...wordsOf(query.text)];
  const limit = query.limit ?? DEFAULT_LIMIT;
  const key = fingerprint([index.release.tag, bank.code, state, place, words.join(" ")]);
  const offset = readCursor(query.cursor, key);

  let stateIndex: number | undefined;
  if (state !== null) {
    stateIndex = bank.states.findIndex((s) => fold(s) === state);
    if (stateIndex < 0) {
      const n = bank.states.length;
      throw new SearchError(
        `${bank.name ?? "The bank"} (${bank.code}) has no branches in ${state} in release ${index.release.tag}. Its branches are in ${n} ${n === 1 ? "state" : "states"}.`,
      );
    }
  }

  const { chunks, placeFilesRead } = await chunksFor(source, bank, stateIndex, place);
  // The files arrive a few at a time and are matched in their own order, so the ranking's ties
  // by code do not depend on which file came back first.
  const loaded = await mapLimit(chunks, READS_AT_ONCE, (n) => source.chunk(bank.code, n));
  const hits: SearchHit[] = [];
  for (const chunk of loaded) {
    for (const row of chunk.rows) {
      const branch = decodeRow(bank.code, chunk, row);
      if (state !== null && fold(branch.state) !== state) continue;
      if (
        place !== null &&
        placeMatch(fold(branch.city), place) === undefined &&
        placeMatch(fold(branch.district), place) === undefined
      )
        continue;
      if (words.length > 0) {
        const hay = wordsOf(`${branch.branch} ${branch.address}`);
        if (!words.every((w) => hay.has(w))) continue;
      }
      hits.push({ branch, score: score(branch, place, words) });
    }
  }
  hits.sort((a, b) => b.score - a.score || (a.branch.ifsc < b.branch.ifsc ? -1 : 1));
  const end = offset + limit;
  return {
    bank,
    state,
    place,
    words,
    hits,
    filesRead: chunks.length,
    placeFilesRead,
    offset,
    limit,
    nextCursor: end < hits.length ? `${end}.${key}` : null,
  };
}
