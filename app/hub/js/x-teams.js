/* Teams section tools: share codes for teams, a deck finder, side-by-side compare, and random teams / Mirror Dungeon runs.
   Hooks into the existing My teams view through api.HOOKS.teamCard. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, K = api.K, esc = api.esc;
    var KW = Object.keys(C.KEYWORDS);
    var X = S.tmx = {
      share: null, imp: false,
      fd: { kw: [], own: false, size: 7, rar: 0, st: {} }, fdRes: [],
      ca: "", cb: "",
      rnd: { own: true, kw: "", size: 7, rar: 0, team: null, md: null }
    };
    function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    function score(i) { var t = S.tiers[i.k]; return t && t.score != null ? t.score : 0; }
    function opt(v, l, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(l) + "</option>"; }
    function avgOf(list) { var s = 0, n = 0; list.forEach(function (i) { var t = S.tiers[i.k]; if (t && t.score != null) { s += t.score; n++; } }); return n ? Math.round(s / n * 10) / 10 : null; }
    function summary(list) {
      var a = avgOf(list), own = list.filter(function (i) { return api.owned(i.k); }).length;
      return '<div class="row small"><span class="muted">' + list.length + " Identities · you own " + own + "</span>" + (a != null ? '<span class="badge b-' + K.tierOf(a) + '" title="Average score ' + a + '">' + K.tierOf(a) + '</span><span class="muted">average score ' + a + "</span>" : "") + "</div>";
    }
    function membersHtml(list) { return '<div class="members">' + (list.length ? list.map(function (i) { return api.idChip(i); }).join("") : '<span class="muted small">Nobody fits.</span>') + "</div>"; }
    function addTeam(name, list) {
      var t = { id: api.uid(), name: name, slots: {}, order: [] };
      list.forEach(function (i) { if (!t.slots[i.sk]) { t.slots[i.sk] = i.k; t.order.push(i.sk); } });
      S.teams.list.push(t); api.saveUser("teams"); api.toast("Saved to My teams.");
      return t;
    }
    function copy(text, done) {
      try { navigator.clipboard.writeText(text).then(function () { api.toast(done); }, function () { api.toast("Select the text and copy it."); }); }
      catch (e) { api.toast("Select the text and copy it."); }
    }

    /* ---------- share codes ---------- */
    function teamCode(t) {
      var o = { v: 1, n: t.name || "Team", s: t.slots || {}, o: t.order || [] };
      if (t.ego && Object.keys(t.ego).length) o.e = t.ego;
      return "LCBT1:" + btoa(unescape(encodeURIComponent(JSON.stringify(o))));
    }
    function teamText(t) {
      var mem = api.teamMembers(t);
      return (t.name || "Team") + "\n" + mem.map(function (i, ix) { return (ix + 1) + ". " + api.sinner(i.sk).n + ": " + i.n; }).join("\n");
    }
    function parseCode(txt) {
      txt = String(txt || "").trim().replace(/\s+/g, "");
      if (txt.indexOf("LCBT1:") !== 0) return null;
      var o;
      try { o = JSON.parse(decodeURIComponent(escape(atob(txt.slice(6))))); } catch (e) { return null; }
      if (!o || typeof o !== "object" || !o.s || typeof o.s !== "object") return null;
      var t = { id: api.uid(), name: String(o.n || "Shared team").slice(0, 60), slots: {}, order: [] }, skipped = 0;
      C.SINNERS.forEach(function (sn) {
        var k = o.s[sn.k]; if (!k) return;
        var i = S.byKey[k];
        if (i && i.sk === sn.k) t.slots[sn.k] = k; else skipped++;
      });
      (Array.isArray(o.o) ? o.o : []).forEach(function (sk) { if (t.slots[sk] && t.order.indexOf(sk) < 0) t.order.push(sk); });
      if (o.e && typeof o.e === "object" && api.validEgo) t.ego = api.validEgo(o.e);
      return { team: t, skipped: skipped };
    }
    api.teamCode = teamCode; api.parseTeamCode = parseCode;

    api.HOOKS.teamCard.push(function (t) {
      var on = X.share === t.id;
      return '<div class="row"><button class="btn small ghost" data-a="tmShare" data-id="' + esc(t.id) + '">' + (on ? "Hide share code" : "Share") + "</button></div>" +
        (on ? '<textarea class="field code" id="share-' + esc(t.id) + '" readonly aria-label="Share code for ' + esc(t.name || "Team") + '">' + esc(teamCode(t)) + "</textarea>" +
          '<div class="row"><button class="btn small" data-a="tmCopy" data-id="' + esc(t.id) + '" data-what="code">Copy code</button><button class="btn small ghost" data-a="tmCopy" data-id="' + esc(t.id) + '" data-what="text">Copy as a text list</button></div>' +
          '<p class="muted small" style="margin:0">The code works in any copy of this hub, including the one on your phone and the PC browser: paste it under “Add a team from a share code”.</p>' : "");
    });
    api.A.tmShare = function (el) { var id = el.getAttribute("data-id"); X.share = X.share === id ? null : id; api.render(); };
    api.A.tmCopy = function (el) {
      var t = api.team(el.getAttribute("data-id")); if (!t) return;
      if (el.getAttribute("data-what") === "text") copy(teamText(t), "Team list copied."); else copy(teamCode(t), "Share code copied.");
    };
    function importCard() {
      return '<section class="card"><details' + (X.imp ? " open" : "") + '><summary>Add a team from a share code</summary>' +
        '<textarea class="field code" id="tm-imp" placeholder="Paste a code that starts with LCBT1:" aria-label="Team share code"></textarea>' +
        '<div class="row" style="margin-top:8px"><button class="btn small" data-a="tmImport">Add team</button></div></details></section>';
    }
    api.A.tmImport = function () {
      var r = parseCode(api.$("#tm-imp").value);
      if (!r) { api.toast("That is not a team share code."); return; }
      if (!Object.keys(r.team.slots).length) { api.toast("That code has no Identities this hub knows."); return; }
      S.teams.list.push(r.team); api.saveUser("teams"); X.imp = false; api.render();
      api.toast("Team added" + (r.skipped ? "; " + r.skipped + " unknown Identity skipped." : "."));
    };

    /* ---------- deck finder ---------- */
    function fits(i) {
      var f = X.fd;
      if (f.rar && i.r < f.rar) return false;
      if (f.own && !api.owned(i.k)) return false;
      if (f.kw.length && !f.kw.some(function (k) { return i.kw.indexOf(k) >= 0; })) return false;
      return true;
    }
    /* One deck: per Sinner, the n-th best Identity that fits; must-have Sinners first, then the highest ranked. */
    function buildDeck(rank, nth) {
      var f = X.fd, picks = [];
      C.SINNERS.forEach(function (sn) {
        var st = f.st[sn.k];
        if (st === "never") return;
        var list = S.ids.filter(function (i) { return i.sk === sn.k && fits(i); }).sort(function (a, b) { return rank(b) - rank(a); });
        if (list.length) { picks.push({ i: list[Math.min(nth, list.length - 1)], must: st === "must", off: false }); return; }
        if (st === "must") {
          var any = S.ids.filter(function (i) { return i.sk === sn.k && (!f.own || api.owned(i.k)); }).sort(function (a, b) { return rank(b) - rank(a); });
          if (any.length) picks.push({ i: any[0], must: true, off: true });
        }
      });
      picks.sort(function (a, b) { return (b.must - a.must) || (rank(b.i) - rank(a.i)); });
      return picks.slice(0, f.size);
    }
    function finder() {
      if (!S.ids.length) return api.emptyData();
      var f = X.fd;
      var h = '<section class="card"><header><h2>Deck finder</h2><span class="muted small">Set the rules. For each Sinner the finder takes the best-rated Identity that fits.</span></header>' +
        "<h3>Status</h3><div class=\"chips\">" + KW.map(function (k) { return '<button class="chip" data-a="fdKw" data-k="' + k + '" aria-pressed="' + (f.kw.indexOf(k) >= 0) + '" style="--c:' + C.KEYWORDS[k] + '">' + cap(k) + "</button>"; }).join("") +
        '</div><p class="muted small" style="margin:0">No status picked means any. Two picked means Identities with either.</p>' +
        "<h3>Sinners</h3><div class=\"chips\">" + C.SINNERS.map(function (sn) {
          var st = f.st[sn.k] || "";
          return '<button class="tri" data-a="fdSin" data-k="' + sn.k + '" data-st="' + st + '" title="Tap to switch: allowed, must be in, left out">' + api.sbadge(sn.k) + esc(sn.n) + (st === "must" ? " ✓" : st === "never" ? " ✗" : "") + "</button>";
        }).join("") + '</div><p class="muted small" style="margin:0">Tap a Sinner once to make them a must, twice to leave them out, a third time to reset.</p>' +
        '<div class="filters"><label class="small muted">Team size<select id="fd-size" data-i="fdSet" data-k="size">' + [5, 6, 7, 8, 9, 10, 11, 12].map(function (n) { return opt(n, n + " Sinners", f.size); }).join("") + "</select></label>" +
        '<label class="small muted">Lowest rarity<select id="fd-rar" data-i="fdSet" data-k="rar">' + opt(0, "Any", f.rar) + opt(2, "00 and up", f.rar) + opt(3, "000 only", f.rar) + "</select></label>" +
        '<label class="check" style="align-self:end"><input type="checkbox" id="fd-own" data-i="fdSet" data-k="own"' + (f.own ? " checked" : "") + "><span>Only Identities I own</span></label></div></section>";
      var decks = [["Best fit", "The highest-rated Identity per Sinner that fits your rules.", buildDeck(score, 0)]];
      if (!f.own) decks.push(["Built on what you own", "Prefers Identities you already have, unless one you lack is far better.", buildDeck(function (i) { return score(i) + (api.owned(i.k) ? 30 : 0); }, 0)]);
      decks.push(["Second choices", "Each Sinner's next-best fit, for variety or when the first pick is busy.", buildDeck(score, 1)]);
      X.fdRes = decks;
      decks.forEach(function (d, ix) {
        var list = d[2].map(function (p) { return p.i; }), offs = d[2].filter(function (p) { return p.off; });
        h += '<section class="card"><header><h2>' + esc(d[0]) + '</h2><span class="muted small">' + esc(d[1]) + "</span></header>" + membersHtml(list) + summary(list) +
          (offs.length ? '<p class="muted small" style="margin:0">' + offs.map(function (p) { return esc(api.sinner(p.i.sk).n); }).join(", ") + " had nothing with that status, so their best Identity is used.</p>" : "") +
          api.statsHtml(list) + (list.length ? '<div class="row"><button class="btn small" data-a="fdSave" data-ix="' + ix + '">Save to my teams</button></div>' : "") + "</section>";
      });
      return h;
    }
    api.A.fdKw = function (el) { var k = el.getAttribute("data-k"), a = X.fd.kw, ix = a.indexOf(k); if (ix >= 0) a.splice(ix, 1); else a.push(k); api.render(); };
    api.A.fdSin = function (el) { var k = el.getAttribute("data-k"), st = X.fd.st[k] || ""; X.fd.st[k] = st === "" ? "must" : st === "must" ? "never" : ""; if (!X.fd.st[k]) delete X.fd.st[k]; api.render(); };
    api.I.fdSet = function (el) { var k = el.getAttribute("data-k"); X.fd[k] = k === "own" ? el.checked : +el.value; api.render(); };
    api.A.fdSave = function (el) {
      var d = X.fdRes[+el.getAttribute("data-ix")]; if (!d) return;
      var kwName = X.fd.kw.length ? X.fd.kw.map(cap).join(" / ") : "Finder";
      addTeam(kwName + " · " + d[0], d[2].map(function (p) { return p.i; }));
      api.render();
    };

    /* ---------- compare ---------- */
    function sources() {
      var out = S.teams.list.map(function (t) { return ["t:" + t.id, "My team: " + (t.name || "Team"), function () { return api.teamMembers(t); }]; });
      out.push(["r:own", "Suggested: best of what you own", function () { return K.bestTeam(S.ids, S.tiers, function () { return true; }, 7, true, S.roster.ids); }]);
      KW.forEach(function (k) {
        var pick = function (i) { return i.kw.indexOf(k) >= 0; };
        out.push(["r:" + k, "Suggested: strongest " + cap(k), function () { return K.bestTeam(S.ids, S.tiers, pick, 7, false); }]);
        out.push(["r:" + k + ":own", "Suggested: " + cap(k) + " from what you own", function () { return K.bestTeam(S.ids, S.tiers, pick, 7, true, S.roster.ids); }]);
      });
      return out;
    }
    function sinBars(list) {
      var st = K.teamStats(list, S.tiers), max = 0;
      Object.keys(C.SINS).forEach(function (s) { max = Math.max(max, st.sins[s] || 0); });
      return Object.keys(C.SINS).map(function (s) {
        var v = st.sins[s] || 0;
        return '<div class="hbar" style="--c:' + C.SINS[s] + '"><span>' + s + '</span><div class="bar"><i style="width:' + (max ? v / max * 100 : 0) + '%"></i></div><span class="num">' + v + "</span></div>";
      }).join("");
    }
    function compare() {
      if (!S.ids.length) return api.emptyData();
      var src = sources(), a = src.filter(function (x) { return x[0] === X.ca; })[0] || src[0], b = src.filter(function (x) { return x[0] === X.cb; })[0] || src[1] || src[0];
      var la = a ? a[2]() : [], lb = b ? b[2]() : [];
      function side(key, cur, list, label) {
        return '<div class="teamcard"><select id="cmp-' + key + '" data-i="cmpPick" data-k="' + key + '" aria-label="' + label + '">' + src.map(function (x) { return opt(x[0], x[1], cur); }).join("") + "</select>" +
          membersHtml(list) + summary(list) + "<h3>Sins in the deck</h3>" + sinBars(list) + api.statsHtml(list).replace(/^<div class="sinbar">[\s\S]*?<\/div>/, "") + "</div>";
      }
      var ka = la.map(function (i) { return i.k; }), kb = lb.map(function (i) { return i.k; });
      var both = la.filter(function (i) { return kb.indexOf(i.k) >= 0; }), onlyA = la.filter(function (i) { return kb.indexOf(i.k) < 0; }), onlyB = lb.filter(function (i) { return ka.indexOf(i.k) < 0; });
      return '<section class="card"><header><h2>Compare two teams</h2><span class="muted small">Your saved teams and the suggested ones. Sins count three copies of Skill 1, two of Skill 2, one of Skill 3.</span></header>' +
        '<div class="cmp">' + side("a", a && a[0], la, "First team") + side("b", b && b[0], lb, "Second team") + "</div></section>" +
        '<section class="card"><header><h2>What differs</h2></header><h3>In both</h3>' + membersHtml(both) + "<h3>Only in the first</h3>" + membersHtml(onlyA) + "<h3>Only in the second</h3>" + membersHtml(onlyB) + "</section>";
    }
    api.I.cmpPick = function (el) { if (el.getAttribute("data-k") === "a") X.ca = el.value; else X.cb = el.value; api.render(); };

    /* ---------- random ---------- */
    var RULES = [
      "No E.G.O above HE rank for the whole run.",
      "Deploy your Sinners in Sinner-number order.",
      "Spend nothing at the first shop you reach.",
      "Only 00 and 0 Identities, plus one 000 of your choice.",
      "Keep your starting E.G.O Gift until the end of the run.",
      "Your highest-rated Identity sits on the bench.",
      "Take the left-most path whenever there is a choice.",
      "Pick E.G.O Gifts of your theme status only, unless none are offered."
    ];
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function rollTeam(o) {
      var pool = S.ids.filter(function (i) { return (!o.own || api.owned(i.k)) && (!o.rar || i.r >= o.rar) && (!o.kw || i.kw.indexOf(o.kw) >= 0); });
      var by = {};
      shuffle(pool).forEach(function (i) { if (!by[i.sk]) by[i.sk] = i; });
      var list = shuffle(Object.keys(by).map(function (k) { return by[k]; })).slice(0, o.size);
      if (o.fill && list.length < o.size) {
        var used = {}; list.forEach(function (i) { used[i.sk] = 1; });
        shuffle(S.ids.filter(function (i) { return !used[i.sk] && (!o.own || api.owned(i.k)); })).forEach(function (i) { if (list.length < o.size && !used[i.sk]) { used[i.sk] = 1; list.push(i); } });
      }
      return list;
    }
    function random() {
      if (!S.ids.length) return api.emptyData();
      var r = X.rnd, team = (r.team || []).map(function (k) { return S.byKey[k]; }).filter(Boolean);
      var h = '<section class="card"><header><h2>Random team</h2><span class="muted small">One random Identity per Sinner.</span></header>' +
        '<div class="filters"><label class="small muted">Status<select id="rn-kw" data-i="rnSet" data-k="kw">' + opt("", "Any status", r.kw) + KW.map(function (k) { return opt(k, cap(k), r.kw); }).join("") + "</select></label>" +
        '<label class="small muted">Team size<select id="rn-size" data-i="rnSet" data-k="size">' + [5, 6, 7, 12].map(function (n) { return opt(n, n + " Sinners", r.size); }).join("") + "</select></label>" +
        '<label class="small muted">Lowest rarity<select id="rn-rar" data-i="rnSet" data-k="rar">' + opt(0, "Any", r.rar) + opt(2, "00 and up", r.rar) + opt(3, "000 only", r.rar) + "</select></label>" +
        '<label class="check" style="align-self:end"><input type="checkbox" id="rn-own" data-i="rnSet" data-k="own"' + (r.own ? " checked" : "") + "><span>Only Identities I own</span></label></div>" +
        '<div class="row"><button class="btn primary" data-a="rnRoll">Roll a team</button>' + (team.length ? '<button class="btn small ghost" data-a="rnSave" data-w="team">Save to my teams</button>' : "") + "</div>" +
        (team.length ? membersHtml(team) + summary(team) + api.statsHtml(team) : r.team ? '<div class="notice">Nothing fits those settings. Loosen them and roll again.</div>' : "") + "</section>";
      var md = r.md, mteam = md ? md.team.map(function (k) { return S.byKey[k]; }).filter(Boolean) : [];
      h += '<section class="card"><header><h2>Random Mirror Dungeon run</h2><span class="muted small">A theme status, a team from what you own, and two house rules for a fresh challenge.</span></header>' +
        '<div class="row"><button class="btn primary" data-a="rnMd">Roll a run</button>' + (md ? '<button class="btn small ghost" data-a="rnSave" data-w="md">Save the team</button>' : "") + "</div>" +
        (md ? '<div class="row"><span class="kw" style="--c:' + C.KEYWORDS[md.kw] + ';font-size:.9rem">' + cap(md.kw) + ' theme</span><span class="muted small">Pick ' + cap(md.kw) + " E.G.O Gifts where you can.</span></div>" + membersHtml(mteam) + summary(mteam) +
          "<h3>House rules</h3><ul class=\"small\" style=\"margin:0;padding-left:20px\">" + md.rules.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</section>";
      return h;
    }
    api.I.rnSet = function (el) { var k = el.getAttribute("data-k"); X.rnd[k] = k === "own" ? el.checked : k === "kw" ? el.value : +el.value; api.render(); };
    api.A.rnRoll = function () { var r = X.rnd; r.team = rollTeam({ own: r.own, rar: r.rar, kw: r.kw, size: r.size }).map(function (i) { return i.k; }); api.render(); };
    api.A.rnMd = function () {
      var own = S.ids.some(function (i) { return api.owned(i.k); });
      var kw = KW[Math.floor(Math.random() * KW.length)];
      var team = rollTeam({ own: own, kw: kw, size: 6, fill: true });
      X.rnd.md = { kw: kw, team: team.map(function (i) { return i.k; }), rules: shuffle(RULES).slice(0, 2) };
      api.render();
    };
    api.A.rnSave = function (el) {
      var md = el.getAttribute("data-w") === "md", keys = md ? X.rnd.md && X.rnd.md.team : X.rnd.team;
      if (!keys || !keys.length) return;
      addTeam(md ? "Random run · " + cap(X.rnd.md.kw) : "Random team", keys.map(function (k) { return S.byKey[k]; }).filter(Boolean));
      api.render();
    };

    /* ---------- section ---------- */
    var base = api.V.teams;
    api.V.teams = api.sectionView("teams");
    api.addTab("teams", "", "My teams", function () { return importCard() + base(); });
    api.addTab("teams", "finder", "Deck finder", finder);
    api.addTab("teams", "compare", "Compare", compare);
    api.addTab("teams", "random", "Random", random);
  });
})();
