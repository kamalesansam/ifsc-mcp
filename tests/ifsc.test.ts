import { describe, expect, it } from "vitest";
import { describeProblem, normalise, parseIfsc } from "../src/core/ifsc.ts";

describe("parseIfsc", () => {
  it("splits a well-formed code into bank and branch", () => {
    expect(parseIfsc("SBIN0000001")).toEqual({
      ok: true,
      ifsc: "SBIN0000001",
      bank: "SBIN",
      branch: "000001",
    });
  });

  it("accepts lower case and spaces", () => {
    expect(normalise(" sbin 0000 001 ")).toBe("SBIN0000001");
    expect(parseIfsc("hdfc0caacob")).toMatchObject({ ok: true, bank: "HDFC", branch: "CAACOB" });
  });

  it("names the rule a code breaks", () => {
    expect(parseIfsc("SBIN000001")).toMatchObject({
      ok: false,
      problem: { kind: "length", length: 10 },
    });
    expect(parseIfsc("SB1N0000001")).toMatchObject({
      ok: false,
      problem: { kind: "bank", position: 3 },
    });
    expect(parseIfsc("SBINO000001")).toMatchObject({
      ok: false,
      problem: { kind: "reserved", found: "O" },
    });
    expect(parseIfsc("SBIN00000-1")).toMatchObject({
      ok: false,
      problem: { kind: "branch", position: 10 },
    });
  });

  it("says each problem in one sentence", () => {
    expect(describeProblem({ kind: "length", length: 10 })).toBe(
      "An IFSC has 11 characters. This one has 10.",
    );
    expect(describeProblem({ kind: "reserved", found: "O" })).toBe(
      'The fifth character is always a zero. This one is "O".',
    );
  });

  it("does not let a long paste through", () => {
    expect(parseIfsc("x".repeat(500))).toMatchObject({
      ok: false,
      problem: { kind: "length", length: 500 },
    });
  });
});
