// The four tools. The MCP server registers these handlers, and the page runs the same ones on
// the same data, so what the page shows is what an assistant gets.

import { z } from "zod";
import { type Branch, type DataSource, findBank, findBranch } from "./dataset.ts";
import { describeProblem, parseIfsc } from "./ifsc.ts";
import { MAX_LIMIT, search, SearchError } from "./search.ts";

export interface ToolResult {
  /** The answer as data, which the server also sends as structuredContent. */
  data: Record<string, unknown>;
  /** One sentence when the call could not be answered; the server marks the result as an error. */
  error?: string;
}

const ifscInput = z.object({
  ifsc: z
    .string()
    .max(64)
    .describe(
      "The 11-character IFSC, for example SBIN0000001. Spaces and lower case are accepted.",
    ),
});

const listInput = z.object({
  query: z
    .string()
    .max(64)
    .optional()
    .describe(
      "Part of a bank's name or the start of its four-letter code. Leave out to list every bank.",
    ),
  limit: z
    .number()
    .int()
    .min(1)
    .max(300)
    .optional()
    .describe("How many banks to return, largest first. Defaults to 20."),
});

const searchInput = z.object({
  bank: z
    .string()
    .max(64)
    .describe(
      "The bank's four-letter code, for example HDFC, or part of its name if that names one bank.",
    ),
  state: z
    .string()
    .max(64)
    .optional()
    .describe("A state or union territory as the dataset spells it, for example MAHARASHTRA."),
  place: z
    .string()
    .max(64)
    .optional()
    .describe("A city or district. It matches either field, exactly or as its first words."),
  text: z
    .string()
    .max(64)
    .optional()
    .describe("Whole words that must all appear in the branch name or address."),
  limit: z
    .number()
    .int()
    .min(1)
    .max(MAX_LIMIT)
    .optional()
    .describe("Branches per page, at most 50. Defaults to 10."),
  cursor: z
    .string()
    .max(32)
    .optional()
    .describe("The next_cursor of the previous page, to get the page after it."),
});

export type IfscInput = z.infer<typeof ifscInput>;
export type ListInput = z.infer<typeof listInput>;
export type SearchInput = z.infer<typeof searchInput>;

async function lookup(source: DataSource, { ifsc }: IfscInput): Promise<ToolResult> {
  const parsed = parseIfsc(ifsc);
  if (!parsed.ok) return { data: { ifsc: parsed.ifsc }, error: describeProblem(parsed.problem) };
  const index = await source.index();
  const branch: Branch | undefined = await findBranch(source, parsed.bank, parsed.branch);
  if (!branch) {
    const known = findBank(index, parsed.bank);
    const why = known
      ? `${known.name ?? "The bank"} (${known.code}) has no branch with the code ${parsed.ifsc} in release ${index.release.tag}.`
      : `No bank uses the code ${parsed.bank} in release ${index.release.tag}.`;
    return { data: { ifsc: parsed.ifsc }, error: why };
  }
  return {
    data: {
      ...branch,
      bank_code_belongs_to: findBank(index, parsed.bank)?.name ?? null,
      release: index.release.tag,
    },
  };
}

async function validate(source: DataSource, { ifsc }: IfscInput): Promise<ToolResult> {
  const parsed = parseIfsc(ifsc);
  const index = await source.index();
  if (!parsed.ok) {
    return {
      data: {
        ifsc: parsed.ifsc,
        valid_format: false,
        problem: describeProblem(parsed.problem),
        bank_code: null,
        bank_code_belongs_to: null,
        exists: false,
        bank_in_list: null,
        branch: null,
        release: index.release.tag,
      },
    };
  }
  const bank = findBank(index, parsed.bank);
  const branch = bank ? await findBranch(source, parsed.bank, parsed.branch) : undefined;
  return {
    data: {
      ifsc: parsed.ifsc,
      valid_format: true,
      problem: null,
      bank_code: parsed.bank,
      bank_code_belongs_to: bank?.name ?? null,
      exists: branch !== undefined,
      bank_in_list: branch?.bank ?? null,
      branch: branch?.branch ?? null,
      release: index.release.tag,
    },
  };
}

