// Serves the tools over stdio on the dataset in IFSC_DATA_DIR (default: public/data in this
// repo, written by npm run data).

import { fileURLToPath } from "node:url";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./mcp.ts";
import { fileSource } from "./node-source.ts";

const dir =
  process.env["IFSC_DATA_DIR"] ?? fileURLToPath(new URL("../public/data", import.meta.url));
const source = fileSource(dir);
serveStdio(() => createServer(source));
