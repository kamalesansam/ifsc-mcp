#!/usr/bin/env node
// Serves the tools over stdio. The dataset is the folder in IFSC_DATA_DIR when that is set, else
// the pinned release, fetched on the first start and kept in the user's cache.

import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { readPin } from "../scripts/source.ts";
import { createServer } from "./mcp.ts";
import { fileSource } from "./node-source.ts";
import { cacheRoot, ensureData, lazySource } from "./user-data.ts";

// stdout carries the protocol, so everything said to a person goes to stderr.
const log = (line: string): void => console.error(`ifsc-mcp: ${line}`);

const dir = process.env["IFSC_DATA_DIR"];
const source = dir
  ? fileSource(dir)
  : lazySource(async () => fileSource(await ensureData(cacheRoot(), await readPin(), log)));

serveStdio(() => createServer(source));

// The first start answers the client at once and fetches the dataset meanwhile. A tool call made
// before it is ready waits for it. If the fetch fails, the next call tries again and says why.
source.index().catch((err: unknown) => log(err instanceof Error ? err.message : String(err)));
