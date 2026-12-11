// Тренажёр CCAR-F: история попыток в localStorage, экспорт и импорт JSON, тема.
// Каждое обращение к localStorage — в try/catch: без него страница работает, но история живёт до перезагрузки.
(function () {
  var HISTORY = "ccarf-trainer-history-v1";
  var CURRENT = "ccarf-trainer-current-v1";
  var PREFS = "ccarf-trainer-prefs-v1";
  var memory = {};

  function read(key, fallback) {
    var raw = null;
    try { raw = localStorage.getItem(key); } catch (err) { raw = key in memory ? memory[key] : null; }
    if (raw == null) return fallback;
    try { return JSON.parse(raw); } catch (err) { return fallback; }
  }

  function write(key, value) {
    var raw = JSON.stringify(value);
    memory[key] = raw;
    try { localStorage.setItem(key, raw); return true; } catch (err) { return false; }
  }

  function remove(key) {
    delete memory[key];
    try { localStorage.removeItem(key); } catch (err) { /* нет хранилища */ }
  }

  function storageWorks() {
    try {
      localStorage.setItem("ccarf-trainer-probe", "1");
      localStorage.removeItem("ccarf-trainer-probe");
      return true;
    } catch (err) {
      return false;
    }
  }

  function history() {
    var h = read(HISTORY, null);
    if (!h || !Array.isArray(h.attempts)) h = { attempts: [] };
    return h;
  }

  // Попытки до банка V2 не знают о нём: settings.bank и items[].set по умолчанию "v1".
  function normalize(a) {
    if (a.settings && !a.settings.bank) a.settings.bank = "v1";
    (a.items || []).forEach(function (it) { if (!it.set) it.set = "v1"; });
    return a;
  }

  function attempts() {
    return history().attempts.map(normalize).sort(function (a, b) {
      return String(a.finished || a.started).localeCompare(String(b.finished || b.started));
    });
  }

  function addAttempt(attempt) {
    var h = history();
    h.attempts = h.attempts.filter(function (a) { return a.id !== attempt.id; });
    h.attempts.push(attempt);
    write(HISTORY, h);
  }

  // Ответы по вопросам за всё время: "qid@v" -> [{correct, at, attempt}], по возрастанию времени.
  function answerLog(beforeAttemptId) {
    var log = {};
    var list = attempts();
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (beforeAttemptId && a.id === beforeAttemptId) break;
      (a.items || []).forEach(function (it) {
        if (!it.selected || !it.selected.length) return;
        var k = it.qid + "@" + it.v;
        (log[k] = log[k] || []).push({ correct: it.correct, at: a.finished, attempt: a.id });
      });
    }
    return log;
  }

  function historyMark(entries) {
    if (!entries || !entries.length) return "new";
    return entries.some(function (e) { return !e.correct; }) ? "wrong" : "right";
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function stamp(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes());
  }

  function exportFile(bankBuilt) {
    var now = new Date();
    var data = {
      format: "ccarf-trainer-export",
      version: 2,
      exported: now.toISOString(),
      bank: bankBuilt || null,
      attempts: attempts()
    };
    var blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "ccarf-trainer-" + stamp(now) + ".json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
    return data.attempts.length;
  }

  // Объединяет попытки из файла с локальной историей по id попытки, без дублей.
  function importText(text) {
    var data = JSON.parse(text);
    if (!data || data.format !== "ccarf-trainer-export" || !Array.isArray(data.attempts)) {
      throw new Error("Это не файл экспорта тренажёра (нет format: ccarf-trainer-export).");
    }
    var h = history();
    var have = {};
    h.attempts.forEach(function (a) { have[a.id] = true; });
    var added = 0;
    data.attempts.forEach(function (a) {
      if (!a || !a.id || !Array.isArray(a.items) || have[a.id]) return;
      h.attempts.push(a);
      have[a.id] = true;
      added += 1;
    });
    write(HISTORY, h);
    return { added: added, total: h.attempts.length, skipped: data.attempts.length - added };
  }

  function clearHistory() {
    remove(HISTORY);
    remove(CURRENT);
  }

  function prefs() { return read(PREFS, {}) || {}; }

  function setPref(name, value) {
    var p = prefs();
    p[name] = value;
    write(PREFS, p);
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    if (theme === "light" || theme === "dark") root.setAttribute("data-theme", theme);
    else root.removeAttribute("data-theme");
  }

  function initTheme() {
    applyTheme(prefs().theme);
    var select = document.getElementById("theme-select");
    if (!select) return;
    select.value = prefs().theme || "auto";
    select.addEventListener("change", function () {
      setPref("theme", select.value);
      applyTheme(select.value);
    });
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Текст банка: `код` → <code>, остальное экранируется.
  function rich(value) {
    return escapeHtml(value).replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  function pct(correct, total) {
    return total ? Math.round((correct / total) * 100) : null;
  }

  window.CCARF_STORE = {
    storageWorks: storageWorks,
    attempts: attempts,
    addAttempt: addAttempt,
    answerLog: answerLog,
    historyMark: historyMark,
    current: function () { return read(CURRENT, null); },
    setCurrent: function (a) { write(CURRENT, a); },
    clearCurrent: function () { remove(CURRENT); },
    exportFile: exportFile,
    importText: importText,
    clearHistory: clearHistory,
    prefs: prefs,
    setPref: setPref,
    initTheme: initTheme,
    escapeHtml: escapeHtml,
    rich: rich,
    pct: pct
  };

  initTheme();
})();
