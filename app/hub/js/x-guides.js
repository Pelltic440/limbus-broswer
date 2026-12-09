/* Guides section: the Mirror Dungeon guide and a run planner (Graces, Starlight, fusion goals, shopping list).
   Other guide and calculator tabs are added with api.addTab("guides", ...).
   Text lives in js/guides.js (window.LCBGuides.MD_GUIDE and GRACES). The plan is saved in the user document "mdplan". */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, esc = api.esc;
    var G = window.LCBGuides || {}, MD = G.MD_GUIDE, GR = G.GRACES || [];
    var GF = api.gifts;
    api.addDoc("mdplan", { kw: "", want: [], have: {}, grace: {}, star: 0, conv: 0, notes: "" });
    api.addNav("guides", "Guides", "Mirror Dungeon guide and run planner, boss notes, calculators");
    api.V.guides = api.sectionView("guides");
    var STATUS = Object.keys(C.KEYWORDS);
    var KWS = GF ? GF.KWS : STATUS;
    function kwCol(k) { return GF ? GF.kwCol(k) : (C.KEYWORDS[k] || "#888"); }
    function cap(k) { return k.charAt(0).toUpperCase() + k.slice(1); }
    function inline(t) {
      return esc(t).replace(/\[\[([a-z0-9\/-]*)\|([^\]]+)\]\]/g, function (m, h, l) { return '<a href="#' + h + '">' + l + "</a>"; });
    }

    /* ---------- shared: status coverage from the roster ---------- */
    function coverage() {
      return STATUS.map(function (kw) {
        var ids = S.ids.filter(function (i) { return i.kw.indexOf(kw) >= 0; });
        var mine = ids.filter(function (i) { return api.owned(i.k); });
        var good = mine.filter(function (i) { var t = S.tiers[i.k]; return t && t.score != null && t.score >= 73; });
        var sn = {}; mine.forEach(function (i) { sn[i.sk] = 1; });
        return { kw: kw, all: ids.length, mine: mine.length, good: good.length, sn: Object.keys(sn).length };
      }).sort(function (a, b) { return b.sn - a.sn || b.good - a.good || b.mine - a.mine; });
    }
    function coverageTable(pick) {
      var cov = coverage(), any = cov.some(function (c) { return c.mine; });
      if (!any) return '<p class="muted small">Mark the Identities you own on the <a href="#ids">Identities</a> page and this table will show which status your account is best set up for.</p>';
      return '<div class="scroll-x"><table class="plain covtable"><thead><tr><th>Status</th><th>Sinners you can fill</th><th>Identities you own</th><th>Rated A or better</th><th></th></tr></thead><tbody>' +
        cov.map(function (c, ix) {
          return "<tr" + (pick === c.kw ? ' class="on"' : "") + '><td><span class="kw" style="--c:' + kwCol(c.kw) + '">' + c.kw + "</span>" + (ix === 0 ? ' <span class="tag part">your best</span>' : "") + '</td><td class="num">' + c.sn + ' / 12<div class="bar"><i style="width:' + (c.sn / 12 * 100) + '%"></i></div></td><td class="num">' + c.mine + " of " + c.all + '</td><td class="num">' + c.good + "</td>" +
            '<td><button class="btn small ghost" data-a="mpTeam" data-k="' + c.kw + '">Build a team</button></td></tr>';
        }).join("") + "</tbody></table></div>" +
        '<p class="muted small" style="margin:6px 0 0">“Sinners you can fill” counts Sinners with at least one Identity of that status that you own. “Build a team” opens the Deck finder set to twelve Sinners from what you own.</p>';
    }
    api.A.mpTeam = function (el) {
      var k = el.getAttribute("data-k");
      if (S.tmx && S.tmx.fd) { S.tmx.fd.kw = C.KEYWORDS[k] ? [k] : []; S.tmx.fd.size = 12; S.tmx.fd.own = true; S.tmx.fd.rar = 0; S.tmx.fd.st = {}; }
      location.hash = "#teams/finder";
    };

    /* ---------- the guide ---------- */
    function table(t) {
      return '<div class="scroll-x"><table class="plain"><thead><tr>' + t.head.map(function (x) { return "<th>" + esc(x) + "</th>"; }).join("") + "</tr></thead><tbody>" +
        t.rows.map(function (r) { return "<tr>" + r.map(function (x, i) { return "<td" + (i ? "" : ' class="strong"') + ">" + esc(x) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
    }
    function graceTable() {
      return '<div class="scroll-x"><table class="plain"><thead><tr><th>Grace</th><th>Starlight</th><th>What it does</th></tr></thead><tbody>' +
        GR.map(function (g) { return '<tr><td class="strong">' + esc(g.n) + '</td><td class="num">' + g.c + "</td><td>" + esc(g.d) + "</td></tr>"; }).join("") +
        "</tbody></table></div><p class=\"muted small\" style=\"margin:6px 0 0\">Short versions of the in-game text. Graces also have stronger levels that cost more Starlight; this table lists the first level.</p>";
    }
    function section(s) {
      var h = '<section class="card guide" id="md-' + s.id + '"><h2>' + esc(s.h) + "</h2>";
      (s.p || []).forEach(function (p) { h += "<p>" + inline(p) + "</p>"; });
      if (s.table) h += table(s.table);
      if (s.graces) h += graceTable();
      (s.p2 || []).forEach(function (p) { h += "<p>" + inline(p) + "</p>"; });
      if (s.list) h += (s.id === "first" ? '<ol class="steps">' : '<ul class="steps">') + s.list.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + (s.id === "first" ? "</ol>" : "</ul>");
      if (s.tips) h += '<div class="tips"><b>Tips</b><ul>' + s.tips.map(function (x) { return "<li>" + inline(x) + "</li>"; }).join("") + "</ul></div>";
      if (s.id === "team") h += "<h3>Your account, by status</h3>" + coverageTable();
      return h + "</section>";
    }
    function progressNote() {
      var st = S.tracker.story || {}, done = C.CANTOS.filter(function (c) { return st[c[0]]; }), last = done.length ? done[done.length - 1][1] : "";
      if (st.c9) return "Hard is open for you: your Tracker shows Canto IX cleared.";
      if (st.c2) return "Normal is open for you. Hard opens after Canto IX; your Tracker shows " + last + " as your latest cleared Canto.";
      return "Normal opens after Canto II and Hard after Canto IX. Tick the Cantos you have cleared on the Tracker page and this note will follow along.";
    }
    function guide() {
      if (!MD) return '<div class="notice">The guide text did not load.</div>';
      var h = '<section class="card"><header><h2>' + esc(MD.title) + '</h2><span class="muted small">' + esc(MD.version) + " · checked " + esc(api.fmtDate(MD.checked)) + "</span></header>" +
        '<div class="notice small">' + esc(progressNote()) + "</div>" +
        '<nav class="toc" aria-label="Sections">' + MD.sections.map(function (s) { return '<button class="btn small ghost" data-a="gdJump" data-id="md-' + s.id + '">' + esc(s.h) + "</button>"; }).join("") + "</nav>" +
        '<p class="muted small" style="margin:0">Game facts come from the Limbus Company wiki. Tips are the hub’s advice for a beginner on Normal, not rules. No story spoilers.</p></section>';
      MD.sections.forEach(function (s) { h += section(s); });
      return h;
    }
    api.A.gdJump = function (el) { var n = document.getElementById(el.getAttribute("data-id")); if (n && n.scrollIntoView) n.scrollIntoView({ block: "start" }); };

    /* ---------- run planner ---------- */
    function plan() {
      var p = S.mdplan;
      if (!Array.isArray(p.want)) p.want = [];
      if (!p.have || typeof p.have !== "object") p.have = {};
      if (!p.grace || typeof p.grace !== "object") p.grace = {};
      if (KWS.indexOf(p.kw) < 0) p.kw = "";
      p.star = Math.max(0, +p.star || 0); p.conv = Math.max(0, +p.conv || 0);
      return p;
    }
    function save() { api.saveUser("mdplan"); }
    function graceMath(p) {
      var spent = 0, cost = 200;
      GR.forEach(function (g) { if (p.grace[g.n]) spent += g.c; });
      if (p.grace["Star of the Beginning"]) cost += 150;
      if (p.grace["Star-shower"]) cost += 400;
      cost += p.conv * 5;
      return { spent: spent, cost: cost, left: p.star - spent - p.conv };
    }
    function graceCard(p) {
      var m = graceMath(p);
      return '<section class="card"><header><h2>Graces and Starlight</h2><span class="muted small">Tick the Graces you plan to buy. The totals use the first level of each Grace.</span></header>' +
        '<div class="gracelist">' + GR.map(function (g, ix) {
          return '<label class="check' + (p.grace[g.n] ? " done" : "") + '"><input type="checkbox" id="mp-gr-' + ix + '" data-i="mpGrace" data-k="' + esc(g.n) + '"' + (p.grace[g.n] ? " checked" : "") + "><span><b>" + esc(g.n) + '</b> <span class="num muted">' + g.c + "</span><br><span class=\"small muted\">" + esc(g.d) + "</span></span></label>";
        }).join("") + "</div>" +
        '<div class="filters"><label class="small muted">Starlight you have<input class="field num" type="number" min="0" inputmode="numeric" id="mp-star" data-i="mpNum" data-k="star" value="' + (p.star || "") + '" placeholder="e.g. 1200"></label>' +
        '<label class="small muted">Starlight to turn into Cost<input class="field num" type="number" min="0" inputmode="numeric" id="mp-conv" data-i="mpNum" data-k="conv" value="' + (p.conv || "") + '" placeholder="0"></label></div>' +
        '<div class="stats"><div class="stat"><span class="muted small">Spent on Graces</span><b class="num">' + m.spent + '</b></div><div class="stat"><span class="muted small">Starting Cost</span><b class="num">' + m.cost + "</b></div>" +
        (p.star ? '<div class="stat"><span class="muted small">Starlight left</span><b class="num' + (m.left < 0 ? " bad" : "") + '">' + m.left + "</b></div>" : "") + "</div>" +
        (p.star && m.left < 0 ? '<div class="notice small">That is more Starlight than you have. Untick a Grace or convert less.</div>' : "") +
        '<p class="muted small" style="margin:0">Starting Cost = 200, +150 with Star of the Beginning, +400 with Star-shower, +5 for each Starlight you convert. A full Normal run gives back about 75 Starlight.</p></section>';
    }
    function wantBtn(p, g) {
      var on = p.want.indexOf(g.k) >= 0;
      return '<button class="own-toggle" data-a="mpWant" data-k="' + esc(g.k) + '" aria-pressed="' + on + '" aria-label="' + (on ? "In your plan" : "Add to your plan") + ": " + esc(g.n) + '" title="' + (on ? "Remove from plan" : "Add to plan") + '">' + (on ? "✓" : "+") + "</button>";
    }
    function recipeLine(p, g) {
      var parts = api.giftParts(g), nested = parts.length !== g.rec.length;
      return '<div class="planrow">' + wantBtn(p, g) + '<div class="grow">' + api.giftChip(g) + '<div class="recipe small"><span class="muted">Fuse:</span> ' + g.rec.map(api.giftNameChip).join('<span class="plus">+</span>') + "</div>" +
        (nested ? '<div class="small muted">From scratch: ' + parts.map(esc).join(", ") + "</div>" : "") + '<div class="small">' + esc(g.d) + "</div></div></div>";
    }
    function recipesCard(p) {
      if (!GF) return "";
      var kw = p.kw, mine = GF.list.filter(function (g) { return g.rec && g.kw === kw; }).sort(function (a, b) { return b.c - a.c; });
      var other = GF.list.filter(function (g) { return g.rec && g.kw !== kw; }).sort(function (a, b) { return a.kw.localeCompare(b.kw) || b.c - a.c; });
      var look = GF.list.filter(function (g) { return !g.rec && g.kw === kw && (g.t === "III" || g.t === "IV" || g.t === "V"); }).sort(function (a, b) { return b.c - a.c; });
      return '<section class="card"><header><h2>' + esc(cap(kw)) + " recipe gifts</h2><span class=\"muted small\">Tap + to add a gift to your plan. Your shopping list is built from these.</span></header>" +
        (mine.length ? mine.map(function (g) { return recipeLine(p, g); }).join("") : '<div class="notice small">No fixed recipes make a ' + esc(kw) + " gift. Look for the gifts below in shops instead.</div>") +
        (look.length ? "<h3>Strong " + esc(kw) + ' gifts to look for in shops</h3><div class="members">' + look.map(function (g) { return api.giftChip(g); }).join("") + "</div>" : "") +
        '<details><summary>Recipes for other statuses (' + other.length + ")</summary>" + other.map(function (g) { return recipeLine(p, g); }).join("") + "</details></section>";
    }
    function shoppingCard(p) {
      if (!GF) return "";
      var want = p.want.map(function (k) { return GF.byKey[k]; }).filter(function (g) { return g && g.rec; });
      if (!want.length) return '<section class="card"><header><h2>Shopping list</h2></header><p class="muted small" style="margin:0">Add recipe gifts with + and the gifts you need to buy or find will be listed here.</p></section>';
      var need = {}, order = [], steps = [];
      function walk(g) {
        g.rec.forEach(function (n) {
          var x = GF.byName[n]; if (!x) return;
          if (x.rec) walk(x); else { if (!need[x.k]) { need[x.k] = 0; order.push(x); } need[x.k]++; }
        });
        if (steps.indexOf(g) < 0) steps.push(g);
      }
      want.forEach(walk);
      var got = order.filter(function (g) { return p.have[g.k]; }).length, total = 0;
      order.forEach(function (g) { total += g.c * need[g.k]; });
      return '<section class="card"><header><h2>Shopping list</h2><span class="muted small">' + got + " of " + order.length + " parts ticked · buying every part at shop price: " + total + " Cost</span></header>" +
        '<div class="shoplist">' + order.map(function (g) {
          return '<label class="check' + (p.have[g.k] ? " done" : "") + '"><input type="checkbox" id="mp-have-' + esc(g.k) + '" data-i="mpHave" data-k="' + esc(g.k) + '"' + (p.have[g.k] ? " checked" : "") + "><span>" + GF.tierTag(g.t) + " " + esc(g.n) + (need[g.k] > 1 ? " ×" + need[g.k] : "") + ' <span class="muted small num">' + g.c + "</span></span></label>";
        }).join("") + "</div>" +
        "<h3>Fusion order</h3><ol class=\"steps\">" + steps.map(function (g) { return "<li>Fuse <b>" + esc(g.n) + "</b> from " + g.rec.map(esc).join(" + ") + ".</li>"; }).join("") + "</ol>" +
        '<div class="row"><button class="btn small ghost" data-a="mpUntick">Untick everything (new run)</button><button class="btn small ghost" data-a="mpClear">Remove all goals</button></div></section>';
    }
    function planner() {
      var p = plan();
      var h = '<section class="card"><header><h2>Mirror Dungeon run planner</h2><span class="muted small">Choose a status, your Graces and the recipe gifts you are going for. The plan is saved; tick parts off as you find them during a run.</span></header>' +
        '<div class="kwpick">' + KWS.map(function (k) {
          return '<button class="kwbtn' + (p.kw === k ? " on" : "") + '" data-a="mpKw" data-k="' + k + '" style="--c:' + kwCol(k) + '" aria-pressed="' + (p.kw === k) + '">' + esc(cap(k)) + "</button>";
        }).join("") + "</div>";
      if (!p.kw) h += '<p class="muted small" style="margin:0">Not sure which status? This table counts what you own:</p>' + coverageTable();
      else if (C.KEYWORDS[p.kw]) {
        var c = coverage().filter(function (x) { return x.kw === p.kw; })[0];
        h += '<div class="row"><span>You own ' + c.mine + " " + esc(p.kw) + " Identities across " + c.sn + " of 12 Sinners (" + c.good + ' rated A or better).</span><button class="btn small" data-a="mpTeam" data-k="' + p.kw + '">Build a team for it</button></div>';
      } else h += '<p class="muted small" style="margin:0">' + esc(cap(p.kw)) + " is a damage type: these gifts help any Identity whose skills deal " + esc(p.kw) + " damage, whatever their status.</p>";
      h += '<p class="muted small" style="margin:0">Starting gift: choose the ' + (p.kw ? esc(cap(p.kw)) : "status you pick") + ' category. <a href="#guides">Read the full guide</a></p></section>';
      h += graceCard(p);
      if (p.kw) h += recipesCard(p);
      h += shoppingCard(p);
      h += '<section class="card"><header><h2>Notes</h2></header><textarea class="field" id="mp-notes" rows="4" data-i="mpNotes" placeholder="Anything to remember for your next run" aria-label="Run notes">' + esc(p.notes || "") + "</textarea></section>";
      return h;
    }
    api.A.mpKw = function (el) { var p = plan(), k = el.getAttribute("data-k"); p.kw = p.kw === k ? "" : k; save(); api.render(); };
    api.I.mpGrace = function (el) { var p = plan(), k = el.getAttribute("data-k"); if (el.checked) p.grace[k] = 1; else delete p.grace[k]; save(); api.render(); };
    api.I.mpNum = function (el) { var p = plan(), k = el.getAttribute("data-k"); p[k] = Math.max(0, Math.min(99999, parseInt(el.value, 10) || 0)); save(); api.render(); };
    api.A.mpWant = function (el) {
      var p = plan(), k = el.getAttribute("data-k"), ix = p.want.indexOf(k);
      if (ix >= 0) p.want.splice(ix, 1); else p.want.push(k);
      save(); api.render();
    };
    api.I.mpHave = function (el) { var p = plan(), k = el.getAttribute("data-k"); if (el.checked) p.have[k] = 1; else delete p.have[k]; save(); api.render(); };
    api.A.mpUntick = function () { plan().have = {}; save(); api.render(); api.toast("All parts unticked."); };
    api.A.mpClear = function () { var p = plan(); p.want = []; p.have = {}; save(); api.render(); api.toast("Goals removed."); };
    api.I.mpNotes = function (el) { plan().notes = el.value.slice(0, 4000); save(); };

    api.addTab("guides", "", "Mirror Dungeon", guide);
    api.addTab("guides", "mdplan", "Run planner", planner);
  });
})();
