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

## Round 2, 2026-12-19

Screenshots opened first (search-390.jpg, search-1280.jpg), then the sibling first screens in looks/, then the code, then the running build driven with Playwright at 360, 390 and 1280 px: 15 searches per width (featured, SBIN with no state, SBIN KERALA munnar, BARB in DADRA AND NAGAR HAVELI AND DAMAN AND DIU, HDFC MAHARASHTRA puna, PUNE with "zzzz", HDFC any state puna, CRUB and KAIJ (the longest bank names), CCBL in DADRA AND NAGAR HAVELI AND DAMAN AND DIU, SBIN UTTAR PRADESH LUCKNOW, SBIN any state "zzzz", DICG), seven searches with real words, Next five twice and First five, 64 unbroken characters (W, m, 0) typed into both fields and searched, a failed load, a slow load, offline, a late older answer, no JS, and scripts held back 1.5 s. The probe passes all 16 of its checks, run here.

### Checklist

- A1: PASS. No rule from 1 to 45 is breached. The round 1 breach of rule 32 is fixed: `#s-status-text` now computes `font-variant-numeric: tabular-nums`, as do the codes and the Asked note's numbers. No gradient, shadow, backdrop filter, italic, monospace, pill, icon, emoji or em dash in the section or its code (grep of the six files, and zero elements in the section with a shadow or background image).
- A2: PASS. Computed colours in the section are only `--dark`, `--page`, `--accent` and `--skeleton`.
- A3: PASS. Caslon Display 400 for the h2, Atkinson 400 and 600 elsewhere, every shipped FontFace `loaded`. Sizes in the section are 30, 17, 16 and 14 px. Sentence case, no italic, live numbers tabular.
- A4: PASS. Copy matches the spec. Dataset values are `data-quoted`. No buzzwords, em dashes or emojis.
- A5: PASS. Real HDFC Pune branches are in the HTML, and every search runs on the release's files.
- B1: PASS. search-390.jpg and search-1280.jpg are present and current.
- B2: PASS. Round 1's overflow is fixed. 64 unbroken W, m or 0 in both fields, then Search: `scrollWidth` stays 360 at 360 and 390 at 390, and the rightmost element edge is 344 at 360, so the 16 px gutter holds. Selects, inputs and Search are 48 px tall, the text buttons (Next five, First five, Try again, the offered places) 44 px.
- B3: PASS. No app-scheme links, no `localStorage` or `sessionStorage`.
- B4: PASS. No viewport-height units in the section.
- C1: PASS. Total JS is 31.4 KB gz (31,387 bytes); check_demo counts 31,563 bytes of script on first view. HTML is 13.6 KB gz.
- C2: n/a. The section has no images.
- C3: PASS. The only transition is `transform` on the primary button. Results and the skeleton swap with no animation.
- C4: PASS (accepted). Lighthouse mobile 100 in three runs, from the builder.
- D1: PASS. With JS off, the five rows, the status line and the Asked note are in the HTML (section 1612.30 px at 390). With scripts held 1.5 s the height is the same before and after at 360 (1637.80), 390 (1612.30) and 1280 (1581.92). Nothing waits at opacity 0.
- D2: PASS. The section adds no motion; the global reduced-motion block covers the button.
- D3: FAIL. Every state works: the skeleton comes on after 150 ms at the same height, the 8 s sentence appears, a failed load keeps "KOCHI" and "MAIN" and Try again re-runs (also from Next five), offline keeps the featured rows, places that begin with PU, places nearby, search without the words, and a late SBIN answer is dropped behind a later HDFC NAGPUR search. Round 1's Asked-note reflow is fixed: across all searches above, and seven with real words, the section moves 0.00 px at every width. But the height still breaks when the offered place names wrap onto a second row of buttons. The status line reserves one row of buttons (110.8 px at 360); a second row adds 24.39 px to the section, and the list, pager, notes and register below move down:
  - at 360: HDFC, any state, "puna" (PUDUCHERRY, PUDUKKOTTAI, PUDUKOTTAI);
  - at 390: SBIN, any state, "thx" (THADACH, THADIKKARANKON, THADIPAWANI) and "sex" (SEALJORI, SECC SURAT, SECTOR V SALT LAKE).
  The same searches hold at 1280.
- D4: PASS. Hover and press only on the primary button and the text buttons.
- E1: FAIL. My interface pass on the changed files found the height change from a wrapped row of place buttons (D3). Nothing else.
- E2: PASS. Critique of the 390 screenshot: round 1's finding is fixed. Each place now sits directly under its branch name (0 px between them, every row 95.6 px), and the spare room falls at the foot of the row. The hierarchy reads in order: heading, form, stamp button, status, ruled list, pager, notes. The remaining gaps are noted below.
- E3: PASS. Every control is labelled, the hint is tied with `aria-describedby`, the status is `role="status"`. Focus, tabbing through the section: a 2 px accent outline at 2 px offset on every control, and the selects and inputs also get a 2 px border. Ink on paper 11.72:1, button text 4.91:1.
- E4: n/a. The section writes no data. Every injected value goes through `esc()` or `textContent`.
- F1: PASS. All eight criteria are met (below).
- F2: PASS. No TODOs, placeholders, lorem ipsum or commented-out code.

