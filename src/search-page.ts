// The search section: runs search_branches on the site's files, five branches a page, and keeps
// the section the same height in every state.

import { findBank, type DataSource, type PlaceFile } from "./core/dataset.ts";
import { mapLimit, READS_AT_ONCE } from "./core/pool.ts";
import { fold } from "./core/search.ts";
import { callTool } from "./core/tools.ts";
import {
  esc,
  foundRows,
  PAGE_ROWS,
  type SearchArgs,
  searchAsked,
  searchFound,
  type SearchReply,
  stateOptions,
} from "./render.ts";

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing`);
  return el as T;
};

export function startSearch(source: DataSource): void {
  const form = $<HTMLFormElement>("search-form");
  const bank = $<HTMLSelectElement>("s-bank");
  const state = $<HTMLSelectElement>("s-state");
  const place = $<HTMLInputElement>("s-place");
  const text = $<HTMLInputElement>("s-text");
  const statusText = $("s-status-text");
  const statusActions = $("s-status-actions");
  const found = $("found");
  const next = $<HTMLButtonElement>("s-next");
  const first = $<HTMLButtonElement>("s-first");
  const askedNote = $("s-asked");

  let nextCursor: string | null = next.dataset["cursor"] ?? null;
  // The search the HTML was built with, so "Next five" pages it even before any search runs.
  let lastArgs: SearchArgs = fromForm();

  // The buttons on offer, kept whole so a wider or narrower window can lay them out again.
  let offered: [string, () => void][] = [];

  function say(html: string): void {
    statusText.innerHTML = html;
    offered = [];
    layOut();
  }

  /** Draws the offered buttons. The line holds two rows; names that would fall on a third are left out. */
  function layOut(): void {
    statusActions.replaceChildren();
    for (const [name, run] of offered) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "textbtn";
      b.textContent = name;
      b.addEventListener("click", run);
      statusActions.append(b);
    }
    statusActions.hidden = offered.length === 0;
    const room = 2 * parseFloat(getComputedStyle(next).minHeight);
    while (statusActions.children.length > 1 && statusActions.offsetHeight > room)
      statusActions.lastElementChild?.remove();
  }

  function offer(buttons: [string, () => void][]): void {
    offered = buttons;
    layOut();
  }

  // How many names fit depends on the column's width, so a resize or a turned phone measures again.
  let laidOutAt = window.innerWidth;
  window.addEventListener("resize", () => {
    if (window.innerWidth === laidOutAt) return;
    laidOutAt = window.innerWidth;
    if (offered.length > 0) layOut();
  });

  function fromForm(): SearchArgs {
    const args: SearchArgs = { bank: bank.value, limit: PAGE_ROWS };
    if (state.value !== "") args.state = state.value;
    if (place.value.trim() !== "") args.place = place.value.trim();
    if (text.value.trim() !== "") args.text = text.value.trim();
    return args;
  }

  const statesOf = async (code: string): Promise<string[]> =>
    findBank(await source.index(), code)?.states ?? [];

  // The bank's states come from the index, which the first lookup or search fetches anyway.
  let bankChange = 0;
  bank.addEventListener("change", async () => {
    const mine = ++bankChange;
    state.innerHTML = stateOptions([], null);
    state.disabled = true;
    try {
      const states = await statesOf(bank.value);
      if (mine === bankChange) state.innerHTML = stateOptions(states, null);
    } catch {
      // Without the index the select offers "Any state", and a search says why it failed.
    } finally {
      if (mine === bankChange) state.disabled = false;
    }
  });

  const bankName = (): string => (bank.selectedOptions[0]?.textContent ?? bank.value).trim();
  const where = (args: SearchArgs): string => (args.state ? `in ${args.state}` : "in any state");

  /** Place names from the bank's place files that are nearest to what was typed. */
  async function nearPlaces(args: SearchArgs): Promise<{ lead: string; names: string[] }> {
    const states = await statesOf(args.bank);
    const wanted = args.state ? [states.indexOf(args.state)] : states.map((_, n) => n);
    // The search that found nothing read these same files, and the page keeps each file it has read.
    const files: PlaceFile[] = await mapLimit(
      wanted.filter((n) => n >= 0),
      READS_AT_ONCE,
      (n) => source.places(args.bank, n),
    );
    const names = [...new Set(files.flatMap((f) => f.map(([name]) => name)))].toSorted();
    const typed = fold(args.place ?? "");
    const lead = typed.slice(0, 2);
    const starting = names.filter((n) => n.startsWith(lead)).slice(0, 3);
    if (lead !== "" && starting.length > 0)
      return { lead: `Places that begin with ${esc(lead)}:`, names: starting };
    const at = names.findIndex((n) => n > typed);
    const from = Math.max(0, Math.min((at === -1 ? names.length : at) - 1, names.length - 3));
    return { lead: "Places nearby in the list:", names: names.slice(from, from + 3) };
  }

  let latest = 0;
  let skeletonTimer: ReturnType<typeof setTimeout> | undefined;
  let slowTimer: ReturnType<typeof setTimeout> | undefined;

  function endCurrent(): number {
    clearTimeout(skeletonTimer);
    clearTimeout(slowTimer);
    found.classList.remove("loading");
    return ++latest;
  }

  async function run(args: SearchArgs): Promise<void> {
    const call = endCurrent();
    skeletonTimer = setTimeout(() => {
      if (call === latest) found.classList.add("loading");
    }, 150);
    slowTimer = setTimeout(() => {
      if (call === latest) say("Still reading the branch lists. The connection is slow.");
    }, 8000);
    say("Reading the branch lists.");
    try {
      const result = await callTool(source, "search_branches", args);
      if (call !== latest) return;
      lastArgs = args;
      askedNote.innerHTML = searchAsked(args);
      if (result.error !== undefined) {
        // The rows on screen belong to an earlier search, so neither pager button applies to them.
        nextCursor = null;
        next.disabled = true;
        first.disabled = true;
        say(esc(result.error));
        return;
      }
      const reply = result.data as unknown as SearchReply;
      found.innerHTML = foundRows(reply.branches);
      nextCursor = reply.next_cursor;
      next.disabled = nextCursor === null;
      first.disabled = reply.offset === 0;
      if (reply.total_matches > 0) {
        say(esc(searchFound(reply, args.state !== undefined || args.place !== undefined)));
        return;
      }
      say(esc(`No branch of ${bankName()} ${where(args)} matches.`));
      const { text: words, ...withoutWords } = args;
      const placeKnown = args.place === undefined || (await placeExists(args));
      if (call !== latest) return;
      if (words !== undefined && placeKnown) {
        offer([
          [
            "Search without the words",
            () => {
              text.value = "";
              void run(withoutWords);
            },
          ],
        ]);
        return;
      }
      if (args.place !== undefined) {
        const near = await nearPlaces(args);
        if (call !== latest) return;
        statusText.insertAdjacentHTML("beforeend", ` ${near.lead}`);
        offer(
          near.names.map((name) => [
            name,
            () => {
              place.value = name;
              const again: SearchArgs = { ...args, place: name };
              delete again.cursor;
              void run(again);
            },
          ]),
        );
      }
    } catch {
      if (call !== latest) return;
      say("Could not load the branch lists.");
      offer([["Try again", () => void run(args)]]);
    } finally {
      if (call === latest) {
        clearTimeout(skeletonTimer);
        clearTimeout(slowTimer);
        found.classList.remove("loading");
      }
    }
  }

  /** Whether some city or district in the searched states begins with the typed place. */
  async function placeExists(args: SearchArgs): Promise<boolean> {
    const probe = await callTool(source, "search_branches", {
      bank: args.bank,
      ...(args.state ? { state: args.state } : {}),
      ...(args.place ? { place: args.place } : {}),
      limit: 1,
    });
    return probe.error === undefined && (probe.data["total_matches"] as number) > 0;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void run(fromForm());
  });

  next.addEventListener("click", () => {
    if (nextCursor === null) return;
    const base = lastArgs;
    void run({ ...base, cursor: nextCursor });
  });

  first.addEventListener("click", () => {
    const base = { ...lastArgs };
    delete base.cursor;
    void run(base);
  });
}
