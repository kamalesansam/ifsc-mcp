// Replays the recorded sessions. Any difference in any reply fails: a client's config, prompt or
// parser may depend on it. If the change is meant, run npm run record and commit the new replies.

import { describe, expect, it } from "vitest";
import { TOOL_NAMES } from "../src/core/tools.ts";
import { play, readSession, sessionNames } from "./sessions.ts";

describe("recorded sessions", () => {
  it.each(sessionNames())("%s gets the recorded replies", async (name) => {
    const recorded = readSession(name);
    const played = await play(recorded);
    expect(played.exchanges).toEqual(recorded.exchanges);
  });

  it("call every tool the server has", () => {
    const called = new Set(
      sessionNames()
        .flatMap((name) => readSession(name).exchanges)
        .filter(({ send }) => send["method"] === "tools/call")
        .map(({ send }) => (send["params"] as { name: string }).name),
    );
    expect(TOOL_NAMES.filter((name) => !called.has(name))).toEqual([]);
  });
});
