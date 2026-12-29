// What npm and the MCP Registry read must agree. The registry checks that `mcpName` in the
// published package equals the name in server.json, and a version that differs between the three
// places would publish one release under two numbers.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readSession } from "./sessions.ts";

const read = (name: string): Record<string, unknown> =>
  JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8")) as Record<
    string,
    unknown
  >;
const pkg = read("package.json");
const listing = read("server.json");
const entry = (listing["packages"] as Record<string, unknown>[])[0] ?? {};

describe("the package and its registry listing", () => {
  it("can be published, with only the built server inside", () => {
    expect(pkg["private"]).toBeUndefined();
    expect(pkg["files"]).toEqual(["build"]);
  });

  it("carry one name", () => {
    expect(pkg["mcpName"]).toBe("io.github.kamalesansam/ifsc-mcp");
    expect(listing["name"]).toBe(pkg["mcpName"]);
    expect(entry["registryType"]).toBe("npm");
    expect(entry["identifier"]).toBe(pkg["name"]);
  });

  it("carry one version, the one the server reports", () => {
    // The recorded reply to `initialize`. tests/contract.test.ts fails if the server stops giving it.
    const [first] = readSession("initialize-2025-11-25").exchanges;
    const reply = first?.reply as { result: { serverInfo: { version: string } } } | undefined;
    const reported = reply?.result.serverInfo.version;
    expect(reported).toBe(pkg["version"]);
    expect(listing["version"]).toBe(pkg["version"]);
    expect(entry["version"]).toBe(pkg["version"]);
  });

  it("describe the server within the registry's 100 characters", () => {
    expect((listing["description"] as string).length).toBeLessThanOrEqual(100);
  });
});
