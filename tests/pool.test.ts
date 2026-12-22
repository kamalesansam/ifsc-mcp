import { describe, expect, it } from "vitest";
import { mapLimit } from "../src/core/pool.ts";

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

describe("mapLimit", () => {
  it("returns the results in the items' order, whichever finishes first", async () => {
    const out = await mapLimit([30, 1, 15, 1], 4, async (ms, at) => {
      await wait(ms);
      return `${at}:${ms}`;
    });
    expect(out).toEqual(["0:30", "1:1", "2:15", "3:1"]);
  });

  it("never runs more than the limit at once, and reaches it", async () => {
    let running = 0;
    let most = 0;
    await mapLimit(
      Array.from({ length: 20 }, (_, n) => n),
      3,
      async () => {
        most = Math.max(most, ++running);
        await wait(2);
        running--;
      },
    );
    expect(most).toBe(3);
  });

  it("starts nothing new after a failure and throws the first one", async () => {
    const started: number[] = [];
    const run = mapLimit([0, 1, 2, 3, 4, 5], 2, async (n) => {
      started.push(n);
      await wait(n === 1 ? 1 : 10);
      if (n === 1) throw new Error("file 1 is gone");
      return n;
    });
    await expect(run).rejects.toThrow("file 1 is gone");
    await wait(30);
    expect(started).toEqual([0, 1]);
  });

  it("handles no items, and a limit above the item count", async () => {
    expect(await mapLimit([], 6, async (n: number) => n)).toEqual([]);
    expect(await mapLimit([1, 2], 6, async (n) => n * 2)).toEqual([2, 4]);
  });

  it("refuses a limit under one", async () => {
    await expect(mapLimit([1], 0, async (n) => n)).rejects.toThrow(RangeError);
  });
});
