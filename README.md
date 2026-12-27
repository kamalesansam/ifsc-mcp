# ifsc-mcp

An MCP server that tells an AI assistant which bank branch an IFSC belongs to, built from the open dataset of Indian bank branch codes, with the same tools running in a browser playground.

**Live demo:** https://kamalesansam.github.io/ifsc-mcp/

![The ifsc-mcp page: the code SBIN0000001 in eleven boxes, with the Look up button under it](public/og.png)

## Use it

With Node 24 or newer, any MCP client can start the server with one command and no clone:

```bash
npx --yes --allow-git=root github:kamalesansam/ifsc-mcp
```

`--allow-git=root` lets npm 12 install a package from GitHub, which it refuses by default. npm 11 runs the command with or without it.

**Claude Code**

```bash
claude mcp add ifsc -- npx --yes --allow-git=root github:kamalesansam/ifsc-mcp
```

**Claude Desktop** (`claude_desktop_config.json`) and **Cursor** (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "ifsc": {
      "command": "npx",
      "args": ["--yes", "--allow-git=root", "github:kamalesansam/ifsc-mcp"]
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`)

```json
{
  "servers": {
    "ifsc": {
      "type": "stdio",
      "command": "npx",
      "args": ["--yes", "--allow-git=root", "github:kamalesansam/ifsc-mcp"]
    }
  }
}
```

The first start fetches the pinned dataset release (12.7 MB), checks it, and keeps it in your cache folder (`~/Library/Caches/ifsc-mcp` on macOS, `~/.cache/ifsc-mcp` on Linux, `%LOCALAPPDATA%\ifsc-mcp\Cache` on Windows), about 38 MB on disk. The server answers the client while that runs, and a tool call made early waits for it. Later starts read the kept copy. Delete the folder to remove it.

## Why

Every bank transfer in India names the receiving branch by its IFSC, an eleven-character code. Ask a language model which branch a code belongs to and it may answer from memory, with a branch that has moved, merged or never existed. A tool can answer from the published list instead, say which release of the list it read, and say plainly when a code is not in it. This server is that tool, over the Model Context Protocol, so any MCP client can call it.

## What it does

- **Four tools.** `lookup_ifsc` returns the row behind a code: the bank as the list names it, the bank the first four letters belong to, branch name, address, city, district, state, MICR, phone, SWIFT and the payment systems it takes (UPI, RTGS, NEFT, IMPS). `validate_ifsc` says whether a string has the shape of an IFSC, names the rule it breaks if not, whether the code exists, and the same two banks and branch name as the lookup. `list_banks` lists banks with their codes and branch counts, filtered by name or code. `search_branches` finds a bank's branches by state, city or district, and whole words in the branch name or address, ranked and paged with a cursor.
- **Plain answers to bad input.** A malformed code gets one sentence naming the rule ("The fifth character is always a zero. This one is "O"."), and an unknown code says whether the bank or only the branch is missing, with the release it checked.
- **A checked dataset.** `npm run data` downloads the pinned release, checks both files against the SHA-256 GitHub reports for them, checks every row, and checks that the codes match the release's own list exactly.
- **A weekly sync.** Every Monday a workflow looks for a newer release. When there is one, it runs the same checks, compares every branch with the pinned release, and proposes the move with a reconciliation report. A person reviews and merges it.
- **The same tools in the browser.** The page runs the same handlers on the same files, and shows the request and the reply an assistant exchanges.

## Results

| Measure | Value | Source |
| --- | --- | --- |
| Branch codes | 183,214 under 260 bank codes | `public/data/index.json`, written by `npm run data` from release v2.0.62 |
| Branches whose row names another bank than the one that owns the code | 2,199 | the same index, `stats.runByOtherBank` |
| Branches whose row names the larger bank, at a branch named after a co-operative bank | at least 3,300 | 3,344 match the pattern in `src/coop-branches.ts`, which `npm run build` counts again. One is a false hit and at least 200 more are missed: see [`docs/model-test`](docs/model-test) |
| Branches with no bank name in the release | 1,035 under 19 bank codes | `stats.unnamedBranches`, `stats.unnamedBanks` |
| Files a lookup reads | the index (49,878 bytes, 7,481 gzipped) and one bank file of at most 500 rows (the largest, 111,873 bytes; the largest gzipped, 32,025 bytes) | measured on the build output, gzip level 6 |
| Files a search reads | one place file per state searched (1,680 in all, the largest 43,530 bytes, 12,277 gzipped) and the bank files they name: 2 of SBI's 53 for Munnar in Kerala, 22 of HDFC Bank's 23 for Pune in Maharashtra, 48 of SBI's 53 for Lucknow in any state | `files_read` in the tool's reply, on release v2.0.62 |
| A search on a slow connection | 3.46 s for the page's featured search (22 bank files and one place file) read six at a time, against 6.66 s read one at a time | Chromium throttled to 150 ms latency and 1.6 Mbps with the cache off, median of three on the local preview, measured by hand on 2026-12-22. CI does not repeat it; [`docs/specs/search.md`](docs/specs/search.md) has the other limits tried |
| What the newest release changed | from v2.0.61 to v2.0.62: 495 branches added, 38 removed, 428 changed in place | [`reports/v2.0.62.md`](reports/v2.0.62.md), rebuilt from both releases in CI by `npm run sync -- verify` |
| Page script on first view | 32.1 KB gzipped | `vite build` |
| Lighthouse mobile performance | 100 (largest paint 0.8 s), three runs | Lighthouse 13.9 on the local build, 2026-12-19 |

The co-operative banks are the surprise in the data. Many small co-operative banks clear payments through a larger bank, so their branches carry that bank's code: HDFC0CAACOB starts with HDFC but is a branch of Akhand Anand Co.op Bank. For about 2,200 of these branches the list names the small bank. For at least 3,300 more it names the larger one, and the branch name shows the small one: HDFC0CPD182 is listed under HDFC Bank, at the branch "PUNE DISTRICT CENTRAL COOP BANK". The tools return the bank in the list and the bank the letters belong to, each under a name that says which it is, and their descriptions say how to read such a row. The page adds a "Code belongs to" row when the two differ.

That wording came from a test. Two models were asked which bank a borrowed code belongs to, 40 codes at a time. Right answers of 40, before and after the change:

| The list names | Question | Claude Haiku 5.5 | Claude Sonnet 5.6 |
| --- | --- | ---: | ---: |
| the small bank | Which bank runs the branch? | 38, then 40 | 40, then 39 |
| the small bank | Is this a valid IFSC? If it is, name the bank. | 12, then 40 | 32, then 40 |
| the larger bank | Which bank runs the branch? | 0, then 40 | 39, then 40 |
| the larger bank | Is this a valid IFSC? If it is, name the bank. | 0, then 40 | 12, then 40 |

Sonnet's one miss gave the name of the bank that Pallavan Grama Bank was merged into. On 40 ordinary codes the new wording costs Haiku one, a branch that still carries its bank's old name. The script, all 1,600 answers and the limits of the test are in [`docs/model-test`](docs/model-test). CI counts the table again from those answers; it does not ask the models again.

## How it works

```mermaid
flowchart LR
  A[razorpay/ifsc release v2.0.62] -->|SHA-256 check| B[scripts/build-data.ts]
  B -->|every row checked,<br>codes reconciled with IFSC.json| C[public/data<br>index.json, 586 bank files,<br>1,680 place files]
  C --> D[src/server.ts<br>MCP over stdio]
  C --> E[The page<br>same handlers, fetch]
  F[src/core/tools.ts] --> D
  F --> E
  S[scripts/sync.ts<br>every Monday] -->|newer release found,<br>checked and compared| R[A report and a moved pin,<br>proposed for review]
  R --> B
```

- **The dataset.** The release ships one JSON file per bank code (84 MB unpacked). The build sorts each bank's branches by code and writes them in files of up to 500 rows, with an index of banks, their counts and the first code of each file. A lookup reads the index, picks the file by binary search over those first codes, and finds the row by binary search inside it: one small file per lookup, in the server and in the browser alike.
- **Checks on the data.** Every code must be well formed, filed under its own bank, and say the same code inside its row. The codes of all files together must equal the release's own `IFSC.json` list, both ways. The build stops on any failure. Every row must also match a schema (`scripts/schema.ts`), so a field that is renamed, dropped or changes type stops the build with the codes of the first rows that broke. Some upstream values are numbers where text is expected (one phone number, written without quotes) and are kept as text; a few rows carry duplicate lower-case `upi` or `imps` keys, and the upper-case ones are read.
- **The first start.** npm does not run TypeScript inside `node_modules`, so `prepare` compiles the server when npm installs it. The server connects first and fetches the dataset second, because a client gives up on a server that is slow to answer. It uses the same download, digest and row checks as the page's build, writes to a staging folder and renames it once, so a stopped start leaves nothing half written and two servers starting together end with one good copy. If the download fails, the tool call says why and the next call tries again.
- **The sync.** The pin is one file, `scripts/release.json`: a tag, two addresses, two SHA-256 digests. `npm run sync` asks GitHub for the newest release and compares the tags number by number. A newer one is downloaded with up to five tries and growing waits (a dropped connection, a 429, a 5xx and a damaged file are tried again, a 404 is not), then goes through the same loading code as the build. The comparison is made on the values the tools return, so the report says what changes for a caller: branches added and removed, and changed by field and by bank. It opens with what a reviewer should look at first, such as a bank that lost more than 1 branch in 100 (1 in 20 for a bank with fewer than 100). If the files behind the pinned tag are ever replaced, the sync fails and says so.
- **Why it proposes and never merges.** A release can be well formed and still wrong. The checks cover the form, and a person covers the rest. A repository can forbid workflows to open pull requests, as this one does today, so the workflow then opens an issue with the report and a link to the pushed branch.
- **Search.** For each bank and state the build also writes a place file: every city and district value the rows use, with the bank files that hold it. `search_branches` resolves the bank (a four-letter code, or part of a name that names one bank), reads the place file of the state, or of every state when none is given, and then only the bank files those places name. The release fills the city and district fields inconsistently (a town in one, its district in the other, or the same name in both), so a place matches either field, exactly or as its first words ("BANGALORE" matches "BANGALORE URBAN", not "BANGALOREAN"). Words match whole words of the branch name and address. The bank files are read six at a time and matched in file order, so the ranking never depends on which file arrives first.
- **Ranking.** Each match scores 4 when its branch name is the searched words (or the place, when no words are given), 1 when the name begins with them, and 2 more when its city or district is the place exactly. Higher scores come first, and ties go by code, so the order is the same on every call. `tests/search.test.ts` pins the order on a seven-branch test bank.
- **Paging.** A page holds up to 50 branches (10 by default). `next_cursor` carries the offset and a hash of the search, so a cursor taken to a different search is refused with a sentence instead of returning the wrong rows.
- **The bank's name.** A bank code is named after the name most of its branches carry, since co-operative banks share codes with their sponsor bank. Where the release names no bank at all, the tools return `null` and the page says "Not named in this release" rather than guess.
- **The tools.** `src/core/tools.ts` holds each tool's title, description, zod input schema and handler. The server registers them with the MCP TypeScript SDK v2 (`src/mcp.ts`), and the page calls the same handlers through `callTool`, which validates arguments with the same schema.
- **Recorded sessions.** `tests/sessions` holds whole JSON-RPC sessions with the server on a small dataset of real rows: one that opens with `initialize` (protocol 2025-11-25), one in the 2026-07-28 protocol, which has no handshake, and one of mistakes, such as a missing argument or a tool that does not exist. `tests/contract.test.ts` sends each message again and fails on any difference in any reply, tool descriptions included, since an assistant reads those to choose a tool. A change that is meant is recorded with `npm run record` and reviewed as a diff.
- **Generated codes.** `tests/ifsc.property.test.ts` makes codes from the rules and checks that each one parses, that any one changed character is blamed on the right rule and position, and that a missing or extra character is refused for its length.
- **One answer, two paths.** `tests/server.test.ts` starts the real server over stdio, connects the SDK's client to it, and checks that its replies equal the page's handlers' replies for the same calls, errors included.

Why these tools:

- **MCP TypeScript SDK v2** (`@modelcontextprotocol/server`), the current stable line, with `serveStdio` for the transport and zod 4 schemas, which the SDK turns into the JSON Schema clients see in `tools/list`.
- **TypeScript, strict, on Node 26.** One language for the server, the build and the page. Node runs the TypeScript directly in this repo, and the installed server runs on Node 24 too.
- **No search index or database.** 183,214 rows in sorted files answer an exact lookup with two binary searches, and the place files narrow a search to the bank files that can match; a database would add a service to run, and the page could not use it. The cost shows in big cities: Lucknow is in 48 of SBI's 53 files, because codes are not sorted by place.
- **Vite and Vitest** build the page and run the tests; the build writes the featured lookup and the register into the HTML from the dataset, so the first view needs no data request.

## Design

The page follows [`DESIGN.md`](DESIGN.md): the bank form, with the code in eleven boxes and the answer printed as a slip. It was built from written specs, [`docs/specs/playground.md`](docs/specs/playground.md) for the lookup and [`docs/specs/search.md`](docs/specs/search.md) for the search, each graded by a separate review beside it.

## Run it locally

```bash
npm ci
npm test            # parser, compaction, tools, search, the sync, and the stdio server through the MCP client
npm run record      # play tests/sessions to the server and record its replies again
npm run sync        # look for a newer release; compare two with: npm run sync -- compare v2.0.61 v2.0.62
npm run data        # download release v2.0.62, check SHA-256 and every row, write public/data
npm run serve       # the MCP server over stdio; fetches the dataset into your cache on the first start
npm run dev         # the page at http://localhost:5173/ifsc-mcp/
```

Set `IFSC_DATA_DIR` to read the dataset from a folder of your own, such as `public/data`.

`npm run check:npx -- github:kamalesansam/ifsc-mcp#<commit>` runs the `npx` command from an empty folder with an empty home and npm cache, looks up a branch through the MCP client, and starts it again to see that the dataset was kept. CI runs it on every pull request, on Node 24 and 26 and with npm 12.

## Data and licences

- Data: [razorpay/ifsc](https://github.com/razorpay/ifsc), release [v2.0.62](https://github.com/razorpay/ifsc/releases/tag/v2.0.62) (published 2026-09-01), MIT. Razorpay builds it from RBI's published lists. Downloaded at build time and not committed.
- Fonts: Libre Caslon Display and Atkinson Hyperlegible Next, SIL Open Font License, self-hosted through Fontsource.
- Code: MIT.

## What is next

Shipped: [#6](https://github.com/kamalesansam/ifsc-mcp/pull/6) the lookup tools and the page, [#10](https://github.com/kamalesansam/ifsc-mcp/pull/10) `search_branches` and the page's search, [#12](https://github.com/kamalesansam/ifsc-mcp/pull/12) the weekly sync and its report, [#14](https://github.com/kamalesansam/ifsc-mcp/pull/14) the `npx` command, [#15](https://github.com/kamalesansam/ifsc-mcp/pull/15) the recorded sessions and generated codes, [#16](https://github.com/kamalesansam/ifsc-mcp/pull/16) a bank's files read six at a time.

The weekly sync first ran by itself on 2026-12-21 ([run 50787688032](https://github.com/kamalesansam/ifsc-mcp/actions/runs/50787688032)), about seven hours after its set time, and found nothing newer than v2.0.62. So its last three steps, which test a new release and propose it, have run only against a local stand-in for GitHub. The first release after v2.0.62 will be their first real run.

Not built yet:

1. [#13](https://github.com/kamalesansam/ifsc-mcp/issues/13) A passbook of releases on the page: one line for each release, from the reconciliation reports.
