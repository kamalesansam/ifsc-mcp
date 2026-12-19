// Starts the real server over stdio and talks to it with the MCP client, so the tools are
// checked as an assistant would call them.

import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callTool, toCallToolResult } from "../src/core/tools.ts";
import { memorySource, writeDataDir } from "./helpers.ts";

const dir = mkdtempSync(join(tmpdir(), "ifsc-mcp-"));
writeDataDir(dir);
const client = new Client({ name: "ifsc-mcp-test", version: "0.1.0" });

beforeAll(async () => {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["src/server.ts"],
      env: { IFSC_DATA_DIR: dir },
      stderr: "pipe",
    }),
  );
}, 20_000);

afterAll(async () => {
  await client.close();
});

describe("the stdio server", () => {
  it("lists the four tools with their input schemas", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).toSorted()).toEqual([
      "list_banks",
      "lookup_ifsc",
      "search_branches",
      "validate_ifsc",
    ]);
    expect(tools.find((t) => t.name === "lookup_ifsc")?.inputSchema).toMatchObject({
      type: "object",
      required: ["ifsc"],
    });
  });

  it.each([
    ["lookup_ifsc", { ifsc: "HDFC0CAACOB" }],
    ["lookup_ifsc", { ifsc: "SBIN0000004" }],
    ["validate_ifsc", { ifsc: "sbin 0000 001" }],
    ["list_banks", { query: "bank" }],
    ["search_branches", { bank: "hdfc", state: "maharashtra", place: "mumbai" }],
    ["search_branches", { bank: "SBIN", limit: 1, cursor: "1.x" }],
    ["search_branches", { bank: "bank" }],
  ])("answers %s %j exactly as the page's handlers do", async (name, args) => {
    const fromServer = await client.callTool({ name, arguments: args });
    const fromPage = toCallToolResult(await callTool(memorySource(), name, args));
    expect(fromServer.content).toEqual(fromPage.content);
    expect(fromServer.structuredContent).toEqual(fromPage.structuredContent);
    expect(fromServer.isError ?? false).toBe(fromPage.isError ?? false);
  });

  it("pages a search the same way, cursor and all", async () => {
    const args = { bank: "HDFC", state: "MAHARASHTRA", limit: 2 };
    const first = await client.callTool({ name: "search_branches", arguments: args });
    const cursor = (first.structuredContent as { next_cursor: string }).next_cursor;
    expect(cursor).toBeTruthy();
    const second = await client.callTool({
      name: "search_branches",
      arguments: { ...args, cursor },
    });
    const fromPage = toCallToolResult(
      await callTool(memorySource(), "search_branches", { ...args, cursor }),
    );
    expect(second.structuredContent).toEqual(fromPage.structuredContent);
    expect(second.structuredContent).toMatchObject({ offset: 2, returned: 1, next_cursor: null });
  });
});
