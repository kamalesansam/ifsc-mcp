import { describe, expect, it } from "vitest";
import { compareTags, pinFromRelease, readPin } from "../scripts/source.ts";

// GitHub's reply for release v2.0.62, cut to the fields the pin reads and the two files it takes.
const reply = {
  tag_name: "v2.0.62",
  published_at: "2026-09-01T11:55:03Z",
  html_url: "https://github.com/razorpay/ifsc/releases/tag/v2.0.62",
  draft: false,
  prerelease: false,
  assets: [
    {
      name: "by-bank.tar.gz",
      size: 11_634_543,
      state: "uploaded",
      digest: "sha256:90c10afab97341ce5c6def9266720d169b3b8cea87db5acab570be71e0cee679",
      browser_download_url:
        "https://github.com/razorpay/ifsc/releases/download/v2.0.62/by-bank.tar.gz",
    },
    {
      name: "IFSC.json",
      size: 1_089_201,
      state: "uploaded",
      digest: "sha256:7300d809d77f0c58856a856d82f7fb2afff5c215aff539664545013f0df7037a",
      browser_download_url: "https://github.com/razorpay/ifsc/releases/download/v2.0.62/IFSC.json",
    },
  ],
};

const withArchive = (change: object): object => ({
  ...reply,
  assets: reply.assets.map((a) => (a.name === "by-bank.tar.gz" ? { ...a, ...change } : a)),
});

describe("pinFromRelease", () => {
  it("reads the files and digests of a release", () => {
    const pin = pinFromRelease(reply);
    expect(pin).toMatchObject({ tag: "v2.0.62", published: "2026-09-01" });
    expect(pin.assets.list.bytes).toBe(1_089_201);
    expect(pin.assets.byBank.sha256).toMatch(/^90c10afa/);
  });

  it("refuses a release that cannot be checked", () => {
    expect(() => pinFromRelease({ ...reply, assets: [] })).toThrow(/no file called by-bank/);
    expect(() => pinFromRelease(withArchive({ digest: null }))).toThrow(/no SHA-256/);
    expect(() => pinFromRelease(withArchive({ state: "starter" }))).toThrow(/still starter/);
    expect(() => pinFromRelease({ ...reply, prerelease: true })).toThrow(/prerelease/);
  });

  it("refuses a tag that is not a version, and a file from another host", () => {
    expect(() => pinFromRelease({ ...reply, tag_name: "v2; echo" })).toThrow();
    const elsewhere = { browser_download_url: "https://example.com/by-bank.tar.gz" };
    expect(() => pinFromRelease(withArchive(elsewhere))).toThrow();
  });

  it("keeps the committed pin valid", async () => {
    await expect(readPin()).resolves.toHaveProperty("tag");
  });
});

describe("compareTags", () => {
  it("orders by number, part by part", () => {
    const tags = ["v2.0.10", "v2.0.47.1", "v2.0.9", "v2.0.48", "v2.0.47"];
    expect(tags.toSorted(compareTags)).toEqual([
      "v2.0.9",
      "v2.0.10",
      "v2.0.47",
      "v2.0.47.1",
      "v2.0.48",
    ]);
    expect(compareTags("v2.0.62", "v2.0.62")).toBe(0);
  });
});
