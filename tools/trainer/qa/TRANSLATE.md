# Translating CCAR-F trainer questions into Russian

The trainer (repo /Users/netfly/Projects/anthropic_academy, section trainer/) shows each question in English, as on the
exam. After the learner answers (Review) or finishes (Timed), it shows the Russian translation of the stem and of every
option, and a Russian explanation per option. You write three fields per question: `stem_ru`, `options_ru`
{letter: text}, `why_ru` {letter: text}. You did not write the questions.

Rules (binding):
- `stem_ru` and `options_ru`: exact, not simplified. Keep every condition, constraint, quantity and qualifier
  ("only", "every", "already", "without", "for the whole team", "just for this task"). These words decide the answer —
  never drop, soften or strengthen them. Keep the question's form ("Which change…" → «Какое изменение…»). Add nothing
  that is not in the English, do not explain terms the English does not explain. "(Choose two.)" → «(Выберите два.)».
- `why_ru`: translate the meaning of `why` fully and naturally; it must explain the CAUSE (why this option works or
  fails), not restate the option. If the English `why` merely restates the option, say so in your final message and
  translate it with the cause made explicit from the rest of the question's `why` texts — do not invent facts.
- Do not translate: API parameters and fields (tool_choice, stop_reason, tool_use, max_tokens, end_turn, custom_id…),
  hook events (PreToolUse, PostToolUse, Stop, SessionStart…), file and directory names (CLAUDE.md, .mcp.json,
  .claude/rules/, settings.local.json, ~/.claude.json), commands and flags (/memory, -p, --output-format, claude mcp
  add, --scope), settings keys (permissions.deny, matcher), product names (Claude Code, Agent SDK, Message Batches API,
  MCP), code in backticks. Keep backticks exactly as in the English.
- For key exam concepts add the English exam term in parentheses on first use in a field, e.g. «область действия
  (scope)», «предвзятость самопроверки (self-review bias)», «детерминированное применение (deterministic
  enforcement)», «по требованию (on-demand)». Do not overdo it: one or two per field.
- Site vocabulary: tool → инструмент, prompt → промпт, cache → кеш, chunk → фрагмент, subagent → субагент, skill →
  skill (or «навык» only if the English says "skill" generically), hook → хук, settings → настройки, scope → область
  действия (scope), repository → репозиторий, commit → коммит.
- Never refer to options by letter (options are shuffled on screen).
- Natural Russian, no calques, plain text (backticks allowed, no HTML, no Markdown otherwise).

Procedure: read the batch file named in your task; write a JSON object {"<id>": {"stem_ru": "...", "options_ru":
{...}, "why_ru": {...}}} with exactly the batch's ids and each question's option letters, ensure_ascii=False, to the
output path in your task; check it loads. Do not edit the batch file itself (the builder merges your output with
tools/trainer/qa/merge_ru.py). Final message: count, and any question whose English seemed unclear or whose `why`
only restated the option.
