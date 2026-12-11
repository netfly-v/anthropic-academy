"""Банк тренажёра CCAR-F: линтер и сборка trainer/js/bank.js.

  python3 tools/trainer/build.py                     # линтер всего банка + сборка trainer/js/bank.js
  python3 tools/trainer/build.py --lint FILE...      # только линтер указанных партий (статистика по каждой)
  python3 tools/trainer/build.py --lint --draft FILE # черновик: без проверки русских полей (до перевода)

Банк V1 (bNN-*.json, поле `set` по умолчанию "v1") и банк V2 (v2-bNN-*.json, `set`: "v2", WRITE-QUESTIONS-V2.md).
У V2 свой профиль формы: условие 30–80 слов, варианты 15–30 слов, пояснение в варианте разрешено, но симметрично
(«пояснение только у ключа» — предупреждение), difficulty ≤ 2. Профиль V1 не меняется.

Исходники — tools/trainer/bank/*.json ({"batch", "title", "questions": [...]}), поля — tools/trainer/README.md.
Ошибки (структура, поля, дубли id) печатаются в PROBLEMS и дают код 1; предупреждения формы (длина условия,
разброс длин вариантов) — в WARNINGS. Статистика партии: буквы ключей, «ключ самый длинный», «ключ самый
короткий» против случайного, доля «выберите N», эвристика «вариант, сильнее всего повторяющий условие».
"""

import argparse
import json
import pathlib
import re
import sys
from collections import Counter
from math import comb

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
BANK_DIR = HERE / "bank"
OUT = ROOT / "trainer" / "js" / "bank.js"

DOMAINS = ["D1", "D2", "D3", "D4", "D5"]
SOURCE_HOSTS = ("https://code.claude.com/", "https://platform.claude.com/", "https://docs.claude.com/",
                "https://modelcontextprotocol.io/", "https://www.anthropic.com/")
STEM_WORDS = (35, 90)
SHORT_STEM = 50          # «короткий прямой вопрос»: не длиннее, цель — не меньше 30% партии
# Вариант, объясняющий сам себя: придаточное о том, как работает механизм, или «личный/общий» вместо имени файла.
SELF_EXPLAIN = re.compile(r",? (which|that) (is|are|apply|applies|load|loads|run|runs|live|lives|belong|belongs|get|gets|stay|stays|travel|travels|reach|reaches|the organization|is stored|are stored)\b|\b(stored in|committed to|shared with|so that|ensuring|guaranteeing|which guarantees|which ensures)\b|\b(personal|shared|private)\b", re.I)
SPREAD = 0.25
KINDS = ("fact", "decision")
SIDES = ("code", "prompt", "other")
REQUIRE_KIND = True      # весь банк размечен kind/side (05.12.2026)
SETS = ("v1", "v2")
V2_STEM_WORDS = (30, 80)
V2_OPTION_WORDS = (15, 30)
# Часть варианта «зачем / как работает»: в V2 разрешена, но должна быть и у ключа, и у дистракторов.
PURPOSE = re.compile(r"\b(so that|so the|so every|so each|so it|so they|in order to|to ensure|to make sure|ensuring|because|since|which|that way|instead of)\b", re.I)
STOP = set("a an the and or of to in on for with is are be by as at it its this that these those so not no than "
           "from into which what when where who whom how why does do did can could should would will each both two one "
           "your you they their them team".split())


def load_meta():
    meta = json.loads((HERE / "meta.json").read_text())
    cmap = json.loads((ROOT / "tools/site/ccarf-map.json").read_text())
    meta["domains"] = [{"id": f"D{d['n']}", "title": d["title"], "weight": d["weight"]} for d in cmap["domains"]]
    meta["statements"] = [{"id": s["id"], "domain": "D" + s["id"].split(".")[0], "title": s["title"]}
                          for s in cmap["statements"]]
    return meta


def words(text):
    return {w for w in re.findall(r"[a-z0-9_.@/-]+", text.lower()) if w not in STOP and len(w) > 2}


def stem_words(stem):
    return len(re.sub(r"\(Choose \w+\.?\)", "", stem).split())


