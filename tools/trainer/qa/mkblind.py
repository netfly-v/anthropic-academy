"""Слепая копия партии для решателя: условия и варианты, без ключа и объяснений.

  python3 tools/trainer/qa/mkblind.py tools/trainer/bank/b01-*.json OUT.json [--shuffle]

--shuffle перемешивает варианты (буквы в слепом файле — новые) и пишет рядом OUT.map.json
{id: {новая буква: каноническая}}, чтобы сопоставить ответы решателя с ключом (score.py).
"""
import json
import random
import sys

src, out = sys.argv[1], sys.argv[2]
shuffle = "--shuffle" in sys.argv
qs = json.load(open(src))["questions"]
blind, mapping = [], {}
for q in qs:
    letters = list(q["options"])
    order = letters[:]
    if shuffle:
        random.shuffle(order)
    new = {letters[i]: q["options"][c] for i, c in enumerate(order)}
    mapping[q["id"]] = {letters[i]: c for i, c in enumerate(order)}
    blind.append({"id": q["id"], "select": q["select"], "stem": q["stem"], "options": new})
json.dump({"questions": blind}, open(out, "w"), ensure_ascii=False, indent=1)
json.dump(mapping, open(out.replace(".json", ".map.json"), "w"), indent=1)
print(f"{out}: {len(blind)} questions")
