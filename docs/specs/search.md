# Branch search

## Goal

A visitor who has no code finds a branch by bank and place, with the same `search_branches` handler the MCP server runs, and sees how many branches matched and how many files the search read. It serves the site's one goal, to show the product working on real data.

## Phone, 390 px

A new section between the dark band and the register, on the paper, in the same single column. It follows the dark band, so it has no rule above it. Top to bottom:

1. h2 on one line, one paragraph under it.
2. The form, one field per row, each with its label above in 14 px 600: "Bank" (a select), "State" (a select), "City or district" (a text field) with a hint under it, "Words in the branch name or address" (a text field). Then the primary button "Search".
3. The status line, held at the height of its longest state (three lines and two rows of text buttons, since three long place names wrap at 360 px).
4. The results: an ordered list of five rows with hairlines between, each row a counterfoil: the code in 600 with tabular figures, then the branch name, and under them in 14 px the city and the district.
5. The pager row: the text buttons "Next five" and "First five". A button that does not apply keeps its place and is hidden.
6. Two notes in 14 px: the ranking rule, and the call as the assistant makes it.

On first view the form holds the featured search (HDFC Bank, MAHARASHTRA, PUNE, no words) and the results show its first five, all written into the HTML by the build.

On tap: changing the bank sets the State select to "Any state" and fills it with that bank's states from the dataset index (about 7 KB gzipped, fetched once and shared with the lookup form); the select is disabled for the moment that takes. "Search" or Enter in a text field runs `search_branches` with a page size of five. "Next five" asks for the next page with the cursor; "First five" asks again without one. Typing never runs a search.

## Laptop, 1280 px

The same single column, 34rem wide, centred on the paper. The fields stay one per row. Nothing sits beside anything else.

## Content

h2: "Find a branch without its code."

Paragraph: "Pick a bank and a place, and the fourth tool, search_branches, returns the branches there, ranked, five at a time. The page runs the same handler the server does, on the same files."

Labels: "Bank", "State", "City or district", "Words in the branch name or address".

Bank options: every bank in the index, largest first, as "NAME (CODE)", or "Not named in this release (CODE)". State options: "Any state", then the bank's states as the dataset spells them, in alphabetical order.

Hint under "City or district": "As the dataset spells it, for example PUNE. The first words of a name are enough."

Button: "Search".

Status line:

- After a search with matches: "N branches match. Showing A to B." then "Read F of the bank's T files." with F and T from the reply. When the search read place files: "Read F of the bank's T files, found through its list of places."
- While loading: "Reading the branch lists."
- After 8 s of loading: "Still reading the branch lists. The connection is slow."
- Load failure: "Could not load the branch lists." with the text button "Try again".
- No matches with a place: "No branch of BANK in STATE matches." (or "in any state" with no state) then "Places that begin with XY:" and up to three place names from the bank's place file as text buttons, as many as fit on the two reserved rows (a name is never shortened), where XY is the first two letters typed. With none: "Places nearby in the list:" and the three names that sort nearest. A press puts the name in the field and searches.
- No matches with words but no place, or with a place that exists: "No branch of BANK in STATE matches." and the text button "Search without the words".
- A tool error (a sentence from the tool): that sentence.

Result row: code (data-quoted), branch name (data-quoted); second line: "CITY, DISTRICT" (data-quoted), or the one name when both are the same.

Pager: "Next five", "First five".

Notes:

1. "Ranking: a branch named exactly as searched comes first, then branches whose city or district is exactly the place, then the rest by code."
2. "Asked: search_branches with bank "HDFC", state "MAHARASHTRA", place "PUNE", limit 5." The values are the ones of the last search, data-quoted; empty fields are left out, and a cursor is shown when one was sent.

Roadmap row 2 becomes: "Search branches" Shipped. "Find branches by bank, state and city, page by page." The link goes to the pull request. The standfirst's "three tools" becomes "four tools".

## Motion

None added. Results are replaced in place without a fade.

## Data and states

Input: bank code, state (or none), place, words. Output: the tool's reply for a page of five.

