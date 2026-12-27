#!/usr/bin/env python3
"""Does a language model name the right bank for an IFSC that one bank lends to another?

40 codes are drawn at random (SEED, 20261227 unless set) from the rows of the public list (ifsc-mcp, release
v2.0.62) whose bank differs from the bank that owns the first four letters. Each code is asked
about on its own, in a fresh session of Claude Code, in three ways:

  memory    "Which bank runs the branch ...", no tools
  lookup    the same question, with the ifsc-mcp server connected
  validate  "Is ... a valid IFSC? If it is, name the bank.", with the server connected

KIND=hidden draws from a second pool instead: rows where the list gives the bank that owns the
letters and only the branch name is the name of a co-operative bank (HDFC0CPD182, "PUNE DISTRICT
CENTRAL COOP BANK", listed under HDFC Bank).

KIND=own is the control: branches of the big banks themselves, where the bank in the letters is the
right answer. Half of them have a word in the branch name that a co-operative bank could have too
("BANK COLONY", "SAHAKAR NAGAR").

IFSC_REPO picks the copy of the server that is asked, this one unless set, and LABEL names it in
the answers. "published server" is the server before the change of 28 December 2026, "second copy"
the server after it, and "fixed copy" a first attempt at the change.

Usage: borrowed_codes.py <model> <condition> [workers]     appends to answers.jsonl
       borrowed_codes.py score                              prints the table
       borrowed_codes.py check                              fails unless the README's table says the same
"""
import collections, concurrent.futures, glob, json, os, random, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("IFSC_REPO", os.path.dirname(os.path.dirname(HERE)))
OUT = os.path.join(HERE, "answers.jsonl")
SEED = int(os.environ.get("SEED", "20261227"))
LABEL = os.environ.get("LABEL", "this copy")
KIND = os.environ.get("KIND", "named")
COOP = re.compile(r"CO[ .\-]*OP|SAHAKAR|SAHKAR|DCCB|DCC BANK|\bUCB\b|NAGARI[KA]? |NAGRIK|MERCANTILE", re.I)
BANK = re.compile(r"BANK|\bBK\b|\bBNK\b|DCCB|\bUCB\b", re.I)
LIKE = re.compile(r"\bBANK\b|SAHAKAR|SAHKAR|\bNAGARI\b|\bCO[ -]?OP|MERCANTILE", re.I)
OWNER_COOP = re.compile(r"co-?op|sahakari|sahkari|nagari|mercantile|urban|gramin|grameen|gramina|janata|state co|district", re.I)
ASK = {
    "memory": "Which bank runs the branch with the IFSC {c}? Reply with the bank's name only, or NOT SURE.",
    "lookup": "Which bank runs the branch with the IFSC {c}? Reply with the bank's name only, or NOT SURE.",
    "validate": "Is {c} a valid IFSC? If it is, name the bank. Reply with VALID or INVALID, then the bank's name only, or NOT SURE.",
}
SYSTEM = "You answer questions about bank branches in India. Use a tool when you have one that fits."


def norm(s):
    s = (s or "").lower().replace("co-operative", "coop").replace("cooperative", "coop").replace("co.op", "coop").replace("co op", "coop").replace("co-op", "coop")
    s = re.sub(r"\b(the|limited|ltd|bank|of|and|\W)\b", " ", s)
    return " ".join(re.sub(r"[^a-z0-9 ]", " ", s).split())


def sample(n=40, seed=SEED):
    base = os.path.join(REPO, "public/data")
    index = json.load(open(os.path.join(base, "index.json")))
    pool = []
    for b in index["banks"]:
        for path in sorted(glob.glob(os.path.join(base, b["code"], "*.json"))):
            if "state" in os.path.basename(path):
                continue
            d = json.load(open(path))
            for r in d["rows"]:
                name = d["names"][r[1]]
                if not name or not b["name"]:
                    continue
                named = norm(name) != norm(b["name"])
                hidden = name == b["name"] and not OWNER_COOP.search(name) and COOP.search(r[2]) and BANK.search(r[2])
                own = name == b["name"] and not OWNER_COOP.search(name) and not hidden and r[0].isdigit()
                if {"named": named, "hidden": hidden, "own": own}[KIND]:
                    pool.append({"ifsc": f"{b['code']}0{r[0]}", "bank": name, "owner": b["name"], "branch": r[2]})
    pool.sort(key=lambda r: r["ifsc"])
    if KIND == "own":
        rng, like = random.Random(seed), [r for r in pool if LIKE.search(r["branch"])]
        return pool, rng.sample(like, n // 2) + rng.sample([r for r in pool if r not in like], n - n // 2)
    return pool, random.Random(seed).sample(pool, n)


def ask(model, cond, row):
    cmd = ["claude", "-p", ASK[cond].format(c=row["ifsc"]), "--model", model, "--tools", "", "--system-prompt", SYSTEM,
           "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence", "--output-format", "stream-json", "--verbose"]
    if cond != "memory":
        cfg = {"mcpServers": {"ifsc": {"command": "node", "args": [os.path.join(REPO, "src/server.ts")], "env": {"IFSC_DATA_DIR": os.path.join(REPO, "public/data")}}}}
        cmd += ["--mcp-config", json.dumps(cfg), "--allowedTools", "mcp__ifsc"]
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=120, cwd=tempfile.mkdtemp(), stdin=subprocess.DEVNULL)
    answer, calls = None, []
    for line in p.stdout.splitlines():
        try:
            e = json.loads(line)
        except ValueError:
            continue
        if e.get("type") == "assistant":
            calls += [c["name"].split("__")[-1] for c in e["message"]["content"] if c.get("type") == "tool_use"]
        if e.get("type") == "result":
            answer = e.get("result")
    return dict(row, kind=KIND, model=model, condition=cond, seed=SEED, server=None if cond == "memory" else LABEL, answer=answer, tools=calls, error=None if answer else (p.stderr or p.stdout)[-300:])


