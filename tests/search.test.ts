import { describe, expect, it } from "vitest";
import { compactBank, placeFiles } from "../scripts/compact.ts";
import type { UpstreamBranch } from "../scripts/schema.ts";
import type { DataSource } from "../src/core/dataset.ts";
import { READS_AT_ONCE } from "../src/core/pool.ts";
import { beginsWith, fold, resolveBank, score, search } from "../src/core/search.ts";
import { callTool } from "../src/core/tools.ts";
import { fixtureBanks, memorySource } from "./helpers.ts";

// A made-up bank for the ranking and paging tests: seven branches in one state, three files of
// up to three rows. The real rows in the fixture are too few to rank.
function row(
  code: string,
  branch: string,
  city: string,
  district: string,
  address = "",
): UpstreamBranch {
  return {
    BANK: "Test Bank",
    IFSC: code,
    BRANCH: branch,
    CENTRE: district,
    ADDRESS: address,
    CITY: city,
    DISTRICT: district,
    STATE: "KARNATAKA",
    ISO3166: "IN-KA",
    MICR: null,
    CONTACT: null,
    SWIFT: null,
    UPI: false,
    RTGS: false,
    NEFT: true,
    IMPS: false,
  };
}
const test = compactBank(
  "TEST",
  Object.fromEntries(
    [
      row("TEST0000001", "MG ROAD", "BANGALORE URBAN", "BANGALORE", "1 MG ROAD"),
      row("TEST0000002", "MYSORE", "MYSORE", "MYSORE", "SAYYAJI RAO ROAD"),
      row("TEST0000003", "BANGALORE", "BANGALORE URBAN", "BANGALORE", "KG ROAD"),
      row("TEST0000004", "BANGALORE NORTH", "BANGALORE URBAN", "YELAHANKA"),
      row("TEST0000005", "MYSORE ROAD", "BANGALORE URBAN", "BANGALORE", "MYSORE ROAD"),
      row("TEST0000006", "BANGALORE RURAL", "BANGALORE RURAL", "DEVANAHALLI"),
      row("TEST0000007", "UDUPI", "UDUPI", "UDUPI", "CAR STREET"),
    ].map((r) => [r.IFSC, r]),
  ),
  3,
);
const source = () => memorySource([...fixtureBanks(), test]);
const codes = (data: Record<string, unknown>): string[] =>
  (data["branches"] as { ifsc: string }[]).map((b) => b.ifsc);

describe("place files", () => {
  it("list every city and district value with the chunks that hold it, per state", () => {
    expect(test.entry.states).toEqual(["KARNATAKA"]);
    const file = Object.fromEntries(test.places[0] ?? []);
    expect(file["BANGALORE URBAN"]).toEqual([0, 1]);
    expect(file["BANGALORE"]).toEqual([0, 1]);
    expect(file["UDUPI"]).toEqual([2]);
    expect(file["DEVANAHALLI"]).toEqual([1]);
  });

  it("sort states and places so the build writes the same files every time", () => {
    const sbin = fixtureBanks().find((b) => b.entry.code === "SBIN");
    expect(sbin?.entry.states).toEqual(["GUJARAT", "TRIPURA", "UTTAR PRADESH", "WEST BENGAL"]);
    expect(placeFiles([]).states).toEqual([]);
  });
});

describe("resolveBank", () => {
  it("takes a code, or a part of a name that names one bank", async () => {
    const index = await source().index();
    expect(resolveBank(index, "hdfc").code).toBe("HDFC");
    expect(resolveBank(index, "state bank").code).toBe("SBIN");
    expect(() => resolveBank(index, "bank")).toThrow(
      '3 banks match "bank": Test Bank (TEST), State Bank of India (SBIN), HDFC Bank (HDFC). Give the four-letter code.',
    );
    expect(() => resolveBank(index, "zzzz")).toThrow('No bank\'s code or name matches "zzzz".');
  });
});

