/* Play section: Limbusdle (daily guess-the-Identity), Tier Maker, Quiz (mock exam), Which Sinner are you, Favourite bracket.
   Personal progress lives in the "play" document (data/users/<uid>/play). Uses only the hub's own data. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, K = api.K, esc = api.esc, G = window.LCBGuides || {};
    var KW = Object.keys(C.KEYWORDS), SINS = Object.keys(C.SINS);
    api.addDoc("play", { ldle: { day: "", g: [], done: false, won: false, played: 0, wins: 0, streak: 0, best: 0, lastWin: "" }, tl: [], quiz: { runs: 0, best: 0, last: null }, ws: { res: "", at: "" }, br: { cur: null, hist: [] } });
    api.addNav("play", "Play", "Limbusdle, Tier Maker, quizzes, favourite bracket");
    api.V.play = api.sectionView("play");
    var X = S.plx = { prac: null, tk: { cur: "", sel: null, edit: false, cmp: false, f: { sk: "", rar: 0, own: false, kw: "" } }, qz: null, ws: null, brPool: "sinners", brSk: "yisang", brSize: 16 };
    function save() { api.saveUser("play"); }
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function opt(v, l, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(l) + "</option>"; }
    function shuffle(a, r) { r = r || Math.random; a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function pick(a, r) { return a[Math.floor((r || Math.random)() * a.length)]; }
    function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
    function full(i) { return i.n + " · " + api.sinner(i.sk).n; }
    function copy(text, done) { try { navigator.clipboard.writeText(text).then(function () { api.toast(done); }, function () { api.toast("Select the text and copy it."); }); } catch (e) { api.toast("Select the text and copy it."); } }

    /* ================= Limbusdle ================= */
    function today() { return K.gameDay(new Date()); }
    function ldPool(day) { return S.ids.filter(function (i) { return i.r >= 2 && i.rel < day; }).sort(function (a, b) { return a.k < b.k ? -1 : 1; }); }
    function secretFor(day) { var p = ldPool(day); return p.length ? p[hash("limbusdle:" + day) % p.length] : null; }
    function seasonNo(se) { var m = /^s(\d+)/.exec(se || ""); return m ? m[1] : se; }
    var MAXG = 8;
    function judge(g, s) {
      var kwg = g.kw.slice().sort().join(), kws = s.kw.slice().sort().join(), common = g.kw.filter(function (k) { return s.kw.indexOf(k) >= 0; }).length;
      return {
        sk: g.sk === s.sk ? "hit" : "miss",
        r: g.r === s.r ? "hit" : "miss", rArrow: g.r === s.r ? "" : s.r > g.r ? "↑" : "↓",
        rel: g.rel === s.rel ? "hit" : "miss", relArrow: g.rel === s.rel ? "" : s.rel > g.rel ? "↑ newer" : "↓ older",
        se: g.se === s.se ? "hit" : seasonNo(g.se) === seasonNo(s.se) ? "near" : "miss",
        s: g.s.map(function (x, ix) { return s.s[ix] === x ? "hit" : s.s.indexOf(x) >= 0 ? "near" : "miss"; }),
        d: g.d === s.d ? "hit" : s.s.indexOf(g.d) >= 0 ? "near" : "miss",
        kw: kwg === kws ? "hit" : common ? "near" : "miss",
        fac: g.fac === s.fac ? "hit" : "miss"
      };
    }
    var EMO = { hit: "🟩", near: "🟨", miss: "⬛" };
    function ldRow(g, s) {
      var j = judge(g, s);
      function cell(cls, html) { return '<td class="ld-' + cls + '">' + html + "</td>"; }
      return "<tr>" + cell(g.k === s.k ? "hit" : "miss", esc(g.n)) + cell(j.sk, esc(api.sinner(g.sk).n)) + cell(j.r, api.rar(g.r) + " " + j.rArrow) +
        cell(j.rel, esc(api.fmtDate(g.rel)) + (j.relArrow ? "<br><small>" + j.relArrow + "</small>" : "")) + cell(j.se, esc(C.seasonLabel(g.se))) +
        cell(j.s[0] === "hit" && j.s[1] === "hit" && j.s[2] === "hit" ? "hit" : "mix", g.s.map(function (x, ix) { return '<span class="ld-sin ld-' + j.s[ix] + '" title="Skill ' + (ix + 1) + ": " + x + '"><i class="dot" style="--c:' + C.SINS[x] + '"></i></span>'; }).join("")) +
        cell(j.d, '<i class="dot" style="--c:' + C.SINS[g.d] + '"></i> ' + esc(g.d)) + cell(j.kw, g.kw.length ? g.kw.map(cap).join(", ") : "none") + cell(j.fac, esc(g.fac)) + "</tr>";
    }
    function emojiLine(g, s) { var j = judge(g, s); return [g.k === s.k ? "hit" : "miss", j.sk, j.r, j.rel, j.se].concat(j.s).concat([j.d, j.kw, j.fac]).map(function (x) { return EMO[x] || "⬛"; }).join(""); }
    function ldState() {
      var L = S.play.ldle, day = today();
      if (L.day !== day) { L.day = day; L.g = []; L.done = false; L.won = false; }
      return L;
    }
    function limbusdle() {
      if (!S.ids.length) return api.emptyData();
      var practice = !!X.prac, L = practice ? X.prac : ldState(), secret = practice ? S.byKey[X.prac.secret] : secretFor(L.day);
      if (!secret) return '<div class="notice">Not enough Identities loaded to play.</div>';
      var guesses = L.g.map(function (k) { return S.byKey[k]; }).filter(Boolean), left = MAXG - guesses.length;
      var h = '<section class="card"><header><h2>Limbusdle' + (practice ? " · practice" : "") + '</h2><span class="muted small">' + (practice ? "A random Identity, as many rounds as you like." : "One secret Identity a day (00 and 000 only). New puzzle at the daily reset.") + "</span></header>" +
        '<p class="muted small" style="margin:0">Guess an Identity. Each column turns <b class="ld-hit-t">green</b> when it matches the secret, <b class="ld-near-t">yellow</b> when it is close (same season number, a Sin used in another slot, or some shared statuses). Arrows say whether the secret is rarer or newer. ' + MAXG + " guesses.</p>";
      if (!L.done) {
        h += '<form class="search" data-f="ldGuess"><input class="field" id="ld-in" list="ld-list" placeholder="Type an Identity, for example Wild Hunt" autocomplete="off" aria-label="Your guess"><button class="btn primary" type="submit">Guess</button></form>' +
          '<datalist id="ld-list">' + S.ids.filter(function (i) { return L.g.indexOf(i.k) < 0; }).map(function (i) { return "<option value=\"" + esc(full(i)) + "\"></option>"; }).join("") + "</datalist>" +
          '<span class="muted small">' + left + " guess" + (left === 1 ? "" : "es") + " left</span>";
      } else {
        h += '<div class="notice ' + (L.won ? "" : "warn") + '">' + (L.won ? "Solved in " + guesses.length + "! " : "Out of guesses. ") + "The answer was <b>" + esc(full(secret)) + "</b>.</div>" +
          '<div class="row"><button class="btn small" data-a="ldShare">Copy result</button>' + (practice ? '<button class="btn small primary" data-a="ldPractice">Another practice round</button>' : '<button class="btn small ghost" data-a="ldPractice">Practice round</button>') + "</div>";
      }
      if (guesses.length) h += '<div class="scroll-x"><table class="plain ld-table"><thead><tr><th>Identity</th><th>Sinner</th><th>Rarity</th><th>Released</th><th>Season</th><th>Skills</th><th>Defense</th><th>Statuses</th><th>Faction</th></tr></thead><tbody>' +
        guesses.slice().reverse().map(function (g) { return ldRow(g, secret); }).join("") + "</tbody></table></div>";
      h += (practice ? '<div class="row"><button class="btn small ghost" data-a="ldDaily">Back to today\'s puzzle</button></div>' : "") + "</section>";
      var P = S.play.ldle;
      h += '<section class="card"><header><h2>Your Limbusdle record</h2></header><div class="stats">' +
        [["Played", P.played], ["Won", P.wins], ["Win rate", P.played ? Math.round(P.wins / P.played * 100) + "%" : "–"], ["Streak", P.streak], ["Best streak", P.best]].map(function (x) {
          return '<div class="stat"><span class="muted small">' + x[0] + '</span><b class="num">' + x[1] + "</b></div>";
        }).join("") + "</div></section>";
      return h;
    }
    api.F.ldGuess = function () {
      var el = api.$("#ld-in"), v = (el.value || "").trim().toLowerCase(); if (!v) return;
      var practice = !!X.prac, L = practice ? X.prac : ldState();
      var g = S.ids.filter(function (i) { return full(i).toLowerCase() === v; })[0];
      if (!g) { var byName = S.ids.filter(function (i) { return i.n.toLowerCase() === v; }); if (byName.length === 1) g = byName[0]; }
      if (!g) { api.toast(S.ids.some(function (i) { return i.n.toLowerCase() === v; }) ? "Several Sinners have that name: pick one from the list." : "Pick an Identity from the list."); return; }
      if (L.g.indexOf(g.k) >= 0) { api.toast("You already guessed that one."); return; }
      L.g.push(g.k);
      var secret = practice ? S.byKey[L.secret] : secretFor(L.day);
      if (g.k === secret.k || L.g.length >= MAXG) {
        L.done = true; L.won = g.k === secret.k;
        if (!practice) {
          var P = S.play.ldle; P.played++;
          if (L.won) {
            var y = new Date(Date.parse(L.day + "T12:00:00Z") - 86400000).toISOString().slice(0, 10);
            P.wins++; P.streak = P.lastWin === y ? P.streak + 1 : 1; P.lastWin = L.day; P.best = Math.max(P.best, P.streak);
          } else P.streak = 0;
        }
      }
      if (!practice) save();
      api.render();
      var f = api.$("#ld-in"); if (f) f.focus();
    };
    api.A.ldPractice = function () { var p = S.ids.filter(function (i) { return i.r >= 2; }); X.prac = { secret: pick(p).k, g: [], done: false, won: false, day: "practice" }; api.render(); };
    api.A.ldDaily = function () { X.prac = null; api.render(); };
    api.A.ldShare = function () {
      var practice = !!X.prac, L = practice ? X.prac : ldState(), secret = practice ? S.byKey[L.secret] : secretFor(L.day);
      var lines = L.g.map(function (k) { return emojiLine(S.byKey[k], secret); });
      copy("Limbusdle " + (practice ? "practice" : L.day) + " · " + (L.won ? L.g.length : "X") + "/" + MAXG + "\n" + lines.join("\n"), "Result copied.");
    };

    /* ================= Tier Maker ================= */
    var DEF_ROWS = [["S", "#ff6b6b"], ["A", "#ffa94d"], ["B", "#ffd43b"], ["C", "#a9e34b"], ["D", "#66d9e8"]];
    var PALETTE = ["#ff6b6b", "#ffa94d", "#ffd43b", "#a9e34b", "#66d9e8", "#74c0fc", "#b197fc", "#f783ac", "#adb5bd"];
    function tkList() {
      var T = S.play.tl;
      if (!T.length) { T.push({ id: api.uid(), name: "My tier list", rows: DEF_ROWS.map(function (r) { return { l: r[0], c: r[1] }; }), at: {} }); }
      var cur = T.filter(function (t) { return t.id === X.tk.cur; })[0] || T[0];
      X.tk.cur = cur.id; return cur;
    }
    function tkPasses(i) { var f = X.tk.f; return (!f.sk || i.sk === f.sk) && (!f.rar || i.r === f.rar) && (!f.own || api.owned(i.k)) && (!f.kw || i.kw.indexOf(f.kw) >= 0); }
    function tkChip(i, t) {
      var sn = api.sinner(i.sk), tr = X.tk.cmp && S.tiers[i.k], sel = X.tk.sel === i.k;
      return '<button class="tkchip' + (sel ? " sel" : "") + (api.owned(i.k) ? " owned" : "") + '" data-a="tkPick" data-k="' + esc(i.k) + '" draggable="true" style="--c:' + sn.c + '" aria-pressed="' + sel + '" title="' + esc(full(i)) + '">' +
        '<span class="who">' + api.sbadge(sn.k) + esc(sn.n) + "</span><span>" + esc(i.n) + "</span>" + (tr && tr.tier !== "?" ? '<span class="badge b-' + tr.tier + '" title="Community tier">' + tr.tier + "</span>" : "") + "</button>";
    }
    function tiermaker() {
      if (!S.ids.length) return api.emptyData();
      var t = tkList(), T = S.play.tl, f = X.tk.f;
      var placed = t.at, pool = S.ids.filter(function (i) { return placed[i.k] == null && tkPasses(i); });
      var h = '<section class="card"><header><h2>Tier Maker</h2><span class="muted small">Tap an Identity, then tap a row to place it. On a computer you can also drag. Tap a placed one and then the pool to take it back.</span></header>' +
        '<div class="filters"><select id="tk-cur" data-i="tkCur" aria-label="Tier list">' + T.map(function (x) { return opt(x.id, x.name, t.id); }).join("") + "</select>" +
        '<input class="field" id="tk-name" value="' + esc(t.name) + '" data-i="tkName" aria-label="Tier list name"></div>' +
        '<div class="row"><button class="btn small" data-a="tkNew">New list</button><button class="btn small ghost" data-a="tkFill">Fill from the averaged tier list</button><button class="btn small ghost" data-a="tkClear">Clear placements</button>' +
        '<button class="btn small ghost" data-a="tkEdit">' + (X.tk.edit ? "Done editing rows" : "Edit rows") + '</button><button class="chip" data-a="tkCmp" aria-pressed="' + X.tk.cmp + '">Show community tiers</button>' +
        (T.length > 1 ? '<button class="btn small ghost" data-a="tkDel">Delete this list</button>' : "") + "</div></section>";
      h += '<section class="card tk-board">' + t.rows.map(function (r, ix) {
        var items = S.ids.filter(function (i) { return placed[i.k] === ix; });
        return '<div class="tier tk-row" data-a="tkPlace" data-row="' + ix + '"><div class="lab" style="background:' + esc(r.c) + '">' + esc(r.l) + "<small>" + items.length + '</small></div><div class="body">' +
          (items.length ? items.map(function (i) { return tkChip(i, t); }).join("") : '<span class="muted small tk-hint">' + (X.tk.sel ? "Tap to place here" : "Empty") + "</span>") + "</div></div>" +
          (X.tk.edit ? '<div class="row tk-rowedit"><input class="field" style="max-width:120px" id="tk-l-' + ix + '" value="' + esc(r.l) + '" data-i="tkLabel" data-row="' + ix + '" aria-label="Row label"><div class="chips">' +
            PALETTE.map(function (c) { return '<button class="swatch" data-a="tkColor" data-row="' + ix + '" data-c="' + c + '" style="background:' + c + '" aria-label="Colour ' + c + '" aria-pressed="' + (r.c === c) + '"></button>'; }).join("") +
            '</div><button class="btn small ghost" data-a="tkRowDel" data-row="' + ix + '"' + (t.rows.length <= 2 ? " disabled" : "") + ">Remove row</button></div>" : "");
      }).join("") + (X.tk.edit && t.rows.length < 10 ? '<div class="row"><button class="btn small" data-a="tkRowAdd">Add a row</button></div>' : "") + "</section>";
      h += '<section class="card"><header><h2>Pool</h2><span class="muted small">' + pool.length + " not placed</span></header>" +
        '<div class="filters"><select id="tk-sk" data-i="tkF" data-k="sk" aria-label="Sinner">' + opt("", "All Sinners", f.sk) + C.SINNERS.map(function (s) { return opt(s.k, s.n, f.sk); }).join("") + "</select>" +
        '<select id="tk-rar" data-i="tkF" data-k="rar" aria-label="Rarity">' + opt(0, "Any rarity", f.rar) + opt(3, "000", f.rar) + opt(2, "00", f.rar) + opt(1, "0", f.rar) + "</select>" +
        '<select id="tk-kw" data-i="tkF" data-k="kw" aria-label="Status">' + opt("", "Any status", f.kw) + KW.map(function (k) { return opt(k, cap(k), f.kw); }).join("") + "</select>" +
        '<label class="check"><input type="checkbox" id="tk-own" data-i="tkF" data-k="own"' + (f.own ? " checked" : "") + "><span>Only ones I own</span></label></div>" +
        '<div class="tk-pool" data-a="tkUnplace">' + (pool.length ? pool.map(function (i) { return tkChip(i, t); }).join("") : '<span class="muted small">' + (X.tk.sel && placed[X.tk.sel] != null ? "Tap here to send it back to the pool" : "Everything that matches is placed.") + "</span>") + "</div></section>";
      h += '<section class="card"><details><summary>Copy or share this list</summary><div class="row" style="margin-top:8px"><button class="btn small" data-a="tkText">Copy as text</button><button class="btn small ghost" data-a="tkCode">Copy share code</button></div>' +
        '<textarea class="field code" id="tk-imp" placeholder="Paste a tier list code (LCBTL1:) to add it" aria-label="Tier list code"></textarea><div class="row"><button class="btn small" data-a="tkImport">Add from code</button></div></details></section>';
      return h;
    }
    function tkSave() { save(); api.render(); }
    api.I.tkCur = function (el) { X.tk.cur = el.value; X.tk.sel = null; api.render(); };
    api.I.tkName = function (el) { var t = tkList(); t.name = el.value.slice(0, 60); save(); };
    api.I.tkF = function (el) { var k = el.getAttribute("data-k"); X.tk.f[k] = k === "own" ? el.checked : k === "rar" ? +el.value : el.value; api.render(); };
    api.I.tkLabel = function (el) { var t = tkList(); t.rows[+el.getAttribute("data-row")].l = el.value.slice(0, 12); save(); };
    api.A.tkNew = function () { var t = { id: api.uid(), name: "Tier list " + (S.play.tl.length + 1), rows: DEF_ROWS.map(function (r) { return { l: r[0], c: r[1] }; }), at: {} }; S.play.tl.push(t); X.tk.cur = t.id; tkSave(); };
    api.A.tkDel = function (el) {
      if (el.getAttribute("data-sure") !== "1") { el.setAttribute("data-sure", "1"); el.textContent = "Tap again to delete"; return; }
      S.play.tl = S.play.tl.filter(function (x) { return x.id !== X.tk.cur; }); X.tk.cur = ""; tkSave();
    };
    api.A.tkClear = function (el) {
      if (el.getAttribute("data-sure") !== "1") { el.setAttribute("data-sure", "1"); el.textContent = "Tap again to clear"; return; }
      tkList().at = {}; X.tk.sel = null; tkSave();
    };
    api.A.tkFill = function () {
      var t = tkList(), map = {}, labels = t.rows.map(function (r) { return r.l.toUpperCase(); });
      S.ids.forEach(function (i) {
        var tr = S.tiers[i.k]; if (!tr || tr.tier === "?") return;
        var ix = labels.indexOf(tr.tier);
        if (ix < 0) ix = tr.tier === "SS" ? 0 : Math.min(t.rows.length - 1, ["S", "A", "B", "C", "D"].indexOf(tr.tier));
        if (ix >= 0) map[i.k] = ix;
      });
      t.at = map; tkSave(); api.toast("Filled from the averaged tier list. Move things around to make it yours.");
    };
    api.A.tkEdit = function () { X.tk.edit = !X.tk.edit; api.render(); };
    api.A.tkCmp = function () { X.tk.cmp = !X.tk.cmp; api.render(); };
    api.A.tkColor = function (el) { var t = tkList(); t.rows[+el.getAttribute("data-row")].c = el.getAttribute("data-c"); tkSave(); };
    api.A.tkRowAdd = function () { var t = tkList(); if (t.rows.length < 10) t.rows.push({ l: "?", c: PALETTE[t.rows.length % PALETTE.length] }); tkSave(); };
    api.A.tkRowDel = function (el) {
      var t = tkList(), ix = +el.getAttribute("data-row"); if (t.rows.length <= 2) return;
      t.rows.splice(ix, 1);
      Object.keys(t.at).forEach(function (k) { if (t.at[k] === ix) delete t.at[k]; else if (t.at[k] > ix) t.at[k]--; });
      tkSave();
    };
    api.A.tkPick = function (el) { var k = el.getAttribute("data-k"); X.tk.sel = X.tk.sel === k ? null : k; api.render(); };
    function placeSel(row) { var t = tkList(), k = X.tk.sel; if (!k) return false; if (row == null) delete t.at[k]; else t.at[k] = row; X.tk.sel = null; tkSave(); return true; }
    api.A.tkPlace = function (el) { if (!X.tk.sel) { api.toast("Tap an Identity first."); return; } placeSel(+el.getAttribute("data-row")); };
    api.A.tkUnplace = function () { if (X.tk.sel && tkList().at[X.tk.sel] != null) placeSel(null); };
    api.A.tkText = function () {
      var t = tkList();
      copy(t.name + "\n" + t.rows.map(function (r, ix) { return r.l + ": " + S.ids.filter(function (i) { return t.at[i.k] === ix; }).map(full).join(", "); }).join("\n"), "Tier list copied as text.");
    };
    api.A.tkCode = function () { var t = tkList(); copy("LCBTL1:" + btoa(unescape(encodeURIComponent(JSON.stringify({ n: t.name, r: t.rows.map(function (r) { return [r.l, r.c]; }), a: t.at })))), "Share code copied."); };
    api.A.tkImport = function () {
      var txt = (api.$("#tk-imp").value || "").trim().replace(/\s+/g, ""), o;
      if (txt.indexOf("LCBTL1:") !== 0) { api.toast("That is not a tier list code."); return; }
      try { o = JSON.parse(decodeURIComponent(escape(atob(txt.slice(7))))); } catch (e) { api.toast("That code could not be read."); return; }
      if (!o || !Array.isArray(o.r) || o.r.length < 2) { api.toast("That code could not be read."); return; }
      var rows = o.r.slice(0, 10).map(function (r) { return { l: String(r[0] || "?").slice(0, 12), c: /^#[0-9a-f]{6}$/i.test(r[1]) ? r[1] : "#adb5bd" }; }), at = {};
      Object.keys(o.a || {}).forEach(function (k) { var v = o.a[k]; if (S.byKey[k] && v >= 0 && v < rows.length) at[k] = v | 0; });
      var t = { id: api.uid(), name: String(o.n || "Shared tier list").slice(0, 60), rows: rows, at: at };
      S.play.tl.push(t); X.tk.cur = t.id; tkSave(); api.toast("Tier list added.");
    };
    /* drag and drop on computers */
    document.addEventListener("dragstart", function (ev) { var c = ev.target.closest && ev.target.closest(".tkchip"); if (!c) return; X.tk.sel = c.getAttribute("data-k"); try { ev.dataTransfer.setData("text/plain", X.tk.sel); } catch (e) { /* some browsers */ } });
    document.addEventListener("dragover", function (ev) { if (ev.target.closest && ev.target.closest(".tk-row, .tk-pool")) ev.preventDefault(); });
    document.addEventListener("drop", function (ev) {
      var row = ev.target.closest && ev.target.closest(".tk-row"), pool = ev.target.closest && ev.target.closest(".tk-pool");
      if (!row && !pool) return;
      ev.preventDefault();
      placeSel(row ? +row.getAttribute("data-row") : null);
    });

    /* ================= Quiz (mock exam) ================= */
    function others(all, right, n) { return shuffle(all.filter(function (x) { return x !== right; })).slice(0, n); }
    function q(text, right, wrong, why) { return { q: text, o: shuffle([right].concat(wrong)), a: right, why: why || "" }; }
    var SEASONS = ["std", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];
    function makeQuestion() {
      var ids = S.ids.filter(function (i) { return i.r >= 2; }), ego = api.egoList || [], kinds = ["sinner", "kw", "skill", "season", "haskw", "gloss", "heads", "stagger", "level", "defense"];
      if (ego.length) kinds.push("egorank", "egosin", "egocost");
      var k = pick(kinds), i = pick(ids), sn = i ? api.sinner(i.sk).n : "";
      switch (k) {
        case "sinner": return q("Which Sinner has the Identity “" + i.n + "”?", sn, others(C.SINNERS.map(function (s) { return s.n; }), sn, 3), i.n + " belongs to " + sn + ".");
        case "kw": if (!i.kw.length) return makeQuestion(); var rk = cap(pick(i.kw)); return q("Which status does " + i.n + " " + sn + " use?", rk, others(KW.filter(function (w) { return i.kw.indexOf(w) < 0; }).map(cap), rk, 3), i.n + " uses " + i.kw.map(cap).join(" and ") + ".");
        case "skill": var n = Math.floor(Math.random() * 3); return q("What Sin is Skill " + (n + 1) + " of " + i.n + " " + sn + "?", i.s[n], others(SINS, i.s[n], 3), "Its skills are " + i.s.join(", ") + ".");
        case "season": var lab = C.seasonLabel(i.se); return q("Where does " + i.n + " " + sn + " come from?", lab, others(SEASONS.map(C.seasonLabel), lab, 3), "Released " + api.fmtDate(i.rel) + ", " + lab + ".");
        case "haskw": var kw = pick(KW), yes = ids.filter(function (x) { return x.kw.indexOf(kw) >= 0; }), no = ids.filter(function (x) { return x.kw.indexOf(kw) < 0; });
          if (!yes.length || no.length < 3) return makeQuestion();
          var y = pick(yes); return q("Which of these Identities uses " + cap(kw) + "?", full(y), shuffle(no).slice(0, 3).map(full), full(y) + " is a " + cap(kw) + " Identity.");
        case "gloss": var st = (G.GLOSSARY || [])[0], item = st && pick(st.items); if (!item) return makeQuestion();
          return q("“" + item.short + "” — which status is that?", item.n, others(st.items.map(function (x) { return x.n; }), item.n, 3), item.n + ": " + item.short);
        case "heads": var sp = pick([-30, -15, 0, 15, 20, 30, 45]), right = (50 + sp) + "%"; return q("Your Sinner has " + sp + " Sanity. What is their chance of heads on each coin?", right, others(["5%", "20%", "35%", "50%", "65%", "70%", "80%", "95%"], right, 3), "Heads chance is 50% plus Sanity, so " + right + ".");
        case "stagger": return q("An enemy passes two Stagger Thresholds in one turn (Stagger+). How much physical damage does it take?", "×2.5", ["×1.5", "×2", "×3"], "Stagger is ×2, Stagger+ ×2.5 and Stagger++ ×3.");
        case "level": return q("Your attack's Offense Level is 5 above the enemy's Defense Level. Roughly how much extra damage?", "+17%", ["+5%", "+10%", "+50%"], "The bonus is gap ÷ (gap + 25): 5 ÷ 30 ≈ 17%.");
        case "defense": return q("Which defense skill gives Shield HP that soaks damage before HP?", "Guard", ["Evade", "Counter", "Clash"], "Guard skills give Shield HP, used up before normal HP.");
        case "egorank": var e = pick(ego); return q("What rank is the E.G.O “" + e.n + "” (" + api.sinner(e.sk).n + ")?", e.r, others(["ZAYIN", "TETH", "HE", "WAW"], e.r, 3), e.n + " is " + e.r + ".");
        case "egosin": var e2 = pick(ego); return q("What Sin is " + api.sinner(e2.sk).n + "'s E.G.O “" + e2.n + "”?", e2.s, others(SINS, e2.s, 3), e2.n + " is a " + e2.s + " E.G.O.");
        case "egocost": var e3 = pick(ego), top = SINS.filter(function (s) { return e3.c[s]; }).sort(function (a, b) { return e3.c[b] - e3.c[a]; }); if (top.length < 2 || e3.c[top[0]] === e3.c[top[1]]) return makeQuestion();
          return q("Which Sin does " + api.sinner(e3.sk).n + "'s “" + e3.n + "” cost the most of?", top[0], others(SINS, top[0], 3), "It costs " + top.map(function (s) { return s + " ×" + e3.c[s]; }).join(", ") + ".");
      }
      return makeQuestion();
    }
    function newExam() { var qs = [], seen = {}; for (var guard = 0; qs.length < 10 && guard < 200; guard++) { var x = makeQuestion(); if (seen[x.q]) continue; seen[x.q] = 1; qs.push(x); } return { qs: qs, i: 0, score: 0, picked: null }; }
    function quiz() {
      if (!S.ids.length) return api.emptyData();
      var Z = X.qz, Q = S.play.quiz;
      var h = '<section class="card"><header><h2>Mock exam</h2><span class="muted small">Ten questions about Identities, E.G.O and the rules of combat. Runs: ' + Q.runs + " · best " + Q.best + "/10</span></header>";
      if (!Z) return h + '<p style="margin:0">Every exam is made fresh from the hub\'s data, so no two are the same.</p><div class="row"><button class="btn primary" data-a="qzStart">Start an exam</button></div></section>';
      if (Z.i >= Z.qs.length) {
        return h + '<div class="notice">You scored <b>' + Z.score + " / " + Z.qs.length + "</b>. " + (Z.score >= 9 ? "Faust would approve." : Z.score >= 6 ? "Solid work, Manager." : "Plenty to learn; the Keywords page can help.") + '</div><div class="row"><button class="btn primary" data-a="qzStart">Another exam</button><a class="btn small ghost" href="#db/keywords">Read the Keywords page</a></div></section>';
      }
      var cur = Z.qs[Z.i];
      h += '<div class="row spread"><span class="muted small">Question ' + (Z.i + 1) + " of " + Z.qs.length + '</span><span class="muted small">Score ' + Z.score + "</span></div><h3 style=\"color:var(--text);text-transform:none;letter-spacing:0;font-family:var(--font-body);font-size:1.05rem\">" + esc(cur.q) + '</h3><div class="qz-opts">' +
        cur.o.map(function (o, ix) {
          var cls = Z.picked == null ? "" : o === cur.a ? " right" : ix === Z.picked ? " wrong" : "";
          return '<button class="btn qz-opt' + cls + '" data-a="qzPick" data-ix="' + ix + '"' + (Z.picked != null ? " disabled" : "") + ">" + esc(o) + "</button>";
        }).join("") + "</div>";
      if (Z.picked != null) h += '<p class="small" style="margin:0">' + (cur.o[Z.picked] === cur.a ? "Correct. " : "Not quite. ") + esc(cur.why) + '</p><div class="row"><button class="btn primary" data-a="qzNext">' + (Z.i + 1 < Z.qs.length ? "Next question" : "See my score") + "</button></div>";
      return h + "</section>";
    }
    api.A.qzStart = function () { X.qz = newExam(); api.render(); };
    api.A.qzPick = function (el) {
      var Z = X.qz; if (!Z || Z.picked != null) return;
      Z.picked = +el.getAttribute("data-ix");
      if (Z.qs[Z.i].o[Z.picked] === Z.qs[Z.i].a) Z.score++;
      api.render();
    };
    api.A.qzNext = function () {
      var Z = X.qz; if (!Z) return;
      Z.i++; Z.picked = null;
      if (Z.i >= Z.qs.length) { var Q = S.play.quiz; Q.runs++; Q.best = Math.max(Q.best, Z.score); Q.last = { d: new Date().toISOString().slice(0, 10), s: Z.score }; save(); }
      api.render();
    };

    /* ================= Which Sinner are you ================= */
    function whichSinner() {
      var Wq = G.SINNER_QUIZ; if (!Wq) return '<div class="notice">Quiz text did not load.</div>';
      var W = X.ws, last = S.play.ws;
      var h = '<section class="card"><header><h2>Which Sinner are you?</h2><span class="muted small">' + Wq.questions.length + " questions. Just for fun.</span></header>";
      if (!W) {
        if (last.res) { var ls = api.sinner(last.res); h += '<p style="margin:0">Last time you got <b style="color:' + ls.c + '">' + esc(ls.n) + "</b>.</p>"; }
        return h + '<div class="row"><button class="btn primary" data-a="wsStart">' + (last.res ? "Take it again" : "Start") + "</button></div></section>";
      }
      if (W.i >= Wq.questions.length) {
        var order = C.SINNERS.map(function (s) { return s.k; }).sort(function (a, b) { return (W.pts[b] || 0) - (W.pts[a] || 0); });
        var top = order[0], second = order[1], sn = api.sinner(top), s2 = api.sinner(second);
        return h + '<div class="hero" style="--sinner:' + sn.c + '"><div class="no">YOU ARE</div><div class="name">' + api.sbadge(sn.k) + esc(sn.n) + '</div><p style="margin:4px 0 0;max-width:46ch">' + esc(Wq.results[top]) + "</p></div>" +
          '<p class="muted small" style="margin:0">Runner-up: <b style="color:' + s2.c + '">' + esc(s2.n) + "</b>. " + esc(Wq.results[second]) + '</p><div class="row"><button class="btn small" data-a="wsStart">Take it again</button><button class="btn small ghost" data-a="wsPin" data-k="' + top + '">Make ' + esc(sn.n) + " my Sinner on duty</button></div></section>";
      }
      var cur = Wq.questions[W.i];
      return h + '<div class="muted small">Question ' + (W.i + 1) + " of " + Wq.questions.length + "</div><h3 style=\"color:var(--text);text-transform:none;letter-spacing:0;font-family:var(--font-body);font-size:1.05rem\">" + esc(cur.q) + '</h3><div class="qz-opts">' +
        cur.a.map(function (a, ix) { return '<button class="btn qz-opt" data-a="wsPick" data-ix="' + ix + '">' + esc(a[0]) + "</button>"; }).join("") + "</div></section>";
    }
    api.A.wsStart = function () { X.ws = { i: 0, pts: {} }; api.render(); };
    api.A.wsPick = function (el) {
      var W = X.ws, Wq = G.SINNER_QUIZ; if (!W) return;
      Wq.questions[W.i].a[+el.getAttribute("data-ix")][1].forEach(function (k) { W.pts[k] = (W.pts[k] || 0) + 1; });
      W.i++;
      if (W.i >= Wq.questions.length) {
        var best = C.SINNERS.map(function (s) { return s.k; }).sort(function (a, b) { return (W.pts[b] || 0) - (W.pts[a] || 0); })[0];
        S.play.ws = { res: best, at: new Date().toISOString().slice(0, 10) }; save();
      }
      api.render();
    };
    api.A.wsPin = function (el) {
      var k = el.getAttribute("data-k");
      S.prefs.mode = "fixed"; S.prefs.fixed = k; api.saveUser("prefs");
      document.documentElement.style.setProperty("--sinner", api.sinner(k).c);
      api.toast(api.sinner(k).n + " is now your Sinner on duty. Change it under Options.");
      location.hash = "#home";
    };

    /* ================= Favourite bracket ================= */
    var POOLS = [["sinners", "The 12 Sinners"], ["sinner", "One Sinner's Identities"], ["owned", "Identities I own"], ["top", "Top-rated Identities (SS and S)"], ["all", "Any Identity"], ["ego", "One Sinner's E.G.O"]];
    function brItems() {
      var p = X.brPool;
      if (p === "sinners") return C.SINNERS.map(function (s) { return "s:" + s.k; });
      if (p === "sinner") return S.ids.filter(function (i) { return i.sk === X.brSk; }).map(function (i) { return i.k; });
      if (p === "owned") return S.ids.filter(function (i) { return api.owned(i.k); }).map(function (i) { return i.k; });
      if (p === "top") return S.ids.filter(function (i) { var t = S.tiers[i.k]; return t && (t.tier === "SS" || t.tier === "S"); }).map(function (i) { return i.k; });
      if (p === "ego") return (api.egoList || []).filter(function (e) { return e.sk === X.brSk; }).map(function (e) { return "e:" + e.k; });
      return S.ids.map(function (i) { return i.k; });
    }
    function brName(k) {
      if (k.indexOf("s:") === 0) return { n: api.sinner(k.slice(2)).n, c: api.sinner(k.slice(2)).c, sub: "Sinner" };
      if (k.indexOf("e:") === 0) { var e = api.egoByKey && api.egoByKey[k.slice(2)]; return e ? { n: e.n, c: api.sinner(e.sk).c, sub: api.sinner(e.sk).n + " · " + e.r + " E.G.O" } : { n: k, c: "#888", sub: "" }; }
      var i = S.byKey[k]; return i ? { n: i.n, c: api.sinner(i.sk).c, sub: api.sinner(i.sk).n + " · " + api.rar(i.r) } : { n: k, c: "#888", sub: "" };
    }
    function roundName(n) { return n === 2 ? "Final" : n === 4 ? "Semi-finals" : n === 8 ? "Quarter-finals" : "Round of " + n; }
    function bracket() {
      var B = S.play.br, cur = B.cur;
      var h = '<section class="card"><header><h2>Favourite bracket</h2><span class="muted small">Pick your favourite of each pair until one is left.</span></header>';
      if (!cur) {
        var size = Math.min(X.brSize, 64), avail = brItems().length;
        h += '<div class="filters"><select id="br-pool" data-i="brSet" data-k="pool" aria-label="Who competes">' + POOLS.filter(function (p) { return p[0] !== "ego" || (api.egoList && api.egoList.length); }).map(function (p) { return opt(p[0], p[1], X.brPool); }).join("") + "</select>" +
          (X.brPool === "sinner" || X.brPool === "ego" ? '<select id="br-sk" data-i="brSet" data-k="sk" aria-label="Sinner">' + C.SINNERS.map(function (s) { return opt(s.k, s.n, X.brSk); }).join("") + "</select>" : "") +
          (X.brPool !== "sinners" ? '<select id="br-size" data-i="brSet" data-k="size" aria-label="Bracket size">' + [8, 16, 32, 64].map(function (n) { return opt(n, n + " entries", X.brSize); }).join("") + "</select>" : "") + "</div>" +
          '<p class="muted small" style="margin:0">' + avail + " to choose from" + (X.brPool !== "sinners" && avail > size ? "; " + size + " are drawn at random" : "") + (X.brPool === "sinners" ? "; four get a free pass in the first round" : "") + '.</p><div class="row"><button class="btn primary" data-a="brStart"' + (avail < 2 ? " disabled" : "") + ">Start</button></div>";
      } else if (cur.alive.length === 1) {
        var w = brName(cur.alive[0]), ru = cur.runnerUp ? brName(cur.runnerUp) : null;
        h += '<div class="hero" style="--sinner:' + w.c + '"><div class="no">CHAMPION · ' + esc(cur.label.toUpperCase()) + '</div><div class="name" style="font-size:clamp(1.6rem,6vw,2.6rem)">' + esc(w.n) + '</div><div class="when">' + esc(w.sub) + "</div></div>" +
          (ru ? '<p style="margin:0">Runner-up: <b style="color:' + ru.c + '">' + esc(ru.n) + "</b>" + (cur.top4 && cur.top4.length ? ' · semi-finals: ' + cur.top4.filter(function (k) { return k !== cur.alive[0] && k !== cur.runnerUp; }).map(function (k) { return esc(brName(k).n); }).join(", ") : "") + "</p>" : "") +
          '<div class="row"><button class="btn primary" data-a="brReset">New bracket</button></div>';
      } else {
        var m = cur.m, a = brName(cur.alive[m * 2]), b = brName(cur.alive[m * 2 + 1]), matches = cur.alive.length / 2;
        h += '<div class="row spread"><b>' + esc(cur.first ? "First round" : roundName(cur.alive.length)) + '</b><span class="muted small">Match ' + (m + 1) + " of " + matches + " · " + esc(cur.label) + "</span></div>" +
          '<div class="br-pair"><button class="br-card" data-a="brPick" data-w="0" style="--c:' + a.c + '"><b>' + esc(a.n) + "</b><span>" + esc(a.sub) + '</span></button><span class="br-vs">VS</span><button class="br-card" data-a="brPick" data-w="1" style="--c:' + b.c + '"><b>' + esc(b.n) + "</b><span>" + esc(b.sub) + "</span></button></div>" +
          '<div class="row"><button class="btn small ghost" data-a="brReset">Stop this bracket</button></div>';
      }
      h += "</section>";
      if (B.hist.length) h += '<section class="card"><header><h2>Past champions</h2></header><ul class="news">' + B.hist.slice().reverse().map(function (x) { var w = brName(x.w); return "<li><time>" + esc(api.fmtDate(x.d)) + '</time><p><b style="color:' + w.c + '">' + esc(w.n) + "</b> · " + esc(x.label) + "</p></li>"; }).join("") + "</ul></section>";
      return h;
    }
    api.I.brSet = function (el) { var k = el.getAttribute("data-k"); if (k === "pool") X.brPool = el.value; else if (k === "sk") X.brSk = el.value; else X.brSize = +el.value; api.render(); };
    api.A.brStart = function () {
      var items = shuffle(brItems()), size = X.brPool === "sinners" ? 16 : X.brSize;
      if (X.brPool !== "sinners") { var p = 1; while (p * 2 <= Math.min(size, items.length)) p *= 2; items = items.slice(0, p); }
      else { /* 12 Sinners: four byes so the second round has 8 */ var byes = items.slice(0, 4), rest = items.slice(4); S.play.br.cur = { label: POOLS[0][1], alive: rest, next: byes.slice(), m: 0, top4: null, runnerUp: null, first: true }; save(); api.render(); return; }
      var label = POOLS.filter(function (x) { return x[0] === X.brPool; })[0][1] + (X.brPool === "sinner" || X.brPool === "ego" ? ": " + api.sinner(X.brSk).n : "");
      S.play.br.cur = { label: label, alive: items, next: [], m: 0, top4: items.length === 4 ? items.slice() : null, runnerUp: null };
      save(); api.render();
    };
    api.A.brPick = function (el) {
      var cur = S.play.br.cur; if (!cur) return;
      var w = +el.getAttribute("data-w"), a = cur.alive[cur.m * 2], b = cur.alive[cur.m * 2 + 1];
      cur.next.push(w ? b : a);
      if (cur.alive.length === 2) cur.runnerUp = w ? a : b;
      cur.m++;
      if (cur.m * 2 >= cur.alive.length) {
        cur.alive = cur.first ? shuffle(cur.next) : cur.next; cur.next = []; cur.m = 0; cur.first = false;
        if (cur.alive.length === 4) cur.top4 = cur.alive.slice();
        if (cur.alive.length === 1) { S.play.br.hist.push({ d: new Date().toISOString().slice(0, 10), w: cur.alive[0], label: cur.label }); S.play.br.hist = S.play.br.hist.slice(-12); }
      }
      save(); api.render();
    };
    api.A.brReset = function () { S.play.br.cur = null; save(); api.render(); };

    api.addTab("play", "limbusdle", "Limbusdle", limbusdle);
    api.addTab("play", "tiermaker", "Tier Maker", tiermaker);
    api.addTab("play", "quiz", "Mock exam", quiz);
    api.addTab("play", "sinner", "Which Sinner?", whichSinner);
    api.addTab("play", "bracket", "Favourite bracket", bracket);
  });
})();
