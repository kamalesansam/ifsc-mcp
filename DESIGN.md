# DESIGN.md: ifsc-mcp

Sources of truth, in order: the owner's design rules (45 numbered "never" rules and a review checklist, kept outside this repo), then the dataset index the build writes (`public/data/index.json`), which every number on the page comes from. If this file and a source disagree, the source wins and this file is fixed.

Add to this file first, then use. A colour, size, spacing step or radius that is not here does not exist.

## 1. Visual theme and atmosphere

The bank form. The product answers one question about a bank branch, so the page is the paper form people already fill in at a bank: the code written into eleven boxes, one character each, and the answer printed underneath as a slip. An IFSC is exactly eleven characters in three parts (four letters for the bank, a zero, six for the branch), and Indian bank forms ask for it in boxes, so this page could belong to no other project in the queue.

One page of pale green paper from top to bottom, ink in bottle green. The dark ground appears once, for the band that shows the same lookup the way an AI assistant makes it. Density is low: one narrow column, like a slip on a desk. The thing a visitor remembers is the code filling its boxes and the slip that prints under it.

Mood: clerical, exact, calm, printed, trustworthy.

## 2. Colour palette and roles

| Token | Value | Role |
| --- | --- | --- |
| `--page` | `#ebf0e7` | The paper. The ground of the whole page. |
| `--dark` | `#11342a` | Bottle-green ink: all text on paper, the box borders, the slip's rules, the bars of the register. The ground of the one dark band. |
| `--accent` | `#be3418` | Vermilion, the colour of a bank's rubber stamp. The primary button and the focus ring only. |
| `--on-accent` | `#ebf0e7` | Text on the primary button. |
| `--skeleton` | `color-mix(in srgb, var(--dark) 12%, var(--page))` | Skeleton rows on paper, the empty part of a bar in the register, and the hairline between the rows of branches found. |
| `--skeleton-dark` | `color-mix(in srgb, var(--page) 16%, var(--dark))` | Hairlines and skeletons on the dark band. |

Measured with `check_look.py`: ink on paper 11.72:1; button text on the accent 4.91:1; the accent against the paper 4.91:1, against the dark band 2.39:1. So primary buttons sit on the paper only, and the focus ring is two-tone (`.two-tone`) on the dark band. Paper on the dark band is the same 11.72:1.

## 3. Typography

| Job | Family | Weight | File | Bytes |
| --- | --- | --- | --- | --- |
| Voice: h1 and h2 | Libre Caslon Display | 400 | `libre-caslon-display-latin-400-normal.woff2` | 24,236 |
| Fittings: everything else | Atkinson Hyperlegible Next | 400 | `atkinson-hyperlegible-next-latin-400-normal.woff2` | 12,096 |
| Fittings: labels, buttons, the code in the boxes | Atkinson Hyperlegible Next | 600 | `atkinson-hyperlegible-next-latin-600-normal.woff2` | 12,672 |
| | | | Total | 49,004 |

Why this voice: a Caslon is the face of printed forms and ledgers, and the display cut has the fine strokes that read as finished at a large size. Why these fittings: Atkinson Hyperlegible Next draws a slashed zero and tells I, l and 1 apart, which matters on a page about codes that mix letters and digits.

Measured with `font_metrics.py`: Caslon Display cap height 0.690, x-height 0.424, no tabular digits; Atkinson cap height 0.668, x-height 0.496, tabular digits with `font-variant-numeric: tabular-nums`. Atkinson has the higher x-height, so it carries everything under 17 px. Caslon Display has one weight and no tabular digits, so it never sets a number: no headline holds a digit.

Headline weight: 400, the face's only weight. Waiting on Sam, default shipped (the owner's rule asks for a bold voice; the luxury typography request asks for fine strokes).

Scale (slope = (max - min) / 890, intercept = min - slope * 390):