describe("search_branches", () => {
  it("ranks an exact branch name first, then exact places, then by code", async () => {
    const { data, error } = await callTool(source(), "search_branches", {
      bank: "TEST",
      place: "bangalore",
    });
    expect(error).toBeUndefined();
    // 0003 is named BANGALORE (4) in BANGALORE (2); 0001 and 0005 are in BANGALORE (2);
    // 0004 and 0006 start with the name (1) in a place that only starts with it.
    expect(codes(data)).toEqual([
      "TEST0000003",
      "TEST0000001",
      "TEST0000005",
      "TEST0000004",
      "TEST0000006",
    ]);
    expect(data).toMatchObject({ total_matches: 5, place: "BANGALORE", next_cursor: null });
  });

  it("ranks by the words when they are given", async () => {
    const { data } = await callTool(source(), "search_branches", {
      bank: "TEST",
      text: "mysore",
    });
    // MYSORE is the branch name of 0002 (4); MYSORE ROAD starts with it (1).
    expect(codes(data)).toEqual(["TEST0000002", "TEST0000005"]);
  });

  it("needs every word in the branch name or address", async () => {
    const { data } = await callTool(source(), "search_branches", {
      bank: "TEST",
      text: "road mg",
    });
    expect(codes(data)).toEqual(["TEST0000001"]);
  });

  it("matches whole words and whole leading words of a place, not parts of them", async () => {
    expect(
      (await callTool(source(), "search_branches", { bank: "TEST", text: "mysor" })).data,
    ).toMatchObject({ total_matches: 0 });
    expect(
      (await callTool(source(), "search_branches", { bank: "TEST", place: "bangal" })).data,
    ).toMatchObject({ total_matches: 0 });
    expect(beginsWith("BANGALORE URBAN", "BANGALORE")).toBe(true);
    expect(beginsWith("BANGALOREAN", "BANGALORE")).toBe(false);
  });

  it("filters by state with the dataset's own spelling, in any case", async () => {
    const { data } = await callTool(source(), "search_branches", {
      bank: "SBIN",
      state: "west  bengal",
    });
    expect(codes(data)).toEqual(["SBIN0000001"]);
    expect(data).toMatchObject({ state: "WEST BENGAL", files_read: 1, files_in_bank: 2 });
  });

  it("reads only the chunks the place file names", async () => {
    const s = source();
    const { data } = await callTool(s, "search_branches", {
      bank: "TEST",
      state: "KARNATAKA",
      place: "udupi",
    });
    expect(codes(data)).toEqual(["TEST0000007"]);
    expect(s.reads).toEqual(["TEST/state-0", "TEST/2"]);
  });

  it("matches the district when the city field holds something else", async () => {
    const { data } = await callTool(source(), "search_branches", {
      bank: "HDFC",
      place: "surat",
    });
    expect(codes(data)).toEqual(["HDFC0CAACOB"]);
  });

  it("pages across chunk boundaries with a cursor, and every match appears once", async () => {
    const seen: string[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 10; page++) {
      const { data, error } = await callTool(source(), "search_branches", {
        bank: "TEST",
        limit: 2,
        ...(cursor === undefined ? {} : { cursor }),
      });
      expect(error).toBeUndefined();
      seen.push(...codes(data));
      cursor = (data["next_cursor"] as string | null) ?? undefined;
      if (cursor === undefined) break;
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `TEST000000${n}`));
  });

  it("refuses a cursor from another search, and one it did not give out", async () => {
    const first = await callTool(source(), "search_branches", { bank: "TEST", limit: 2 });
    const cursor = first.data["next_cursor"] as string;
    expect(
      (await callTool(source(), "search_branches", { bank: "TEST", text: "road", cursor })).error,
    ).toBe("The cursor belongs to another search. Start again without a cursor.");
    expect(
      (await callTool(source(), "search_branches", { bank: "TEST", cursor: "abc" })).error,
    ).toBe("The cursor is not one this server gave out.");
  });

  it("says when a bank has no branches in a state, and returns nothing for an unknown place", async () => {
    expect(
      (await callTool(source(), "search_branches", { bank: "HDFC", state: "Kerala" })).error,
    ).toBe(
      "HDFC Bank (HDFC) has no branches in KERALA in release v2.0.62. Its branches are in 1 state.",
    );
    const { data, error } = await callTool(source(), "search_branches", {
      bank: "TEST",
      place: "goa",
    });
    expect(error).toBeUndefined();
    expect(data).toMatchObject({ total_matches: 0, returned: 0, files_read: 0, branches: [] });
  });

  it("caps the page size at 50", async () => {
    expect(
      (await callTool(source(), "search_branches", { bank: "TEST", limit: 51 })).error,
    ).toMatch(/^The arguments do not fit search_branches/);
  });
});

