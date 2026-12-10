import { describe, expect, it } from "vitest";
import { readTar } from "../scripts/tar.ts";

function header(name: string, size: number, type = "0"): Uint8Array {
  const h = new Uint8Array(512);
  const put = (text: string, at: number) => h.set(new TextEncoder().encode(text), at);
  put(name, 0);
  put(size.toString(8).padStart(11, "0"), 124);
  put(type, 156);
  return h;
}

function tar(files: [string, string, string?][]): Uint8Array {
  const parts: Uint8Array[] = [];
  for (const [name, body, type] of files) {
    const data = new TextEncoder().encode(body);
    parts.push(header(name, data.length, type));
    const padded = new Uint8Array(Math.ceil(data.length / 512) * 512);
    padded.set(data);
    parts.push(padded);
  }
  parts.push(new Uint8Array(1024));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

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