| Token | 390 px | 1280 px | Value |
| --- | --- | --- | --- |
| `--fs-h1` | 40 | 64 | `clamp(2.5rem, 1.843rem + 2.697vw, 4rem)` |
| `--fs-h2` | 30 | 44 | `clamp(1.875rem, 1.492rem + 1.573vw, 2.75rem)` |
| `--fs-standfirst` | 19 | 22 | `clamp(1.1875rem, 1.105rem + 0.337vw, 1.375rem)` |
| `--fs-prose` | 17 | 18 | `clamp(1.0625rem, 1.035rem + 0.112vw, 1.125rem)` |
| `--fs-box` | 16 | 28 | `clamp(1rem, 0.671rem + 1.348vw, 1.75rem)` (the widest glyph, W, keeps about 3.5 px from each border at 360 px) |
| `--fs-label`, `--fs-small` | 14 | 14 | `0.875rem` |

Element rules:

- h1: Caslon Display 400, `--fs-h1`, leading 1.06, tracking -0.015em, sentence case, `text-wrap: balance`.
- h2: Caslon Display 400, `--fs-h2`, leading 1.08, tracking -0.015em.
- Standfirst: Atkinson 400, `--fs-standfirst`, leading 1.35.
- Prose: Atkinson 400, `--fs-prose`, leading 1.5, measure 34rem.
- Labels and the slip's terms: Atkinson 600, 14 px, leading 1.4.
- The code in the boxes: Atkinson 600, `--fs-box`, tabular figures.
- Every number: Atkinson with tabular figures (`.num`, `dd`, tables).

Line breaks: the widest line of each heading is measured with `heading_breaks.py` at 360, 390, 768, 960, 1024 and 1280 px; the results are in the spec's review.

Loading: the three files are self-hosted and `font-display: swap`. Fallbacks from `font_metrics.py` (Georgia for the voice, Arial for the fittings) keep line lengths through the swap. Only the voice is preloaded.

## 4. Component stylings

- **Focus ring:** 2 px of the accent at a 2 px offset. On the dark band, two-tone: an inner ring in the band's text colour.
- **Primary button:** accent fill, `--on-accent` text, Atkinson 600 16 px, 48 px tall, square, on the paper only. Hover lifts 1 px, press scales to 0.98, 150 ms.
- **Text button:** Atkinson 600 16 px, no fill, underline at a 3 px offset on hover and focus, 44 px hit area.
- **The boxes:** eleven boxes in three groups, 4, 1 and 6, with `--group-gap` between groups and `--box-gap` inside one. Each box has a 1 px ink border and holds one character in Atkinson 600. The fifth box is drawn with a dashed border, and its caption says "Zero", because it only takes a zero. Under each group a 14 px caption: "Bank", "Zero", "Branch". The boxes are elements, never a background. One real text input lies over them with transparent text, so typing, pasting and the phone keyboard all work; the box for the next character carries a 2 px ink underline. A long paste never widens the boxes: only the first eleven characters are drawn, and the sentence under the boxes says how many were pasted.
- **Validation line:** under the boxes, Atkinson 14 px, a 600 lead word, then the tool's own sentence ("Not yet. An IFSC has 11 characters. This one has 9."). Shown on submit, or once eleven characters are in. The border of the boxes does not change colour.
- **The slip:** a `dl` with hairline rows in ink, terms in 14 px 600, values in prose size. Values from the data are shown in capitals as the dataset has them and carry `data-quoted`. When the bank that runs the branch is not the bank whose code it uses, a row "Code belongs to" says so.
- **Status line:** under the buttons, held at the height of its longest state (four lines and a row of text buttons), so an answer never moves the slip.
- **Skeleton:** each slip value keeps its row and shows a bar of `--skeleton` the width of a typical value while the chunk loads.
- **Error line:** one sentence and one text button ("Could not load the branch list. Try again."), the code kept in the boxes.
- **Asked and Answered:** on the dark band, two labelled lists (`dl`), never a terminal or a code window, no monospace. Asked: the method, the tool and its argument. Answered: each field of the reply.
- **The register:** a ranked list of banks with a bar each: the name, the code, the count in tabular figures, and a 6 px bar in ink on a `--skeleton` track whose length is the bank's share of the largest bank.
- **Roadmap:** an ordered list; each title is a link to its issue or pull request, with a status word.
- **404:** the bank form's heading and one sentence, one button back, and a real screenshot of the page.

