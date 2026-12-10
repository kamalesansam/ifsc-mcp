// What one lookup did, step by step, for the page to explain with real numbers.

import { type BankEntry, locate, nearestCodes, type DataSource } from "./dataset.ts";
import { describeProblem, normalise, parseIfsc } from "./ifsc.ts";
import { callTool, type ToolResult } from "./tools.ts";

export interface Trace {
  typed: string;
  normalised: string;
  problem?: string;
  bankCode?: string;
  branchPart?: string;
  bank?: BankEntry;
  chunkIndex?: number;
  chunkRows?: number;
  found: boolean;
  nearest: string[];
  result: ToolResult;
}

export async function traceLookup(source: DataSource, typed: string): Promise<Trace> {
  const input = typed.slice(0, 64);
  const result = await callTool(source, "lookup_ifsc", { ifsc: input });
  const parsed = parseIfsc(input);
  const base = { typed: input, normalised: normalise(input), result, nearest: [] as string[] };
  if (!parsed.ok) return { ...base, problem: describeProblem(parsed.problem), found: false };
  const where = await locate(source, parsed.bank, parsed.branch);
  const trace: Trace = {
    ...base,
    bankCode: parsed.bank,
    branchPart: parsed.branch,
    found: where?.branch !== undefined,
  };
  if (!where) return trace;
  trace.bank = where.bank;
  trace.chunkIndex = where.chunkIndex;
  if (where.chunk) {
    trace.chunkRows = where.chunk.rows.length;
    if (!trace.found) trace.nearest = nearestCodes(parsed.bank, where.chunk, parsed.branch, 2);
  }
  return trace;
}
