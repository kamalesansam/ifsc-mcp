# ifsc-mcp

An MCP server that tells an AI assistant which bank branch an IFSC belongs to, built from the open dataset of Indian bank branch codes, with the same tools running in a browser playground.

**Live demo:** https://kamalesansam.github.io/ifsc-mcp/

![The ifsc-mcp page: the code SBIN0000001 in eleven boxes, with the Look up button under it](public/og.png)

## Why

Every bank transfer in India names the receiving branch by its IFSC, an eleven-character code. Ask a language model which branch a code belongs to and it may answer from memory, with a branch that has moved, merged or never existed. A tool can answer from the published list instead, say which release of the list it read, and say plainly when a code is not in it. This server is that tool, over the Model Context Protocol, so any MCP client can call it.

## What it does

- **Three tools.** `lookup_ifsc` returns the branch behind a code: the bank that runs it, branch name, address, city, district, state, MICR, phone, SWIFT and the payment systems it takes (UPI, RTGS, NEFT, IMPS). `validate_ifsc` says whether a string has the shape of an IFSC, names the rule it breaks if not, and whether the code exists. `list_banks` lists banks with their codes and branch counts, filtered by name or code.
- **Plain answers to bad input.** A malformed code gets one sentence naming the rule ("The fifth character is always a zero. This one is "O"."), and an unknown code says whether the bank or only the branch is missing, with the release it checked.
- **A checked dataset.** `npm run data` downloads the pinned release, checks both files against the SHA-256 GitHub reports for them, checks every row, and checks that the codes match the release's own list exactly.
- **The same tools in the browser.** The page runs the same handlers on the same files, and shows the request and the reply an assistant exchanges.

## Results

| Measure | Value | Source |
| --- | --- | --- |
| Branch codes | 183,214 under 260 bank codes | `public/data/index.json`, written by `npm run data` from release v2.0.62 |
| Branches that use another bank's code | 2,199 | the same index, `stats.runByOtherBank` |
| Branches with no bank name in the release | 1,035 under 19 bank codes | `stats.unnamedBranches`, `stats.unnamedBanks` |
| Files a lookup reads | the index (25,104 bytes, 5,909 gzipped) and one bank file of at most 500 rows (the largest, 111,873 bytes; the largest gzipped, 32,025 bytes) | measured on the build output, gzip level 6 |
| Page script on first view | 28.8 KB gzipped | `vite build` |
| Lighthouse mobile performance | 100 (largest paint 0.8 s) | Lighthouse 13 on the local build, 2026-12-10 |

The co-operative banks are the surprise in the data. Many small co-operative banks clear payments through a larger bank, so their branches carry that bank's code: HDFC0CAACOB starts with HDFC but is a branch of Akhand Anand Co.op Bank. The tools return the bank that runs the branch, and the page adds a "Code belongs to" row when the two differ.

## How it works

```mermaid
flowchart LR
  A[razorpay/ifsc release v2.0.62] -->|SHA-256 check| B[scripts/build-data.ts]
  B -->|every row checked,<br>codes reconciled with IFSC.json| C[public/data<br>index.json + 586 bank files]
  C --> D[src/server.ts<br>MCP over stdio]
  C --> E[The page<br>same handlers, fetch]
  F[src/core/tools.ts] --> D
  F --> E
```

- **The dataset.** The release ships one JSON file per bank code (84 MB unpacked). The build sorts each bank's branches by code and writes them in files of up to 500 rows, with an index of banks, their counts and the first code of each file. A lookup reads the index, picks the file by binary search over those first codes, and finds the row by binary search inside it: one small file per lookup, in the server and in the browser alike.
- **Checks on the data.** Every code must be well formed, filed under its own bank, and say the same code inside its row. The codes of all files together must equal the release's own `IFSC.json` list, both ways. The build stops on any failure. Some upstream values are numbers where text is expected (one phone number, written without quotes) and are kept as text; a few rows carry duplicate lower-case `upi` or `imps` keys, and the upper-case ones are read.
- **The bank's name.** A bank code is named after the name most of its branches carry, since co-operative banks share codes with their sponsor bank. Where the release names no bank at all, the tools return `null` and the page says "Not named in this release" rather than guess.
- **The tools.** `src/core/tools.ts` holds each tool's title, description, zod input schema and handler. The server registers them with the MCP TypeScript SDK v2 (`src/mcp.ts`), and the page calls the same handlers through `callTool`, which validates arguments with the same schema.
- **One answer, two paths.** `tests/server.test.ts` starts the real server over stdio, connects the SDK's client to it, and checks that its replies equal the page's handlers' replies for the same calls, errors included.

Why these tools:

- **MCP TypeScript SDK v2** (`@modelcontextprotocol/server`), the current stable line, with `serveStdio` for the transport and zod 4 schemas, which the SDK turns into the JSON Schema clients see in `tools/list`.
- **TypeScript, strict, on Node 26.** One language for the server, the build and the page; Node runs the TypeScript directly.
- **No search index or database.** 183,214 rows in sorted files answer an exact lookup with two binary searches; a database would add a service to run for no gain at this size. Branch search ([#1](https://github.com/kamalesansam/ifsc-mcp/issues/1)) will revisit this.
- **Vite and Vitest** build the page and run the tests; the build writes the featured lookup and the register into the HTML from the dataset, so the first view needs no data request.

## Design

The page follows [`DESIGN.md`](DESIGN.md): the bank form, with the code in eleven boxes and the answer printed as a slip. It was built from a written spec, [`docs/specs/playground.md`](docs/specs/playground.md), and graded by a separate review beside it.

## Run it locally

```bash
npm ci
npm test            # parser, compaction, tools, and the stdio server through the MCP client
npm run data        # download release v2.0.62, check SHA-256 and every row, write public/data
npm run serve       # the MCP server over stdio, on public/data
npm run dev         # the page at http://localhost:5173/ifsc-mcp/
```

To use the server from an MCP client, run `node src/server.ts` from this folder (Node 26) after `npm run data`. Set `IFSC_DATA_DIR` to read the dataset from another folder. A one-command `npx` entry is [#3](https://github.com/kamalesansam/ifsc-mcp/issues/3).

## Data and licences

- Data: [razorpay/ifsc](https://github.com/razorpay/ifsc), release [v2.0.62](https://github.com/razorpay/ifsc/releases/tag/v2.0.62) (published 2026-09-01), MIT. Razorpay builds it from RBI's published lists. Downloaded at build time and not committed.
- Fonts: Libre Caslon Display and Atkinson Hyperlegible Next, SIL Open Font License, self-hosted through Fontsource.
- Code: MIT.

## What is next

1. [#1](https://github.com/kamalesansam/ifsc-mcp/issues/1) `search_branches` by bank, state and city, with ranking and pagination.
2. [#4](https://github.com/kamalesansam/ifsc-mcp/issues/4) A weekly sync that detects a new release, retries, verifies and opens a reconciliation pull request.
3. [#3](https://github.com/kamalesansam/ifsc-mcp/issues/3) `npx` from a clean folder, with client config examples.
4. [#5](https://github.com/kamalesansam/ifsc-mcp/issues/5) Contract tests from recorded JSON-RPC sessions, and property tests for validation.
