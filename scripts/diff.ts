// Compares two releases branch by branch, on the values the tools return. A code in both
// releases counts as changed when any of those values differs.

import { type Branch, decodeRow, PAYMENT_SYSTEMS } from "../src/core/dataset.ts";
import type { CompactBank } from "./compact.ts";

const TEXT_FIELDS = [
  "bank",
  "branch",
  "address",
  "city",
  "district",
  "state",
  "micr",
  "contact",
  "swift",
] as const;

export const FIELDS = [...TEXT_FIELDS, ...PAYMENT_SYSTEMS] as const;
export type Field = (typeof FIELDS)[number];

type Value = string | boolean | null;

export interface Change {
  ifsc: string;
  from: Value;
  to: Value;
}

export interface BankDiff {
  code: string;
  name: string | null;
  before: number;
  after: number;
  added: number;
  removed: number;
  changed: number;
}

export interface ReleaseDiff {
  before: number;
  after: number;
  /** Codes, sorted. */
  added: string[];
  removed: string[];
  /** How many branches changed in at least one field. */
  changed: number;
  /** How many branches changed in each field, with the first few by code. Unchanged fields are left out. */
  fields: { field: Field; branches: number; examples: Change[] }[];
  /** Banks with any difference, most differences first. */
  banks: BankDiff[];
  /** Bank codes that only one of the releases has. */
  banksAdded: string[];
  banksRemoved: string[];
  /** Banks whose own name differs, which a few branches coming or going can cause. */
  banksRenamed: { code: string; from: string | null; to: string | null }[];
}

const EXAMPLES = 3;

function branches(bank: CompactBank | undefined): Map<string, Branch> {
  const all = new Map<string, Branch>();
  for (const chunk of bank?.chunks ?? [])
    for (const row of chunk.rows) {
      const branch = decodeRow(bank?.entry.code ?? "", chunk, row);
      all.set(branch.ifsc, branch);
    }
  return all;
}

const valueOf = (b: Branch, field: Field): Value =>
  field === "upi" || field === "rtgs" || field === "neft" || field === "imps"
    ? b.payment_systems[field]
    : b[field];

export function diffReleases(from: CompactBank[], to: CompactBank[]): ReleaseDiff {
  const before = new Map(from.map((b) => [b.entry.code, b]));
  const after = new Map(to.map((b) => [b.entry.code, b]));
  const codes = [...new Set([...before.keys(), ...after.keys()])].toSorted();
  const added: string[] = [];
  const removed: string[] = [];
  const changes = new Map<Field, Change[]>(FIELDS.map((f) => [f, []]));
  const banks: BankDiff[] = [];
  let changed = 0;
  for (const code of codes) {
    const was = branches(before.get(code));
    const is = branches(after.get(code));
    const bank: BankDiff = {
      code,
      name: (after.get(code) ?? before.get(code))?.entry.name ?? null,
      before: was.size,
      after: is.size,
      added: 0,
      removed: 0,
      changed: 0,
    };
    for (const ifsc of was.keys()) {
      if (is.has(ifsc)) continue;
      removed.push(ifsc);
      bank.removed++;
    }
    for (const [ifsc, now] of is) {
      const old = was.get(ifsc);
      if (!old) {
        added.push(ifsc);
        bank.added++;
        continue;
      }
      const differing = FIELDS.filter((f) => valueOf(old, f) !== valueOf(now, f));
      for (const f of differing)
        changes.get(f)?.push({ ifsc, from: valueOf(old, f), to: valueOf(now, f) });
      if (differing.length > 0) bank.changed++;
    }
    changed += bank.changed;
    if (bank.added + bank.removed + bank.changed > 0) banks.push(bank);
  }
  const size = (b: BankDiff): number => b.added + b.removed + b.changed;
  const total = (list: CompactBank[]): number => list.reduce((n, b) => n + b.entry.branches, 0);
  return {
    before: total(from),
    after: total(to),
    added,
    removed,
    changed,
    fields: [...changes]
      .filter(([, list]) => list.length > 0)
      .map(([field, list]) => ({
        field,
        branches: list.length,
        examples: list.slice(0, EXAMPLES),
      }))
      .toSorted((a, b) => b.branches - a.branches),
    banks: banks.toSorted((a, b) => size(b) - size(a) || (a.code < b.code ? -1 : 1)),
    banksAdded: codes.filter((c) => !before.has(c)),
    banksRemoved: codes.filter((c) => !after.has(c)),
    banksRenamed: codes.flatMap((c) => {
      const [was, is] = [before.get(c)?.entry, after.get(c)?.entry];
      return was && is && was.name !== is.name ? [{ code: c, from: was.name, to: is.name }] : [];
    }),
  };
}
