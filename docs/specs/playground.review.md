## Round 1, 2026-12-10

Reviewer: a fresh agent that did not build the page. Tested against the `vite preview` build at http://localhost:4173/ifsc-mcp/ with Playwright (Chromium) at 360, 390, 430, 768, 1024 and 1280 px wide, and at 1280 x 609 and 1024 x 600.

### Checklist

- A1. FAIL. Rule 13: the empty fifth box draws its hint zero with `opacity: 0.35` (`.box.zero-hint::after`, page.css), which makes an ink-on-paper mix that is not a token. No other breach found: no gradient, shadow, blur, italic, emoji, em dash, icon or monospace in index.html, 404.html, src/styles or src/*.ts (grep), and the accent appears only on `.btn-primary` and `:focus-visible`.
- A2. FAIL. Same evidence as A1: the 35% zero is an in-between colour outside DESIGN.md section 2. Every other colour resolves to `--page`, `--dark`, `--accent`, `--on-accent`, `--skeleton` or `--skeleton-dark`.
- A3. PASS. Fonts loaded: Libre Caslon Display 400, Atkinson Hyperlegible Next 400 and 600 (FontFace status "loaded"), the only weights used. Headlines in sentence case, no italic, `tabular-nums` on `.num`, `dd` and the boxes. Smallest text 14 px (`.reg-code`, labels, captions).
- A4. FAIL. The success status line does not match the spec's written string: the page says "Found in file 1 of 27 for SBIN." where the spec says "Found in file N of M for CODE. The tool read X KB." (the full code, and the bytes read are missing). Rest of the copy matches the spec word for word; no buzzwords.
- A5. PASS. Real data on first view: SBIN0000001 in the boxes and its slip (State Bank of India, KOLKATA MAIN) from release v2.0.62, and the register of 260 banks from public/data/index.json.
- B1. PASS. docs/specs/screenshots/playground-390.jpg (390 x 5825) and playground-1280.jpg (1280 x 5483) exist and match the live page.
- B2. PASS. scrollWidth equals clientWidth at all eight sizes (360 to 1280); side inset 16 px at 360 and 390; no visible control under 44 x 44 px (every a, button and input measured); nearest-code buttons 112 x 44 and 108 x 44; "Try again" 68 x 44.
- B3. PASS. No localStorage or sessionStorage; no app-scheme links; all links https.
- B4. PASS. No viewport-height units on the page; the 404 uses `min-height: 100svh`; nothing animates in `dvh`.
- C1. FAIL. Page JS 28,441 B gzipped (budget 40 KB) passes, but the spec's data line "one bank file (up to 40 KB gzipped) per lookup" does not: 118 of the 410 bank files are over 40 KB gzipped, including HDFC/9.json at 52,462 B, which the sample HDFC0CAACOB loads; the largest is ICIC/1.json at 60,194 B. (The index is 5,234 B, within its line.)
- C2. PASS. No images on the page; the 404's screenshot is AVIF (33,162 B) with a WebP fallback, fixed width and height, on the first screen.
- C3. PASS. The print keyframes use opacity and transform; the button uses transform; nothing else animates.
- C4. PASS. Lighthouse mobile performance 100 (re-run): LCP 0.8 s, CLS 0.001, TBT 30 ms.
- D1. PASS. With main.js held for 1.5 s the page is 5825 px tall at 390 and 5483 px at 1280, the same as after the script runs; all sections visible at rest.
- D2. PASS. With reduced motion: no `.unstamped` box at load, the slip's animation-name is "none" after a lookup, and the button's transition is 0 s. The page reads fully with motion off.
- D3. FAIL. (1) Content moves when a state appears: after SBIN0999999 the status block grows from 39 to 91 px and the slip drops 52 px (top 629 to 681 at 390); after a failed request the page grows from 5825 to 5857 px. (2) Stale validation: press "Look up" on empty boxes, then type "hdfc0caaco": the line still says "This one has 0." while ten characters sit in the boxes. (3) Untrue validation: paste 300 characters, press "Look up": the line says "This one has 64." The loading skeleton, the 8 s sentence, the error with "Try again" and the code kept, and the two nearest codes all work.
- D4. PASS. Hover and press only on `.btn-primary` (lift 1 px, press 0.98, 150 ms) and text buttons (underline); nothing else reacts.
- E1. FAIL. Interface pass against the rule list leaves two findings unjustified: rule 13 (A1) and the 2.00:1 hint zero (E3).
- E2. FAIL. Critique of the 390 px first screen: (1) the slip is fully printed while the stamp runs, then at about 1.18 s every row drops to opacity 0 and fades in again (sampled every 60 ms: opacity 1 from 0.0 to 1.12 s, 0 at 1.18 s, 1 at 1.62 s), so the answer flickers instead of printing once after the code; with the script late, the stamped code also vanishes and re-stamps. (2) The boxes are cramped: at 360 px a box is 23.3 px wide and an "M" or "W" in Atkinson 600 at 22 px is 19 px wide, about 1 px from each border; at 390 px, 2.5 px.
- E3. FAIL. Focus is visible on all 14 tab stops (2 px #be3418 ring, 2 px offset), and the ring around the code input encloses the whole row of boxes; labels and landmarks are correct. But the hint zero in the empty fifth box measures 2.00:1 against the paper, under the 4.5:1 for text. All other pairs pass: ink on paper 11.72:1, paper on the accent 4.91:1, paper on the band 11.72:1, ink bar on its track 9.42:1.
- E4. PASS. Nothing writes data: the page only sends GET requests for static JSON files and posts nothing.
- F1. PASS. All nine acceptance criteria are met (below).
- F2. PASS. No TODO, FIXME, lorem, placeholder or commented-out code in the shipped files.
- G. PASS. Branded dist/404.html with a real AVIF/WebP screenshot and alt text; unique title and description; og.png 1200 x 630; favicon.svg, apple-touch-icon 180, manifest with 192 and 512 icons; robots.txt and sitemap.xml; every page links onward; no personal data collected.

### Acceptance criteria

1. PASS. At 390 x 844: h1 from 92 to 177 px, boxes with SBIN0000001 from 359 to 407 px, "Look up" ends at 554 px, the slip starts at 629 px.
2. PASS. Script held 1.5 s: 5825 px before and after at 390, 5483 px at 1280.
3. PASS. Typing "hdfc0caacob" and pressing Enter prints "Bank: Akhand Anand Co.op Bank" and "Code belongs to: HDFC Bank".
4. PASS. A 300-character paste at 360 px: scrollWidth 360, boxes show the first eleven, "Only the first eleven characters fit. You pasted 300."
5. PASS. SBINO000001: "Not yet. The fifth character is always a zero. This one is "O"." SBIN0999999: the tool's sentence, then "Nearest codes:" with SBIN00CARDS and SBIN0COLLEC, each a working 44 px button.
6. PASS. `npx vitest run tests/server.test.ts`: 5 of 5 pass, including lookup_ifsc HDFC0CAACOB compared field by field between the stdio server and the page's handlers.
7. PASS. No monospace, terminal window, italic or `box-shadow` (grep and computed styles); the accent only on the primary buttons and the focus ring.
8. PASS. 183,214, 260, 2,199, 1,035 and 19, the twelve register counts (26,498 down to 4,731), and SBIN's 27 files all equal public/data/index.json.
9. PASS. check_demo.py: PASS at 390 and 1280 px. check_look.py ifsc-mcp: PASS. Lighthouse mobile performance 100.

### Told apart

PASS. Set beside the six first screens in looks/: retrieval-bench opens on a charcoal hero with a yellow search bar; llm-evals on buff paper with a margin rail and bubbles; nav-pipeline on salmon with a large price and a full-bleed line; order-book on a split bone and bordeaux ground; approval-agent on ivory with a dark walnut slip and a green button. This page is pale green paper, one 34rem column, eleven grouped boxes and a light hairline slip with a vermilion button. It could not be taken for any of them.

### Refined

FAIL. The Caslon Display headlines at 400 read as fine and printed, with balanced breaks (h1 on two lines at every width). The code boxes do not: at 360 px a 22 px Atkinson 600 "M" or "W" fills 19 of the box's 21 inner pixels, so a real code like a MAHB or KKBK prefix sits wall to wall in narrow 23 x 48 px cells and reads heavy and blocky, the one part of the first screen that does.

### Verdict

FAIL.

1. Hold the status block at its longest state so nothing under it moves: give `.status` a fixed block size equal to the no-results state (the sentence, "Nearest codes:" and one row of 44 px buttons, 91 px at 390) at every width, or reserve the actions row with hidden buttons. Unblocks D3.
2. Clear the validation line on input. When the visitor types after a "Not yet." message, return the line to the last result or to blank until the next submit or the eleventh character. Unblocks D3.
3. After a paste longer than 64 characters, never say "This one has 64": either keep the "Only the first eleven characters fit. You pasted N." sentence on submit, or say the true length the visitor entered. Unblocks D3.
4. Make the slip print once. On first view, hide the slip rows in the same frame the boxes are unstamped (start `.printing` with an `animation-delay` equal to the stamp's 1.15 s and `animation-fill-mode: both`), so the rows never go from visible to opacity 0. If the script runs after the page has already painted the code and the slip (for example more than 500 ms after navigation start), skip the stamp and the print. Unblocks E2.
5. Bring every bank file within 40 KB gzipped: cut the chunk size in scripts/build-data.ts (for example to 500 rows) until the largest file, now ICIC/1.json at 60,194 B, is under 40,960 B. Steps 3 and 4 already read their counts from the index. Rebuild and check that the "files of up to 1,000" wording follows the new size. Unblocks C1.
6. Remove the 35% hint zero from the empty fifth box (`.box.zero-hint::after`). The dashed border and the "Zero" caption already say what the box takes. Or draw the hint in a DESIGN.md token that measures at least 4.5:1 on the paper. Unblocks A1, A2, E1 and E3.
7. Write the success status line as the spec gives it: "Found in file N of M for SBIN0000001. The tool read X KB.", with the full code and the real size of the file the lookup read. Do this in both site.ts (the build) and main.ts (later lookups). Unblocks A4.
8. Give the box glyphs room: at 360 px the widest glyph ("M", "W") must leave at least 4 px each side inside its box. For example, lower the floor of `--fs-box` to about 1rem, or widen the boxes by cutting `--group-gap` to `--s1`. Change DESIGN.md first. Unblocks E2 and Refined.

### Notes (not failures)

- The spec's phone wireframe says the h1 is on three lines at 390 px; it sets on two at every tested width (360 to 1280). Either is within the rules; the spec's line is out of date.
- On a failed request or a code that is not found, the slip keeps the previous branch under the new code in the boxes (for example the State Bank of India slip under UTIB0000001 after an abort). The spec does not say otherwise, but a visitor may read the old slip as the answer.
- At 1280 x 609 and 1024 x 600 the slip and part of the status line fall below the fold (status at about 600 px, slip at 663 px); the code in the boxes and the button are on screen, and nothing overlaps.
- ZZZZ0000001 gets the tool's sentence and no nearest codes, since no file exists; "Try another code" remains as the next step.
- "files of up to 1,000" is a build constant, not read from the index.
- The loading skeleton fills the full width of each value cell, not "the width of a typical value" as DESIGN.md section 4 says.
- The 404's screenshot shows the page's own "Look up" button, a second vermilion button that cannot be pressed.
- No analytics on the site; RULES.md's public-site list does not ask for it.
- LOOKS.md still lists ifsc-mcp as `status: planned`; set it to shipped with first screens when the page ships.
- The headline weight (400) is still "Waiting on Sam, default shipped".

## Round 2, 2026-12-10

Re-tested the rebuilt preview at http://localhost:4173/ifsc-mcp/ (commit 373ff41) with Playwright at 360, 390, 430, 768, 1024 and 1280 px wide, and at 1280 x 609 and 1024 x 600. Every state was run again, not only the ones that failed in round 1.

### Checklist

- A1. PASS. The 35% hint zero is gone (no `zero-hint` in src or the built CSS). The only `opacity` left is the print keyframe. A grep finds no gradient, shadow, blur, italic, emoji, em dash, icon or monospace, and the accent appears only on `.btn-primary` and `:focus-visible`.
- A2. PASS. Every colour resolves to the six tokens in DESIGN.md section 2.
- A3. PASS. Libre Caslon Display 400 and Atkinson Hyperlegible Next 400 and 600 load, and no other weight is used. Headlines are in sentence case with no italic, and numbers use tabular figures. The smallest text is 14 px. `--fs-box` is now 16 to 28 px and is in DESIGN.md first.
- A4. PASS. The status line matches the revised spec: "Found in file 1 of 53 for SBIN0000001." The spec dropped "The tool read X KB." for a reason written under "Decisions taken": the page cannot see the server's compression. That narrows a string and adds no unbuilt claim, so I accept it. Steps 3 and 4 read "53 files of up to 500" and "at most 9 steps", as the spec now says.
- A5. PASS. SBIN0000001 and its slip from release v2.0.62 show on first view, and the register lists 260 banks.
- B1. PASS. docs/specs/screenshots/playground-390.jpg (390 x 5916) and playground-1280.jpg were updated and match the live page.
- B2. PASS. scrollWidth equals clientWidth at all eight sizes. The inset is 16 px at 360 and 390. No visible control is under 44 x 44 px: nearest codes 112 x 44 and 108 x 44, "Try again" 68 x 44.
- B3. PASS. No storage APIs, no app-scheme links.
- B4. PASS. No viewport-height units on the page; the 404 uses `100svh`.
- C1. PASS. Page JS is 28,469 B gzipped (budget 40 KB). The data is now 586 bank files of up to 500 rows. The largest is UTIB/12.json at 31,858 B gzipped (31,587 B at -9), so all are under 40 KB. The index is 5,909 B.
- C2. PASS. No images on the page; the 404's screenshot is AVIF with a WebP fallback.
- C3. PASS. Only opacity and transform animate.
- C4. PASS. Lighthouse mobile performance 100 (re-run): LCP 0.8 s, CLS 0.001, TBT 60 ms.
- D1. PASS. With main.js held 1.5 s the page is 5916 px tall at 390 and 5574 px at 1280, before and after the script. With that hold the stamp is skipped and the slip stays at opacity 1.
- D2. PASS. Under reduced motion: no box is unstamped, the slip rows are at opacity 1 from the start, and after a lookup the animation is "none".
- D3. FAIL. Round 1's three findings are fixed:
  - The status block is a fixed 130 px in every state at 360, 390 and 1280, and the slip never moves. Measured with the longest bank name, CRUB0999999, then SBIN0999999, SBINO000001, ZZZZ0000001, nine characters, a failed request, loading and the 8 s slow line.
  - Typing after "Not yet." clears the line.
  - A 300-character paste and "Look up" says "This one has 300."
  
  New on the re-run: answers land out of order. Make one lookup slow (UTIB0000001, its bank file held 3 s), then look up HDFC0CAACOB. HDFC's slip prints first. Then, at about 3 s, UTIB's late answer replaces it: the boxes still say HDFC0CAACOB, but the status, slip, steps and Asked show UTIB0000001. The same happened in the run that ended with a 300-character paste: a slow UTIB0000002 answer overwrote the "Not yet." line.
- D4. PASS. Hover and press apply only to the primary and text buttons.
- E1. PASS. The rule-list pass finds nothing left; the two round-1 findings (rule 13, the 2.00:1 zero) are gone.
- E2. FAIL. First view still flickers when the script arrives after paint but before 1.5 s. Held 0.8 s, the code and the slip are painted at full opacity. Then, at 0.9 s, all 11 boxes blank and the slip drops to opacity 0, and both replay. The guard `performance.now() > 1500` only covers scripts later than 1.5 s. On a normal fast load there is no flicker: the slip is hidden from about 90 ms and prints once at 1.2 to 1.6 s. The box glyphs are fixed (see Refined).
- E3. PASS. All 14 tab stops show a 2 px #be3418 ring at a 2 px offset, and the ring on the code input encloses the boxes. Text pairs measure 11.72:1 (ink on paper and paper on the band) and 4.91:1 (button text). No low-contrast text is left.
- E4. PASS. Nothing writes data; the page only sends GET requests for static JSON files.
- F1. PASS. All nine acceptance criteria are met (below).
- F2. PASS. No TODO, placeholder, lorem or commented-out code.
- G. PASS. Unchanged from round 1: a branded 404 with a real screenshot, a unique title and description, og.png at 1200 x 630, favicons and a manifest, robots.txt, sitemap.xml, alt text, links onward from every page.

### Acceptance criteria

1. PASS. At 390 x 844: h1 from 92 to 177 px, boxes from 359 to 407 px, "Look up" ends at 554 px, the slip starts at 720 px.
2. PASS. Script held 1.5 s: 5916 px before and after at 390, 5574 px at 1280.
3. PASS. Typing "hdfc0caacob" (the eleventh character looks it up) and pressing Enter prints "Akhand Anand Co.op Bank" and "Code belongs to: HDFC Bank".
4. PASS. A 300-character paste at 360 px leaves scrollWidth at 360 and shows "Only the first eleven characters fit. You pasted 300."
5. PASS. SBINO000001 gives "Not yet. The fifth character is always a zero. This one is "O"." SBIN0999999 gives the tool's sentence, "Nearest codes:", and SBIN00CARDS and SBIN0COLLEC as working buttons.
6. PASS. `npx vitest run`: 34 of 34 pass, including the stdio server compared with the page's handlers.
7. PASS. No monospace, terminal window, italic or shadow; one accent.
8. PASS. 183,214, 260, 2,199, 1,035, 19 and the twelve register counts equal index.json. SBIN's 53 files and the 500-row limit come from the index (`chunkRows`) and are no longer a constant.
9. PASS. check_demo.py: PASS at 390 and 1280 px. check_look.py ifsc-mcp: PASS. Lighthouse mobile performance 100.

### Told apart

PASS. The look is unchanged: pale green paper, one narrow column, eleven grouped boxes and a light hairline slip. It is unlike retrieval-bench's charcoal hero, llm-evals' buff sheet with its rail, nav-pipeline's salmon page with its chart, order-book's split grounds, and approval-agent's ivory page with a dark slip.

### Refined

PASS. Box glyphs are now Atkinson 600 at 16 px at 360 px. A "W" inks 14 of the box's 21.3 inner pixels (3.6 px each side) and an "M" 12 (4.6 px). With 48 px tall boxes the row reads light and printed, no longer wall to wall. The Caslon headlines are unchanged and fine.

### Verdict

FAIL.

1. Ignore stale answers. In `lookUp` (src/main.ts), give each call a sequence number. When its trace or its error arrives, render nothing (slip, steps, Asked, Answered, status, "Try again") unless it is still the latest call. Re-run: make UTIB0000001's file slow, look up HDFC0CAACOB, and confirm that HDFC0CAACOB stays on every part of the page. Unblocks D3.
2. Never hide what has already painted. Either decide the stamp from paint, not from a time: skip the stamp and the first print when `performance.getEntriesByType("paint").length > 0` at the moment the script runs. Or move the stamp and the first print into CSS animations that run from the first frame (each box with `animation-delay` of 100 ms times its position, the slip rows at 1.15 s). Then the replay is no longer needed, and a late script finds them already done. Re-run with main.js held 0.8 s: no box or slip row may go from visible to hidden. Unblocks E2.

### Notes (not failures)

- At rest the status block holds 130 px for one 20 px line, so at 390 there is a blank band of about 110 px between "Found in file 1 of 53 for SBIN0000001." and the slip. The longest state measured at 360 is three lines plus the button row, about 111 px, so `4 * line` reserves about 20 px more than any state uses. Sizing it to three lines would shrink the hole.
- DESIGN.md says the widest glyph keeps 4 px from each border at 360 px. A "W" measures 3.6 px. Correct the sentence or the size.
- Typing after a found result now blanks the status line until the eleventh character. The slip keeps the last answer, so nothing is lost, but the line no longer names which code the slip shows.
- Round-1 notes still stand: the slip keeps the previous branch after an error or a code that is not found; at 1280 x 609 and 1024 x 600 the slip falls below the fold (top at 754 and 731 px); ZZZZ0000001 offers no nearest codes; the 404's screenshot shows a "Look up" button that cannot be pressed; LOOKS.md still lists ifsc-mcp as `status: planned`; the headline weight is waiting on Sam.

## Round 3, 2026-12-10

Re-tested the rebuilt preview (commit 1872eef). I checked the two lines that failed in round 2, then ran every state again at 360, 390 and 1280 px (and the layout at all eight sizes), plus reduced motion, main.js held 0.8 s and 2 s (by a wrapper module that waits, so sampling continued during the hold), no script at all, and the round-1 lines.

### Checklist

- A1. PASS. A grep finds no gradient, shadow, blur, italic, emoji, em dash, icon or monospace. The accent appears only on the primary buttons and the focus ring.
- A2. PASS. Every colour is one of the six tokens.
- A3. PASS. Families and weights as shipped; sentence case; tabular numbers; smallest text 14 px.
- A4. PASS. "Found in file 1 of 53 for SBIN0000001." and the steps' "53 files of up to 500" and "at most 9 steps" match the spec.
- A5. PASS. Real code, real slip and the 260-bank register on first view.
- B1. PASS. Both screenshots are present and current.
- B2. PASS. scrollWidth equals clientWidth at 360, 390, 430, 768, 1024, 1280, 1280 x 609 and 1024 x 600. The inset is 16 px. No visible control is under 44 x 44 px.
- B3. PASS. No storage APIs, no app-scheme links.
- B4. PASS. No viewport-height units on the page.
- C1. PASS. Page JS is 28,431 B gzipped. The largest bank file is 31,858 B gzipped.
- C2. PASS. No images on the page; the 404 uses AVIF with a WebP fallback.
- C3. PASS. The slip's print animates opacity and transform. The stamp is a 0 s `color` keyframe: a single switch per box with nothing in between (see notes).
- C4. PASS. Lighthouse mobile performance 100 (re-run): LCP 0.8 s, CLS 0.001, TBT 10 ms.
- D1. PASS. Page height is 5916 px (390) and 5574 px (1280) with the script on time, held 0.8 s or held 2 s. With no script at all, the stamp and the print still finish by about 1.6 s, and the page reads in full.
- D2. PASS. Under reduced motion, 50 ms after load the slip rows are at opacity 1, no box is hidden, and the box animation is "none". After a lookup the slip's animation is "none".
- D3. FAIL. The round-2 case is fixed: a slow UTIB0000001 followed 200 ms later by HDFC0CAACOB stays on HDFC0CAACOB everywhere. But a stale lookup still writes to the page in three ways:
  - **Slip stuck as a skeleton.** A slow lookup's 150 ms skeleton timer belongs to no particular call. Make UTIB's file slow (3 s), look it up, then within 20 ms look up the already-cached HDFC0CAACOB. HDFC's answer lands, then UTIB's timer adds `loading`. UTIB's own cleanup skips it because it is no longer the latest call. Measured 4 s later, the slip is still `printed printing loading`, its values are transparent on skeleton bars, and it stays that way until the next lookup.
  - **False slow sentence.** The 8 s sentence counts any request in flight. A slow UTIB lookup (12 s) followed by a cached HDFC0CAACOB: HDFC shows "Found in file 20 of 23 for HDFC0CAACOB.", then at 8.8 s the line changes to "Still reading the branch list. The connection is slow." and stays after UTIB lands, though HDFC's slip is shown.
  - **Paths with no lookup.** Validating on submit and typing do not cancel a lookup in flight. Start a slow UTIB0000002, then paste 300 characters and press "Look up". The line says "Not yet. An IFSC has 11 characters. This one has 300." Then UTIB0000002's late answer replaces it, and the slip and steps, while the boxes show AAAA0XXXXXX.
  
  Every other state passes at 360, 390 and 1280: empty, nine characters, the zero rule, no results with the longest bank name, unknown bank, load failure with "Try again", loading skeleton, the 8 s line on a single slow lookup, 300-character paste, typing after "Not yet." The status block holds 130 px throughout, and the slip never moves.
- D4. PASS. Hover and press apply only to buttons and links.
- E1. PASS. The rule-list pass finds nothing left.
- E2. PASS. The round-2 flicker is gone. Sampled every 40 ms from navigation with main.js on time, held 0.8 s and held 2 s, at 390 and 1280: after the stylesheet applies (from about 60 ms), no box goes from shown to hidden and no slip row's opacity falls. The script's arrival at 0.86 s or 2.08 s changes nothing. The stamp and print play once from the first frame.
- E3. PASS. All 14 tab stops show the 2 px accent ring at a 2 px offset, and the ring on the code input encloses the boxes. Contrast measures 11.72:1 and 4.91:1.
- E4. PASS. Nothing writes data.
- F1. PASS. All nine acceptance criteria are met (below).
- F2. PASS. No TODO, placeholder, lorem or commented-out code. The removed JS stamp left nothing behind.
- G. PASS. Unchanged: branded 404, metadata, OG image, icons, manifest, robots, sitemap, alt text.

### Acceptance criteria

1. PASS. At 390 x 844: h1 from 92 to 177 px, boxes from 359 to 407 px, button ends at 554 px, slip starts at 720 px.
2. PASS. Script held 1.5 s and 2 s: 5916 px at 390 and 5574 px at 1280 before and after.
3. PASS. Typing "hdfc0caacob" and pressing Enter at once (cold and warm cache) prints "Akhand Anand Co.op Bank" and "Code belongs to: HDFC Bank", and the slip ends `printed printing` with ink-coloured values.
4. PASS. A 300-character paste at 360 px: scrollWidth 360, "Only the first eleven characters fit. You pasted 300."
5. PASS. SBINO000001 gives "Not yet." and the zero rule. SBIN0999999 gives the tool's sentence and SBIN00CARDS and SBIN0COLLEC.
6. PASS. `npx vitest run`: 34 of 34.
7. PASS. No monospace, terminal window, italic or shadow; one accent.
8. PASS. Every figure equals index.json, including `chunkRows` 500 and SBIN's 53 files.
9. PASS. check_demo.py: PASS at 390 and 1280 px. check_look.py ifsc-mcp: PASS. Lighthouse 100.

### Told apart

PASS. Unchanged from round 2: pale green paper, one narrow column, eleven boxes and a light hairline slip. It reads as none of the five siblings in looks/.

### Refined

PASS. The Caslon headlines are fine. The box glyphs are 16 px at 360 px with room on each side (W 3.6 px, M 4.6 px), and DESIGN.md now says so.

### Verdict

FAIL.

1. Make a lookup that is no longer current unable to touch the page, in src/main.ts:
   - Start a new lookup generation (`++latest`) on every `input` event and on the submit path that returns early for a paste longer than eleven, not only inside `lookUp`.
   - Inside `lookUp`, have the 150 ms skeleton timer add `loading` only if `call === latest`.
   - In `finally`, remove `loading` whenever no newer call is still pending. Simplest: always remove it when `call === latest`, and have a new call clear the previous call's timer.
   - Replace the shared `pending` count behind the 8 s sentence with a check that the latest call is still in flight, so the sentence only describes the code in the boxes.
   
   Re-run all three cases above: slow UTIB then cached HDFC within 20 ms; slow UTIB (12 s) then cached HDFC, waiting past 8 s; slow UTIB0000002 then a 300-character paste and "Look up". Unblocks D3.

### Notes (not failures)

- The stamp is a `color` keyframe of 0 s. The rule asks for transform and opacity, but this is a discrete switch, the same paint a class toggle makes, so I did not fail it. An `opacity` keyframe on a span inside each box would follow the rule to the letter.
- Characters typed in the first 1.1 s after load stay hidden until that box's turn in the stamp, because the box animation still holds `color: transparent`.
- Round-2 notes still stand: about 110 px of blank status block under the found line at rest; the status line blanks while typing; the slip keeps the previous branch after an error or a code that is not found; at 1280 x 609 and 1024 x 600 the slip is below the fold; ZZZZ0000001 offers no nearest codes; the 404's screenshot shows a "Look up" button that cannot be pressed; LOOKS.md still lists ifsc-mcp as `status: planned`; the headline weight is waiting on Sam.

## Round 4, 2026-12-10

I re-tested the rebuilt preview (commit eb12d81, src/main.ts only). First the three round-3 cases, then every state again at 360, 390 and 1280 px. I also re-checked the layout at all eight sizes, reduced motion, main.js held 0.8 s and 2 s, and no script.

### Checklist

- A1. PASS. A grep finds no gradient, shadow, blur, italic, emoji, em dash, icon or monospace. The accent is only on the primary buttons and the focus ring.
- A2. PASS. Every colour is one of the six tokens.
- A3. PASS. Families and weights as shipped; sentence case; tabular numbers; smallest text 14 px.
- A4. PASS. The status and step copy matches the spec ("Found in file 1 of 53 for SBIN0000001.").
- A5. PASS. Real code, slip and register on first view.
- B1. PASS. Both screenshots are present and current.
- B2. PASS. scrollWidth equals clientWidth at all eight sizes. The inset is 16 px. No control is under 44 x 44 px.
- B3. PASS. No storage APIs, no app-scheme links.
- B4. PASS. No viewport-height units on the page.
- C1. PASS. Page JS is 28,456 B gzipped. The largest bank file is 31,858 B gzipped.
- C2. PASS. No images on the page.
- C3. PASS. The print uses opacity and transform. The stamp is a discrete 0 s switch (round-3 note stands).
- C4. PASS. Lighthouse mobile performance 100 (re-run): LCP 0.8 s, CLS 0.001, TBT 40 ms.
- D1. PASS. Page height is 5916 px (390) and 5574 px (1280) with the script on time, held 0.8 s or held 2 s. With no script the first view completes.
- D2. PASS. Under reduced motion, 50 ms after load: slip opacity 1, no box hidden, box animation "none". After a lookup the slip's animation is "none".
- D3. PASS. All three round-3 cases are fixed:
  - **Skeleton timer:** slow UTIB, then the already-loaded HDFC0CAACOB within 20 ms. At 0.5 s and at 4 s the slip is `printed printing`, its values ink (rgb 17, 52, 42), and it shows HDFC everywhere.
  - **Slow sentence:** slow UTIB (12 s), then the already-loaded HDFC. At 8.8 s and at 12.8 s the line is still "Found in file 20 of 23 for HDFC0CAACOB.".
  - **Long paste during a slow lookup:** slow UTIB0000002, then a 300-character paste and "Look up". Measured 4 s later, after UTIB's answer arrived, the line is still "Not yet. An IFSC has 11 characters. This one has 300.". The slip and Asked keep the last completed lookup. No skeleton is left behind.
  
  New checks:
  - Typing a partial code during a slow lookup leaves no skeleton, and the late answer is dropped.
  - A failed IDIB file shows "Could not load the branch list." and "Try again", and the retry finds IDIB000A001.
  
  Every other state passes at 360, 390 and 1280, with the status block at 130 px and the slip never moving:
  - empty, and nine characters;
  - the zero rule;
  - no results, including the longest bank name (CRUB);
  - unknown bank;
  - load failure;
  - loading skeleton and the 8 s line;
  - 300-character paste;
  - typing after "Not yet.";
  - "Try another code" through all four samples and back;
  - "Show all 260 banks" and back;
  - typing "hdfc0caacob" and pressing Enter at once, cold and warm.
- D4. PASS. Hover and press apply only to buttons and links.
- E1. PASS. The rule-list pass finds nothing left.
- E2. PASS. There is no first-view flicker with main.js on time, held 0.8 s or held 2 s, at 390 and 1280. The only samples showing opacity 1 before the stamp were taken with no stylesheet loaded and no paint recorded (first paint at 52 to 92 ms). Once anything was on screen, nothing that had been shown was hidden again.
- E3. PASS. Focus ring on all 14 tab stops, and on the input around the boxes. Contrast 11.72:1 and 4.91:1.
- E4. PASS. Nothing writes data.
- F1. PASS. All nine acceptance criteria are met (below).
- F2. PASS. No TODO, placeholder, lorem or commented-out code.
- G. PASS. Unchanged: branded 404, metadata, OG image, icons, manifest, robots, sitemap, alt text.

### Acceptance criteria

1. PASS. At 390 x 844: h1 from 92 to 177 px, boxes from 359 to 407 px, button ends at 554 px, slip starts at 720 px.
2. PASS. Script held 0.8 s and 2 s: 5916 px at 390 and 5574 px at 1280, unchanged.
3. PASS. "hdfc0caacob" then Enter prints "Akhand Anand Co.op Bank" and "Code belongs to: HDFC Bank".
4. PASS. A 300-character paste at 360 px: scrollWidth 360, "You pasted 300."
5. PASS. SBINO000001 gives "Not yet." and the zero rule. SBIN0999999 gives the tool's sentence and SBIN00CARDS and SBIN0COLLEC.
6. PASS. `npx vitest run`: 34 of 34.
7. PASS. No monospace, terminal window, italic or shadow; one accent.
8. PASS. Every figure equals index.json.
9. PASS. check_demo.py: PASS at 390 and 1280 px. check_look.py ifsc-mcp: PASS. Lighthouse 100.

### Told apart

PASS. Pale green paper, one narrow column, eleven boxes and a light slip. It reads as none of the five siblings in looks/.

### Refined

PASS. The Caslon Display headlines at 400 are fine and printed. The box glyphs have room at 360 px. Nothing reads heavy, blocky or like a game.

### Verdict

PASS.

### Notes (not failures)

- The stamp is a 0 s `color` keyframe, not opacity. Characters typed in the first 1.1 s stay hidden until that box's turn.
- At rest about 110 px of the reserved status block is blank under the found line at 390, about 20 px more than the longest state measured.
- The status line blanks while typing a partial code. The slip keeps the last answer after an error or a code that is not found.
- At 1280 x 609 and 1024 x 600 the slip falls below the fold. ZZZZ0000001 offers no nearest codes. The 404's screenshot shows a "Look up" button that cannot be pressed.
- LOOKS.md still lists ifsc-mcp as `status: planned`. Save its first screens to looks/ and set it to shipped when the page ships. The headline weight is still waiting on Sam.
