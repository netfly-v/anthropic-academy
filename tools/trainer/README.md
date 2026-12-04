# Тренажёр CCAR-F

Свой тренажёр к экзамену Claude Certified Architect – Foundations: новые вопросы экзаменационного уровня, режимы
Review и Timed, разбор ошибок по-русски, статистика по целям отчёта, экспорт истории для репетитора.

- Страницы: `trainer/index.html` (настройка → прохождение → итог и разбор; `index.html#attempt=<id>` открывает разбор
  прошлой попытки), `trainer/stats.html` (статистика, экспорт, импорт, очистка).
- Код: `trainer/js/trainer.js` (движок), `trainer/js/stats.js`, `trainer/js/store.js` (localStorage, экспорт/импорт,
  тема), `trainer/trainer.css` (поверх `css/style.css`, светлая и тёмная тема).
- Банк: исходники `tools/trainer/bank/bNN-*.json` → сборка `trainer/js/bank.js` (`window.CCARF_TRAINER`). Руками
  `bank.js` не править.
- Справочник: `tools/trainer/meta.json` — цели O1–O29 (балл владельца из отчёта 04.12.2026, русское название,
  task statements цели), 6 сценариев, порог «слабой» цели (`weak_threshold`, ≤ 50%). Домены и названия task statements
  берутся из `tools/site/ccarf-map.json`.
- Состояние работы и план партий: `tools/trainer/HANDOFF.md`. Исследование стиля чужих тренажёров:
  `tools/trainer/style-research.md`.

## Поля вопроса

| поле | что это |
|---|---|
| `id` | `q0001`… Стабильный, никогда не переиспользуется. Удалённый вопрос не освобождает id. |
| `v` | версия. Меняется смысл (ключ, сценарий, решающее условие) → `v + 1`; тренажёр считает такой вопрос новым. Опечатки — без смены версии. |
| `domain`, `ts` | D1–D5 и task statement 1.1–5.6 (ts может быть вне домена, если он есть в `ts` цели в `meta.json`: хуки Claude Code для O16 — 1.5). |
| `objective` | код цели: O1–O29 из отчёта; O30+ — цели гайда, которых нет в отчёте (добавлять в `meta.json` с `"score": null`). |
| `scenario` | `support`, `codegen`, `research`, `devprod`, `ci`, `extraction` — шесть сценариев гайда. |
| `select` | 1 — один ответ (варианты A–D); N — «Choose N» (варианты A–E, условие кончается на `(Choose two.)`). |
| `stem`, `options`, `key` | условие, варианты `{буква: текст}`, ключ — список канонических букв. |
| `why` | по каждому варианту (EN): почему верен или неверен. Без ссылок на буквы — варианты перемешиваются. |
| `traps` | по каждому неверному варианту: название ловушки по-русски с английским термином в скобках. |
| `trap`, `rule_ru` | главная ловушка вопроса и одно переносимое правило («Запомнить»). |
| `stem_ru`, `options_ru`, `why_ru` | перевод (пишет отдельный переводчик). |
| `sources` | URL живой документации (code.claude.com, platform.claude.com), по которой проверен ключ. |
| `difficulty` | 1–3 (оценка автора). |
| `created`, `updated` | даты `YYYY-MM-DD`. |

В тексте можно выделять код обратными кавычками: движок покажет их как `<code>`.

## Как добавить партию

1. Авторы (субагенты Fable, effort xhigh) пишут партию по `tools/trainer/WRITE-QUESTIONS.md` в
   `tools/trainer/bank/bNN-<тема>.json` (диапазон id выдаётся заранее), черновой линтер:
   `python3 tools/trainer/build.py --lint --draft tools/trainer/bank/bNN-*.json`.
2. Сверка с документацией — другой субагент по `tools/trainer/qa/VERIFY.md`.
3. Слепой решатель — третий субагент по `tools/trainer/qa/BLIND.md`:
   `python3 tools/trainer/qa/mkblind.py tools/trainer/bank/bNN-*.json <scratch>/blind.json --shuffle`, после ответа
   `python3 tools/trainer/qa/score.py tools/trainer/bank/bNN-*.json <scratch>/blind.map.json <scratch>/answers.json`.
   Цель 60–85% по партии. 100% и уверенность 3 без раздумий → вопрос слишком лёгкий или подсказка в форме;
   уверенный промах → перепроверить ключ по документации; два защитимых варианта → переписать.
