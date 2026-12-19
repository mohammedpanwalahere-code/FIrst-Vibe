(function () {
  "use strict";

  var KEY = "rozana-v1";
  var THEME_KEY = "rozana-theme";
  var HADITH = window.HADITH, SUNNAH = window.SUNNAH, TOPICS = window.TOPICS || [];

  /* ---------- state ---------- */
  function blank() { return { learned: {}, days: {}, sunnahLog: {}, todayPick: null }; }
  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && typeof raw === "object") return Object.assign(blank(), raw);
    } catch (e) {}
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  var state = load();
  var tab = "today";
  var review = false;
  var recite = false;
  var topicFilter = "all";
  var confirmReset = false;
  var flash = "";

  /* ---------- dates (device-local, so a new day starts at your own midnight) ---------- */
  function pad(n) { return String(n).padStart(2, "0"); }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(k) { var p = k.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2], 12); }
  function addDays(k, n) { var d = parse(k); d.setDate(d.getDate() + n); return key(d); }
  function today() { return key(new Date()); }
  function dayNum(k) { return Math.floor(parse(k).getTime() / 86400000); }
  function nice(k) { return parse(k).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }

  /* ---------- streaks ---------- */
  var test = {
    both: function (d) { return !!(d && d.h && d.s); },
    h: function (d) { return !!(d && d.h); },
    s: function (d) { return !!(d && d.s); }
  };
  function current(kind) {
    var k = today();
    if (!test[kind](state.days[k])) k = addDays(k, -1); // today is not over yet
    var n = 0;
    while (test[kind](state.days[k])) { n++; k = addDays(k, -1); }
    return n;
  }
  function longest(kind) {
    var keys = Object.keys(state.days).filter(function (k) { return test[kind](state.days[k]); }).sort();
    var best = 0, run = 0, prev = null;
    keys.forEach(function (k) {
      run = prev && addDays(prev, 1) === k ? run + 1 : 1;
      if (run > best) best = run;
      prev = k;
    });
    return best;
  }
  function level(k) {
    var d = state.days[k] || {};
    return (d.h ? 1 : 0) + (d.s ? 1 : 0);
  }

  /* ---------- daily picks ---------- */
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function topicLabel(id) {
    var t = byId(TOPICS, id);
    return t ? t.label : "";
  }
  function pickToday() {
    var t = today();
    if (state.todayPick && state.todayPick.date === t && byId(HADITH, state.todayPick.id)) return;
    var open = HADITH.filter(function (h) { return !state.learned[h.id]; });
    if (open.length) {
      state.todayPick = { date: t, id: open[0].id, revision: false };
    } else {
      var done = HADITH.filter(function (h) { return state.learned[h.id]; });
      state.todayPick = { date: t, id: done[dayNum(t) % done.length].id, revision: true };
    }
    save();
  }
  function sunnahToday() {
    var t = today(), n = dayNum(t);
    var fri = SUNNAH.filter(function (s) { return s.fri; });
    var main = SUNNAH.filter(function (s) { return !s.fri; });
    if (parse(t).getDay() === 5) return fri[Math.floor(n / 7) % fri.length];
    return main[n % main.length];
  }
  function timesPracticed(id) {
    return Object.keys(state.sunnahLog).filter(function (k) { return state.sunnahLog[k] === id; }).length;
  }

  /* ---------- pieces ---------- */
  var ICON = {
    today: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>',
    hadith: '<svg viewBox="0 0 24 24"><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M8 4v13a3 3 0 0 0-3 3"/></svg>',
    sunnah: '<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z"/></svg>',
    streak: '<svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 2 2 0-3-1-5 1-8z"/></svg>'
  };
  var TABS = [["today", "Today"], ["hadith", "Hadith"], ["sunnah", "Sunnah"], ["streak", "Streak"]];

  function renderTabs() {
    document.getElementById("tabs").innerHTML = TABS.map(function (t) {
      return '<button data-tab="' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : "") + ">" + ICON[t[0]] + t[1] + "</button>";
    }).join("");
  }

  function weekStrip() {
    var t = today(), out = "";
    for (var i = 6; i >= 0; i--) {
      var k = addDays(t, -i);
      var letter = parse(k).toLocaleDateString("en-IN", { weekday: "narrow" });
      out += '<i class="' + (i === 0 ? "now" : "") + '" title="' + nice(k) + '">' + letter + '<u class="h' + level(k) + '"></u></i>';
    }
    return '<div class="week" aria-label="Last seven days">' + out + "</div>";
  }

  function banner() {
    var n = current("both");
    var msg = n === 0
      ? "Finish both tasks today to start a streak."
      : level(today()) === 2
        ? "Both done today. See you tomorrow, in sha Allah."
        : "Complete both today to keep your " + n + "-day streak.";
    return '<section class="banner"><div class="ring"><div><b>' + n + "</b><span>day streak</span></div></div><div><p>" + msg + "</p>" + weekStrip() + "</div></section>";
  }

  function arabic(text, cls, veiled) {
    return '<p class="ar ' + (cls || "") + (veiled ? " veil" : "") + '" lang="ar" dir="rtl">' + text + "</p>";
  }

  function hadithCard(h, revision, done) {
    var learnedCount = Object.keys(state.learned).length;
    var label = revision ? "Revision day" : "Hadith " + (learnedCount + (done ? 0 : 1)) + " of " + HADITH.length;
    var btn;
    if (done) btn = '<button class="btn done" data-act="undoH">Done for today. Tap to undo</button>';
    else btn = '<button class="btn primary" data-act="markH">' + (revision ? "I revised it" : "I memorized it") + "</button>";
    return '<article class="card hero"><div class="tags"><span class="tag">' + label + '</span>' +
      (h.topic ? '<span class="tag topic">' + topicLabel(h.topic) + "</span>" : "") + "</div>" +
      arabic(h.ar, "", recite) +
      (recite ? '<p class="veil-note">Text is hidden. Say it aloud, then tap the Arabic to check.</p>' : "") +
      '<p class="en">' + h.en + '</p><p class="ref">' + h.ref + '</p><p class="why">' + h.why + "</p>" +
      '<div class="row">' + btn + '<button class="btn" data-act="toggleRecite">' + (recite ? "Show text" : "Hide text and recite") + "</button></div></article>";
  }

  function sunnahCard(s, done) {
    var btn = done
      ? '<button class="btn done" data-act="undoS">Done for today. Tap to undo</button>'
      : '<button class="btn primary" data-act="markS">I practiced it today</button>';
    return '<article class="card"><span class="tag">' + (s.fri ? "Jumu’ah sunnah" : "Sunnah for today") + "</span><h3>" + s.title + '</h3><p class="ref">' + s.when + "</p>" +
      (s.ar ? arabic(s.ar, "sm") : "") +
      '<p class="en">' + s.en + '</p><p class="why"><b>In India:</b> ' + s.tip + '</p><p class="ref">' + s.src + "</p>" + btn + "</article>";
  }

  /* ---------- views ---------- */
  function viewToday() {
    pickToday();
    var t = today(), day = state.days[t] || {};
    var h = byId(HADITH, state.todayPick.id);
    return '<div class="stack">' + banner() + hadithCard(h, state.todayPick.revision, !!day.h) + sunnahCard(sunnahToday(), !!day.s) + "</div>";
  }

  function viewHadith() {
    var learnedIds = Object.keys(state.learned);
    var n = learnedIds.length;
    var chips = '<div class="chips" role="group" aria-label="Filter hadith by topic">' +
      '<button class="chip" data-topic="all" aria-pressed="' + (topicFilter === "all") + '">All <span>' + HADITH.length + "</span></button>" +
      '<button class="chip" data-topic="learned" aria-pressed="' + (topicFilter === "learned") + '">Memorized <span>' + n + "</span></button>" +
      TOPICS.map(function (tp) {
        var cnt = HADITH.filter(function (h) { return h.topic === tp.id; }).length;
        return '<button class="chip" data-topic="' + tp.id + '" aria-pressed="' + (topicFilter === tp.id) + '">' + tp.label + " <span>" + cnt + "</span></button>";
      }).join("") +
      "</div>";

    var filtered;
    if (topicFilter === "learned") {
      filtered = learnedIds.sort(function (a, b) {
        return state.learned[b] < state.learned[a] ? -1 : state.learned[b] > state.learned[a] ? 1 : a < b ? 1 : -1;
      }).map(function (id) { return byId(HADITH, id); }).filter(Boolean);
    } else if (topicFilter === "all") {
      filtered = HADITH;
    } else {
      filtered = HADITH.filter(function (h) { return h.topic === topicFilter; });
    }

    var heading = topicFilter === "all" ? "All hadith" : topicFilter === "learned" ? "Memorized hadith" : topicLabel(topicFilter);
    var items = filtered.map(function (h) {
      var doneDate = state.learned[h.id];
      var badge = doneDate
        ? '<span class="status-pill">Learned ' + nice(doneDate) + "</span>"
        : '<span class="count">To learn</span>';
      return '<details class="item"><summary><span class="item-meta"><span>' + h.ref + '</span><span class="topic-sub">' + topicLabel(h.topic) + "</span></span>" + badge + '</summary><div class="body">' +
        arabic(h.ar, "sm") +
        '<p class="en' + (review ? " veil" : "") + '">' + h.en + "</p>" +
        (review ? '<p class="veil-note">Meaning is hidden. Recall it, then tap the blurred text.</p>' : "") +
        '<p class="why">' + h.why + "</p></div></details>";
    }).join("");

    var emptyMsg = topicFilter === "learned"
      ? "Nothing memorized yet. Memorize today’s hadith and it will appear here for revision."
      : "No hadith in this topic yet.";

    return '<div class="stack"><div class="row between"><h2>Memorized progress</h2><span class="count">' + n + " of " + HADITH.length + "</span></div>" +
      '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + HADITH.length + '" aria-valuenow="' + n + '"><div style="width:' + Math.round(n / HADITH.length * 100) + '%"></div></div>' +
      chips +
      '<div class="row between"><h2>' + heading + '</h2><span class="count">' + filtered.length + (filtered.length === 1 ? " hadith" : " hadith") + "</span></div>" +
      '<label class="switch"><input type="checkbox" id="review"' + (review ? " checked" : "") + '> Test myself: hide the meaning</label>' +
      (filtered.length ? '<div class="list">' + items + "</div>" : '<div class="empty">' + emptyMsg + "</div>") + "</div>";
  }

  function viewSunnah() {
    var t = today(), day = state.days[t] || {};
    var s = sunnahToday();
    var items = SUNNAH.map(function (x) {
      var c = timesPracticed(x.id);
      return '<details class="item"><summary><span>' + x.title + '</span><span class="count">' + (c ? c + (c === 1 ? " time" : " times") : "not yet") + '</span></summary><div class="body"><p class="ref">' + x.when + "</p>" +
        (x.ar ? arabic(x.ar, "sm") : "") + '<p class="en">' + x.en + '</p><p class="why"><b>In India:</b> ' + x.tip + '</p><p class="ref">' + x.src + "</p></div></details>";
    }).join("");
    return '<div class="stack">' + sunnahCard(s, !!day.s) +
      '<p class="small muted">Practices here are well-known and authentically reported. For local questions of fiqh, ask a trusted scholar in your area.</p>' +
      '<h2>All sunnahs</h2><div class="list">' + items + "</div></div>";
  }

  function heatmap() {
    var t = today();
    var dow = parse(t).getDay();            // 0 = Sunday
    var start = addDays(t, -(11 * 7 + dow)); // 12 weeks, Sunday-first columns
    var cells = "";
    for (var i = 0; i < 12 * 7; i++) {
      var k = addDays(start, i);
      var future = k > t;
      cells += '<u class="h' + (future ? 0 : level(k)) + (future ? " future" : "") + '" title="' + nice(k) + '"></u>';
    }
    return '<div class="heat" role="img" aria-label="Last twelve weeks of activity"><div>' + cells + "</div></div>";
  }

  function viewStreak() {
    var total = Object.keys(state.days).filter(function (k) { return test.both(state.days[k]); }).length;
    return '<div class="stack"><h2>Streak</h2><div class="stats">' +
      '<div class="stat"><b>' + current("both") + "</b><span>Current streak</span></div>" +
      '<div class="stat"><b>' + longest("both") + "</b><span>Longest streak</span></div>" +
      '<div class="stat"><b>' + total + "</b><span>Full days</span></div></div>" +
      '<div class="stats">' +
      '<div class="stat"><b>' + current("h") + "</b><span>Hadith streak</span></div>" +
      '<div class="stat"><b>' + current("s") + "</b><span>Sunnah streak</span></div>" +
      '<div class="stat"><b>' + Object.keys(state.learned).length + "</b><span>Hadith learned</span></div></div>" +
      "<h2>Last 12 weeks</h2>" + heatmap() +
      '<div class="legend"><span><u></u>Nothing</span><span><u class="h1"></u>One task</span><span><u class="h2"></u>Both tasks</span></div>' +
      '<p class="small muted">A streak day needs both: the hadith and the sunnah. Miss a day and the count restarts from zero.</p>' +
      "<h2>Backup</h2>" +
      '<div class="row"><button class="btn" data-act="export">Download backup</button>' +
      '<button class="btn" data-act="import">Restore backup</button><input type="file" id="file" accept="application/json" hidden></div>' +
      (flash ? '<p class="small">' + flash + "</p>" : "") +
      '<div><button class="btn link' + (confirmReset ? " danger" : "") + '" data-act="reset">' + (confirmReset ? "Tap again to erase all progress" : "Erase all progress") + "</button></div></div>";
  }

  function render() {
    var views = { today: viewToday, hadith: viewHadith, sunnah: viewSunnah, streak: viewStreak };
    document.getElementById("view").innerHTML = views[tab]();
    renderTabs();
  }

  /* ---------- actions ---------- */
  function dayRec(k) { if (!state.days[k]) state.days[k] = {}; return state.days[k]; }
  var actions = {
    markH: function () {
      var t = today();
      if (!state.todayPick.revision) state.learned[state.todayPick.id] = t;
      dayRec(t).h = true;
    },
    undoH: function () {
      var t = today();
      if (!state.todayPick.revision && state.learned[state.todayPick.id] === t) delete state.learned[state.todayPick.id];
      dayRec(t).h = false;
    },
    markS: function () { var t = today(); dayRec(t).s = true; state.sunnahLog[t] = sunnahToday().id; },
    undoS: function () { var t = today(); dayRec(t).s = false; delete state.sunnahLog[t]; },
    toggleRecite: function () { recite = !recite; return false; },
    export: function () {
      var blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "rozana-backup-" + today() + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      return false;
    },
    import: function () { document.getElementById("file").click(); return false; },
    reset: function () {
      if (!confirmReset) { confirmReset = true; return false; }
      state = blank(); confirmReset = false; flash = "All progress erased.";
    }
  };

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-tab],[data-topic],[data-act],.veil");
    if (!el) return;
    if (el.dataset.tab) {
      tab = el.dataset.tab; confirmReset = false; flash = "";
      render(); window.scrollTo(0, 0); return;
    }
    if (el.dataset.topic) {
      topicFilter = el.dataset.topic;
      render(); return;
    }
    if (el.classList.contains("veil") && !el.dataset.act) {
      el.classList.remove("veil");
      return;
    }
    var fn = actions[el.dataset.act];
    if (!fn) return;
    if (el.dataset.act !== "reset") confirmReset = false;
    var persist = fn() !== false;
    if (persist) save();
    render();
  });

  document.addEventListener("change", function (e) {
    if (e.target.id === "review") { review = e.target.checked; render(); }
    if (e.target.id === "file" && e.target.files[0]) {
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(reader.result);
          if (!data || typeof data.days !== "object" || typeof data.learned !== "object") throw new Error("shape");
          state = Object.assign(blank(), data);
          save(); flash = "Backup restored.";
        } catch (err) { flash = "That file is not a Rozana backup."; }
        render();
      };
      reader.readAsText(e.target.files[0]);
    }
  });

  /* ---------- theme ---------- */
  function applyTheme(v) { if (v) document.documentElement.setAttribute("data-theme", v); }
  try { applyTheme(localStorage.getItem(THEME_KEY)); } catch (e) {}
  document.getElementById("theme").addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme") ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    var next = cur === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  });

  /* A tab left open past midnight should roll over to the new day. */
  document.addEventListener("visibilitychange", function () { if (!document.hidden) render(); });

  render();
})();
