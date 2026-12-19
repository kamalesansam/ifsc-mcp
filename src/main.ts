import { findBank } from "./core/dataset.ts";
import { IFSC_LENGTH, normalise } from "./core/ifsc.ts";
import { type Trace, traceLookup } from "./core/trace.ts";
import { siteSource } from "./browser-source.ts";
import { answered, asked, esc, int, slipRows, steps } from "./render.ts";
import { FEATURED, SAMPLES } from "./samples.ts";
import { startSearch } from "./search-page.ts";

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing`);
  return el as T;
};

const form = $<HTMLFormElement>("form");
const input = $<HTMLInputElement>("code");
const boxes = [...document.querySelectorAll<HTMLElement>(".box")];
const statusText = $("status-text");
const statusActions = $("status-actions");
const slipFigure = $("slip-figure");
const slip = $("slip");
const stepsList = $("steps");
const askedList = $("asked");
const answeredList = $("answered");
const more = $<HTMLButtonElement>("more");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// The slow-connection sentence belongs to each lookup's own timer, below.
const source = siteSource(`${import.meta.env.BASE_URL}data/`, () => undefined);

function say(text: string, lead?: string): void {
  statusText.innerHTML = lead ? `<strong>${esc(lead)}</strong> ${esc(text)}` : esc(text);
  statusActions.replaceChildren();
  statusActions.hidden = true;
}

function offer(label: string, buttons: [string, () => void][]): void {
  // The label ends the sentence, so the buttons get a row of their own at every width.
  if (label) statusText.append(` ${label}`);
  statusActions.replaceChildren();
  for (const [text, run] of buttons) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "textbtn";
    b.textContent = text;
    b.addEventListener("click", run);
    statusActions.append(b);
  }
  statusActions.hidden = false;
}

/** Draws the input's first eleven characters into the boxes. */
function drawBoxes(): void {
  const code = normalise(input.value).slice(0, IFSC_LENGTH);
  boxes.forEach((box, i) => {
    box.textContent = code.charAt(i);
    box.classList.toggle("next", document.activeElement === input && i === code.length);
  });
}

function print(): void {
  // The first view's print is CSS from the first frame; later prints replay it without the delay.
  slipFigure.classList.add("printed");
  if (reduced.matches) return;
  slipFigure.classList.remove("printing");
  void slipFigure.offsetWidth;
  slipFigure.classList.add("printing");
}

function show(trace: Trace, owner: string | null, chunkRows: number): void {
  stepsList.innerHTML = steps(trace, chunkRows);
  askedList.innerHTML = asked(trace.typed);
  answeredList.innerHTML = answered(trace);
  const { result } = trace;
  if (result.error === undefined) {
    slip.innerHTML = slipRows(result.data as unknown as Parameters<typeof slipRows>[0], owner);
    print();
    say(
      `Found in file ${int.format((trace.chunkIndex ?? 0) + 1)} of ${int.format(trace.bank?.chunks.length ?? 0)} for ${trace.normalised}.`,
    );
    return;
  }
  if (trace.problem !== undefined) {
    say(trace.problem, "Not yet.");
    return;
  }
  say(result.error);
  if (trace.nearest.length)
    offer(
      "Nearest codes:",
      trace.nearest.map((code) => [code, () => lookUp(code)]),
    );
}

// Only the latest lookup may touch the page: a slow answer to an earlier code, its skeleton
// and its slow-connection sentence are all dropped. Typing or a refused submit also ends it.
let latest = 0;
let skeletonTimer: ReturnType<typeof setTimeout> | undefined;
let slowTimer: ReturnType<typeof setTimeout> | undefined;

function endCurrent(): number {
  clearTimeout(skeletonTimer);
  clearTimeout(slowTimer);
  slipFigure.classList.remove("loading");
  return ++latest;
}

async function lookUp(code: string): Promise<void> {
  const call = endCurrent();
  input.value = code;
  drawBoxes();
  skeletonTimer = setTimeout(() => {
    if (call === latest) slipFigure.classList.add("loading");
  }, 150);
  slowTimer = setTimeout(() => {
    if (call === latest) say("Still reading the branch list. The connection is slow.");
  }, 8000);
  say("Reading the branch list.");
  try {
    const trace = await traceLookup(source, code);
    const index = await source.index();
    if (call !== latest) return;
    const owner = trace.bankCode ? (findBank(index, trace.bankCode)?.name ?? null) : null;
    show(trace, owner, index.chunkRows);
  } catch {
    if (call !== latest) return;
    say("Could not load the branch list.");
    offer("", [["Try again", () => void lookUp(code)]]);
  } finally {
    if (call === latest) {
      clearTimeout(skeletonTimer);
      clearTimeout(slowTimer);
      slipFigure.classList.remove("loading");
    }
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const typed = normalise(input.value);
  // The tool reads at most 64 characters, so a longer paste is answered here with its true length.
  if (typed.length > IFSC_LENGTH) {
    endCurrent();
    say(`An IFSC has 11 characters. This one has ${int.format(typed.length)}.`, "Not yet.");
    return;
  }
  void lookUp(input.value);
});

input.addEventListener("input", () => {
  drawBoxes();
  const typed = normalise(input.value);
  if (typed.length === IFSC_LENGTH) {
    void lookUp(input.value);
    return;
  }
  endCurrent();
  if (typed.length > IFSC_LENGTH)
    say(`Only the first eleven characters fit. You pasted ${int.format(typed.length)}.`);
  else say("");
});
input.addEventListener("focus", drawBoxes);
input.addEventListener("blur", drawBoxes);

let sample = 0;
$("another").addEventListener("click", () => {
  sample = (sample + 1) % SAMPLES.length;
  void lookUp(SAMPLES[sample] ?? FEATURED);
});

more.addEventListener("click", () => {
  const open = more.getAttribute("aria-expanded") !== "true";
  for (const row of document.querySelectorAll<HTMLElement>("[data-more]")) row.hidden = !open;
  more.setAttribute("aria-expanded", String(open));
  more.textContent = open
    ? "Show the largest twelve"
    : `Show all ${int.format(document.querySelectorAll(".reg-row").length)} banks`;
});

startSearch(source);
