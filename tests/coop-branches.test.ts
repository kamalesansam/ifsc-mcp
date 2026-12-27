import { describe, expect, it } from "vitest";
import { compactBank } from "../scripts/compact.ts";
import { countCoopBranches, isCoopBankName } from "../src/coop-branches.ts";
import { bankInBranchName, fixture, memorySource } from "./helpers.ts";

// Branch names from release v2.0.62.
describe("isCoopBankName", () => {
  it.each([
    "PUNE DISTRICT CENTRAL COOP BANK",
    "KHORDHA CENTRAL CO OPERATIVE BANK LTD",
    "SANGLI DCC BANK LTD SANGLI KUMBHARI",
    "BHANDARA DCCB DIGHORI",
    "MAHISHMATI NAGRIK SAHAKARI BANK",
  ])("takes %s for a co-operative bank", (name) => expect(isCoopBankName(name)).toBe(true));

  it.each(["BANK STREET", "SAHAKAR NAGAR", "SAHKAR MARG JAIPUR", "BARABANKI"])(
    "takes %s for a place",
    (name) => expect(isCoopBankName(name)).toBe(false),
  );
});

describe("countCoopBranches", () => {
  it("counts a co-operative bank's branch only where the row names the larger bank", async () => {
    // HDFC0CAACOB names its own bank already, so it is not one of them.
    expect(await countCoopBranches(memorySource())).toBe(0);
    const hdfc = compactBank("HDFC", { ...fixture["HDFC"], ...bankInBranchName }, 2);
    expect(await countCoopBranches(memorySource([hdfc]))).toBe(1);
  });

  it("leaves out the branches of a bank that is a co-operative bank itself", async () => {
    const banks = [compactBank("HDFC", bankInBranchName, 2)];
    banks[0]!.entry.name = banks[0]!.chunks[0]!.names[0] =
      "Pune District Central Co-operative Bank";
    expect(await countCoopBranches(memorySource(banks))).toBe(0);
  });
});
