import { describe, expect, it } from "vitest";
import { readTar } from "../scripts/tar.ts";
import { tar } from "./helpers.ts";

describe("readTar", () => {
  it("reads regular files and skips directories", () => {
    const entries = readTar(
      tar([
        ["by-bank/", "", "5"],
        ["by-bank/SBIN.json", '{"a":1}'],
        ["by-bank/HDFC.json", "x".repeat(700)],
      ]),
    );
    expect(entries.map((e) => [e.name, e.data.length])).toEqual([
      ["by-bank/SBIN.json", 7],
      ["by-bank/HDFC.json", 700],
    ]);
    expect(new TextDecoder().decode(entries[0]?.data)).toBe('{"a":1}');
  });

  it("fails on an archive cut short", () => {
    const whole = tar([["a.json", "x".repeat(700)]]);
    expect(() => readTar(whole.subarray(0, 900))).toThrow(/ends inside a.json/);
  });
});
