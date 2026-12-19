## Round 1, 2026-12-19

Screenshots opened first (search-390.jpg, search-1280.jpg), then the code, then the running build driven with Playwright at 360, 390 and 1280 px.

### Checklist

- A1: FAIL. Rule 32: the live counts in the status line ("563 branches match. Showing 1 to 5. Read 22 of the bank's 23 files") have `font-variant-numeric: normal` (measured on `#s-status-text`). No other rule from 1 to 45 is breached: no gradient, shadow, italic, monospace, pill, icon, emoji, em dash or opacity hover in the section.
- A2: PASS. Computed colours in the section are only `--dark`, `--page`, `--accent` and `--skeleton`. (Note: `--skeleton` is used for the hairlines between result rows, a role DESIGN.md does not list for it.)
- A3: FAIL. Families and weights are right (Caslon Display 400 for the h2, Atkinson 400 and 600 elsewhere, all FontFaces `loaded`), the headline is in sentence case, there is no italic and nothing is under 14 px. But the status line's live numbers are not tabular (see A1).
- A4: PASS. All copy matches the spec word for word. Dataset values are `data-quoted`. No buzzwords, em dashes or emojis.
- A5: PASS. Real HDFC Pune branches from the release are in the HTML, and every search runs on the real files.
- B1: PASS. search-390.jpg and search-1280.jpg are both present.
- B2: FAIL. At 360 px, I put 64 unbroken characters in "City or district" and "Words" (a 300-character paste is capped to 64) and pressed Search. `scrollWidth` became 800. The quoted value in the Asked note cannot break, and it stretches the `.sect` grid track, so the h2, the form and every field widen past the screen. Gutters are 16 px. Every control is at least 44 px: selects, inputs and Search are 48, the text buttons 44.
- B3: PASS. No app-scheme links and no `localStorage` or `sessionStorage`.
- B4: PASS. The section uses no viewport-height units.
- C1: PASS. Total JS is 31.4 KB gz (dist main.js). `core/search.ts` minifies to about 1.7 KB gz, so the section's code is within its 4 KB line. HTML is 13.9 KB gz.
- C2: n/a. The section has no images.
- C3: PASS. The only transition is `transform` on `.btn-primary`. Results are replaced without animation.
- C4: PASS (accepted). The builder measured Lighthouse mobile at 100 in three runs. Lighthouse is not installed here, so I did not re-run it.
- D1: PASS. With JS disabled, the five rows, the status line and the Asked note are in the HTML. Section height is 1591.69 px at 390 with no JS, with JS held back 1.5 s, and after load. No element sits at opacity 0.
- D2: PASS. The section adds no motion. The global reduced-motion block covers the button.
- D3: FAIL. Every state works: loading (the skeleton comes on after 150 ms, at the same height), slow (the 8 s sentence), failure (input kept, Try again re-runs, including Next five), offline (the featured rows stay), places that begin with PU, places nearby, search without the words, and a late older answer dropped. But the spec's height state does not hold. The section changes height by one line (±19.6 px) between searches, because the Asked note reflows:
  - at 360/390: SBIN with no state is -19.6, and BARB in DADRA AND NAGAR HAVELI AND DAMAN AND DIU is +19.6;
  - at 1280: SBIN, KERALA, munnar is -19.6 against the featured search.
  The register below moves with it.
- D4: PASS. Hover and press styles are only on the primary button and the text buttons.
- E1: FAIL. My own interface pass on the changed files found the overflow (B2), the non-tabular counts (A1) and the height change (D3).
- E2: FAIL. Critique of the 390 screenshot:
  - Each `.found-head` reserves 2lh, so for a one-line name the place ("PUNE") floats a blank line below its branch, 51 px from the row top. Only row five, whose name wraps, reads as one unit. The rows look unset.
  - (Note, not counted as a failure:) about 96 px of empty space sits under the one-line status at rest. The spec asks for this reservation.
- E3: PASS. Every control has a label, the hint is tied with `aria-describedby`, and the status is `role="status"`. Focus shows a 2 px accent outline at 2 px offset on the selects, inputs, Search and text buttons (inputs also get a 2 px border). Ink on paper is 11.72:1 and button text 4.91:1.
- E4: n/a. The section writes no data. Checked anyway: every injected value goes through `esc()` or `textContent`.
- F1: FAIL. Criterion 5 fails (below).
- F2: PASS. No TODOs, placeholders or commented-out code in the changed files.

