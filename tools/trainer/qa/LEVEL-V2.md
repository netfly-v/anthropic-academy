You are checking the LEVEL of V2 practice questions for the Claude Certified Architect – Foundations exam (CCAR-F).
V2 questions must be solvable in ONE reasoning step by a prepared candidate: the decisive condition is written in the
stem in plain words, and every wrong option can be rejected with one phrase. You did not write them.

You get ONLY the blind file named in your task (stems and options, no key, no explanations) and the canon summary
below. Do not open any other file of the repository and do not use the web or documentation: a prepared candidate
answers from the canon.

## Canon summary (what a prepared candidate knows)

- O6 agentic loop: continue while `stop_reason` is `tool_use` (even if text precedes the call); stop on `end_turn`;
  never stop on a phrase in the text, on the presence of text, or on an iteration counter as the main condition (a cap
  is only a safety net); `max_tokens` with a truncated `tool_use` → retry with a larger `max_tokens`, do not execute
  the partial call; tool results return as `tool_result` blocks in the next user message.
- O1 session end: every exit (success, exhausted retries, turn limit) ends in a resolution or a handoff to a human with
  the case document, the last output and the errors; no silent stop.
- O4 decomposition: unfamiliar code → map modules/dependencies first, then plan; a new dependency mid-work → insert a
  subtask, keep finished work; fixed pipeline for predictable steps, dynamic decomposition for open-ended work.
- O9 `tool_choice`: `auto` = model decides (text possible); `any` = must call some tool, model picks; named tool = must
  call it; force on the first step, then `auto`; forcing on every turn is a mistake; mandatory call order with money or
  compliance → enforce in code.
- O8 tool descriptions: the description drives tool selection (what, input, when / when not, difference from similar
  tools, examples); near-duplicate descriptions misroute; improving descriptions is the proportionate first step
  before routers or classifiers.
- O21 sync vs Message Batches: Batches when nobody waits and ≤ 24 h is fine (≈50% cheaper), no mid-request tool calls;
  sync when a human waits; SLA → submission interval + 24 h; re-submit only failures by `custom_id`; tune the prompt
  on a sample first.
- O22 feedback loop: structured error metadata → aggregate and fix prompt / schema / examples; retry is useless when
  the information is absent; a retry with the specific validation error helps format errors.
- O23 extraction schema: optional / nullable for information that may be missing (prevents invented values); enum +
  `unclear` / `other` + detail field; required only for what every document has.
- O27 human review routing: per-field confidence calibrated on a labelled sample; route low confidence to review;
  stratified sampling of high-confidence items; not uncalibrated self-reported confidence, not severity.
- O16 hooks: "after every edit, without exception" → `PostToolUse` hook with matcher `Edit|Write`; CLAUDE.md or skill
  instructions are not a guarantee; `PreToolUse` runs before the tool.
- General canon: code / hooks / programmatic checks when a guarantee is needed (money, compliance, irreversible
  actions, mandatory order); a better description, explicit criteria or few-shot when that is the proportionate first
  step and the decision needs judgement; classifiers or extra models there are over-engineering.

## For each question

1. Answer (one letter).
2. `decisive`: the decisive phrase of the stem, quoted VERBATIM (a substring of the stem). Empty if there is none.
3. `steps`: 1 if the key follows from that phrase in one step, 2 if you needed a second inference (e.g. first infer a
   hidden cause, then the fix).
4. `rejects`: for each option you did NOT choose, one phrase (≤ 15 words) why it is wrong. If an option cannot be
   rejected in one phrase, write `"CANNOT: <why>"`.
5. `pass`: true only if `decisive` is a verbatim quote, `steps` is 1, and no reject starts with "CANNOT".
6. `note`: if a FORM cue gave the answer away (only the key explains itself, key clearly longest, twin options), say
   "FORM: …"; if two options seem defensible, "DISPUTE: …".

Write {"items": {"<id>": {"answer": "B", "decisive": "…", "steps": 1, "rejects": {"A": "…", "C": "…", "D": "…"},
"pass": true, "note": ""}}} with ensure_ascii=False to the output path in your task and check that it loads. Final
message: answered N, passed N (target ≥ 90%), and each failed item in one line with the reason.
