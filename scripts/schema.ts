// The shape every upstream row must have. A release that renames a field, drops one or changes
// its type stops here, with the codes of the first rows that broke.

import * as z from "zod";

const flag = z.boolean();

// Loose, so a field the release adds does not stop the build; unknownFields reports it instead.
const row = z.looseObject({
  BANK: z.string().nullable(),
  IFSC: z.string(),
  BRANCH: z.string(),
  CENTRE: z.string(),
  ADDRESS: z.string(),
  CITY: z.string(),
  DISTRICT: z.string(),
  STATE: z.string().nullable(),
  ISO3166: z.string().nullable(),
  MICR: z.union([z.string(), z.number()]).nullable(),
  CONTACT: z.union([z.string(), z.number()]).nullable(),
  SWIFT: z.string().nullable(),
  UPI: flag,
  RTGS: flag,
  NEFT: flag,
  IMPS: flag,
  // A few rows also carry these in lower case. The upper-case ones are read.
  upi: flag.optional(),
  imps: flag.optional(),
});

/** One branch as the upstream by-bank files give it. */
export type UpstreamBranch = z.infer<typeof row>;

const SHOWN = 5;

/** Checks every row of one bank's file, and returns it typed. */
export function checkBankFile(code: string, file: unknown): Record<string, UpstreamBranch> {
  const rows = z.record(z.string(), z.unknown()).parse(file);
  const problems: string[] = [];
  let broken = 0;
  for (const [ifsc, value] of Object.entries(rows)) {
    const checked = row.safeParse(value);
    if (checked.success) continue;
    broken++;
    if (problems.length < SHOWN) {
      const issue = checked.error.issues[0];
      problems.push(`${ifsc} ${issue?.path.join(".") ?? ""}: ${issue?.message ?? "not a row"}`);
    }
  }
  if (broken > 0)
    throw new Error(
      `${code}: ${broken} ${broken === 1 ? "row does" : "rows do"} not match the schema. ${problems.join("; ")}`,
    );
  return rows as Record<string, UpstreamBranch>;
}

/** Fields the schema does not know, in the order they first appear. */
export function unknownFields(rows: Record<string, UpstreamBranch>): string[] {
  const seen = new Set<string>();
  for (const value of Object.values(rows))
    for (const name of Object.keys(value)) if (!(name in row.shape)) seen.add(name);
  return [...seen];
}