### Acceptance criteria

1. PASS. The rows, the status line and "Asked: search_branches with bank "HDFC", state "MAHARASHTRA", place "PUNE", limit 5." are in the HTML with JS off. Height is the same with scripts held 1.5 s, at 360, 390 and 1280.
2. PASS. "2 branches match. Showing 1 to 2. Read 2 of the bank's 53 files, found through its list of places." with SBIN0008650 and SBIN0070135.
3. PASS. Next five shows "Showing 6 to 10." (and 11 to 15 after a second press), and the Asked note gains the cursor. First five returns to 1 to 5, starting at HDFC0000007.
4. PASS. "Places that begin with PU:" PULGAON, PUNE, PURNA. Pressing PULGAON fills the field and finds 1 branch.
5. PASS. A 300-character paste is capped at 64 in both fields, and after Search nothing widens at 360.
6. PASS. `tests/server.test.ts` and `tests/search.test.ts`: 24 of 24 pass, run here.
7. PASS. No monospace, terminal window, italic or shadow. One accent, on Search and the focus ring only. Every control is 44 px or more.
8. PASS. `check_demo.py` passes at 390 and 1280 with no failures and no warnings, run here. Lighthouse 100 accepted.

Told apart: yes. Beside the six first screens, nothing in this section could belong to another project. Retrieval-bench has the nearest skeleton (form, status, ranked list), but it is a full-width yellow button and a paper block in a dark band, where this is pale green paper, a short vermilion stamp button and hairline counterfoils with slashed-zero codes.

Refined: yes. The Caslon Display h2 is fine and finished, the fittings are quiet, and the rows now sit as units. Nothing reads as heavy or like a game.

Verdict: FAIL

1. Hold the status line at the height of its real longest state, two rows of place buttons. In `page.css`, change `.search-status` to `min-block-size: calc(3 * var(--lh-ui) * 1em + var(--s1) + 2 * var(--hit))`, and change its comment and the spec's "three lines and a row of text buttons" to "three lines and two rows of text buttons". Re-measure the section height at 360 and 390 with HDFC, any state, "puna" and with SBIN, any state, "thx" and "sex", against the featured search: it must not move. (If the builder would rather not add 44 px of reserve, the other way is to offer only as many names as fit on one row at the current width, and say so in the spec.) This unblocks D3 and E1.

### Notes (not failures)

- The reserve under the status line at rest, about 96 px on the phone, grows to about 140 px with fix 1. It is what the spec asks for, but it reads as a gap. The builder may prefer the one-row alternative in fix 1.
- On a no-results state, the five empty slots keep the list's height, which leaves about 480 px of blank between two ink rules on the phone. The status line above carries the next action, and the spec asks for the fixed height, so it is not a failure. A short sentence in the first slot ("The places above are in this bank's list.") would make it read as intended.
- A 64-character unbroken value in both text fields makes the Asked note 8 lines and the section 98 px taller (59 px with digits). It no longer widens anything. Real words of 11 to 22 characters hold the height.
- The probe has no case where the offered places wrap, which is why it passes D3. Add HDFC, any state, "puna" at 360.
- Two comments sit above `.found-row` in `page.css`; the first is the round 1 text and is now stale. Delete it.
- Carried from round 1 and still open: the h2 sets on one line where the spec says two; the spec asks for a hairline rule above the section and there is none; `--skeleton` as the row hairline is not in DESIGN.md's role table; a no-results search in "any state" fetches every one of the bank's state place files (36 for SBIN); after a tool error `nextCursor` is not reset (not reachable from the form today).

## Round 3, 2026-12-19

Screenshots opened first (search-390.jpg, search-1280.jpg), then the sibling first screens in looks/, then the code, then the running build driven with Playwright at 360, 390 and 1280 px: 21 searches per width (featured, SBIN with no state, SBIN KERALA munnar, HDFC any state "puna", SBIN any state "thx" and "sex", BARB in DADRA AND NAGAR HAVELI AND DAMAN AND DIU, SBIN UTTAR PRADESH LUCKNOW, DICG, the longest status sentences from the index (CCBL in DADRA AND NAGAR HAVELI AND DAMAN AND DIU, CRUB, KAIJ) with a place and with "zzzz", and the five bank and state pairs whose place files hold the longest three names under one two-letter lead), 64 unbroken W, m and 0 in both fields then Search, a failed load and Try again, a slow load (9.5 s), offline, a late SBIN answer held back behind a later HDFC NAGPUR search, no JS, scripts held back 1.5 s, and a keyboard pass. The probe passes all 17 of its checks, run here. `check_demo.py` passes with 0 failures and 0 warnings. 24 of 24 tests pass in `tests/server.test.ts` and `tests/search.test.ts`.