def set_of(q, path=None):
    """Банк вопроса: поле `set`, иначе по имени файла (v2-*.json → v2), иначе v1."""
    if q.get("set"):
        return q["set"]
    return "v2" if path is not None and path.name.startswith("v2-") else "v1"


def option_words(text):
    return len(text.split())


def lint_question(q, meta, draft, qset="v1"):
    errs, warns = [], []
    qid = q.get("id", "?")
    v2 = qset == "v2"
    need = ["id", "v", "domain", "ts", "objective", "scenario", "select", "difficulty", "stem", "options", "key",
            "why", "traps", "rule_ru", "trap", "sources", "created", "updated"]
    if not draft:
        need += ["stem_ru", "options_ru", "why_ru"]
    for f in need:
        if f not in q or q[f] in ("", None, [], {}):
            errs.append(f"{qid}: missing {f}")
    if errs:
        return errs, warns
    if not re.fullmatch(r"q\d{4}", qid):
        errs.append(f"{qid}: id must look like q0001")
    if not isinstance(q["v"], int) or q["v"] < 1:
        errs.append(f"{qid}: v must be an integer ≥ 1")
    ts_ids = {s["id"]: s["domain"] for s in meta["statements"]}
    obj = {o["id"]: o for o in meta["objectives"]}
    if q["domain"] not in DOMAINS:
        errs.append(f"{qid}: bad domain {q['domain']}")
    if q["ts"] not in ts_ids:
        errs.append(f"{qid}: bad ts {q['ts']}")
    elif ts_ids[q["ts"]] != q["domain"] and q["ts"] not in obj.get(q["objective"], {}).get("ts", []):
        errs.append(f"{qid}: ts {q['ts']} is not in {q['domain']} nor in the objective's ts list")
    if q["objective"] not in obj:
        errs.append(f"{qid}: unknown objective {q['objective']}")
    elif q["domain"] not in obj[q["objective"]]["domains"] and q["ts"] not in obj[q["objective"]]["ts"]:
        warns.append(f"{qid}: objective {q['objective']} is listed under {obj[q['objective']]['domains']}, not {q['domain']}")
    if q["scenario"] not in {s["id"] for s in meta["scenarios"]}:
        errs.append(f"{qid}: bad scenario {q['scenario']}")
    if q["difficulty"] not in (1, 2, 3):
        errs.append(f"{qid}: difficulty must be 1–3")
    elif v2 and q["difficulty"] == 3:
        errs.append(f"{qid}: V2 difficulty must be 1–2")
    # kind: fact — ключ держится на факте или конфигурации; decision — на архитектурном решении (side: code/prompt/other).
    if "kind" not in q:
        (errs if REQUIRE_KIND else warns).append(f"{qid}: missing kind (fact | decision)")
    elif q["kind"] not in KINDS:
        errs.append(f"{qid}: bad kind {q['kind']}")
    elif q["kind"] == "decision" and q.get("side") not in SIDES:
        errs.append(f"{qid}: decision needs side (code | prompt | other)")
    elif q["kind"] == "fact" and "side" in q:
        errs.append(f"{qid}: side is only for decision questions")
    letters = list(q["options"])
    # Экзамен 04.12.2026: «выберите N» не было ни разу — в банке только один ответ из четырёх.
    if q["select"] != 1:
        errs.append(f"{qid}: select must be 1 (single answer only)")
    if letters != ["A", "B", "C", "D"]:
        errs.append(f"{qid}: options must be exactly A–D, got {''.join(letters)}")
    if len(q["key"]) != q["select"] or not set(q["key"]) <= set(letters) or len(set(q["key"])) != len(q["key"]):
        errs.append(f"{qid}: key {q['key']} does not match select={q['select']} / options")
    for field in ["why"] + ([] if draft else ["options_ru", "why_ru"]):
        if set(q[field]) != set(letters):
            errs.append(f"{qid}: {field} must cover {''.join(letters)}")
    wrong = set(letters) - set(q["key"])
    if set(q["traps"]) != wrong:
        errs.append(f"{qid}: traps must cover exactly the wrong options {''.join(sorted(wrong))}")
    if not any(q["trap"].strip("«» ") in t for t in q["traps"].values()):
        warns.append(f"{qid}: trap is not one of traps")
    for u in q["sources"]:
        if not u.startswith(SOURCE_HOSTS):
            errs.append(f"{qid}: source not on a docs host: {u}")
    for f in ("created", "updated"):
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", q[f]):
            errs.append(f"{qid}: {f} must be YYYY-MM-DD")
    n = stem_words(q["stem"])
    lo, hi = V2_STEM_WORDS if v2 else STEM_WORDS
    if not lo <= n <= hi:
        warns.append(f"{qid}: stem {n} words (target {lo}–{hi})")
    if v2:
        for k, v in q["options"].items():
            ow = option_words(v)
            if not V2_OPTION_WORDS[0] <= ow <= V2_OPTION_WORDS[1]:
                warns.append(f"{qid}{k}: option {ow} words (V2 target {V2_OPTION_WORDS[0]}–{V2_OPTION_WORDS[1]})")
        tail = {k: bool(PURPOSE.search(v)) for k, v in q["options"].items()}
        key_tail = any(tail[k] for k in q["key"])
        dis_tail = [k for k in tail if k not in q["key"] and tail[k]]
        if key_tail and not dis_tail:
            warns.append(f"{qid}: only the key explains itself (purpose/how part) — give distractors one too or drop it")
        elif not key_tail and len(dis_tail) == 3:
            warns.append(f"{qid}: every distractor explains itself but the key does not")
    lens = {k: len(v) for k, v in q["options"].items()}
    mean = sum(lens.values()) / len(lens)
    dev = max(abs(v - mean) / mean for v in lens.values())
    if dev > SPREAD:
        warns.append(f"{qid}: option length spread ±{dev:.0%} (target ±{SPREAD:.0%})")
    texts = list(q["why"].values()) + list(q["traps"].values()) + [q["rule_ru"]] + list(q.get("why_ru", {}).values())
    for t in texts:
        if re.search(r"\b(option|options|вариант[а-я]*)\s+[A-E]\b|\([A-E]\)", t, re.I):
            errs.append(f"{qid}: explanation refers to an option by letter (options are shuffled): {t[:60]}…")
            break
    for k, v in q["options"].items():
        m = None if v2 else SELF_EXPLAIN.search(v)
        if m:
            warns.append(f"{qid}{k}: option explains itself ({m.group(0).strip(', ')!r}) — name the artifact, explain in why")
        if re.search(r"\b(always|never)\b|all of the above|none of the above", v, re.I):
            warns.append(f"{qid}{k}: always/never/all-of-the-above in option")
    return errs, warns


