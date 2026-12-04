"""Счёт слепого решателя по партии.

  python3 tools/trainer/qa/score.py BATCH.json BLIND.map.json ANSWERS.json

ANSWERS.json — {"answers": {id: ["A"]}, "confidence": {id: 1-3}, "notes": {id: "..."}} от решателя.
Печатает долю верных и список промахов (с уверенностью решателя): цель партии — 60–85%.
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
print(f"blind solver: {right}/{n} = {right / n:.0%} (target 60–85%)")
high = [qid for qid in qs if conf.get(qid) == 3 and qid not in [m.split()[0] for m in miss]]
print(f"right with confidence 3: {len(high)}")
for m in miss:
    print("  MISS", m)