### Checklist

- A1: PASS. No rule from 1 to 45 is breached. The live numbers are tabular (`#s-status-text`, `.found-code` and the Asked note's `.num` compute `tabular-nums`). No gradient, shadow, backdrop filter, italic, monospace, pill, icon, emoji or em dash in the section or the six files (grep, and computed `box-shadow: none` on every element in the section).
- A2: PASS. Computed colours in the section are only `--dark` (rgb 17 52 42), `--page` (rgb 235 240 231), `--accent` (rgb 190 52 24) and `--skeleton`.
- A3: PASS. Caslon Display 400 for the h2 (30 px at 390), Atkinson 400 and 600 elsewhere at 17, 16 and 14 px; all three shipped FontFaces `loaded`. Sentence case, no italic, nothing under 14 px.
- A4: PASS. Copy matches the spec. Dataset values are `data-quoted`. No buzzwords, em dashes or emojis.
- A5: PASS. Real HDFC Pune branches are in the HTML, and every search runs on the release's files.
- B1: PASS. search-390.jpg and search-1280.jpg are present and match the running build.
- B2: PASS. `scrollWidth` stays 360 and 390 in every search above, including 64 unbroken characters in both fields and the 45-character place names offered as buttons (they wrap inside the button and end at 344 px, the 16 px gutter). Selects, inputs and Search are 48 px tall; Next five, First five, Try again, Search without the words and every offered place are 44 px or more.
- B3: PASS. No app-scheme links, no `localStorage` or `sessionStorage`.
- B4: PASS. No viewport-height units in the section.
- C1: PASS. Main JS 31,387 bytes gz; check_demo counts 31,563 bytes of script and 99,726 bytes on first view. HTML 13,573 bytes gz.
- C2: n/a. The section has no images.
- C3: PASS. The only transition is `transform` on the primary button.
- C4: PASS (accepted). Lighthouse mobile 100 in three runs, from the builder.
- D1: PASS. With JS off the five rows, the status line and the Asked note are in the HTML. Section height with scripts held 1.5 s equals the height after they run: 1681.80 at 360, 1656.30 at 390, 1625.92 at 1280.
- D2: PASS. The section adds no motion; the global reduced-motion block covers the button.
- D3: FAIL. Round 2's case is fixed: HDFC any state "puna" at 360 and SBIN any state "thx" and "sex" at 390 now move the section 0.00 px, and so do 16 other searches at every width. Loading (skeleton after 150 ms, same height), slow (the 8 s sentence, same height), failure (KOCHI and MAIN kept, Try again re-runs), offline (featured rows stay, the failure sentence shows), places that begin with, places nearby, search without the words and a late older answer (dropped; the HDFC NAGPUR rows and Asked note stay) all work. But the reserve is two rows of buttons, and the release's place files hold names long enough that three of them take three rows. The section grows and everything below it moves:
  - Bank of India, WEST BENGAL, "khzz" (KHAGENHAT VIA BIRPARADIST JALPAIGURI, KHANTURA DISTRICT TWENTY FOUR PARGANAS NORTH, KHANTURADISTRICT TWENTY FOUR PARGANAS NORTH): +26.73 px at 360, +25.95 at 390, +24.39 at 1280.
  - Bank of India, WEST BENGAL, "gozz" and "bhzz": +26.73 / +25.95 at 360, +25.95 at 390, +24.39 at 1280.
  - Punjab National Bank, RAJASTHAN, "ghzz": +25.17 at 360 and 390, +24.39 at 1280. Punjab National Bank, BIHAR, "bozz": +25.17 at 360 and 390.
  Any mistyped place after those two-letter leads in those states does the same; these are two of the largest banks.
- D4: PASS. Hover and press only on the primary button and the text buttons.
- E1: FAIL. My interface pass on the changed files found the height change from a third row of offered places (D3). Nothing else.
- E2: PASS. Critique of the 390 screenshot: the hierarchy reads in order (heading, paragraph, form, stamp button, status, ruled counterfoils, pager, notes), each place sits under its branch name, and the codes read clerical. The 140 px of blank under the one-line status at rest is the largest gap in the section; it follows the house pattern of the lookup's held status line (the shipped first screen has the same kind of reserve), so it is a note, not a failure.
- E3: PASS. Every control is labelled, the hint is tied with `aria-describedby`, the status is `role="status"`. Tabbing through: a 2 px accent outline at 2 px offset on every control, `:focus-visible` true; selects and inputs also take a 2 px border; text buttons show the underline. Ink on paper 11.72:1, button text 4.91:1.
- E4: n/a. The section writes no data. Every injected value goes through `esc()` or `textContent`.
- F1: PASS. All eight criteria are met (below).
- F2: PASS. No TODOs, placeholders, lorem ipsum or commented-out code. Round 2's stale comment above `.found-row` is gone.

### Acceptance criteria

1. PASS. Rows, status line and "Asked: search_branches with bank "HDFC", state "MAHARASHTRA", place "PUNE", limit 5." are in the HTML with JS off; height equal with scripts held 1.5 s at 360, 390 and 1280.
2. PASS. "2 branches match. Showing 1 to 2. Read 2 of the bank's 53 files, found through its list of places." with SBIN0008650 and SBIN0070135.
3. PASS. Next five shows "Showing 6 to 10."; First five returns to 1 to 5, starting at HDFC0000007.
4. PASS. "Places that begin with PU:" PULGAON, PUNE, PURNA; pressing PULGAON fills the field and finds 1 branch.
5. PASS. A 300-character paste is capped at 64 in both fields; after Search nothing widens at 360 or 390 (rightmost edge 344 and 374).
6. PASS. `tests/server.test.ts` compares the stdio server and the page handler; 24 of 24 pass, run here.
7. PASS. No monospace, terminal window, italic or shadow. One accent, on Search and the focus ring only. Every control 44 px or more.
8. PASS. `check_demo.py` passes, 0 failures and 0 warnings, run here. Lighthouse 100 accepted.

Told apart: yes. Beside the six first screens, nothing here could belong to another project: pale green paper, a short vermilion stamp button and hairline counterfoils with slashed-zero codes, against retrieval-bench's full-width yellow button and paper block in a dark band.

Refined: yes. The Caslon Display h2 is fine and finished, the fittings are quiet, and the rows sit as units. Nothing reads as heavy or like a game.

Verdict: FAIL

1. Stop the offered place names from ever taking more than the two reserved rows. In `page.css`, keep each offered place to one line: `.status-actions .textbtn { max-inline-size: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }` (the press still fills the full name, which stays the button's text). In `search-page.ts`, after `offer()` renders the place buttons, remove any button whose `offsetTop` puts it on a third row, so the offer shows two or three names as the width allows. Say so in the spec's status line ("up to three place names, as many as fit on two rows"). Re-measure against the featured search at 360, 390 and 1280 with Bank of India, WEST BENGAL, "khzz", "gozz" and "bhzz", and Punjab National Bank, RAJASTHAN, "ghzz" and BIHAR, "bozz": the section must move 0 px. Add the Bank of India "khzz" case at 360 and 1280 to the probe. This unblocks D3 and E1.

### Notes (not failures)

- The reserve under the status line at rest is now 140 px at every width. The status line's longest state drives it; if fix 1 is taken, the builder could also consider whether one row of names is enough, which would take 44 px off the gap.
- A 64-character unbroken value in both text fields still makes the Asked note taller (+97.95 px at 360 and 390, +39.17 at 1280). It widens nothing; real words hold the height.
- Carried and still open in the spec: it says the h2 sets on two lines (it sets on one at 360, 390 and 1280) and asks for a hairline rule above the section (there is none; the section starts under the dark band). Update the spec text.
- Carried: `--skeleton` as the hairline between result rows is not in DESIGN.md's role table; a no-results search in "any state" fetches every state place file of the bank (36 for SBIN); after a tool error `nextCursor` is not reset (not reachable from the form today).
- The probe's 360 loop measures only names that fit on two rows; it has no case with the release's longest place names, which is why it passes D3.

## Round 4, 2026-12-19

Screenshots opened first (search-390.jpg, search-1280.jpg), then the sibling first screens in looks/ (board.png, ifsc-mcp-390.png, retrieval-bench-390.png), then the code, then the running build driven with Playwright at 360, 390 and 1280 px: 25 searches per width (featured; Bank of India WEST BENGAL "khzz", "gozz", "bhzz", "kh"; Punjab National Bank RAJASTHAN "ghzz" and BIHAR "bozz"; HDFC any state "puna"; SBIN any state "thx" and "sex"; HDFC MAHARASHTRA "puna"; PUNE with "zzzz"; SBIN with no state; SBIN KERALA munnar; BARB, CCBL, CBIN and PUNB in DADRA AND NAGAR HAVELI AND DAMAN AND DIU, with a place and with "zzzz"; CRUB, KAIJ and DICG, the longest bank names; SBIN UTTAR PRADESH LUCKNOW; SBIN any state "zzzz"), 300 pasted W, m and 0 in both fields then Search, typing without Search, a failed load (`**/data/**` aborted) from Search and from Next five, Try again, a slow load (every data fetch held 9.5 s), offline, a late SBIN answer held 4 s behind a later HDFC NAGPUR search, no JS, scripts held back 1.5 s, and a keyboard pass. The probe passes all 22 of its checks, run here. `check_demo.py` passes with 0 failures and 0 warnings. 53 of 53 tests pass (`npx vitest run`, including `tests/server.test.ts` and `tests/search.test.ts`).

### Checklist

- A1: PASS. No rule from 1 to 45 is breached. Every element in the section computes `box-shadow`, `text-shadow`, `background-image` and `backdrop-filter` as none and `font-style: normal`; no monospace; `font-synthesis: none`. Live numbers are tabular (`#s-status-text`, `.found-code`). Grep of the six files finds no em dash, emoji, TODO, gradient, italic or buzzword.
- A2: PASS. Computed colours in the section are only rgb(17 52 42) `--dark`, rgb(235 240 231) `--page`, rgb(190 52 24) `--accent` and the `--skeleton` mix.
- A3: PASS. Libre Caslon Display 400 for the h2 (30 px at 390, 44 at 1280), Atkinson Hyperlegible Next 400 and 600 elsewhere at 17 (18 at 1280), 16 and 14 px; the three shipped FontFaces read `loaded`. Sentence case, no italic, nothing under 14 px, live numbers tabular.
- A4: PASS. Copy matches the spec, including the status sentences for each state. Dataset values are `data-quoted`. No buzzwords, em dashes or emojis.
- A5: PASS. Real HDFC Pune branches are in the HTML, and every search runs on the release's files.
- B1: PASS. search-390.jpg and search-1280.jpg are present and match the running build.
- B2: PASS. `scrollWidth` stays 360, 390 and 1280 in every search above, including 64 unbroken characters in both fields (rightmost element edge 344 at 360, 374 at 390). Selects, inputs and Search are 48 px tall; Next five, First five, Try again, Search without the words and every offered place are 44 px or more. Gutters 16 px.
- B3: PASS. No app-scheme links, no `localStorage` or `sessionStorage`.
- B4: PASS. No viewport-height units in the section.
- C1: PASS. Main JS 31,449 bytes gz (62 bytes over round 3); `check_demo.py` counts 31,626 bytes of script and 99,790 on first view. HTML 13,574 bytes gz.
- C2: n/a. The section has no images.
- C3: PASS. The only transition is `transform` on the primary button.
- C4: PASS (accepted). Lighthouse mobile 100 in three runs, from the builder.
- D1: PASS. With JS off the five rows, the status line and the Asked note are in the HTML. Section height with scripts held 1.5 s equals the height after they run: 1681.80 at 360, 1656.30 at 390, 1625.92 at 1280. Nothing waits at opacity 0.
- D2: PASS. The section adds no motion; the global reduced-motion block covers the button.
- D3: PASS. Round 3's failure is fixed: Bank of India WEST BENGAL "khzz", "gozz", "bhzz" and Punjab National Bank RAJASTHAN "ghzz" and BIHAR "bozz" now move the section 0.00 px at 360, 390 and 1280, and so do the other 20 searches at every width. `offer()` drops the names that would fall on a third row, so the button block never passes 88 px (two rows at 1280 hold two or three names; at 360 a wrapped name keeps the offer to one). The status text peaks at three lines (CCBL, CRUB, KAIJ, CBIN at 360 and 390). Loading: skeleton on at 150 ms (off at 100), text transparent on `--skeleton`, height 0.00. Slow: the 8 s sentence, height 0.00. Failure: "Could not load the branch lists." with KOCHI and MAIN kept and Try again re-running, also from Next five (which then shows 6 to 10). Offline: the featured rows stay and the failure sentence shows. A late SBIN answer is dropped; the HDFC NAGPUR rows and Asked note stay. Typing never searches.
- D4: PASS. Hover and press only on the primary button and the text buttons.
- E1: PASS. My interface pass on the changed files found nothing beyond E2's alignment finding, which is a design finding, not a code fault.
- E2: FAIL. Critique of the 390 and 360 no-results states: when an offered place name wraps inside its button (Bank of India WEST BENGAL "khzz" and "gozz" at 360, Punjab National Bank BIHAR "bozz" at 360 and 390), its two lines are centred in a full-width button. `.textbtn` inherits the button's `text-align: center`; the lines start at 63 and 134 px ("KHAGENHAT VIA BIRPARADIST / JALPAIGURI"), 37 and 116 px, and 23 and 160 px, where every other line in the column starts at 16 px. It reads as a centred caption floating under the status line, not as a button that belongs to the sentence above it. The rest holds: heading, paragraph, form, stamp button, status, ruled counterfoils, pager and notes read in order, each place sits under its branch name, and the codes read clerical.
- E3: PASS. Every control is labelled, the hint is tied with `aria-describedby`, the status is `role="status"`. Tabbing through: a 2 px accent outline at 2 px offset with `:focus-visible` on the selects, inputs, Search, Next five and the links after; text buttons also show the underline; inputs and selects take a 2 px border. Ink on paper 11.72:1, button text 4.91:1.
- E4: n/a. The section writes no data. Every injected value goes through `esc()` or `textContent`.
- F1: PASS. All eight criteria are met (below).
- F2: PASS. No TODOs, placeholders, lorem ipsum or commented-out code in the six files.

### Acceptance criteria

1. PASS. Rows HDFC0000007 to HDFC0000103, the status line and "Asked: search_branches with bank "HDFC", state "MAHARASHTRA", place "PUNE", limit 5." are in the HTML with JS off; height equal with scripts held 1.5 s at 360, 390 and 1280.
2. PASS. "2 branches match. Showing 1 to 2. Read 2 of the bank's 53 files, found through its list of places." with SBIN0008650 and SBIN0070135.
3. PASS. Next five shows "Showing 6 to 10."; First five returns to 1 to 5, starting at HDFC0000007.
4. PASS. "Places that begin with PU:" PULGAON, PUNE, PURNA; pressing PULGAON fills the field and finds 1 branch.
5. PASS. A 300-character paste is capped at 64 in both fields; after Search nothing widens at 360 or 390.
6. PASS. `tests/server.test.ts` compares the stdio server's and the page handler's replies for three search_branches calls and a cursor page; 53 of 53 tests pass, run here.
7. PASS. No monospace, terminal window, italic or shadow. One accent, on Search and the focus ring only. Every control 44 px or more.
8. PASS. `check_demo.py` passes, 0 failures and 0 warnings, run here. Lighthouse 100 accepted.

Told apart: yes. Beside the six first screens nothing here could belong to another project: pale green paper, a short vermilion stamp button and hairline counterfoils with slashed-zero codes, against retrieval-bench's full-width yellow button and paper block in a dark band.

Refined: yes. The Caslon Display h2 is fine and finished, the fittings are quiet, and the rows sit as units. Nothing reads as heavy or like a game. The one rough spot is the centred wrapped place button (E2).

Verdict: FAIL

1. Left-align the text of a text button whose label wraps. Add `text-align: start;` to `.textbtn` in `src/styles/base.css` (or to `.status-actions .textbtn` in `page.css` if the builder wants to keep it local). Re-check at 360 with Bank of India, WEST BENGAL, "khzz" and "gozz", and at 360 and 390 with Punjab National Bank, BIHAR, "bozz": both lines of the offered name must start at the column's 16 px edge, and the section must still move 0 px. This unblocks E2.

### Notes (not failures)

- The two-row trim works but is width-sensitive at the time of the search: a phone rotated from landscape to portrait after an offer can wrap the buttons onto a third row until the next search. Not reachable without a resize.
- Values near the 64-character cap grow the Asked note, the last line of the section: 64 unbroken characters +97.95 px at 360 and 390 (+39.17 at 1280), and a 63-character words phrase with spaces +19.58 at 390; CCBL in DADRA AND NAGAR HAVELI AND DAMAN AND DIU with the state as the place and words +19.58. Nothing inside the section moves and nothing widens; real words of 12 to 22 characters hold the height.
- At 360, an offer can hold only one name when that name wraps (KHAGENHAT VIA BIRPARADIST JALPAIGURI). It is what the spec now allows ("as many as fit on the two reserved rows").
- The reserve under the one-line status at rest is about 140 px, and a no-results state leaves about 480 px of blank between the list's ink rules on the phone. Both follow the spec's fixed-height design.
- Carried and still open in the spec text: it says the h2 sets on two lines (it sets on one at 360, 390 and 1280) and asks for a hairline rule above the section (there is none; `border-top: 0`, it starts under the dark band).
- Carried: `--skeleton` as the hairline between result rows is not in DESIGN.md's role table; a no-results search in "any state" fetches every state place file of the bank (36 for SBIN); after a tool error `nextCursor` is not reset (not reachable from the form today).
- The "Atkinson Hyperlegible Next Fallback" FontFaces read `error` in this headless Chromium (no local Arial here); the real faces load, so it affects only the swap in this environment. Not part of this section.
- The probe passes D3 now, but it has no check for the alignment of a wrapped offered name; add one with Bank of India WEST BENGAL "khzz" at 360.

## Round 5, 2026-12-19

I opened the screenshots first (search-390.jpg, search-1280.jpg), then all seven sibling first screens in looks/, then the code. Then I drove the running build with Playwright at 360, 390 and 1280 px, with 17 searches at each width:
- featured;
- Bank of India WEST BENGAL "khzz", "gozz" and "bhzz";
- Punjab National Bank BIHAR "bozz" and RAJASTHAN "ghzz";
- HDFC any state "puna", and HDFC MAHARASHTRA "puna";
- SBIN any state "thx" and "sex";
- PUNE with "zzzz", and SBIN any state with "zzzz";
- SBIN with no state, SBIN KERALA munnar and SBIN UTTAR PRADESH LUCKNOW;
- BARB in DADRA AND NAGAR HAVELI AND DAMAN AND DIU, and CCBL there with a place and "zzzz".

For every offered place button I measured the left edge of each line (Range client rects). I also ran:
- 300 pasted W, m and 0 in both fields, then Search, at 360;
- a failed load (`**/data/**` aborted) from Search and from Next five on a fresh page, then Try again;
- a slow load (every data fetch held 9.5 s in the page);
- a late SBIN answer held 4 s behind a later HDFC NAGPUR search;
- typing without Search, and Enter in a field;
- a bank change;
- no JS, and scripts held back 1.5 s;
- reduced motion;
- a keyboard pass;
- a computed-style audit of every element in the section.

Results: the probe passes all its checks (run here with the URL). `check_demo.py` passes with 0 failures and 0 warnings. 53 of 53 tests pass (`npx vitest run`).

### Checklist

- A1: PASS. No rule from 1 to 45 is breached. Every element in `section.search` computes `box-shadow`, `text-shadow`, `background-image` and `backdrop-filter` as none, `font-style: normal` and radius 0. There is no monospace, and `font-synthesis: none` is set. The live numbers are tabular (`#s-status-text` and `.found-code` compute `tabular-nums`). A scan of the six files finds no em or en dash, no emoji, TODO, gradient, italic, buzzword or viewport-height unit.
- A2: PASS. Every computed colour in the section is one of these:
  - rgb(17 52 42) `--dark`;
  - rgb(235 240 231) `--page`;
  - rgb(190 52 24) `--accent`, used only on Search and the focus ring;
  - the `--skeleton` mix, on the row hairlines and the skeleton.
- A3: PASS. Libre Caslon Display 400 sets the h2 (30 px at 390). Atkinson Hyperlegible Next 400 and 600 sets everything else, at 17, 16 and 14 px. The three shipped FontFaces read `loaded`. Sentence case, no italic, nothing under 14 px, and the live numbers are tabular.
- A4: PASS. The copy matches the spec in every state I reached: found, reading, still reading, could not load, places that begin with, places nearby, and search without the words. Dataset values are `data-quoted`. No buzzwords, em dashes or emojis.
- A5: PASS. Real HDFC Pune branches (HDFC0000007 to HDFC0000103) are in the HTML, and every search runs on the release's files.
- B1: PASS. search-390.jpg and search-1280.jpg are present and match the running build.
- B2: PASS. `scrollWidth` stays 360, 390 and 1280 in every search. That includes 64 unbroken characters in both fields (the rightmost element edge is 360 at 360) and the 45-character offered names, which end at 344 px at 360 and 374 px at 390. Gutters are 16 px. Selects, inputs and Search are 48 px tall. Next five, First five, Try again, Search without the words and every offered place are 44 or 45 px tall and at least 44 px wide.
- B3: PASS. No app-scheme links, and no `localStorage` or `sessionStorage`.
- B4: PASS. The section uses no viewport-height units.
- C1: PASS. Main JS is 31,449 bytes gz, the same as round 4. `check_demo.py` counts 31,626 bytes of script and 99,803 bytes on first view. HTML is 13,573 bytes gz.
- C2: n/a. The section has no images.
- C3: PASS. The only transition is `transform` on the primary button. Under reduced motion its computed duration is 0s.
- C4: PASS (accepted). The builder measured Lighthouse mobile at 100 in three runs.
- D1: PASS. With JS off, the five rows, the status line and the Asked note are in the HTML. With scripts held back 1.5 s, the section height before and after they run is the same: 1681.80 at 360, 1656.30 at 390 and 1625.92 at 1280. Nothing waits at opacity 0.
- D2: PASS. The section adds no motion, and it reads the same with reduced motion on.
- D3: PASS. All 17 searches move the section 0.00 px at 360, 390 and 1280, including the wrapped-name and three-name offers. Each state:
  - Loading: the skeleton is off at 100 ms and on at 200 ms, text transparent on `--skeleton`, height unchanged.
  - Slow: the 8 s sentence appears and the height is unchanged.
  - Failure: "Could not load the branch lists." with Try again 44 px tall. KOCHI and MAIN stay in the fields, and Try again re-runs the search. From Next five it then shows 6 to 10.
  - Places that begin with: the offered names are shown, and a press fills the field and searches (KHAGENHAT VIA BIRPARADIST JALPAIGURI finds 1 branch).
  - Places nearby, and Search without the words: both work.
  - Late answer: the late SBIN answer is dropped, and the HDFC NAGPUR rows and Asked note stay.
  - Typing never searches. Enter searches.
- D4: PASS. Hover and press styles exist only on the primary button and the text buttons.
- E1: PASS. My interface pass on the six files found nothing left to fix.
- E2: PASS. I critiqued the 390 screenshot and the 360 no-results states. Round 4's finding is fixed: `.status-actions .textbtn` computes `text-align: start`. Both lines of each wrapped offered name now start at the column's 16 px edge:
  - KHAGENHAT VIA BIRPARADIST / JALPAIGURI (Bank of India "khzz" at 360) starts at 16 and 16;
  - GODAANNADA P S KALNA DISTRICT BURDWAN ("gozz" at 360) starts at 16 and 16;
  - BO BARAUNI COL BOARD NEAR SONA TALKIJ BARAUNI (Punjab National Bank "bozz" at 360 and 390) starts at 16 and 16.
  The offer now reads as part of the sentence above it. The section reads in order: heading, paragraph, form, stamp button, status, ruled counterfoils, pager and notes. Each place sits under its branch name.
- E3: PASS. Every control is labelled, the hint is tied with `aria-describedby`, and the status is `role="status"`. In a keyboard pass, every control from Bank to Next five matches `:focus-visible` and shows a 2 px solid rgb(190 52 24) outline at a 2 px offset. Inputs and selects also take a 2 px border, and text buttons show the underline. Contrast: ink on paper 11.72:1, button text 4.91:1, the ring on paper 4.91:1.
- E4: n/a. The section writes no data. Every injected value goes through `esc()` or `textContent`.
- F1: PASS. All eight criteria are met (below).
- F2: PASS. The six files have no TODOs, placeholders, lorem ipsum or commented-out code.

### Acceptance criteria

1. PASS. The rows HDFC0000007 to HDFC0000103, the status line and "Asked: search_branches with bank "HDFC", state "MAHARASHTRA", place "PUNE", limit 5." are in the HTML with JS off. The height is the same with scripts held back 1.5 s, at 360, 390 and 1280.
2. PASS. The status reads "2 branches match. Showing 1 to 2. Read 2 of the bank's 53 files, found through its list of places." The rows are SBIN0008650 and SBIN0070135.
3. PASS. Next five shows "Showing 6 to 10.", and the Asked note gains `cursor "5.9kco74"`. First five returns to 1 to 5, starting at HDFC0000007.
4. PASS. "Places that begin with PU:" offers PULGAON, PUNE and PURNA. Pressing one fills the field and finds its branch.
5. PASS. A 300-character paste is capped at 64 in both fields. After Search, nothing widens at 360 (`scrollWidth` 360).
6. PASS. `tests/server.test.ts` compares the stdio server's and the page handler's replies for three search_branches calls and a cursor page. 53 of 53 tests pass, run here.
7. PASS. No monospace, terminal window, italic or shadow. One accent, on Search and the focus ring only. Every control is 44 px or more.
8. PASS. `check_demo.py` passes with 0 failures and 0 warnings, run here. Lighthouse 100 accepted.

Told apart: yes. Beside the seven first screens, nothing here could belong to another project. This section has pale green paper, a short vermilion stamp button and hairline counterfoils with slashed-zero codes. Retrieval-bench, the nearest, has a full-width yellow button and a paper block in a dark band.

Refined: yes. The Caslon Display h2 is fine and finished, the fittings are quiet, the rows sit as units, and the offered names now hang from the column's edge. Nothing reads as heavy or like a game.

Verdict: PASS

### Notes (not failures)

- The search reads its bank files one after another (`for ... await source.chunk` in `core/search.ts`). The featured search reads 22 files in sequence: 6.7 s on a 150 ms, 1.6 Mbps throttle with the cache off. That is under the 8 s sentence, but loading the chunks in parallel would cut it to near the bandwidth time.
- Values near the 64-character cap still grow the Asked note, the last line of the section: 64 unbroken W or m add 78.36 px at 360, and 0 adds 39.17. Nothing widens, and nothing above the note moves.
- At 360 a wrapped offered name keeps the offer to one name, which the spec allows. The two-row trim is measured when the search runs, so a later rotation could re-wrap the buttons until the next search.
- The reserve under the one-line status at rest (about 140 px) and the blank list in a no-results state (about 480 px between the ink rules on the phone) follow the spec's fixed-height design. They still read as gaps.
- The skeleton bars fill the row's width, not each value's length. The swap moves nothing.
- The comment above `.search-status` still says three long place names wrap at 360 px. Since the trim, the offer never takes more than two rows.
- Carried and still open in the spec text: it says the h2 sets on two lines (it sets on one at 360, 390 and 1280), and it asks for a hairline rule above the section (there is none). Carried in the code and DESIGN.md: DESIGN.md's role table does not list `--skeleton` as the row hairline; a no-results search in "any state" fetches every state place file of the bank (36 for SBIN); `nextCursor` is not reset after a tool error (the form cannot reach one today).
- The probe passes. It still has no check for the left edge of a wrapped offered name. My check here was by hand.
