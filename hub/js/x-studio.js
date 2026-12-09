/* Studio (Limbus Browser on a PC only): an AI that runs on your own computer.
   This file: the shared engine layer, Studio > Chat (plain chat and the Limbus helper) and Studio > Setup.
   js/x-studio-make.js adds Studio > Scenes and Studio > Images and uses api.studio from here.

   How it works. The writing AI is Ollama (https://ollama.com), a free program that runs language models on your PC
   and answers on http://127.0.0.1:11434. The Hub calls it straight from this page. Images come from a free image
   program on your PC (Stable Diffusion WebUI or ComfyUI). Nothing here is sent to the internet: addresses are limited
   to this PC and the home network (see baseUrl).
   Saved in this browser's own storage (key lcb.studio.v1), not in the synced documents: chat, cast list, scenes, settings.
   Model names and sizes in MODELS were read from ollama.com/library on 9 Dec 2026; new models appear often, so
   Setup also takes any tag typed in.
   Nothing here filters or rewrites what the player asks for: the model's own behaviour is what it is. */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    if (!api.SHELL) return; // the phone page and the Claude-hosted Hub cannot reach a program on the PC
    var S = api.S, C = api.C, esc = api.esc, G = window.LCBGuides || {}, D = window.LCBData || {};
    var CAN = window.LCBStudioCanon || { SINNERS: {}, OTHERS: {} };

    /* ---------- saved state ---------- */
    var KEY = "lcb.studio.v1";
    var DEF = { cfg: { llm: "http://127.0.0.1:11434", model: "", ctx: 8192, temp: 0.8, vram: "", helper: 1, img: "a1111", imgUrl: "http://127.0.0.1:7860", imgModel: "" }, chat: [], cast: [], scenes: [] };
    function clone(o) { return JSON.parse(JSON.stringify(o)); }
    function load() {
      var o = null, d = clone(DEF);
      try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { o = null; }
      if (o && typeof o === "object") {
        if (o.cfg && typeof o.cfg === "object") Object.keys(d.cfg).forEach(function (k) { if (o.cfg[k] !== undefined && typeof o.cfg[k] === typeof d.cfg[k]) d.cfg[k] = o.cfg[k]; });
        ["chat", "cast", "scenes"].forEach(function (k) { if (Array.isArray(o[k])) d[k] = o[k]; });
      }
      return d;
    }
    var X = S.studio = { d: load(), llm: { st: "new", ver: "", models: [], err: "" }, img: { st: "new", err: "", models: [] }, pull: null, busy: false, ctl: null, gpu: undefined, draft: "", imgDraft: "" };
    function save() {
      var d = X.d; d.chat = d.chat.slice(-30).map(function (m) { return { role: m.role, content: String(m.content || "").slice(0, 12000) }; });
      d.scenes = d.scenes.slice(0, 40); d.cast = d.cast.slice(0, 40);
      try { localStorage.setItem(KEY, JSON.stringify(d)); return true; }
      catch (e) { api.toast("Could not save: this browser's storage is full. Delete some saved scenes."); return false; }
    }
    function cfg() { return X.d.cfg; }

    /* ---------- talking to programs on this PC ---------- */
    var PRIV = /^https?:\/\/(localhost|127(?:\.\d{1,3}){3}|\[::1\]|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(?::\d{1,5})?$/i;
    function baseUrl(u) { u = String(u || "").trim().replace(/\/+$/, ""); return PRIV.test(u) ? u : ""; }
    function hfetch(url, opt, ms, ext) {
      var ctl = new AbortController(), t = 0, timed = false, o = opt || {};
      if (ext) { if (ext.aborted) ctl.abort(); else ext.addEventListener("abort", function () { ctl.abort(); }); }
      if (ms) t = setTimeout(function () { timed = true; ctl.abort(); }, ms);
      o.signal = ctl.signal;
      return fetch(url, o).then(function (r) { clearTimeout(t); return r; }, function (e) {
        clearTimeout(t);
        if (e && e.name === "AbortError" && !timed) throw { kind: "abort", msg: "Stopped." };
        throw { kind: "net", msg: timed ? "No answer in time." : "No connection." };
      });
    }
    function httpErr(r) {
      return r.text().then(function (t) {
        var m = ""; try { var j = JSON.parse(t); m = j.error || j.detail || j.message || ""; if (m && typeof m === "object") m = m.message || JSON.stringify(m); } catch (e) { m = ""; }
        if (!m && t) m = t.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 200);
        m = String(m);
        throw { kind: "http", status: r.status, msg: m || ("HTTP " + r.status) };
      });
    }
    function okJson(r) { return r.ok ? r.json() : httpErr(r); }
    function jget(url, ms, ext) { return hfetch(url, {}, ms, ext).then(okJson); }
    function jpost(url, body, ms, ext) { return hfetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, ms, ext).then(okJson); }
    function readLines(r, onObj) {
      var rd = r.body.getReader(), dec = new TextDecoder(), buf = "";
      function one(line) { if (!line.trim()) return; var o; try { o = JSON.parse(line); } catch (e) { return; } onObj(o); }
      function pump() {
        return rd.read().then(function (x) {
          if (x.done) { one(buf); return; }
          buf += dec.decode(x.value, { stream: true });
          var ix; while ((ix = buf.indexOf("\n")) >= 0) { var line = buf.slice(0, ix); buf = buf.slice(ix + 1); one(line); }
          return pump();
        }, function () { throw { kind: "abort", msg: "Stopped." }; });
      }
      return pump();
    }

    /* A request that ignores the answer. If it goes through while a normal request fails, the program is running
       but is refusing this page (a security rule on the program's side), which needs a different fix than "not running". */
    function reach(url) {
      var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 3000);
      return fetch(url, { mode: "no-cors", cache: "no-store", signal: ctl.signal }).then(function () { clearTimeout(t); return true; }, function () { clearTimeout(t); return false; });
    }

    /* The writing AI (Ollama). */
    var LLM = {
      url: function () { return baseUrl(cfg().llm) || DEF.cfg.llm; },
      version: function () { return jget(LLM.url() + "/api/version", 3500); },
      tags: function () { return jget(LLM.url() + "/api/tags", 8000); },
      chat: function (messages, opt, onText, signal) {
        var body = { model: opt.model, messages: messages, stream: true, think: false, keep_alive: "10m", options: { temperature: opt.temp, num_ctx: opt.ctx } };
        if (opt.max) body.options.num_predict = opt.max;
        function go() {
          return hfetch(LLM.url() + "/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, 240000, signal).then(function (r) {
            if (!r.ok) return httpErr(r);
            var text = "", stats = null;
            return readLines(r, function (o) {
              if (o.error) throw { kind: "http", msg: String(o.error) };
              if (o.message && o.message.content) { text += o.message.content; onText(text); }
              if (o.done) stats = o;
            }).then(function () { return { text: text, stats: stats }; });
          });
        }
        return go().catch(function (e) { if (e && e.kind === "http" && /think/i.test(e.msg || "") && body.think !== undefined) { delete body.think; return go(); } throw e; });
      },
      pull: function (tag, onProg, signal) {
        return hfetch(LLM.url() + "/api/pull", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: tag, stream: true }) }, 60000, signal).then(function (r) {
          if (!r.ok) return httpErr(r);
          return readLines(r, function (o) { if (o.error) throw { kind: "http", msg: String(o.error) }; onProg(o); });
        });
      },
      del: function (tag) {
        return hfetch(LLM.url() + "/api/delete", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: tag }) }, 15000).then(function (r) { return r.ok ? true : httpErr(r); });
      }
    };

    var ORIGINS_STEPS = "One-time fix: press the Windows key, type cmd and press Enter. In the black window type this line exactly, then press Enter: setx OLLAMA_ORIGINS \"*\"  (it should say SUCCESS). Then right-click the llama icon near the clock, choose Quit, start Ollama again from the Start menu, and press Check again here.";
    var ORIGINS_FIX = "Ollama is running, but it is refusing this page (a built-in security rule). " + ORIGINS_STEPS;
    function explain(e, what) {
      if (!e) return "Something went wrong.";
      if (e.kind === "abort") return "Stopped.";
      var tail = what === "img" ? "" : " Check that Ollama is running (a llama icon near the clock). If it is, open Studio > Setup > If it does not connect.";
      if (e.kind === "net") return "Could not reach the " + (what === "img" ? "image program" : "writing AI") + " on this PC (" + e.msg + ")." + tail;
      var m = e.msg || "";
      if (/not found|pull/i.test(m) && what === "llm") return "That model is not downloaded yet. Open Studio > Setup and download it.";
      if (/memory|alloc|out of/i.test(m)) return "That model is too big for this PC's memory. Pick a smaller one in Studio > Setup.";
      if (e.status === 403) return ORIGINS_FIX;
      return m ? "The program answered with an error: " + m.slice(0, 220) : "The program answered with an error.";
    }
    function stripThink(t) { return String(t || "").replace(/<think>[\s\S]*?<\/think>\s*/g, "").replace(/<think>[\s\S]*$/, ""); }

    /* ---------- hardware and models ---------- */
    var MODELS = [
      { tag: "gemma4:e2b", gb: "about 5", need: 0, name: "Gemma 4 E2B", note: "Small and quick. Fine on a PC without a strong graphics card." },
      { tag: "qwen3.5:4b", gb: "about 3.5", need: 4, name: "Qwen 3.5 4B", note: "Very small download. Good for chat and quick answers." },
      { tag: "gemma4:e4b", gb: "about 7", need: 6, name: "Gemma 4 E4B", note: "Good all-rounder for 6 to 8 GB graphics cards." },
      { tag: "qwen3.5:9b", gb: "about 7", need: 8, name: "Qwen 3.5 9B", note: "Strong at following instructions and long answers. 8 GB cards and up." },
      { tag: "gemma4:12b", gb: "about 8", need: 10, name: "Gemma 4 12B", note: "Better writing. For 10 to 12 GB graphics cards." },
      { tag: "gemma4:26b", gb: "about 18", need: 16, name: "Gemma 4 26B", note: "High quality. For 16 GB cards and up (a bit slower if it does not fully fit)." },
      { tag: "gemma4:31b", gb: "about 20", need: 24, name: "Gemma 4 31B", note: "The best prose here. For 24 GB cards." }
    ];
    function pickFor(v) { v = parseFloat(v); if (!(v > 0)) return "gemma4:e2b"; return v < 5 ? "gemma4:e2b" : v < 9 ? "gemma4:e4b" : v < 14 ? "gemma4:12b" : v < 20 ? "gemma4:26b" : "gemma4:31b"; }
    var VRAM = [["", "I don't know yet"], ["0", "No dedicated graphics card (built-in only)"], ["4", "4 GB"], ["6", "6 GB"], ["8", "8 GB"], ["10", "10 GB"], ["12", "12 GB"], ["16", "16 GB"], ["24", "24 GB or more"]];
    function detectGpu() {
      if (X.gpu !== undefined) return; X.gpu = null;
      try {
        if (!navigator.gpu || !navigator.gpu.requestAdapter) { X.gpu = { name: "" }; return; }
        navigator.gpu.requestAdapter().then(function (a) {
          if (!a) { X.gpu = { name: "" }; return; }
          return Promise.resolve(a.info || (a.requestAdapterInfo ? a.requestAdapterInfo() : null)).then(function (i) {
            i = i || {}; var name = [i.vendor, i.description || i.device || i.architecture].filter(Boolean).join(" ");
            X.gpu = { name: name.trim(), integrated: /intel.*(uhd|iris|hd graphics|xe)|radeon\(tm\) graphics|radeon graphics\b|vega \d+ graphics|adreno/i.test(name) && !/radeon rx|geforce|rtx|gtx/i.test(name) };
          });
        }).catch(function () { X.gpu = { name: "" }; }).then(function () { repaint(); });
      } catch (e) { X.gpu = { name: "" }; }
    }
    function repaint() { if (S.view === "studio") api.render(); }

    /* ---------- probing the programs ---------- */
    function autoModel() {
      var have = X.llm.models.map(function (m) { return m.name; });
      if (cfg().model && have.indexOf(cfg().model) >= 0) return;
      var pick = "";
      MODELS.slice().reverse().forEach(function (m) { if (!pick && have.indexOf(m.tag) >= 0) pick = m.tag; });
      cfg().model = pick || have[0] || ""; save();
    }
    function probeLlm() {
      var L = X.llm; if (L.st === "checking") return; L.st = "checking"; L.err = "";
      LLM.version().then(function (v) { L.ver = (v && v.version) || ""; return LLM.tags(); }).then(function (t) {
        L.models = ((t && t.models) || []).map(function (m) { return { name: m.name, size: m.size || 0, p: (m.details && m.details.parameter_size) || "" }; }).filter(function (m) { return !/embed/i.test(m.name); });
        L.st = "ok"; autoModel();
      }).catch(function (e) {
        L.st = "down"; L.cors = false; L.err = explain(e, "llm");
        if (e && e.kind === "net") return reach(LLM.url() + "/api/version").then(function (up) { if (up) { L.cors = true; L.err = ORIGINS_FIX; } });
      }).then(repaint);
    }
    function kick() { if (X.llm.st === "new") probeLlm(); }
    var IMGBASE = { a1111: "http://127.0.0.1:7860", comfy: "http://127.0.0.1:8188" };
    function imgUrl() { return baseUrl(cfg().imgUrl) || IMGBASE[cfg().img] || IMGBASE.a1111; }
    function probeImg() {
      var I = X.img; if (I.st === "checking") return; I.st = "checking"; I.err = "";
      var a1 = cfg().img === "a1111";
      function tryUrl(u) {
        return a1 ? jget(u + "/sdapi/v1/sd-models", 5000).then(function (l) { return (Array.isArray(l) ? l : []).map(function (m) { return m.title || m.model_name; }).filter(Boolean); })
          : jget(u + "/object_info/CheckpointLoaderSimple", 8000).then(function (o) { var r = o && o.CheckpointLoaderSimple && o.CheckpointLoaderSimple.input && o.CheckpointLoaderSimple.input.required; return (r && r.ckpt_name && r.ckpt_name[0]) || []; });
      }
      tryUrl(imgUrl()).catch(function (e) {
        if (!a1 && e && e.kind === "net" && imgUrl() === IMGBASE.comfy) return tryUrl("http://127.0.0.1:8000").then(function (m) { cfg().imgUrl = "http://127.0.0.1:8000"; save(); return m; });
        throw e;
      }).then(function (models) {
        I.models = models; I.st = "ok";
        if (!cfg().imgModel || models.indexOf(cfg().imgModel) < 0) { cfg().imgModel = models[0] || ""; save(); }
      }).catch(function (e) {
        I.st = "down"; I.cors = false;
        if (e && e.kind === "http" && e.status === 404 && a1) { I.err = "The WebUI is running but its API is switched off. Add --api to its start options (step 3 below) and start it again."; return; }
        I.err = e && e.kind === "net" ? "Could not reach the image program at " + imgUrl() + ". Is it running with the options shown below?" : explain(e, "img");
        if (e && e.kind === "net") return reach(imgUrl()).then(function (up) {
          if (up) { I.cors = true; I.err = "The image program is running but is refusing this page. " + (a1 ? "Add --cors-allow-origins=* to its start options (step 3 below) and start it again." : "In ComfyUI Settings > Server-Config, set Enable CORS header to * and restart it."); }
        });
      }).then(repaint);
    }

    /* ---------- the Limbus helper: facts from the Hub's own data ---------- */
    function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim(); }
    var TIERS = ["SS", "S", "A", "B", "C", "D"], RARL = ["", "0", "00", "000"], RESW = ["Slash", "Pierce", "Blunt"], SINW = ["Wrath", "Lust", "Sloth", "Gluttony", "Gloom", "Pride", "Envy"];
    function progress() {
      var cleared = C.CANTOS.filter(function (c) { return S.tracker.story[c[0]]; }).map(function (c) { return c[1]; });
      return "PLAYER PROGRESS: Cantos cleared: " + (cleared.join(", ") || "none recorded") + ". Do not reveal story beyond these.";
    }
    function idCard(i) {
      var t = S.tiers[i.k] || {}, st = (D.stats && D.stats.ids && D.stats.ids[i.k]) || null, sk = api.sinner(i.sk).n;
      var line = i.n + " (" + sk + "), " + "rarity " + RARL[i.r] + ", tier " + (t.tier || "unrated") + (t.score ? " (average score " + Math.round(t.score) + ")" : "") + "; skill Sins " + i.s.join("/") + ", defense Sin " + i.d + "; status keywords " + (i.kw.join(", ") || "none") + "; released " + i.rel + ".";
      if (st) line += " Base HP " + st[0] + ", speed " + st[2] + "-" + st[3] + ", defense modifier " + st[4] + ", resistances Slash " + st[5] + " / Pierce " + st[6] + " / Blunt " + st[7] + ".";
      return line;
    }
    function bossCard(b) {
      var h = b.n + " (" + b.where + ", level " + (b.lv || "?") + "): HP " + b.hp + "; stagger " + b.stagger + "; speed " + b.speed + ".";
      b.parts.forEach(function (p) { h += " " + p.n + ": " + RESW.map(function (w, ix) { return w + " x" + p.res[ix]; }).join(", ") + "; Sins " + SINW.map(function (w, ix) { return w + " x" + p.sins[ix]; }).join(", ") + "."; });
      h += " Mechanics: " + b.mech.slice(0, 4).join(" ") + " Skills: " + b.skills.slice(0, 4).join(" ") + " Tips: " + b.tips.slice(0, 3).join(" ");
      return h.slice(0, 1700);
    }
    function lockedBoss(b) { return !S.tracker.story[C.unlockOf(b.canto)]; }
    var BSTOP = { captain: 1, district: 1, distorted: 1, distorting: 1, phenomenon: 1, emperor: 1, manager: 1, brand: 1, drifter: 1, night: 1, crimson: 1, clan: 1, king: 1, queen: 1, body: 1, head: 1, tearful: 1, who: 1, denies: 1, with: 1 };
    function facts(q) {
      var ql = " " + norm(q) + " ", out = [], used = 0, CAP = 5200, asked = {};
      function add(t) { if (!t || used + t.length > CAP) return; out.push(t); used += t.length; }
      // Identities named in the question
      var byName = {};
      S.ids.forEach(function (i) { var n = norm(i.n); if (n.length >= 4) (byName[n] = byName[n] || []).push(i); });
      var idHits = [];
      Object.keys(byName).forEach(function (n) {
        if (ql.indexOf(" " + n + " ") < 0) return;
        var list = byName[n];
        if (list.length === 1) idHits.push(list[0]);
        else list.forEach(function (i) { if (ql.indexOf(" " + norm(api.sinner(i.sk).n) + " ") >= 0) idHits.push(i); });
      });
      idHits.slice(0, 4).forEach(function (i) { add("IDENTITY: " + idCard(i)); });
      // Sinners named: best Identities for them
      var sks = C.SINNERS.filter(function (s) { return ql.indexOf(" " + norm(s.n) + " ") >= 0 || (s.k === "yisang" && ql.indexOf(" yisang ") >= 0); });
      if (sks.length && /best|tier|good|top|recommend|worth|strong|which|rank/.test(ql)) {
        sks.slice(0, 2).forEach(function (s) {
          var list = S.ids.filter(function (i) { return i.sk === s.k && S.tiers[i.k]; }).sort(function (a, b) { return S.tiers[b.k].score - S.tiers[a.k].score; }).slice(0, 8);
          add("TOP IDENTITIES FOR " + s.n.toUpperCase() + " (community average tier list): " + list.map(function (i) { return i.n + " [" + S.tiers[i.k].tier + ", " + i.kw.join("/") + "]"; }).join("; ") + ".");
        });
      }
      // E.G.O named
      var egoN = 0;
      Object.keys(D.ego || {}).forEach(function (sk) { (D.ego[sk] || []).forEach(function (e) {
        var n = norm(e.n); if (egoN < 3 && n.length >= 5 && ql.indexOf(" " + n + " ") >= 0) { egoN++; add("E.G.O: " + e.n + " (" + api.sinner(sk).n + "), rank " + e.r + ", Sin " + e.s + ", cost " + Object.keys(e.c || {}).map(function (w) { return e.c[w] + " " + w; }).join(", ") + ", Sin resistances " + SINW.map(function (w, ix) { return w + " x" + (e.res || [])[ix]; }).join(", ") + (e.ab ? ". " + e.ab : "") + "."); }
      }); });
      // Bosses named (only chapters the player has cleared)
      var hidden = false, bh = [];
      (G.BOSSES || []).forEach(function (b) {
        var full = norm(b.n), score = ql.indexOf(" " + full + " ") >= 0 ? 10 : 0;
        if (!score) full.split(" ").forEach(function (w) { if (w.length >= 5 && !BSTOP[w] && ql.indexOf(" " + w + " ") >= 0) score++; });
        if (score) { if (lockedBoss(b)) hidden = true; else bh.push([score, b]); }
      });
      bh.sort(function (a, b) { return b[0] - a[0]; }).slice(0, 2).forEach(function (x) { add("BOSS: " + bossCard(x[1])); });
      if (hidden && !bh.length) add("NOTE: the question names a boss from a chapter the player has not cleared, so its notes are hidden to avoid spoilers. Say that you cannot go into it yet.");
      // Keywords and mechanics
      var gl = 0;
      (G.GLOSSARY || []).forEach(function (grp) { (grp.items || []).forEach(function (it) {
        if (gl < 3 && (ql.indexOf(" " + norm(it.n) + " ") >= 0 || (it.kw && ql.indexOf(" " + norm(it.kw) + " ") >= 0))) { gl++; add("KEYWORD " + it.n + ": " + it.short + " " + (it.body || []).slice(0, 2).join(" ") + " " + (it.tips || []).slice(0, 2).join(" ")); }
      }); });
      // Mirror Dungeon guide
      if (/mirror dungeon| md |gift|grace|floor|fusion|shop|theme pack|mounting/.test(ql) && G.MD_GUIDE) {
        var words = norm(q).split(" ").filter(function (w) { return w.length >= 4; });
        var secs = G.MD_GUIDE.sections.map(function (s) { var txt = (s.h + " " + (s.p || []).join(" ")).toLowerCase(), sc = 0; words.forEach(function (w) { if (txt.indexOf(w) >= 0) sc++; }); return [sc, s]; })
          .filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 2);
        secs.forEach(function (x) { add("MIRROR DUNGEON GUIDE, " + x[1].h + ": " + (x[1].p || []).slice(0, 3).join(" ").slice(0, 1100)); });
      }
      // The player's own account, when they ask about "my" things
      if (/\b(my|mine|i own|i have|should i|team|teams)\b/.test(ql)) {
        var mine = S.ids.filter(function (i) { return api.owned(i.k); }).map(function (i) { return i.n + " " + api.sinner(i.sk).n + " (" + ((S.tiers[i.k] || {}).tier || "?") + ")"; });
        if (mine.length) add("IDENTITIES THE PLAYER OWNS (" + mine.length + "): " + mine.join("; ").slice(0, 1500));
        var tm = (S.teams.list || []).map(function (t) { return (t.name || "Team") + ": " + api.teamMembers(t).map(function (i) { return i.n + " " + api.sinner(i.sk).n; }).join(", "); }).join(" || ");
        if (tm) add("SAVED TEAMS: " + tm.slice(0, 900));
      }
      asked = null;
      return out.join("\n");
    }
    function systemFor(q) {
      var base = "You are an assistant running privately on the user's own PC, inside their Limbus Company hub. Answer in the language the user writes in. Be direct and useful. If you are not sure of something, say so instead of guessing. Today is " + new Date().toISOString().slice(0, 10) + ".";
      if (!cfg().helper) return base;
      var f = facts(q);
      return base + "\n\nYou also have game data from the hub (Limbus Company, by Project Moon). Use it first for any Limbus question and quote its numbers exactly. Use simple, beginner-friendly words. If the data does not cover the question, say so, and only add what you are sure of. " + progress() + (f ? "\n\nHUB DATA:\n" + f : "\n\nHUB DATA: nothing in the hub matched this question.");
    }

    /* ---------- views ---------- */
    function sel(id, cur, list, attrs) {
      return '<select id="' + id + '" ' + (attrs || "") + ">" + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(cur) === String(o[0]) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    }
    function banner() {
      var L = X.llm;
      if (L.st === "ok" && cfg().model) return "";
      var msg = L.st === "checking" || L.st === "new" ? "Checking for the writing AI on this PC…" : L.st === "ok" ? "The writing AI is running, but no model is downloaded yet." : L.err;
      return '<section class="card"><div class="notice warn"><b>' + (L.st === "ok" ? "One more step." : L.st === "down" ? "Not connected yet." : "Connecting…") + "</b> " + esc(msg) + ' <a href="#studio/setup">Open Setup</a></div></section>';
    }
    function chatTab() {
      kick(); var c = cfg(), L = X.llm, ok = L.st === "ok" && c.model, h = banner();
      h += '<section class="card"><header><h2>Chat</h2><span class="muted small">Runs on this PC. Nothing is sent online.</span></header>';
      h += '<div class="row" style="margin-bottom:8px"><button class="chip" type="button" data-a="stMode" data-k="1" aria-pressed="' + (c.helper ? "true" : "false") + '" title="Looks up Identities, bosses and guides from the hub before answering">Limbus helper</button>' +
        '<button class="chip" type="button" data-a="stMode" data-k="0" aria-pressed="' + (c.helper ? "false" : "true") + '">Plain chat</button>' +
        (ok ? sel("st-model", c.model, L.models.map(function (m) { return [m.name, m.name]; }), 'data-i="stModel" aria-label="Model"') : "") +
        '<button class="btn small ghost" type="button" data-a="stNewChat">New chat</button></div>';
      h += '<div class="chat" id="stchat" aria-live="polite">' + (X.d.chat.length ? X.d.chat.map(msgHtml).join("") : '<p class="muted" style="margin:0">' + (c.helper ? "Ask about Identities, bosses, teams, the Mirror Dungeon, or anything else. Limbus questions are answered from this hub's own data." : "Ask anything. This is a plain chat with the model.") + "</p>") + "</div>";
      h += '<form class="search" data-f="stSend" style="margin-top:10px"><textarea class="field" id="st-in" data-i="stDraft" rows="3" placeholder="Type here. Ctrl+Enter sends." aria-label="Message">' + esc(X.draft) + "</textarea></form>";
      h += '<div class="row" style="margin-top:8px"><button class="btn primary" type="button" data-a="stSend"' + (ok && !X.busy ? "" : " disabled") + ">Send</button>" + (X.busy ? '<button class="btn" type="button" data-a="stStop">Stop</button>' : "") +
        '<button class="btn small ghost" type="button" data-a="stCopyLast">Copy last answer</button></div></section>';
      return h;
    }
    function msgHtml(m) { return '<div class="msg ' + (m.role === "user" ? "me" : "it") + '">' + esc(m.content || (X.busy ? "…" : "")) + "</div>"; }
    function paintChat() { var c = api.$("#stchat"); if (c && c.lastElementChild) { var last = X.d.chat[X.d.chat.length - 1]; c.lastElementChild.textContent = last.content || "…"; c.lastElementChild.scrollIntoView({ block: "nearest" }); } }

    var F = api.F, A = api.A, I = api.I;
    A.stMode = function (el) { cfg().helper = el.getAttribute("data-k") === "1" ? 1 : 0; save(); api.render(); };
    A.stNewChat = function () { if (X.busy) return; X.d.chat = []; save(); api.render(); };
    I.stDraft = function (el) { X.draft = el.value; };
    I.stModel = function (el) { cfg().model = el.value; save(); };
    A.stStop = function () { if (X.ctl) X.ctl.abort(); };
    A.stCopyLast = function () {
      var last = X.d.chat.slice().reverse().filter(function (m) { return m.role === "assistant" && m.content; })[0];
      if (!last) { api.toast("Nothing to copy yet."); return; }
      try { navigator.clipboard.writeText(last.content).then(function () { api.toast("Copied."); }, function () { api.toast("Select the text and copy it."); }); } catch (e) { api.toast("Select the text and copy it."); }
    };
    A.stSend = function () { F.stSend(); };
    F.stSend = function () {
      var ta = api.$("#st-in"), text = ((ta ? ta.value : X.draft) || "").trim();
      if (!text || X.busy) return;
      if (X.llm.st !== "ok" || !cfg().model) { api.toast("Set up the writing AI first: Studio > Setup."); location.hash = "#studio/setup"; return; }
      var d = X.d, reply = { role: "assistant", content: "" };
      d.chat.push({ role: "user", content: text }, reply); X.draft = ""; X.busy = true; X.ctl = new AbortController(); api.render();
      var msgs = [{ role: "system", content: systemFor(text) }].concat(d.chat.slice(0, -1).slice(-12).map(function (m) { return { role: m.role, content: m.content }; }));
      LLM.chat(msgs, { model: cfg().model, temp: cfg().temp, ctx: cfg().ctx }, function (t) { reply.content = stripThink(t); paintChat(); }, X.ctl.signal).then(function (r) { reply.content = stripThink(r.text).trim() || "(The model sent an empty answer. Try again, or pick a different model.)"; },
        function (e) { var m = explain(e, "llm"); reply.content = (reply.content ? reply.content + "\n\n" : "") + m; })
        .then(function () { X.busy = false; X.ctl = null; save(); repaint(); });
    };
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey) && ev.target && ev.target.id === "st-in") { ev.preventDefault(); F.stSend(); }
    });

    /* ----- Setup ----- */
    function gb(n) { return n >= 1e9 ? (n / 1e9).toFixed(1) + " GB" : n >= 1e6 ? Math.round(n / 1e6) + " MB" : n + " B"; }
    function statusLine(st, okText, err, blocked) { return st === "ok" ? '<span class="pill" style="--c:#7bd88f">' + esc(okText) + "</span>" : st === "checking" || st === "new" ? '<span class="pill">Checking…</span>' : '<span class="pill" style="--c:#ff6b35">' + (blocked ? "Blocked" : "Not found") + '</span> <span class="muted small">' + esc(err || "") + "</span>"; }
    function setupTab() {
      kick(); detectGpu();
      var L = X.llm, c = cfg(), I2 = X.img, h = "";
      h += '<section class="card"><header><h2>Your AI, on your PC</h2><span class="muted small">Everything below runs on this computer. Nothing is sent online.</span></header>' +
        '<p style="margin:0 0 8px">Writing and chat use <b>Ollama</b>, a free program. Images use a free image program. Set up the writing AI first (steps 1 and 2). Images are optional (step 3).</p>' +
        '<div class="row"><span><b>Writing AI</b></span> ' + statusLine(L.st, "Running" + (L.ver ? " (Ollama " + L.ver + ")" : "") + (c.model ? ", model " + c.model : ", no model yet"), L.err, L.cors) +
        '</div><div class="row"><span><b>Image program</b></span> ' + statusLine(I2.st === "new" ? "down" : I2.st, "Running, " + I2.models.length + " model file(s) found", I2.st === "new" ? "Not checked yet. Press Check again in step 3." : I2.err, I2.cors) + '</div>' +
        '<div class="row" style="margin-top:8px"><button class="btn" type="button" data-a="stRecheck">Check again</button></div></section>';

      h += '<section class="card"><header><h2>Step 1. Install Ollama</h2></header><ol class="steps"><li>Open <a href="https://ollama.com/download" target="_blank" rel="noopener">ollama.com/download</a> (it opens in a new tab here) and download the Windows installer.</li>' +
        "<li>Run it. It does not need administrator rights. When it finishes, a llama icon appears near the clock.</li><li>Come back here and press <b>Check again</b>.</li></ol></section>";

      // step 2
      var gpuName = X.gpu && X.gpu.name ? X.gpu.name : "", rec = pickFor(c.vram);
      h += '<section class="card"><header><h2>Step 2. Download a model</h2><span class="muted small">A model is the AI\'s brain. It is a one-time download.</span></header>';
      h += '<p class="muted small" style="margin:0 0 6px">' + (gpuName ? "This browser sees your graphics as: <b>" + esc(gpuName) + "</b>" + (X.gpu.integrated ? " (built-in graphics, so pick a small model)." : ".") : "This browser could not read your graphics card.") +
        " To find the memory: press Ctrl+Shift+Esc, open Performance, click GPU, and read <b>Dedicated GPU memory</b>.</p>";
      h += '<div class="row"><label class="small muted">Graphics memory ' + sel("st-vram", c.vram, VRAM, 'data-i="stVram"') + "</label></div>";
      h += '<p style="margin:8px 0 4px">Suggested for you: <b>' + esc(rec) + "</b>" + (c.vram === "" ? " (start small; you can try a bigger one later)." : ".") + "</p>";
      h += '<div class="stats" style="display:grid;gap:8px">' + MODELS.map(function (m) {
        var have = L.models.some(function (x) { return x.name === m.tag; }), pulling = X.pull && X.pull.tag === m.tag;
        return '<div class="row spread" style="justify-content:space-between;border:1px solid var(--line);border-radius:6px;padding:8px 10px' + (m.tag === rec ? ";border-color:var(--sinner)" : "") + '"><div style="flex:1 1 220px"><b>' + esc(m.name) + '</b> <span class="muted small">' + esc(m.tag) + ", " + esc(m.gb) + " GB download</span><br><span class=\"muted small\">" + esc(m.note) + "</span></div>" +
          (have ? '<button class="btn small" type="button" data-a="stUse" data-k="' + esc(m.tag) + '"' + (c.model === m.tag ? " disabled" : "") + ">" + (c.model === m.tag ? "In use" : "Use this") + "</button>" : '<button class="btn small primary" type="button" data-a="stPull" data-k="' + esc(m.tag) + '"' + (X.pull || L.st !== "ok" ? " disabled" : "") + ">" + (pulling ? "Downloading…" : "Download") + "</button>") + "</div>";
      }).join("") + "</div>";
      h += '<div class="row" style="margin-top:8px"><input class="field" id="st-custom" data-i="stCustom" placeholder="Any other model tag, e.g. qwen3.5:9b" value="' + esc(X.customTag || "") + '" style="flex:1 1 220px" aria-label="Model tag"><button class="btn" type="button" data-a="stPullCustom"' + (X.pull || L.st !== "ok" ? " disabled" : "") + '>Download</button></div>' +
        '<p class="muted small" style="margin:6px 0 0">Browse more at <a href="https://ollama.com/library" target="_blank" rel="noopener">ollama.com/library</a>. Sizes above were read from there on 9 Dec 2026.</p>';
      if (X.pull) h += '<div style="margin-top:10px" aria-live="polite"><div class="small"><b>' + esc(X.pull.tag) + "</b> <span id=\"st-pulltxt\">" + esc(X.pull.txt || "starting…") + '</span></div><div class="bar" style="margin:6px 0"><i id="st-pullbar" style="width:' + (X.pull.pct || 0) + '%"></i></div><button class="btn small" type="button" data-a="stPullStop">Cancel download</button></div>';
      else if (X.pullMsg) h += '<p class="muted small" style="margin:8px 0 0">' + esc(X.pullMsg) + "</p>";
      if (L.models.length) {
        h += '<h3 class="ans-h" style="margin:14px 0 4px">Downloaded on this PC</h3><div class="stats" style="display:grid;gap:6px">' + L.models.map(function (m) {
          return '<div class="row" style="justify-content:space-between"><span><b>' + esc(m.name) + '</b> <span class="muted small">' + esc(gb(m.size)) + (m.p ? ", " + esc(m.p) : "") + '</span></span><span class="row">' +
            '<button class="btn small" type="button" data-a="stUse" data-k="' + esc(m.name) + '"' + (c.model === m.name ? " disabled" : "") + ">" + (c.model === m.name ? "In use" : "Use") + '</button><button class="btn small ghost" type="button" data-a="stDelModel" data-k="' + esc(m.name) + '">Delete</button></span></div>';
        }).join("") + "</div>";
      }
      h += "</section>";

      // step 3
      var a1 = c.img === "a1111";
      h += '<section class="card"><header><h2>Step 3 (optional). Images</h2><span class="muted small">Needs a graphics card with at least 6 GB of memory for good results.</span></header>' +
        '<div class="row" role="group" aria-label="Image program"><button class="chip" type="button" data-a="stImgKind" data-k="a1111" aria-pressed="' + a1 + '">Stable Diffusion WebUI (also Forge, reForge)</button><button class="chip" type="button" data-a="stImgKind" data-k="comfy" aria-pressed="' + !a1 + '">ComfyUI</button></div>' +
        '<ol class="steps" style="margin-top:10px">' +
        (a1 ? "<li>Install a Stable Diffusion WebUI program on this PC (for example the one-click Forge package from its GitHub page; search the web for <b>stable diffusion webui forge one-click</b>).</li><li>Open its <b>webui-user.bat</b> in Notepad. On the line that starts with <b>set COMMANDLINE_ARGS=</b> add <b>--api --cors-allow-origins=*</b> after anything already there. Save.</li><li>Start it with <b>webui-user.bat</b> (Forge one-click: <b>run.bat</b>) and wait until the window says it is running on <b>http://127.0.0.1:7860</b>.</li>"
          : "<li>Install <b>ComfyUI Desktop</b> (search the web for <b>ComfyUI Desktop download</b>) and start it.</li><li>In its Settings, open <b>Server-Config</b>, find <b>Enable CORS header</b>, type <b>*</b> and restart ComfyUI.</li><li>This hub tries ports 8188 and 8000. If yours differs, type the address below.</li>") +
        '<li>The program needs at least one model file (a "checkpoint"). The official Stable Diffusion XL base model is at <a href="https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0" target="_blank" rel="noopener">huggingface.co/stabilityai/stable-diffusion-xl-base-1.0</a>. Put the .safetensors file in the program\'s <b>models / Stable-diffusion</b> (or <b>models/checkpoints</b>) folder.</li><li>Press <b>Check again</b>. Then open the Images tab.</li></ol>' +
        '<div class="row"><label class="small muted" style="flex:1 1 260px">Address ' + '<input class="field" id="st-imgurl" data-i="stImgUrl" value="' + esc(c.imgUrl) + '" aria-label="Image program address"></label><button class="btn" type="button" data-a="stRecheckImg">Check again</button></div></section>';

      // troubleshooting and advanced
      h += '<section class="card"><details><summary><b>If it does not connect</b></summary><div style="margin-top:8px"><p class="small" style="margin:0 0 6px"><b>Writing AI says Not found.</b> Make sure Ollama is running (llama icon near the clock; if it is missing, start Ollama from the Start menu). Then press Check again.</p>' +
        '<p class="small" style="margin:0 0 6px"><b>Ollama is running but this page cannot reach it.</b> ' + esc(ORIGINS_STEPS) + '</p>' +
        '<p class="small" style="margin:0"><b>Computer is slow or the answer is very slow.</b> The model is too big for your graphics memory and is running on the processor. Pick a smaller model in step 2.</p></div></details>' +
        '<details style="margin-top:8px"><summary><b>Advanced</b></summary><div class="row" style="margin-top:8px"><label class="small muted" style="flex:1 1 260px">Ollama address<input class="field" id="st-llmurl" data-i="stLlmUrl" value="' + esc(c.llm) + '"></label>' +
        '<label class="small muted">Memory window (tokens)' + sel("st-ctx", c.ctx, [[4096, "4096 (light)"], [8192, "8192 (default)"], [16384, "16384 (long scenes, uses more memory)"]], 'data-i="stCtx"') + "</label>" +
        '<label class="small muted">Creativity ' + sel("st-temp", c.temp, [[0.5, "Steady (0.5)"], [0.8, "Balanced (0.8)"], [1.0, "Creative (1.0)"], [1.2, "Wild (1.2)"]], 'data-i="stTemp"') + '</label></div><p class="muted small" style="margin:8px 0 0">Addresses are only accepted for this PC or your home network, so your text never goes to an internet server.</p></details></section>';
      return h;
    }
    A.stRecheck = function () { X.llm.st = "new"; X.pullMsg = ""; probeLlm(); api.render(); };
    A.stRecheckImg = function () { X.img.st = "new"; probeImg(); api.render(); };
    I.stVram = function (el) { cfg().vram = el.value; save(); api.render(); };
    I.stCustom = function (el) { X.customTag = el.value; };
    I.stImgUrl = function (el) { var u = baseUrl(el.value); if (u) { cfg().imgUrl = u; save(); } };
    I.stLlmUrl = function (el) { var u = baseUrl(el.value); if (u) { cfg().llm = u; save(); } };
    I.stCtx = function (el) { cfg().ctx = parseInt(el.value, 10) || 8192; save(); };
    I.stTemp = function (el) { cfg().temp = parseFloat(el.value) || 0.8; save(); };
    A.stImgKind = function (el) { var k = el.getAttribute("data-k"); if (cfg().img === k) return; cfg().img = k; cfg().imgUrl = IMGBASE[k]; cfg().imgModel = ""; X.img = { st: "new", err: "", models: [] }; save(); api.render(); };
    A.stUse = function (el) { cfg().model = el.getAttribute("data-k"); save(); api.render(); api.toast("Now using " + cfg().model + "."); };
    A.stDelModel = function (el) {
      var tag = el.getAttribute("data-k"); if (el.getAttribute("data-sure") !== "1") { el.setAttribute("data-sure", "1"); el.textContent = "Tap again to delete"; return; }
      LLM.del(tag).then(function () { if (cfg().model === tag) cfg().model = ""; X.llm.st = "new"; save(); probeLlm(); api.render(); }, function (e) { api.toast(explain(e, "llm")); });
    };
    function startPull(tag) {
      tag = String(tag || "").trim(); if (!/^[A-Za-z0-9._\-\/:]{1,120}$/.test(tag)) { api.toast("That does not look like a model tag."); return; }
      if (X.pull) return;
      X.pull = { tag: tag, txt: "starting…", pct: 0, ctl: new AbortController() }; X.pullMsg = ""; api.render();
      var seen = {};
      LLM.pull(tag, function (o) {
        var p = X.pull; if (!p) return;
        if (o.digest && o.total) { seen[o.digest] = { t: o.total, c: o.completed || 0 }; }
        var tot = 0, cur = 0; Object.keys(seen).forEach(function (k) { tot += seen[k].t; cur += seen[k].c; });
        p.pct = tot ? Math.min(100, Math.round(cur / tot * 100)) : 0;
        p.txt = (o.status || "working") + (tot ? " " + p.pct + "% (" + gb(cur) + " of " + gb(tot) + ")" : "");
        var t = api.$("#st-pulltxt"), b = api.$("#st-pullbar"); if (t) t.textContent = p.txt; if (b) b.style.width = p.pct + "%";
      }, X.pull.ctl.signal).then(function () { X.pullMsg = "Downloaded " + tag + "."; X.llm.st = "new"; if (!cfg().model || X.llm.models.length === 0) cfg().model = tag; save(); },
        function (e) { X.pullMsg = e && e.kind === "abort" ? "Download cancelled." : "Download failed: " + (e && e.kind === "http" ? e.msg : explain(e, "llm")); })
        .then(function () { X.pull = null; X.llm.st = "new"; probeLlm(); repaint(); });
    }
    A.stPull = function (el) { startPull(el.getAttribute("data-k")); };
    A.stPullCustom = function () { startPull(X.customTag); };
    A.stPullStop = function () { if (X.pull && X.pull.ctl) X.pull.ctl.abort(); };

    /* ---------- registration ---------- */
    api.addNav("studio", "Studio", "AI on your PC: chat, scene writer, images");
    api.V.studio = api.sectionView("studio");
    api.addTab("studio", "", "Chat", chatTab);
    api.addTab("studio", "setup", "Setup", setupTab);
    api.studio = {
      X: X, cfg: cfg, save: save, LLM: LLM, explain: explain, stripThink: stripThink, repaint: repaint, kick: kick, banner: banner,
      baseUrl: baseUrl, hfetch: hfetch, jget: jget, jpost: jpost, imgUrl: imgUrl, probeImg: probeImg, norm: norm, sel: sel, canon: CAN,
      systemBase: function () { return "Today is " + new Date().toISOString().slice(0, 10) + "."; }, progress: progress, facts: facts
    };
  });
})();
