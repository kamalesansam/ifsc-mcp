// Writes a comparison of two releases as the reconciliation report: JSON to keep, and Markdown
// for the pull request a person reviews.

import type { BankDiff, Change, ReleaseDiff } from "./diff.ts";
import type { LoadedRelease } from "./load.ts";
import type { Pin } from "./source.ts";

export interface Report {
  from: Pin;
  to: Pin;
  /** Fields in the new release that the schema does not know. */
  newFields: string[];
  diff: ReleaseDiff;
}

export function makeReport(from: LoadedRelease, to: LoadedRelease, diff: ReleaseDiff): Report {
  return { from: from.pin, to: to.pin, newFields: to.newFields, diff };
}

/** A release, or one bank, that loses more than this share of its branches is called out first. */
const LOSS_SHARE = 0.01;
/** One branch is a large share of a small bank, so a small bank has to lose more. */
const SMALL_BANK = 100;
const SMALL_BANK_LOSS_SHARE = 0.05;

const unusualLoss = (b: BankDiff): boolean =>
  b.removed > b.before * (b.before < SMALL_BANK ? SMALL_BANK_LOSS_SHARE : LOSS_SHARE);

const int = new Intl.NumberFormat("en-US");
const n = (value: number, one: string, many: string): string =>
  `${int.format(value)} ${value === 1 ? one : many}`;
const bankName = (b: BankDiff): string =>
  b.name === null ? b.code : `${code(b.name)} (${b.code})`;

/** What a reviewer should look at before the rest. Empty when nothing stands out. */
export function warnings({ diff, newFields }: Report): string[] {
  const found: string[] = [];
  if (diff.removed.length > diff.before * LOSS_SHARE)
    found.push(
      `The release drops ${n(diff.removed.length, "branch", "branches")} of ${int.format(diff.before)}, more than 1 in 100.`,
    );
  for (const code of diff.banksRemoved) found.push(`Bank code ${code} is gone.`);
  for (const code of diff.banksAdded) found.push(`Bank code ${code} is new.`);
  for (const b of diff.banks)
    if (b.after > 0 && unusualLoss(b))
      found.push(
        `${bankName(b)} loses ${n(b.removed, "branch", "branches")} of ${int.format(b.before)}.`,
      );
  for (const b of diff.banksRenamed)
    found.push(`Bank code ${b.code} changes its name from ${shown(b.from)} to ${shown(b.to)}.`);
  if (newFields.length > 0)
    found.push(`Fields the tools do not read yet: ${newFields.map((f) => code(f)).join(", ")}.`);
  return found;
}

/** Text from the dataset, held to one table cell and kept from turning into links, mentions or markup. */
function code(text: string): string {
  const flat = text.replaceAll(/\s+/g, " ").replaceAll("`", "'").replaceAll("|", "\\|");
  return `\`${flat.length > 120 ? `${flat.slice(0, 119)}…` : flat}\``;
}

const shown = (value: Change["from"]): string =>
  value === null || value === ""
    ? "empty"
    : typeof value === "boolean"
      ? value
        ? "yes"
        : "no"
      : code(value);

const BANK_ROWS = 25;
const CODES_SHOWN = 200;

function codeList(title: string, codes: string[], report: string): string[] {
  if (codes.length === 0) return [];
  const rest = codes.length - CODES_SHOWN;
  return [
    `<details><summary>${title} (${int.format(codes.length)})</summary>`,
    "",
    codes.slice(0, CODES_SHOWN).join(", ") +
      (rest > 0 ? `, and ${int.format(rest)} more in ${report}` : ""),
    "",
    "</details>",
    "",
  ];
}

export function reportMarkdown(report: Report): string {
  const { from, to, diff } = report;
  const file = `\`reports/${to.tag}.json\``;
  const notes = warnings(report);
  const lines = [
    `# ${from.tag} to ${to.tag}`,
    "",
    `[${to.tag}](${to.url}) was published on ${to.published}. It is compared here with [${from.tag}](${from.url}) of ${from.published}, on every value the tools return.`,
    "",
    "| Branches | Count |",
    "| --- | ---: |",
    `| In ${from.tag} | ${int.format(diff.before)} |`,
    `| Added | ${int.format(diff.added.length)} |`,
    `| Removed | ${int.format(diff.removed.length)} |`,
    `| In ${to.tag} | ${int.format(diff.after)} |`,
    `| Changed in place | ${int.format(diff.changed)} |`,
    "",
    "## Look at first",
    "",
    ...(notes.length > 0
      ? notes.map((w) => `- ${w}`)
      : [
          "Nothing stands out: no bank code came, went or changed its name, and no bank lost an unusual share of its branches.",
        ]),
    "",
  ];
  if (diff.fields.length > 0) {
    lines.push(
      "## Changed, by field",
      "",
      "A branch that changed in two fields is counted in both rows.",
      "",
      "| Field | Branches | For example |",
      "| --- | ---: | --- |",
      ...diff.fields.map(({ field, branches, examples }) => {
        const first = examples[0];
        const example = first ? `${first.ifsc}: ${shown(first.from)} to ${shown(first.to)}` : "";
        return `| ${field} | ${int.format(branches)} | ${example} |`;
      }),
      "",
    );
  }
  if (diff.banks.length > 0) {
    const rest = diff.banks.length - BANK_ROWS;
    lines.push(
      "## By bank",
      "",
      "| Bank | Added | Removed | Changed | Branches now |",
      "| --- | ---: | ---: | ---: | ---: |",
      ...diff.banks
        .slice(0, BANK_ROWS)
        .map(
          (b) =>
            `| ${b.name === null ? b.code : `${code(b.name)} ${b.code}`} | ${int.format(b.added)} | ${int.format(b.removed)} | ${int.format(b.changed)} | ${int.format(b.after)} |`,
        ),
      "",
      ...(rest > 0
        ? [`${n(rest, "more bank", "more banks")} with fewer differences in ${file}.`, ""]
        : []),
    );
  }
  lines.push(
    ...codeList("Codes added", diff.added, file),
    ...codeList("Codes removed", diff.removed, file),
    "## Checks passed",
    "",
    `- Both files of ${to.tag} match the SHA-256 GitHub reports (by-bank.tar.gz: \`${to.assets.byBank.sha256}\`).`,
    "- Every row matches the schema, is filed under its own bank, and has a well-formed code.",
    "- The codes in the bank files equal the release's own list, both ways.",
    "",
  );
  return lines.join("\n");
}
