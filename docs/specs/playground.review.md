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
