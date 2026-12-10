import { findBank } from "./core/dataset.ts";
import { IFSC_LENGTH, normalise } from "./core/ifsc.ts";
import { type Trace, traceLookup } from "./core/trace.ts";
import { siteSource } from "./browser-source.ts";
import { answered, asked, esc, int, slipRows, steps } from "./render.ts";
import { FEATURED, SAMPLES } from "./samples.ts";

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

let pending = 0;
const source = siteSource(`${import.meta.env.BASE_URL}data/`, () => {
  if (pending > 0) say("Still reading the branch list. The connection is slow.");
});

function say(text: string, lead?: string): void {
  statusText.innerHTML = lead ? `<strong>${esc(lead)}</strong> ${esc(text)}` : esc(text);
  statusActions.replaceChildren();
  statusActions.hidden = true;
}

function offer(label: string, buttons: [string, () => void][]): void {
  statusActions.replaceChildren();
  if (label) {
    const span = document.createElement("span");
    span.textContent = label;
    statusActions.append(span);
  }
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
    box.classList.toggle("zero-hint", i === 4 && code.length <= 4);
    box.classList.toggle("next", document.activeElement === input && i === code.length);
  });
}

function print(): void {
  if (reduced.matches) return;
  slipFigure.classList.remove("printing");
  void slipFigure.offsetWidth;
  slipFigure.classList.add("printing");
}

function show(trace: Trace, owner: string | null): void {
  stepsList.innerHTML = steps(trace);
  askedList.innerHTML = asked(trace.typed);
  answeredList.innerHTML = answered(trace);
  const { result } = trace;
  if (result.error === undefined) {
    slip.innerHTML = slipRows(result.data as unknown as Parameters<typeof slipRows>[0], owner);
    print();
    say(
      `Found in file ${int.format((trace.chunkIndex ?? 0) + 1)} of ${int.format(trace.bank?.chunks.length ?? 0)} for ${trace.bankCode ?? ""}.`,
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

async function lookUp(code: string): Promise<void> {
  input.value = code;
  drawBoxes();
  pending++;
  const slow = setTimeout(() => slipFigure.classList.add("loading"), 150);
  say("Reading the branch list.");
  try {
    const trace = await traceLookup(source, code);
    const owner = trace.bankCode
      ? (findBank(await source.index(), trace.bankCode)?.name ?? null)
      : null;
    show(trace, owner);
  } catch {
    say("Could not load the branch list.");
    offer("", [["Try again", () => void lookUp(code)]]);
  } finally {
    pending--;
    clearTimeout(slow);
    slipFigure.classList.remove("loading");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  void lookUp(input.value);
});

input.addEventListener("input", () => {
  drawBoxes();
  const typed = normalise(input.value);
  if (typed.length > IFSC_LENGTH)
    say(`Only the first eleven characters fit. You pasted ${int.format(typed.length)}.`);
  else if (typed.length === IFSC_LENGTH) void lookUp(input.value);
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

/** The first view: the featured code is stamped into the boxes, then the slip prints. */
function stamp(): void {
  if (reduced.matches) return;
  boxes.forEach((box) => box.classList.add("unstamped"));
  boxes.forEach((box, i) => setTimeout(() => box.classList.remove("unstamped"), 100 * (i + 1)));
  setTimeout(print, 100 * boxes.length + 50);
}
stamp();
