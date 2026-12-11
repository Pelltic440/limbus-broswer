/* Talk: have a conversation with any of the twelve Sinners, speaking as Dante or as Seojun (your own character).
   Who writes the Sinner's side, in this order:
   1. Claude, when this page is opened from Claude (the page's "sample" connection; Claude asks you once to allow it).
   2. The AI on your PC (Studio, in the Limbus Browser), when Ollama is running and a model is chosen.
   3. Built-in replies (js/talk-lines.js), which need nothing and work everywhere.
   You can pick one yourself in the list under the chat. The character cards come from js/talk-canon.js.
   Dante cannot speak words (they tick, and the Sinners understand), so what you write as Dante is shown as a thought.
   Story safety: the Sinner's later changes (the "arc" notes) are used only for Cantos you marked cleared in the Tracker.
   Saved on this device only (key lcb.talk.v1): the last Sinner, who you speak as, the chats, your settings. Not synced. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    var CAN = window.LCBTalkCanon, TL = window.LCBTalkLines;
    if (!CAN || !TL) return;
    var S = api.S, C = api.C, esc = api.esc, $ = api.$;
    var KEY = "lcb.talk.v1";
    var LENS = { short: ["Short", "one or two sentences", 120], normal: ["Normal", "two to four sentences", 260], long: ["Long", "four to seven sentences", 520] };

    /* ---------- saved state ---------- */
    function known(k) { return C.SINNERS.some(function (s) { return s.k === k; }); }
    function load() {
      var d = { sk: (S.prefs && S.prefs.mode === "fixed" && known(S.prefs.fixed)) ? S.prefs.fixed : "yisang", who: "dante", len: "normal", engine: "auto", set: { dante: "quiet", seojun: "street" }, convs: {} };
      var o = api.lsGet(KEY);
      if (o && typeof o === "object") {
        if (known(o.sk)) d.sk = o.sk;
        if (o.who === "seojun" || o.who === "dante") d.who = o.who;
        if (LENS[o.len]) d.len = o.len;
        if (["auto", "claude", "local", "offline"].indexOf(o.engine) >= 0) d.engine = o.engine;
        ["dante", "seojun"].forEach(function (w) { if (o.set && typeof o.set[w] === "string") d.set[w] = o.set[w]; });
        if (o.convs && typeof o.convs === "object") Object.keys(o.convs).forEach(function (k) {
          var c = o.convs[k]; if (c && Array.isArray(c.msgs)) d.convs[k] = { msgs: c.msgs.filter(function (m) { return m && (m.r === "me" || m.r === "it") && typeof m.t === "string"; }).slice(-60), used: Array.isArray(c.used) ? c.used.slice(-12) : [] };
        });
      }
      return d;
    }
    var T = load();
    var R = S.talk = { busy: false, ctl: null, timer: 0, draft: "", err: "", about: false, probing: false };
    function persist() {
      Object.keys(T.convs).forEach(function (k) { var c = T.convs[k]; if (c.msgs.length > 60) c.msgs = c.msgs.slice(-60); if (c.used.length > 12) c.used = c.used.slice(-12); });
      api.lsSet(KEY, T);
    }
    function convOf(sk, who) { var k = sk + "|" + who; return T.convs[k] || (T.convs[k] = { msgs: [], used: [] }); }
    function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }
    function firstName(sk) { return api.sinner(sk).n.split(" ")[0]; }

    /* ---------- who writes the reply ---------- */
    function local() { var st = api.SHELL && api.studio; return !!(st && st.X.llm.st === "ok" && st.cfg().model); }
    function avail() { var a = []; if (S.sample) a.push("claude"); if (local()) a.push("local"); a.push("offline"); return a; }
    function engineNow() { var a = avail(); return T.engine !== "auto" && a.indexOf(T.engine) >= 0 ? T.engine : a[0]; }
    function engineLabel(id) {
      return id === "claude" ? "Claude" : id === "local" ? "The AI on this PC (" + api.studio.cfg().model + ")" : "Built-in replies (no AI)";
    }

    /* ---------- built-in replies ---------- */
    function offlinePool(sk, who, cat) {
      var by = TL.BY[sk] || {}, raw = by[cat] || by.generic || [], pool = [];
      raw.forEach(function (l) {
        var m = /^([DS]):/.exec(l);
        if (m && ((m[1] === "D" && who !== "dante") || (m[1] === "S" && who !== "seojun"))) return;
        var t = (m ? l.slice(2) : l).replace(/\{you\}/g, who === "seojun" ? "Seojun" : "Manager");
        pool.push(t); if (m) pool.push(t);
      });
      return pool;
    }
    function offlineReply(sk, who, text, conv) {
      var pool = offlinePool(sk, who, TL.classify(text));
      var fresh = pool.filter(function (l) { return conv.used.indexOf(l) < 0; });
      var line = pickOne(fresh.length ? fresh : pool);
      conv.used.push(line);
      if (Math.random() < 0.35) {
        var beats = (who === "dante" && Math.random() < 0.4) ? TL.DANTE_BEATS : (TL.BEATS[sk] || []);
        if (beats.length) line = pickOne(beats) + " " + line;
      }
      return line;
    }
    function openLine(sk, who) {
      var slot = api.K.daySlot(new Date().getHours()), pool = (C.LINES[sk] && C.LINES[sk][slot]) || [];
      if (who === "seojun") pool = pool.filter(function (l) { return !/Manager|Dante|Mephistopheles|\bship\b|\bdeck\b|aboard/i.test(l); });
      if (!pool.length) pool = offlinePool(sk, who, "greet");
      return pickOne(pool.length ? pool : ["..."]);
    }

    /* ---------- the instructions for the AI ---------- */
    function clearedCantos() { return C.CANTOS.filter(function (c) { return S.tracker.story[c[0]]; }); }
    function sinnerCard(sk) {
      var c = CAN.SINNERS[sk], sn = api.sinner(sk);
      var arcs = (c.arc || []).filter(function (a) { return S.tracker.story[a[0]]; }).map(function (a) { return a[1]; });
      var now = arcs.length ? arcs.join(" ") : (c.early || "They are as they are early in the story. Use the personality above as it stands.");
      return "NAME: " + sn.n + "\nLOOKS: " + c.look + "\nPERSONALITY: " + c.who + "\nHOW THEY SPEAK: " + c.talk + "\nLIKES AND HABITS: " + c.likes + "\nWHERE THEY ARE IN THEIR STORY NOW (use only this): " + now;
    }
    function sysPrompt(sk, who) {
      var sn = api.sinner(sk), n = sn.n, cl = clearedCantos().map(function (c) { return c[1]; });
      var setting = (CAN.SETTINGS[who].filter(function (s) { return s[0] === T.set[who]; })[0] || CAN.SETTINGS[who][0])[1];
      var p = "You are writing one character, " + n + ", in a short back-and-forth conversation. The character is from Limbus Company, a game by Project Moon. Stay faithful to the card below and to the game's tone.\n\n" +
        "CHARACTER CARD\n" + sinnerCard(sk) + "\n\n";
      if (who === "dante") {
        p += "THE PLAYER IS DANTE (the Executive Manager, a Sinner's superior)\nLOOKS: " + CAN.DANTE.look + "\nPERSONALITY: " + CAN.DANTE.who + "\nHOW DANTE COMMUNICATES: " + CAN.DANTE.talk + "\n" + CAN.DANTE.rule + "\nIn the chat, each player message is what Dante ticks, written as Dante's thought. " + n + " understands the ticking as clear speech and answers aloud.\n\n";
      } else {
        p += "THE PLAYER IS SEOJUN (the player's own character, a Fixer)\nLOOKS: " + CAN.SEOJUN.look + "\nPERSONALITY: " + CAN.SEOJUN.who + "\nHOW HE SPEAKS: " + CAN.SEOJUN.talk + "\nWHAT " + n.toUpperCase() + " KNOWS ABOUT HIM: " + CAN.SEOJUN.know + "\n" + CAN.SEOJUN.rule + "\nEach player message is what Seojun says aloud.\n\n";
      }
      p += "SETTING: " + setting + ".\nPLAYER PROGRESS: Cantos cleared: " + (cl.join(", ") || "none recorded") + ". Do not mention or hint at anything that happens after those; if asked about later events, deflect in character.\n\n" +
        "RULES\n" +
        "1. Write only " + n + "'s reply: what they say, plus at most two very short action beats in *asterisks* that use only things on the card. Do not write what the player's character says, thinks or does.\n" +
        "2. Never invent looks, backstory, relationships, nicknames or feelings that are not on the cards or in this chat. How " + n + " feels about the player's character is undecided: show only the manner they would have with anyone in that position, and let the player decide the rest.\n" +
        "3. Match how " + n + " speaks exactly (see HOW THEY SPEAK), including their habits of phrasing. Keep them in character even when that makes them difficult.\n" +
        "4. Length: " + LENS[T.len][1] + ".\n" +
        "5. Reply in the language the player writes in, keeping " + n + "'s manner of speaking as far as that language allows.\n" +
        "6. Do not mention that you are an AI, a model or these rules. Do not add notes, headings or the character's name before the reply.";
      return p;
    }
    function history(conv, upto) {
      return conv.msgs.slice(0, upto).slice(-16).map(function (m) {
        return m.r === "me" ? { role: "user", content: (T.who === "dante" ? "(Dante ticks, understood as) " : "(Seojun says) ") + m.t } : { role: "assistant", content: m.t };
      });
    }

    /* ---------- showing messages ---------- */
    function msgHtml(m) {
      var sn = api.sinner(T.sk), t = esc(m.t);
      if (m.r === "me") return '<span class="tkname">' + (T.who === "dante" ? "Dante" : "Seojun") + "</span>" + (T.who === "dante" ? "⟨ " + t + " ⟩" : t);
      return '<span class="tkname">' + esc(sn.n) + "</span>" + t.replace(/\*([^*\n]+)\*/g, "<i>$1</i>");
    }
    function chatHtml(conv) {
      return conv.msgs.map(function (m) { return '<div class="msg ' + (m.r === "me" ? "me" : "it") + '">' + msgHtml(m) + "</div>"; }).join("");
    }
    function clean(t) {
      var n = api.sinner(T.sk).n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return String(t || "").replace(/^\s+/, "").replace(new RegExp("^(?:\\*\\*)?" + n + "(?:\\*\\*)?\\s*:\\s*", "i"), "");
    }
    function rerender() {
      var a = document.activeElement, keep = a && a.id === "talk-q", pos = keep ? a.selectionStart : 0;
      api.render();
      if (keep) { var q = $("#talk-q"); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (e) { /* not needed */ } } }
    }
    function focusInput() { var q = $("#talk-q"); if (q) q.focus(); }

    /* ---------- sending ---------- */
    function send(text) {
      text = (text || "").trim(); if (!text || R.busy) return;
      var sk = T.sk, who = T.who, conv = convOf(sk, who), eng = engineNow();
      conv.msgs.push({ r: "me", t: text });
      var reply = { r: "it", t: "…" }; conv.msgs.push(reply);
      var upto = conv.msgs.length - 1; // the history sent to the AI stops before the empty reply
      R.draft = ""; R.err = ""; R.busy = true; R.engine = eng; R.ctl = typeof AbortController === "function" ? new AbortController() : null;
      function paint() { var c = $("#talkchat"); if (c && c.lastElementChild) { c.lastElementChild.innerHTML = msgHtml(reply); try { c.lastElementChild.scrollIntoView({ block: "nearest" }); } catch (e) { /* not needed */ } } }
      function finish(msg) {
        R.busy = false; R.ctl = null; R.timer = 0;
        if (msg) R.err = msg;
        if (!reply.t || reply.t === "…") conv.msgs.splice(conv.msgs.indexOf(reply), 1);
        persist();
        if (S.view === "talk") { rerender(); if (!R.err) focusInput(); }
      }
      rerender();
      if (eng === "offline") {
        R.timer = setTimeout(function () { reply.t = offlineReply(sk, who, text, conv); finish(); }, 450 + Math.random() * 500);
        return;
      }
      var sys = sysPrompt(sk, who), hist = history(conv, upto);
      if (eng === "claude") {
        S.sample([{ role: "user", content: sys }].concat(hist), { cache: false, modelTier: "default", signal: R.ctl && R.ctl.signal, onText: function (u) { reply.t = clean(u.text) || "…"; paint(); } }).then(function (r) {
          reply.t = clean(r.text); finish();
        }, function (e) {
          var keep = e && e.text ? clean(e.text) : "";
          if (keep) reply.t = keep;
          var msg = { cancelled: "", not_granted: "Claude was not allowed for this page, so the built-in replies are used instead.", sampling_disabled: "Claude is not available for this page, so the built-in replies are used instead.", rate_limited: "Too many messages right now. Wait a little and try again, or pick Built-in replies below.", session_expired: "Please sign in to Claude again.", refused: "Claude declined that one. Try wording it differently." }[e && e.code];
          if (msg === undefined) msg = "Something went wrong reaching Claude. Try again, or pick Built-in replies below.";
          if (e && (e.code === "not_granted" || e.code === "sampling_disabled")) S.sample = null;
          finish(msg);
        });
        return;
      }
      var ST = api.studio, max = LENS[T.len][2];
      ST.LLM.chat([{ role: "system", content: sys }].concat(hist), { model: ST.cfg().model, temp: 0.85, ctx: ST.cfg().ctx, max: max }, function (t) { reply.t = clean(ST.stripThink(t)) || "…"; paint(); }, R.ctl && R.ctl.signal).then(function (r) {
        reply.t = clean(ST.stripThink(r.text)); finish();
      }, function (e) {
        finish(e && e.kind === "abort" ? "" : ST.explain(e, "llm"));
      });
    }

    /* ---------- the page ---------- */
    function aboutHtml(sk) {
      var c = CAN.SINNERS[sk], sn = api.sinner(sk), cl = {}, locked = 0, shown = [];
      clearedCantos().forEach(function (x) { cl[x[0]] = 1; });
      (c.arc || []).forEach(function (a) { if (cl[a[0]]) shown.push(a[1]); else locked++; });
      var p = T.who === "dante" ? CAN.DANTE : CAN.SEOJUN;
      return '<div class="col talkabout" style="gap:8px"><div><b>How ' + esc(sn.n) + " looks</b><p>" + esc(c.look) + "</p></div>" +
        "<div><b>Personality</b><p>" + esc(c.who) + "</p></div><div><b>How they speak</b><p>" + esc(c.talk) + "</p></div><div><b>Likes and habits</b><p>" + esc(c.likes) + "</p></div>" +
        (shown.length || c.early ? "<div><b>Changes you have reached in the story</b><p>" + esc((shown.length ? shown.join(" ") : c.early)) + "</p></div>" : "") +
        (locked ? '<p class="muted small">' + locked + " more change" + (locked === 1 ? "" : "s") + " later in the story " + (locked === 1 ? "is" : "are") + " hidden until you mark the Canto as cleared in the Tracker.</p>" : "") +
        "<div><b>You, as " + esc(p.n) + "</b><p>" + esc(p.look) + "</p><p>" + esc(p.who) + "</p><p>" + esc(p.talk) + "</p></div></div>";
    }
    function talkTab() {
      if (api.SHELL && api.studio && api.studio.X.llm.st === "new" && !R.probing) {
        R.probing = true; api.studio.kick();
        setTimeout(function () { if (S.view === "talk" && !R.busy) rerender(); }, 1800);
        setTimeout(function () { R.probing = false; if (S.view === "talk" && !R.busy) rerender(); }, 4500);
      }
      var sk = T.sk, who = T.who, sn = api.sinner(sk), conv = convOf(sk, who), eng = engineNow(), av = avail();
      if (!conv.msgs.length) { conv.msgs.push({ r: "it", t: openLine(sk, who) }); persist(); }
      var h = '<section class="card"><header><h2>Talk with a Sinner</h2><span class="muted small">Speak as Dante or as Seojun. Each Sinner talks the way they do in the game.</span></header>' +
        '<div class="chips" role="group" aria-label="Who to talk to">' + C.SINNERS.map(function (s) {
          return '<button class="chip" data-a="talkSinner" data-k="' + s.k + '" aria-pressed="' + (s.k === sk) + '" style="--sinner:' + s.c + '">' + api.sbadge(s.k) + esc(s.n) + "</button>";
        }).join("") + "</div>" +
        '<div class="chips" role="group" aria-label="Who you speak as" style="margin-top:8px">' +
        ["dante", "seojun"].map(function (w) { return '<button class="chip" data-a="talkWho" data-k="' + w + '" aria-pressed="' + (w === who) + '" style="--sinner:' + sn.c + '">Speak as ' + (w === "dante" ? "Dante" : "Seojun") + "</button>"; }).join("") + "</div>" +
        '<p class="muted small" style="margin:8px 0 0">' + (who === "dante" ? "Dante cannot speak words. They tick, and the Sinners understand. What you write is shown as a thought." : "Seojun speaks aloud. The Sinners know him only a little, and do not know his past unless you tell them.") + "</p>" +
        '<div class="row"><button class="btn small ghost" data-a="talkAbout" aria-expanded="' + R.about + '">' + (R.about ? "Hide" : "Show") + " how " + esc(firstName(sk)) + " looks and talks</button></div>" +
        (R.about ? aboutHtml(sk) : "") + "</section>";
      h += '<section class="card" style="--sinner:' + sn.c + '"><header><h2>' + api.sbadge(sk) + " " + esc(sn.n) + '</h2><span class="muted small">Replies by: ' + esc(engineLabel(eng)) + "</span></header>" +
        '<div class="chat" id="talkchat" aria-live="polite">' + chatHtml(conv) + "</div>" +
        (R.err ? '<div class="notice warn">' + esc(R.err) + "</div>" : "") +
        (eng === "offline" ? '<div class="notice">These are built-in replies: ' + esc(firstName(sk)) + " answers from a set of lines, so it is less flexible than a real conversation. " + (api.SHELL ? "For real conversation, set up Studio (the Studio tab) so an AI on your PC can answer." : "Open this page from Claude to have Claude answer instead.") + "</div>" : "") +
        '<form class="search" data-f="talk"><input class="field" id="talk-q" data-i="talkDraft" value="' + esc(R.draft) + '" autocomplete="off" placeholder="' + esc(who === "dante" ? "Think something for " + firstName(sk) + " to hear" : "Say something to " + firstName(sk)) + '" aria-label="Your message"' + (R.busy ? " disabled" : "") + ">" +
        (R.busy ? '<button class="btn" type="button" data-a="talkStop">Stop</button>' : '<button class="btn primary" type="submit">Send</button>') + "</form>" +
        '<div class="row"><button class="btn small ghost" data-a="talkClear">New conversation</button>' +
        '<label class="small muted">Place<select data-i="talkOpt" data-k="set" aria-label="Where the conversation takes place">' + CAN.SETTINGS[who].map(function (s) { return '<option value="' + s[0] + '"' + (T.set[who] === s[0] ? " selected" : "") + ">" + esc(s[1]) + "</option>"; }).join("") + "</select></label>" +
        '<label class="small muted">Reply length<select data-i="talkOpt" data-k="len" aria-label="Reply length">' + Object.keys(LENS).map(function (k) { return '<option value="' + k + '"' + (T.len === k ? " selected" : "") + ">" + LENS[k][0] + "</option>"; }).join("") + "</select></label>" +
        '<label class="small muted">Replies by<select data-i="talkOpt" data-k="engine" aria-label="Who writes the replies"><option value="auto"' + (T.engine === "auto" ? " selected" : "") + ">Automatic</option>" +
        av.map(function (e) { return '<option value="' + e + '"' + (T.engine === e ? " selected" : "") + ">" + esc(engineLabel(e)) + "</option>"; }).join("") + "</select></label></div>" +
        '<p class="muted small" style="margin:0">Chats stay on this device. Greeting lines and replies are original fan writing, not lines from the game.</p></section>';
      return h;
    }

    /* ---------- wiring ---------- */
    api.addNav("talk", "Talk", "Speak with a Sinner as Dante or Seojun");
    api.V.talk = api.sectionView("talk");
    api.addTab("talk", "", "Talk", talkTab);
    api.A.talkSinner = function (el) { var k = el.getAttribute("data-k"); if (!known(k)) return; T.sk = k; R.err = ""; persist(); rerender(); focusInput(); };
    api.A.talkWho = function (el) { var w = el.getAttribute("data-k"); if (w !== "dante" && w !== "seojun") return; T.who = w; R.err = ""; persist(); rerender(); focusInput(); };
    api.A.talkWith = function (el) { var k = el.getAttribute("data-k"); if (known(k)) { T.sk = k; R.err = ""; persist(); } if (location.hash === "#talk") rerender(); else location.hash = "#talk"; };
    api.A.talkAbout = function () { R.about = !R.about; rerender(); };
    api.A.talkClear = function () { if (R.busy) return; delete T.convs[T.sk + "|" + T.who]; R.err = ""; persist(); rerender(); focusInput(); };
    api.A.talkStop = function () { if (R.ctl) R.ctl.abort(); else if (R.timer) { clearTimeout(R.timer); R.timer = 0; var c = convOf(T.sk, T.who); c.msgs.pop(); R.busy = false; persist(); rerender(); } };
    api.I.talkDraft = function (el) { R.draft = el.value; };
    api.I.talkOpt = function (el) {
      var k = el.getAttribute("data-k"), v = el.value;
      if (k === "set") T.set[T.who] = v; else if (k === "len" && LENS[v]) T.len = v; else if (k === "engine") T.engine = v;
      persist(); rerender();
    };
    api.F.talk = function () { var q = $("#talk-q"); send(q ? q.value : R.draft); };
    api.talk = { T: T, R: R, sysPrompt: sysPrompt, offlineReply: offlineReply, openLine: openLine, send: send, engineNow: engineNow, avail: avail };
  });
})();