## 5. Layout principles

Spacing from `base.css`: 8, 12, 16, 24, 32, 48 px (`--s1` to `--s6`), and the side inset `clamp(16px, 3.5vw, 56px)`. No step is added.

- One column, `--column: 34rem` wide at most, centred. The paper runs full width. No two-column split anywhere, at any width.
- Sections are separated by `--s6` top and bottom padding, and by a hairline rule in ink.
- Component dimensions: `--box-h` 48 to 64 px, `--box-gap` 4 px, `--group-gap` 12 px, `--bar-h` 6 px, `--hit` 44 px, `--control` 48 px.
- Radius: square everywhere (`--radius-none`). No hero panel.

## 6. Depth and elevation

Depth comes from colour and rules: ink on paper, and the one dark band. No shadows.

| Layer | z-index |
| --- | --- |
| Page | auto |
| The transparent input over the boxes | 1 |

## 7. Do's and don'ts

- Do: keep everything in one narrow column; write numbers in Atkinson with tabular figures; show dataset values exactly as the dataset has them.
- Do not: set a number in Caslon; draw boxes with a gradient or a background image; use monospace anywhere; add a second dark band.
- Owned by this project: the boxes, the printed slip, the passbook of releases (when the sync ships), the single narrow column.
- Not to borrow: a self-typing question, a paper block inside a dark band, a field of square marks, headline beside content in bands (retrieval-bench); a bubble sheet or margin rail (llm-evals).
- Rules leaned on most: 6 (one accent), 11 (no shadows), 20 (no terminal mockups), 29 (no italic), 32 (tabular live numbers), 40 (no em dashes).

## 8. Responsive behaviour

The same single column at every width. Under 34rem plus the insets it fills the width; above it, it is centred. The box size grows with `--box-h` from 48 to 64 px. Tested at 360, 390, 430, 768, 1024 and 1280 px wide, and 1280 x 609 and 1024 x 600. No viewport-height units are used. Every control is at least 44 px.

## 9. Agent prompt guide

```
--page #ebf0e7  --dark #11342a  --accent #be3418 (button and focus only)  --on-accent #ebf0e7
voice: Libre Caslon Display 400, never a number   fittings: Atkinson Hyperlegible Next 400 600
one column, 34rem, centred; square; one dark band (the assistant's view)
```

Prompts that work:

1. "Add a row to the slip for a new field from the dataset, as a `dt`/`dd` pair with `data-quoted` on the value."
2. "Add a step to the Asked and Answered band from the visitor's last lookup, with the real byte count of the file it read."
3. "Add a bank to the register: name, code, count, bar in ink on the skeleton track."

Before handing off: `check_demo.py` and `check_look.py` pass; screenshots at 390 and 1280 px looked at; a paste of a long string at 360 px does not widen the page.

## 10. Motion

Tokens from `base.css`: `--ease-standard` and `--dur-press` 150 ms. Added here: none.

| Moment | Trigger | What moves | Reduced motion |
| --- | --- | --- | --- |
| The code is stamped in | first view, in CSS from the first frame | the featured code's characters appear box by box, 100 ms apart, 1.1 s in all | the code is there from the start |
| The slip prints | after the stamp (its rows are hidden from the first frame and wait 1.15 s), and after each lookup | the slip's rows fade in from 4 px below, 400 ms | a cut |
| Button press | hover, press | the primary button lifts 1 px, presses to 0.98 | none |

Nothing else moves.
