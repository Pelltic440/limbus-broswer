/* E.G.O: Database > E.G.O tab, owned E.G.O with Threadspin, E.G.O slots in teams with a Sin cost check,
   E.G.O on the release timeline, and each Sinner's E.G.O on the Identity sheet.
   Data: data/ego.js (window.LCBData.ego), built from docs/ego.txt. Ownership lives in the roster document as roster.ego. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, K = api.K, esc = api.esc;
    var RANKS = ["ZAYIN", "TETH", "HE", "WAW", "ALEPH"], SINS = Object.keys(C.SINS);
    var D = (window.LCBData && window.LCBData.ego) || {};
    var ALL = [], BY = {};
    C.SINNERS.forEach(function (sn) {
      (D[sn.k] || []).forEach(function (e) {
        var o = { k: e.k, sk: sn.k, n: e.n, r: e.r, s: e.s, c: e.c || {}, sp: e.sp || [], res: e.res || [], rel: e.rel, se: e.se, src: e.src || "", ab: e.ab || "" };
        ALL.push(o); BY[o.k] = o;
      });
    });
    api.egoList = ALL; api.egoByKey = BY;
    if (!ALL.length) return;

    var X = S.egx = { sk: "", r: "", s: "", need: "", own: "", src: "", sort: "sinner", open: null };
    var SRC = { base: "Starting E.G.O", pass: "Battle or Season Pass", extract: "Extraction", event: "Event reward", collab: "Collaboration" };
    function srcType(e) {
      var s = e.src.toLowerCase();
      if (e.se === "base") return "base";
      if (e.se === "collab" || /limited/.test(s)) return "collab";
      if (/pass/.test(s)) return "pass";
      if (/^extraction$/.test(s)) return "extract";
      return "event";
    }
    function own(k) { return !!(S.roster.ego && S.roster.ego[k]); }
    function total(e) { var t = 0; SINS.forEach(function (s) { t += e.c[s] || 0; }); return t; }
    function rankTag(r) { return '<span class="rank r-' + r + '">' + r + "</span>"; }
    function sinTag(s) { return '<span class="sinpill" style="--c:' + C.SINS[s] + '"><i class="dot" style="--c:' + C.SINS[s] + '"></i>' + s + "</span>"; }
    function costHtml(c) {
      return '<span class="costs">' + SINS.filter(function (s) { return c[s]; }).map(function (s) {
        return '<span class="cost" title="' + s + " ×" + c[s] + '"><i class="dot" style="--c:' + C.SINS[s] + '"></i>' + c[s] + "</span>";
      }).join("") + "</span>";
    }
    function resWord(v) { return v > 1.5 ? "Fatal" : v > 1 ? "Weak" : v === 1 ? "Normal" : v >= 0.75 ? "Endure" : v > 0 ? "Ineff." : "Immune"; }
    function opt(v, l, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(l) + "</option>"; }
    function seLabel(se) { return se === "base" ? "Starting E.G.O" : se === "collab" ? "Collaboration" : C.seasonLabel(se); }
    function egoChip(e, extra) {
      var sn = api.sinner(e.sk);
      return '<button class="idchip egochip' + (own(e.k) ? " owned" : "") + '" data-a="egGo" data-k="' + esc(e.k) + '" style="--c:' + sn.c + '">' +
        '<span class="who">' + api.sbadge(e.sk) + esc(sn.n) + "</span>" + rankTag(e.r) + "<span>" + esc(e.n) + "</span>" + (own(e.k) ? '<span class="own" title="You own this">✓</span>' : "") + (extra || "") + "</button>";
    }
    api.egoChip = egoChip;
    /* Keep only E.G.O keys this hub knows, one per rank per Sinner (used for shared team codes). */
    api.validEgo = function (o) {
      var out = {};
      Object.keys(o || {}).forEach(function (sk) {
        var seen = {}, list = (Array.isArray(o[sk]) ? o[sk] : []).filter(function (k) { var e = BY[k]; if (!e || e.sk !== sk || seen[e.r]) return false; seen[e.r] = 1; return true; });
        if (list.length) out[sk] = list;
      });
      return out;
    };

    /* ---------- database tab ---------- */
    function passes(e) {
      if (X.sk && e.sk !== X.sk) return false;
      if (X.r && e.r !== X.r) return false;
      if (X.s && e.s !== X.s) return false;
      if (X.need && !e.c[X.need]) return false;
      if (X.src && srcType(e) !== X.src) return false;
      if (X.own === "yes" && !own(e.k)) return false;
      if (X.own === "no" && own(e.k)) return false;
      return true;
    }
    function row(e) {
      var o = S.roster.ego && S.roster.ego[e.k], open = X.open === e.k;
      var h = '<div class="idrow"><button class="own-toggle" data-a="egOwn" data-k="' + esc(e.k) + '" aria-pressed="' + !!o + '" aria-label="' + (o ? "Owned" : "Not owned") + ": " + esc(e.n) + '">' + (o ? "✓" : "") + "</button>" +
        '<button class="main" data-a="egOpen" data-k="' + esc(e.k) + '" aria-expanded="' + open + '"><b>' + esc(e.n) + '</b><span class="meta">' + rankTag(e.r) +
        '<i class="dot" style="--c:' + C.SINS[e.s] + '" title="' + e.s + '"></i><span class="small">' + e.s + '</span><span class="muted small">· cost</span>' + costHtml(e.c) +
        (e.sp[0] != null ? '<span class="muted small">' + e.sp[0] + " SP</span>" : "") + (o && o.ts ? '<span class="muted small">Threadspin ' + esc(o.ts) + "</span>" : "") + "</span></button>" +
        '<span class="muted small num">' + esc(api.fmtDate(e.rel)) + "</span></div>";
      if (open) {
        h += '<div class="egodetail"><div class="scroll-x"><table class="plain"><thead><tr><th>Sin resistance it gives</th>' + SINS.map(function (s) { return '<th style="color:' + C.SINS[s] + '">' + s + "</th>"; }).join("") + "</tr></thead><tbody><tr><td class=\"muted small\">while it is the last E.G.O used</td>" +
          e.res.map(function (v) { var w = resWord(v); return '<td class="res-' + w.replace(".", "") + '">' + w + ' <span class="muted small num">×' + v + "</span></td>"; }).join("") + "</tr></tbody></table></div>" +
          '<div class="row small"><span>Sanity cost: ' + (e.sp[0] != null ? e.sp[0] : "–") + (e.sp[1] != null ? " (Corrosion " + e.sp[1] + ")" : "") + "</span><span>·</span><span>" + esc(seLabel(e.se)) + "</span><span>·</span><span>" + esc(e.src) + "</span>" + (e.ab ? "<span>·</span><span>From the Abnormality " + esc(e.ab) + "</span>" : "") + "</div>" +
          (o ? '<label class="small muted" style="max-width:220px">Threadspin<select id="eg-ts-' + esc(e.k) + '" data-i="egTs" data-k="' + esc(e.k) + '">' + ["", "I", "II", "III", "IV", "V"].map(function (t) { return opt(t, t || "Not set", o.ts || ""); }).join("") + "</select></label>" : "") +
          '<div class="row"><a class="btn small ghost" target="_blank" rel="noopener" href="https://limbuscompany.wiki.gg/index.php?search=' + encodeURIComponent(e.n + " " + api.sinner(e.sk).n) + '">Open on the wiki</a></div></div>';
      }
      return h;
    }
    function egoTab() {
      var list = ALL.filter(passes);
      if (X.sort === "new") list.sort(function (a, b) { return a.rel < b.rel ? 1 : a.rel > b.rel ? -1 : 0; });
      else if (X.sort === "cheap") list.sort(function (a, b) { return total(a) - total(b) || RANKS.indexOf(a.r) - RANKS.indexOf(b.r); });
      var have = ALL.filter(function (e) { return own(e.k); }).length;
      var trk = (S.tracker.egos || []).length;
      var h = '<section class="card"><header><h2>E.G.O</h2><span class="muted small">Tap the square to mark what you own. Tap a name for its Sin resistances and details.</span></header>' +
        '<div class="stats">' + [["All", have, ALL.length]].concat(RANKS.filter(function (r) { return ALL.some(function (e) { return e.r === r; }); }).map(function (r) {
          return [r, ALL.filter(function (e) { return e.r === r && own(e.k); }).length, ALL.filter(function (e) { return e.r === r; }).length];
        })).map(function (x) {
          return '<div class="stat"><span class="muted small">' + x[0] + '</span><b class="num">' + x[1] + '<span class="muted" style="font-size:1rem"> / ' + x[2] + '</span></b><div class="bar"><i style="width:' + (x[2] ? x[1] / x[2] * 100 : 0) + '%"></i></div></div>';
        }).join("") + "</div>" +
        '<div class="filters"><select id="eg-sk" data-i="egF" data-k="sk" aria-label="Sinner">' + opt("", "All Sinners", X.sk) + C.SINNERS.map(function (s) { return opt(s.k, s.n, X.sk); }).join("") + "</select>" +
        '<select id="eg-r" data-i="egF" data-k="r" aria-label="Rank">' + opt("", "Any rank", X.r) + RANKS.map(function (r) { return opt(r, r, X.r); }).join("") + "</select>" +
        '<select id="eg-s" data-i="egF" data-k="s" aria-label="Sin">' + opt("", "Any Sin", X.s) + SINS.map(function (s) { return opt(s, s + " E.G.O", X.s); }).join("") + "</select>" +
        '<select id="eg-need" data-i="egF" data-k="need" aria-label="Costs">' + opt("", "Any cost", X.need) + SINS.map(function (s) { return opt(s, "Costs " + s, X.need); }).join("") + "</select>" +
        '<select id="eg-src" data-i="egF" data-k="src" aria-label="Where from">' + opt("", "Any source", X.src) + Object.keys(SRC).map(function (k) { return opt(k, SRC[k], X.src); }).join("") + "</select>" +
        '<select id="eg-own" data-i="egF" data-k="own" aria-label="Owned">' + opt("", "Owned or not", X.own) + opt("yes", "Only ones I own", X.own) + opt("no", "Only ones I lack", X.own) + "</select>" +
        '<select id="eg-sort" data-i="egF" data-k="sort" aria-label="Order">' + opt("sinner", "By Sinner", X.sort) + opt("new", "Newest first", X.sort) + opt("cheap", "Cheapest first", X.sort) + "</select></div>" +
        '<div class="row"><button class="btn small ghost" data-a="egBase">Mark the 12 starting E.G.O as owned</button>' +
        (trk ? '<button class="btn small ghost" data-a="egImport">Mark the ' + trk + " from your Tracker list as owned</button>" : "") + "</div>" +
        '<p class="muted small" style="margin:0">Costs are the Sin resources each E.G.O needs, from Limbus Deck. Everything else is from the Limbus Company wiki.</p></section>';
      h += '<section class="card"><div id="eglist">';
      if (!list.length) h += '<div class="notice">Nothing matches those filters.</div>';
      else if (X.sort !== "sinner") h += list.map(function (e) { return '<div class="egline" style="--c:' + api.sinner(e.sk).c + '"><span class="who">' + api.sbadge(e.sk) + esc(api.sinner(e.sk).n) + "</span>" + row(e) + "</div>"; }).join("");
      else C.SINNERS.forEach(function (sn) {
        var l = list.filter(function (e) { return e.sk === sn.k; });
        if (!l.length) return;
        l.sort(function (a, b) { return RANKS.indexOf(a.r) - RANKS.indexOf(b.r) || (a.rel < b.rel ? -1 : 1); });
        h += '<div class="sinhead" style="--c:' + sn.c + '"><b>' + api.sbadge(sn.k) + esc(sn.n) + '</b><span class="muted small num">' + l.filter(function (e) { return own(e.k); }).length + " / " + l.length + "</span></div>" + l.map(row).join("");
      });
      return h + "</div></section>";
    }
    api.I.egF = function (el) { X[el.getAttribute("data-k")] = el.value; api.render(); };
    api.A.egOpen = function (el) { var k = el.getAttribute("data-k"); X.open = X.open === k ? null : k; api.render(); };
    api.A.egOwn = function (el) {
      var k = el.getAttribute("data-k"); S.roster.ego = S.roster.ego || {};
      if (S.roster.ego[k]) delete S.roster.ego[k]; else S.roster.ego[k] = {};
      api.saveUser("roster"); api.render();
    };
    api.I.egTs = function (el) { var o = S.roster.ego && S.roster.ego[el.getAttribute("data-k")]; if (o) { o.ts = el.value; api.saveUser("roster"); } };
    api.A.egBase = function () {
      S.roster.ego = S.roster.ego || {};
      ALL.forEach(function (e) { if (e.se === "base" && !S.roster.ego[e.k]) S.roster.ego[e.k] = {}; });
      api.saveUser("roster"); api.render(); api.toast("Starting E.G.O marked as owned.");
    };
    function norm(s) { return String(s || "").toLowerCase().replace(/\[[^\]]*\]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
    api.A.egImport = function () {
      S.roster.ego = S.roster.ego || {};
      var hit = 0, miss = [];
      (S.tracker.egos || []).forEach(function (t) {
        var m = ALL.filter(function (e) { return e.sk === t.sk && norm(e.n) === norm(t.n); })[0];
        if (m) { var o = S.roster.ego[m.k] = S.roster.ego[m.k] || {}; if (t.ts && !o.ts) o.ts = t.ts; hit++; } else miss.push(t.n);
      });
      api.saveUser("roster"); api.render();
      api.toast(hit + " marked as owned" + (miss.length ? "; not found: " + miss.slice(0, 3).join(", ") + (miss.length > 3 ? "…" : "") : "."));
    };
    api.A.egGo = function (el) {
      var e = BY[el.getAttribute("data-k")]; if (!e) return;
      X.sk = e.sk; X.r = ""; X.s = ""; X.need = ""; X.src = ""; X.own = ""; X.sort = "sinner"; X.open = e.k;
      api.closeSheet();
      if (location.hash === "#db/ego") api.render(); else location.hash = "#db/ego";
    };
    api.addTab("db", "ego", "E.G.O", egoTab, 0);

    /* ---------- timeline and Identity sheet ---------- */
    if (api.tlProviders) {
      api.tlKinds.push(["ego", "E.G.O"]);
      api.tlProviders.push(function (f) {
        return ALL.filter(function (e) { return (!f.sk || e.sk === f.sk) && !f.rar; }).map(function (e) { return { d: e.rel, kind: "ego", sk: e.sk, html: egoChip(e) }; });
      });
    }
    api.HOOKS.sheet.push(function (i) {
      var l = ALL.filter(function (e) { return e.sk === i.sk; }).sort(function (a, b) { return RANKS.indexOf(a.r) - RANKS.indexOf(b.r); });
      if (!l.length) return "";
      return '<div><h3>' + api.sbadge(i.sk) + esc(api.sinner(i.sk).n) + "'s E.G.O</h3>" + '<div class="members" style="margin-top:6px">' + l.map(function (e) { return egoChip(e, costHtml(e.c)); }).join("") + "</div></div>";
    });

    /* ---------- E.G.O in teams ---------- */
    function teamEgo(t) {
      var out = [];
      C.SINNERS.forEach(function (sn) {
        if (!(t.slots || {})[sn.k]) return;
        ((t.ego || {})[sn.k] || []).forEach(function (k) { if (BY[k]) out.push(BY[k]); });
      });
      return out.sort(function (a, b) { return RANKS.indexOf(a.r) - RANKS.indexOf(b.r); });
    }
    api.teamEgo = teamEgo;
    api.HOOKS.teamEdit.push(function (t, sn) {
      if (!(t.slots || {})[sn.k]) return "";
      var mine = (t.ego || {})[sn.k] || [], list = ALL.filter(function (e) { return e.sk === sn.k; });
      return '<div class="egoslots" style="--c:' + sn.c + '"><span class="muted small">E.G.O</span>' + RANKS.map(function (r) {
        var opts = list.filter(function (e) { return e.r === r; });
        if (!opts.length) return "";
        opts.sort(function (a, b) { return own(b.k) - own(a.k) || (a.rel < b.rel ? -1 : 1); });
        var cur = mine.filter(function (k) { return BY[k] && BY[k].r === r; })[0] || "";
        return '<select id="eg-' + esc(t.id) + "-" + sn.k + "-" + r + '" data-i="egSlot" data-id="' + esc(t.id) + '" data-sk="' + sn.k + '" data-r="' + r + '" aria-label="' + esc(sn.n) + " " + r + ' E.G.O">' +
          opt("", r + ": none", cur) + opts.map(function (e) { return opt(e.k, r + ": " + (own(e.k) ? "✓ " : "") + e.n, cur); }).join("") + "</select>";
      }).join("") + "</div>";
    });
    api.I.egSlot = function (el) {
      var t = api.team(el.getAttribute("data-id")), sk = el.getAttribute("data-sk"), r = el.getAttribute("data-r");
      if (!t) return;
      t.ego = t.ego || {};
      var cur = (t.ego[sk] || []).filter(function (k) { return BY[k] && BY[k].r !== r; });
      if (el.value) cur.push(el.value);
      if (cur.length) t.ego[sk] = cur; else delete t.ego[sk];
      api.saveUser("teams"); api.render();
    };
    function costCheck(t, mem) {
      var eg = teamEgo(t);
      if (!eg.length) return "";
      var st = K.teamStats(mem, S.tiers), need = {};
      eg.forEach(function (e) { SINS.forEach(function (s) { if (e.c[s]) need[s] = (need[s] || 0) + e.c[s]; }); });
      var missing = SINS.filter(function (s) { return need[s] && !st.sins[s]; });
      var hard = eg.filter(function (e) { return SINS.some(function (s) { return e.c[s] && !st.sins[s]; }); });
      var rows = SINS.filter(function (s) { return need[s] || st.sins[s]; }).map(function (s) {
        var have = st.sins[s] || 0, n = need[s] || 0, state = n && !have ? "missing" : n > have ? "short" : "ok";
        return '<tr class="st-' + state + '"><td><i class="dot" style="--c:' + C.SINS[s] + '"></i> ' + s + '</td><td class="num">' + have + '</td><td class="num">' + (n || "–") + "</td><td>" +
          (state === "missing" ? "No skill in this team makes it" : state === "short" ? "Less than the E.G.O ask for" : n ? "Covered" : "Spare") + "</td></tr>";
      }).join("");
      return '<div class="members">' + eg.map(function (e) { return egoChip(e, costHtml(e.c)); }).join("") + "</div>" +
        "<details" + (missing.length ? " open" : "") + '><summary>E.G.O cost check' + (missing.length ? " · " + missing.length + " Sin" + (missing.length > 1 ? "s" : "") + " missing" : " · all Sins covered") + "</summary>" +
        '<div class="scroll-x"><table class="plain costcheck"><thead><tr><th>Sin</th><th>Skill copies in the deck</th><th>Asked for by the E.G.O</th><th></th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
        (hard.length ? '<p class="small" style="margin:6px 0 0">Hard to pay for here: ' + hard.map(function (e) { return esc(e.n) + " (" + esc(api.sinner(e.sk).n) + ")"; }).join(", ") + ".</p>" : "") +
        '<p class="muted small" style="margin:6px 0 0">Each skill you use gives 1 of its Sin (Resonance gives extra). “Skill copies” counts 3 of Skill 1, 2 of Skill 2 and 1 of Skill 3 per Identity. You will rarely use every E.G.O in one fight, so treat a shortfall as a warning, and a missing Sin as a real problem.</p></details>';
    }
    api.HOOKS.teamCard.unshift(function (t, open, mem) { return costCheck(t, mem); });
  });
})();