describe("score", () => {
  it("adds the name and place parts", async () => {
    const { hits } = await search(source(), { bank: "TEST", place: "bangalore" });
    expect(hits.map((h) => h.score)).toEqual([6, 2, 2, 1, 1]);
    const first = hits[0]?.branch;
    if (first) expect(score(first, null, [])).toBe(0);
    expect(fold("  bangalore   urban ")).toBe("BANGALORE URBAN");
  });
});

// Twenty branches in one town, one row a file, so a search reads twenty files.
const wide = compactBank(
  "WIDE",
  Object.fromEntries(
    Array.from({ length: 20 }, (_, n) => {
      const r = row(
        `WIDE00000${String(n + 1).padStart(2, "0")}`,
        `HUBLI ${n + 1}`,
        "HUBLI",
        "DHARWAD",
      );
      return [r.IFSC, r];
    }),
  ),
  1,
);

/** A source whose files take a while and come back out of order, counting how many are open. */
function slowSource(): DataSource & { reads: string[]; most: () => number } {
  const inner = memorySource([wide, test]);
  let open = 0;
  let most = 0;
  const held = async <T>(ms: number, read: () => Promise<T>): Promise<T> => {
    most = Math.max(most, ++open);
    await new Promise((done) => setTimeout(done, ms));
    open--;
    return read();
  };
  return {
    reads: inner.reads,
    most: () => most,
    index: () => inner.index(),
    // Later files answer sooner, the worst order for a search that trusts arrival.
    chunk: (bank, n) => held(20 - n, () => inner.chunk(bank, n)),
    places: (bank, state) => held(1, () => inner.places(bank, state)),
  };
}

describe("reading a bank's files", () => {
  it("reads several at once, never more than the limit, and ranks as if read in order", async () => {
    const slow = slowSource();
    const outcome = await search(slow, { bank: "WIDE", place: "hubli" });
    const plain = await search(memorySource([wide, test]), { bank: "WIDE", place: "hubli" });
    expect(outcome.filesRead).toBe(20);
    expect(slow.most()).toBe(READS_AT_ONCE);
    expect(outcome.hits.map((h) => h.branch.ifsc)).toEqual(plain.hits.map((h) => h.branch.ifsc));
    expect(outcome.hits[0]?.branch.ifsc).toBe("WIDE0000001");
  });

  it("reads no file twice, with or without a match", async () => {
    for (const place of ["hubli", "nowhere"]) {
      const s = memorySource([wide, test]);
      await search(s, { bank: "WIDE", place });
      expect(new Set(s.reads).size).toBe(s.reads.length);
    }
  });

  it("fails the search when one file cannot be read", async () => {
    const s = memorySource([wide, test]);
    const broken: DataSource = {
      ...s,
      chunk: (bank, n) => (n === 3 ? Promise.reject(new Error("HTTP 503")) : s.chunk(bank, n)),
    };
    await expect(search(broken, { bank: "WIDE", place: "hubli" })).rejects.toThrow("HTTP 503");
  });
});
