# Writing questions for the CCAR-F trainer

Binding rules for subagents that write trainer questions. The owner failed CCAR-F attempt 1 (598/720) after
practising on a third-party bank whose questions he had memorised by wording. Every question here must be NEW,
exam-level, and test architectural judgement — "the right level of solution" — not recall of wording.

## Inputs

- Exam guide (private, never quote it, never commit it): `.study/ccar-f-exam-guide.txt` — domains, task statements
  with "Knowledge of / Skills in" bullets, the 6 scenarios, and 12 official sample questions (the style reference).
- Objective codes O1–O29 (owner's score report): `tools/trainer/meta.json`. Task statement titles: `tools/site/ccarf-map.json`.
- Style and difficulty measurements of third-party trainers: `tools/trainer/style-research.md` (numbers only).
- Live docs — the ONLY source for facts and keys: https://code.claude.com/docs/en/ (memory, settings, permissions,
  hooks, hooks-guide, mcp, skills, slash-commands, sub-agents, headless, common-workflows, iam) and
  https://platform.claude.com/docs/en/ (Messages API, stop_reason, tool use, tool_choice, structured outputs,
  Message Batches, prompt caching, Agent SDK). Fetch the page, read it, cite the URL in `sources`. Never write a key
  from memory.
- Site pages for terms and the owner's vocabulary: `ccar-f/lessons/*.html` (docs-based notes per exam topic).
- The tutor's notes on the owner's weak spots and typical traps (public pages):
  https://interview-hub.jobs-radar.workers.dev/ai/ccar-f-review and the domain pages `ccar-f-d1-agentic`,
  `ccar-f-d2-tools`, `ccar-f-d3-claude-code`, `ccar-f-d4-prompting`, `ccar-f-d5-context` on the same site.

Never copy or closely paraphrase a question from any third-party trainer (CertSafari, CyberSkill,
claudecertificationguide…) or from the guide's samples. Write every scenario from scratch.

## What a question tests

1. Architectural judgement: which mechanism, which scope, which first step, what causes the symptom, what is the
   proportionate fix. The answer follows from understanding why a mechanism exists, not from remembering a flag.
2. Small facts only where the guide itself requires them (scopes and file locations, `stop_reason` values,
   `tool_choice` modes, hook events, `-p`, `.mcp.json`, `.claude/rules/` with `paths`). Even then, wrap the fact in a
   decision ("a teammate does not get X — why / where should it live"), not "what is the name of".
3. Where the guide and today's docs differ in detail, build the question on what both agree on. Do not hinge a key on
   behaviour introduced or changed recently, on version numbers, or on undocumented defaults.
4. One decisive constraint in the stem (who must get it, when it must apply, whether it must be guaranteed, how
   often it is reused). The key is the only option that satisfies it; each distractor fails it for a nameable reason.

## Form

- Stem 50–110 words: a short production scenario (team, repo, symptom, constraint), then one clear question
  ("Which change…", "What is the most likely cause…", "Where should…", "What is the most effective first step…").
  A stem may carry a scenario label implicitly through its content; do not write "Scenario:" in it.
- Single choice: exactly 4 options A–D. Multi ("Choose two."/"Choose three."): 5 options A–E, `select` = N, the stem
  ends with "(Choose two.)". About 15–20% of a batch is multi.
