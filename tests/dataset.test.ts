import { describe, expect, it } from "vitest";
import {
  chunkFor,
  decodeSystems,
  encodeSystems,
  findBranch,
  nearestCodes,
} from "../src/core/dataset.ts";
import { fixtureBanks, memorySource } from "./helpers.ts";

describe("payment systems", () => {
  it("round-trip through one number", () => {
    const all = { upi: true, rtgs: false, neft: true, imps: false };
    expect(decodeSystems(encodeSystems(all))).toEqual(all);
    expect(encodeSystems({ upi: true, rtgs: true, neft: true, imps: true })).toBe(15);
  });
});

describe("chunkFor", () => {
  it("picks the last chunk that starts at or before the code", () => {
    const starts = ["000001", "000500", "A00000"];
    expect(chunkFor(starts, "000001")).toBe(0);
    expect(chunkFor(starts, "000499")).toBe(0);
    expect(chunkFor(starts, "000500")).toBe(1);
    expect(chunkFor(starts, "ZZZZZZ")).toBe(2);
    expect(chunkFor(starts, "000000")).toBe(-1);
  });
});

describe("findBranch", () => {
  it("reads exactly one chunk for a lookup", async () => {
    const source = memorySource();
    const branch = await findBranch(source, "SBIN", "005181");
    expect(branch?.branch).toBeTruthy();
    expect(source.reads).toEqual(["SBIN/1"]);
  });

  it("returns the bank that runs a branch, not only the bank whose code it uses", async () => {
    const branch = await findBranch(memorySource(), "HDFC", "CAACOB");
    expect(branch).toMatchObject({
      ifsc: "HDFC0CAACOB",
      bank_code: "HDFC",
      bank: "Akhand Anand Co.op Bank",
    });
  });

  it("finds nothing for an unknown bank or branch", async () => {
    expect(await findBranch(memorySource(), "ZZZZ", "000001")).toBeUndefined();
    expect(await findBranch(memorySource(), "SBIN", "000004")).toBeUndefined();
  });
});

describe("nearestCodes", () => {
  it("offers the codes either side of a missing one", async () => {
    const chunk = await memorySource(fixtureBanks(10)).chunk("SBIN", 0);
    expect(nearestCodes("SBIN", chunk, "000004", 2)).toEqual(["SBIN0000003", "SBIN0005181"]);
    expect(nearestCodes("SBIN", chunk, "000000", 2)).toEqual(["SBIN0000001", "SBIN0000002"]);
    expect(nearestCodes("SBIN", chunk, "ZZZZZZ", 1)).toEqual(["SBIN0005181"]);
  });
});

describe("the index stats", () => {
  it("counts branches run by another bank and branches with no bank name", async () => {
    expect((await memorySource().index()).stats).toEqual({
      runByOtherBank: 1,
      unnamedBranches: 1,
      unnamedBanks: 1,
    });
  });
});
