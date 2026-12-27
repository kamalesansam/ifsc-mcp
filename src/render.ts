// HTML for the parts of the page that depend on data. The build writes the featured lookup and
// the register into index.html with these functions, and the page uses the same ones after each
// lookup, so the first view and every later one are drawn by one piece of code.

import type { Branch, DatasetIndex } from "./core/dataset.ts";
import { PAYMENT_SYSTEMS } from "./core/dataset.ts";
import type { Trace } from "./core/trace.ts";

export const int = new Intl.NumberFormat("en");
const num = (n: number): string => `<span class="num">${int.format(n)}</span>`;

export function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

const quoted = (text: string): string => `<span data-quoted>${esc(text)}</span>`;
const NOT_GIVEN = "Not given";
export const UNNAMED = "Not named in this release";

function row(term: string, value: string, extra = ""): string {
  return `<div class="slip-row"${extra}><dt>${term}</dt><dd>${value}</dd></div>`;
}

const opt = (value: string | null): string =>
  value === null || value === "" ? NOT_GIVEN : quoted(value);

/** The eleven rows of the slip, plus "Code belongs to" when another bank runs the branch. */
export function slipRows(branch: Branch, codeOwner: string | null): string {
  const systems = PAYMENT_SYSTEMS.filter((s) => branch.payment_systems[s]).map((s) =>
    s.toUpperCase(),
  );
  const rows = [row("Bank", branch.bank === null ? UNNAMED : quoted(branch.bank))];
  if (branch.bank !== null && codeOwner !== null && branch.bank !== codeOwner)
    rows.push(row("Code belongs to", quoted(codeOwner)));
  rows.push(
    row("Branch", opt(branch.branch)),
    row("Address", opt(branch.address)),
    row("City", opt(branch.city)),
    row("District", opt(branch.district)),
    row("State", opt(branch.state)),
    row("MICR", opt(branch.micr)),
    row("Phone", opt(branch.contact)),
    row("SWIFT", opt(branch.swift)),
    row("Pays by", systems.length ? systems.join(", ") : "None listed"),
  );
  return rows.join("");
}

/** The four steps, written for one lookup. */
export function steps(trace: Trace, chunkRows: number): string {
  const items: [string, string][] = [];
  const clean =
    trace.typed === trace.normalised
      ? `${quoted(trace.normalised || "An empty box")} needs no change.`
      : `“${quoted(trace.typed)}” becomes ${quoted(trace.normalised)}: spaces dropped, letters in capitals.`;
  items.push(["Clean it up.", clean]);
  if (trace.problem !== undefined) {
    items.push(
      ["Split it.", esc(trace.problem)],
      ["Find the file.", "Nothing to look up."],
      ["Find the row.", "Nothing to look up."],
    );
  } else if (!trace.bank) {
    items.push(
      [
        "Split it.",
        `Bank ${quoted(trace.bankCode ?? "")}, then the zero, then branch ${quoted(trace.branchPart ?? "")}.`,
      ],
      [
        "Find the file.",
        `No bank uses the code ${quoted(trace.bankCode ?? "")}, so there is no file to read.`,
      ],
      ["Find the row.", "Nothing to look up."],
    );
  } else {
    const bank = trace.bank;
    const files = bank.chunks.length;
    const fileNo = (trace.chunkIndex ?? 0) + 1;
    const rows = trace.chunkRows ?? 0;
    const probes = Math.max(1, Math.ceil(Math.log2(rows + 1)));
    items.push(
      [
        "Split it.",
        `Bank ${quoted(bank.code)}, then the zero, then branch ${quoted(trace.branchPart ?? "")}.`,
      ],
      [
        "Find the file.",
        (trace.chunkIndex ?? -1) < 0
          ? `The index lists ${num(bank.branches)} branches under ${quoted(bank.code)}. The first of them sorts after ${quoted(trace.branchPart ?? "")}, so no file can hold it.`
          : `The index lists ${num(bank.branches)} ${bank.branches === 1 ? "branch" : "branches"} under ${quoted(bank.code)} in ${num(files)} ${files === 1 ? "file" : "files"} of up to ${num(chunkRows)}, sorted by code. ${quoted(trace.branchPart ?? "")} falls in file ${num(fileNo)}.`,
      ],
      [
        "Find the row.",
        (trace.chunkIndex ?? -1) < 0
          ? "Nothing to look up."
          : `A binary search over that file's ${num(rows)} ${rows === 1 ? "row" : "rows"} ${trace.found ? "finds it" : "shows it is not there"} in at most ${num(probes)} ${probes === 1 ? "step" : "steps"}.`,
      ],
    );
  }
  return items
    .map(([title, text]) => `<li><strong>${title}</strong> <span>${text}</span></li>`)
    .join("");
}

