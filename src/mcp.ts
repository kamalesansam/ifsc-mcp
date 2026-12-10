// The MCP server: the three tools from src/core/tools.ts, registered on one dataset.

import { McpServer } from "@modelcontextprotocol/server";
import { TOOL_NAMES, tools, toCallToolResult } from "./core/tools.ts";
import type { DataSource } from "./core/dataset.ts";

export function createServer(source: DataSource): McpServer {
  const server = new McpServer(
    { name: "ifsc-mcp", version: "0.1.0" },
    { capabilities: { tools: {} } },
  );
  for (const name of TOOL_NAMES) {
    const tool = tools[name];
    server.registerTool(
      name,
      { title: tool.title, description: tool.description, inputSchema: tool.inputSchema },
      async (args: unknown) =>
        toCallToolResult(
          await (tool.handler as (s: DataSource, a: unknown) => ReturnType<typeof tool.handler>)(
            source,
            args,
          ),
        ),
    );
  }
  return server;
}
