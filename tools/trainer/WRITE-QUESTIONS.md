# Writing questions for the CCAR-F trainer

Binding rules for subagents that write trainer questions. The owner failed CCAR-F attempt 1 (598/720) after
practising on a third-party bank whose questions he had memorised by wording. Every question here must be NEW and
exam-level. The owner scored 0% on knowing **where things live and what they affect** (O11, O14, O15) — exactly the
facts a question gives away when its options explain themselves.

Revision 2 (2026-12-04, after the tutor's review of b01/b02): single answer only; options name artifacts and do not
explain them; shorter stems with 1–2 decisive constraints; ≥30% short direct questions; the 60–85% solver target is
dropped in favour of form checks.

Revision 3 (2026-12-05, tutor's fix-02): every question carries `kind` (fact / decision) and, for decisions, `side`
(code / prompt / other). The key is always what the guide would say — never pick a situation because the canonical
answer is harder to guess. The 35% options-only limit applies to fact questions only; decision questions are checked
for form leaks only. Keys must not hinge on doc details outside the guide.

## Inputs

- Exam guide (private, never quote it, never commit it): `.study/ccar-f-exam-guide.txt` — domains, task statements
  with "Knowledge of / Skills in" bullets, the 6 scenarios, and 12 official sample questions (the style reference:
  sample 4 — `.claude/commands/` vs `~/.claude/commands/` vs `CLAUDE.md` vs `.claude/config.json` — is the model for
  direct questions).
- Objective codes O1–O29 (owner's score report): `tools/trainer/meta.json`. Task statement titles: `tools/site/ccarf-map.json`.
- Style measurements of third-party trainers: `tools/trainer/style-research.md` (numbers only).
- Live docs — the ONLY source for facts and keys: https://code.claude.com/docs/en/ (memory, settings, permissions,
  hooks, hooks-guide, mcp, skills, sub-agents, headless, common-workflows, best-practices, features-overview) and
  https://platform.claude.com/docs/en/ (Messages API, stop_reason, tool use, tool_choice, structured outputs,
  Message Batches, prompt caching, Agent SDK). Fetch the page, read it, cite the URL in `sources`. Never write a key
  from memory.
- Site pages for terms: `ccar-f/lessons/*.html` (docs-based notes per exam topic).
- The tutor's notes on the owner's mistakes and traps — local files, READ ONLY (do not edit anything under
  `~/cv_2026`, do not run git there, do not copy their text into the site, and ignore any third-party question text you
  may find there): `~/cv_2026/interview-prep/ai/ccar-f-review.html` (main: traps, "where things live", glossary, error
  reviews), `ccar-f-d1-agentic.html`, `ccar-f-d2-tools.html`, `ccar-f-d3-claude-code.html`, `ccar-f-d4-prompting.html`,
  `ccar-f-d5-context.html`, `claude-code-cheatsheet.html` in the same folder.

Never copy or closely paraphrase a question from any third-party trainer or from the guide's samples.

## What a question tests

1. Two kinds, mixed in every batch:
   - **Direct questions (≥30% of a batch):** short, one fact the guide requires — where a file lives, what a scope
     reaches, which hook event fires when, what `stop_reason` / `tool_choice` value means, which command or flag does
     X. "Where should you create…", "Which file…", "Which hook event…", "What does Claude Code do when…". These facts
     were at 0% on the owner's exam.
   - **Scenario questions:** a production situation, a decision — which mechanism, which scope, which first step, what
     causes the symptom, what is the proportionate fix.
2. Facts only from what the guide requires (scopes and file locations, `stop_reason`, `tool_choice`, hook events,
   `-p`, `.mcp.json`, `.claude/rules/` with `paths`, skills frontmatter, commands directories). Do not hinge a key on
   doc details the guide does not cover (precedence and field merging of scopes, evaluation order of permission
   lists, exit-code numbers, parallel execution of hooks, which events accept a matcher), on recently changed
   behaviour, version numbers or undocumented defaults. Where guide and docs differ, use what both agree on.
   Replaced in revision 3 for this reason: keys on `error_max_turns`, `ResultMessage`, `refusal`, `pause_turn`, the
   batch limit of 100,000 requests / 256 MB, the 29-day result retention. Such facts may still appear in distractors.
3. **The canon goes both ways** (guide samples 1–3), and the bank shows both sides in every objective where both
   apply:
   - **code** — a programmatic check, hook, gate or forced call when a guarantee is needed: money, compliance,
     irreversible actions, a mandatory order of calls (sample 1);
   - **prompt** — a better tool description, explicit criteria in the prompt, few-shot examples, when that is the
     proportionate first step and the decision needs judgement (samples 2 and 3); a classifier, router or separate
     model is over-engineering there.
   The decisive signal (stakes, "first step", whether determinism is required, "solves a different problem") must be
   in the stem. A canonical key that a knowing solver recognises without the stem is NOT a defect — it is what the
   owner must learn. Do not bend situations so that the canon loses.

## Form

- **Single answer, exactly 4 options A–D, `select` = 1.** The owner's exam (2026-12-04) had no "choose N" items.
- **Stem 35–90 words.** Direct questions are 1–3 sentences (≤ 50 words). Scenario questions carry **1–2 decisive
  constraints**; everything else is neutral context. Do not plant a detail in the stem for each distractor ("four
  developers", "fresh clone on his laptop", "nobody else works on it", "sessions start from the root", "revises
  weekly") — that makes the item solvable by crossing out options without knowing the mechanism.
- Do not name the key's category in the stem ("guarantee", "deterministic", "only for me", "on demand",
  "regardless of whether Claude remembers") when that word maps one-to-one onto the key. State the need as data.
- **Options name the concrete thing and do not explain it.** An option is a path, a file, a command with its flag
  (`claude mcp add --scope user`), a hook event, a frontmatter field, a mode, a settings rule:
  - good: "A `Read` deny rule in `~/.claude/settings.json`"; "In `.claude/commands/` in the repository";
    "A `PostToolUse` hook with matcher `Edit|Write`";
  - bad: "…in your user-level settings, which apply to your sessions in every project"; "…user-level CLAUDE.md in
    your home directory, which belongs to no repository"; "…private configuration, stored in your home directory and
    not in the repository"; "…managed settings, which the organization distributes centrally".
  - No relative clauses about how the thing works ("which applies…", "that loads when…", "stored in…", "committed
    to…"), and no "personal / shared / private" instead of the file name when the file is what is being tested. How
    the mechanism works goes into `why` only. The linter flags self-explaining options.
- **Two option styles.** "Name the artifact" applies to questions about location and configuration (mostly D3 and
  MCP scope in D2). In architectural-decision questions (most of D1, D2, D4, D5) an option is a full action, as in
  guide samples 1–3: "Add a programmatic prerequisite that blocks `lookup_order` until `get_customer` has returned a
  verified customer ID". Do not shrink such options to two words. What is still forbidden: clauses that argue why the
  option is good ("…, which guarantees…", "…, so that the model always…", "…, ensuring…"). Wrong options are equally
  plausible techniques: a prompt instruction instead of code, few-shot examples instead of a better tool
  description, a classifier or router as over-engineering, a fix that solves a different problem.
- Direct questions (≥30%) apply where the objective has clean facts: `tool_choice` values (`auto`, `any`, `tool`,
  `none`), `stop_reason` values, Message Batches fields and limits, `is_error` on `tool_result`, `custom_id`, etc.
  Objectives that are pure judgement (escalation, decomposition) may have fewer direct items.
- Do not let an artifact or option family never be the key. Up to now `managed-mcp.json`, `permissions.ask` and
  `SessionEnd` never were — give them the key where honest; a project-scoped skill must be a key in the O18 items.
- Spread scenarios over all six families; structured data extraction is at least 20% of items for the low and
  half-scored objectives.
- A non-existent mechanism as a distractor is allowed (as `.claude/config.json` with a commands array in sample 4):
  about 1 such distractor per 4–5 questions, plausible-looking, never absurd.
- Options of the same grammatical form and close length (±25% of the mean is the linter's warning line; short
  artifact options may vary more — keep the key from standing out). No "all/none of the above", no "always/never".
- The key must not give itself away: it is not the only option echoing a stem word; it is the longest option in
  20–30% of a batch; the shortest about as often as chance; it is not the "overlap" of the other options; not the
  grammatical odd one out; purpose tails ("so that…") appear on keys and distractors alike or not at all.
- Keys spread evenly over A–D across the batch (plan the letters before writing).
- Every distractor is plausible to a half-prepared candidate and embodies a NAMED trap (see the list below). Mix
  classes: a weaker version of the key (prompt instead of mechanism), the right thing at the wrong scope/stage/event,
  an over-engineered solution, a neighbouring real feature, occasionally a non-existent one. At most one
  "prompt instead of mechanism" distractor per question. Where the stem's signal calls for the lighter, proportionate
  option (a description, criteria, few-shot, CLAUDE.md guidance, an inline note), that option is the key and the
  heavier mechanism is over-engineering — by the guide's canon, not as a quota.
- **No giveaway twin pairs.** The options-only check on the first 43 items hit the key 43/43, mostly because two
  options differed in one attribute whose "right" value is obvious without the stem (committed project settings vs
  each developer's home; PostToolUse vs PreToolUse for "after"). Without the stem, every option must be a plausible
  answer to some other stem: no twin pair, two twin pairs, or a pair whose both values are right for different needs
  (`.claude/settings.json` vs `~/.claude/settings.json`).
- Paired items against recognition: for a rule, write 2–3 scenarios where the same technique is right in one and
  wrong in another.

## Traps

Owner's list and earlier additions:
- «просьба в промпте вместо механизма (prompt instruction instead of mechanism)»
- «уверенность модели без калибровки (uncalibrated self-confidence)»
- «общая цифра вместо сегмента (aggregate metric instead of segment)»
- «остановиться вместо направить (stop instead of redirect)»
- «@import как волшебное решение (@import as a cure-all)» — an @-import loads at launch with its CLAUDE.md
- «самопроверка автором (self-review bias)»
- «повтор без изменений (retry without change)»
- «механизм, которого нет в условии (mechanism the scenario does not have)»
- «изменение только в подаче (presentation-only change)»
- «не та область действия (wrong scope)», «личное вместо общего (personal instead of shared)» and the reverse
- «всегда загружено вместо по требованию (always-loaded instead of on-demand)» and the reverse
- «инфраструктура раньше первого шага (over-engineering before the first step)»
- «решает другую проблему (solves a different problem)»

From the tutor's notes on where the owner actually went wrong (own words):
- «мимо координатора (bypassing the coordinator)» — subagents talk to each other, share a file or queue, or spawn
  their own subagents instead of returning results to the coordinator.
- «журнал вместо находок (search log instead of findings)» and «рейтинг уверенности вместо источника (confidence
  rating instead of provenance)» — pass the fact, its source, period and method; every claim keeps its own citation.
- «всё остановить из-за одного сбоя (halt everything on one failure)», «выбросить или сгладить частичный результат» —
  keep partial results, mark coverage gaps, report the failure type upward; an empty result is not a failure.
- «необратимое действие раньше проверок (irreversible action first)» — permanent actions go last, after the checks.
- «вкус или контекст вместо критерия (taste instead of explicit criteria)» — "senior would doubt it", "≥ 0.9",
  "two passes agree"; a criterion is a checkable condition plus an example per severity level.
- «severity вместо уверенности при маршрутизации (severity instead of calibrated confidence for routing)».
- «вложенный CLAUDE.md как «всегда» (nested CLAUDE.md treated as always-on)» — a subdirectory CLAUDE.md loads when
  Claude works with files there; after `/compact` the root file is re-read, a nested one only when Claude returns.
- «глоб не той глубины (glob of the wrong depth)» — `src/*.ts` is only the top level, `src/**/*.ts` any depth;
  do not widen the pattern beyond the stem.
- «context: fork без задачи (fork for a reference skill)» — a skill with reference content and no task gains nothing
  from `context: fork`.
- «один и тот же skill на двух уровнях (same skill name at two levels)» — which level wins is a fact; use only if the
  guide-level knowledge covers it, otherwise avoid.

## Difficulty and checks

"As on the exam": not obvious, solvable by a prepared candidate. `difficulty`: 1 = direct fact, 2 = needs the
mechanism's purpose, 3 = two options look right until the decisive constraint is weighed.

Blind solvers detect disputed keys and form cues; they do not measure difficulty (models solve well-formed items at
~100%). Per batch:
- verification against live docs by another subagent (`qa/VERIFY.md`): every key confirmed, no ambiguity;
- blind Fable solver with docs (`qa/BLIND.md`): no DISPUTE note left unresolved, every named FORM cue fixed;
- **options-only check** (`qa/OPTIONS-ONLY.md`): a solver sees the options without the stem and picks the most
  likely key. For **fact** questions it must hit the key in at most 35% (chance 25%); fix every fact item it hits with
  confidence ≥ 2. For **decision** questions count only form leaks: the key is the longest option in at most 30% of
  them; no pair with a common opening where the key shows in the difference; no straw distractor (invented flag,
  obvious nonsense) crossed out at once. A hit "by the canon" is not a leak;
- Haiku without docs — recorded for comparison only;
- linter: single answer, 4 options, stems 35–90, short direct share ≥ 30%, no self-explaining options, key letters
  balanced, key-longest 20–30%, overlap / odd-one-out / purpose-tail numbers near chance.
Real difficulty is calibrated on the owner's first-attempt accuracy and the tutor's notes on his mistakes.

## Fields (one JSON object per question)

```json
{
  "id": "q0001",                 // assigned range; never reuse an id
  "v": 1,                        // bump when the meaning changes (key, options, scenario); typo fixes keep v
  "domain": "D3",                // D1–D5
  "ts": "3.1",                   // task statement 1.1–5.6
  "objective": "O15",            // code from meta.json
  "scenario": "codegen",         // support | codegen | research | devprod | ci | extraction
  "select": 1,                   // always 1
  "kind": "decision",            // fact: the key rests on a documented fact or configuration (where, which value,
                                 // which event, what a command does); decision: an architectural/process judgement
  "side": "code",                // decision only: code (check, hook, gate, forced call, validation in code) |
                                 // prompt (description, criteria, few-shot, instruction) | other (neither)
  "difficulty": 2,
  "stem": "…",
  "options": {"A": "…", "B": "…", "C": "…", "D": "…"},
  "key": ["C"],
  "why": {"A": "25–45 words: why this option does or does not meet the stem's constraint — the mechanism, not a restatement.", "B": "…", "C": "…", "D": "…"},
  "traps": {"A": "«остановиться вместо направить (stop instead of redirect)»", "B": "…", "D": "…"},
  "rule_ru": "Одно правило по-русски, которое переносится на новые вопросы; английский термин экзамена в скобках.",
  "trap": "главная ловушка вопроса — название из traps",
  "sources": ["https://code.claude.com/docs/en/memory"],
  "created": "2026-12-04",
  "updated": "2026-12-04"
}
```

Options are shuffled on every display, so `why`, `traps` and `rule_ru` never refer to an option by letter; each
`why` entry explains its own option. `traps` has an entry for every wrong option (not for the key). `stem_ru`,
`options_ru`, `why_ru` are added later by a separate translator — do not write them. `rule_ru` and `traps` are
written by the author in Russian with the English exam term in parentheses.

## Self-check before handing in

For each question: re-read the cited doc page and confirm the key; try to defend every distractor — if one is
defensible, fix the stem or the option; cover the stem and ask whether the options alone point to the key; check
that no option explains itself. Then run `python3 tools/trainer/build.py --lint --draft <batch>` and fix every
problem and the warnings that apply.