def median(xs):
    xs = sorted(xs)
    m = len(xs) // 2
    return xs[m] if len(xs) % 2 else (xs[m - 1] + xs[m]) / 2


def batch_stats(qs, label, v2=False):
    n = len(qs)
    if not n:
        return
    letters = Counter(k for q in qs for k in q["key"])
    longest = shortest = echo = overlap = odd = 0
    tails = Counter()
    chance = 0.0
    for q in qs:
        lens = {k: len(v) for k, v in q["options"].items()}
        k = q["select"]
        if max(lens, key=lens.get) in q["key"]:
            longest += 1
        if sorted(sorted(lens, key=lens.get)[:k]) == sorted(q["key"]):
            shortest += 1
        chance += 1 / comb(len(lens), k)
        stem = words(q["stem"])
        picks = sorted(q["options"], key=lambda o: -len(words(q["options"][o]) & stem))[:k]
        if sorted(picks) == sorted(q["key"]):
            echo += 1
        # «Вариант-пересечение»: больше всего общих слов с остальными вариантами.
        ow = {o: words(v) for o, v in q["options"].items()}
        share = {o: sum(len(ow[o] & ow[x]) for x in ow if x != o) for o in ow}
        if sorted(sorted(share, key=lambda o: -share[o])[:k]) == sorted(q["key"]):
            overlap += 1
        # «Белая ворона» по первому слову: единственный вариант со своим первым словом.
        first = {o: v.split()[0].lower() for o, v in q["options"].items()}
        firsts = Counter(first.values())
        lone = [o for o in first if firsts[first[o]] == 1]
        if len(lone) == 1 and lone[0] in q["key"] and len(firsts) == 2:
            odd += 1
        for o, v in q["options"].items():
            if re.search(r"\b(so that|in order to|to ensure|which ensures)\b", v, re.I):
                tails["key" if o in q["key"] else "distractor"] += 1
    short = sum(stem_words(q["stem"]) <= SHORT_STEM for q in qs)
    selfexp = sum(any(SELF_EXPLAIN.search(v) for v in q["options"].values()) for q in qs)
    sw = [stem_words(q["stem"]) for q in qs]
    print(f"== {label}: {n} questions")
    print(f"   short direct stems (≤ {SHORT_STEM} words): {short}/{n} ({short / n:.0%}; target ≥ 30%)")
    print(f"   questions with a self-explaining option: {selfexp}/{n} (target 0)")
    print("   key letters: " + ", ".join(f"{k}={letters[k]}" for k in "ABCDEF" if letters[k] or k in "ABCD"))
    print(f"   key is longest: {longest}/{n} ({longest / n:.0%}; target 20–30%)")
    print(f"   key is shortest: {shortest}/{n} ({shortest / n:.0%}; chance ≈ {chance / n:.0%})")
    print(f"   stem-echo heuristic right: {echo}/{n} ({echo / n:.0%})")
    print(f"   overlap heuristic right: {overlap}/{n} ({overlap / n:.0%}; keep near chance ≈ 25%)")
    print(f"   key is the lone first word (others share one): {odd}/{n}")
    print(f"   purpose tails (so that / in order to / to ensure): key {tails['key']}, distractors {tails['distractor']}"
          " — if all on one side, it is a cue")
    print(f"   stem words: mean {sum(sw) / n:.0f}, min {min(sw)}, max {max(sw)}")
    if v2:
        ow = [option_words(v) for q in qs for v in q["options"].values()]
        spreads = []
        for q in qs:
            w = [option_words(v) for v in q["options"].values()]
            spreads.append((max(w) - min(w)) / (sum(w) / len(w)))
        tailed = sum(bool(PURPOSE.search(v)) for q in qs for v in q["options"].values())
        direct = sum(q.get("kind") == "fact" and stem_words(q["stem"]) <= SHORT_STEM for q in qs)
        diff = Counter(q["difficulty"] for q in qs)
        print(f"   V2 profile: stem words median {median(sw):g} (CertSafari 52, IQR 45–60); option words median {median(ow):g}"
              f" (CertSafari 23, IQR 20–27); option spread (max−min)/mean median {median(spreads):.2f} (≈ 0.15)")
        print(f"   V2 profile: options with a purpose/how part {tailed}/{len(ow)} ({tailed / len(ow):.0%}; ≈ 1/3);"
              f" direct fact items (kind fact, ≤ {SHORT_STEM} words) {direct}/{n} ({direct / n:.0%}; target 30–45%);"
              f" difficulty " + ", ".join(f"{d}={diff[d]}" for d in sorted(diff)))
    dec = [q for q in qs if q.get("kind") == "decision"]
    if any("kind" in q for q in qs):
        dl = sum(max(q["options"], key=lambda o: len(q["options"][o])) in q["key"] for q in dec)
        sides = Counter(q.get("side") for q in dec)
        print(f"   kind: fact {sum(q.get('kind') == 'fact' for q in qs)}, decision {len(dec)}"
              f" (code {sides['code']}, prompt {sides['prompt']}, other {sides['other']})"
              + (f"; decision key is longest {dl}/{len(dec)} ({dl / len(dec):.0%}; target ≤ 30%)" if dec else ""))
    print("   by objective: " + ", ".join(f"{o}={c}" for o, c in sorted(Counter(q['objective'] for q in qs).items(),
                                                                         key=lambda x: int(x[0][1:]))))


