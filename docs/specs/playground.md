# The lookup playground

## Goal

A visitor sees what the MCP server does by using it: a real code fills the eleven boxes, the slip prints the branch, the same exchange is shown as an assistant makes it, and the register shows the whole dataset. It serves the site's one goal, to show the product working on real data.

## Phone, 390 px

At rest, top to bottom, one column 358 px wide:

1. Header row: "ifsc-mcp" on the left, the text button "Source on GitHub" on the right.
2. h1 on two lines, the standfirst under it.
3. The form: the label "IFSC", eleven boxes in groups of 4, 1 and 6, captions under the groups, the hint sentence, then the primary button "Look up" and the text button "Try another code" on one row. The status line under them.
4. The slip: a small caption "Printed from release v2.0.62", then eleven rows of term and value with hairlines between.
5. The dark band: h2, one paragraph, four numbered steps written from the visitor's last lookup, then the two lists, Asked and Answered.
6. The register: h2, three short paragraphs, twelve banks with bars, the text button "Show all 260 banks", the line on how the counts are reproduced.
7. Why it matters: h2 and two paragraphs.
8. What is next: h2, the roadmap of six rows, a sentence, the primary button "Open the source on GitHub" and the text button "Read the case study".
9. Footer: the credit and the licences as text buttons.

On first view the featured code SBIN0000001 is stamped into the boxes, then the slip prints. Everything for it is in the HTML from the build; the script only moves it.

On tap: a tap on the boxes focuses the input and brings up the keyboard. Typing fills the boxes. Enter or "Look up" runs `lookup_ifsc`; the slip, the steps and both lists change to the new answer. "Try another code" puts the next sample code in the boxes and looks it up. "Show all 260 banks" opens the full register below the twelve, and its label becomes "Show the largest twelve".

## Laptop, 1280 px

The same single column, 34rem wide, centred on the paper. Nothing moves beside anything else. The dark band runs the full width with its column centred.

## Content

