import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type CompactBank, compactBank } from "../scripts/compact.ts";
import { diffReleases } from "../scripts/diff.ts";
import { makeReport, type Report, reportMarkdown, warnings } from "../scripts/report.ts";
import { checkBankFile, unknownFields, type UpstreamBranch } from "../scripts/schema.ts";
import type { Pin } from "../scripts/source.ts";
import { fixture, fixtureBanks } from "./helpers.ts";

const row = (code: string): UpstreamBranch => {
  const found = fixture[code.slice(0, 4)]?.[code];
  if (!found) throw new Error(`no ${code} in the fixture`);
  return found;
};

const bank = (code: string, rows: UpstreamBranch[]): CompactBank =>
  compactBank(code, Object.fromEntries(rows.map((r) => [r.IFSC, r])), 2);

describe("checkBankFile", () => {
  it("accepts real rows", () => {
    for (const [code, file] of Object.entries(fixture))
      expect(() => checkBankFile(code, file)).not.toThrow();
  });

  it("names the row and the field that broke", () => {
    const { CITY: _, ...noCity } = row("SBIN0000001");
    const broken = { SBIN0000001: noCity, SBIN0000002: { ...row("SBIN0000002"), UPI: "yes" } };
    expect(() => checkBankFile("SBIN", broken)).toThrow(
      /2 rows do not.*SBIN0000001 CITY.*SBIN0000002 UPI/,
    );
  });

  it("reports a field it does not know without stopping", () => {
    const file = checkBankFile("SBIN", { SBIN0000001: { ...row("SBIN0000001"), LEI: "x" } });
    expect(unknownFields(file)).toEqual(["LEI"]);
  });
});

describe("diffReleases", () => {
  it("finds nothing between a release and itself, however it is cut into files", () => {
    const diff = diffReleases(fixtureBanks(2), fixtureBanks(3));
    expect(diff).toMatchObject({ added: [], removed: [], changed: 0, fields: [], banks: [] });
    expect(diff.before).toBe(diff.after);
  });

  it("counts a branch once however many fields changed, and each field by itself", () => {
    const from = [bank("SBIN", [row("SBIN0000001"), row("SBIN0000002"), row("SBIN0000003")])];
    const first = row("SBIN0000001");
    const to = [
      bank("SBIN", [
        { ...first, CITY: "ELSEWHERE", UPI: !first.UPI },
        row("SBIN0000002"),
        row("SBIN0005181"),
      ]),
    ];
    const diff = diffReleases(from, to);
    expect(diff).toMatchObject({
      before: 3,
      after: 3,
      added: ["SBIN0005181"],
      removed: ["SBIN0000003"],
      changed: 1,
      banks: [{ code: "SBIN", before: 3, after: 3, added: 1, removed: 1, changed: 1 }],
    });
    expect(diff.fields.map((f) => [f.field, f.branches])).toEqual([
      ["city", 1],
      ["upi", 1],
    ]);
    expect(diff.fields[0]?.examples).toEqual([
      { ifsc: "SBIN0000001", from: first.CITY, to: "ELSEWHERE" },
    ]);
  });

  it("ignores a number that becomes the same text, and spaces around a value", () => {
    const b = row("SBIN0000001");
    const from = [bank("SBIN", [{ ...b, MICR: 700002021 }])];
    const to = [bank("SBIN", [{ ...b, MICR: " 700002021 " }])];
    expect(diffReleases(from, to).changed).toBe(0);
  });

  it("names the bank codes that came and went", () => {
    const all = fixtureBanks();
    const without = all.filter((b) => b.entry.code !== "TNGB");
    expect(diffReleases(all, without)).toMatchObject({ banksRemoved: ["TNGB"], banksAdded: [] });
    expect(diffReleases(without, all)).toMatchObject({ banksRemoved: [], banksAdded: ["TNGB"] });
  });

  it("notices a bank whose name flips though no branch changed", () => {
    const own = { ...row("SBIN0000001"), BANK: "Own Bank" };
    const others = ["SBIN0000002", "SBIN0000003"].map((c) => ({ ...row(c), BANK: "Guest Bank" }));
    const diff = diffReleases([bank("SBIN", [own])], [bank("SBIN", [own, ...others])]);
    expect(diff.changed).toBe(0);
    expect(diff.banksRenamed).toEqual([{ code: "SBIN", from: "Own Bank", to: "Guest Bank" }]);
  });
});

