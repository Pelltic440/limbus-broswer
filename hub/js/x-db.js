/* Database section: keywords glossary, release timeline and event schedule.
   Other feature files add their own tabs here (E.G.O, gifts, compare) with api.addTab("db", ...). */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, K = api.K, esc = api.esc;
    var G = window.LCBGuides || {};
    var X = S.dbx = { q: "", sk: "", rar: 0, kind: "" };
    var DAY = 86400000;

    api.addNav("db", "Database", "Keywords explained, release timeline, event schedule");
    api.V.db = api.sectionView("db");

    /* Timeline sources: each returns [{ d: "YYYY-MM-DD", kind, sk, html }]. E.G.O adds its own. */
    api.tlProviders = [function (f) {
      return S.ids.filter(function (i) { return (!f.sk || i.sk === f.sk) && (!f.rar || i.r === f.rar); })
        .map(function (i) { return { d: i.rel, kind: "id", sk: i.sk, html: api.idChip(i) }; });
    }];
    api.tlKinds = [["id", "Identities"]];

    /* ---------- keywords ---------- */
    function countWith(kw, mine) { return S.ids.filter(function (i) { return i.kw.indexOf(kw) >= 0 && (!mine || api.owned(i.k)); }).length; }
    function matches(it, q) {
      if (!q) return true;
      return (it.n + " " + (it.short || "") + " " + (it.body || []).join(" ") + " " + (it.tips || []).join(" ")).toLowerCase().indexOf(q.toLowerCase()) >= 0;
    }
    function keywords() {
      var q = X.q.trim(), any = false;
      var h = '<section class="card"><header><h2>Keywords explained</h2><span class="muted small">Plain-language notes on statuses and combat rules. Tap a line to open it.</span></header>' +
        '<input class="field" id="gl-q" type="search" placeholder="Find a word, for example Poise or Stagger" value="' + esc(X.q) + '" data-i="glq" aria-label="Find a keyword" autocomplete="off"></section>';
      (G.GLOSSARY || []).forEach(function (g) {
        var items = g.items.filter(function (it) { return matches(it, q); });
        if (!items.length) return;
        any = true;
        h += '<section class="card"><header><h2>' + esc(g.g) + "</h2>" + (g.d ? '<span class="muted small">' + esc(g.d) + "</span>" : "") + '</header><div class="gloss">' + items.map(function (it) {
          var c = it.kw ? C.KEYWORDS[it.kw] : "";
          var who = it.kw && S.ids.length ? '<div class="row small"><span class="muted">' + countWith(it.kw) + " Identities use " + esc(it.n) + "; you own " + countWith(it.kw, true) + '.</span><button class="btn small ghost" data-a="glIds" data-k="' + it.kw + '">Show them</button></div>' : "";
          return '<details' + (q ? " open" : "") + (c ? ' style="--c:' + c + '"' : "") + "><summary><b>" + esc(it.n) + "</b><span>" + esc(it.short || "") + "</span></summary>" +
            (it.body || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") +
            (it.tips && it.tips.length ? "<ul>" + it.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "") + who + "</details>";
        }).join("") + "</div></section>";
      });
      if (!any) h += '<div class="notice">Nothing matches “' + esc(q) + '”.</div>';
      return h;
    }
    api.I.glq = function (el) { X.q = el.value; api.render(); };
    api.A.glIds = function (el) {
      S.f = { sinner: "", rar: 0, kw: el.getAttribute("data-k"), own: "", q: "", fac: "" };
      location.hash = "#ids";
    };

    /* ---------- timeline ---------- */
    function monthLabel(m) {
      try { return new Date(m + "-15T12:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" }); } catch (e) { return m; }
    }
    function dayLabel(d) {
      try { return new Date(d + "T12:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" }); } catch (e) { return d; }
    }
    function seasonTable() {
      var rows = {}, wn = {};
      S.ids.forEach(function (i) {
        var m = /^s(\d+)(e?)$/.exec(i.se), w = /^w(\d+)$/.exec(i.se);
        if (m) {
          var r = rows[m[1]] = rows[m[1]] || { first: "", n: 0, ev: 0 };
          r.n++; if (m[2]) r.ev++;
          if (!m[2] && (!r.first || i.rel < r.first)) r.first = i.rel;
        } else if (w) {
          var x = wn[w[1]] = wn[w[1]] || { first: "", n: 0 };
          x.n++; if (!x.first || i.rel < x.first) x.first = i.rel;
        }
      });
      var seasons = Object.keys(rows).sort(function (a, b) { return b - a; });
      var walps = Object.keys(wn).sort(function (a, b) { return b - a; });
      return '<div class="grid two"><div><h3>Seasons</h3><div class="scroll-x"><table class="plain"><thead><tr><th>Season</th><th>First release</th><th>Identities</th></tr></thead><tbody>' +
        seasons.map(function (s) { var r = rows[s]; return "<tr><td>" + esc(C.seasonLabel("s" + s)) + '</td><td class="num">' + esc(r.first ? api.fmtDate(r.first) : "–") + '</td><td class="num">' + r.n + (r.ev ? ' <span class="muted small">(' + r.ev + " from events)</span>" : "") + "</td></tr>"; }).join("") +
        "</tbody></table></div></div><div><h3>Walpurgis Nights</h3><div class=\"scroll-x\"><table class=\"plain\"><thead><tr><th>Event</th><th>Released</th><th>Identities</th></tr></thead><tbody>" +
        walps.map(function (w) { var r = wn[w]; return "<tr><td>Walpurgis Night " + esc(w) + '</td><td class="num">' + esc(api.fmtDate(r.first)) + '</td><td class="num">' + r.n + "</td></tr>"; }).join("") +
        "</tbody></table></div></div></div>";
    }
    function timeline() {
      if (!S.ids.length) return api.emptyData();
      var f = { sk: X.sk, rar: X.rar }, items = [];
      api.tlProviders.forEach(function (p) { items = items.concat(p(f) || []); });
      if (X.kind) items = items.filter(function (x) { return x.kind === X.kind; });
      items.sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; });
      var months = [], by = {};
      items.forEach(function (x) { var m = x.d.slice(0, 7); if (!by[m]) { by[m] = []; months.push(m); } by[m].push(x); });
      function opt(v, l, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(l) + "</option>"; }
      var h = '<section class="card"><header><h2>Release timeline</h2><span class="muted small">' + items.length + " releases, newest first</span></header>" +
        '<div class="filters"><select id="tl-sk" data-i="tlf" data-k="sk" aria-label="Sinner">' + opt("", "All Sinners", X.sk) + C.SINNERS.map(function (s) { return opt(s.k, s.n, X.sk); }).join("") + "</select>" +
        '<select id="tl-rar" data-i="tlf" data-k="rar" aria-label="Rarity">' + opt(0, "Any rarity", X.rar) + opt(3, "000", X.rar) + opt(2, "00", X.rar) + opt(1, "0", X.rar) + "</select>" +
        (api.tlKinds.length > 1 ? '<select id="tl-kind" data-i="tlf" data-k="kind" aria-label="What to show">' + opt("", "Everything", X.kind) + api.tlKinds.map(function (k) { return opt(k[0], k[1], X.kind); }).join("") + "</select>" : "") +
        "</div></section>";
      h += '<section class="card">' + (months.length ? months.map(function (m) {
        var days = [], byDay = {};
        by[m].forEach(function (x) { if (!byDay[x.d]) { byDay[x.d] = []; days.push(x.d); } byDay[x.d].push(x); });
        return '<div class="tl-month"><header><time>' + esc(monthLabel(m)) + '</time><span class="muted small">' + by[m].length + " new</span></header>" +
          days.map(function (d) { return '<div class="tl-day"><span class="tl-date num">' + esc(dayLabel(d)) + '</span><div class="members">' + byDay[d].map(function (x) { return x.html; }).join("") + "</div></div>"; }).join("") + "</div>";
      }).join("") : '<div class="notice">Nothing matches those filters.</div>') + "</section>";
      h += '<section class="card"><header><h2>Seasons at a glance</h2><span class="muted small">Dates are each season\'s first Identity release.</span></header>' + seasonTable() + "</section>";
      return h;
    }
    api.I.tlf = function (el) { var k = el.getAttribute("data-k"); X[k] = k === "rar" ? +el.value : el.value; api.render(); };

    /* ---------- schedule ---------- */
    var KINDS = {
      event: ["Event", "#e8b33d"], banner: ["Extraction", "#ff9b54"], release: ["New release", "#7ccf8a"], season: ["Season", "#c8a45a"],
      mode: ["Game mode", "#66d9e8"], update: ["Update", "#a3988a"], walpurgis: ["Walpurgis Night", "#b197fc"], railway: ["Refraction Railway", "#7c8cff"]
    };
    /* A date with no time is read as midnight in Korea, where the game's days start. */
    function when(v) { if (!v) return NaN; return Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v + "T00:00:00+09:00" : v); }
    function iso(ms) { return new Date(ms).toISOString(); }
    function kstToday() { return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
    function dateOnly(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v || ""); }
    function evRow(x, mode) {
      var k = KINDS[x.k] || KINDS.event, s = when(x.s), e = when(x.e), right;
      if (mode === "today") right = "today in Korea";
      else if (mode === "soon") right = "starts in <span data-timer=\"event\" data-end=\"" + iso(s) + "\">–</span>";
      else if (mode === "past") right = "ended " + esc(api.fmtDate(x.e.slice(0, 10)));
      else right = isNaN(e) ? "running now" : "ends in <span data-timer=\"event\" data-end=\"" + iso(e) + "\">–</span>";
      var name = x.url ? '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.n) + "</a>" : esc(x.n);
      var dates = (x.s ? "from " + esc(api.fmtDate(x.s.slice(0, 10))) : "") + (x.e ? (x.s ? " to " : "until ") + esc(api.fmtDate(x.e.slice(0, 10))) : "");
      return '<div class="ev" style="--c:' + k[1] + '"><div><b>' + name + '</b> <span class="kw" style="--c:' + k[1] + '">' + esc(k[0]) + '</span></div><div class="when num">' + right + "</div>" +
        ((x.note || dates) ? '<div class="muted small">' + (dates ? dates + (x.note ? " · " : "") : "") + esc(x.note || "") + "</div>" : "") + "</div>";
    }
    function schedule() {
      var now = Date.now(), list = (S.meta.schedule || []).slice(), live = [], soon = [], past = [];
      var ev = S.meta.event;
      if (ev && ev.name && !list.some(function (x) { return x.n === ev.name; })) list.push({ n: ev.name, k: "event", s: ev.start, e: ev.end });
      list.forEach(function (x) {
        var s = when(x.s), e = when(x.e);
        if (dateOnly(x.s) && x.s === kstToday() && isNaN(e)) { x._today = true; live.unshift(x); return; }
        if (!isNaN(s) && s > now) soon.push(x);
        else if (!isNaN(e) && e <= now) { if (now - e < 30 * DAY) past.push(x); }
        else live.push(x);
      });
      live.sort(function (a, b) { var ea = when(a.e), eb = when(b.e); return (isNaN(ea) ? 1e15 : ea) - (isNaN(eb) ? 1e15 : eb); });
      soon.sort(function (a, b) { return when(a.s) - when(b.s); });
      past.sort(function (a, b) { return when(b.e) - when(a.e); });
      var h = '<section class="card"><header><h2>Right now</h2><span class="muted small">' + (S.meta.updatedAt ? "Checked " + esc(api.fmtDate(S.meta.updatedAt)) : "") + "</span></header>" +
        (live.length ? '<div class="sched">' + live.map(function (x) { return evRow(x, x._today ? "today" : "live"); }).join("") + "</div>" : '<div class="notice">Nothing listed right now.</div>') + "</section>";
      h += '<section class="card"><header><h2>Coming up</h2></header>' + (soon.length ? '<div class="sched">' + soon.map(function (x) { return evRow(x, "soon"); }).join("") + "</div>" : '<div class="notice">Nothing announced yet.</div>') + "</section>";
      h += '<section class="card"><header><h2>Every day and every week</h2><span class="muted small">Times follow the game clock in Korea</span></header><div class="timers">' +
        '<div class="timer"><b class="num" data-timer="daily">–</b><span>until the daily reset (06:00 KST)</span></div>' +
        '<div class="timer"><b class="num" data-timer="weekly">–</b><span>until the weekly reset (Thursday 06:00 KST): weekly missions and Mirror Dungeon bonuses</span></div></div>' +
        '<p class="muted small" style="margin:0">Project Moon usually updates the game on Thursdays. The daily hub update adds new events here when an official notice gives their dates.</p></section>';
      if (past.length) h += '<section class="card"><header><h2>Recently ended</h2></header><div class="sched">' + past.map(function (x) { return evRow(x, "past"); }).join("") + "</div></section>";
      return h;
    }

    api.addTab("db", "keywords", "Keywords", keywords);
    api.addTab("db", "timeline", "Timeline", timeline);
    api.addTab("db", "schedule", "Schedule", schedule);
  });
})();