Header: "ifsc-mcp". Text button: "Source on GitHub" (https://github.com/kamalesansam/ifsc-mcp).

h1: "The branch behind every IFSC code."

Standfirst: "An MCP server that tells an AI assistant which bank branch a code belongs to. The same four tools answer here, in your browser, from 183,214 branch codes." The count comes from the index.

Form: label "IFSC". Captions "Bank", "Zero", "Branch". Hint: "Four letters for the bank, a zero kept for later use, six letters or digits for the branch." Primary button "Look up". Text button "Try another code". Samples, in order: SBIN0000001 (State Bank of India, Kolkata Main), HDFC0CAACOB (a co-operative bank that uses an HDFC Bank code), UTIB0000001, TNGB0000001 (a bank the release does not name). The build fails if one of them is not in the dataset.

Status line:

- After a lookup that found a branch: "Found in file N of M for CODE." with the full code (N and M from the lookup).
- While loading: "Reading the branch list."
- After 8 s of loading: "Still reading the branch list. The connection is slow."
- Load failure: "Could not load the branch list." with the text button "Try again".
- A code that breaks a rule: "Not yet." in 600, then the tool's sentence, for example "An IFSC has 11 characters. This one has 9."
- A code not in the dataset: the tool's sentence, for example "State Bank of India (SBIN) has no branch with the code SBIN0999999 in release v2.0.62.", then "Nearest codes:" and up to two codes from the same file as text buttons.
- A paste longer than eleven characters: "Only the first eleven characters fit. You pasted N."

Slip caption: "Printed from release v2.0.62". Terms: "Bank", "Code belongs to" (only when the branch is run by another bank than the code's), "Branch", "Address", "City", "District", "State", "MICR", "Phone", "SWIFT", "Pays by". Empty values: "Not given". "Pays by": the systems the branch takes, in the order UPI, RTGS, NEFT, IMPS, joined by commas, or "None listed". A bank the release does not name: "Not named in this release".

Dark band. h2: "What an assistant sees." Paragraph: "An assistant does not read this page. It calls a tool and gets data back. Here is that exchange for the code above, answered by the handler the server runs."

Steps (written for the visitor's last lookup; shown for SBIN0000001 here):

1. "Clean it up." "SBIN0000001 needs no change." or "“sbin 0000 001” becomes SBIN0000001: spaces dropped, letters in capitals."
2. "Split it." "Bank SBIN, then the zero, then branch 000001."
3. "Find the file." "The index lists 26,498 branches under SBIN in 53 files of up to 500, sorted by code. 000001 falls in file 1."
4. "Find the row." "A binary search over that file's 500 rows finds it in at most 9 steps."

For a code that breaks a rule, step 2 says the rule, and steps 3 and 4 say "Nothing to look up." For a code whose bank is not in the dataset, step 3 says "No bank uses the code ZZZZ, so there is no file to read." and step 4 "Nothing to look up."

Asked: "Method" tools/call, "Tool" lookup_ifsc, "ifsc" the code as typed.
Answered: one row per field of the reply (bank, bank_code, branch, address, city, district, state, micr, contact, swift, payment_systems, release), or "isError" true and "text" the sentence.

Register. h2: "The register, bank by bank." Paragraphs:

1. "The data is release v2.0.62 of the open IFSC list that Razorpay builds from RBI's files, published on 1 September 2026. It holds 183,214 branch codes under 260 bank codes."
2. "Small banks, mostly co-operatives, clear their payments through a larger bank, so their codes start with that bank's letters. For 2,199 such branches the list names the small bank, and the slip shows both. For at least 3,300 more the list names the larger bank, and the branch name shows the small one."
3. "N branches under M bank codes carry no bank name in this release. The slip says so rather than guess."

List rows: the bank's name (or "Not named in this release"), its code, its branch count, and a bar. Text button: "Show all 260 banks" / "Show the largest twelve". Reproduce line: "npm run data downloads the release, checks both files against their SHA-256, checks that the 183,214 codes match the release's own list, and writes these counts."

Why it matters. h2: "Why a tool, and not a guess." Paragraphs: "Indian bank payments name a branch by its IFSC. Ask a language model for the branch behind a code and it may answer from memory, with a branch that has moved, merged or never existed." "A tool answers from the published list, names the release it read, and says plainly when a code is not in it. An assistant can then pass on an answer someone can check."

What is next. h2: "Built in the open, one step at a time." Roadmap rows:

1. "Look up a code" Shipped. "Three tools over stdio, and this page running them." Links to issue 2.
2. "Search branches" Shipped. "Find branches by bank, state and city, page by page." Links to pull request 10.
3. "Weekly sync" Shipped. "Check each new release, retry, verify, and propose the changes for review." Pull request 12.
4. "Run it with npx" Shipped. "Start the server from any folder with one command." Pull request 14.
5. "Contract tests" Shipped. "Replay recorded sessions, so no reply changes unnoticed." Pull request 15.
6. "A passbook of releases" Next. "One line for each release: the branches added, removed and changed." Issue 13. Added on 2026-12-22 when the project closed, as the one feature not reached.

Sentence: "The source, the tests and the dataset build are public." Primary button "Open the source on GitHub". Text button "Read the case study" (README).

Footer: "A project by Sam Kamalesan." Text buttons: "Data: razorpay/ifsc, MIT", "Code: MIT", "Fonts: SIL Open Font License".

## Motion

1. The stamp: on first view, the featured code's characters appear box by box, 100 ms apart. Reduced motion: the code is there from the start.
2. The print: after the stamp and after each lookup, the slip's rows fade in from 4 px below in 400 ms. Reduced motion: a cut.
3. The primary button's lift and press.

Nothing else moves.

## Data and states

Input: one string, at most 64 characters read (the tool's limit), normalised by the tool. Output: the tool's answer.

- Empty: the boxes empty, the hint shown, "Look up" says "Not yet. An IFSC has 11 characters. This one has 0." on press.
- Loading: the slip keeps its eleven rows; each value is a skeleton bar until the file arrives. The page height does not change.
- Error: "Could not load the branch list." and "Try again", the code kept.
- Slow network: the sentence after 8 s, the skeleton stays.
- No results: the tool's sentence and the two nearest codes from the same file.
- Validation: on submit, or as soon as eleven characters are in; never on each key before that.
- Success: the slip, the steps and both lists show the new code.
- Offline: the featured answer and the register are in the HTML and stay; a new lookup shows the load failure.
- Permission denied: not applicable, nothing is asked of the visitor.

## Budget

JS: 40 KB gzipped on first view at most (the tools, zod and the page code). Data: the index (about 6 KB gzipped) and one bank file of up to 500 rows (under 40 KB gzipped) per lookup, fetched on the first lookup. Fonts: 49,004 bytes. Images: none on the page.

## Acceptance criteria

1. On first view at 390 px the h1, the boxes with SBIN0000001 and the button are on the first screen, and the slip starts on it. (A5, B2)
2. The page height is the same with the script held back for 1.5 s. (D1)
3. Typing "hdfc0caacob" and pressing Enter prints the slip with "Akhand Anand Co.op Bank" and the row "Code belongs to: HDFC Bank". (D3)
4. A paste of 300 characters at 360 px widens nothing and says how many were pasted. (B2, D3)
5. "SBINO000001" shows "Not yet." and the zero rule; "SBIN0999999" shows the tool's sentence and two nearest codes. (D3)
6. Asked and Answered match what the stdio server returns for the same call (tested in `tests/server.test.ts`). (F1)
7. No monospace, no terminal or code window, no italic, no shadow, one accent. (A1)
8. Every number on the page comes from the dataset index at build time or from the lookup. (A4)
9. `check_demo.py` passes at 390 and 1280 px and Lighthouse mobile performance is 90 or more. (C4)

## Out of scope

Branch search, the sync and its passbook, `npx`, a dark theme.

## Decisions taken

- The status line no longer gives the kilobytes read: what crosses the wire depends on the server's compression, which the page cannot see in every browser. Decided in round 1.
- Bank files hold 500 rows, so every file stays under the 40 KB budget (round 1 measured 118 of 410 files of 1,000 rows over it).
- One real input over the boxes, so the phone keyboard, paste and autofill work as they do in any field.
- The featured answer, the steps and the register are written into the HTML by the build, so the first view needs no data request.
- A bank's name is the name most of its branches carry; where none carries a name the page says "Not named in this release".

## Owner decisions and exceptions

- 2026-12-04, Sam: "find luxury typography". The headline face is Libre Caslon Display at its only weight, 400. Rule 5 asks for a bold voice. Waiting on Sam, default shipped.