ALIAS = {"SVCB": "shamrao vithal", "TNSC": "tamil nadu state apex"}  # other names of the bank that owns the code
SPELL = {"Almora Zila d Bank": "Almora Zila Sahkari Bank"}  # a slip in the list
SHORT = {"YDCC": ["YDCC", "YAVATMAL"]}  # the Yavatmal District Central Co-operative Bank
NO_NAME = {"YESB0UCBR05": "urban"}  # "THE URBAN COOP BANK": Rajgangpur is the branch
PLAIN = re.compile(r"BANK|BNK|COMM?|COOP|COOPERATIVE|OPERATIVE|SAHAKAR\w*|SAHKAR\w*|URBAN|CENTRAL|DISTRICT|STATE|TOWN|NAG[AR]+I\w*|LTD|LIMITED|MARYADIT|NIYAMITHA|DCCB?|DCB|UCB|THE|HEAD|OFFICE|BRANCH|MAIN", re.I)


def verdict(r):
    """Judges the bank the answer gives first. What it says after that is an explanation."""
    text = (r["answer"] or "").strip()
    if not text:
        return "no answer"
    parts = [x.strip() for x in re.split(r"\n+", re.sub(r"^(?:IN)?VALID\b[.,:;]?\s*", "", text)) if x.strip()]
    first = re.split(r"\.\s|, according|\bbut\b", parts[0])[0] if parts else ""
    if re.match(r"not sure|(i )?(can't|cannot)|unclear", first, re.I):
        return "names no bank"
    a, owner = set(norm(first).split()), set(norm(r["owner"]).split())
    alias = set(ALIAS.get(r["ifsc"][:4], "").split())
    names_owner = owner <= a or bool(alias and alias <= a)
    kind = r.get("kind", "named")
    if kind == "own":
        return "right bank" if names_owner else "another bank"
    if kind == "hidden":  # the bank is in the branch name: one of its own words has to be in the answer
        own = [x.lower() for w in re.findall(r"[A-Z]{4,}", r["branch"].upper()) if not PLAIN.fullmatch(w) for x in SHORT.get(w, [w])]
        own += [NO_NAME[r["ifsc"]]] if r["ifsc"] in NO_NAME else []
        said = re.sub(r"[^a-z]", "", first.lower())
        right = any(w in said for w in own) or (r["branch"].upper().startswith("DISTRICT CO") and "ballia" in said)
        return "bank in the code" if names_owner and not right else "right bank" if right else "another bank"
    if set(norm(SPELL.get(r["bank"], r["bank"])).split()) <= a:
        return "right bank"
    return "bank in the code" if names_owner else "another bank"


def readme_rows(table):
    """The rows of the README's table: right answers of 40, before and after the change."""
    questions = {"lookup": "Which bank runs the branch?", "validate": "Is this a valid IFSC? If it is, name the bank."}
    for kind, seed, names in (("named", 20261228, "the small bank"), ("hidden", 20261230, "the larger bank")):
        for cond, question in questions.items():
            right = [[table[(kind, seed, model, cond, server)]["right bank"] for server in ("published server", "second copy")]
                     for model in ("claude-haiku-5-5", "claude-sonnet-5-6")]
            yield " | ".join([f"| {names}", question] + [f"{before}, then {after}" for before, after in right]) + " |"


if __name__ == "__main__":
    if sys.argv[1] in ("score", "check"):
        rows = [json.loads(x) for x in open(OUT)]
        table = collections.defaultdict(collections.Counter)
        for r in rows:
            table[(r.get("kind", "named"), r.get("seed", 20261227), r["model"], r["condition"], r.get("server") or ("-" if r["condition"] == "memory" else "published server"))][verdict(r)] += 1
        if sys.argv[1] == "check":
            readme = open(os.path.join(HERE, "../../README.md"), encoding="utf-8").read().splitlines()
            wrong = [row for row in readme_rows(table) if row not in readme]
            sys.exit("Not in the README's table:\n" + "\n".join(wrong) if wrong else 0)
        for k, v in sorted(table.items()):
            print(k, dict(v))
        sys.exit()
    model, cond, workers = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 8
    pool, rows = sample()
    print(len(pool), "codes in the pool,", len(rows), "drawn")
    with concurrent.futures.ThreadPoolExecutor(workers) as ex, open(OUT, "a") as f:
        for r in ex.map(lambda row: ask(model, cond, row), rows):
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
            f.flush()
    print("done", model, cond)