### Acceptance criteria

1. PASS. With JS off, all five rows, the status line and "Asked: search_branches with bank "HDFC", state "MAHARASHTRA", place "PUNE", limit 5." are in the HTML. Height is 1591.69 px with scripts held 1.5 s and after they run.
2. PASS. "2 branches match. Showing 1 to 2. Read 2 of the bank's 53 files, found through its list of places." Rows are SBIN0008650 and SBIN0070135.
3. PASS. Next five shows "Showing 6 to 10.", and First five returns to 1 to 5, starting at HDFC0000007.
4. PASS. "puna" offers "Places that begin with PU:" PULGAON, PUNE, PURNA. Pressing PULGAON fills the field and searches it (1 match).
5. FAIL. The paste alone is capped at 64 and widens nothing at 360. Pressing Search after it widens the page to 800 px through the Asked note (B2).
6. PASS. `tests/server.test.ts` compares the stdio server and the page handler for three search_branches calls and a cursor page. 24 of 24 tests pass, run here.
7. PASS. No monospace, terminal, italic or shadow. One accent, on Search and focus only. Every control is 44 px or more.
8. PASS. `check_demo.py` passes at 390 and 1280 (run here). Lighthouse 100 accepted from the builder.

Told apart: yes. Beside the six first screens, the section cannot be taken for any of them. Its form, status and ranked list shares a skeleton with retrieval-bench's hero, but this one sits on pale green paper with a vermilion stamp button that does not span the width, and its results are hairline counterfoils, not a paper block in a dark band.

Refined: yes. The Caslon Display 400 h2 reads as fine and finished. The fittings are quiet. The codes in Atkinson 600 with slashed zeros read clerical, not blocky. Nothing reads as heavy or like a game.

Verdict: FAIL

1. Stop long values widening the page. Add `grid-template-columns: minmax(0, 1fr)` to `.sect` (or to `.search`), and add `overflow-wrap: anywhere` to `#s-asked` (and `.note`). Then a 64-character unbroken place or words value wraps inside 360 px. This unblocks B2, criterion 5, F1 and E1.
2. Set the status line's live numbers in tabular figures. Wrap the counts in `searchFound` in `.num`, or give `.search-status` `font-variant-numeric: tabular-nums`. This unblocks A1 (rule 32) and A3.
3. Hold the Asked note's height so the section stays the same height between searches.
   - Give `#s-asked` a `min-block-size` of its longest ordinary case: three lines of 14 px at the UI leading at 360 px, with a long bank code, the longest state, a place and words.
   - Keep `limit 5` on one line (it orphans "5." at 1280 in the featured note).
   - Re-measure at 360, 390 and 1280 with SBIN and no state, BARB in DADRA AND NAGAR HAVELI AND DAMAN AND DIU, and SBIN, KERALA, munnar.
   This unblocks D3.
4. Seat the place directly under its branch name. Move the reserved height from `.found-head { min-block-size: 2lh }` to the row: a `min-block-size` on `.found-row` equal to two name lines, one 14 px place line and the padding. The list keeps its height, and the empty space falls at the foot of the row instead of between the name and its place. This unblocks E2.

### Notes (not failures)

- The h2 sets on one line at 390 px and 1280 px, where the spec's wireframe says two lines. It reads well on one line, so update the spec rather than the page.
- The spec asks for a hairline rule above the section. The section has none (`border-top: 0`). It starts directly under the dark band, where an ink rule would not show. Update the spec or add the rule.
- At rest, about 96 px of reserved space sits empty under the status line, as the spec asks. It reads as a gap on the phone. Consider whether three lines plus a button row is really the longest state at 390 px.
- `--skeleton` is used for the hairlines between result rows. Add that role to DESIGN.md's table.
- On a no-results bank with no state ("in any state"), the nearby-places lookup fetches every one of the bank's state place files (36 for SBIN). It works, but costs data on a phone.
- After a tool error, `lastArgs` is updated but `nextCursor` is not. If a tool error is ever reachable from the form, Next five would then send a stale cursor. The form cannot reach a tool error today.
- The probe script's long-paste check uses `fill()` and never presses Search, which is why it passed criterion 5.
