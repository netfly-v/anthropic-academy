"""Счёт проверки «уровень V2» (qa/LEVEL-V2.md).

  python3 tools/trainer/qa/level.py BATCH.json BLIND.map.json LEVEL.json

LEVEL.json — {"items": {id: {"answer", "decisive", "steps", "rejects", "pass", "note"}}} от решателя.
Вопрос проходит, если решатель выбрал ключ, решающая фраза — дословная цитата из условия, шаг один и каждый
дистрактор отвергнут одной фразой. Цель — не меньше 90% партии без правки.
"""
import json
import sys

qs = {q["id"]: q for q in json.load(open(sys.argv[1]))["questions"]}
mp = json.load(open(sys.argv[2]))
items = json.load(open(sys.argv[3]))["items"]
fails = []
for qid, q in qs.items():
    r = items.get(qid)
    if not r:
        fails.append(f"{qid}: no answer")
        continue
    why = []
    if mp[qid].get(r.get("answer")) not in q["key"]:
        why.append(f"picked {mp[qid].get(r.get('answer'))} key {q['key'][0]}")
    if not r.get("decisive") or r["decisive"] not in q["stem"]:
        why.append("decisive phrase is not a verbatim quote")
    if r.get("steps") != 1:
        why.append(f"steps {r.get('steps')}")
    bad = [k for k, v in (r.get("rejects") or {}).items() if str(v).startswith("CANNOT")]
    if bad:
        why.append("cannot reject in one phrase: " + "; ".join(r["rejects"][k] for k in bad))
    if why:
        fails.append(f"{qid} {q['objective']}: " + " | ".join(why) + (f" | {r['note']}" if r.get("note") else ""))
n = len(qs)
print(f"level V2: passed {n - len(fails)}/{n} = {(n - len(fails)) / n:.0%} (target ≥ 90%)")
for f in fails:
    print("  FAIL", f)
