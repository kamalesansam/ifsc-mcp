// Fills the slots in index.html at build time from the dataset, and fails the build when a
// sentence written in words stops being true of the data.

import { FEATURED, SAMPLES } from "./samples.ts";
import { findBank, type DatasetIndex, type DataSource } from "./core/dataset.ts";
import { parseIfsc } from "./core/ifsc.ts";
import { traceLookup } from "./core/trace.ts";
import { answered, asked, formatDate, int, registerRows, slipRows, steps } from "./render.ts";

export async function siteSlots(source: DataSource): Promise<Record<string, string>> {
  const index: DatasetIndex = await source.index();
  for (const code of SAMPLES) {
    const t = await traceLookup(source, code);
    if (!t.found) throw new Error(`The sample code ${code} is not in release ${index.release.tag}`);
  }
  const trace = await traceLookup(source, FEATURED);
  const parsed = parseIfsc(FEATURED);
  if (!parsed.ok || trace.result.error !== undefined)
    throw new Error("The featured code must be found");
  const owner = findBank(index, parsed.bank)?.name ?? null;
  const data = trace.result.data as unknown as Parameters<typeof slipRows>[0];
  // The register's paragraphs say these in words; stop the build if the data stops saying them.
  if (index.stats.runByOtherBank === 0)
    throw new Error("The register says some branches use another bank's code");
  if (index.stats.unnamedBranches === 0)
    throw new Error("The register says some branches carry no bank name");
  const boxes = [...FEATURED].map((c) => `<span class="box" data-c="${c}">${c}</span>`);
  return {
    featured: FEATURED,
    release: index.release.tag,
    "release-date": formatDate(index.release.published),
    branches: int.format(index.branches),
    banks: int.format(index.banks.length),
    "run-by-other": int.format(index.stats.runByOtherBank),
    "unnamed-branches": int.format(index.stats.unnamedBranches),
    "unnamed-banks": int.format(index.stats.unnamedBanks),
    "boxes-bank": boxes.slice(0, 4).join(""),
    "boxes-zero": boxes.slice(4, 5).join(""),
    "boxes-branch": boxes.slice(5).join(""),
    "slip-rows": slipRows(data, owner),
    steps: steps(trace, index.chunkRows),
    asked: asked(FEATURED),
    answered: answered(trace),
    "register-rows": registerRows(index),
    "status-found": `Found in file ${int.format((trace.chunkIndex ?? 0) + 1)} of ${int.format(trace.bank?.chunks.length ?? 0)} for ${parsed.ifsc}.`,
  };
}

/** Replaces each {{name}} in the HTML; fails on a slot with no value. */
export function fillSlots(html: string, slots: Record<string, string>): string {
  return html.replace(/\{\{([a-z-]+)\}\}/g, (_, name: string) => {
    const v = slots[name];
    if (v === undefined) throw new Error(`index.html has a slot {{${name}}} with no value`);
    return v;
  });
}