async function listBanks(source: DataSource, { query, limit }: ListInput): Promise<ToolResult> {
  const index = await source.index();
  const q = query?.trim().toLowerCase() ?? "";
  const matches = index.banks
    .filter(
      (b) =>
        q === "" || b.code.toLowerCase().startsWith(q) || (b.name ?? "").toLowerCase().includes(q),
    )
    .toSorted((a, b) => b.branches - a.branches || (a.code < b.code ? -1 : 1));
  return {
    data: {
      release: index.release.tag,
      matching_banks: matches.length,
      total_banks: index.banks.length,
      total_branches: index.branches,
      banks: matches
        .slice(0, limit ?? 20)
        .map(({ code, name, branches }) => ({ code, name, branches })),
    },
  };
}

async function searchBranches(source: DataSource, input: SearchInput): Promise<ToolResult> {
  const index = await source.index();
  try {
    const found = await search(source, input);
    const page = found.hits.slice(found.offset, found.offset + found.limit);
    return {
      data: {
        release: index.release.tag,
        bank_code: found.bank.code,
        bank_name: found.bank.name,
        state: found.state,
        place: found.place,
        text: found.words.length ? found.words.join(" ") : null,
        total_matches: found.hits.length,
        offset: found.offset,
        returned: page.length,
        next_cursor: found.nextCursor,
        files_read: found.filesRead,
        files_in_bank: found.bank.chunks.length,
        branches: page.map((h) => h.branch),
      },
    };
  } catch (err) {
    if (err instanceof SearchError) return { data: { bank: input.bank }, error: err.message };
    throw err;
  }
}

export const tools = {
  lookup_ifsc: {
    title: "Look up an IFSC",
    description:
      "Returns the row the public list holds for an IFSC: the bank as the list names it, the bank its first four letters belong to, branch name, address, city, district, state, MICR, contact, SWIFT and which payment systems it takes (UPI, RTGS, NEFT, IMPS). Small co-operative banks use a larger bank's letters. For many of them the list names the larger bank, and only the branch name shows the bank that runs the branch: when the branch name is the name of another bank, that is the customer's bank.",
    inputSchema: ifscInput,
    handler: lookup,
  },
  validate_ifsc: {
    title: "Check an IFSC",
    description:
      "Says whether a string has the shape of an IFSC, which rule it breaks if not, whether the code exists in the dataset, the bank and the branch name the list gives it, and which bank the first four letters belong to. Small co-operative banks use a larger bank's letters. For many of them the list names the larger bank, and only the branch name shows the bank that runs the branch: when the branch name is the name of another bank, that is the customer's bank.",
    inputSchema: ifscInput,
    handler: validate,
  },
  list_banks: {
    title: "List banks",
    description:
      "Lists the banks in the dataset with their four-letter codes and branch counts, largest first, optionally filtered by name or code.",
    inputSchema: listInput,
    handler: listBanks,
  },
  search_branches: {
    title: "Search branches",
    description:
      "Finds a bank's branches by state, city or district, and words in the branch name or address. Results are ranked (branch name equal to the words or place first, then exact city or district matches, then by code) and paged with next_cursor.",
    inputSchema: searchInput,
    handler: searchBranches,
  },
} as const;

export type ToolName = keyof typeof tools;
export const TOOL_NAMES = Object.keys(tools) as ToolName[];

/** The tool result as an MCP server sends it: the data as text and as structuredContent. */
export function toCallToolResult(result: ToolResult): {
  content: { type: "text"; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
} {
  if (result.error !== undefined)
    return { content: [{ type: "text", text: result.error }], isError: true };
  return {
    content: [{ type: "text", text: JSON.stringify(result.data) }],
    structuredContent: result.data,
  };
}

/** Validates arguments with the tool's schema and runs it, as the server does for a tools/call. */
export async function callTool(
  source: DataSource,
  name: string,
  args: unknown,
): Promise<ToolResult> {
  if (!(name in tools)) return { data: {}, error: `There is no tool called ${name}.` };
  const tool = tools[name as ToolName];
  const parsed = tool.inputSchema.safeParse(args ?? {});
  if (!parsed.success)
    return {
      data: {},
      error: `The arguments do not fit ${name}: ${parsed.error.issues.map((i) => i.message).join("; ")}.`,
    };
  return (tool.handler as (s: DataSource, a: unknown) => Promise<ToolResult>)(source, parsed.data);
}
