/* Guides > Bosses: notes on the main boss fights of Cantos I-X and Intervallos I-VII (text in js/guides.js BOSSES), with
   resistance tables, what to bring, and the player's own Identities ranked by how well their skill Sins hit each boss.
   Cantos the player has not ticked in the Tracker stay hidden unless they choose to show them (spoiler guard). An Intervallo
   (keys i1-i7, see C.INTERVALLOS) follows the Canto before it in the story, so it opens when that Canto is ticked.
   Each boss card also has a Videos block: a YouTube search link for that fight plus the player's own saved video links
   (kept in the personal "tools" document as tools.vids = { bossKey: [{u: url, t: name}] }). The page cannot play other
   sites' videos itself (the viewer blocks their iframes and remote media), so links open outside the page; in the PC
   Limbus Browser they open in a new tab inside that browser. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, esc = api.esc;
    var B = (window.LCBGuides && window.LCBGuides.BOSSES) || [];
    if (!B.length) return;
    var SINS = Object.keys(C.SINS), TYPES = ["Slash", "Pierce", "Blunt"];
    var X = S.bsx = { canto: "", open: {}, reveal: {} };
    function word(v) { return v >= 2 ? "Fatal" : v > 1 ? "Weak" : v === 1 ? "Normal" : v >= 0.75 ? "Endure" : "Ineff."; }
    function cell(v) { var w = word(v); return '<td class="res-' + w.replace(".", "") + '">' + w + ' <span class="muted small num">×' + v + "</span></td>"; }
    function entry(c) { return C.CANTOS.filter(function (y) { return y[0] === c; })[0] || C.INTERVALLOS.filter(function (y) { return y[0] === c; })[0]; }
    function isInt(c) { return C.unlockOf(c) !== c; }
    function cantoName(c) { var x = entry(c); return x ? x[1] : c; }
    function secTitle(c) { var x = entry(c); return isInt(c) && x ? x[1] + " · " + x[2] : cantoName(c); }
    function cleared(c) { return !!(S.tracker.story || {})[C.unlockOf(c)]; }
    function best(list, names) {
      var top = Math.max.apply(null, list);
      return top > 1 ? names.filter(function (n, i) { return list[i] === top; }) : [];
    }
    function worst(list, names) {
      var low = Math.min.apply(null, list);
      return low < 1 ? names.filter(function (n, i) { return list[i] === low; }) : [];
    }
    function picks(b) {
      var p = b.parts[0], m = {}, avoid = b.avoidKw || [];
      SINS.forEach(function (s, i) { m[s] = p.sins[i]; });
      var by = {};
      S.ids.forEach(function (i) {
        if (!api.owned(i.k) || i.kw.some(function (k) { return avoid.indexOf(k) >= 0; })) return;
        var v = (3 * (m[i.s[0]] || 1) + 2 * (m[i.s[1]] || 1) + (m[i.s[2]] || 1)) / 6, t = S.tiers[i.k], ts = t && t.score != null ? t.score : 0;
        var cur = by[i.sk];
        if (!cur || v > cur.v || (v === cur.v && ts > cur.ts)) by[i.sk] = { i: i, v: v, ts: ts };
      });
      return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.v - a.v || b.ts - a.ts; }).slice(0, 6);
    }
    function vids() { var t = S.tools || (S.tools = {}); if (!t.vids || typeof t.vids !== "object" || Array.isArray(t.vids)) t.vids = {}; return t.vids; }
    function vlist(k) { var v = vids(); if (!Array.isArray(v[k])) v[k] = []; return v[k]; }
    function goodUrl(raw) {
      raw = String(raw || "").trim();
      if (!raw) return "";
      if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = "https://" + raw;
      try { var u = new URL(raw); return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.indexOf(".") > 0 && u.href.length <= 400 ? u.href : ""; } catch (e) { return ""; }
    }
    function videos(b) {
      var list = vlist(b.k), q = "Limbus Company " + b.n + " boss fight";
      return "<h3>Videos</h3>" +
        '<p class="muted small" style="margin:0">In the PC Limbus Browser these open in a new tab inside the browser. In the phone page they open outside it, because the page cannot play other sites’ videos itself.</p>' +
        '<div class="row"><a class="btn small ghost" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(q) + '">Find fight videos</a></div>' +
        (list.length ? '<ul class="steps">' + list.map(function (v, ix) {
          return '<li><a target="_blank" rel="noopener" href="' + esc(v.u) + '">' + esc(v.t || "Video") + '</a> <button class="btn small ghost" data-a="bsVidDel" data-k="' + b.k + '" data-ix="' + ix + '">Remove</button></li>';
        }).join("") + "</ul>" : "") +
        '<div class="filters"><label class="small muted">Video link<input class="field" type="url" inputmode="url" id="bsv-u-' + b.k + '" placeholder="Paste a link"></label>' +
        '<label class="small muted">Name (optional)<input class="field" type="text" maxlength="60" id="bsv-t-' + b.k + '" placeholder="A short name"></label>' +
        '<button class="btn small" data-a="bsVidAdd" data-k="' + b.k + '">Save link</button></div>';
    }
    function card(b) {
      var open = !!X.open[b.k];
      var h = '<details class="card boss" id="boss-' + b.k + '"' + (open ? " open" : "") + '><summary data-a="bsOpen" data-k="' + b.k + '"><b>' + esc(b.n) + '</b><span class="muted small">' + esc(cantoName(b.canto)) + (b.lv ? " · level " + b.lv : "") + "</span></summary>";
      if (!open) return h + "</details>";
      h += '<div class="row small muted"><span>' + esc(b.where) + "</span><span>·</span><span>HP " + esc(b.hp) + "</span><span>·</span><span>Staggers at " + esc(b.stagger) + "</span><span>·</span><span>Speed " + esc(b.speed) + "</span></div>";
      h += '<div class="scroll-x"><table class="plain restable"><thead><tr><th></th>' + TYPES.map(function (t) { return "<th>" + t + "</th>"; }).join("") +
        SINS.map(function (s) { return '<th style="color:' + C.SINS[s] + '">' + s + "</th>"; }).join("") + "</tr></thead><tbody>" +
        b.parts.map(function (p) { return '<tr><td class="strong">' + esc(p.n) + "</td>" + p.res.map(cell).join("") + p.sins.map(cell).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
      var p0 = b.parts[0], gT = best(p0.res, TYPES), gS = best(p0.sins, SINS), bT = worst(p0.res, TYPES), bS = worst(p0.sins, SINS);
      h += '<div class="bossquick">' +
        (gT.length || gS.length ? '<div><span class="tag part">hits hardest</span> ' + gT.concat(gS).map(esc).join(", ") + (b.parts.length > 1 ? " (" + esc(p0.n.toLowerCase()) + ")" : "") + "</div>" : "") +
        (bT.length || bS.length ? '<div><span class="tag fuse">avoid</span> ' + bT.concat(bS).map(esc).join(", ") + (b.avoidKw ? "; " + b.avoidKw.map(function (k) { return k.charAt(0).toUpperCase() + k.slice(1); }).join(" and ") + " teams" : "") + "</div>" :
          (b.avoidKw ? '<div><span class="tag fuse">avoid</span> ' + b.avoidKw.map(function (k) { return k.charAt(0).toUpperCase() + k.slice(1); }).join(" and ") + " teams</div>" : "")) + "</div>";
      h += "<h3>How it fights</h3><ul class=\"steps\">" + b.mech.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      h += "<h3>Skills to watch</h3><ul class=\"steps\">" + b.skills.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
      h += '<div class="tips"><b>Plan</b><ul>' + b.tips.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
      var pk = picks(b);
      h += "<h3>Your best picks</h3>" + (pk.length ? '<div class="members">' + pk.map(function (x) { return api.idChip(x.i, '<span class="muted small num">×' + x.v.toFixed(2) + "</span>"); }).join("") + "</div>" +
        '<p class="muted small" style="margin:0">Owned Identities whose skill Sins hit hardest here (×1.00 is neutral; Skill 1 counts most because you draw it most), best per Sinner, ties broken by tier rating.' + (b.avoidKw ? " Identities with the statuses to avoid are left out." : "") + "</p>"
        : '<p class="muted small" style="margin:0">Mark the Identities you own on the <a href="#ids">Identities</a> page to see your best picks here.</p>');
      h += videos(b);
      h += '<div class="row"><a class="btn small ghost" target="_blank" rel="noopener" href="https://limbuscompany.wiki.gg/index.php?search=' + encodeURIComponent(b.n) + '">Full details on the wiki</a></div>';
      return h + "</details>";
    }
    function bosses() {
      var order = [];
      C.CANTOS.forEach(function (c) { order.push(c[0]); C.INTERVALLOS.forEach(function (n) { if (n[3] === c[0]) order.push(n[0]); }); });
      var cantos = order.filter(function (c) { return B.some(function (b) { return b.canto === c; }); });
      var h = '<section class="card"><header><h2>Boss notes</h2><span class="muted small">The main boss fights of Cantos I to X and Intervallos I to VII: weaknesses, what each boss does, and a plan. Useful for EX clears and for Mirror Dungeon floors that use these bosses.</span></header>' +
        '<p class="small" style="margin:0">Each boss takes more or less damage depending on the <b>damage type</b> of your skill (Slash, Pierce or Blunt) and on the skill’s <b>Sin</b>. Both count: Fatal is ×2, Weak ×1.2 to ×1.5, Endure ×0.75 to ×0.8, Ineffective ×0.5. A skill that is Weak on both counts hits very hard.</p>' +
        '<p class="muted small" style="margin:0">Intervallo bosses open when the Canto before them is ticked in the Tracker (it has no separate Intervallo ticks). A few are optional repeat fights; the line under the name says so. From Canto VIII on only the biggest fights are listed, and an entry says so when I could not read part of its wiki page.</p>' +
        '<div class="chips">' + '<button class="chip" data-a="bsCanto" data-k="" aria-pressed="' + (X.canto === "") + '">All</button>' + cantos.map(function (c) {
          return '<button class="chip" data-a="bsCanto" data-k="' + c + '" aria-pressed="' + (X.canto === c) + '">' + esc(cantoName(c)) + (cleared(c) ? "" : " 🔒") + "</button>";
        }).join("") + "</div>" +
        '<p class="muted small" style="margin:0">Numbers are the story versions from the Limbus Company wiki (read 9 Dec 2026). Mirror Dungeon and Railway versions have other levels and HP, but their weaknesses are usually the same.</p></section>';
      cantos.filter(function (c) { return !X.canto || X.canto === c; }).forEach(function (c) {
        var list = B.filter(function (b) { return b.canto === c; });
        if (!cleared(c) && !X.reveal[c]) {
          h += '<section class="card"><header><h2>' + esc(secTitle(c)) + '</h2></header><p class="small" style="margin:0">Hidden to avoid spoilers: ' + (isInt(c) ? esc(cantoName(c)) + ' comes after ' + esc(cantoName(C.unlockOf(c))) + ' in the story, and your Tracker doesn’t show ' + esc(cantoName(C.unlockOf(c))) : 'your Tracker doesn’t show ' + esc(cantoName(c))) + ' as cleared.</p><div class="row"><button class="btn small ghost" data-a="bsReveal" data-k="' + c + '">Show anyway</button><a class="btn small ghost" href="#tracker">Open the Tracker</a></div></section>';
          return;
        }
        h += '<h2 class="secthead">' + esc(secTitle(c)) + "</h2>" + list.map(card).join("");
      });
      return h;
    }
    api.A.bsOpen = function (el, ev) { if (ev && ev.preventDefault) ev.preventDefault(); var k = el.getAttribute("data-k"); X.open[k] = !X.open[k]; api.render(); };
    api.A.bsVidAdd = function (el) {
      var k = el.getAttribute("data-k"), ue = document.getElementById("bsv-u-" + k), te = document.getElementById("bsv-t-" + k);
      var u = goodUrl(ue && ue.value);
      if (!u) { api.toast("That does not look like a web link."); return; }
      var list = vlist(k);
      if (list.length >= 8) { api.toast("You can save up to 8 links per boss."); return; }
      if (list.some(function (v) { return v.u === u; })) { api.toast("That link is already saved."); return; }
      var t = String((te && te.value) || "").trim().slice(0, 60);
      if (!t) { try { t = new URL(u).hostname.replace(/^www\./, ""); } catch (e) { t = "Video"; } }
      list.push({ u: u, t: t });
      X.open[k] = true; api.saveUser("tools"); api.render(); api.toast("Link saved.");
    };
    api.A.bsVidDel = function (el) {
      var k = el.getAttribute("data-k"), ix = +el.getAttribute("data-ix"), list = vlist(k);
      if (ix >= 0 && ix < list.length) { list.splice(ix, 1); api.saveUser("tools"); api.render(); }
    };
    api.A.bsCanto = function (el) { X.canto = el.getAttribute("data-k"); api.render(); };
    api.A.bsReveal = function (el) { X.reveal[el.getAttribute("data-k")] = true; api.render(); };
    api.addTab("guides", "bosses", "Bosses", bosses, 2);
  });
})();
