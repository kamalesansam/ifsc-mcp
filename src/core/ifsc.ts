// An IFSC (Indian Financial System Code) has eleven characters: four letters for the bank, a zero
// kept for future use, and six letters or digits for the branch. RBI assigns them.

export const IFSC_LENGTH = 11;

export type FormatProblem =
  | { kind: "length"; length: number }
  | { kind: "bank"; position: number }
  | { kind: "reserved"; found: string }
  | { kind: "branch"; position: number };

export type ParsedIfsc =
  | { ok: true; ifsc: string; bank: string; branch: string }
  | { ok: false; ifsc: string; problem: FormatProblem };

/** Upper-cases and drops spaces, so "sbin 0000 001" reads as SBIN0000001. */
export function normalise(input: string): string {
  return input.replace(/\s+/g, "").toUpperCase();
}

const LETTER = /^[A-Z]$/;
const LETTER_OR_DIGIT = /^[A-Z0-9]$/;

export function parseIfsc(input: string): ParsedIfsc {
  const ifsc = normalise(input);
  if (ifsc.length !== IFSC_LENGTH)
    return { ok: false, ifsc, problem: { kind: "length", length: ifsc.length } };
  for (let i = 0; i < 4; i++) {
    if (!LETTER.test(ifsc.charAt(i)))
      return { ok: false, ifsc, problem: { kind: "bank", position: i + 1 } };
  }
  if (ifsc.charAt(4) !== "0")
    return { ok: false, ifsc, problem: { kind: "reserved", found: ifsc.charAt(4) } };
  for (let i = 5; i < IFSC_LENGTH; i++) {
    if (!LETTER_OR_DIGIT.test(ifsc.charAt(i)))
      return { ok: false, ifsc, problem: { kind: "branch", position: i + 1 } };
  }
  return { ok: true, ifsc, bank: ifsc.slice(0, 4), branch: ifsc.slice(5) };
}

/** One plain sentence for a code that cannot be an IFSC. */
export function describeProblem(problem: FormatProblem): string {
  switch (problem.kind) {
    case "length":
      return `An IFSC has 11 characters. This one has ${problem.length}.`;
    case "bank":
      return `The first four characters name the bank and must be letters. Character ${problem.position} is not.`;
    case "reserved":
      return `The fifth character is always a zero. This one is "${problem.found}".`;
    case "branch":
      return `The last six characters name the branch and must be letters or digits. Character ${problem.position} is not.`;
  }
}