4. Правки по замечаниям, затем перевод — субагент по `tools/trainer/qa/TRANSLATE.md`, вливание:
   `python3 tools/trainer/qa/merge_ru.py tools/trainer/bank/bNN-*.json <scratch>/ru.json`.
5. Сборка с полным линтером: `python3 tools/trainer/build.py` (ошибки → код 1, сборки нет).
6. `python3 tools/site/check_links.py`, открыть `trainer/` в браузере (консоль без ошибок), обновить `HANDOFF.md`,
   коммит, push.

Линтер проверяет: обязательные поля, коды доменов/целей/сценариев/ts, буквы вариантов и ключа, `(Choose N.)` у
multi, покрытие `why`/`traps`/`*_ru`, ссылки на буквы в объяснениях, URL источников, длину условия (50–110 слов),
разброс длин вариантов (±25%), always/never; по партии — распределение букв ключа, долю «ключ самый длинный»
(цель 20–30%), «ключ самый короткий» против случайного, долю multi, эвристику «вариант, повторяющий условие»,
дубли id по всему банку.

## История и экспорт (для репетитора)

История хранится в `localStorage` браузера (`ccarf-trainer-history-v1`; незавершённая попытка —
`ccarf-trainer-current-v1`; настройки и тема — `ccarf-trainer-prefs-v1`). Кнопка «Экспорт» на странице статистики
скачивает `ccarf-trainer-YYYY-MM-DD-HHMM.json` (локальное время). «Импорт» добавляет попытки из файла к истории,
пропуская попытки с уже известным `id` — так сливаются телефон и ноутбук.

```json
{
 "format": "ccarf-trainer-export",
 "version": 1,
 "exported": "2026-12-04T13:22:40.123Z",
 "bank": "2026-12-04",
 "attempts": [
  {
   "id": "a-20261204-162239-k9p1",
   "started": "2026-12-04T13:15:02.000Z",
   "finished": "2026-12-04T13:22:39.000Z",
   "mode": "review",                    // "review" | "timed"
   "settings": {"mode": "review", "secPerQ": 120, "domains": [], "ts": [], "objectives": ["O14", "O15"],
                "scenarios": [], "balance": "weights", "count": 10, "priority": "unseen"},
   "secPerQ": null,                     // секунд на вопрос в Timed
   "timeLimitSec": null,                // лимит Timed целиком
   "elapsedSec": 457,
   "timedOut": false,
   "bank": "2026-12-04",                // дата сборки банка, на котором шла попытка
   "score": {"correct": 7, "total": 10},
   "items": [
    {
     "qid": "q0012", "v": 1,
     "domain": "D3", "ts": "3.1", "objective": "O15", "scenario": "codegen",
     "order": ["C", "A", "D", "B"],     // канонические буквы в порядке показа (на экране это A, B, C, D)
     "selected": ["A"],                 // выбранные — канонические буквы банка
     "key": ["D"],                      // правильные — канонические буквы банка
     "correct": false,
     "ms": 84210,                       // время на экране этого вопроса, мс
     "peeked": false,                   // открывал ли перевод условия до проверки (только Review)
     "flagged": true,                   // отметка «вернуться позже»
     "hist": "new"                      // до этой попытки: "new" — не видел; "right" — отвечал только верно; "wrong" — уже ошибался
    }
   ]
  }
 ]
}
```

- Буквы во всех полях — канонические (как в банке); на экране они перемешаны, экранную букву даёт индекс в `order`.
- Пустой `selected` — без ответа (засчитан как неверный). Такой вопрос не считается «виденным».
- Главная метрика готовности — точность по `items` с `hist: "new"` (первая попытка). Вопрос с новой версией `v`
  снова считается новым.
- Текст вопросов в экспорт не входит: репетитор берёт его из `tools/trainer/bank/*.json` по `qid` и `v`.