- Options: same grammatical form, close length (each within ±25% of the question's mean character length), no
  "all of the above", no "always/never", no option that is absurd or obviously off-topic.
- The key must not give itself away: it is not the only option that repeats a distinctive stem word; it is the
  longest option in at most 30% of a batch (and not ~0% either, about 20–30%); the shortest about as often as chance.
- Keys spread evenly over A–D across the batch (plan the letters before writing).
- Every distractor is plausible to a half-prepared candidate and embodies a NAMED trap. Use the owner's trap list
  and add D-specific ones:
  - «просьба в промпте вместо механизма (prompt instruction instead of mechanism)»
  - «уверенность модели без калибровки (uncalibrated self-confidence)»
  - «общая цифра вместо сегмента (aggregate metric instead of segment)»
  - «остановиться вместо направить (stop instead of redirect)»
  - «@import как волшебное решение (@import as a cure-all)»
  - «самопроверка автором (self-review bias)»
  - «повтор без изменений (retry without change)»
  - «механизм, которого нет в условии (mechanism the scenario does not have)»
  - «изменение только в подаче (presentation-only change)»
  - «не та область действия (wrong scope)», «личное вместо общего (personal instead of shared)»,
    «всегда загружено вместо по требованию (always-loaded instead of on-demand)» and the reverse,
    «инфраструктура раньше первого шага (over-engineering before the first step)»,
    «решает другую проблему (solves a different problem)».
- Mix the "level" of distractors: one that is a weaker version of the right idea (prompt vs mechanism), one that is
  the right tool at the wrong scope/stage, one over-engineered, one that solves a neighbouring problem.
- Avoid the patterns that made the old bank guessable: the key being the most detailed/hedged option, the key being
  the only one that names the constraint, distractors that are visibly wrong once read carefully.

## Difficulty

"As on the exam": not obvious, solvable by a prepared candidate. Target: a blind solver with docs access gets
60–85% of a batch. `difficulty`: 1 = straightforward for a prepared candidate, 2 = needs the mechanism's purpose,
3 = two options look right until the decisive constraint is weighed. Aim for mostly 2–3.

## Fields (one JSON object per question)

```json
{
  "id": "q0001",                 // assigned range; never reuse an id
  "v": 1,                        // bump when the meaning changes (new key, new scenario); typo fixes keep v
  "domain": "D3",                // D1–D5
  "ts": "3.1",                   // task statement 1.1–5.6
  "objective": "O15",            // code from meta.json
  "scenario": "codegen",         // support | codegen | research | devprod | ci | extraction
  "select": 1,                   // 1, or N for "Choose N"
  "difficulty": 2,
  "stem": "…",
  "options": {"A": "…", "B": "…", "C": "…", "D": "…"},
  "key": ["C"],
  "why": {"A": "Why A is wrong (or right), in 1–3 sentences: the mechanism, not a restatement.", "B": "…", "C": "…", "D": "…"},
  "traps": {"A": "«остановиться вместо направить (stop instead of redirect)»", "B": "…", "D": "…"},
  "rule_ru": "Одно правило по-русски, которое переносится на новые вопросы; английский термин экзамена в скобках.",
  "trap": "главная ловушка вопроса — название из traps",
  "sources": ["https://code.claude.com/docs/en/memory"],
  "created": "2026-12-04",
  "updated": "2026-12-04"
}
```

Options are shuffled on every display, so `why`, `traps` and `rule_ru` never refer to an option by letter; each
`why` entry explains its own option. `traps` has an entry for every wrong option (not for the key). `why` covers every option. `stem_ru`, `options_ru`,
`why_ru` are added later by a separate translator — do not write them. `rule_ru` and `traps` are written by the author
in Russian with the English exam term in parentheses (e.g. «предвзятость самопроверки (self-review bias)»).

## Self-check before handing in

For each question: re-read the cited doc page and confirm the key; try to defend every distractor for one minute — if
one is defensible, rewrite the stem constraint or the option; count words in the stem; check option lengths; after the
batch, tally key letters, key-longest share and multi share and fix the outliers.

## Calibration (from `tools/trainer/style-research.md`, 2026-12-04)

- Distractor mix per batch: at least 45% "works but worse / disproportionate" (over-engineering, prompt instead of
  mechanism, retry without change, act before investigating, opposite extreme, wrong stage, more resources,
  uncalibrated confidence, hand it to a human); 25–30% "misses the target" (partial fix, different problem, wrong
  component, stop instead of redirect, hide the error, presentation-only, self-review, aggregate instead of segment);
  at most 20–25% "factually wrong" (a real neighbouring feature ~10%; a non-existent feature ≤5% and only in fact
  questions; a false claim about product behaviour ≤5% — that is what makes a bank memorisable).
- Recipe: three distractors from three different classes — a weakened version of the key; a heavier solution than
  the question asks for; the right mechanism at the wrong scope/stage or an answer to a neighbouring problem. In
  "what is the cause" questions, distractors are components that, per the stem's data, work correctly.
- No minimal pairs: four options built on one template with one detail swapped — at most 15–20% of a batch.
- Paired questions against recognition: for each rule, write 2–3 scenarios where the same technique is right in one
  and wrong in another (few-shot, a narrow cross-role tool, batch vs sync, escalate vs resolve, self-reported
  confidence).
- Exact identifiers (file paths, flags, field names) in options in at most 35–40% of questions and never only in the
  key. Phrase options at the level of the principle where possible.
- Question type: judgement 65–70%, how-a-mechanism-works 15–20%, small fact ≤15% (mostly D2/D3). Action choice ≥75%,
  find-the-cause 10–15%, explain-behaviour ≤10%. The decisive constraint appears in every stem as data (a number, a
  log line, "must be guaranteed", a frequency), not only in the question sentence. No negative questions.
- `why` per option: 25–45 words — why this option does or does not meet the stem's constraint.
- Multi: mostly "(Choose two.)" with 5 options; "(Choose three.)" rarely and with 6 options (A–F).

## Hardening (after batch b02: a blind Haiku with no docs scored 23/23)

A batch that a small model solves perfectly without docs teaches recognition, not judgement. Rules:
- Do not name the key's category in the stem. Avoid stem phrases that map one-to-one to the key ("guarantee",
  "deterministic", "regardless of whether Claude remembers", "every time without exception", "only for me",
  "on demand"). Give the need as data — an incident, a frequency, an audit finding, who complained, what broke — and
  let the candidate infer which property is required.
- At most one "prompt instead of mechanism" distractor per question, and in about a third of the batch none at all:
  all four options are real mechanisms that differ in scope, timing, event, location or cost.
- In about a quarter of the batch the lighter option is the key (CLAUDE.md guidance, an inline note, an @-mention, a
  user-level file) and the heavier mechanism is the over-engineered distractor — "always pick the mechanism" must
  stop working as a heuristic.
- Prefer distractors that are right on the main axis but fail a secondary constraint stated in the stem: right
  mechanism at the wrong scope; right scope, wrong event; right event, wrong timing or matcher; correct but
  disproportionate for a first step.
- Never make an item harder by moving its key onto a doc detail the guide does not require (precedence and field
  merging of scopes, evaluation order of permission lists, exit-code contracts, parallel execution of hooks, which
  events accept a matcher). That trades judgement for trivia and dates the bank. Hardness comes from competing real
  options and data in the stem, not from obscure facts.
- Blind solvers are form and key detectors, not a difficulty meter. Experience from b01/b02 (2026-12-04): even Haiku
  without docs solved well-formed items at 100%, and pushing below that only produced trivia or ambiguity. What we
  require: no DISPUTE from the Fable solver, no FORM cue it can name, and the linter's overlap/odd-one-out/purpose-tail
  numbers near chance. Real difficulty is calibrated on the owner's first-attempt accuracy.
