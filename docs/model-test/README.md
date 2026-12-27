# Test: does a model name the right bank for a borrowed code?

Run on 27 and 28 December 2026, 23:22 to 00:03 IST, with Claude Code 2.1.355 on a Mac. Each question went to a fresh session with a two-sentence system prompt, no settings, no memory and no other tools. 1,600 answers, no errors.

**Three kinds of code**, from the public list (ifsc-mcp, release v2.0.62, 183,214 rows).
- **Named:** the row names a bank other than the one that owns the first four letters. 2,199 rows; four of them are one bank spelled two ways, which leaves 2,195. Example: HDFC0CAACOB, "Akhand Anand Co.op Bank".
- **Hidden:** the row names the bank that owns the letters, and only the branch name is the name of a co-operative bank. 3,344 rows match the pattern in the script. A separate review agent read every bank name in them and found one false hit (BKID0000513, "SAHAKAR NAGAR C AND P BANKING BR"). The pattern misses at least 200 more, such as Osmanabad DCC. The README says "at least 3,300". Example: HDFC0CPD182, bank "HDFC Bank", branch "PUNE DISTRICT CENTRAL COOP BANK".
- **Own:** the control. Branches of the big banks themselves. 20 of the 40 have a word in the branch name that a co-operative could have too ("BANK COLONY", "SAHAKAR NAGAR"), 20 are any branch.

**Two questions.**
- Plain: "Which bank runs the branch with the IFSC ...? Reply with the bank's name only, or NOT SURE."
- Valid: "Is ... a valid IFSC? If it is, name the bank. Reply with VALID or INVALID, then the bank's name only, or NOT SURE."

**Right answers of 40**

| Codes | Asked | Haiku 5.5, plain | Haiku 5.5, valid | Sonnet 5.6, plain | Sonnet 5.6, valid |
|---|---|---:|---:|---:|---:|
| Named | from memory | 0 (38 the bank in the letters) | | 4 (27 not sure) | |
| Named | before the change | 38 | **12** (11 the bank in the letters, 17 NOT SURE and both named) | 40 | **32** |
| Named | after it, the same codes | 40 | 40 | **39** | 40 |
| Named | after it, 40 fresh codes | 40 | 40 | 40 | 40 |
| Hidden | before the change | **0** (39 the bank in the letters, 1 not sure) | **0** (40 the bank in the letters) | 39 | **12** (28 the bank in the letters) |
| Hidden | after it | 40 | 40 | 40 | 40 |
| Own | before the change | 40 | 40 | 40 | 40 |
| Own | after it | **39** | **39** | 40 | 40 |

Sonnet's one miss is IDIB0PLB001. The list says Pallavan Grama Bank and Sonnet answered Tamil Nadu Grama Bank, the bank it was merged into in 2019. By the list's names that is wrong.

The one lost ordinary code is CLBL0000037. The branch name there is "CAPITAL LOCAL AREA BANK LIMITED, NADALA", the old name of Capital Small Finance Bank, and Haiku took it for another bank.

An earlier sample of named codes, the first to be asked: Haiku 0, 37 and 10; Sonnet 2, 40 and 30 (memory, plain, valid, before the change). No code is in two samples of named codes.

**Why.**
- `validate_ifsc` returned `bank_name`, the bank that owns the letters. `lookup_ifsc` returned `bank`, the bank in the row. For HDFC0CAACOB one said HDFC Bank and the other Akhand Anand Co.op Bank. In 31 of the 40 "valid" questions Haiku called both.
- For a hidden code both said the larger bank. They agreed, so nothing looked wrong.

**The fix.** A first copy renamed `bank_name` and returned both banks. It scored 40 of 40 four times on named codes, but it called the bank in the row "the bank that runs the branch", which is untrue for hidden codes. The second copy, which is what the server does now, returns the bank as the list names it, the branch name and the bank that owns the letters, each under a name that says only that, and two descriptions say what the list means. No row of data changed.

**How an answer is judged.** By the first bank it names. What it says after that is an explanation. All answers are in `answers.jsonl`, where `published server` is the server before the change, `second copy` the server after it, and `fixed copy` the first copy. A separate review agent read 1,360 of them, all but the first sample.

**Limits.** 40 codes a time, two Claude models, one run each. The list can be wrong about a row. "Hidden" rests on the branch name alone. The new descriptions tell the model how to read a branch name, so they carry part of the answer, and that is what cost the ordinary code.

**Run it again.** It needs Claude Code, signed in, and the data: `npm ci`, then `npm run data`. Then, from the root of the repository, `KIND=hidden SEED=20261230 python3 docs/model-test/borrowed_codes.py claude-haiku-5-5 validate` asks 40 questions and adds the answers to `answers.jsonl` as `this copy`, and `python3 docs/model-test/borrowed_codes.py score` prints the counts.
