# Writing V2 questions for the CCAR-F trainer

V2 is a second bank over the same objectives and the same guide canon as V1, but at the level and in the form of the
exam and of CertSafari: a little easier than V1. V1 stays untouched as the control group.

Why (tutor, 2026-12-11): on first attempts the owner scored 55% in the trainer (V1), 62% on CertSafari and ~60% on the
exam of 2026-12-04. V1 is harder than the exam: "detective" stems (which one condition explains both symptoms, two
reasoning steps) and bare-artifact options (revision 2: "an option does not explain itself"). The owner: "I understand
the translation but not the link between the question and the answer" — mostly in D1 (O1, O4, O6), D4 (O21, O22, O23,
O27) and D2 (O8, O9).

This file lists only what differs from `WRITE-QUESTIONS.md`. Everything not named here is as in V1: the guide canon in
both directions, keys only on what the guide requires (no keys on doc details outside the guide), `kind` / `side`, all
fields, `why` for every option, `traps`, `rule_ru`, `sources` from live docs, single answer from four options A–D.
Never copy or closely paraphrase questions from third-party trainers or the guide's sample questions.

## Files and fields

- File: `tools/trainer/bank/v2-bNN-<topic>.json` (`{"batch": "v2-bNN", "title", "questions": [...]}`).
- Every question has `"set": "v2"` (do not confuse with `v`, the question's version). ids continue the shared
  numbering (q0346…), are assigned per batch in advance and are stable, as in V1.
- `difficulty`: 1 or 2. Never 3.

## Form targets (aggregate statistics of 444 CertSafari CCAR-F questions; no texts were seen or are needed)

- Stem: median 52 words (quartiles 45–60); 44% of stems are ≤ 50 words. Linter range: 30–80 words.
- Option: median 23 words (quartiles 20–27). V1's median is 11. Linter range: 15–30 words.
- Small spread of option lengths within a question: median (max − min) / mean ≈ 0.15; linter warns above ±25%.
- About a third of options carry an explicit "why / how it works" part (so that, to ensure, because, which…).
- 4 options, one answer; the key is the longest option in ~30% of a batch at most; key letters spread evenly over A–D.
- Typical endings: "What is the best fix?", "What is the most likely root cause?", "What should they do?",
  "Which approach fits?", "What should the team do first?".

## Rules

a) **One reasoning step.** The decisive condition is written in the stem directly, in plain words, as in the guide's
   samples: "must run after every edit, without exception", "results are needed by the next morning; latency does not
   matter", "the model returns text instead of calling the tool", "the same error pattern recurs in 30% of documents".
   V1's ban on naming the key's category in the stem is LIFTED: "guaranteed", "every time", "only for me" are fine
   when a real user would say them.
   Not allowed: "which single condition explains both symptoms", chains of two inferences, the decisive fact hidden in
   neutral context, a key resting on a subtlety outside the guide.

b) **Option = action + a short "why / how".** V1's "an option does not explain itself" rule and the linter checks
   "self-explaining" and "so-that tails" are LIFTED for V2 — but symmetrically: the key AND the distractors carry an
   explanation (a distractor's is plausible but wrong, or solves a different problem). Options are 15–30 words, of the
   same grammatical form. For "where does it live / which scope" questions a short artifact plus half a phrase of
   purpose is fine: "`.mcp.json` at the repository root, committed so every teammate gets the server".

c) **Distractors are clearly wrong to a prepared candidate.** Each is wrong for ONE reason that can be named in one
   phrase: solves a different problem; wrong stage / event / scope; over-engineered; a prompt where a guarantee is
   needed. At most one "almost right" distractor per question. Non-existent mechanisms: at most 1 per 6–8 questions.

d) **Difficulty 1–2.** Direct fact questions (kind `fact`, stem ≤ 50 words) are 30–45% of a batch where the objective
   has clean facts (`stop_reason`, `tool_choice`, Message Batches fields, `custom_id`, hook events…). Pure-judgement
   objectives (O1, O4) may have fewer.

e) **Pairs** "the same technique is right in one scenario and wrong in another" stay (1–2 per objective): they teach
   rather than confuse when the decisive condition is written plainly.

