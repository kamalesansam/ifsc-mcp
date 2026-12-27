import { describe, expect, it } from "vitest";
import { callTool, toCallToolResult } from "../src/core/tools.ts";
import { compactBank } from "../scripts/compact.ts";
import { bankInBranchName, fixture, memorySource } from "./helpers.ts";

describe("lookup_ifsc", () => {
  it("returns the branch with its payment systems and the release", async () => {
    const { data, error } = await callTool(memorySource(), "lookup_ifsc", { ifsc: "sbin0000001" });
    expect(error).toBeUndefined();
    expect(data).toMatchObject({
      ifsc: "SBIN0000001",
      bank: "State Bank of India",
      branch: "KOLKATA MAIN",
      city: "KOLKATA",
      state: "WEST BENGAL",
      micr: "700002021",
      payment_systems: { upi: true, rtgs: true, neft: true, imps: true },
      release: "v2.0.62",
    });
  });

  it("explains a malformed code without reading any data", async () => {
    const source = memorySource();
    const { error } = await callTool(source, "lookup_ifsc", { ifsc: "SBINO000001" });
    expect(error).toBe('The fifth character is always a zero. This one is "O".');
    expect(source.reads).toEqual([]);
  });

  it("says whether the bank or only the branch is unknown", async () => {
    expect((await callTool(memorySource(), "lookup_ifsc", { ifsc: "SBIN0000004" })).error).toBe(
      "State Bank of India (SBIN) has no branch with the code SBIN0000004 in release v2.0.62.",
    );
    expect((await callTool(memorySource(), "lookup_ifsc", { ifsc: "ZZZZ0000001" })).error).toBe(
      "No bank uses the code ZZZZ in release v2.0.62.",
    );
  });
});

describe("validate_ifsc", () => {
  it("separates shape, bank and existence", async () => {
    expect(
      (await callTool(memorySource(), "validate_ifsc", { ifsc: "SBIN0000001" })).data,
    ).toMatchObject({
      valid_format: true,
      bank_code_belongs_to: "State Bank of India",
      exists: true,
      bank_in_list: "State Bank of India",
      branch: "KOLKATA MAIN",
    });
    expect(
      (await callTool(memorySource(), "validate_ifsc", { ifsc: "SBIN0999999" })).data,
    ).toMatchObject({ valid_format: true, bank_code: "SBIN", exists: false });
    expect(
      (await callTool(memorySource(), "validate_ifsc", { ifsc: "SBIN000001" })).data,
    ).toMatchObject({
      valid_format: false,
      problem: "An IFSC has 11 characters. This one has 10.",
      exists: false,
    });
  });
});

describe("a code borrowed from a larger bank", () => {
  it("comes with both banks, each under a name that says which one it is", async () => {
    const borrowed = { ifsc: "HDFC0CAACOB" };
    expect((await callTool(memorySource(), "lookup_ifsc", borrowed)).data).toMatchObject({
      bank: "Akhand Anand Co.op Bank",
      bank_code_belongs_to: "HDFC Bank",
    });
    expect((await callTool(memorySource(), "validate_ifsc", borrowed)).data).toMatchObject({
      bank_in_list: "Akhand Anand Co.op Bank",
      bank_code_belongs_to: "HDFC Bank",
      branch: "Akhand Anand Co.op Bank IMPS",
    });
  });

  it("comes with the branch name where the list names only the larger bank", async () => {
    const hdfc = compactBank("HDFC", { ...fixture["HDFC"], ...bankInBranchName }, 2);
    const lent = { ifsc: "HDFC0CPD182" };
    const branch = "PUNE DISTRICT CENTRAL COOP BANK";
    expect((await callTool(memorySource([hdfc]), "lookup_ifsc", lent)).data).toMatchObject({
      bank: "HDFC Bank",
      bank_code_belongs_to: "HDFC Bank",
      branch,
    });
    expect((await callTool(memorySource([hdfc]), "validate_ifsc", lent)).data).toMatchObject({
      bank_in_list: "HDFC Bank",
      bank_code_belongs_to: "HDFC Bank",
      branch,
    });
  });

  it("gets the same two banks and the same branch from both tools, for every code", async () => {
    for (const file of Object.values(fixture)) {
      for (const ifsc of Object.keys(file)) {
        const lookup = (await callTool(memorySource(), "lookup_ifsc", { ifsc })).data;
        const check = (await callTool(memorySource(), "validate_ifsc", { ifsc })).data;
        expect([check["bank_in_list"], check["bank_code_belongs_to"], check["branch"]]).toEqual([
          lookup["bank"],
          lookup["bank_code_belongs_to"],
          lookup["branch"],
        ]);
      }
    }
  });
});

describe("list_banks", () => {
  it("lists banks largest first with the totals", async () => {
    const { data } = await callTool(memorySource(), "list_banks", {});
    expect(data).toMatchObject({ total_banks: 3, total_branches: 8, matching_banks: 3 });
    expect((data["banks"] as { code: string }[]).map((b) => b.code)).toEqual([
      "SBIN",
      "HDFC",
      "TNGB",
    ]);
  });

  it("filters by name or code and limits the list", async () => {
    expect(
      (await callTool(memorySource(), "list_banks", { query: "state bank" })).data,
    ).toMatchObject({ matching_banks: 1, banks: [{ code: "SBIN", branches: 4 }] });
    expect((await callTool(memorySource(), "list_banks", { query: "hd" })).data).toMatchObject({
      matching_banks: 1,
    });
    expect((await callTool(memorySource(), "list_banks", { limit: 1 })).data["banks"]).toHaveLength(
      1,
    );
  });
});

describe("callTool", () => {
  it("rejects unknown tools and bad arguments in a sentence", async () => {
    expect((await callTool(memorySource(), "delete_bank", {})).error).toBe(
      "There is no tool called delete_bank.",
    );
    expect((await callTool(memorySource(), "list_banks", { limit: 0 })).error).toMatch(
      /^The arguments do not fit list_banks/,
    );
  });

  it("marks errors the way the server sends them", async () => {
    const result = toCallToolResult(await callTool(memorySource(), "lookup_ifsc", { ifsc: "x" }));
    expect(result).toEqual({
      content: [{ type: "text", text: "An IFSC has 11 characters. This one has 1." }],
      isError: true,
    });
  });
});
