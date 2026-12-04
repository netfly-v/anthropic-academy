"""Слепая копия партии для решателя: условия и варианты, без ключа и объяснений.

  python3 tools/trainer/qa/mkblind.py tools/trainer/bank/b01-*.json OUT.json [--shuffle] [--options-only]

--shuffle перемешивает варианты (буквы в слепом файле — новые) и пишет рядом OUT.map.json
{id: {новая буква: каноническая}}, чтобы сопоставить ответы решателя с ключом (score.py).
--options-only убирает условие: проверка «только варианты» (qa/OPTIONS-ONLY.md) — угадывается ли ключ по самим вариантам.
"""
import json
import random
import sys

args = [a for a in sys.argv[1:] if not a.startswith("--")]
src, out = args[0], args[1]
shuffle = "--shuffle" in sys.argv
options_only = "--options-only" in sys.argv
qs = json.load(open(src))["questions"]
blind, mapping = [], {}
for q in qs:
    letters = list(q["options"])
    order = letters[:]
    if shuffle:
        random.shuffle(order)
    new = {letters[i]: q["options"][c] for i, c in enumerate(order)}
    mapping[q["id"]] = {letters[i]: c for i, c in enumerate(order)}
    item = {"id": q["id"], "select": q["select"], "options": new}
    if not options_only:
        item["stem"] = q["stem"]
    blind.append(item)
json.dump({"questions": blind}, open(out, "w"), ensure_ascii=False, indent=1)
json.dump(mapping, open(out.replace(".json", ".map.json"), "w"), indent=1)
print(f"{out}: {len(blind)} questions")
