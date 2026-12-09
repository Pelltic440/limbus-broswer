/* Mirror Dungeon E.G.O Gifts: Database > Gifts tab with filters, fusion recipes ("made from" and "used in"),
   and helpers other features use (api.gifts, api.giftChip, api.giftParts).
   Data: data/gifts.js (window.LCBData.gifts), built from docs/gifts.txt. Nothing here is saved per user. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, esc = api.esc;
    var D = (window.LCBData && window.LCBData.gifts) || {};
    var ALL = D.list || [], GROUPS = D.groups || [];
    if (!ALL.length) return;
    var TIERS = ["I", "II", "III", "IV", "V", "EX"], SINS = Object.keys(C.SINS);
    var KWS = ["burn", "bleed", "tremor", "rupture", "sinking", "poise", "charge", "slash", "pierce", "blunt"];
    var KW_COL = { slash: "#d4d8e0", pierce: "#9fc0d8", blunt: "#c8a27a" };
    var BYK = {}, BYN = {}, USED = {}, GL = {};
    GROUPS.forEach(function (g) { GL[g[0]] = g[1]; });
    ALL.forEach(function (g) { BYK[g.k] = g; BYN[g.n] = g; });
    ALL.forEach(function (g) { (g.rec || []).forEach(function (n) { (USED[n] = USED[n] || []).push(g); }); });

    function kwCol(kw) { return C.KEYWORDS[kw] || KW_COL[kw] || "#888"; }
    function kwName(kw) { return kw ? kw.charAt(0).toUpperCase() + kw.slice(1) : "No keyword"; }
    function tierTag(t) { return '<span class="gtier gt-' + t + '" title="Tier ' + t + '">' + t + "</span>"; }
    function kwTag(kw) { return kw ? '<span class="kw" style="--c:' + kwCol(kw) + '">' + esc(kw) + "</span>" : '<span class="muted small">no keyword</span>'; }
    function sinDot(s) { return '<i class="dot" style="--c:' + C.SINS[s] + '" title="' + esc(s) + '"></i>'; }
    /* Every non-recipe gift needed to build g from scratch (nested recipes are opened up). */
    function parts(g, seen) {
      seen = seen || {};
      if (!g || !g.rec || seen[g.n]) return [];
      seen[g.n] = 1;
      var out = [];
      g.rec.forEach(function (n) { var x = BYN[n]; if (x && x.rec) out = out.concat(parts(x, seen)); else out.push(n); });
      return out;
    }
    function giftChip(g, extra) {
      return '<button class="giftchip" data-a="gfGo" data-k="' + esc(g.k) + '" style="--c:' + kwCol(g.kw) + '">' + tierTag(g.t) + "<span>" + esc(g.n) + "</span>" + (extra || "") + "</button>";
    }
    function nameChip(n) { var g = BYN[n]; return g ? giftChip(g) : '<span class="giftchip off">' + esc(n) + "</span>"; }
    api.gifts = { list: ALL, byKey: BYK, byName: BYN, usedIn: USED, groups: GROUPS, KWS: KWS, kwCol: kwCol, kwName: kwName, tierTag: tierTag, kwTag: kwTag };
    api.giftChip = giftChip; api.giftNameChip = nameChip; api.giftParts = parts;

    var X = S.gfx = { q: "", kw: "", t: "", s: "", g: "", fu: "", sort: "tier", open: null };
    function opt(v, l, cur) { return '<option value="' + esc(v) + '"' + (String(cur) === String(v) ? " selected" : "") + ">" + esc(l) + "</option>"; }
    function passes(g) {
      if (X.kw === "none" ? g.kw : X.kw && g.kw !== X.kw) return false;
      if (X.t && g.t !== X.t) return false;
      if (X.s && g.s !== X.s) return false;
      if (X.g && g.g !== X.g) return false;
      if (X.fu === "made" && !g.rec) return false;
      if (X.fu === "part" && !USED[g.n]) return false;
      if (X.fu === "plain" && (g.rec || USED[g.n])) return false;
      if (X.q) {
        var q = X.q.toLowerCase();
        if ((g.n + " " + g.d + " " + g.kw + " " + g.s + " " + (g.rec || []).join(" ")).toLowerCase().indexOf(q) < 0) return false;
      }
      return true;
    }
    function sortList(l) {
      var ti = function (g) { return TIERS.indexOf(g.t); };
      if (X.sort === "name") l.sort(function (a, b) { return a.n.localeCompare(b.n); });
      else if (X.sort === "cost") l.sort(function (a, b) { return a.c - b.c || a.n.localeCompare(b.n); });
      else if (X.sort === "new") l.sort(function (a, b) { return GROUPS.findIndex(function (x) { return x[0] === b.g; }) - GROUPS.findIndex(function (x) { return x[0] === a.g; }) || ti(b) - ti(a); });
      else l.sort(function (a, b) { return ti(b) - ti(a) || a.n.localeCompare(b.n); });
      return l;
    }
    function row(g) {
      var open = X.open === g.k, used = USED[g.n] || [];
      var h = '<div class="giftrow" id="gift-' + esc(g.k) + '"><button class="main" data-a="gfOpen" data-k="' + esc(g.k) + '" aria-expanded="' + open + '">' +
        tierTag(g.t) + '<span class="gname"><b>' + esc(g.n) + '</b><span class="meta">' + kwTag(g.kw) + sinDot(g.s) + '<span class="small">' + esc(g.s) + "</span>" +
        (g.rec ? '<span class="tag fuse" title="Made by a fixed fusion recipe">fusion</span>' : "") + (used.length ? '<span class="tag part" title="Used in a fusion recipe">ingredient</span>' : "") + "</span>" +
        '<span class="gsum small">' + esc(g.d) + "</span></span>" + '<span class="gcost num" title="Shop price in Cost">' + g.c + "</span></button>";
      if (X.fu === "made" && g.rec && !open) h += '<div class="recipe small"><span class="muted">Fuse:</span> ' + g.rec.map(nameChip).join('<span class="plus">+</span>') + "</div>";
      if (open) {
        var p = parts(g), nested = g.rec && p.length !== g.rec.length;
        h += '<div class="giftdetail">' +
          '<div class="row small"><span>Tier ' + g.t + "</span><span>·</span><span>" + esc(kwName(g.kw)) + "</span><span>·</span><span>" + esc(g.s) + "</span><span>·</span><span>Shop price " + g.c + " Cost (sells for " + Math.floor(g.c / 2) + ")</span><span>·</span><span>" + esc(GL[g.g] || g.g) + "</span></div>" +
          (g.rec ? '<div><h4>Fixed fusion recipe</h4><div class="recipe">' + g.rec.map(nameChip).join('<span class="plus">+</span>') + "</div>" +
            (nested ? '<p class="small muted" style="margin:6px 0 0">From scratch you need: ' + p.map(esc).join(", ") + ".</p>" : "") +
            '<p class="small muted" style="margin:6px 0 0">Put exactly these gifts into the shop’s fusion. A fixed recipe always gives this gift (the forecast shows 100%). Recipe-only gifts cannot be found with Gift Search.</p></div>' : "") +
          (used.length ? "<div><h4>Used to fuse</h4><div class=\"members\">" + used.map(function (r) { return giftChip(r); }).join("") + "</div></div>" : "") +
          '<div class="row"><a class="btn small ghost" target="_blank" rel="noopener" href="https://limbuscompany.wiki.gg/index.php?search=' + encodeURIComponent(g.n) + '">Exact text on the wiki</a></div></div>';
      }
      return h + "</div>";
    }
    function giftsTab() {
      var list = sortList(ALL.filter(passes));
      var counts = {}; ALL.forEach(function (g) { counts[g.kw || "none"] = (counts[g.kw || "none"] || 0) + 1; });
      var h = '<section class="card"><header><h2>Mirror Dungeon E.G.O Gifts</h2><span class="muted small">' + ALL.length + " gifts in the current Mirror Dungeon pool, with every fixed fusion recipe. Tap a gift for details.</span></header>" +
        '<div class="kwpick">' + KWS.map(function (k) {
          return '<button class="kwbtn' + (X.kw === k ? " on" : "") + '" data-a="gfKw" data-k="' + k + '" style="--c:' + kwCol(k) + '" aria-pressed="' + (X.kw === k) + '">' + esc(kwName(k)) + ' <span class="num">' + (counts[k] || 0) + "</span></button>";
        }).join("") + '<button class="kwbtn' + (X.kw === "none" ? " on" : "") + '" data-a="gfKw" data-k="none" aria-pressed="' + (X.kw === "none") + '">No keyword <span class="num">' + (counts.none || 0) + "</span></button></div>" +
        '<input class="field" id="gf-q" type="search" placeholder="Search names and effects, for example Haste or Shield" value="' + esc(X.q) + '" data-i="gfQ" aria-label="Search gifts" autocomplete="off">' +
        '<div class="filters">' +
        '<select id="gf-t" data-i="gfF" data-k="t" aria-label="Tier">' + opt("", "Any tier", X.t) + TIERS.map(function (t) { return opt(t, "Tier " + t, X.t); }).join("") + "</select>" +
        '<select id="gf-s" data-i="gfF" data-k="s" aria-label="Sin">' + opt("", "Any Sin", X.s) + SINS.map(function (s) { return opt(s, s, X.s); }).join("") + "</select>" +
        '<select id="gf-fu" data-i="gfF" data-k="fu" aria-label="Fusion">' + opt("", "Fusion: any", X.fu) + opt("made", "Fusion results (with recipes)", X.fu) + opt("part", "Fusion ingredients", X.fu) + opt("plain", "Not in any recipe", X.fu) + "</select>" +
        '<select id="gf-g" data-i="gfF" data-k="g" aria-label="Added in">' + opt("", "Added in: any", X.g) + GROUPS.map(function (g) { return opt(g[0], g[1], X.g); }).join("") + "</select>" +
        '<select id="gf-sort" data-i="gfF" data-k="sort" aria-label="Order">' + opt("tier", "Highest tier first", X.sort) + opt("name", "A to Z", X.sort) + opt("cost", "Cheapest first", X.sort) + opt("new", "Newest first", X.sort) + "</select></div>" +
        '<div class="row"><span class="muted small">' + list.length + " shown</span>" + (X.q || X.kw || X.t || X.s || X.g || X.fu ? '<button class="btn small ghost" data-a="gfClear">Clear filters</button>' : "") +
        '<a class="btn small ghost" href="#guides/mdplan">Plan a run with these</a></div>' +
        '<p class="muted small" style="margin:0">Effects are short plain-language notes, not the game’s text: open a gift for its wiki link. Prices are base shop prices in Cost; enhanced copies cost more. Data: Limbus Company wiki, read 9 Dec 2026.</p></section>';
      h += '<section class="card"><div id="giftlist">' + (list.length ? list.map(row).join("") : '<div class="notice">Nothing matches those filters.</div>') + "</div></section>";
      return h;
    }
    var qTimer = null;
    api.I.gfQ = function (el) { X.q = el.value; X.open = null; clearTimeout(qTimer); qTimer = setTimeout(api.render, 150); };
    api.I.gfF = function (el) { X[el.getAttribute("data-k")] = el.value; X.open = null; api.render(); };
    api.A.gfKw = function (el) { var k = el.getAttribute("data-k"); X.kw = X.kw === k ? "" : k; X.open = null; api.render(); };
    api.A.gfClear = function () { X.q = ""; X.kw = ""; X.t = ""; X.s = ""; X.g = ""; X.fu = ""; X.open = null; api.render(); };
    api.A.gfOpen = function (el) { var k = el.getAttribute("data-k"); X.open = X.open === k ? null : k; api.render(); };
    api.A.gfGo = function (el) {
      var g = BYK[el.getAttribute("data-k")]; if (!g) return;
      X.q = ""; X.kw = ""; X.t = ""; X.s = ""; X.g = ""; X.fu = ""; X.open = g.k;
      api.closeSheet();
      if (location.hash === "#db/gifts") api.render(); else location.hash = "#db/gifts";
      setTimeout(function () { var n = document.getElementById("gift-" + g.k); if (n && n.scrollIntoView) n.scrollIntoView({ block: "center" }); }, 60);
    };
    api.addTab("db", "gifts", "Gifts", giftsTab, 1);
  });
})();
