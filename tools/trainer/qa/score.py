"""Счёт слепого решателя по партии.

  python3 tools/trainer/qa/score.py BATCH.json BLIND.map.json ANSWERS.json

ANSWERS.json — {"answers": {id: ["A"]}, "confidence": {id: 1-3}, "notes": {id: "..."}} от решателя.
Печатает долю верных и список промахов (с уверенностью решателя). Для проверки «только варианты» (--options-only)
предел — 35% партии; обычный слепой решатель — детектор спорных ключей, не измеритель сложности.
"""
import json
import sys

qs = {q["id"]: q for q in json.load(open(sys.argv[1]))["questions"]}
mp = json.load(open(sys.argv[2]))
ans = json.load(open(sys.argv[3]))
conf = ans.get("confidence", {})
right, miss = 0, []
for qid, q in qs.items():
    picked = sorted(mp[qid][x] for x in ans["answers"].get(qid, []))
    if picked == sorted(q["key"]):
        right += 1
    else:
        miss.append(f"{qid} {q['objective']}: picked {picked} key {q['key']} conf {conf.get(qid, '?')}")
n = len(qs)
print(f"solver: {right}/{n} = {right / n:.0%} (options-only check: at most 35%)")
missed = [m.split()[0] for m in miss]
for c in (3, 2):
    hit = [qid for qid in qs if conf.get(qid) == c and qid not in missed]
    print(f"right with confidence {c}: {len(hit)}" + (f"  [{', '.join(hit)}]" if c >= 2 and hit else ""))
for m in miss:
    print("  MISS", m)
