/* Studio > Scenes and Studio > Images (Limbus Browser on a PC only). Uses api.studio from js/x-studio.js.
   Scenes: a cast of characters (Limbus Company characters from js/studio-canon.js, or your own), a request, and the
   writing AI streams the scene. Scenes you keep are saved in this browser's storage (key lcb.studio.v1) and can be
   downloaded as markdown (.md) files.
   Images: sends a prompt to Stable Diffusion WebUI (A1111 / Forge) or ComfyUI running on this PC and keeps the pictures
   in this browser's IndexedDB (database lcb-studio), 60 at most.
   Nothing here filters or rewrites what the player asks for. The only instructions added to a scene request are the ones
   shown on the page (cast notes, length, point of view, "only these characters", "stands alone"). */
(function () {
  "use strict";
  (window.LCBExt = window.LCBExt || []).push(function (api) {
    if (!api.SHELL || !api.studio) return;
    var ST = api.studio, X = ST.X, cfg = ST.cfg, save = ST.save, LLM = ST.LLM, esc = api.esc, CAN = ST.canon;
    var A = api.A, I = api.I, F = api.F;

    function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    function today() { return new Date().toISOString().slice(0, 10); }
    function slug(t) { return String(t || "scene").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "scene"; }
    function download(name, blob) {
      try {
        var u = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000); api.toast("Saved " + name + " to your Downloads folder.");
      } catch (e) { api.toast("Could not download. Use Copy instead."); }
    }
    function copy(text) {
      try { navigator.clipboard.writeText(text).then(function () { api.toast("Copied."); }, function () { api.toast("Select the text and copy it."); }); } catch (e) { api.toast("Select the text and copy it."); }
    }

    /* =================================================================== Scenes */
    var LEN = { short: ["Short (about 400 words)", 400, 800], medium: ["Medium (about 900 words)", 900, 1700], long: ["Long (about 1800 words)", 1800, 3200] };
    var POV = { third: ["Third person, past tense", "Write in third person, past tense."], third_now: ["Third person, present tense", "Write in third person, present tense."], first: ["First person", "Write in first person, from the point of view of the first character listed."], script: ["Script (dialogue and stage directions)", "Write it as a script: character names before dialogue and short stage directions in brackets."] };
    var SC = X.sc = { premise: "", tone: "", world: "", len: "medium", pov: "third", only: 1, on: {}, text: "", title: "", busy: false, ctl: null, note: "", adding: false, newName: "", newText: "", openId: "", msg: "" };

    function canonList() {
      var out = [];
      Object.keys(CAN.SINNERS || {}).forEach(function (k) { out.push({ key: k, c: CAN.SINNERS[k] }); });
      Object.keys(CAN.OTHERS || {}).forEach(function (k) { out.push({ key: k, c: CAN.OTHERS[k] }); });
      return out;
    }
    function canonOf(key) { return (CAN.SINNERS || {})[key] || (CAN.OTHERS || {})[key] || null; }
    function castName(m) { if (m.kind === "canon") { var c = canonOf(m.key); return c ? c.n : m.key; } return m.name || "Unnamed"; }
    function castBlock(m) {
      if (m.kind === "canon") {
        var c = canonOf(m.key); if (!c) return "";
        return "- " + c.n + " (Limbus Company). " + c.g + ". Appearance: " + c.look + ". Personality and notes: " + c.who + " Speech: " + c.talk + (m.note ? " Extra notes from the reader: " + m.note : "");
      }
      return "- " + (m.name || "Unnamed") + ". " + (m.text || "No description given.");
    }
    function chosen() { return X.d.cast.filter(function (m) { return SC.on[m.id]; }); }
    function sceneMessages(extra) {
      var who = chosen(), L = LEN[SC.len] || LEN.medium, hasCanon = who.some(function (m) { return m.kind === "canon"; });
      var sys = "You are a fiction writer working privately for one reader on their own computer. Write the scene the reader asks for, fully and in the requested style. Write only the scene itself, with no title, no notes and no commentary before or after it. Write in the language of the reader's request.";
      var rules = [];
      if (who.length) rules.push("CHARACTERS IN THIS SCENE:\n" + who.map(castBlock).filter(Boolean).join("\n") + "\nStay true to these notes for looks, personality and speech. Where the notes say nothing, keep it neutral and do not invent details that clash with them.");
      if (SC.only) rules.push("Only the characters listed above appear. Do not add other named characters.");
      rules.push("The scene stands alone. Do not refer to earlier or later scenes or events.");
      var world = (SC.world || "").trim() || (hasCanon ? "The Limbus Company universe by Project Moon." : "");
      if (world) rules.push("SETTING: " + world);
      rules.push("LENGTH: about " + L[1] + " words.");
      rules.push("POINT OF VIEW: " + (POV[SC.pov] || POV.third)[1]);
      if ((SC.tone || "").trim()) rules.push("TONE AND STYLE: " + SC.tone.trim());
      var user = rules.join("\n\n") + "\n\nWHAT HAPPENS IN THE SCENE:\n" + SC.premise.trim();
      var msgs = [{ role: "system", content: sys }, { role: "user", content: user }];
      return extra ? msgs.concat(extra) : msgs;
    }
    function ready() { return X.llm.st === "ok" && cfg().model; }
    function runScene(mode, note) {
      if (SC.busy) return;
      if (!ready()) { api.toast("Set up the writing AI first: Studio > Setup."); location.hash = "#studio/setup"; return; }
      if (!SC.premise.trim() && mode === "new") { api.toast("Write what happens in the scene first."); return; }
      var base = SC.text, extra = null;
      if (mode === "more") extra = [{ role: "assistant", content: base }, { role: "user", content: "Continue the scene from exactly where it stopped. Do not repeat anything. Write about " + Math.round((LEN[SC.len] || LEN.medium)[1] / 2) + " more words." }];
      if (mode === "redo") extra = [{ role: "assistant", content: base }, { role: "user", content: "Rewrite the whole scene with this change: " + note + "\nKeep everything else that worked. Write only the new version of the scene." }];
      SC.busy = true; SC.msg = ""; SC.ctl = new AbortController();
      var start = mode === "more" ? base + (/\s$/.test(base) ? "" : "\n\n") : "";
      if (mode !== "more") SC.text = "";
      api.render();
      var L = LEN[SC.len] || LEN.medium;
      LLM.chat(sceneMessages(extra), { model: cfg().model, temp: cfg().temp, ctx: cfg().ctx, max: L[2] }, function (t) { SC.text = start + ST.stripThink(t); paintOut(); }, SC.ctl.signal).then(function (r) {
        SC.text = start + ST.stripThink(r.text).trim();
        if (!SC.title) SC.title = SC.premise.trim().split(/\n/)[0].slice(0, 60);
        if (r.stats && r.stats.done_reason === "length") SC.msg = "The writer stopped at the length limit. Press Continue to keep going.";
      }, function (e) {
        SC.msg = e && e.kind === "abort" ? "" : ST.explain(e, "llm"); if (!SC.text.trim() && mode !== "more") SC.text = base;
      }).then(function () { SC.busy = false; SC.ctl = null; ST.repaint(); });
    }
    function paintOut() { var o = api.$("#sc-out"); if (o) { o.value = SC.text; o.scrollTop = o.scrollHeight; } }

    function castChip(m) {
      var on = !!SC.on[m.id];
      return '<button class="chip" type="button" data-a="snToggle" data-k="' + esc(m.id) + '" aria-pressed="' + on + '">' + (m.kind === "canon" ? api.sbadge(m.key) : "") + esc(castName(m)) + "</button>";
    }
    function castCard(m) {
      var h = '<div style="border:1px solid var(--line);border-radius:6px;padding:8px 10px;display:grid;gap:6px"><div class="row" style="justify-content:space-between"><b>' + (m.kind === "canon" ? api.sbadge(m.key) : "") + esc(castName(m)) + ' <span class="muted small">' + (m.kind === "canon" ? "Limbus Company" : "your character") + "</span></b>" +
        '<button class="btn small ghost" type="button" data-a="snCastDel" data-k="' + esc(m.id) + '">Remove</button></div>';
      if (m.kind === "canon") {
        var c = canonOf(m.key) || {};
        h += '<div class="muted small">' + esc(c.g || "") + ". " + esc((c.who || "").slice(0, 160)) + (c.who && c.who.length > 160 ? "…" : "") + "</div>" +
          '<input class="field" id="cn-' + esc(m.id) + '" data-i="snCastNote" data-k="' + esc(m.id) + '" placeholder="Extra notes for this character (optional)" value="' + esc(m.note || "") + '" aria-label="Extra notes for ' + esc(castName(m)) + '">';
      } else {
        h += '<input class="field" id="cnm-' + esc(m.id) + '" data-i="snCastName" data-k="' + esc(m.id) + '" value="' + esc(m.name || "") + '" aria-label="Name">' +
          '<textarea class="field" id="ctx-' + esc(m.id) + '" data-i="snCastText" data-k="' + esc(m.id) + '" rows="4" aria-label="Description of ' + esc(m.name || "character") + '" placeholder="Looks, personality, how they talk, anything the writer must keep right.">' + esc(m.text || "") + "</textarea>";
      }
      return h + "</div>";
    }
    function scenesTab() {
      ST.kick();
      var d = X.d, ok = ready(), h = ST.banner();
      // 1. cast
      var have = {}; d.cast.forEach(function (m) { if (m.kind === "canon") have[m.key] = 1; });
      h += '<section class="card"><header><h2>1. Cast</h2><span class="muted small">Tap a name to put them in the scene (highlighted = in it).</span></header>';
      if (d.cast.length) h += '<div class="row" role="group" aria-label="Characters in this scene">' + d.cast.map(castChip).join("") + "</div>";
      else h += '<p class="muted" style="margin:0 0 8px">Nobody here yet. Add Limbus Company characters or your own below.</p>';
      h += '<h3 class="ans-h" style="margin:12px 0 4px">Add from Limbus Company</h3><div class="row">' + canonList().filter(function (x) { return !have[x.key]; }).map(function (x) { return '<button class="chip" type="button" data-a="snCastCanon" data-k="' + esc(x.key) + '" aria-pressed="false">+ ' + api.sbadge(x.key) + esc(x.c.n) + "</button>"; }).join("") + "</div>" +
        '<p class="muted small" style="margin:6px 0 0">Looks, personality and speech come from the notes built into this hub (checked ' + esc(CAN.checked || "") + "). They avoid story spoilers.</p>";
      h += '<div class="row" style="margin-top:10px"><button class="btn" type="button" data-a="snCastNew">' + (SC.adding ? "Cancel" : "Add my own character") + "</button></div>";
      if (SC.adding) h += '<div style="display:grid;gap:6px;margin-top:8px"><input class="field" id="sc-newname" data-i="snNewName" placeholder="Name" value="' + esc(SC.newName) + '" aria-label="New character name"><textarea class="field" id="sc-newtext" data-i="snNewText" rows="5" placeholder="Describe them: age, looks, personality, how they talk, powers, anything the writer must keep right." aria-label="New character description">' + esc(SC.newText) + '</textarea><div class="row"><button class="btn primary" type="button" data-a="snCastSave">Add to cast</button></div></div>';
      if (d.cast.length) h += '<details style="margin-top:10px"><summary><b>Edit cast notes</b></summary><div style="display:grid;gap:8px;margin-top:8px">' + d.cast.map(castCard).join("") + "</div></details>";
      h += "</section>";

      // 2. request
      h += '<section class="card"><header><h2>2. What happens</h2></header>' +
        '<textarea class="field" id="sc-premise" data-i="snPremise" rows="6" placeholder="Describe the scene: where it is, what happens, how it ends. Be as specific as you like." aria-label="What happens in the scene">' + esc(SC.premise) + "</textarea>" +
        '<div class="row" style="margin-top:8px"><label class="small muted">Length ' + ST.sel("sc-len", SC.len, Object.keys(LEN).map(function (k) { return [k, LEN[k][0]]; }), 'data-i="snLen"') + "</label>" +
        '<label class="small muted">Point of view ' + ST.sel("sc-pov", SC.pov, Object.keys(POV).map(function (k) { return [k, POV[k][0]]; }), 'data-i="snPov"') + "</label></div>" +
        '<div class="row" style="margin-top:8px"><input class="field" id="sc-tone" data-i="snTone" placeholder="Tone and style (optional), e.g. slow and quiet, tense, funny" value="' + esc(SC.tone) + '" style="flex:1 1 240px" aria-label="Tone and style"><input class="field" id="sc-world" data-i="snWorld" placeholder="Setting (optional)" value="' + esc(SC.world) + '" style="flex:1 1 200px" aria-label="Setting"></div>' +
        '<label class="check" style="margin-top:8px"><input type="checkbox" data-i="snOnly"' + (SC.only ? " checked" : "") + "><span>Only use the characters I picked (no invented extra characters)</span></label></section>";

      // 3. write
      h += '<section class="card"><header><h2>3. Scene</h2><span class="muted small">' + (ok ? "Model: " + esc(cfg().model) : "Writing AI not ready") + "</span></header>" +
        '<div class="row"><button class="btn primary" type="button" data-a="snWrite"' + (ok && !SC.busy ? "" : " disabled") + ">" + (SC.text ? "Write a new version" : "Write the scene") + "</button>" +
        (SC.busy ? '<button class="btn" type="button" data-a="snStop">Stop</button>' : "") + "</div>" +
        (SC.msg ? '<div class="notice warn" style="margin-top:8px" role="status">' + esc(SC.msg) + "</div>" : "") +
        '<textarea class="field" id="sc-out" data-i="snOut" rows="16" style="margin-top:8px;font-family:inherit;line-height:1.55" placeholder="The scene appears here. You can edit it by hand." aria-label="Scene text" aria-live="polite">' + esc(SC.text) + "</textarea>";
      if (SC.text) {
        h += '<div class="row" style="margin-top:8px"><button class="btn small" type="button" data-a="snMore"' + (SC.busy || !ok ? " disabled" : "") + '>Continue</button><button class="btn small" type="button" data-a="snCopy">Copy</button><button class="btn small" type="button" data-a="snDownload">Download .md</button><button class="btn small" type="button" data-a="snImage"' + (SC.busy || !ok ? " disabled" : "") + '>Make a picture of it</button></div>' +
          '<div class="row" style="margin-top:8px"><input class="field" id="sc-redo" data-i="snRedo" placeholder="Change something, e.g. make it more tense, shorter, end differently" value="' + esc(SC.note) + '" style="flex:1 1 260px" aria-label="Change request"><button class="btn small" type="button" data-a="snRedo"' + (SC.busy || !ok ? " disabled" : "") + '>Rewrite with this</button></div>' +
          '<div class="row" style="margin-top:8px"><input class="field" id="sc-title" data-i="snTitle" placeholder="Title" value="' + esc(SC.title) + '" style="flex:1 1 220px" aria-label="Title"><button class="btn small primary" type="button" data-a="snKeep">Save to my library</button></div>';
      }
      h += "</section>";

      // library
      h += '<section class="card"><header><h2>My library</h2><span class="muted small">' + d.scenes.length + " saved. Kept in this browser only.</span></header>";
      if (!d.scenes.length) h += '<p class="muted" style="margin:0">Scenes you save show up here.</p>';
      else h += '<div style="display:grid;gap:6px">' + d.scenes.map(function (s) {
        var open = SC.openId === s.id;
        return '<div style="border:1px solid var(--line);border-radius:6px;padding:8px 10px"><div class="row" style="justify-content:space-between"><span><b>' + esc(s.title || "Untitled") + '</b> <span class="muted small">' + esc((s.ts || "").slice(0, 10)) + (s.cast && s.cast.length ? ", " + esc(s.cast.join(", ")) : "") + "</span></span>" +
          '<span class="row"><button class="btn small" type="button" data-a="snLoad" data-k="' + esc(s.id) + '">Open in editor</button><button class="btn small" type="button" data-a="snLibCopy" data-k="' + esc(s.id) + '">Copy</button><button class="btn small" type="button" data-a="snLibDl" data-k="' + esc(s.id) + '">Download .md</button><button class="btn small ghost" type="button" data-a="snLibDel" data-k="' + esc(s.id) + '">Delete</button></span></div>' +
          (open ? "" : "") + "</div>";
      }).join("") + "</div>";
      return h + "</section>";
    }

    I.snPremise = function (el) { SC.premise = el.value; };
    I.snTone = function (el) { SC.tone = el.value; };
    I.snWorld = function (el) { SC.world = el.value; };
    I.snLen = function (el) { SC.len = el.value; };
    I.snPov = function (el) { SC.pov = el.value; };
    I.snOnly = function (el) { SC.only = el.checked ? 1 : 0; };
    I.snOut = function (el) { SC.text = el.value; };
    I.snRedo = function (el) { SC.note = el.value; };
    I.snTitle = function (el) { SC.title = el.value; };
    I.snNewName = function (el) { SC.newName = el.value; };
    I.snNewText = function (el) { SC.newText = el.value; };
    function castById(id) { return X.d.cast.filter(function (m) { return m.id === id; })[0]; }
    I.snCastNote = function (el) { var m = castById(el.getAttribute("data-k")); if (m) { m.note = el.value; save(); } };
    I.snCastName = function (el) { var m = castById(el.getAttribute("data-k")); if (m) { m.name = el.value; save(); } };
    I.snCastText = function (el) { var m = castById(el.getAttribute("data-k")); if (m) { m.text = el.value; save(); } };
    A.snToggle = function (el) { var k = el.getAttribute("data-k"); if (SC.on[k]) delete SC.on[k]; else SC.on[k] = 1; api.render(); };
    A.snCastCanon = function (el) { var key = el.getAttribute("data-k"), m = { id: uid("c_"), kind: "canon", key: key, note: "" }; X.d.cast.push(m); SC.on[m.id] = 1; save(); api.render(); };
    A.snCastDel = function (el) { var id = el.getAttribute("data-k"); X.d.cast = X.d.cast.filter(function (m) { return m.id !== id; }); delete SC.on[id]; save(); api.render(); };
    A.snCastNew = function () { SC.adding = !SC.adding; api.render(); };
    A.snCastSave = function () {
      var n = (SC.newName || "").trim(); if (!n) { api.toast("Give the character a name."); return; }
      var m = { id: uid("c_"), kind: "oc", name: n, text: (SC.newText || "").trim() }; X.d.cast.push(m); SC.on[m.id] = 1; SC.adding = false; SC.newName = SC.newText = ""; save(); api.render();
    };
    A.snWrite = function () { runScene("new"); };
    A.snMore = function () { runScene("more"); };
    A.snRedo = function () { var n = (SC.note || "").trim(); if (!n) { api.toast("Say what to change first."); return; } SC.note = ""; runScene("redo", n); };
    A.snStop = function () { if (SC.ctl) SC.ctl.abort(); };
    A.snCopy = function () { copy(SC.text); };
    function md(title, text, names) { return "# " + (title || "Untitled") + "\n\n" + (names && names.length ? "*Characters: " + names.join(", ") + "*\n\n" : "") + text.trim() + "\n"; }
    A.snDownload = function () { download(slug(SC.title) + ".md", new Blob([md(SC.title, SC.text, chosen().map(castName))], { type: "text/markdown" })); };
    A.snKeep = function () {
      if (!SC.text.trim()) return;
      var t = (SC.title || "").trim() || "Untitled scene";
      X.d.scenes.unshift({ id: uid("s_"), title: t, text: SC.text, ts: new Date().toISOString(), cast: chosen().map(castName), premise: SC.premise });
      if (save()) api.toast("Saved to your library."); api.render();
    };
    function sceneById(id) { return X.d.scenes.filter(function (s) { return s.id === id; })[0]; }
    A.snLoad = function (el) { var s = sceneById(el.getAttribute("data-k")); if (!s) return; SC.text = s.text; SC.title = s.title; SC.premise = s.premise || SC.premise; SC.msg = ""; api.render(); var o = api.$("#sc-out"); if (o) o.scrollIntoView({ block: "center" }); };
    A.snLibCopy = function (el) { var s = sceneById(el.getAttribute("data-k")); if (s) copy(s.text); };
    A.snLibDl = function (el) { var s = sceneById(el.getAttribute("data-k")); if (s) download(slug(s.title) + ".md", new Blob([md(s.title, s.text, s.cast)], { type: "text/markdown" })); };
    A.snLibDel = function (el) {
      var id = el.getAttribute("data-k"); if (el.getAttribute("data-sure") !== "1") { el.setAttribute("data-sure", "1"); el.textContent = "Tap again to delete"; return; }
      X.d.scenes = X.d.scenes.filter(function (s) { return s.id !== id; }); save(); api.render();
    };

    /* =================================================================== Images */
    var NEG = "lowres, bad anatomy, bad hands, extra fingers, missing fingers, text, watermark, signature, cropped, worst quality, low quality, jpeg artifacts, blurry";
    var IM = X.im = { prompt: "", neg: NEG, shape: "portrait", steps: 24, cfg: 6, sampler: "", seed: "", count: 1, busy: false, ctl: null, pct: 0, txt: "", err: "", helping: false, desc: "" };
    var GAL = X.gal = { st: "new", items: [], err: "" };
    var urlCache = {};

    function isXL() { var m = (cfg().imgModel || "").toLowerCase(); return /xl|pony|illustrious|noob|animagine|flux|sd3/.test(m); }
    function dims() { var xl = isXL(); return { portrait: xl ? [832, 1216] : [512, 768], landscape: xl ? [1216, 832] : [768, 512], square: xl ? [1024, 1024] : [512, 512] }[IM.shape]; }
    function samplers() { return cfg().img === "a1111" ? [["Euler a", "Euler a"], ["DPM++ 2M Karras", "DPM++ 2M Karras"], ["DPM++ SDE Karras", "DPM++ SDE Karras"], ["Euler", "Euler"]] : [["euler_ancestral", "Euler a"], ["dpmpp_2m", "DPM++ 2M"], ["dpmpp_sde", "DPM++ SDE"], ["euler", "Euler"]]; }
    function sampler() { var ok = samplers().some(function (s) { return s[0] === IM.sampler; }); return ok ? IM.sampler : samplers()[0][0]; }

    /* gallery in IndexedDB */
    var dbp = null;
    function db() {
      if (dbp) return dbp;
      dbp = new Promise(function (res, rej) {
        try {
          var r = indexedDB.open("lcb-studio", 1);
          r.onupgradeneeded = function () { r.result.createObjectStore("imgs", { keyPath: "id" }); };
          r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
        } catch (e) { rej(e); }
      });
      return dbp;
    }
    function tx(mode, fn) { return db().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction("imgs", mode), s = t.objectStore("imgs"), out = fn(s); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : undefined); }; t.onerror = t.onabort = function () { rej(t.error); }; }); }); }
    function galLoad() {
      if (GAL.st !== "new") return; GAL.st = "loading";
      tx("readonly", function (s) { return s.getAll(); }).then(function (all) {
        GAL.items = (all || []).sort(function (a, b) { return b.ts - a.ts; }); GAL.st = "ready";
      }, function () { GAL.st = "ready"; GAL.err = "This browser would not open its picture storage, so pictures cannot be kept after you leave this page."; }).then(function () { ST.repaint(); });
    }
    function urlOf(it) { if (!urlCache[it.id]) urlCache[it.id] = URL.createObjectURL(it.blob); return urlCache[it.id]; }
    function galAdd(it) {
      GAL.items.unshift(it);
      return tx("readwrite", function (s) { return s.put(it); }).catch(function () { GAL.err = "Could not keep this picture after you leave the page (storage is full or blocked). Download it to keep it."; }).then(function () {
        var extra = GAL.items.slice(60); GAL.items = GAL.items.slice(0, 60);
        extra.forEach(function (x) { if (urlCache[x.id]) { URL.revokeObjectURL(urlCache[x.id]); delete urlCache[x.id]; } tx("readwrite", function (s) { return s.delete(x.id); }).catch(function () {}); });
      });
    }
    function b64blob(b64) {
      var bin = atob(String(b64).replace(/^data:image\/\w+;base64,/, "")), n = bin.length, u = new Uint8Array(n);
      for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
      return new Blob([u], { type: "image/png" });
    }

    /* engines */
    function seedFor(i) { var s = parseInt(IM.seed, 10); return s >= 0 ? s + i : Math.floor(Math.random() * 4294967295); }
    function nap(ms, signal) { return new Promise(function (res, rej) { var t = setTimeout(res, ms); signal.addEventListener("abort", function () { clearTimeout(t); rej({ kind: "abort", msg: "Stopped." }); }); }); }
    function genA1111(p, onPct) {
      var base = ST.imgUrl(), poll = 0, ctl = IM.ctl;
      ctl.signal.addEventListener("abort", function () { ST.hfetch(base + "/sdapi/v1/interrupt", { method: "POST" }, 4000).catch(function () {}); });
      function tick() {
        ST.jget(base + "/sdapi/v1/progress?skip_current_image=true", 4000).then(function (j) {
          if (!IM.busy) return; var st = j.state || {}, pct = Math.round((j.progress || 0) * 100);
          onPct(Math.min(99, pct), st.sampling_steps ? "step " + (st.sampling_step || 0) + " of " + st.sampling_steps : "");
        }, function () {});
      }
      poll = setInterval(tick, 1000);
      var body = { prompt: p.prompt, negative_prompt: p.neg, steps: p.steps, cfg_scale: p.cfg, width: p.w, height: p.h, seed: p.seed, sampler_name: p.sampler, n_iter: 1, batch_size: 1, send_images: true, save_images: false };
      if (cfg().imgModel) body.override_settings = { sd_model_checkpoint: cfg().imgModel };
      return ST.jpost(base + "/sdapi/v1/txt2img", body, 900000, ctl.signal).then(function (j) {
        clearInterval(poll); if (!j.images || !j.images.length) throw { kind: "http", msg: "The image program returned no picture." };
        return b64blob(j.images[0]);
      }, function (e) { clearInterval(poll); throw e; });
    }
    function comfyGraph(p) {
      return {
        "3": { class_type: "KSampler", inputs: { seed: p.seed, steps: p.steps, cfg: p.cfg, sampler_name: p.sampler, scheduler: /dpmpp/.test(p.sampler) ? "karras" : "normal", denoise: 1, model: ["4", 0], positive: ["6", 0], negative: ["7", 0], latent_image: ["5", 0] } },
        "4": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: cfg().imgModel } },
        "5": { class_type: "EmptyLatentImage", inputs: { width: p.w, height: p.h, batch_size: 1 } },
        "6": { class_type: "CLIPTextEncode", inputs: { text: p.prompt, clip: ["4", 1] } },
        "7": { class_type: "CLIPTextEncode", inputs: { text: p.neg, clip: ["4", 1] } },
        "8": { class_type: "VAEDecode", inputs: { samples: ["3", 0], vae: ["4", 2] } },
        "9": { class_type: "SaveImage", inputs: { filename_prefix: "limbus-studio", images: ["8", 0] } }
      };
    }
    function genComfy(p, onPct) {
      var base = ST.imgUrl(), ctl = IM.ctl, id = "";
      ctl.signal.addEventListener("abort", function () { ST.hfetch(base + "/interrupt", { method: "POST" }, 4000).catch(function () {}); });
      return ST.jpost(base + "/prompt", { prompt: comfyGraph(p), client_id: "limbus-hub" }, 15000, ctl.signal).then(function (j) {
        id = j.prompt_id; var t0 = Date.now();
        function wait() {
          if (ctl.signal.aborted) throw { kind: "abort", msg: "Stopped." };
          if (Date.now() - t0 > 900000) throw { kind: "net", msg: "No answer in time." };
          return nap(1000, ctl.signal).then(function () { return ST.jget(base + "/history/" + encodeURIComponent(id), 8000, ctl.signal); }).then(function (h) {
            var e = h && h[id]; onPct(Math.min(95, Math.round((Date.now() - t0) / 400)), "working");
            if (!e) return wait();
            var s = e.status || {};
            if (s.status_str === "error") { var m = ((s.messages || []).filter(function (x) { return x[0] === "execution_error"; })[0] || [])[1]; throw { kind: "http", msg: (m && (m.exception_message || m.node_type)) || "ComfyUI reported an error." }; }
            var out = e.outputs || {}, img = null; Object.keys(out).forEach(function (k) { if (!img && out[k].images && out[k].images.length) img = out[k].images[0]; });
            if (!img) return s.completed ? Promise.reject({ kind: "http", msg: "ComfyUI finished without a picture." }) : wait();
            return ST.hfetch(base + "/view?filename=" + encodeURIComponent(img.filename) + "&subfolder=" + encodeURIComponent(img.subfolder || "") + "&type=" + encodeURIComponent(img.type || "output"), {}, 30000, ctl.signal).then(function (r) { return r.ok ? r.blob() : r.text().then(function () { throw { kind: "http", status: r.status, msg: "Could not fetch the picture (HTTP " + r.status + ")." }; }); });
          });
        }
        return wait();
      });
    }
    function generate() {
      if (IM.busy) return;
      if (X.img.st !== "ok") { api.toast("Set up the image program first: Studio > Setup, step 3."); location.hash = "#studio/setup"; return; }
      if (!cfg().imgModel) { api.toast("No image model file found in the image program."); return; }
      if (!IM.prompt.trim()) { api.toast("Describe the picture first."); return; }
      var n = Math.max(1, Math.min(4, parseInt(IM.count, 10) || 1)), dm = dims(), made = 0, a1 = cfg().img === "a1111";
      IM.busy = true; IM.err = ""; IM.ctl = new AbortController(); IM.pct = 0; IM.txt = "starting"; api.render();
      function one(i) {
        if (i >= n || IM.ctl.signal.aborted) return Promise.resolve();
        var p = { prompt: IM.prompt.trim(), neg: IM.neg, steps: parseInt(IM.steps, 10) || 24, cfg: parseFloat(IM.cfg) || 6, w: dm[0], h: dm[1], sampler: sampler(), seed: seedFor(i) };
        function upd(pct, txt) { IM.pct = pct; IM.txt = (n > 1 ? "picture " + (i + 1) + " of " + n + (txt ? ", " : "") : "") + (txt || ""); var b = api.$("#im-bar"), t = api.$("#im-txt"); if (b) b.style.width = pct + "%"; if (t) t.textContent = IM.txt || "working"; }
        return (a1 ? genA1111(p, upd) : genComfy(p, upd)).then(function (blob) {
          made++; return galAdd({ id: uid("i_"), ts: Date.now(), prompt: p.prompt, neg: p.neg, w: p.w, h: p.h, seed: p.seed, model: cfg().imgModel, blob: blob });
        }).then(function () { ST.repaint(); return one(i + 1); });
      }
      one(0).catch(function (e) { IM.err = e && e.kind === "abort" ? "" : ST.explain(e, "img"); }).then(function () { IM.busy = false; IM.ctl = null; ST.repaint(); });
    }
    function aiPrompt(desc, extra) {
      if (!ready()) { api.toast("Set up the writing AI first: Studio > Setup."); return Promise.reject(); }
      var msgs = [{ role: "system", content: "You write prompts for Stable Diffusion image models. Reply with ONLY the prompt: comma-separated tags and short phrases, no sentences, no explanation, no quotes, at most 80 words. Keep every detail the reader gives. Put the subject first, then clothing and pose, then setting and lighting, then style words." }, { role: "user", content: (extra ? "Characters and how they look:\n" + extra + "\n\n" : "") + "Picture to make:\n" + desc }];
      return LLM.chat(msgs, { model: cfg().model, temp: 0.6, ctx: cfg().ctx, max: 220 }, function () {}, new AbortController().signal).then(function (r) { return ST.stripThink(r.text).replace(/^["'\s]+|["'\s]+$/g, "").replace(/\n+/g, ", "); });
    }
    function looks() {
      var out = []; X.d.cast.forEach(function (m) { if (!SC.on[m.id]) return; if (m.kind === "canon") { var c = canonOf(m.key); if (c) out.push(c.n + ": " + c.look); } else if (m.text) out.push(m.name + ": " + m.text.slice(0, 300)); });
      return out.join("\n");
    }

    function imagesTab() {
      ST.kick(); galLoad(); var I2 = X.img, ok = I2.st === "ok", d = dims(), h = "";
      if (I2.st === "new") ST.probeImg();
      h += '<section class="card"><header><h2>Images</h2><span class="muted small">Made on this PC by ' + (cfg().img === "a1111" ? "Stable Diffusion WebUI" : "ComfyUI") + ".</span></header>";
      if (!ok) h += '<div class="notice warn"><b>' + (I2.st === "down" ? "Image program not connected." : "Checking for the image program…") + "</b> " + esc(I2.st === "down" ? I2.err : "") + ' <a href="#studio/setup">Open Setup, step 3</a></div>';
      h += '<textarea class="field" id="im-prompt" data-i="imPrompt" rows="4" placeholder="Describe the picture. Tags work best, e.g.: 1girl, white hair, long black coat, standing in a rainy street, night, cinematic lighting" aria-label="Picture prompt" style="margin-top:8px">' + esc(IM.prompt) + "</textarea>";
      h += '<div class="row" style="margin-top:8px"><input class="field" id="im-desc" data-i="imDesc" placeholder="Or describe it in plain words and let the writing AI turn it into a prompt" value="' + esc(IM.desc) + '" style="flex:1 1 280px" aria-label="Plain description"><button class="btn small" type="button" data-a="imHelp"' + (IM.helping || !ready() ? " disabled" : "") + ">" + (IM.helping ? "Writing…" : "Write the prompt for me") + "</button></div>";
      if (X.d.cast.length) h += '<div class="row" style="margin-top:8px"><span class="muted small">Add a character\'s looks:</span>' + X.d.cast.map(function (m) { return '<button class="chip" type="button" data-a="imLook" data-k="' + esc(m.id) + '" aria-pressed="false">+ ' + esc(castName(m)) + "</button>"; }).join("") + "</div>";
      h += '<details style="margin-top:8px"><summary><b>Settings</b></summary><div style="display:grid;gap:8px;margin-top:8px">' +
        '<label class="small muted">Not wanted (negative prompt)<textarea class="field" id="im-neg" data-i="imNeg" rows="2" aria-label="Negative prompt">' + esc(IM.neg) + "</textarea></label>" +
        '<div class="row"><label class="small muted">Image model file ' + (I2.models.length ? ST.sel("im-model", cfg().imgModel, I2.models.map(function (m) { return [m, m]; }), 'data-i="imModel"') : '<span>none found</span>') + "</label>" +
        '<label class="small muted">Shape ' + ST.sel("im-shape", IM.shape, [["portrait", "Portrait (" + dims_for("portrait") + ")"], ["landscape", "Landscape (" + dims_for("landscape") + ")"], ["square", "Square (" + dims_for("square") + ")"]], 'data-i="imShape"') + "</label>" +
        '<label class="small muted">Sampler ' + ST.sel("im-sampler", sampler(), samplers(), 'data-i="imSampler"') + "</label></div>" +
        '<div class="row"><label class="small muted">Steps <input class="field" id="im-steps" data-i="imSteps" type="number" min="8" max="60" value="' + esc(IM.steps) + '" style="width:80px"></label><label class="small muted">Prompt strength <input class="field" id="im-cfg" data-i="imCfg" type="number" min="1" max="15" step="0.5" value="' + esc(IM.cfg) + '" style="width:80px"></label>' +
        '<label class="small muted">Seed (blank = random) <input class="field" id="im-seed" data-i="imSeed" type="number" min="0" value="' + esc(IM.seed) + '" style="width:130px"></label><label class="small muted">How many ' + ST.sel("im-count", IM.count, [[1, "1"], [2, "2"], [3, "3"], [4, "4"]], 'data-i="imCount"') + "</label></div></div></details>";
      h += '<div class="row" style="margin-top:10px"><button class="btn primary" type="button" data-a="imGo"' + (ok && !IM.busy ? "" : " disabled") + ">Make the picture" + (IM.count > 1 ? "s" : "") + "</button>" + (IM.busy ? '<button class="btn" type="button" data-a="imStop">Stop</button>' : "") + "</div>";
      if (IM.busy) h += '<div style="margin-top:8px" aria-live="polite"><div class="small" id="im-txt">' + esc(IM.txt || "working") + '</div><div class="bar" style="margin:6px 0"><i id="im-bar" style="width:' + IM.pct + '%"></i></div></div>';
      if (IM.err) h += '<div class="notice warn" style="margin-top:8px" role="status">' + esc(IM.err) + "</div>";
      h += "</section>";

      h += '<section class="card"><header><h2>Gallery</h2><span class="muted small">' + GAL.items.length + " kept on this PC (the newest 60).</span></header>";
      if (GAL.err) h += '<div class="notice warn" style="margin-bottom:8px">' + esc(GAL.err) + "</div>";
      if (GAL.st !== "ready" && !GAL.items.length) h += '<p class="muted" style="margin:0">Loading…</p>';
      else if (!GAL.items.length) h += '<p class="muted" style="margin:0">Pictures you make show up here.</p>';
      else h += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px">' + GAL.items.map(function (it) {
        return '<figure style="margin:0;border:1px solid var(--line);border-radius:6px;overflow:hidden;background:var(--panel-2)"><a href="' + urlOf(it) + '" target="_blank" rel="noopener"><img src="' + urlOf(it) + '" alt="' + esc(it.prompt.slice(0, 120)) + '" loading="lazy" style="display:block;width:100%;height:auto"></a><figcaption class="small" style="padding:6px 8px"><div class="muted" style="margin-bottom:6px;max-height:3.2em;overflow:hidden">' + esc(it.prompt) + '</div><div class="row"><button class="btn small" type="button" data-a="imDl" data-k="' + esc(it.id) + '">Download</button><button class="btn small" type="button" data-a="imReuse" data-k="' + esc(it.id) + '">Reuse prompt</button><button class="btn small ghost" type="button" data-a="imDel" data-k="' + esc(it.id) + '">Delete</button></div></figcaption></figure>';
      }).join("") + "</div>";
      return h + "</section>";
    }
    function dims_for(shape) { var keep = IM.shape; IM.shape = shape; var d = dims(); IM.shape = keep; return d[0] + "×" + d[1]; }

    I.imPrompt = function (el) { IM.prompt = el.value; };
    I.imDesc = function (el) { IM.desc = el.value; };
    I.imNeg = function (el) { IM.neg = el.value; };
    I.imModel = function (el) { cfg().imgModel = el.value; save(); api.render(); };
    I.imShape = function (el) { IM.shape = el.value; };
    I.imSampler = function (el) { IM.sampler = el.value; };
    I.imSteps = function (el) { IM.steps = el.value; };
    I.imCfg = function (el) { IM.cfg = el.value; };
    I.imSeed = function (el) { IM.seed = el.value; };
    I.imCount = function (el) { IM.count = parseInt(el.value, 10) || 1; api.render(); };
    A.imGo = generate;
    A.imStop = function () { if (IM.ctl) IM.ctl.abort(); };
    A.imHelp = function () {
      var desc = (IM.desc || "").trim() || (IM.prompt || "").trim(); if (!desc) { api.toast("Write a few words about the picture first."); return; }
      IM.helping = true; api.render();
      aiPrompt(desc, looks()).then(function (t) { if (t) IM.prompt = t; }, function (e) { if (e) IM.err = ST.explain(e, "llm"); }).then(function () { IM.helping = false; ST.repaint(); });
    };
    A.imLook = function (el) {
      var m = castById(el.getAttribute("data-k")); if (!m) return;
      var t = m.kind === "canon" ? ((canonOf(m.key) || {}).look || "") : (m.text || "").slice(0, 300);
      if (t) { IM.prompt = (IM.prompt ? IM.prompt.replace(/[,\s]+$/, "") + ", " : "") + t; api.render(); }
    };
    function itemById(id) { return GAL.items.filter(function (x) { return x.id === id; })[0]; }
    A.imDl = function (el) { var it = itemById(el.getAttribute("data-k")); if (it) download("limbus-studio-" + it.id.slice(2, 10) + ".png", it.blob); };
    A.imReuse = function (el) { var it = itemById(el.getAttribute("data-k")); if (it) { IM.prompt = it.prompt; IM.neg = it.neg || IM.neg; IM.seed = ""; api.render(); window.scrollTo(0, 0); } };
    A.imDel = function (el) {
      var id = el.getAttribute("data-k"); if (el.getAttribute("data-sure") !== "1") { el.setAttribute("data-sure", "1"); el.textContent = "Tap again"; return; }
      GAL.items = GAL.items.filter(function (x) { return x.id !== id; }); if (urlCache[id]) { URL.revokeObjectURL(urlCache[id]); delete urlCache[id]; }
      tx("readwrite", function (s) { return s.delete(id); }).catch(function () {}); api.render();
    };
    A.snImage = function () {
      var desc = (SC.text || "").slice(0, 1800); if (!desc) return;
      IM.helping = true; location.hash = "#studio/images"; api.render();
      aiPrompt("The key moment of this scene:\n" + desc, looks()).then(function (t) { if (t) IM.prompt = t; }, function (e) { if (e) IM.err = ST.explain(e, "llm"); }).then(function () { IM.helping = false; ST.repaint(); });
    };

    api.addTab("studio", "scenes", "Scenes", scenesTab, 1);
    api.addTab("studio", "images", "Images", imagesTab, 2);
  });
})();
