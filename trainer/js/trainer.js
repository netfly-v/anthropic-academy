// Тренажёр CCAR-F: настройка квиза, прохождение (Review / Timed), итог и разбор ошибок.
// Банк — window.CCARF_TRAINER (trainer/js/bank.js), история — window.CCARF_STORE (trainer/js/store.js).
(function () {
  var B = window.CCARF_TRAINER;
  var S = window.CCARF_STORE;
  var root = document.getElementById("trainer-root");
  if (!B || !S || !root) return;

  var esc = S.escapeHtml;
  var rich = S.rich;
  var LETTERS = "ABCDEF";
  var COUNTS = [5, 10, 25, 50, 60];
  var Q = {};
  B.questions.forEach(function (q) { Q[q.id] = q; });
  var TS = index(B.statements);
  var OBJ = index(B.objectives);
  var SCN = index(B.scenarios);
  var DOM = index(B.domains);
  var BANKS = { v1: "V1", v2: "V2" };

  var attempt = null;   // текущая попытка (идёт прохождение)
  var enteredAt = 0;    // когда открыт текущий вопрос (для времени на вопрос)
  var clock = null;
  var reviewOpts = { onlyErrors: true, showRu: true };

  function index(list) {
    var map = {};
    list.forEach(function (x) { map[x.id] = x; });
    return map;
  }

  // ---------- общие помощники ----------

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function same(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    return a.every(function (x) { return b.indexOf(x) !== -1; });
  }

  function pctText(c, t) {
    return t ? Math.round((c / t) * 100) + "%" : "—";
  }

  function scoreClass(score) {
    if (score == null) return "none";
    if (score <= B.weakThreshold) return "low";
    if (score < 100) return "mid";
    return "high";
  }

  function pickWord(n) {
    return n === 1 ? "Выберите один вариант." : "Выберите " + ({ 2: "два", 3: "три" }[n] || n) + " варианта.";
  }

  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function dateText(iso) {
    var d = new Date(iso);
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  // Банк вопроса: "v1" (сложнее, контрольная группа) или "v2" (уровень экзамена). Старые записи без поля — V1.
  function setOf(x) {
    return x && x.set === "v2" ? "v2" : "v1";
  }

  function inBank(q, bank) {
    return bank === "both" || setOf(q) === bank;
  }

  function newId() {
    var d = new Date();
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return "a-" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) +
      "-" + Math.random().toString(36).slice(2, 6);
  }

  // ---------- настройка ----------

  function defaults() {
    return { mode: "review", bank: "v1", secPerQ: 120, domains: [], ts: [], objectives: [], scenarios: [],
      balance: "weights", count: 10, priority: "unseen" };
  }

  function loadSettings() {
    var saved = S.prefs().settings || {};
    var s = defaults();
    Object.keys(s).forEach(function (k) { if (saved[k] !== undefined) s[k] = saved[k]; });
    return s;
  }

  function matches(q, s) {
    return inBank(q, s.bank) && (!s.domains.length || s.domains.indexOf(q.domain) !== -1) &&
      (!s.ts.length || s.ts.indexOf(q.ts) !== -1) &&
      (!s.objectives.length || s.objectives.indexOf(q.objective) !== -1) &&
      (!s.scenarios.length || s.scenarios.indexOf(q.scenario) !== -1);
  }

  function poolInfo(s, log) {
    var pool = B.questions.filter(function (q) { return matches(q, s); });
    var unseen = 0, wrong = 0;
    pool.forEach(function (q) {
      var e = log[q.id + "@" + q.v];
      if (!e) unseen += 1;
      else if (e.some(function (x) { return !x.correct; })) wrong += 1;
    });
    return { pool: pool, unseen: unseen, wrong: wrong };
  }

  // Делит n между группами пропорционально весам, не больше доступного в группе (наибольший остаток).
  function allocate(n, groups) {
    var out = {};
    var left = n;
    var open = groups.filter(function (g) { return g.size > 0; });
    groups.forEach(function (g) { out[g.key] = 0; });
    while (left > 0 && open.length) {
      var wsum = open.reduce(function (s, g) { return s + g.weight; }, 0);
      var shares = open.map(function (g) {
        var exact = (left * g.weight) / wsum;
        return { g: g, base: Math.min(Math.floor(exact), g.size - out[g.key]), rem: exact - Math.floor(exact) };
      });
      var given = 0;
      shares.forEach(function (x) { out[x.g.key] += x.base; given += x.base; });
      left -= given;
      shares.sort(function (a, b) { return b.rem - a.rem || Math.random() - 0.5; });
      for (var i = 0; i < shares.length && left > 0; i++) {
        if (out[shares[i].g.key] < shares[i].g.size) { out[shares[i].g.key] += 1; left -= 1; }
      }
      open = open.filter(function (g) { return out[g.key] < g.size; });
      if (!given && !open.length) break;
    }
    return out;
  }

  function choose(s, log) {
    var pool = B.questions.filter(function (q) { return matches(q, s); });
    function entries(q) { return log[q.id + "@" + q.v] || []; }
    if (s.priority === "wrong") {
      pool = pool.filter(function (q) { return entries(q).some(function (e) { return !e.correct; }); });
    }
    function rank(list) {
      list = shuffle(list);
      if (s.priority === "unseen") {
        list.sort(function (a, b) { return (entries(a).length ? 1 : 0) - (entries(b).length ? 1 : 0); });
      } else if (s.priority === "wrong") {
        // Сначала те, где последний ответ неверный.
        list.sort(function (a, b) {
          var la = entries(a)[entries(a).length - 1], lb = entries(b)[entries(b).length - 1];
          return (la.correct ? 1 : 0) - (lb.correct ? 1 : 0);
        });
      }
      return list;
    }
    var groupKey = s.balance === "even" ? "objective" : "domain";
    // Делит m вопросов списка между группами (домены или цели) по весам и берёт из каждой группы по rank.
    function take(list, m) {
      var groups = {};
      list.forEach(function (q) { (groups[q[groupKey]] = groups[q[groupKey]] || []).push(q); });
      var spec = Object.keys(groups).map(function (k) {
        var weight = s.balance === "even" ? 1 : (DOM[k] ? DOM[k].weight : 1);
        return { key: k, size: groups[k].length, weight: weight };
      });
      var alloc = allocate(m, spec);
      var out = [];
      Object.keys(groups).forEach(function (k) { out = out.concat(rank(groups[k]).slice(0, alloc[k])); });
      return out;
    }
    var n = Math.min(s.count, pool.length);
    var picked;
    if (s.priority === "unseen") {
      // Веса сначала делят только не виденные; виденные добирают остаток. Иначе квота домена без новых
      // вопросов заполнялась бы виденными, пока новые из другого домена остаются за бортом.
      var fresh = pool.filter(function (q) { return !entries(q).length; });
      var seen = pool.filter(function (q) { return entries(q).length; });
      picked = take(fresh, Math.min(n, fresh.length));
      picked = picked.concat(take(seen, n - picked.length));
    } else {
      picked = take(pool, n);
    }
    return shuffle(picked);
  }

  function checksHtml(name, items, chosen) {
    return items.map(function (it) {
      if (it.group) return '<p class="grp">' + esc(it.group) + "</p>";
      var on = chosen.indexOf(it.id) !== -1 ? " checked" : "";
      // В выбранном банке нет вопросов — пункт виден с «0», но неактивен (отмеченный можно снять).
      var off = !it.n && !on;
      return '<label' + (it.n ? "" : ' class="zero"') + '><input type="checkbox" data-filter="' + name + '" value="' + esc(it.id) + '"' + on + (off ? " disabled" : "") + ">" +
        "<span>" + it.label + "</span><span class=\"n\">" + it.n + "</span></label>";
    }).join("");
  }

  function countBy(field, bank) {
    var c = {};
    B.questions.forEach(function (q) { if (inBank(q, bank)) c[q[field]] = (c[q[field]] || 0) + 1; });
    return c;
  }

  function renderSetup() {
    stopClock();
    attempt = null;
    var s = loadSettings();
    var cDom = countBy("domain", s.bank), cTs = countBy("ts", s.bank), cObj = countBy("objective", s.bank), cScn = countBy("scenario", s.bank);
    var nBank = { v1: 0, v2: 0 };
    B.questions.forEach(function (q) { nBank[setOf(q)] += 1; });
    var resume = S.current();

    var domItems = B.domains.map(function (d) {
      return { id: d.id, label: esc(d.id + " · " + d.title + " (" + d.weight + "%)"), n: cDom[d.id] || 0 };
    });
    var tsItems = [];
    B.domains.forEach(function (d) {
      tsItems.push({ group: d.id + " · " + d.title });
      B.statements.filter(function (t) { return t.domain === d.id; }).forEach(function (t) {
        tsItems.push({ id: t.id, label: esc(t.id + " " + t.title), n: cTs[t.id] || 0 });
      });
    });
    var objItems = B.objectives.map(function (o) {
      var pill = '<span class="score-pill ' + scoreClass(o.score) + '">' + (o.score == null ? "—" : o.score + "%") + "</span>";
      return { id: o.id, label: pill + "<b>" + esc(o.id) + "</b> " + esc(o.title), n: cObj[o.id] || 0 };
    });
    var scnItems = B.scenarios.map(function (x) { return { id: x.id, label: esc(x.title), n: cScn[x.id] || 0 }; });

    function seg(name, value, opts) {
      return '<div class="seg" role="radiogroup">' + opts.map(function (o) {
        return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(value) === String(o[0]) ? " checked" : "") +
          "><span>" + o[1] + "</span></label>";
      }).join("") + "</div>";
    }

    var custom = COUNTS.indexOf(Number(s.count)) === -1;
    var html =
      '<h1>Тренажёр CCAR-F</h1>' +
      '<p class="t-lead">Новые вопросы экзаменационного уровня по пяти доменам CCAR-F. Главная метрика готовности — точность на вопросах, которые вы видите впервые.</p>' +
      (S.storageWorks() ? "" : '<p class="t-warn">Браузер не даёт сохранять данные (приватный режим?): история попыток пропадёт при перезагрузке. Сохраните её кнопкой «Экспорт» на странице статистики.</p>') +
      (resume ? '<div class="pool-line"><p>Есть незавершённая попытка от ' + esc(dateText(resume.started)) + " (" + resume.items.length +
        ' вопросов, режим ' + (resume.mode === "timed" ? "Timed" : "Review") + ').</p><div class="t-actions">' +
        '<button type="button" class="t-btn" id="resume">Продолжить</button>' +
        '<button type="button" class="t-btn ghost" id="discard">Удалить её</button></div></div>' : "") +
      '<form id="setup" class="setup">' +
      '<div class="t-field"><span class="t-label">Режим</span>' +
      seg("mode", s.mode, [["review", "Review — разбор после каждого вопроса"], ["timed", "Timed — как экзамен"]]) +
      '<p class="t-note" id="timed-line"' + (s.mode === "timed" ? "" : " hidden") + '>Секунд на вопрос: <input class="t-num" type="number" min="20" max="600" step="10" name="secPerQ" value="' +
      esc(s.secPerQ) + '"> · ответы, перевод и разбор — только после завершения.</p></div>' +

      '<div class="t-field"><span class="t-label">Банк</span>' +
      seg("bank", s.bank, [["v1", "V1 — сложнее (" + nBank.v1 + ")"], ["v2", "V2 — уровень экзамена (" + nBank.v2 + ")"], ["both", "Оба"]]) +
      '<p class="t-note">V1 — первый банк, вопросы сложнее экзамена. V2 — те же цели и канон гайда, по уровню и форме ближе к экзамену. Фильтры и счётчики ниже — по выбранному банку.</p></div>' +

      '<div class="t-field"><span class="t-label">Что включить</span>' +
      '<div class="t-actions" style="margin-top:0"><button type="button" class="t-btn small ghost" id="weak">Только слабые цели (≤ ' + B.weakThreshold +
      '% в отчёте)</button><button type="button" class="t-btn small ghost" id="reset">Сбросить фильтры</button></div>' +
      '<div class="filters">' +
      '<details><summary>Домены <span class="count" data-count="domains"></span></summary><div class="box checks">' + checksHtml("domains", domItems, s.domains) + "</div></details>" +
      '<details><summary>Task statements <span class="count" data-count="ts"></span></summary><div class="box checks">' + checksHtml("ts", tsItems, s.ts) + "</div></details>" +
      '<details><summary>Цели из отчёта (objectives) <span class="count" data-count="objectives"></span></summary><div class="box checks">' + checksHtml("objectives", objItems, s.objectives) + "</div></details>" +
      '<details><summary>Сценарии <span class="count" data-count="scenarios"></span></summary><div class="box checks">' + checksHtml("scenarios", scnItems, s.scenarios) + "</div></details>" +
      "</div><p class=\"t-note\">Ничего не отмечено в группе — значит, берутся все. Справа — сколько вопросов в выбранном банке. Процент у цели — ваш результат в отчёте экзамена 04.12.2026.</p></div>" +

      '<div class="t-field"><span class="t-label">Баланс</span>' +
      seg("balance", s.balance, [["weights", "По весам экзамена"], ["even", "Поровну по целям"]]) + "</div>" +

      '<div class="t-field"><span class="t-label">Число вопросов</span><div class="t-row">' +
      seg("count", custom ? "custom" : s.count, COUNTS.map(function (n) { return [n, n]; }).concat([["custom", "своё"]])) +
      '<input class="t-num" type="number" min="1" max="500" name="customCount" value="' + esc(custom ? s.count : 15) + '"' + (custom ? "" : " hidden") + ">" +
      "</div></div>" +

      '<div class="t-field"><span class="t-label">Приоритет</span>' +
      seg("priority", s.priority, [["unseen", "Сначала не виденные"], ["wrong", "Только ошибочные раньше"], ["mixed", "Вперемешку"]]) + "</div>" +

      '<p class="pool-line" id="pool-line"></p>' +
      '<div class="t-actions"><button type="submit" class="t-btn" id="start">Начать</button></div>' +
      "</form>";
    root.innerHTML = html;

    var form = document.getElementById("setup");
    function read() {
      var r = defaults();
      r.mode = form.mode.value;
      r.bank = form.bank.value;
      r.secPerQ = Math.max(20, Math.min(600, parseInt(form.secPerQ.value, 10) || 120));
      ["domains", "ts", "objectives", "scenarios"].forEach(function (name) {
        r[name] = Array.prototype.map.call(form.querySelectorAll('input[data-filter="' + name + '"]:checked'), function (i) { return i.value; });
      });
      r.balance = form.balance.value;
      r.count = form.count.value === "custom" ? Math.max(1, parseInt(form.customCount.value, 10) || 1) : Number(form.count.value);
      r.priority = form.priority.value;
      return r;
    }
    function update() {
      var r = read();
      document.getElementById("timed-line").hidden = r.mode !== "timed";
      form.customCount.hidden = form.count.value !== "custom";
      ["domains", "ts", "objectives", "scenarios"].forEach(function (name) {
        var el = form.querySelector('[data-count="' + name + '"]');
        el.textContent = r[name].length ? "· выбрано " + r[name].length : "· все";
      });
      var info = poolInfo(r, S.answerLog());
      var avail = r.priority === "wrong" ? info.wrong : info.pool.length;
      var n = Math.min(r.count, avail);
      var line = "Подходит вопросов: <b>" + info.pool.length + "</b>, из них не видено " + info.unseen + ", с ошибкой раньше " + info.wrong + ". ";
      line += n ? "В квизе будет <b>" + n + "</b>" + (n < r.count ? " (меньше, чем выбрано: больше нет)" : "") + "." : "<b>Нет вопросов под эти условия.</b>";
      if (r.mode === "timed" && n) line += " Время: " + mmss(n * r.secPerQ) + ".";
      document.getElementById("pool-line").innerHTML = line;
      document.getElementById("start").disabled = !n;
      S.setPref("settings", r);
    }
    form.addEventListener("change", function (e) {
      update();
      if (e.target.name !== "bank") return;
      // Счётчики фильтров зависят от банка: перерисовать, сохранив раскрытые группы.
      var open = Array.prototype.map.call(form.querySelectorAll(".filters details"), function (d) { return d.open; });
      renderSetup();
      document.querySelectorAll("#setup .filters details").forEach(function (d, i) { d.open = open[i]; });
    });
    form.addEventListener("input", update);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      start(read());
    });
    document.getElementById("weak").addEventListener("click", function () {
      form.querySelectorAll("input[data-filter]").forEach(function (i) {
        var o = OBJ[i.value];
        i.checked = i.getAttribute("data-filter") === "objectives" && !i.disabled && o && o.score != null && o.score <= B.weakThreshold;
      });
      form.querySelector('input[data-filter="objectives"]').closest("details").open = true;
      update();
    });
    document.getElementById("reset").addEventListener("click", function () {
      form.querySelectorAll("input[data-filter]").forEach(function (i) { i.checked = false; });
      update();
    });
    if (resume) {
      document.getElementById("resume").addEventListener("click", function () { attempt = resume; renderRun(); });
      document.getElementById("discard").addEventListener("click", function () {
        if (confirm("Удалить незавершённую попытку? В историю она не попадёт.")) { S.clearCurrent(); renderSetup(); }
      });
    }
    update();
  }

  function start(s) {
    var log = S.answerLog();
    var qs = choose(s, log);
    if (!qs.length) return;
    var now = Date.now();
    attempt = {
      id: newId(),
      started: new Date(now).toISOString(),
      mode: s.mode,
      settings: s,
      secPerQ: s.mode === "timed" ? s.secPerQ : null,
      deadline: s.mode === "timed" ? now + qs.length * s.secPerQ * 1000 : null,
      bank: B.built,
      pos: 0,
      items: qs.map(function (q) {
        return {
          qid: q.id, v: q.v, set: setOf(q), domain: q.domain, ts: q.ts, objective: q.objective, scenario: q.scenario,
          order: shuffle(Object.keys(q.options)), selected: [], key: q.key.slice(), checked: false,
          flagged: false, peeked: false, ms: 0, hist: S.historyMark(log[q.id + "@" + q.v])
        };
      })
    };
    S.setCurrent(attempt);
    renderRun();
  }

  // ---------- прохождение ----------

  function accumulate() {
    if (!attempt || !enteredAt) return;
    var now = Date.now();
    attempt.items[attempt.pos].ms += now - enteredAt;
    enteredAt = now;
  }

  function persist() {
    if (attempt) S.setCurrent(attempt);
  }

  function stopClock() {
    if (clock) clearInterval(clock);
    clock = null;
    enteredAt = 0;
  }

  function startClock() {
    if (clock) clearInterval(clock);
    enteredAt = Date.now();
    clock = setInterval(function () {
      accumulate();
      persist();
      updateTimer();
    }, 1000);
  }

  function updateTimer() {
    if (!attempt || attempt.mode !== "timed") return;
    var left = (attempt.deadline - Date.now()) / 1000;
    var el = document.getElementById("timer");
    if (el) {
      el.textContent = mmss(left);
      el.classList.toggle("low", left < 300);
    }
    if (left <= 0) finish(true);
  }

  document.addEventListener("visibilitychange", function () {
    if (!attempt || !clock) return;
    if (document.hidden) { accumulate(); persist(); enteredAt = 0; }
    else { enteredAt = Date.now(); updateTimer(); }
  });

  function renderRun() {
    if (attempt.mode === "timed" && Date.now() >= attempt.deadline) { finish(true); return; }
    var it = attempt.items[attempt.pos];
    var q = Q[it.qid];
    var review = attempt.mode === "review";
    var n = attempt.items.length;

    var grid = attempt.items.map(function (x, i) {
      var cls = [];
      if (i === attempt.pos) cls.push("current");
      if (x.flagged) cls.push("flag");
      if (review && x.checked) cls.push(same(x.selected, x.key) ? "ok" : "bad");
      else if (x.selected.length) cls.push("answered");
      return '<button type="button" data-go="' + i + '" class="' + cls.join(" ") + '" aria-label="Вопрос ' + (i + 1) +
        (x.flagged ? ", отмечен" : "") + '">' + (i + 1) + "</button>";
    }).join("");

    var body;
    if (!q) {
      body = '<div class="qcard"><p>Этого вопроса больше нет в банке (' + esc(it.qid) + "). Пропустите его.</p></div>";
    } else if (review && it.checked) {
      body = cardHtml(q, it, attempt.pos, { inRun: true, showRu: true });
    } else {
      body = questionHtml(q, it, review);
    }

    var last = attempt.pos === n - 1;
    var actions = '<div class="t-actions">' +
      '<button type="button" class="t-btn ghost small" id="prev"' + (attempt.pos ? "" : " disabled") + ">← Назад</button>" +
      '<button type="button" class="t-btn ghost small" id="flag" aria-pressed="' + it.flagged + '">' + (it.flagged ? "★ Отмечен: вернуться позже" : "☆ Вернуться позже") + "</button>" +
      '<span class="spacer"></span>';
    if (review && q && !it.checked) actions += '<button type="button" class="t-btn" id="check">Проверить</button>';
    else actions += '<button type="button" class="t-btn" id="next">' + (last ? "К итогу" : "Дальше →") + "</button>";
    actions += "</div>";

    root.innerHTML =
      '<div class="run-head"><span class="pos">Вопрос ' + (attempt.pos + 1) + " из " + n + "</span>" +
      '<span class="t-note">' + (review ? "Review" : "Timed") + "</span>" +
      (attempt.mode === "timed" ? '<span class="timer" id="timer" aria-live="off"></span>' : "") +
      '<button type="button" class="t-btn ghost small" id="finish">Завершить</button></div>' +
      '<nav class="grid" aria-label="Вопросы">' + grid + "</nav>" +
      body + '<p class="t-msg" id="msg" role="status"></p>' + actions;

    root.querySelectorAll("[data-go]").forEach(function (b) {
      b.addEventListener("click", function () { go(Number(b.getAttribute("data-go"))); });
    });
    root.querySelectorAll("input[data-opt]").forEach(function (input) { input.addEventListener("change", onPick); });
    var peek = document.getElementById("peek");
    if (peek) peek.addEventListener("click", onPeek);
    document.getElementById("prev").addEventListener("click", function () { go(attempt.pos - 1); });
    document.getElementById("flag").addEventListener("click", function () { it.flagged = !it.flagged; persist(); renderRun(); });
    document.getElementById("finish").addEventListener("click", function () { confirmFinish(); });
    var check = document.getElementById("check");
    if (check) check.addEventListener("click", onCheck);
    var next = document.getElementById("next");
    if (next) next.addEventListener("click", function () {
      if (!countOk(it, q)) return;
      if (last) confirmFinish(); else go(attempt.pos + 1);
    });
    if (!clock) startClock();
    updateTimer();
  }

  function questionHtml(q, it, review) {
    var multi = q.select > 1;
    var opts = it.order.map(function (c, i) {
      var on = it.selected.indexOf(c) !== -1;
      return '<li><label class="opt' + (multi ? " multi" : "") + (on ? " picked" : "") + '">' +
        '<input type="' + (multi ? "checkbox" : "radio") + '" name="opt" data-opt="' + c + '"' + (on ? " checked" : "") + ">" +
        '<span class="letter">' + LETTERS[i] + '</span><span class="en">' + rich(q.options[c]) + "</span></label></li>";
    }).join("");
    var scn = SCN[q.scenario];
    var peek = "";
    if (review && q.stem_ru) {
      var can = it.selected.length > 0 || it.peeked;
      peek = '<button type="button" class="t-btn ghost small" id="peek"' + (can ? "" : ' disabled title="Сначала выберите ответ"') + ">" +
        (it.peeked ? "Перевод условия открыт" : "Показать перевод условия") + "</button>" +
        (it.peeked ? '<p class="ru qstem-ru" lang="ru">' + rich(q.stem_ru) + "</p>" : "");
    }
    return '<article class="qcard">' +
      '<div class="qmeta"><span class="tag">Сценарий: ' + esc(scn ? scn.title : q.scenario) + "</span>" + setTag(q) + "</div>" +
      '<p class="qstem">' + rich(q.stem) + "</p>" + peek +
      '<p class="qpick">' + pickWord(q.select) + "</p>" +
      '<ol class="opts">' + opts + "</ol></article>";
  }

  function onPick(e) {
    var it = attempt.items[attempt.pos];
    var q = Q[it.qid];
    var c = e.target.getAttribute("data-opt");
    if (q.select === 1) {
      it.selected = [c];
    } else if (e.target.checked) {
      it.selected = it.selected.filter(function (x) { return x !== c; });
      it.selected.push(c);
      if (it.selected.length > q.select) it.selected.shift();
    } else {
      it.selected = it.selected.filter(function (x) { return x !== c; });
    }
    persist();
    root.querySelectorAll("input[data-opt]").forEach(function (input) {
      var on = it.selected.indexOf(input.getAttribute("data-opt")) !== -1;
      input.checked = on;
      input.closest(".opt").classList.toggle("picked", on);
    });
    var peek = document.getElementById("peek");
    if (peek && !it.peeked) { peek.disabled = !it.selected.length; peek.removeAttribute("title"); }
    var btn = root.querySelector('[data-go="' + attempt.pos + '"]');
    if (btn) btn.classList.toggle("answered", it.selected.length > 0);
    document.getElementById("msg").textContent = "";
  }

  function onPeek() {
    var it = attempt.items[attempt.pos];
    if (!it.selected.length && !it.peeked) return;
    it.peeked = true;
    persist();
    renderRun();
  }

  function countOk(it, q) {
    if (!q || q.select === 1 || !it.selected.length || it.selected.length === q.select) return true;
    if (attempt.mode === "timed") return true;
    document.getElementById("msg").textContent = "Нужно выбрать ровно " + q.select + " (сейчас " + it.selected.length + ").";
    return false;
  }

  function onCheck() {
    var it = attempt.items[attempt.pos];
    var q = Q[it.qid];
    var msg = document.getElementById("msg");
    if (!it.selected.length) { msg.textContent = "Сначала выберите ответ."; return; }
    if (it.selected.length !== q.select) { msg.textContent = "Нужно выбрать ровно " + q.select + " (сейчас " + it.selected.length + ")."; return; }
    accumulate();
    it.checked = true;
    persist();
    renderRun();
  }

  function go(i) {
    if (i < 0 || i >= attempt.items.length) return;
    var it = attempt.items[attempt.pos];
    var q = Q[it.qid];
    if (attempt.mode === "timed" && q && q.select > 1 && it.selected.length && it.selected.length !== q.select) {
      // В Timed переход разрешён, но предупреждаем: неполный ответ засчитается как неверный.
      if (!confirm("В вопросе " + (attempt.pos + 1) + " выбрано " + it.selected.length + " из " + q.select + ". Неполный ответ засчитается как неверный. Перейти?")) return;
    }
    accumulate();
    attempt.pos = i;
    persist();
    renderRun();
    root.scrollIntoView({ block: "start" });
  }

  function confirmFinish() {
    var unanswered = [], partial = [], flagged = [], unchecked = [];
    attempt.items.forEach(function (x, i) {
      var q = Q[x.qid];
      if (!x.selected.length) unanswered.push(i + 1);
      else if (q && x.selected.length !== q.select) partial.push(i + 1);
      else if (attempt.mode === "review" && !x.checked) unchecked.push(i + 1);
      if (x.flagged) flagged.push(i + 1);
    });
    var lines = [];
    if (unanswered.length) lines.push("Без ответа: " + unanswered.join(", ") + " (засчитаются как неверные).");
    if (partial.length) lines.push("Неполный выбор: " + partial.join(", ") + ".");
    if (unchecked.length) lines.push("Выбран, но не проверен: " + unchecked.join(", ") + " (засчитается по выбранному).");
    if (flagged.length) lines.push("Отмечены «вернуться позже»: " + flagged.join(", ") + ".");
    if (lines.length && !confirm(lines.join("\n") + "\n\nЗавершить квиз?")) return;
    finish(false);
  }

  function finish(timedOut) {
    if (!attempt) return;
    accumulate();
    stopClock();
    var now = new Date();
    var correct = 0;
    var items = attempt.items.map(function (x) {
      var ok = same(x.selected, x.key);
      if (ok) correct += 1;
      return { qid: x.qid, v: x.v, set: setOf(x), domain: x.domain, ts: x.ts, objective: x.objective, scenario: x.scenario,
        order: x.order, selected: x.selected, key: x.key, correct: ok, ms: Math.round(x.ms),
        peeked: x.peeked, flagged: x.flagged, hist: x.hist };
    });
    var record = {
      id: attempt.id,
      started: attempt.started,
      finished: now.toISOString(),
      mode: attempt.mode,
      settings: attempt.settings,
      secPerQ: attempt.secPerQ,
      timeLimitSec: attempt.secPerQ ? attempt.secPerQ * items.length : null,
      elapsedSec: Math.round((now - new Date(attempt.started)) / 1000),
      timedOut: Boolean(timedOut),
      bank: attempt.bank,
      score: { correct: correct, total: items.length },
      items: items
    };
    S.addAttempt(record);
    S.clearCurrent();
    attempt = null;
    if (timedOut) alert("Время вышло. Квиз завершён.");
    location.hash = "attempt=" + record.id;
  }

  // ---------- итог и разбор ----------

  function tally(items, field) {
    var out = {};
    items.forEach(function (x) {
      var k = x[field];
      var r = out[k] = out[k] || { c: 0, t: 0 };
      r.t += 1;
      if (x.correct) r.c += 1;
    });
    return out;
  }

  function tableHtml(title, rows) {
    return "<h2>" + esc(title) + '</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th class="num">Верно</th><th class="num">%</th><th>Ошибки (номера)</th></tr></thead><tbody>' +
      rows.join("") + "</tbody></table></div>";
  }

  function renderResult(record) {
    stopClock();
    var items = record.items;
    var total = items.length;
    var correct = items.filter(function (x) { return x.correct; }).length;
    var firsts = items.filter(function (x) { return x.hist === "new"; });
    var repeats = items.filter(function (x) { return x.hist !== "new"; });
    var fc = firsts.filter(function (x) { return x.correct; }).length;
    var rc = repeats.filter(function (x) { return x.correct; }).length;
    var pct = total ? Math.round((correct / total) * 100) : 0;
    var peeked = items.filter(function (x) { return x.peeked; }).length;
    var bySet = { v1: [0, 0], v2: [0, 0] }, firstBySet = { v1: [0, 0], v2: [0, 0] };
    items.forEach(function (x) {
      var k = setOf(x);
      bySet[k][1] += 1; if (x.correct) bySet[k][0] += 1;
      if (x.hist === "new") { firstBySet[k][1] += 1; if (x.correct) firstBySet[k][0] += 1; }
    });
    var bankName = { v1: "V1", v2: "V2", both: "V1 + V2" }[(record.settings && record.settings.bank) || "v1"] || "V1";
    var errNums = {};
    items.forEach(function (x, i) { if (!x.correct) (errNums[x.qid] = i + 1); });

    function rowsFor(field, order, label) {
      var t = tally(items, field);
      return order.filter(function (k) { return t[k]; }).map(function (k) {
        var r = t[k];
        var nums = items.map(function (x, i) { return x[field] === k && !x.correct ? i + 1 : null; }).filter(Boolean);
        var p = Math.round((r.c / r.t) * 100);
        return "<tr><td>" + label(k) + '</td><td class="num">' + r.c + " / " + r.t + '</td><td class="num ' + (p < 72 ? "bad" : "ok") + '">' + p +
          "%</td><td>" + (nums.length ? nums.map(function (n) { return '<a href="#rq' + n + '">' + n + "</a>"; }).join(", ") : "—") + "</td></tr>";
      });
    }

    var html =
      '<h1>Итог квиза</h1>' +
      '<p class="t-lead">' + esc(dateText(record.finished)) + " · " + (record.mode === "timed" ? "Timed" : "Review") + " · банк " + bankName + " · " + total + " вопросов · " +
      mmss(record.elapsedSec) + (record.timedOut ? " · время вышло" : "") + "</p>" +
      '<section class="banner ' + (pct >= 72 ? "pass" : "fail") + '"><h2>' + pct + "% · " + correct + " из " + total + "</h2>" +
      "<p>Ориентир — 72% (проходной 720 из 1000; это не официальная шкала).</p></section>" +
      '<div class="kpis">' +
      '<div class="kpi main"><div class="v">' + pctText(fc, firsts.length) + '</div><div class="k">Новые вопросы, первая попытка: ' + fc + " из " + firsts.length + " — главная метрика</div></div>" +
      '<div class="kpi"><div class="v">' + pctText(rc, repeats.length) + '</div><div class="k">Повторы: ' + rc + " из " + repeats.length + "</div></div>" +
      '<div class="kpi"><div class="v">' + peeked + '</div><div class="k">Перевод условия открыт (из ' + total + ")</div></div></div>" +
      (bySet.v1[1] && bySet.v2[1] ? '<div class="kpis">' + ["v1", "v2"].map(function (k) {
        return '<div class="kpi"><div class="v">' + pctText(bySet[k][0], bySet[k][1]) + '</div><div class="k">' + BANKS[k] + ": " + bySet[k][0] + " из " + bySet[k][1] +
          " · новые " + firstBySet[k][0] + " из " + firstBySet[k][1] + "</div></div>";
      }).join("") + "</div>" : "") +
      tableHtml("По доменам", rowsFor("domain", B.domains.map(function (d) { return d.id; }), function (k) { return esc(k + " · " + (DOM[k] ? DOM[k].title : "")); })) +
      tableHtml("По task statements", rowsFor("ts", B.statements.map(function (t) { return t.id; }), function (k) { return esc(k + " " + (TS[k] ? TS[k].title : "")); })) +
      tableHtml("По целям отчёта", rowsFor("objective", B.objectives.map(function (o) { return o.id; }), function (k) {
        var o = OBJ[k];
        return "<b>" + esc(k) + "</b> " + esc(o ? o.title : "");
      }));

    var toc = items.map(function (x, i) {
      return '<a href="#rq' + (i + 1) + '" class="' + (x.correct ? "ok" : "bad") + '">' + (i + 1) + "</a>";
    }).join("");
    var cards = items.map(function (x, i) {
      var q = Q[x.qid];
      if (!q) return '<section class="qcard review-card' + (x.correct ? " is-right" : "") + '" id="rq' + (i + 1) + '"><h3>Вопрос ' + (i + 1) + "</h3><p>Вопроса " + esc(x.qid) + " больше нет в банке.</p></section>";
      return cardHtml(q, x, i, { inRun: false });
    }).join("");
    var wrongCount = total - correct;

    html += '<h2 id="review">Разбор</h2>' +
      '<div class="t-actions">' +
      '<div class="seg"><label><input type="radio" name="rv" value="err"' + (reviewOpts.onlyErrors ? " checked" : "") + "><span>Только ошибки (" + wrongCount + ")</span></label>" +
      '<label><input type="radio" name="rv" value="all"' + (reviewOpts.onlyErrors ? "" : " checked") + "><span>Все (" + total + ")</span></label></div>" +
      '<button type="button" class="t-btn ghost small" id="ru-toggle" aria-pressed="' + reviewOpts.showRu + '">' + (reviewOpts.showRu ? "Скрыть перевод" : "Показать перевод") + "</button></div>" +
      '<div id="review-box" class="' + (reviewOpts.onlyErrors ? "only-errors " : "") + (reviewOpts.showRu ? "" : "hide-ru") + '">' +
      '<nav class="toc">' + toc + "</nav>" +
      (reviewOpts.onlyErrors && !wrongCount ? '<p class="t-note">Ошибок нет. Переключитесь на «Все», чтобы посмотреть разбор.</p>' : "") +
      cards + "</div>" +
      '<div class="t-actions"><button type="button" class="t-btn" id="again">Новый квиз</button>' +
      '<a class="t-btn ghost" style="text-decoration:none;display:inline-flex;align-items:center" href="stats.html">Статистика и экспорт</a></div>';
    root.innerHTML = html;

    root.querySelectorAll('input[name="rv"]').forEach(function (r) {
      r.addEventListener("change", function () {
        reviewOpts.onlyErrors = r.value === "err" && r.checked;
        renderResult(record);
      });
    });
    document.getElementById("ru-toggle").addEventListener("click", function () {
      reviewOpts.showRu = !reviewOpts.showRu;
      var box = document.getElementById("review-box");
      box.classList.toggle("hide-ru", !reviewOpts.showRu);
      this.textContent = reviewOpts.showRu ? "Скрыть перевод" : "Показать перевод";
      this.setAttribute("aria-pressed", String(reviewOpts.showRu));
    });
    document.getElementById("again").addEventListener("click", function () {
      history.replaceState(null, "", location.pathname);
      renderSetup();
      window.scrollTo(0, 0);
    });
  }

  // Неброская метка у вопросов V2 (у V1 метки нет: это основной банк).
  function setTag(x) {
    return setOf(x) === "v2" ? '<span class="tag set">V2</span>' : "";
  }

  var HIST = {
    "new": '<span class="tag new">новый вопрос</span>',
    right: '<span class="tag okt">раньше отвечали верно</span>',
    wrong: '<span class="tag rep">уже ошибались раньше</span>'
  };

  // Карточка разбора: в итоге и в Review сразу после «Проверить».
  function cardHtml(q, x, i, o) {
    var ok = same(x.selected, x.key);
    var letterOf = {};
    x.order.forEach(function (c, k) { letterOf[c] = LETTERS[k]; });
    var wrongPicked = x.selected.filter(function (c) { return x.key.indexOf(c) === -1; });
    var opts = x.order.map(function (c) {
      var isKey = x.key.indexOf(c) !== -1;
      var isPicked = x.selected.indexOf(c) !== -1;
      var cls = isKey ? "correct" : (isPicked ? "chosen" : "");
      var badge = "";
      if (isKey && isPicked) badge = '<span class="badge ok">✓ ваш ответ, правильный</span>';
      else if (isKey) badge = '<span class="badge ok">✓ правильный</span>';
      else if (isPicked) badge = '<span class="badge bad">✗ ваш ответ</span>';
      return '<li class="opt locked ' + cls + '"><span class="letter">' + letterOf[c] + "</span><div>" + (badge ? badge + "<br>" : "") +
        '<p class="en">' + rich(q.options[c]) + "</p>" +
        (q.options_ru && q.options_ru[c] ? '<p class="ru" lang="ru">' + rich(q.options_ru[c]) + "</p>" : "") + "</div></li>";
    }).join("");

    function letters(list) { return list.map(function (c) { return letterOf[c]; }).sort().join(", "); }
    function whyRu(c) { return (q.why_ru && q.why_ru[c]) || q.why[c]; }
    var keyL = letters(x.key);
    var label, body = "";
    if (ok) {
      label = "Почему " + keyL + " верно";
      body = x.key.map(function (c) { return "<p>" + rich(whyRu(c)) + "</p>"; }).join("");
    } else if (!x.selected.length) {
      label = "Ответа нет. Почему " + keyL + " верно";
      body = x.key.map(function (c) { return "<p>" + rich(whyRu(c)) + "</p>"; }).join("");
    } else {
      label = "Почему " + letters(wrongPicked.length ? wrongPicked : x.selected) + " неверно, а " + keyL + " верно";
      body = wrongPicked.map(function (c) { return "<p><b>" + letterOf[c] + ".</b> " + rich(whyRu(c)) + "</p>"; }).join("") +
        x.key.map(function (c) { return "<p><b>" + letterOf[c] + ".</b> " + rich(whyRu(c)) + "</p>"; }).join("");
    }
    var trap = (!ok && wrongPicked.length && q.traps[wrongPicked[0]]) || q.trap;
    // В банке ловушка — «название (english)», иногда с пояснением после двоеточия: в заголовок идёт только название.
    var named = /«([^»]+)»/.exec(String(trap));
    trap = named ? named[1] : String(trap);
    var others = x.order.map(function (c) {
      return "<p><b>" + letterOf[c] + ".</b> " + rich(whyRu(c)) + '</p><p class="ru" lang="en"><i>' + rich(q.why[c]) + "</i></p>";
    }).join("");
    var ts = TS[q.ts], obj = OBJ[q.objective], dom = DOM[q.domain], scn = SCN[q.scenario];
    var multiNote = q.select > 1 ? '<span class="tag">выберите ' + q.select + "</span>" : "";
    var head = o.inRun ? "" : "<h3>Вопрос " + (i + 1) + "</h3>";
    return '<section class="qcard review-card' + (ok ? " is-right" : "") + '" id="' + (o.inRun ? "run-card" : "rq" + (i + 1)) + '">' + head +
      '<div class="qmeta"><span class="tag dom">' + esc(q.domain + " · " + (dom ? dom.title : "")) + "</span>" +
      '<span class="tag">' + esc(q.ts + " " + (ts ? ts.title : "")) + "</span>" +
      '<span class="tag">' + esc(q.objective + " · " + (obj ? obj.title : "")) + "</span>" +
      '<span class="tag">' + esc(scn ? scn.title : q.scenario) + "</span>" + setTag(q) + multiNote +
      (HIST[x.hist] || "") + (x.peeked ? '<span class="tag">перевод условия открывали</span>' : "") + "</div>" +
      '<p class="qstem">' + rich(q.stem) + "</p>" +
      (q.stem_ru ? '<p class="ru qstem-ru" lang="ru">' + rich(q.stem_ru) + "</p>" : "") +
      '<ol class="opts">' + opts + "</ol>" +
      '<div class="why"><p class="lbl">' + esc(label) + "</p>" + body + "</div>" +
      '<div class="rule-box"><p class="lbl">Запомнить · ловушка: ' + esc(trap) + "</p><p>" + rich(q.rule_ru) + "</p></div>" +
      '<details class="all-why"><summary>Разбор всех вариантов (RU + EN)</summary>' + others + "</details>" +
      '<p class="srcs">Документация: ' + q.sources.map(function (u) {
        return '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(u.replace(/^https:\/\//, "")) + "</a>";
      }).join(" · ") + " · " + esc(q.id) + " v" + q.v + "</p></section>";
  }

  // ---------- маршрутизация ----------

  function route() {
    var m = /^#attempt=(.+)$/.exec(location.hash);
    if (m) {
      var rec = S.attempts().filter(function (a) { return a.id === decodeURIComponent(m[1]); })[0];
      if (rec) { renderResult(rec); window.scrollTo(0, 0); return; }
    }
    if (!attempt) renderSetup();
  }

  window.addEventListener("hashchange", route);
  window.addEventListener("beforeunload", function () { accumulate(); persist(); });
  route();
})();