def side_table(qs):
    """Баланс «код / промпт» в вопросах-решениях по целям: канон гайда идёт в обе стороны."""
    dec = [q for q in qs if q.get("kind") == "decision"]
    if not dec:
        return
    by = {}
    for q in dec:
        by.setdefault(q["objective"], Counter())[q["side"]] += 1
    print("   decision side by objective (code/prompt/other): " + ", ".join(
        f"{o}={c['code']}/{c['prompt']}/{c['other']}" for o, c in sorted(by.items(), key=lambda x: int(x[0][1:]))))


def load_batches(paths):
    out = []
    for p in paths:
        data = json.loads(pathlib.Path(p).read_text())
        out.append((pathlib.Path(p), data))
    return out


def lint(batches, meta, draft):
    problems, warnings = [], []
    ids = Counter()
    for path, data in batches:
        qs = data["questions"]
        for q in qs:
            qset = set_of(q, path)
            q["set"] = qset
            e, w = lint_question(q, meta, draft, qset)
            if qset not in SETS:
                e.append(f"{q.get('id')}: bad set {qset} (v1 | v2)")
            elif (qset == "v2") != path.name.startswith("v2-"):
                e.append(f"{q.get('id')}: set {qset} does not match file {path.name} (V2 lives in v2-*.json)")
            problems += [f"{path.name}: {x}" for x in e]
            warnings += [f"{path.name}: {x}" for x in w]
            ids[q.get("id")] += 1
        batch_stats(qs, f"{path.name} ({data.get('title', '')})", v2=path.name.startswith("v2-"))
    problems += [f"duplicate id {i} ({c}×)" for i, c in ids.items() if c > 1]
    all_qs = [q for _, d in batches for q in d["questions"]]
    if len(batches) > 1:
        for qset in SETS:
            part = [q for q in all_qs if q["set"] == qset]
            if part and len(part) < len(all_qs):
                batch_stats(part, f"ALL {qset.upper()}", v2=qset == "v2")
                side_table(part)
        batch_stats(all_qs, "ALL")
        side_table(all_qs)
    print(f"\nWARNINGS ({len(warnings)}):" + ("".join(f"\n  {w}" for w in warnings) if warnings else " none"))
    print(f"PROBLEMS ({len(problems)}):" + ("".join(f"\n  {p}" for p in problems) if problems else " none"))
    return not problems, all_qs


