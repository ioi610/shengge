"use strict";
(() => {
  // src/core/domain.ts
  var AppError = class extends Error {
    constructor(code, message = code) {
      super(message);
      this.code = code;
    }
  };
  function formatTime(ms, precise = false) {
    const whole = Math.floor(Math.max(0, ms));
    const seconds = Math.floor(whole / 1e3);
    const base = `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
    return precise ? `${base}.${Math.floor(whole / 100) % 10}` : base;
  }
  function resolveSource(input2) {
    let u;
    try {
      u = new URL(input2.trim());
    } catch {
      throw new AppError("INVALID_URL");
    }
    if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) throw new AppError("INVALID_URL");
    const host = u.hostname.toLowerCase();
    if (["bilibili.com", "www.bilibili.com", "m.bilibili.com"].includes(host)) {
      const pathname = u.pathname.replace(/^\/(?:zh-Hans|zh-Hant|en)(?=\/(?:video|bangumi)\/)/i, "");
      const episode = pathname.match(/^\/bangumi\/play\/(ep[1-9]\d*)\/?$/);
      if (episode) {
        const id3 = episode[1];
        return { videoKey: `bilibili:${id3}`, id: id3, url: `https://www.bilibili.com/bangumi/play/${id3}`, platform: "bilibili", route: "original" };
      }
      const match = pathname.match(/^\/video\/(BV[a-zA-Z0-9]{10}|av[1-9]\d*)\/?$/);
      const part = u.searchParams.get("p") ?? "1";
      if (!match || !/^([1-9]\d*)$/.test(part) || !Number.isSafeInteger(Number(part)) || u.searchParams.getAll("p").length > 1) throw new AppError("INVALID_URL");
      const id2 = match[1], page = Number(part);
      return { videoKey: `bilibili:${id2}:p${page}`, id: id2, url: `https://www.bilibili.com/video/${id2}/${page === 1 ? "" : `?p=${page}`}`, platform: "bilibili", route: "original" };
    }
    let id = null;
    if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
    else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) id = u.pathname === "/watch" ? u.searchParams.get("v") : u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)\/?$/)?.[1] ?? null;
    else throw new AppError("UNSUPPORTED_SOURCE");
    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) throw new AppError("INVALID_URL");
    return { videoKey: `youtube:${id}`, id, url: `https://www.youtube.com/watch?v=${id}`, platform: "youtube", route: "original" };
  }

  // src/practice/training-flow.ts
  function promptEnd(start, end, targetStart, formal) {
    const guarded = Math.min(end, targetStart - (formal ? 250 : 0));
    if (guarded <= start) throw new Error("\u63D0\u793A\u53E5\u4E0E\u7B54\u6848\u8DDD\u79BB\u8FC7\u8FD1\uFF0C\u65E0\u6CD5\u72EC\u7ACB\u64AD\u653E\u3002\u8BF7\u5148\u91CD\u65B0\u8BC6\u522B\u8FB9\u754C\u3002");
    return guarded;
  }

  // src/practice/mobile-session.ts
  function mobileRecord(input2, history2) {
    const source = resolveSource(input2), old = history2.find((v) => v.videoKey === source.videoKey);
    return old ? structuredClone(old) : { ...source, title: source.url, lines: [], position: 0, current: 0, target: 3, counts: {}, ratings: {}, mastered: {}, revealed: {} };
  }
  var MobileSession = class {
    constructor(record) {
      this.record = record;
      record.mastered ??= {};
      record.revealed ??= {};
      record.targets ??= {};
      record.current = Math.max(0, Math.min(record.current, record.lines.length - 1));
      if (record.firstStageCompleted) this.mode = "cue";
    }
    mode = "watch";
    phase = "idle";
    reviewKeys;
    get line() {
      return this.record.lines[this.record.current];
    }
    get key() {
      return String(this.line?.startMs);
    }
    required(line = this.line) {
      return this.record.targets?.[String(line?.startMs)] ?? this.record.target;
    }
    get completed() {
      return this.record.lines.filter((l) => this.record.mastered?.[String(l.startMs)] || (this.record.counts[String(l.startMs)] ?? 0) >= this.required(l)).length;
    }
    get revealed() {
      return Boolean(this.record.revealed?.[this.key] || this.record.ratings[this.key]);
    }
    visible(i) {
      const r = this.record, l = r.lines[i];
      return this.mode !== "cue" || i < r.current || !!r.revealed?.[String(l.startMs)] || !!r.ratings[String(l.startMs)];
    }
    caption(position2) {
      if (this.mode === "watch") return this.record.lines.find((l) => l.startMs <= position2 && position2 < l.endMs);
      if (this.mode === "cue" && (this.phase === "playing" || !this.revealed)) return this.record.lines[Math.max(0, this.record.current - 1)];
      return this.line;
    }
    range(answer = false) {
      const r = this.record;
      if (!this.line) throw Error("\u6B63\u5728\u5BFB\u627E\u4E0B\u4E00\u53E5\u5BF9\u767D");
      if (this.mode === "cue" && !answer) {
        if (r.current < 1) throw Error("\u63A5\u8BDD\u9700\u8981\u81F3\u5C11\u4E24\u53E5\u5BF9\u767D");
        const cue = r.lines[r.current - 1];
        return { from: cue.startMs, to: promptEnd(cue.startMs, cue.endMs, this.line.startMs, true) };
      }
      if (answer && this.mode === "cue") r.revealed[this.key] = true;
      return { from: this.line.startMs, to: this.line.endMs };
    }
    setMode(mode) {
      if (mode === "cue") {
        if (this.record.lines.length < 2) throw Error("\u81F3\u5C11\u8BC6\u522B\u4E24\u53E5\u540E\u624D\u80FD\u63A5\u8BDD");
        const i = this.record.lines.findIndex((l, i2) => i2 > 0 && !this.record.ratings[String(l.startMs)]);
        const index = i < 1 ? 1 : i;
        const prior = this.record.current;
        this.record.current = index;
        try {
          const cue = this.record.lines[index - 1];
          promptEnd(cue.startMs, cue.endMs, this.line.startMs, true);
        } catch (e) {
          this.record.current = prior;
          throw e;
        }
      }
      this.mode = mode;
      this.phase = "idle";
      this.reviewKeys = void 0;
    }
    finishStage() {
      this.setMode("cue");
      this.record.firstStageCompleted = true;
      for (const l of this.record.lines) this.record.mastered[String(l.startMs)] = true;
    }
    restart() {
      if (!this.line) return;
      this.record.counts[this.key] = 0;
      delete this.record.mastered[this.key];
      delete this.record.ratings[this.key];
      delete this.record.revealed[this.key];
      delete this.record.targets[this.key];
      this.record.firstStageCompleted = false;
      this.phase = "idle";
    }
    master() {
      if (!this.line) return;
      this.record.mastered[this.key] = true;
      return this.next();
    }
    extra() {
      if (!this.line) return;
      this.record.targets[this.key] = Math.max(this.required(), this.record.counts[this.key] ?? 0) + 1;
      delete this.record.mastered[this.key];
      this.record.firstStageCompleted = false;
    }
    reviewStuck() {
      const r = this.record, indices = r.lines.map((l, i2) => i2 > 0 && r.ratings[String(l.startMs)] === "stuck" ? i2 : -1).filter((i2) => i2 >= 0);
      if (!indices.length) throw Error("\u6CA1\u6709\u9700\u8981\u91CD\u7EC3\u7684\u53E5\u5B50");
      const i = indices[0];
      promptEnd(r.lines[i - 1].startMs, r.lines[i - 1].endMs, r.lines[i].startMs, true);
      this.mode = "cue";
      this.phase = "idle";
      this.reviewKeys = new Set(indices.map((i2) => String(r.lines[i2].startMs)));
      r.current = i;
    }
    next() {
      if (this.reviewKeys) {
        const i = this.record.lines.findIndex((l, i2) => i2 > this.record.current && this.reviewKeys.has(String(l.startMs)));
        if (i < 0) return false;
        this.record.current = i;
        return true;
      }
      if (this.record.current + 1 < this.record.lines.length) {
        this.record.current++;
        return true;
      }
      return false;
    }
    finished() {
      if (this.mode === "cue") {
        this.phase = this.phase === "answering" ? "rating" : "waiting";
        return;
      }
      if (this.mode === "shadow" && this.line) {
        this.record.counts[this.key] = (this.record.counts[this.key] ?? 0) + 1;
        this.phase = "gap";
      }
    }
    afterGap() {
      if ((this.record.counts[this.key] ?? 0) < this.required() && !this.record.mastered[this.key]) return true;
      return this.next();
    }
    rate(value) {
      if (this.phase !== "rating" && value !== "skip") throw Error("\u8BF7\u5148\u542C\u539F\u58F0\u6838\u5BF9");
      this.record.ratings[this.key] = value;
      if (value === "skip") this.record.mastered[this.key] = true;
      return this.next();
    }
    addLines(rows, duration2 = Infinity) {
      const r = this.record, selected = this.line?.startMs;
      for (const l of rows) {
        if (!Number.isFinite(l.startMs) || !Number.isFinite(l.endMs) || l.startMs < 0 || l.endMs <= l.startMs || l.endMs > duration2 + 100 || !l.text?.trim()) continue;
        if (r.lines.some((x) => x.startMs < l.endMs && x.endMs > l.startMs)) continue;
        r.lines.push({ ...l, text: l.text.trim().slice(0, 2e3) });
        r.firstStageCompleted = false;
      }
      r.lines.sort((a, b) => a.startMs - b.startMs);
      if (selected !== void 0) r.current = Math.max(0, r.lines.findIndex((l) => l.startMs === selected));
    }
  };

  // src/records/video-collections.ts
  function collectionLinks(value) {
    const lines = value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (lines.length > 200) throw Error("\u4E00\u6B21\u6700\u591A\u6DFB\u52A0 200 \u4E2A\u89C6\u9891\u94FE\u63A5\u3002");
    const seen = /* @__PURE__ */ new Set();
    return lines.flatMap((line, index) => {
      try {
        const { videoKey, url } = resolveSource(line);
        if (seen.has(videoKey)) return [];
        seen.add(videoKey);
        return [{ videoKey, url }];
      } catch {
        throw Error(`\u7B2C ${index + 1} \u884C\u4E0D\u662F\u6709\u6548\u7684 Bilibili \u6216 YouTube \u89C6\u9891\u94FE\u63A5\u3002`);
      }
    });
  }

  // mobile/app.ts
  var w = window;
  var sequence = 0;
  var pending = /* @__PURE__ */ new Map();
  function call(op, data = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence, timer = setTimeout(() => {
        pending.delete(id);
        reject(Error("\u64CD\u4F5C\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5"));
      }, 12e4);
      pending.set(id, { resolve, reject, timer });
      const msg = { id, op, data };
      if (w.webkit) w.webkit.messageHandlers.shengge.postMessage(msg);
      else if (w.Shengge) w.Shengge.postMessage(JSON.stringify(msg));
      else {
        clearTimeout(timer);
        pending.delete(id);
        reject(Error("\u8BF7\u5728\u58F0\u683C\u5E94\u7528\u5185\u6253\u5F00"));
      }
    });
  }
  w.nativeReply = (id, data, error) => {
    const p = pending.get(id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.delete(id);
    error ? p.reject(Error(error)) : p.resolve(data);
  };
  var $ = (id) => document.getElementById(id);
  var history = [];
  var collections = [];
  var session;
  var generation = 0;
  var run = "";
  var gap = 0;
  var position = 0;
  var duration = 0;
  var paused = true;
  var ready = false;
  var recognizing = false;
  var full = false;
  var restoring = false;
  var polling = false;
  var lastSave = 0;
  var caption = void 0;
  var busy = false;
  var input = (id) => $(id);
  var discoveryKeys = /* @__PURE__ */ new Set();
  var language = () => $("language").value;
  function note(e) {
    $("note").textContent = e instanceof Error ? e.message : String(e ?? "");
  }
  function save() {
    if (session) {
      const r = session.record;
      history = history.filter((x) => x.videoKey !== r.videoKey);
      history.unshift(r);
    }
    return call("save", { history, collections });
  }
  function media(op, data = {}) {
    if (!session) throw Error("\u8BF7\u6253\u5F00\u89C6\u9891");
    return call("media", { key: session.record.videoKey, op, ...data });
  }
  function action(fn) {
    return async () => {
      if (busy) return;
      busy = true;
      try {
        note("");
        await fn();
        await save();
      } catch (e) {
        note(e);
      } finally {
        busy = false;
        render();
      }
    };
  }
  function button(label, fn, title = label) {
    const b = document.createElement("button");
    b.textContent = label;
    b.title = title;
    b.setAttribute("aria-label", title);
    b.onclick = action(fn);
    return b;
  }
  function row(...items) {
    const e = document.createElement("div");
    e.className = "row";
    e.append(...items);
    return e;
  }
  function edit(title, name = "", links = false) {
    return new Promise((resolve) => {
      const d = $("editor");
      $("editor-title").textContent = title;
      input("name").value = name;
      $("links").hidden = !links;
      $("links").value = "";
      d.onclose = () => resolve(d.returnValue === "save" ? { name: input("name").value.trim(), links: $("links").value } : void 0);
      d.showModal();
    });
  }
  async function open(url) {
    await stop(true);
    await save();
    generation++;
    session = new MobileSession(mobileRecord(url, history));
    ready = false;
    restoring = true;
    caption = "";
    position = session.record.position;
    input("target").value = String(session.record.target);
    await call("open", { url: session.record.url, key: session.record.videoKey });
    render();
  }
  async function stop(release = false) {
    run = "";
    gap = 0;
    if (session) {
      session.phase = "idle";
      await media("stop").catch(() => {
      });
    }
    recognizing = false;
    await call("recognition-stop", { retain: !release });
  }
  async function discover(afterLast = false) {
    if (!session) return;
    discoveryKeys = new Set(afterLast ? session.record.lines.map((l) => l.startMs) : []);
    session.phase = "discovering";
    run = "";
    gap = 0;
    await media("stop");
    if (afterLast) await media("seek", { from: session.record.lines.at(-1).endMs });
    recognizing = true;
    await call("recognition-start", { language: language(), key: session.record.videoKey });
    const s = await media("status");
    if (s.paused) await media("toggle");
  }
  async function play(answer = false) {
    const s = session;
    if (!s) return;
    if (!s.line) {
      await discover();
      return;
    }
    if (recognizing) {
      recognizing = false;
      await call("recognition-stop", { retain: true });
    }
    gap = 0;
    const id = String(++sequence), g = generation;
    run = id;
    s.phase = answer ? "answering" : "playing";
    const range = s.range(answer);
    s.record.position = range.from;
    try {
      const state = await media("range", { run: id, ...range });
      if (g !== generation) return;
      if (!state.ready) throw Error("\u8BF7\u5148\u5728\u539F\u7AD9\u64AD\u653E\u6B63\u7247");
    } catch (e) {
      if (g === generation) {
        run = "";
        s.phase = "idle";
      }
      throw e;
    }
    await save();
    render();
  }
  async function advance() {
    const s = session;
    if (s.next()) await play();
    else if (s.mode === "shadow" && duration > s.record.lines.at(-1).endMs + 300) await discover(true);
    else {
      s.phase = "idle";
      note(s.mode === "cue" ? "\u672C\u8F6E\u63A5\u8BDD\u5B8C\u6210" : "\u5DF2\u5230\u6700\u540E\u4E00\u53E5");
    }
  }
  function render() {
    const s = session;
    $("library").hidden = !!s;
    $("practice").hidden = !s;
    $("home").hidden = !s;
    $("fullscreen").hidden = !s;
    $("title").textContent = s?.record.title ?? "\u58F0\u683C";
    if (!s) {
      const h = $("history");
      h.replaceChildren();
      for (const r of history) {
        h.append(button(r.title, () => open(r.url)));
      }
      renderCollections();
      return;
    }
    $("shadow").classList.toggle("active", s.mode === "shadow");
    $("cue").classList.toggle("active", s.mode === "cue");
    $("rating").hidden = s.phase !== "rating";
    $("play").textContent = s.phase === "waiting" ? "\u542C\u539F\u58F0" : paused && s.phase !== "gap" ? "\u25B6" : "\u2161";
    for (const id of ["play", "shadow", "cue", "finish", "site", "recognize", "review"]) $(id).disabled = !ready;
    for (const id of ["restart", "master", "extra", "previous", "next"]) $(id).disabled = !ready || !s.line;
    $("progress").style.width = `${s.record.lines.length ? s.completed / s.record.lines.length * 100 : 0}%`;
    $("status").textContent = s.phase === "gap" ? "\u8F6E\u5230\u4F60\u8DDF\u8BFB" : s.phase === "waiting" ? "\u63A5\u4E0B\u4E00\u53E5" : s.phase === "discovering" ? "\u8BC6\u522B\u89C6\u9891\u4E2D\u7684\u5BF9\u767D\u2026" : `${Math.min(s.record.current + 1, s.record.lines.length)} / ${s.record.lines.length}  \xB7  ${s.mode === "shadow" ? `${s.record.counts[s.key] ?? 0}/${s.required()} \u904D` : `\u5DF2\u638C\u63E1 ${s.completed}`}`;
    const list = $("lines");
    list.replaceChildren();
    s.record.lines.forEach((line, i) => {
      const text = s.visible(i) ? line.text ?? "" : "\u2022\u2022\u2022";
      const b = button(`${formatTime(line.startMs)}  ${text}`, async () => {
        await stop();
        s.record.current = s.mode === "cue" ? Math.max(1, i) : i;
        await play();
      });
      b.classList.toggle("active", i === s.record.current);
      list.append(b);
    });
  }
  function renderCollections() {
    const host = $("collections");
    host.replaceChildren();
    for (const c of collections) {
      const card = document.createElement("div");
      card.className = "card";
      const title = document.createElement("strong");
      title.textContent = c.name;
      card.append(row(title, button("\u6539\u540D", async () => {
        const v = await edit("\u5408\u96C6\u540D\u79F0", c.name);
        if (v?.name) c.name = v.name;
      }), button("\uFF0B", async () => {
        const v = await edit("\u6DFB\u52A0\u89C6\u9891", "", true);
        if (!v) return;
        const seen = new Set(c.videos.map((v2) => v2.videoKey));
        for (const video of collectionLinks(v.links)) if (!seen.has(video.videoKey)) {
          c.videos.push({ ...video, title: `\u7B2C ${c.videos.length + 1} \u96C6` });
          seen.add(video.videoKey);
        }
      }), button("\u5220\u9664", async () => {
        if (confirm("\u5220\u9664\u5408\u96C6\uFF1F\u89C6\u9891\u5B66\u4E60\u8BB0\u5F55\u4F1A\u4FDD\u7559\u3002")) collections = collections.filter((v) => v.id !== c.id);
      })));
      c.videos.forEach((v, i) => card.append(row(button(v.title, () => open(v.url)), button("\u6539\u540D", async () => {
        const n = await edit("\u672C\u96C6\u540D\u79F0", v.title);
        if (n?.name) v.title = n.name;
      }), button("\u2191", async () => {
        if (i > 0) [c.videos[i - 1], c.videos[i]] = [c.videos[i], c.videos[i - 1]];
      }, "\u4E0A\u79FB"), button("\xD7", async () => {
        if (confirm("\u4ECE\u5408\u96C6\u79FB\u9664\u6B64\u96C6\uFF1F")) c.videos.splice(i, 1);
      }, "\u79FB\u51FA\u5408\u96C6"))));
      host.append(card);
    }
  }
  $("open").onsubmit = (e) => {
    e.preventDefault();
    void action(() => open(input("link").value))();
  };
  $("create").onclick = action(async () => {
    const v = await edit("\u65B0\u5EFA\u5408\u96C6", "", true);
    if (!v) return;
    if (!v.name) throw Error("\u8BF7\u8F93\u5165\u5408\u96C6\u540D\u79F0");
    const now = Date.now();
    collections.unshift({ id: crypto.randomUUID(), name: v.name, color: 0, createdAt: now, updatedAt: now, videos: collectionLinks(v.links).map((x, i) => ({ ...x, title: `\u7B2C ${i + 1} \u96C6` })) });
  });
  $("home").onclick = action(async () => {
    await stop(true);
    await save();
    session = void 0;
    generation++;
    full = false;
    document.body.classList.remove("compact");
    document.documentElement.classList.remove("compact");
    await call("close");
  });
  $("fullscreen").onclick = action(async () => {
    full = !full;
    document.body.classList.toggle("compact", full);
    document.documentElement.classList.toggle("compact", full);
    await call("fullscreen", { enabled: full });
  });
  $("shadow").onclick = action(async () => {
    await stop();
    session.setMode("shadow");
    await play();
  });
  $("cue").onclick = action(async () => {
    session.setMode("cue");
    await stop();
    await play();
  });
  $("finish").onclick = action(async () => {
    session.finishStage();
    await stop();
    await play();
  });
  $("play").onclick = action(async () => {
    const s = session;
    if (s.mode === "watch") {
      await media("toggle");
      return;
    }
    if (["playing", "answering", "gap", "discovering"].includes(s.phase)) {
      await stop();
      return;
    }
    await play(s.phase === "waiting" || s.phase === "rating");
  });
  $("review").onclick = action(async () => {
    await stop();
    session.reviewStuck();
    await play();
  });
  $("restart").onclick = action(async () => {
    if (!confirm("\u6E05\u96F6\u672C\u53E5\u6B21\u6570\u5E76\u91CD\u64AD\uFF1F")) return;
    await stop();
    session.restart();
    await play();
  });
  $("master").onclick = action(async () => {
    await stop();
    const s = session;
    if (s.mode === "cue") {
      if (s.rate("skip")) await play();
      return;
    }
    if (s.master()) await play();
  });
  $("extra").onclick = action(async () => {
    session.extra();
    await play();
  });
  $("previous").onclick = action(async () => {
    await stop();
    session.record.current = Math.max(session.mode === "cue" ? 1 : 0, session.record.current - 1);
    await play();
  });
  $("next").onclick = action(async () => {
    await stop();
    await advance();
  });
  $("recognize").onclick = action(async () => {
    await stop();
    session.setMode("watch");
    await discover();
  });
  $("site").onclick = action(() => media("site"));
  input("target").onchange = action(async () => {
    const n = Number(input("target").value);
    if (!Number.isInteger(n) || n < 1 || n > 100) throw Error("\u6B21\u6570\u4E3A 1\u2013100");
    session.record.target = n;
    session.record.targets = {};
    session.record.firstStageCompleted = false;
  });
  input("captions").onchange = () => {
    caption = void 0;
    void call("caption", { text: "", translation: "" }).catch(note);
  };
  input("translation").onchange = () => {
    const text = caption ?? "";
    caption = void 0;
    if (!input("translation").checked) void call("caption", { text, translation: "" }).catch(note);
  };
  for (const b of document.querySelectorAll("[data-rating]")) b.onclick = action(async () => {
    if (session.rate(b.dataset.rating)) await play();
    else {
      session.phase = "idle";
      note("\u63A5\u8BDD\u5B8C\u6210");
    }
  });
  async function poll() {
    if (!session || polling || busy) return;
    polling = true;
    const s = session, g = generation;
    try {
      const state = await media("status", { tracks: true });
      if (g !== generation) return;
      const wasReady = ready;
      ready = !!state.ready;
      if (!ready) return;
      position = state.position;
      duration = state.duration;
      paused = state.paused;
      if (restoring) {
        restoring = false;
        if (s.record.position > 0 && s.record.position < duration) {
          await media("seek", { from: s.record.position });
          return;
        }
      }
      if (state.title && s.record.title === s.record.url) s.record.title = state.title;
      const before = s.record.lines.length;
      s.addLines(state.cues ?? [], duration);
      if (s.mode === "watch") s.record.position = position;
      if (state.result?.run === run && run) {
        if (state.result.state === "finished") {
          run = "";
          s.finished();
          if (s.phase === "gap") gap = Date.now() + Math.min(1e4, Math.max(2e3, s.line.endMs - s.line.startMs));
          await save();
          render();
        } else if (state.result.state === "interrupted") {
          run = "";
          s.phase = "idle";
          note("\u64AD\u653E\u4E2D\u65AD\uFF0C\u70B9\u51FB\u64AD\u653E\u7EE7\u7EED");
          render();
        }
      }
      if (gap && Date.now() >= gap) {
        gap = 0;
        if (s.afterGap()) await play();
        else if (duration > s.record.lines.at(-1).endMs + 300) await discover(true);
        else {
          s.phase = "idle";
          note("\u5DF2\u638C\u63E1\u5F53\u524D\u5BF9\u767D\uFF0C\u53EF\u8FDB\u5165\u63A5\u8BDD");
          render();
        }
      }
      const line = s.caption(position), text = input("captions").checked ? line?.text ?? "" : "";
      if (text !== caption) {
        caption = text;
        await call("caption", { text, translation: input("translation").checked ? line?.chineseText ?? "" : "" });
        if (text && input("translation").checked && line && !line.chineseText) {
          void call("translate", { text, language: line.language ?? language() }).then(async (translated) => {
            line.chineseText = translated;
            if (g === generation && caption === text && input("captions").checked && input("translation").checked) await call("caption", { text, translation: translated });
          }).catch((e) => {
            if (g === generation && input("translation").checked) note(e);
          });
        }
      }
      if (before !== s.record.lines.length && s.mode === "shadow" && s.phase === "discovering") {
        const next = s.record.lines.findIndex((l) => !discoveryKeys.has(l.startMs));
        if (next >= 0) {
          s.record.current = next;
          await play();
        }
      }
      if (before !== s.record.lines.length || ready !== wasReady) render();
      if (Date.now() - lastSave > 5e3) {
        lastSave = Date.now();
        await save();
      }
    } catch (e) {
      if (ready) note(e);
    } finally {
      polling = false;
    }
  }
  w.nativeEvent = (event) => {
    if (event.type === "suspend") {
      void stop(true).then(save).catch(note);
      return;
    }
    if (event.type === "fullscreen") {
      full = event.enabled;
      document.body.classList.toggle("compact", full);
      document.documentElement.classList.toggle("compact", full);
      return;
    }
    if (!session || event.key !== session.record.videoKey) return;
    if (event.type === "error") {
      recognizing = false;
      session.phase = "idle";
      note(event.message);
      render();
      return;
    }
    if (event.type === "lines") {
      session.addLines(event.lines, duration || Infinity);
      void save().catch(note);
      if (session.mode === "shadow" && session.phase === "discovering") {
        const next = session.record.lines.findIndex((l) => !discoveryKeys.has(l.startMs));
        if (next >= 0) {
          session.record.current = next;
          void play().catch(note);
        }
      } else if (recognizing && session.mode === "watch") void media("status").then((s) => s.paused ? media("toggle") : null).catch(note);
      render();
    }
  };
  void call("ready").then((data) => {
    history = data.history ?? [];
    collections = data.collections ?? [];
    render();
    setInterval(() => void poll(), 220);
  }).catch(note);
})();
