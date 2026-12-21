// The rules of an IFSC, checked on generated codes. The generators are written from the rules,
// not from the parser, so the two can disagree.

import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { describeProblem, IFSC_LENGTH, normalise, parseIfsc } from "../src/core/ifsc.ts";

const LETTERS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const DIGITS = [..."0123456789"];
const word = (chars: string[], length: number): fc.Arbitrary<string> =>
  fc
    .array(fc.constantFrom(...chars), { minLength: length, maxLength: length })
    .map((c) => c.join(""));

const parts = fc.record({ bank: word(LETTERS, 4), branch: word([...LETTERS, ...DIGITS], 6) });
const code = parts.map(({ bank, branch }) => `${bank}0${branch}`);
/** Any character the parser keeps as one: not a space, which it drops, nor a small letter. */
const character = fc
  .oneof(
    fc.constantFrom(...LETTERS, ...DIGITS, "-", "_", "/", "é", "०"),
    fc.string({ unit: "grapheme-ascii", minLength: 1, maxLength: 1 }),
  )
  .filter((c) => c.length === 1 && !/\s/.test(c) && c === c.toUpperCase());

/** The rule a character breaks at a position counted from 1, or null when it fits. */
function broken(position: number, c: string): string | null {
  if (position <= 4) return LETTERS.includes(c) ? null : "bank";
  if (position === 5) return c === "0" ? null : "reserved";
  return LETTERS.includes(c) || DIGITS.includes(c) ? null : "branch";
}

describe("every generated code", () => {
  it("parses into its bank and branch when it is well formed", async () => {
    await fc.assert(
      fc.property(parts, ({ bank, branch }) => {
        const ifsc = `${bank}0${branch}`;
        expect(parseIfsc(ifsc)).toEqual({ ok: true, ifsc, bank, branch });
      }),
    );
  });

  it("reads the same in small letters and with spaces anywhere", async () => {
    await fc.assert(
      fc.property(
        code,
        fc.array(fc.constantFrom("", " ", "\t", "\n", "  "), { minLength: 12, maxLength: 12 }),
        fc.array(fc.boolean(), { minLength: 11, maxLength: 11 }),
        (ifsc, gaps, small) => {
          const typed = [...ifsc]
            .map((c, i) => `${gaps[i]}${small[i] ? c.toLowerCase() : c}`)
            .join("");
          expect(parseIfsc(typed + gaps[11])).toEqual(parseIfsc(ifsc));
        },
      ),
    );
  });

  it("names the right rule and position after any one character is changed", async () => {
    await fc.assert(
      fc.property(code, fc.integer({ min: 1, max: IFSC_LENGTH }), character, (ifsc, at, c) => {
        const changed = ifsc.slice(0, at - 1) + c + ifsc.slice(at);
        const rule = broken(at, c);
        const parsed = parseIfsc(changed);
        if (rule === null) expect(parsed).toMatchObject({ ok: true, ifsc: changed });
        else
          expect(parsed).toEqual({
            ok: false,
            ifsc: changed,
            problem:
              rule === "reserved" ? { kind: "reserved", found: c } : { kind: rule, position: at },
          });
      }),
      { numRuns: 2000 },
    );
  });

  it("is refused for its length when a character is missing or extra", async () => {
    await fc.assert(
      fc.property(code, fc.integer({ min: 0, max: 10 }), character, (ifsc, at, c) => {
        const shorter = ifsc.slice(0, at) + ifsc.slice(at + 1);
        const longer = ifsc.slice(0, at) + c + ifsc.slice(at);
        for (const [text, length] of [
          [shorter, 10],
          [longer, 12],
        ] as const)
          expect(parseIfsc(text)).toMatchObject({ ok: false, problem: { kind: "length", length } });
      }),
    );
  });
});

describe("any text at all", () => {
  it("gets an answer: a code of the right shape, or one sentence", async () => {
    await fc.assert(
      fc.property(fc.string({ unit: "binary", maxLength: 40 }), (text) => {
        const parsed = parseIfsc(text);
        expect(parsed.ifsc).toBe(normalise(text));
        if (parsed.ok) expect(parsed.ifsc).toMatch(/^[A-Z]{4}0[A-Z0-9]{6}$/);
        else expect(describeProblem(parsed.problem)).toMatch(/^(An IFSC|The) .+\.$/s);
      }),
      { numRuns: 2000 },
    );
  });
});
