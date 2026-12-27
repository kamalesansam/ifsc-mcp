// Counts the branches of small co-operative banks that the list files under a larger bank, for the
// page. The list does not mark them, so this reads the branch names; docs/model-test says what the
// pattern finds and misses. Not a field of the index: installed servers would fetch the list again.

import type { DataSource } from "./core/dataset.ts";

// A word for a co-operative and a word for a bank.
const COOP = /CO[ .-]*OP|SAHAKAR|SAHKAR|DCCB|DCC BANK|\bUCB\b|NAGARI[KA]? |NAGRIK|MERCANTILE/i;
const BANK = /BANK|\bBK\b|\bBNK\b|DCCB|\bUCB\b/i;

/** Banks that are co-operative, regional or district banks themselves. */
const SMALL_BANK =
  /co-?op|sahakari|sahkari|nagari|mercantile|urban|gramin|grameen|gramina|janata|state co|district/i;

/** True when a branch name is the name of a co-operative bank, and not of a place. */
export const isCoopBankName = (branch: string): boolean => COOP.test(branch) && BANK.test(branch);

/** Branches that carry a co-operative bank's name in rows that name the larger bank. */
export async function countCoopBranches(source: DataSource): Promise<number> {
  const { banks } = await source.index();
  let count = 0;
  for (const { code, name, chunks } of banks) {
    if (name === null || SMALL_BANK.test(name)) continue;
    for (let n = 0; n < chunks.length; n++) {
      const { names, rows } = await source.chunk(code, n);
      count += rows.filter((row) => names[row[1]] === name && isCoopBankName(row[2])).length;
    }
  }
  return count;
}