- Empty: a search with only a bank lists that bank's branches by code, so an empty place is a valid search, not an error.
- Loading: the five rows keep their place; each row's text is a skeleton bar after 150 ms. The status line says it is reading. The section's height does not change.
- Height: the list always holds five slots, each with room for a branch name on two lines and the place on one, so a short page or a page of other names leaves the section the same height. Only a branch name longer than two lines makes its row taller.
- Error: "Could not load the branch lists." and "Try again"; the fields keep their values.
- Slow network: the sentence after 8 s; the skeleton stays.
- No results: the closest real places from the place file, or the search without the words.
- Offline: the featured results are in the HTML and stay; a new search shows the load failure.
- Validation: the selects cannot hold a wrong value; text fields are capped at 64 characters by the tool's schema and the inputs' maxlength.
- Success: the rows, the status line, the pager and the Asked note show the new search.
- Permission denied: not applicable.
- Only the latest search may touch the section: an older answer that arrives late is dropped.
- A tool error (a state the bank is not in, a cursor from another search): the sentence the tool gives, and both pager buttons are switched off, since the rows still on screen belong to an earlier search.
- The offered place names are laid out again when the window's width changes, so the two rows hold as many names as the new width fits.
- Reading: a search reads a bank's files six at a time (`READS_AT_ONCE` in `src/core/pool.ts`) and matches them in file order, so the ranking does not depend on which file arrives first. Measured on 2026-12-22 on the local preview, in Chromium with 150 ms latency, 1.6 Mbps down and the cache off, median of three: the featured search (22 branch files and one place file) took 6.66 s read one at a time, 4.75 s two at a time, 3.72 s four at a time and 3.46 s six at a time. Eight, twelve and all at once took 3.46 to 3.49 s. The preview serves HTTP/1.1, where the browser itself holds a seventh request back, so more than six was not really tested.
- No file is fetched twice in one visit: the page keeps every file it has read, and the nearby places after a search with no match come from the place files that search read.

## Budget

JS: the search module and the section's code, under 4 KB gzipped more on first view. HTML: the bank options and the featured results, under 6 KB gzipped (measured: the page went from 8.6 to 13.9 KB gzipped). Data on a search: one place file per state searched (the largest is 12 KB gzipped) and the bank files it names (up to 40 KB gzipped each).

## Acceptance criteria

1. The featured search's five rows, status line and Asked note are in the HTML; the page height is the same with the script held back for 1.5 s. (D1)
2. Choosing "State Bank of India (SBIN)", "KERALA", typing "munnar" and pressing Search shows 2 matches with SBIN0008650 and SBIN0070135, and the status line says how many of the bank's 53 files were read. (D3, F1)
3. "Next five" on the featured search shows "Showing 6 to 10." and "First five" returns to 1 to 5. (D3)
4. A place that matches nothing, "puna" for HDFC in MAHARASHTRA, offers places that begin with PU as buttons, and pressing one searches it. (D3)
5. A 300-character paste into either text field at 360 px widens nothing. (B2)
6. The search's reply on the page equals the stdio server's reply for the same arguments (tested in `tests/server.test.ts`). (F1)
7. No monospace, no terminal window, no italic, no shadow, one accent; every control at least 44 px. (A1, B2)
8. `check_demo.py` passes at 390 and 1280 px and Lighthouse mobile performance is 90 or more. (C4)

## Out of scope

Searching every bank at once, searching by pin code, linking a result to the lookup form, a map.

## Decisions taken

- A search needs a bank. The data is stored per bank, and a search across all 260 would read every file.
- Place files per bank and state, so a search for a town reads only the bank files that hold it. A big city still reads most of a big bank's files (Lucknow is in 47 of SBI's 53); the status line says how many.
- The release fills the city and district fields inconsistently, so a place is matched against both.
- Five rows a page on the page, against the tool's default of ten, so the section stays one screen tall on a phone.
- The bank's states come from the index on a bank change, not from the HTML: carrying them on every option cost 7 KB gzipped of HTML on first view, over this section's budget.

## Owner decisions and exceptions

- 2026-12-04, Sam: "find luxury typography". The h2 is Libre Caslon Display 400, as in the rest of the page. Waiting on Sam, default shipped.