f) **`why`**: 2–3 sentences per option on the pattern "condition X → therefore Y; this option solves Z, not X".
   `rule_ru`: one transferable rule in Russian, with the English exam term in parentheses.

g) **Scenarios**: all six families across the bank; `extraction` ≥ 20% of the items for D4 objectives.

## Canon anchors for the first batches (what the owner confused — give them as direct questions and simple scenarios)

- **O6** (agentic loop, `stop_reason`): the loop continues on `tool_use` (even when text precedes the tool call) and
  exits on `end_turn`; not on a phrase like "TASK COMPLETE", not on the presence of text, not on an iteration counter
  as the main exit condition (a cap is a safety net). `max_tokens` with a truncated `tool_use` block → retry with a
  larger `max_tokens`; never execute the incomplete call. Tool results go back as `tool_result` blocks in the next user
  message.
- **O1** (every session ends in a resolution or an escalation): every exit — including exhausted retries and the turn
  limit — has an outcome: a resolution, or a handoff to a human with the case document, the last output and the errors.
  No silent end, no dead loop.
- **O4** (dynamic decomposition): unfamiliar code → first a map of modules and dependencies, then the plan; a new
  dependency discovered mid-work → insert a subtask and keep what is done (no restart from scratch); fixed pipelines
  for predictable steps, dynamic decomposition for open-ended ones.
- **O9** (`tool_choice` and call order): `auto` (model decides, text possible), `any` (must call some tool, model picks
  which), a named tool (must call that tool), forced first and then `auto` in the following requests; forcing a tool on
  every turn is a mistake (the loop can never finish). A mandatory order of calls with money or compliance at stake is
  enforced in code, not in the prompt.
- **O8** (tool descriptions): the description is the main input for tool selection — what the tool does, what input it
  expects, when to use it and when not, how it differs from similar tools, examples; near-duplicate descriptions cause
  misrouting; fix the description first (proportionate first step) before routers, classifiers or few-shot.
- **O21** (sync vs Message Batches): Batches when nobody waits and up to 24 h is acceptable (≈50% cheaper), with no
  tool calls needed mid-request; synchronous when a human waits or the answer is needed now. SLA → submission interval
  + up to 24 h of processing (e.g. submit every 4 h under a 30 h SLA). Re-submit only the failed items by `custom_id`.
  Tune the prompt on a sample before the large batch. No multi-turn tool calling inside one batch request.
- **O22** (feedback loop on model errors): structured error metadata (e.g. a `detected_pattern` field, the failing
  field, the rule broken) → aggregate it and improve the prompt / schema / examples; retrying is useless when the
  information is not in the document; validation-retry with the specific error helps for format errors.
- **O23** (extraction schema): optional / nullable fields for information a document may lack (so the model does not
  invent values); `enum` plus `"unclear"` / `"other"` with a free-text detail field; required only for what every
  document has.
- **O27** (routing to human review): per-field confidence calibrated on a labelled sample; route low-confidence fields
  or documents to review; verify with a stratified sample of high-confidence items too (aggregate accuracy hides weak
  segments); not the model's self-reported confidence without calibration, not severity instead of confidence.
- **O16** (PostToolUse hooks for code quality): "after every edit, without exception" → a `PostToolUse` hook with
  matcher `Edit|Write` running the formatter / linter / tests; an instruction in CLAUDE.md or a skill is guidance, not
  a guarantee; `PreToolUse` runs before the tool (blocking, validation of input), not after the edit.

## Self-check before handing in

For each question: (1) quote the decisive phrase of the stem — if you cannot, rewrite the stem; (2) name in one phrase
why each distractor is wrong — if you need two, simplify the distractor; (3) the key needs one step from that phrase;
(4) re-read the cited doc page and confirm the key; (5) the explanation part appears in the key and in distractors
alike. Then run `python3 tools/trainer/build.py --lint --draft <file>` and fix every problem and the V2 warnings
(stem 30–80 words, options 15–30 words, spread ±25%, "only the key explains itself", key-longest ≤ 30%, letters even,
direct ≥ 30%, difficulty ≤ 2).
