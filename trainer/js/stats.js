// Тренажёр CCAR-F: статистика по целям и доменам, список попыток, экспорт / импорт / очистка истории.
(function () {
  var B = window.CCARF_TRAINER;
  var S = window.CCARF_STORE;
  var root = document.getElementById("trainer-root");
  if (!B || !S || !root) return;
  var esc = S.escapeHtml;
  var WEEK = 7 * 24 * 3600 * 1000;
  var BANKS = { v1: "V1", v2: "V2", both: "V1 + V2" };

  // Банк вопроса или ответа: "v1" | "v2"; старые записи без поля — V1.
  function setOf(x) {
    return x && x.set === "v2" ? "v2" : "v1";
  }

  function cell(c, t) {
    if (!t) return '<td class="num">—</td>';
    var p = Math.round((c / t) * 100);
    return '<td class="num"><span class="' + (p < 72 ? "bad" : "ok") + '">' + p + "%</span> <span class=\"t-note\">" + c + "/" + t + "</span></td>";
  }

  function pill(score) {
    if (score == null) return '<span class="score-pill none">—</span>';
    var cls = score <= B.weakThreshold ? "low" : score < 100 ? "mid" : "high";
    return '<span class="score-pill ' + cls + '">' + score + "%</span>";
  }

  function dateText(iso) {
    var d = new Date(iso);
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function render(message) {
    var attempts = S.attempts();
    var log = S.answerLog();
    var now = Date.now();
    var view = S.prefs().statsBank || "all";
    function shown(x) { return view === "all" || setOf(x) === view; }
    var agg = {};
    var bySet = { v1: { all: [0, 0], first: [0, 0] }, v2: { all: [0, 0], first: [0, 0] } };
    function bucket(key) {
      return agg[key] = agg[key] || { all: [0, 0], week: [0, 0], first: [0, 0] };
    }
    attempts.forEach(function (a) {
      var recent = now - new Date(a.finished).getTime() <= WEEK;
      a.items.forEach(function (it) {
        var bs = bySet[setOf(it)];
        bs.all[1] += 1; if (it.correct) bs.all[0] += 1;
        if (it.hist === "new") { bs.first[1] += 1; if (it.correct) bs.first[0] += 1; }
        if (!shown(it)) return;
        [it.objective, it.domain].forEach(function (k) {
          var b = bucket(k);
          b.all[1] += 1; if (it.correct) b.all[0] += 1;
          if (recent) { b.week[1] += 1; if (it.correct) b.week[0] += 1; }
          if (it.hist === "new") { b.first[1] += 1; if (it.correct) b.first[0] += 1; }
        });
      });
    });
    var inBank = {}, unseen = {};
    var nBank = { v1: 0, v2: 0 };
    B.questions.forEach(function (q) {
      nBank[setOf(q)] += 1;
      if (!shown(q)) return;
      [q.objective, q.domain].forEach(function (k) {
        inBank[k] = (inBank[k] || 0) + 1;
        if (!log[q.id + "@" + q.v]) unseen[k] = (unseen[k] || 0) + 1;
      });
    });

    function row(label, key, extra) {
      var b = agg[key] || { all: [0, 0], week: [0, 0], first: [0, 0] };
      return "<tr><td>" + label + "</td>" + (extra || "") + '<td class="num">' + (inBank[key] || 0) + '</td><td class="num">' + (unseen[key] || 0) + "</td>" +
        cell(b.first[0], b.first[1]) + cell(b.all[0], b.all[1]) + cell(b.week[0], b.week[1]) + "</tr>";
    }
    var head = '<th class="num">В банке</th><th class="num">Не видено</th><th class="num">Первая попытка</th><th class="num">Всё время</th><th class="num">7 дней</th>';

    var total = attempts.reduce(function (s, a) { return s + a.items.length; }, 0);
    var html = "<h1>Статистика</h1>" +
      '<p class="t-lead">Попыток: ' + attempts.length + ", ответов: " + total + ". Вопросов в банке: " + B.questions.length +
      " (сборка " + esc(B.built) + "). «Первая попытка» — ответы на вопросы, которые вы видели впервые: это главная метрика готовности.</p>" +
      (S.storageWorks() ? "" : '<p class="t-warn">Браузер не даёт сохранять данные: история живёт только до перезагрузки страницы.</p>') +
      (message ? '<p class="pool-line" role="status">' + esc(message) + "</p>" : "") +
      '<div class="t-actions"><button type="button" class="t-btn" id="export">Экспорт JSON</button>' +
      '<label class="t-btn ghost" style="display:inline-flex;align-items:center">Импорт JSON<input type="file" id="import" accept="application/json,.json" hidden></label>' +
      '<span class="spacer"></span><button type="button" class="t-btn ghost small" id="clear">Очистить историю</button></div>' +
      '<p class="t-note">Экспорт сохраняет файл <code>ccarf-trainer-ГГГГ-ММ-ДД-ЧЧММ.json</code> в «Загрузки». Импорт добавляет попытки из файла к истории этого браузера без дублей — так объединяются телефон и ноутбук.</p>';

    html += '<h2>По банкам</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Банк</th><th class="num">В банке</th><th class="num">Первая попытка</th><th class="num">Всё время</th></tr></thead><tbody>' +
      ["v1", "v2"].map(function (k) {
        return "<tr><td>" + (k === "v1" ? "V1 — сложнее" : "V2 — уровень экзамена") + '</td><td class="num">' + nBank[k] + "</td>" +
          cell(bySet[k].first[0], bySet[k].first[1]) + cell(bySet[k].all[0], bySet[k].all[1]) + "</tr>";
      }).join("") + "</tbody></table></div>";

    html += '<div class="t-field"><span class="t-label">Таблицы ниже — по банку</span><div class="seg" role="radiogroup">' +
      [["all", "Все"], ["v1", "V1"], ["v2", "V2"]].map(function (o) {
        return '<label><input type="radio" name="stats-bank" value="' + o[0] + '"' + (view === o[0] ? " checked" : "") + "><span>" + o[1] + "</span></label>";
      }).join("") + "</div></div>";

    html += '<h2>По доменам</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Домен</th>' + head + "</tr></thead><tbody>" +
      B.domains.map(function (d) { return row(esc(d.id + " · " + d.title + " (" + d.weight + "%)"), d.id); }).join("") + "</tbody></table></div>";

    html += '<h2>По целям отчёта</h2><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Цель</th><th class="num">Отчёт</th>' + head + "</tr></thead><tbody>" +
      B.objectives.map(function (o) {
        return row("<b>" + esc(o.id) + "</b> " + esc(o.title), o.id, '<td class="num">' + pill(o.score) + "</td>");
      }).join("") + "</tbody></table></div>";

    html += "<h2>Попытки</h2>";
    if (!attempts.length) {
      html += '<p class="t-note">Попыток пока нет. <a href="index.html">Начать квиз</a>.</p>';
    } else {
      html += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Когда</th><th>Режим</th><th>Банк</th><th class="num">Результат</th><th class="num">Первая попытка</th><th></th></tr></thead><tbody>' +
        attempts.slice().reverse().map(function (a) {
          var c = a.items.filter(function (x) { return x.correct; }).length;
          var f = a.items.filter(function (x) { return x.hist === "new"; });
          var fc = f.filter(function (x) { return x.correct; }).length;
          return "<tr><td>" + esc(dateText(a.finished)) + "</td><td>" + (a.mode === "timed" ? "Timed" : "Review") + "</td><td>" +
            BANKS[(a.settings && a.settings.bank) || "v1"] + "</td>" + cell(c, a.items.length) + cell(fc, f.length) +
            '<td><a href="index.html#attempt=' + encodeURIComponent(a.id) + '">разбор</a></td></tr>';
        }).join("") + "</tbody></table></div>";
    }
    root.innerHTML = html;

    root.querySelectorAll('input[name="stats-bank"]').forEach(function (r) {
      r.addEventListener("change", function () { S.setPref("statsBank", r.value); render(); });
    });

    document.getElementById("export").addEventListener("click", function () {
      var n = S.exportFile(B.built);
      render("Экспортировано попыток: " + n + ".");
    });
    document.getElementById("import").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var r = S.importText(String(reader.result));
          render("Импорт: добавлено попыток " + r.added + ", уже были " + r.skipped + ". Всего в истории: " + r.total + ".");
        } catch (err) {
          render("Не удалось импортировать: " + err.message);
        }
      };
      reader.readAsText(file);
    });
    document.getElementById("clear").addEventListener("click", function () {
      if (!confirm("Удалить всю историю попыток в этом браузере? Сначала сделайте экспорт, если она нужна.")) return;
      S.clearHistory();
      render("История очищена.");
    });
  }

  render();
})();
