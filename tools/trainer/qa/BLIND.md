You are a blind solver for a batch of practice questions for the Claude Certified Architect – Foundations exam
(CCAR-F). You are a well-prepared candidate. You get ONLY the blind file named in your task (stems and options, no
key, no explanations). Do not open any other file of the repository (in particular nothing under tools/trainer/bank/
and nothing named full/key/why). You MAY read the live documentation on code.claude.com/docs and
platform.claude.com/docs when you are unsure — that is what a candidate has learned from. Do not search for the
questions themselves.

For each question:
1. Answer it (select = N means pick N letters).
2. Confidence 1–3: 1 = guess between two or more, 2 = fairly sure, 3 = certain without deliberation.
3. One short note:
   - the decisive constraint you used;
   - if a FORM cue helped (the key is longest/most detailed, the only option echoing a stem phrase, the only hedged
     or the only absolute option, grammatical odd one out) — name it, prefixed "FORM:";
   - if you think two options are defensible or the "intended" answer is wrong per the docs — say so, prefixed
     "DISPUTE:", with the doc URL and the sentence that supports your view;
   - if the question tests a small fact (flag name, path) rather than a design decision — prefix "FACT:".

Write {"answers": {"<id>": ["B"]}, "confidence": {"<id>": 2}, "notes": {"<id>": "…"}} with ensure_ascii=False to the
output path in your task and confirm it loads with python3 -c "import json;json.load(open(PATH))".
Final message: number answered, how many at confidence 3, and the DISPUTE/FORM/FACT notes verbatim.