function value(v: unknown): string {
  if (v === null) return "null";
  if (typeof v === "boolean" || typeof v === "number")
    return `<span class="num">${String(v)}</span>`;
  if (typeof v === "string") return quoted(`"${v}"`);
  if (typeof v === "object") {
    return Object.entries(v as Record<string, unknown>)
      .map(([k, x]) => `${esc(k)}: ${value(x)}`)
      .join(", ");
  }
  return esc(String(v));
}

/** The request and the reply as an assistant exchanges them, as two term lists. */
export function asked(typed: string): string {
  return [
    row("Method", "tools/call"),
    row("Tool", "lookup_ifsc"),
    row("ifsc", quoted(`"${typed}"`)),
  ].join("");
}

export function answered(trace: Trace): string {
  const { result } = trace;
  if (result.error !== undefined)
    return [row("isError", value(true)), row("text", quoted(`"${result.error}"`))].join("");
  return Object.entries(result.data)
    .map(([k, v]) => row(esc(k).replaceAll("_", "_<wbr>"), value(v)))
    .join("");
}

/** The register: banks with their branch counts and a bar against the largest. */
export function registerRows(index: DatasetIndex): string {
  const banks = index.banks.toSorted(
    (a, b) => b.branches - a.branches || (a.code < b.code ? -1 : 1),
  );
  const top = banks[0]?.branches ?? 1;
  return banks
    .map((b, i) => {
      const share = Math.max(0.4, (b.branches / top) * 100).toFixed(2);
      const name = b.name === null ? UNNAMED : quoted(b.name);
      return `<li class="reg-row"${i >= 12 ? " data-more hidden" : ""}><span class="reg-name">${name} <span class="reg-code" data-quoted>${b.code}</span></span><span class="reg-count num">${int.format(b.branches)}</span><span class="reg-bar" aria-hidden="true"><span style="inline-size:${share}%"></span></span></li>`;
    })
    .join("");
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** The Bank select's options, largest first. */
export function bankOptions(index: DatasetIndex, selected: string): string {
  return index.banks
    .toSorted((a, b) => b.branches - a.branches || (a.code < b.code ? -1 : 1))
    .map(
      (b) =>
        `<option value="${b.code}"${b.code === selected ? " selected" : ""}>${esc(b.name ?? UNNAMED)} (${b.code})</option>`,
    )
    .join("");
}

export const ANY_STATE = "Any state";

export function stateOptions(states: string[], selected: string | null): string {
  return [`<option value="">${ANY_STATE}</option>`]
    .concat(
      states.map(
        (s) => `<option value="${esc(s)}"${s === selected ? " selected" : ""}>${esc(s)}</option>`,
      ),
    )
    .join("");
}

export const PAGE_ROWS = 5;

/** Five counterfoils; a short page keeps its empty slots, hidden, so the section never changes height. */
export function foundRows(branches: Branch[]): string {
  const rows = branches.slice(0, PAGE_ROWS).map((b) => {
    const place = b.city === b.district || b.district === "" ? b.city : `${b.city}, ${b.district}`;
    return `<li class="found-row"><span class="found-head"><span class="found-code num" data-quoted>${esc(b.ifsc)}</span> <span data-quoted>${esc(b.branch)}</span></span><span class="found-place" data-quoted>${esc(place)}</span></li>`;
  });
  while (rows.length < PAGE_ROWS)
    rows.push(
      `<li class="found-row" data-empty aria-hidden="true"><span class="found-head">&nbsp;</span><span class="found-place">&nbsp;</span></li>`,
    );
  return rows.join("");
}

export interface SearchReply {
  total_matches: number;
  offset: number;
  returned: number;
  files_read: number;
  files_in_bank: number;
  next_cursor: string | null;
  place: string | null;
  state: string | null;
  branches: Branch[];
}

/** The status sentence after a search that matched. */
export function searchFound(reply: SearchReply, readPlaces: boolean): string {
  const n = reply.total_matches;
  const files = `Read ${int.format(reply.files_read)} of the bank's ${int.format(reply.files_in_bank)} ${reply.files_in_bank === 1 ? "file" : "files"}${readPlaces ? ", found through its list of places" : ""}.`;
  return `${int.format(n)} ${n === 1 ? "branch matches" : "branches match"}. Showing ${int.format(reply.offset + 1)} to ${int.format(reply.offset + reply.returned)}. ${files}`;
}

export interface SearchArgs {
  bank: string;
  state?: string;
  place?: string;
  text?: string;
  limit: number;
  cursor?: string;
}

/** The call as an assistant makes it, for the Asked note. */
export function searchAsked(args: SearchArgs): string {
  const parts = (["bank", "state", "place", "text"] as const)
    .filter((k) => args[k] !== undefined && args[k] !== "")
    .map((k) => `${k} ${quoted(`"${args[k] ?? ""}"`)}`);
  parts.push(`limit&nbsp;${num(args.limit)}`);
  if (args.cursor !== undefined) parts.push(`cursor ${quoted(`"${args.cursor}"`)}`);
  return `Asked: search_branches with ${parts.join(", ")}.`;
}
