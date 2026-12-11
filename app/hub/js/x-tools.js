/* Calculators in the Guides section: "Pulls & upties" (Lunacy and tickets to pulls, Ideality pity, odds, saving up,
   Uptie costs for your roster, Egoshards) and "Schemacraft" (Identity costs, best starting teams, a team builder).
   Data: data/schema.js (window.LCBData.schema, built from docs/schemacraft.txt). Game numbers are from the
   Limbus Company wiki, read 9 Dec 2026. Inputs are saved in the personal document "tools". */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var S = api.S, C = api.C, K = api.K, esc = api.esc;
    var DAY = 86400000, PULL = 130, PITY = 200;
    var SC = (window.LCBData && window.LCBData.schema) || null, COST = (SC && SC.costs) || {};
    api.addDoc("tools", { pulls: { lun: 0, tix: 0, deca: 0, ide: 0, rate: "f3", n: 0, date: "", md: 3, other: 0 }, schema: { team: [], own: false, kw: "" } });

    var RATES = { f3: [1.45, "A featured 000 Identity (rate-up)", true], f2: [6.4, "A featured 00 Identity (rate-up)", false],
      fe: [0.65, "A featured E.G.O (rate-up)", true], a3: [2.9, "Any 000 Identity", false], ae: [1.3, "Any E.G.O", false] };
    var UPTIE = { 1: [0, 0, 50], 2: [10, 40, 100], 3: [20, 80, 150] }, SHARDS = { 1: 20, 2: 30, 3: 50 };
    function num(v, max) { v = parseInt(v, 10); return isFinite(v) ? Math.max(0, Math.min(max || 9999999, v)) : 0; }
    function T() {
      var t = S.tools;
      if (!t.pulls || typeof t.pulls !== "object") t.pulls = clone(api.DEF.tools.pulls);
      if (!t.schema || typeof t.schema !== "object") t.schema = clone(api.DEF.tools.schema);
      if (!Array.isArray(t.schema.team)) t.schema.team = [];
      if (!RATES[t.pulls.rate]) t.pulls.rate = "f3";
      return t;
    }
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function save() { api.saveUser("tools"); }
    function field(id, k, v, label, ph, max) {
      return '<label class="small muted">' + esc(label) + '<input class="field num" type="number" min="0"' + (max ? ' max="' + max + '"' : "") + ' inputmode="numeric" id="' + id + '" data-i="tlNum" data-k="' + k + '" value="' + (v || "") + '" placeholder="' + esc(ph || "0") + '"></label>';
    }
    function stat(label, value, cls) { return '<div class="stat"><span class="muted small">' + esc(label) + '</span><b class="num' + (cls ? " " + cls : "") + '">' + value + "</b></div>"; }
    function pct(p) { return p >= 0.9995 ? "100%" : p < 0.0005 ? "0%" : (p * 100).toFixed(p < 0.1 ? 1 : 0) + "%"; }

    /* ---------- Pulls & upties ---------- */
    function weeklyLeft(now) {
      var w = S.tracker.weekly || {}, done = w.week === K.gameWeek(now) ? (w.done || {}) : {};
      return 3 - ["md1", "md2", "md3"].filter(function (k) { return done[k]; }).length;
    }
    function resetsUntil(now, end) {
      var n = 0, d = K.nextReset(now, true);
      while (d <= end && n < 600) { n++; d = new Date(d.getTime() + 7 * DAY); }
      return n;
    }
    function pullsCard(p) {
      var pulls = Math.floor(p.lun / PULL) + p.tix + 10 * p.deca, left = p.lun % PULL, toPity = Math.max(0, PITY - p.ide);
      return '<section class="card"><header><h2>What you have</h2><span class="muted small">One pull costs 130 Lunacy or an Extraction Ticket; a Decaextraction Ticket is 10 pulls.</span></header>' +
        '<div class="filters">' + field("tl-lun", "lun", p.lun, "Lunacy", "e.g. 5200") + field("tl-tix", "tix", p.tix, "Extraction Tickets") + field("tl-deca", "deca", p.deca, "Decaextraction Tickets") + field("tl-ide", "ide", p.ide, "Ideality on this banner", "0 to 199", 199) + "</div>" +
        '<div class="stats">' + stat("Pulls you can do", pulls) + stat("Lunacy left over", left) + stat("Pulls to the 200 exchange", toPity) + "</div>" +
        '<p class="small" style="margin:0">' + (pulls >= toPity ? "You have enough to reach 200 Ideality on this banner, which lets you exchange for its featured 000 Identity or E.G.O." :
          "To reach the 200 exchange you need " + (toPity - pulls) + " more pulls (" + ((toPity - pulls) * PULL).toLocaleString() + " Lunacy).") + "</p>" +
        '<p class="muted small" style="margin:0">Ideality: every pull on a time-limited banner gives 1 point; at 200 you can exchange for a featured 000 Identity, E.G.O or Announcer. Unused Ideality turns into the same amount of Thread when the banner ends. The standard banner has no pity.</p></section>';
    }
    function oddsCard(p) {
      var pulls = Math.floor(p.lun / PULL) + p.tix + 10 * p.deca, n = p.n || pulls, R = RATES[p.rate], r = R[0] / 100, toPity = Math.max(0, PITY - p.ide);
      var chance = 1 - Math.pow(1 - r, n), pity = R[2] && n >= toPity;
      function need(target) { return Math.ceil(Math.log(1 - target) / Math.log(1 - r)); }
      var n50 = need(0.5), n90 = need(0.9);
      return '<section class="card"><header><h2>Your odds</h2><span class="muted small">Chance of getting at least one, pull by pull. Rates from the game’s rate table.</span></header>' +
        '<div class="filters"><label class="small muted">What you want<select id="tl-rate" data-i="tlRate">' + Object.keys(RATES).map(function (k) {
          return '<option value="' + k + '"' + (p.rate === k ? " selected" : "") + ">" + esc(RATES[k][1]) + " · " + RATES[k][0] + "% a pull</option>";
        }).join("") + "</select></label>" + field("tl-n", "n", p.n, "Pulls you will spend", pulls ? String(pulls) : "e.g. 100") + "</div>" +
        '<div class="stats">' + stat("Chance in " + n + " pulls", pity ? "100%" : pct(chance)) + stat("Pulls for a 50% chance", R[2] ? Math.min(n50, toPity) : n50) + stat("Pulls for a 90% chance", R[2] ? Math.min(n90, toPity) : n90) + "</div>" +
        (pity ? '<p class="small" style="margin:0">Guaranteed: ' + n + " pulls reach the 200 Ideality exchange on this banner (" + pct(chance) + " to get it before then).</p>" : "") +
        '<p class="muted small" style="margin:0">On average, 100 pulls give about 2.9 000 Identities and 1.3 E.G.O of any kind. If a banner features two 000 Identities, check its rate list: the featured rate may be split between them. Each 10-pull guarantees at least one 00 Identity.</p></section>';
    }
    function savingCard(p) {
      var now = new Date(), end = p.date ? new Date(p.date + "T23:59:59") : null, wl = weeklyLeft(now);
      var h = '<section class="card"><header><h2>Saving up</h2><span class="muted small">How much you will have by a date, from the Mirror Dungeon weekly bonus (250 Lunacy each, three a week) and anything else you add.</span></header>' +
        '<div class="filters"><label class="small muted">Until<input class="field" type="date" id="tl-date" data-i="tlDate" value="' + esc(p.date || "") + '"></label>' +
        '<label class="small muted">Weekly bonuses you do<select id="tl-md" data-i="tlMd">' + [3, 2, 1, 0].map(function (n) { return '<option value="' + n + '"' + (p.md === n ? " selected" : "") + ">" + n + " a week</option>"; }).join("") + "</select></label>" +
        field("tl-other", "other", p.other, "Other Lunacy a week (events, mail)") + "</div>";
      if (!end || isNaN(end) || end <= now) return h + '<p class="muted small" style="margin:0">Pick a date to see what you will have by then. The schedule on the Database page lists upcoming banners.</p></section>';
      var resets = resetsUntil(now, end), thisWeek = Math.min(wl, p.md), weeks = Math.max(0, (end - now) / (7 * DAY));
      var gain = 250 * (thisWeek + p.md * resets) + Math.round(p.other * weeks), lun = p.lun + gain;
      var pulls = Math.floor(lun / PULL) + p.tix + 10 * p.deca;
      return h + '<div class="stats">' + stat("Weekly resets before then", resets) + stat("Lunacy gained", "+" + gain.toLocaleString()) + stat("Lunacy then", lun.toLocaleString()) + stat("Pulls then", pulls) + "</div>" +
        '<p class="muted small" style="margin:0">Counts ' + thisWeek + " bonus" + (thisWeek === 1 ? "" : "es") + " still open this week (from your Tracker’s weekly checklist), then " + p.md + " for each weekly reset (Thursday 06:00 KST). Story and event rewards are one-offs, so add them yourself if you expect any.</p></section>";
    }
    function uptieCard() {
      var inTeams = {};
      (S.teams.list || []).forEach(function (t) { Object.keys(t.slots || {}).forEach(function (sk) { if (t.slots[sk]) inTeams[t.slots[sk]] = 1; }); });
      var X = S.tlx = S.tlx || { teamsOnly: false };
      var mine = S.ids.filter(function (i) { return api.owned(i.k) && (!X.teamsOnly || inTeams[i.k]); });
      var unknown = 0, thread = 0, shards = {}, todo = 0;
      mine.forEach(function (i) {
        var u = (S.roster.ids[i.k] || {}).u || 0, c = UPTIE[i.r];
        if (!u) { unknown++; return; }
        if (u >= 4) return;
        todo++;
        for (var t = u + 1; t <= 4; t++) thread += c[t - 2] || 0;
        shards[i.sk] = (shards[i.sk] || 0) + SHARDS[i.r];
      });
      var sk = Object.keys(shards);
      return '<section class="card"><header><h2>Uptie costs</h2><span class="muted small">What it takes to bring Identities to Uptie IV.</span></header>' +
        '<div class="scroll-x"><table class="plain"><thead><tr><th>Rarity</th><th>Uptie II</th><th>Uptie III</th><th>Uptie IV</th><th>All the way</th></tr></thead><tbody>' +
        '<tr><td class="strong">000</td><td>20 Thread</td><td>80 Thread</td><td>150 Thread + 50 Egoshards</td><td>250 Thread + 50 Egoshards</td></tr>' +
        '<tr><td class="strong">00</td><td>10 Thread</td><td>40 Thread</td><td>100 Thread + 30 Egoshards</td><td>150 Thread + 30 Egoshards</td></tr>' +
        '<tr><td class="strong">0</td><td>free after Canto I</td><td>free after Canto II</td><td>50 Thread + 20 Egoshards</td><td>50 Thread + 20 Egoshards</td></tr></tbody></table></div>' +
        '<p class="muted small" style="margin:0">Egoshards belong to one Sinner (the Universal shard from passes works for anyone, but only for Upties and Threadspinning).</p>' +
        "<h3>Your Identities</h3>" +
        '<label class="check"><input type="checkbox" id="tl-teams" data-i="tlTeams"' + (X.teamsOnly ? " checked" : "") + "><span>Only Identities used in my saved teams</span></label>" +
        (mine.length ? '<div class="stats">' + stat("Not yet at Uptie IV", todo) + stat("Thread needed", thread.toLocaleString()) + stat("Egoshards needed", sk.reduce(function (a, k) { return a + shards[k]; }, 0)) + "</div>" +
          (sk.length ? '<div class="members">' + C.SINNERS.filter(function (s) { return shards[s.k]; }).map(function (s) { return '<span class="pill" style="--c:' + s.c + '">' + api.sbadge(s.k) + esc(s.n) + " <b class=\"num\">" + shards[s.k] + "</b></span>"; }).join("") + "</div>" : "") +
          (unknown ? '<p class="small" style="margin:0">' + unknown + " owned Identit" + (unknown === 1 ? "y has" : "ies have") + ' no Uptie recorded, so they are not counted. Set Uptie on each Identity’s sheet (tap it on the <a href="#ids">Identities</a> page).</p>' : "")
          : '<p class="muted small" style="margin:0">' + (X.teamsOnly ? "No owned Identities in your saved teams yet." : 'Mark the Identities you own on the <a href="#ids">Identities</a> page.') + "</p>") + "</section>";
    }
    function shardCard() {
      return '<section class="card"><header><h2>Duplicates and Egoshards</h2></header><div class="scroll-x"><table class="plain"><thead><tr><th></th><th>A duplicate gives</th><th>Dispense price</th></tr></thead><tbody>' +
        '<tr><td class="strong">000 Identity</td><td>50 Egoshards</td><td>400 Egoshards</td></tr><tr><td class="strong">00 Identity</td><td>15 Egoshards</td><td>150 Egoshards</td></tr>' +
        '<tr><td class="strong">0 Identity</td><td>3 Egoshards</td><td>–</td></tr><tr><td class="strong">E.G.O</td><td>50 Egoshards (E.G.O do not repeat)</td><td>400 Egoshards</td></tr></tbody></table></div>' +
        '<p class="muted small" style="margin:0">Free Lunacy: the Mirror Dungeon weekly bonus (up to 750 a week) is the only repeatable source. One-offs: 40 per story chapter and EX objective, 130 per third of a Canto, 260 for all EX objectives in a Canto, 40 per first Luxcavation clear and per Uptie story, plus Pass levels, events and maintenance mail (often 300).</p></section>';
    }
    function pullsTab() {
      var t = T(), p = t.pulls;
      ["lun", "tix", "deca", "ide", "n", "other"].forEach(function (k) { p[k] = num(p[k], k === "ide" ? 199 : 0); });
      p.md = [0, 1, 2, 3].indexOf(+p.md) >= 0 ? +p.md : 3;
      return pullsCard(p) + oddsCard(p) + savingCard(p) + uptieCard() + shardCard() +
        '<p class="muted small">Rates, Ideality, Uptie and Egoshard numbers from the Limbus Company wiki (Extraction, Uptie, Egoshard and Lunacy pages), read 9 Dec 2026.</p>';
    }
    api.I.tlNum = function (el) { var p = T().pulls, k = el.getAttribute("data-k"); p[k] = num(el.value, k === "ide" ? 199 : 0); save(); api.render(); };
    api.I.tlRate = function (el) { T().pulls.rate = el.value; save(); api.render(); };
    api.I.tlDate = function (el) { T().pulls.date = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : ""; save(); api.render(); };
    api.I.tlMd = function (el) { T().pulls.md = num(el.value, 3); save(); api.render(); };
    api.I.tlTeams = function (el) { (S.tlx = S.tlx || {}).teamsOnly = el.checked; api.render(); };

    /* ---------- Schemacraft ---------- */
    function cost(k) { return COST[k] == null ? null : COST[k]; }
    function score(i) { var t = S.tiers[i.k]; return t && t.score != null ? t.score : 30; }
    /* Best total rating for up to 4 different Sinners within the budget: dynamic programming over Sinners,
       number of picks and Cost used (exact, and fast enough to run for every status on each render). */
    function bestTeam(budget, kw, own) {
      var dp = [], n, b;
      for (n = 0; n <= 4; n++) { dp.push([]); for (b = 0; b <= budget; b++) dp[n].push(null); }
      dp[0][0] = { v: 0, pick: [] };
      C.SINNERS.forEach(function (sn) {
        var best = {};
        S.ids.forEach(function (i) {
          if (i.sk !== sn.k || cost(i.k) == null || cost(i.k) > budget || (own && !api.owned(i.k)) || (kw && i.kw.indexOf(kw) < 0)) return;
          var c = cost(i.k); if (!best[c] || score(i) > score(best[c])) best[c] = i;
        });
        var opts = Object.keys(best).map(function (c) { return best[c]; });
        if (!opts.length) return;
        var nd = dp.map(function (row) { return row.slice(); });
        for (n = 0; n < 4; n++) for (b = 0; b <= budget; b++) {
          var cur = dp[n][b]; if (!cur) continue;
          opts.forEach(function (i) {
            var nb = b + cost(i.k), v = cur.v + score(i);
            if (nb <= budget && (!nd[n + 1][nb] || v > nd[n + 1][nb].v)) nd[n + 1][nb] = { v: v, pick: cur.pick.concat([i]) };
          });
        }
        dp = nd;
      });
      var top = { v: -1, pick: [] };
      dp.forEach(function (row) { row.forEach(function (x) { if (x && (x.v > top.v || (x.v === top.v && x.pick.length > top.pick.length))) top = x; }); });
      return top.pick;
    }
    function rollTen(own) {
      for (var tries = 0; tries < 4000; tries++) {
        var sns = C.SINNERS.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4), pick = [], total = 0;
        sns.forEach(function (sn) {
          var l = S.ids.filter(function (i) { return i.sk === sn.k && cost(i.k) != null && (!own || api.owned(i.k)); });
          if (l.length) { var i = l[Math.floor(Math.random() * l.length)]; pick.push(i); total += cost(i.k); }
        });
        if (pick.length === 4 && total === 10) return pick;
      }
      return [];
    }
    function costTag(k) { var c = cost(k); return '<span class="sccost" title="Schemacraft cost">' + (c == null ? "?" : c) + "</span>"; }
    function teamLine(list) {
      var total = list.reduce(function (a, i) { return a + cost(i.k); }, 0);
      return '<div class="members">' + list.map(function (i) { return api.idChip(i, costTag(i.k)); }).join("") + '</div><span class="muted small">Total cost ' + total + "</span>";
    }
    function schemaTab() {
      if (!SC) return '<div class="notice">Schemacraft costs did not load.</div>';
      var t = T(), sc = t.schema, st = S.tracker.story || {};
      var team = sc.team.map(function (k) { return S.byKey[k]; }).filter(Boolean), total = team.reduce(function (a, i) { return a + cost(i.k); }, 0);
      var dupe = team.length !== team.map(function (i) { return i.sk; }).filter(function (v, ix, a) { return a.indexOf(v) === ix; }).length;
      var h = '<section class="card"><header><h2>Schemacraft</h2><span class="muted small">A roguelike deck-building mode, in Beta since 26 Nov 2026. Rules can still change.</span></header>' +
        '<div class="notice small">' + (st.c10 ? "Schemacraft unlocks after Canto X and Intervallo VII. Your Tracker shows Canto X cleared." : "Schemacraft unlocks after clearing Canto X and Intervallo VII, so it is not open for you yet. This page is here for when it is.") + "</div>" +
        '<ul class="steps"><li>You start with <b>6 Cost</b> to pick up to <b>4 Sinners</b> and their Identities. Or roll a random team of four whose Identities add up to <b>10 Cost</b> (a Randomized Team Reshuffle: you can hold 3, get 3 back each day, and earn up to 3 per run).</li>' +
        "<li>Each Identity has a cost from 0 to 6 (base LCB Sinner Identities cost 0).</li>" +
        "<li>You move through Schemas by rolling a die of 1 to 3. Rolling past the end causes a Schema Deformation, which raises enemy levels. Nodes are fights, Elite fights, choice events, a rest stop before the boss, and the boss.</li>" +
        "<li>Winning a fight lets you pick from six keyword packs; each pack has at least one Identity or E.G.O of its keyword. Duplicate Identities turn into Slivers, and Uptie stops at IV.</li>" +
        "<li>No Enkephalin or Modules needed. The Schemacraft Pass gives up to 1000 EXP a week (resets Thursday 06:00 KST) and pays out Thread, Spinchain, Threadskein and Universal shards over 40 levels.</li></ul>" +
        '<p class="muted small" style="margin:0">Rules: Limbus Company wiki. Costs: <a href="' + esc(SC.src) + '" target="_blank" rel="noopener">Limbus Deck</a>, read ' + esc(api.fmtDate(SC.asOf)) + ".</p></section>";
      h += '<section class="card"><header><h2>Your starting team</h2><span class="muted small">Pick up to four Sinners within 6 Cost.</span></header>' +
        (team.length ? teamLine(team) : '<p class="muted small" style="margin:0">Empty. Add Identities below, or use a suggestion.</p>') +
        '<div class="stats">' + stat("Cost used", total + " / 6", total > 6 ? "bad" : "") + stat("Sinners", team.length + " / 4", team.length > 4 ? "bad" : "") + "</div>" +
        (total > 6 ? '<div class="notice small">Over 6 Cost: only a random roll can start with this much (10 Cost).</div>' : "") + (dupe ? '<div class="notice small">Two Identities of the same Sinner: pick one.</div>' : "") +
        '<div class="row"><select id="sc-add" data-i="scAdd" aria-label="Add an Identity"><option value="">Add an Identity…</option>' +
        C.SINNERS.map(function (sn) {
          var l = S.ids.filter(function (i) { return i.sk === sn.k && cost(i.k) != null && (!sc.own || api.owned(i.k)); }).sort(function (a, b) { return cost(a.k) - cost(b.k) || score(b) - score(a); });
          return l.length ? '<optgroup label="' + esc(sn.n) + '">' + l.map(function (i) { return '<option value="' + esc(i.k) + '">' + cost(i.k) + " · " + esc(i.n) + (api.owned(i.k) ? " ✓" : "") + "</option>"; }).join("") + "</optgroup>" : "";
        }).join("") + "</select>" + (team.length ? '<button class="btn small ghost" data-a="scClear">Empty the team</button>' : "") + "</div>" +
        (team.length ? '<div class="chips">' + team.map(function (i) { return '<button class="chip" data-a="scDel" data-k="' + esc(i.k) + '">Remove ' + esc(api.sinner(i.sk).n) + "</button>"; }).join("") + "</div>" : "") +
        '<label class="check"><input type="checkbox" id="sc-own" data-i="scOwn"' + (sc.own ? " checked" : "") + "><span>Only Identities I own (in lists and suggestions)</span></label></section>";
      var kws = [""].concat(Object.keys(C.KEYWORDS));
      h += '<section class="card"><header><h2>Best starting teams within 6 Cost</h2><span class="muted small">The highest combined tier-list rating for up to four Sinners, overall and for each status. Tier lists rate the main game, not Schemacraft, so treat this as a starting point.</span></header>' +
        kws.map(function (kw) {
          var best = bestTeam(6, kw, sc.own);
          return '<div class="scbest"><div class="row spread"><b>' + (kw ? '<span class="kw" style="--c:' + C.KEYWORDS[kw] + '">' + kw + "</span>" : "Any status") + "</b>" +
            (best.length ? '<button class="btn small ghost" data-a="scUse" data-ks="' + esc(best.map(function (i) { return i.k; }).join(",")) + '">Use this team</button>' : "") + "</div>" +
            (best.length ? teamLine(best) : '<span class="muted small">Nothing fits.</span>') + "</div>";
        }).join("") +
        '<div class="row"><button class="btn small" data-a="scRoll">Roll a random 10-Cost team</button><span class="muted small">Shows the kind of team a Reshuffle can give.</span></div>' +
        (S.tlx && S.tlx.roll ? (S.tlx.roll.length ? teamLine(S.tlx.roll) : '<span class="muted small">No 10-Cost team found with these settings.</span>') : "") + "</section>";
      var f = S.tlx = S.tlx || {}; f.scSk = f.scSk || "";
      h += '<section class="card"><header><h2>Every Identity’s cost</h2></header><div class="filters"><select id="sc-sk" data-i="scSk" aria-label="Sinner"><option value="">All Sinners</option>' +
        C.SINNERS.map(function (sn) { return '<option value="' + sn.k + '"' + (f.scSk === sn.k ? " selected" : "") + ">" + esc(sn.n) + "</option>"; }).join("") + "</select></div>";
      for (var c = 6; c >= 0; c--) {
        var l = S.ids.filter(function (i) { return cost(i.k) === c && (!f.scSk || i.sk === f.scSk) && (!sc.own || api.owned(i.k)); });
        if (l.length) h += '<div class="sinhead"><b>' + c + ' Cost</b><span class="muted small num">' + l.length + '</span></div><div class="members">' + l.map(function (i) { return api.idChip(i); }).join("") + "</div>";
      }
      return h + "</section>";
    }
    api.I.scAdd = function (el) {
      var sc = T().schema, i = S.byKey[el.value]; if (!i) return;
      sc.team = sc.team.filter(function (k) { var x = S.byKey[k]; return x && x.sk !== i.sk; });
      if (sc.team.length < 4) sc.team.push(i.k); else api.toast("Four Sinners already: remove one first.");
      save(); api.render();
    };
    api.A.scDel = function (el) { var sc = T().schema; sc.team = sc.team.filter(function (k) { return k !== el.getAttribute("data-k"); }); save(); api.render(); };
    api.A.scClear = function () { T().schema.team = []; save(); api.render(); };
    api.A.scUse = function (el) { T().schema.team = el.getAttribute("data-ks").split(",").filter(function (k) { return S.byKey[k]; }).slice(0, 4); save(); api.render(); api.toast("Team set."); };
    api.I.scOwn = function (el) { T().schema.own = el.checked; save(); api.render(); };
    api.A.scRoll = function () { (S.tlx = S.tlx || {}).roll = rollTen(T().schema.own); api.render(); };
    api.I.scSk = function (el) { (S.tlx = S.tlx || {}).scSk = el.value; api.render(); };
    api.HOOKS.sheet.push(function (i) {
      var c = cost(i.k);
      return c == null ? "" : '<p class="small muted" style="margin:0">Schemacraft starting cost: <b>' + c + "</b> (" + '<a href="#guides/schema">Schemacraft planner</a>)</p>';
    });

    api.addTab("guides", "pulls", "Pulls & upties", pullsTab);
    api.addTab("guides", "schema", "Schemacraft", schemaTab);
  });
})();
