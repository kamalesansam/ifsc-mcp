import { describe, expect, it } from "vitest";
import { compactBank, expandList, reconcile } from "../scripts/compact.ts";
import { fixture, fixtureBanks } from "./helpers.ts";

describe("compactBank", () => {
  it("sorts rows by code and splits them into chunks", () => {
    const sbin = compactBank("SBIN", fixture["SBIN"] ?? {}, 2);
    expect(sbin.entry).toMatchObject({
      code: "SBIN",
      name: "State Bank of India",
      branches: 4,
      chunks: ["000001", "000003"],
    });
    expect(sbin.chunks.map((c) => c.rows.map((r) => r[0]))).toEqual([
      ["000001", "000002"],
      ["000003", "005181"],
    ]);
  });

  it("names a code after the bank most of its rows belong to", () => {
    const hdfc = compactBank("HDFC", fixture["HDFC"] ?? {}, 10);
    expect(hdfc.entry.name).toBe("HDFC Bank");
    expect(hdfc.chunks[0]?.names).toEqual(["HDFC Bank", "Akhand Anand Co.op Bank"]);
  });

  it("keeps a missing bank name as null", () => {
    const tngb = compactBank("TNGB", fixture["TNGB"] ?? {}, 10);
    expect(tngb.entry.name).toBeNull();
    expect(tngb.chunks[0]?.names).toEqual([null]);
  });

  it("writes numbers as text and empty values as null", () => {
    const sbin = compactBank("SBIN", fixture["SBIN"] ?? {}, 10);
    const row = sbin.chunks[0]?.rows.find((r) => r[0] === "005181");
    expect(typeof row?.[8]).toBe("string");
    expect(sbin.chunks[0]?.rows[0]?.[8]).toBeNull();
  });

  it("refuses a row filed under another bank or a malformed code", () => {
    const row = fixture["SBIN"]?.["SBIN0000001"];
    if (!row) throw new Error("fixture");
    expect(() => compactBank("HDFC", { SBIN0000001: row }, 10)).toThrow(/another bank/);
    expect(() => compactBank("SBIN", { SBIN000001: row }, 10)).toThrow(/well-formed/);
    expect(() => compactBank("SBIN", { SBIN0000002: row }, 10)).toThrow(/says SBIN0000001/);
  });
});

describe("reconcile", () => {
  it("passes when the files hold exactly the listed codes", () => {
    const listed = expandList({ SBIN: [1, 2, 3, 5181], HDFC: [1, 2, "CAACOB"], TNGB: [1] });
    expect(() => reconcile(fixtureBanks(), listed)).not.toThrow();
  });

  it("fails on a code missing from either side", () => {
    expect(() =>
      reconcile(fixtureBanks(), expandList({ SBIN: [1, 2, 3], HDFC: [1, 2, "CAACOB"], TNGB: [1] })),
    ).toThrow(/SBIN0005181/);
    expect(() =>
      reconcile(
        fixtureBanks(),
        expandList({ SBIN: [1, 2, 3, 5181, 9], HDFC: [1, 2, "CAACOB"], TNGB: [1] }),
      ),
    ).toThrow(/8 codes and the release's list 9/);
  });
});
