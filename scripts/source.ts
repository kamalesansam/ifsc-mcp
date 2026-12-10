// The dataset release this build reads. The digests are the ones GitHub reports for the release
// assets; the build stops if a download does not match. A new release is a reviewed change here.

export const RELEASE = {
  tag: "v2.0.62",
  published: "2026-09-01",
  url: "https://github.com/razorpay/ifsc/releases/tag/v2.0.62",
} as const;

export const ASSETS = {
  byBank: {
    url: "https://github.com/razorpay/ifsc/releases/download/v2.0.62/by-bank.tar.gz",
    sha256: "90c10afab97341ce5c6def9266720d169b3b8cea87db5acab570be71e0cee679",
    bytes: 11_634_543,
  },
  list: {
    url: "https://github.com/razorpay/ifsc/releases/download/v2.0.62/IFSC.json",
    sha256: "7300d809d77f0c58856a856d82f7fb2afff5c215aff539664545013f0df7037a",
    bytes: 1_089_201,
  },
} as const;

/** Rows per chunk file. A lookup reads the index and one chunk. */
export const CHUNK_ROWS = 1000;
