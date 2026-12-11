/* Identity stats: HP, Speed, Defense and damage resistances on the Identity sheet, Database > Compare IDs (up to four
   Identities side by side) and Teams > Counter finder (rank Identities against an enemy's Sin resistances and the
   damage types it attacks with). Data: data/stats.js (window.LCBData.stats, built from docs/idstats.txt).
   The compare list is saved in the personal "tools" document as tools.cmp. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, esc = api.esc;
    var ST = (window.LCBData && window.LCBData.stats) || null, D = (ST && ST.ids) || {};
    var SINS = Object.keys(C.SINS), TYPES = ["Slash", "Pierce", "Blunt"];
    var MULT = { Fatal: 2, Weak: 1.5, Normal: 1, Endure: 0.75, "Ineff.": 0.5 };
    var BOSSES = (window.LCBGuides && window.LCBGuides.BOSSES) || [];
    if (api.DEF.tools && !api.DEF.tools.cmp) { api.DEF.tools.cmp = []; if (!S.tools.cmp) S.tools.cmp = []; }

    function cap() { var c = 40, st = S.tracker.story || {}; ["c5", "c6", "c7", "c8"].forEach(function (k) { if (st[k]) c += 5; }); return c; }
    function hpAt(k, lv) { var d = D[k]; return d ? Math.floor(d[0] + d[1] * lv) : null; }
    function resCell(w) { return '<span class="res-' + w.replace(".", "") + '">' + esc(w) + "</span>"; }
    function resOf(k) { var d = D[k]; return d ? [d[5], d[6], d[7]] : null; }
    function rarity(r) { return r === 3 ? "000" : r === 2 ? "00" : "0"; }
    function save() { api.saveUser("tools"); }
    function cmpList() { if (!Array.isArray(S.tools.cmp)) S.tools.cmp = []; S.tools.cmp = S.tools.cmp.filter(function (k) { return S.byKey[k]; }).slice(0, 4); return S.tools.cmp; }

    /* ---------- Identity sheet ---------- */
    api.HOOKS.sheet.push(function (i) {
      var d = D[i.k]; if (!d) return "";
      var o = S.roster.ids[i.k] || {}, lv = o.l || cap(), inCmp = cmpList().indexOf(i.k) >= 0;
      return '<div><h3>Combat stats</h3><div class="row small"><span>HP ' + hpAt(i.k, lv) + ' <span class="muted">at level ' + lv + (o.l ? "" : " (your level cap)") + "</span></span><span>·</span><span>Speed " + d[2] + "–" + d[3] + "</span><span>·</span><span>Defense level " + (d[4] >= 0 ? "+" : "") + d[4] + "</span></div>" +
        '<div class="row small"><span class="muted">Damage taken:</span>' + TYPES.map(function (t, ix) { return "<span>" + t + " " + resCell(d[5 + ix]) + "</span>"; }).join("") + "</div>" +
        '<div class="row"><button class="btn small ghost" data-a="cmpAdd" data-k="' + esc(i.k) + '"' + (inCmp ? " disabled" : "") + ">" + (inCmp ? "In Compare" : "Add to Compare") + "</button></div></div>";
    });

    /* ---------- Database > Compare IDs ---------- */
    var X = S.stx = { sk: "", lv: 0 };
    function compare() {
      var list = cmpList(), lv = X.lv || cap();
      var h = '<section class="card"><header><h2>Compare Identities</h2><span class="muted small">Up to four side by side. Add from here or with “Add to Compare” on any Identity’s sheet.</span></header>' +
        '<div class="filters"><select id="cx-sk" data-i="cxSk" aria-label="Sinner"><option value="">Pick a Sinner…</option>' + C.SINNERS.map(function (s) { return '<option value="' + s.k + '"' + (X.sk === s.k ? " selected" : "") + ">" + esc(s.n) + "</option>"; }).join("") + "</select>" +
        '<select id="cx-id" data-i="cxAdd" aria-label="Identity"' + (X.sk ? "" : " disabled") + '><option value="">' + (X.sk ? "Add an Identity…" : "Pick a Sinner first") + "</option>" +
        S.ids.filter(function (i) { return i.sk === X.sk && list.indexOf(i.k) < 0; }).map(function (i) { return '<option value="' + esc(i.k) + '">' + esc(i.n) + (api.owned(i.k) ? " ✓" : "") + "</option>"; }).join("") + "</select>" +
        '<label class="small muted">HP at level<select id="cx-lv" data-i="cxLv">' + [30, 35, 40, 45, 50, 55, 60, 65, 70].map(function (n) { return '<option value="' + n + '"' + (lv === n ? " selected" : "") + ">" + n + (n === cap() ? " (your cap)" : "") + "</option>"; }).join("") + "</select></label></div>" +
        (list.length ? '<div class="row"><button class="btn small ghost" data-a="cmpClear">Clear all</button></div>' : "") + "</section>";
      if (!list.length) return h + '<section class="card"><p class="muted small" style="margin:0">Nothing to compare yet.</p></section>';
      var ids = list.map(function (k) { return S.byKey[k]; });
      function best(vals, high) { var v = vals.filter(function (x) { return x != null; }); if (v.length < 2) return null; return high ? Math.max.apply(null, v) : Math.min.apply(null, v); }
      function row(label, cells, raw, high) {
        var b = raw ? best(raw, high !== false) : null;
        return "<tr><th>" + esc(label) + "</th>" + cells.map(function (c, ix) { return "<td" + (b != null && raw[ix] === b && raw.filter(function (x) { return x === b; }).length < raw.length ? ' class="best"' : "") + ">" + c + "</td>"; }).join("") + "</tr>";
      }
      var hp = ids.map(function (i) { return hpAt(i.k, lv); }), spd = ids.map(function (i) { return D[i.k] ? D[i.k][3] : null; }), def = ids.map(function (i) { return D[i.k] ? D[i.k][4] : null; });
      var tiers = ids.map(function (i) { var t = S.tiers[i.k]; return t && t.score != null ? t.score : null; });
      var sc = (window.LCBData && window.LCBData.schema && window.LCBData.schema.costs) || {};
      h += '<section class="card"><div class="scroll-x"><table class="plain cmpids"><thead><tr><th></th>' + ids.map(function (i) {
        var sn = api.sinner(i.sk);
        return '<th style="--c:' + sn.c + '"><span class="who">' + api.sbadge(sn.k) + esc(sn.n) + '</span><button class="linkbtn" data-a="open" data-k="' + esc(i.k) + '">' + esc(i.n) + '</button><button class="btn small ghost" data-a="cmpDel" data-k="' + esc(i.k) + '" aria-label="Remove ' + esc(i.n) + '">Remove</button></th>';
      }).join("") + "</tr></thead><tbody>" +
        row("Rarity", ids.map(function (i) { return rarity(i.r); })) +
        row("Tier", ids.map(function (i) { return api.tierBadge(i.k) + (S.tiers[i.k] && S.tiers[i.k].score != null ? ' <span class="muted small num">' + S.tiers[i.k].score + "</span>" : ""); }), tiers) +
        row("Status", ids.map(function (i) { return api.kwChips(i) || '<span class="muted small">none</span>'; })) +
        row("Skill Sins", ids.map(function (i) { return i.s.map(function (s) { return '<i class="dot" style="--c:' + C.SINS[s] + '" title="' + s + '"></i>' + esc(s); }).join("<br>"); })) +
        row("Defense Sin", ids.map(function (i) { return i.d ? '<i class="dot" style="--c:' + C.SINS[i.d] + '"></i>' + esc(i.d) : "–"; })) +
        row("HP at level " + lv, ids.map(function (i) { var v = hpAt(i.k, lv); return v == null ? "–" : '<span class="num">' + v + "</span>"; }), hp) +
        row("Speed", ids.map(function (i) { var d = D[i.k]; return d ? '<span class="num">' + d[2] + "–" + d[3] + "</span>" : "–"; }), spd) +
        row("Defense level", ids.map(function (i) { var d = D[i.k]; return d ? '<span class="num">' + (d[4] >= 0 ? "+" : "") + d[4] + "</span>" : "–"; }), def) +
        TYPES.map(function (t, ix) { var raw = ids.map(function (i) { return D[i.k] ? MULT[D[i.k][5 + ix]] : null; }); return row(t + " taken", ids.map(function (i) { return D[i.k] ? resCell(D[i.k][5 + ix]) : "–"; }), raw, false); }).join("") +
        row("Schemacraft cost", ids.map(function (i) { return sc[i.k] != null ? '<span class="num">' + sc[i.k] + "</span>" : "–"; })) +
        row("Released", ids.map(function (i) { return esc(api.fmtDate(i.rel)) + '<br><span class="muted small">' + esc(C.seasonLabel(i.se)) + "</span>"; })) +
        row("Yours", ids.map(function (i) { var o = S.roster.ids[i.k]; return o ? "Owned" + (o.u ? " · Uptie " + ["", "I", "II", "III", "IV"][o.u] : "") + (o.l ? " · Lv " + o.l : "") : '<span class="muted">Not owned</span>'; })) +
        "</tbody></table></div>" +
        '<p class="muted small" style="margin:0">Highlighted: the best of the group. HP = base HP + growth × level. Stats from the Limbus Company wiki (List of Identities/Data), read ' + esc(api.fmtDate(ST.asOf)) + ".</p></section>";
      return h;
    }
    api.I.cxSk = function (el) { X.sk = el.value; api.render(); };
    api.I.cxAdd = function (el) { var l = cmpList(); if (el.value && l.length < 4 && l.indexOf(el.value) < 0) { l.push(el.value); save(); } else if (l.length >= 4) api.toast("Four already: remove one first."); api.render(); };
    api.I.cxLv = function (el) { X.lv = +el.value || 0; api.render(); };
    api.A.cmpAdd = function (el) {
      var l = cmpList(), k = el.getAttribute("data-k");
      if (l.indexOf(k) >= 0) return;
      if (l.length >= 4) { api.toast("Compare holds four: remove one first."); return; }
      l.push(k); save(); api.toast("Added to Compare (Database > Compare IDs).");
      el.disabled = true; el.textContent = "In Compare";
    };
    api.A.cmpDel = function (el) { var k = el.getAttribute("data-k"); S.tools.cmp = cmpList().filter(function (x) { return x !== k; }); save(); api.render(); };
    api.A.cmpClear = function () { S.tools.cmp = []; save(); api.render(); };

    /* ---------- Teams > Counter finder ---------- */
    var Y = S.ctx = { sins: {}, atk: {}, boss: "", own: false, rar: 0, kw: "", sort: "both" };
    SINS.forEach(function (s) { Y.sins[s] = 1; });
    var STEPS = [2, 1.75, 1.5, 1.25, 1.2, 1.1, 1, 0.8, 0.75, 0.5];
    function word(v) { return v >= 2 ? "Fatal" : v > 1 ? "Weak" : v === 1 ? "Normal" : v >= 0.75 ? "Endure" : "Ineff."; }
    function offense(i) { return (3 * (Y.sins[i.s[0]] || 1) + 2 * (Y.sins[i.s[1]] || 1) + (Y.sins[i.s[2]] || 1)) / 6; }
    function defense(i) {
      var types = TYPES.filter(function (t) { return Y.atk[t]; }), r = resOf(i.k);
      if (!types.length || !r) return null;
      return types.reduce(function (a, t) { return a + MULT[r[TYPES.indexOf(t)]]; }, 0) / types.length;
    }
    function shownBosses() {
      var st = S.tracker.story || {};
      return BOSSES.filter(function (b) { return st[C.unlockOf(b.canto)]; });
    }
    function counters() {
      var bl = shownBosses();
      var h = '<section class="card"><header><h2>Counter finder</h2><span class="muted small">Set an enemy’s weaknesses and the damage it deals; get the Identities that hit it hardest and take its hits best.</span></header>' +
        (bl.length ? '<label class="small muted">Fill in from a boss you have met<select id="ct-boss" data-i="ctBoss"><option value="">Choose a boss…</option>' + bl.map(function (b) {
          return b.parts.map(function (p, ix) { var v = b.k + ":" + ix; return '<option value="' + v + '"' + (Y.boss === v ? " selected" : "") + ">" + esc(b.n) + (b.parts.length > 1 ? " – " + esc(p.n) : "") + "</option>"; }).join("");
        }).join("") + "</select></label>" : "") +
        "<h3>Its Sin resistances</h3>" + '<div class="sinsel">' + SINS.map(function (s) {
          return '<label class="small" style="--c:' + C.SINS[s] + '"><span><i class="dot" style="--c:' + C.SINS[s] + '"></i>' + s + '</span><select id="ct-' + s + '" data-i="ctSin" data-k="' + s + '">' + STEPS.map(function (v) { return '<option value="' + v + '"' + (Y.sins[s] === v ? " selected" : "") + ">" + word(v) + " ×" + v + "</option>"; }).join("") + "</select></label>";
        }).join("") + "</div>" +
        "<h3>It attacks with</h3>" + '<div class="chips">' + TYPES.map(function (t) { return '<button class="chip" data-a="ctAtk" data-k="' + t + '" aria-pressed="' + !!Y.atk[t] + '">' + t + "</button>"; }).join("") + "</div>" +
        '<div class="filters"><label class="check"><input type="checkbox" id="ct-own" data-i="ctOwn"' + (Y.own ? " checked" : "") + "><span>Only Identities I own</span></label>" +
        '<select id="ct-rar" data-i="ctSet" data-k="rar" aria-label="Rarity"><option value="0">Any rarity</option><option value="3"' + (Y.rar === 3 ? " selected" : "") + ">000 only</option><option value=\"2\"" + (Y.rar === 2 ? " selected" : "") + ">00 and up</option></select>" +
        '<select id="ct-kw" data-i="ctSet" data-k="kw" aria-label="Status"><option value="">Any status</option>' + Object.keys(C.KEYWORDS).map(function (k) { return '<option value="' + k + '"' + (Y.kw === k ? " selected" : "") + ">" + k.charAt(0).toUpperCase() + k.slice(1) + "</option>"; }).join("") + "</select>" +
        '<select id="ct-sort" data-i="ctSet" data-k="sort" aria-label="Order"><option value="both"' + (Y.sort === "both" ? " selected" : "") + '>Best overall</option><option value="off"' + (Y.sort === "off" ? " selected" : "") + '>Hits hardest</option><option value="def"' + (Y.sort === "def" ? " selected" : "") + ">Takes least</option></select>" +
        '<button class="btn small ghost" data-a="ctReset">Reset</button></div>' +
        '<p class="muted small" style="margin:0">“Hits” is the average Sin multiplier of the Identity’s skills (Skill 1 counts three times, Skill 2 twice, Skill 3 once). “Takes” is its resistance to the damage types you picked (lower is better). The hub has no data on which damage type each skill deals, so check that on the Identity’s skills in game.</p></section>';
      var list = S.ids.filter(function (i) {
        return (!Y.own || api.owned(i.k)) && (!Y.rar || i.r >= Y.rar) && (!Y.kw || i.kw.indexOf(Y.kw) >= 0);
      }).map(function (i) {
        var o = offense(i), d = defense(i), t = S.tiers[i.k], ts = t && t.score != null ? t.score : 0;
        return { i: i, o: o, d: d, v: d == null ? o : o / d, ts: ts };
      });
      list.sort(function (a, b) {
        if (Y.sort === "off") return b.o - a.o || b.ts - a.ts;
        if (Y.sort === "def") return (a.d == null ? 9 : a.d) - (b.d == null ? 9 : b.d) || b.o - a.o || b.ts - a.ts;
        return b.v - a.v || b.ts - a.ts;
      });
      var top = list.slice(0, 24);
      h += '<section class="card"><header><h2>Best matches</h2><span class="muted small">' + list.length + " Identities checked · top " + top.length + "</span></header>" +
        (top.length ? '<div class="ctlist">' + top.map(function (x, n) {
          return '<div class="ctrow"><span class="num muted">' + (n + 1) + "</span>" + api.idChip(x.i) + '<span class="ctnum" title="Average Sin multiplier of its skills">Hits <b class="num">×' + x.o.toFixed(2) + "</b></span>" +
            (x.d != null ? '<span class="ctnum" title="Damage it takes from the chosen types">Takes <b class="num">×' + x.d.toFixed(2) + "</b></span>" : "") + api.tierBadge(x.i.k) + "</div>";
        }).join("") + "</div>" : '<div class="notice">Nothing matches those filters.</div>') + "</section>";
      return h;
    }
    api.I.ctBoss = function (el) {
      Y.boss = el.value;
      var m = /^(.+):(\d+)$/.exec(el.value), b = m && BOSSES.filter(function (x) { return x.k === m[1]; })[0];
      if (b) { var p = b.parts[+m[2]] || b.parts[0]; SINS.forEach(function (s, ix) { Y.sins[s] = p.sins[ix]; }); }
      api.render();
    };
    api.I.ctSin = function (el) { Y.sins[el.getAttribute("data-k")] = +el.value || 1; Y.boss = ""; api.render(); };
    api.A.ctAtk = function (el) { var t = el.getAttribute("data-k"); Y.atk[t] = !Y.atk[t]; api.render(); };
    api.I.ctOwn = function (el) { Y.own = el.checked; api.render(); };
    api.I.ctSet = function (el) { var k = el.getAttribute("data-k"); Y[k] = k === "rar" ? +el.value || 0 : el.value; api.render(); };
    api.A.ctReset = function () { SINS.forEach(function (s) { Y.sins[s] = 1; }); Y.atk = {}; Y.boss = ""; Y.own = false; Y.rar = 0; Y.kw = ""; Y.sort = "both"; api.render(); };

    if (ST) {
      api.addTab("db", "compare", "Compare IDs", compare);
      api.addTab("teams", "counters", "Counter finder", counters, 2);
    }
  });
})();
