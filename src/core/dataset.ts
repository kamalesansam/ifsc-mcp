// The dataset as the server and the page read it: an index of banks, and each bank's branches
// in chunks of rows sorted by code, so a lookup reads one small file.

export const PAYMENT_SYSTEMS = ["upi", "rtgs", "neft", "imps"] as const;
export type PaymentSystem = (typeof PAYMENT_SYSTEMS)[number];

export interface Release {
  tag: string;
  published: string;
  url: string;
  /** SHA-256 of the archive the dataset was built from, as GitHub reports it for the release asset. */
  sha256: string;
}

export interface BankEntry {
  code: string;
  /** null when the release names none of the bank's branches. */
  name: string | null;
  branches: number;
  /** The branch part of the first code in each chunk, in order. */
  chunks: string[];
  /** The states the bank's branches are in, sorted; place file n belongs to states[n]. */
  states: string[];
}

export interface DatasetStats {
  /** Branches whose rows name another bank than the one their code belongs to. */
  runByOtherBank: number;
  /** Branches, and bank codes, whose rows give no bank name at all. */
  unnamedBranches: number;
  unnamedBanks: number;
}

export interface DatasetIndex {
  release: Release;
  branches: number;
  /** The most rows a bank file holds. */
  chunkRows: number;
  stats: DatasetStats;
  banks: BankEntry[];
}

/**
 * One branch, compacted: the branch part of the code, an index into the chunk's names (the bank
 * that runs the branch, which for a co-operative bank is not the bank whose code it uses), then
 * branch, address, city, district, state, MICR, contact, SWIFT, and the payment systems as bits.
 */
export type Row = [
  string,
  number,
  string,
  string,
  string,
  string,
  string,
  string | null,
  string | null,
  string | null,
  number,
];

export interface Chunk {
  /** The banks that run the chunk's branches; null where the release gives no name. */
  names: (string | null)[];
  rows: Row[];
}

export interface Branch {
  ifsc: string;
  bank: string | null;
  bank_code: string;
  branch: string;
  address: string;
  city: string;
  district: string;
  state: string;
  micr: string | null;
  contact: string | null;
  swift: string | null;
  payment_systems: Record<PaymentSystem, boolean>;
}

/**
 * One bank's places in one state: each city or district name the rows use, with the chunks that
 * hold its branches, so a search reads only those chunks.
 */
export type PlaceFile = [place: string, chunks: number[]][];

export interface DataSource {
  index(): Promise<DatasetIndex>;
  chunk(bank: string, n: number): Promise<Chunk>;
  /** The place file for the bank's state with this position in its `states`. */
  places(bank: string, state: number): Promise<PlaceFile>;
}

export function encodeSystems(systems: Record<PaymentSystem, boolean>): number {
  return PAYMENT_SYSTEMS.reduce((bits, name, i) => (systems[name] ? bits | (1 << i) : bits), 0);
}

export function decodeSystems(bits: number): Record<PaymentSystem, boolean> {
  return {
    upi: (bits & 1) !== 0,
    rtgs: (bits & 2) !== 0,
    neft: (bits & 4) !== 0,
    imps: (bits & 8) !== 0,
  };
}

export function decodeRow(bankCode: string, chunk: Chunk, row: Row): Branch {
  const [branchPart, name, branch, address, city, district, state, micr, contact, swift, bits] =
    row;
  return {
    ifsc: `${bankCode}0${branchPart}`,
    bank: chunk.names[name] ?? null,
    bank_code: bankCode,
    branch,
    address,
    city,
    district,
    state,
    micr,
    contact,
    swift,
    payment_systems: decodeSystems(bits),
  };
}

/** The chunk that would hold a branch part, by binary search over the first code of each chunk. */
export function chunkFor(chunks: string[], branchPart: string): number {
  let lo = 0;
  let hi = chunks.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if ((chunks[mid] ?? "") <= branchPart) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

export function findBank(index: DatasetIndex, code: string): BankEntry | undefined {
  return index.banks.find((b) => b.code === code);
}

export interface Located {
  bank: BankEntry;
  /** The chunk that would hold the code, or -1 when the code sorts before the bank's first. */
  chunkIndex: number;
  chunk?: Chunk;
  /** The row's position in the chunk, or -1 when the code is not there. */
  row: number;
  branch?: Branch;
}

/** Finds where a code is, or would be, reading at most one chunk. */
export async function locate(
  source: DataSource,
  bankCode: string,
  branchPart: string,
): Promise<Located | undefined> {
  const index = await source.index();
  const bank = findBank(index, bankCode);
  if (!bank) return undefined;
  const chunkIndex = chunkFor(bank.chunks, branchPart);
  if (chunkIndex < 0) return { bank, chunkIndex, row: -1 };
  const chunk = await source.chunk(bankCode, chunkIndex);
  let lo = 0;
  let hi = chunk.rows.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const row = chunk.rows[mid];
    if (!row) break;
    if (row[0] === branchPart)
      return { bank, chunkIndex, chunk, row: mid, branch: decodeRow(bankCode, chunk, row) };
    if (row[0] < branchPart) lo = mid + 1;
    else hi = mid - 1;
  }
  return { bank, chunkIndex, chunk, row: -1 };
}

/** The codes in a chunk closest to one that is not there, nearest first by position in the sorted file. */
export function nearestCodes(
  bankCode: string,
  chunk: Chunk,
  branchPart: string,
  count: number,
): string[] {
  const at = chunk.rows.findIndex((r) => r[0] > branchPart);
  const insert = at === -1 ? chunk.rows.length : at;
  const picks: string[] = [];
  for (let step = 0; picks.length < count && step < chunk.rows.length; step++) {
    for (const i of step === 0 ? [insert - 1, insert] : [insert - 1 - step, insert + step]) {
      const row = chunk.rows[i];
      if (row && picks.length < count && !picks.includes(`${bankCode}0${row[0]}`))
        picks.push(`${bankCode}0${row[0]}`);
    }
  }
  return picks;
}

/** Finds one branch by its full code, reading at most one chunk. */
export async function findBranch(
  source: DataSource,
  bankCode: string,
  branchPart: string,
): Promise<Branch | undefined> {
  return (await locate(source, bankCode, branchPart))?.branch;
}