describe("the recorded pair, v2.0.61 to v2.0.62", () => {
  const kept = JSON.parse(
    readFileSync(new URL("../reports/v2.0.62.json", import.meta.url), "utf8"),
  ) as Report;

  // Counted apart from this code, with a separate script over the same two downloads. CI
  // rebuilds the report from the releases themselves (npm run sync -- verify).
  it("holds the counts taken independently", () => {
    const { diff } = kept;
    expect([diff.before, diff.added.length, diff.removed.length, diff.after]).toEqual([
      182_757, 495, 38, 183_214,
    ]);
    expect(diff.changed).toBe(428);
    expect(Object.fromEntries(diff.fields.map((f) => [f.field, f.branches]))).toEqual({
      neft: 238,
      address: 168,
      branch: 85,
      district: 39,
      city: 37,
      micr: 25,
      contact: 20,
      upi: 4,
      rtgs: 3,
      state: 1,
    });
  });

  it("adds up, in the release and in every bank", () => {
    const { diff } = kept;
    expect(diff.before + diff.added.length - diff.removed.length).toBe(diff.after);
    for (const b of diff.banks) expect(b.before + b.added - b.removed).toBe(b.after);
    const sum = (key: "added" | "removed" | "changed"): number =>
      diff.banks.reduce((n, b) => n + b[key], 0);
    expect([sum("added"), sum("removed"), sum("changed")]).toEqual([495, 38, 428]);
  });
});

describe("the report", () => {
  const pin = (tag: string): Pin => {
    const file = {
      url: `https://github.com/razorpay/ifsc/${tag}`,
      sha256: "0".repeat(64),
      bytes: 1,
    };
    const url = `https://github.com/razorpay/ifsc/releases/tag/${tag}`;
    return { tag, published: "2026-09-01", url, assets: { byBank: file, list: file } };
  };
  const report = (from: CompactBank[], to: CompactBank[], newFields: string[] = []): Report =>
    makeReport(
      { pin: pin("v1.0.1"), banks: from, newFields: [] },
      { pin: pin("v1.0.2"), banks: to, newFields },
      diffReleases(from, to),
    );

  it("says so when nothing stands out", () => {
    const same = report(fixtureBanks(), fixtureBanks());
    expect(warnings(same)).toEqual([]);
    expect(reportMarkdown(same)).toContain("Nothing stands out");
  });

  it("puts a lost bank, lost branches and unknown fields first", () => {
    const left = fixtureBanks().filter((b) => b.entry.code !== "TNGB");
    const found = warnings(report(fixtureBanks(), left, ["LEI"])).join(" ");
    expect(found).toMatch(/drops 1 branch of 8/);
    expect(found).toContain("Bank code TNGB is gone.");
    expect(found).toContain("`LEI`");
  });

  it("calls out a small bank that loses a large share", () => {
    const all = ["SBIN0000001", "SBIN0000002", "SBIN0000003"].map(row);
    const found = warnings(report([bank("SBIN", all)], [bank("SBIN", all.slice(1))]));
    expect(found.join(" ")).toMatch(/\(SBIN\) loses 1 branch of 3/);
  });

  it("keeps text from the dataset inside its table cell", () => {
    const b = row("SBIN0000001");
    const to = [bank("SBIN", [{ ...b, BRANCH: "A|B `@someone`\n# x" }])];
    expect(reportMarkdown(report([bank("SBIN", [b])], to))).toContain("`A\\|B '@someone' # x`");
  });
});