def build(qs, meta):
    keep = ["id", "v", "set", "domain", "ts", "objective", "scenario", "select", "difficulty", "stem", "options", "key",
            "why", "traps", "rule_ru", "trap", "sources", "stem_ru", "options_ru", "why_ru", "created", "updated"]
    bank = {
        "built": max(q["updated"] for q in qs),
        "domains": meta["domains"],
        "statements": meta["statements"],
        "scenarios": meta["scenarios"],
        "objectives": meta["objectives"],
        "weakThreshold": meta["weak_threshold"],
        "questions": [{k: q[k] for k in keep} for q in sorted(qs, key=lambda q: q["id"])],
    }
    text = ("// Собрано tools/trainer/build.py из tools/trainer/bank/*.json — руками не править.\n"
            "window.CCARF_TRAINER = " + json.dumps(bank, ensure_ascii=False, separators=(",", ":")) + ";\n")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    old = OUT.read_text() if OUT.exists() else ""
    if old != text:
        OUT.write_text(text)
    print(f"\n{OUT.relative_to(ROOT)}: {len(qs)} questions" + (" (unchanged)" if old == text else ""))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--lint", action="store_true", help="only lint, do not build")
    ap.add_argument("--draft", action="store_true", help="skip Russian translation fields")
    ap.add_argument("files", nargs="*")
    args = ap.parse_args()
    meta = load_meta()
    paths = args.files or sorted(BANK_DIR.glob("*.json"))
    ok, qs = lint(load_batches(paths), meta, args.draft)
    if not ok:
        sys.exit(1)
    if not args.lint:
        if args.files or args.draft:
            sys.exit("build uses the whole bank: run without files and without --draft")
        build(qs, meta)


if __name__ == "__main__":
    main()
