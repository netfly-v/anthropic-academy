"""Вливает перевод (stem_ru, options_ru, why_ru) в партию банка.

  python3 tools/trainer/qa/merge_ru.py tools/trainer/bank/b01-*.json RU.json

RU.json — {id: {"stem_ru", "options_ru", "why_ru"}} от переводчика (tools/trainer/qa/TRANSLATE.md).
Проверяет, что id и буквы совпадают; переписывает партию с отступом 1, порядок полей сохраняется.
"""
import json
import sys

path, ru_path = sys.argv[1], sys.argv[2]
data = json.load(open(path))
ru = json.load(open(ru_path))
ids = {q["id"] for q in data["questions"]}
assert set(ru) == ids, f"ids differ: missing {sorted(ids - set(ru))}, extra {sorted(set(ru) - ids)}"
for q in data["questions"]:
    r = ru[q["id"]]
    for f in ("options_ru", "why_ru"):
        assert set(r[f]) == set(q["options"]), f"{q['id']}: {f} letters differ"
    q["stem_ru"], q["options_ru"], q["why_ru"] = r["stem_ru"], r["options_ru"], r["why_ru"]
open(path, "w").write(json.dumps(data, ensure_ascii=False, indent=1) + "\n")
print(f"{path}: merged {len(ru)} translations")
