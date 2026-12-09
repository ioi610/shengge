"use strict";
(() => {
  // desktop/bilibili-login.ts
  function dismissBilibiliLoginPrompts(doc = document, win = window) {
    if (!/^(?:www\.|m\.)?bilibili\.com$/.test(win.location.hostname)) return () => {
    };
    let disposed = false, frame = 0, retry, intentUntil = 0;
    const manual = /* @__PURE__ */ new WeakSet(), attempts = /* @__PURE__ */ new WeakMap();
    const visible = (element) => !element.hidden && element.getClientRects().length > 0 && win.getComputedStyle(element).display !== "none" && win.getComputedStyle(element).visibility !== "hidden";
    const check = () => {
      frame = 0;
      if (disposed) return;
      const native = doc.querySelector("#shengge-desktop")?.hasAttribute("data-native");
      for (const mask of doc.querySelectorAll(".bili-mini-mask")) {
        if (!visible(mask)) {
          manual.delete(mask);
          attempts.delete(mask);
          continue;
        }
        if (native || Date.now() < intentUntil) {
          manual.add(mask);
          continue;
        }
        if (manual.has(mask)) continue;
        const close = mask.querySelector(".bili-mini-close-icon");
        const prior = attempts.get(mask), count = prior?.count ?? 0;
        if (!close || !visible(close) || count >= 3 || prior && Date.now() - prior.at < 250) continue;
        attempts.set(mask, { count: count + 1, at: Date.now() });
        close.click();
        clearTimeout(retry);
        retry = setTimeout(schedule, 300);
      }
    };
    const schedule = () => {
      if (!disposed && !frame) frame = win.requestAnimationFrame(check);
    };
    const click = (event) => {
      if (!event.isTrusted) return;
      const target = event.composedPath().find((node) => node instanceof Element);
      if (!target || target.closest(".bili-mini-mask")) return;
      const control = target.closest('button,a,[role="button"],.header-login-entry') ?? target;
      const label = (control.getAttribute("aria-label") ?? control.textContent ?? "").trim();
      if (label.length <= 40 && /登录|登入|log\s*in|sign\s*in/i.test(label)) intentUntil = Date.now() + 1e4;
    };
    const observer = new MutationObserver(schedule);
    observer.observe(doc, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style", "hidden", "data-native"] });
    doc.addEventListener("click", click, true);
    schedule();
    const dispose = () => {
      disposed = true;
      observer.disconnect();
      win.cancelAnimationFrame(frame);
      clearTimeout(retry);
      doc.removeEventListener("click", click, true);
      win.removeEventListener("pagehide", dispose);
    };
    win.addEventListener("pagehide", dispose, { once: true });
    return dispose;
  }

  // src/core/config.ts
  var desktopTraining = false;

  // src/playback/site-player.ts
  function playerSurface(video) {
    return video.closest?.("#movie_player,.bpx-player-video-area,.bilibili-player-video-area") ?? video.parentElement ?? video;
  }

  // src/playback/media-end.ts
  var MediaEnd = class extends EventTarget {
    constructor(video, valid, ownsPlayback) {
      super();
      this.video = video;
      this.valid = valid;
      this.ownsPlayback = ownsPlayback;
      this.target = video.ownerDocument?.defaultView ?? video;
      this.target.addEventListener("ended", this.ended, { capture: true });
    }
    target;
    ended = (event) => {
      if (event.target !== this.video || !this.valid()) return;
      if (this.ownsPlayback()) event.stopImmediatePropagation();
      this.dispatchEvent(new Event("ended"));
    };
    dispose() {
      this.target.removeEventListener("ended", this.ended, { capture: true });
    }
  };

  // src/playback/native-media-gaps.ts
  var NativeMediaGaps = class {
    observed = [];
    shortStart;
    rememberShortStart(ranges, from, to, start) {
      if (!ranges || ![from, to, start].every(Number.isFinite) || from < start || from - start > 150 || to - from < 1e3 || to - from > 2400) return false;
      for (let i = 1; i < ranges.length; i++) {
        const end = ranges.end(i - 1) * 1e3, next = ranges.start(i) * 1e3;
        if (next <= end || next - end > 1e3 || Math.abs(next - to) > 20 || end - from < 300 || end - from > 1600 || start < ranges.start(i - 1) * 1e3) continue;
        if (this.shortStart?.start === start && this.shortStart.next === next) return false;
        this.shortStart = { start, end, next };
        return true;
      }
      return false;
    }
    replayStart(ranges, start, end) {
      const known = this.shortStart;
      if (!ranges || !known || known.start !== start || known.next >= end) return start;
      for (let i = 1; i < ranges.length; i++) if (Math.abs(ranges.start(i) * 1e3 - known.next) <= 20 && Math.abs(ranges.end(i - 1) * 1e3 - known.end) <= 20)
        return Math.max(ranges.start(i - 1) * 1e3, 0, start - 1600);
      return start;
    }
    gap(ranges, from, to) {
      if (!ranges || ![from, to].every(Number.isFinite) || to <= from || to - from > 1500) return;
      for (let i = 1; i < ranges.length; i++) {
        const end = ranges.end(i - 1) * 1e3, next = ranges.start(i) * 1e3;
        if (next > end && next - end <= 1e3 && Math.abs(to - next) <= 20 && from >= end - 800 && from <= end + 20 && (to - from <= 1e3 || end - from <= 600)) return { from, to, end, next };
      }
    }
    observe(ranges, from, to) {
      const gap = this.gap(ranges, from, to);
      if (!gap) return;
      if (this.observed.some((old) => Math.abs(old.next - gap.next) <= 20)) return;
      this.observed.push(gap);
      if (this.observed.length > 16) this.observed.shift();
    }
    matches(ranges, from, to) {
      const gap = this.gap(ranges, from, to);
      if (!gap) return false;
      const early = this.shortStart;
      if (early && Math.abs(early.end - gap.end) <= 20 && Math.abs(early.next - gap.next) <= 20 && from >= early.start + 400 && from >= gap.end - 600) {
        this.observe(ranges, from, to);
        return true;
      }
      return this.observed.some((old) => {
        if (Math.abs(old.to - to) > 20 || Math.abs(old.end - gap.end) > 20 || Math.abs(old.next - gap.next) > 20) return false;
        const lead = old.from - from;
        return lead >= -200 && lead <= Math.max(200, Math.min(600, gap.next - gap.end));
      });
    }
  };

  // src/core/domain.ts
  var AppError = class extends Error {
    constructor(code, message = code) {
      super(message);
      this.code = code;
    }
  };
  var uid = () => crypto.randomUUID();
  function resolveSource(input) {
    let u;
    try {
      u = new URL(input.trim());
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

  // src/playback/player.ts
  var activeAdapters = /* @__PURE__ */ new WeakMap();
  var VideoAdapter = class {
    constructor(video, videoKey, cues = [], validate = () => true) {
      this.video = video;
      this.videoKey = videoKey;
      this.cues = cues;
      this.validate = validate;
      this.durationAtConnect = video.duration * 1e3;
      this.formal = !videoKey.startsWith("demo:");
      this.identity = video.currentSrc;
      this.rates = this.formal ? Array.from(/* @__PURE__ */ new Set([1, video.playbackRate])) : [0.5, 0.75, 1, 1.25, 1.5];
      this.cueSafe = true;
      activeAdapters.set(video, this);
      this.mediaEnd = new MediaEnd(video, () => this.valid, () => this.formal && this.playbackOwned);
    }
    controlled = 0;
    cueMask;
    disposed = false;
    playbackOwned = false;
    nativeGaps = new NativeMediaGaps();
    mediaEnd;
    durationAtConnect;
    pendingSeek;
    formal;
    identity;
    rates;
    cueSafe;
    get duration() {
      return Math.round(this.video.duration * 1e3);
    }
    get position() {
      return this.video.currentTime * 1e3;
    }
    get valid() {
      return !this.disposed && activeAdapters.get(this.video) === this && this.video.isConnected && this.validate() && (!this.formal || this.video.currentSrc === this.identity && Number.isFinite(this.duration) && Math.abs(this.duration - this.durationAtConnect) < 1e3);
    }
    get ad() {
      return this.formal && Boolean(document.querySelector(".ad-showing,.ad-interrupting"));
    }
    get seekingControlled() {
      return Boolean(this.pendingSeek) || Date.now() < this.controlled;
    }
    rememberNativeGap(from, to) {
      if (this.formal && this.valid) this.nativeGaps.observe(this.video.buffered, from, to);
    }
    isKnownNativeGap(from, to) {
      return this.formal && this.valid && this.nativeGaps.matches(this.video.buffered, from, to);
    }
    rememberShortReplayStart(from, to, start) {
      return this.formal && this.valid && this.nativeGaps.rememberShortStart(this.video.buffered, from, to, start);
    }
    replayDecodeStart(start, end) {
      return this.formal && this.valid ? this.nativeGaps.replayStart(this.video.buffered, start, end) : start;
    }
    pause() {
      if (activeAdapters.get(this.video) === this) this.video.pause();
    }
    async play() {
      if (!this.valid || this.ad) throw new AppError("CAPABILITY_LOST");
      this.playbackOwned = true;
      await this.video.play();
      if (!this.valid) {
        this.pause();
        throw new AppError("CAPABILITY_LOST");
      }
    }
    /** Hide the whole original player, including burned-in/site subtitles. Audio
     * stays connected; the engine controls the prompt's guarded end separately. */
    setCueHidden(hidden) {
      if (!hidden) {
        if (this.cueMask) {
          const { element: element2, prior, style: style2 } = this.cueMask;
          if (prior === null) element2.removeAttribute("data-shengge-cue-mask");
          else element2.setAttribute("data-shengge-cue-mask", prior);
          style2.remove();
          this.cueMask = void 0;
        }
        return;
      }
      if (this.cueMask || activeAdapters.get(this.video) !== this) return;
      const element = playerSurface(this.video);
      const style = document.createElement("style");
      const key = "sg-" + Math.random().toString(36).slice(2);
      const selector = element === this.video ? `[data-shengge-cue-mask="${key}"]` : `[data-shengge-cue-mask="${key}"] > :not(#shengge-panel):not([data-shengge-subtitles])`;
      style.textContent = desktopTraining ? `[data-shengge-cue-mask="${key}"] .ytp-caption-window-container,[data-shengge-cue-mask="${key}"] .bpx-player-subtitle-wrap{visibility:hidden!important}video::cue{color:transparent;background:transparent}` : `${selector},${selector} *{visibility:hidden!important;pointer-events:none!important}`;
      this.cueMask = { element, prior: element.getAttribute("data-shengge-cue-mask"), style };
      element.setAttribute("data-shengge-cue-mask", key);
      (element.getRootNode() instanceof ShadowRoot ? element.getRootNode() : document.head).appendChild(style);
    }
    cancelSeek() {
      this.pendingSeek?.();
    }
    async seek(ms) {
      this.cancelSeek();
      if (!Number.isFinite(ms) || !Number.isFinite(this.duration) || ms < 0 || ms > this.duration) throw new AppError("INVALID_INTERVAL");
      if (!this.valid || this.ad) throw new AppError("CAPABILITY_LOST");
      this.pause();
      const startedAt = Date.now(), from = Math.round(this.position);
      console.debug("[\u58F0\u683C\u5B9A\u4F4D\u8BCA\u65AD]", JSON.stringify({ event: "start", at: startedAt, from, target: Math.round(ms) }));
      await new Promise((resolve, reject) => {
        let settled = false;
        const finish = (error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer2);
          clearInterval(poll);
          this.video.removeEventListener("seeked", onSeek);
          this.video.removeEventListener("error", onError);
          this.video.removeEventListener("emptied", onError);
          if (this.pendingSeek === cancel2) this.pendingSeek = void 0;
          this.controlled = error ? 0 : Date.now() + 80;
          console.debug("[\u58F0\u683C\u5B9A\u4F4D\u8BCA\u65AD]", JSON.stringify({ event: "finish", at: Date.now(), elapsedMs: Date.now() - startedAt, from, target: Math.round(ms), position: Math.round(this.position), error: error?.code }));
          if (error) reject(error);
          else resolve();
        };
        const cancel2 = () => finish(new AppError("OPERATION_CANCELLED"));
        const onError = () => finish(new AppError("CAPABILITY_LOST"));
        const onSeek = () => {
          if (!this.valid || this.ad) {
            onError();
            return;
          }
          if (this.video.seeking) return;
          finish(Math.abs(this.position - ms) > 150 ? new AppError("SEEK_TIMEOUT") : void 0);
        };
        const poll = setInterval(() => {
          if (!this.valid || this.ad) {
            onError();
            return;
          }
          if (!this.video.seeking && this.video.readyState >= 2 && Math.abs(this.position - ms) <= 150) finish();
        }, 100);
        const timer2 = setTimeout(() => finish(new AppError("SEEK_TIMEOUT")), 15e3);
        this.pendingSeek = cancel2;
        this.video.addEventListener("seeked", onSeek);
        this.video.addEventListener("error", onError);
        this.video.addEventListener("emptied", onError);
        if (Math.abs(this.position - ms) < 30 && !this.video.seeking) {
          onSeek();
          return;
        }
        try {
          this.video.currentTime = ms / 1e3;
        } catch {
          onError();
        }
      });
    }
    setRate(rate) {
      if (!this.valid) throw new AppError("CAPABILITY_LOST");
      if (!this.rates.includes(rate)) throw new AppError("INVALID_REQUEST");
      this.video.playbackRate = rate;
    }
    dispose() {
      this.setCueHidden(false);
      this.disposed = true;
      this.mediaEnd.dispose();
      this.cancelSeek();
      this.pause();
    }
  };

  // src/captions/source-language.ts
  var aliases = { japanese: "ja", english: "en", chinese: "zh", korean: "ko", spanish: "es", french: "fr", german: "de", italian: "it", portuguese: "pt", russian: "ru", arabic: "ar", hindi: "hi" };
  var display = new Intl.DisplayNames(["en"], { type: "language" });
  for (const code of "af am ar as az ba be bg bn bo br bs ca cs cy da de el en es et eu fa fi fo fr gl gu ha he hi hr ht hu hy id is it ja jw ka kk km kn ko la lb ln lo lt lv mg mi mk ml mn mr ms mt my ne nl nn no oc pa pl ps pt ro ru sa sd si sk sl sn so sq sr su sv sw ta te tg th tk tl tr tt uk ur uz vi yi yo zh yue".split(" ")) {
    const label = display.of(code)?.toLowerCase();
    if (label) aliases[label] = code;
  }
  function languageCode(value) {
    const name = value?.toLowerCase();
    return name && name !== "auto" ? aliases[name] ?? (/^[a-z]{2,3}$/.test(name) ? name : void 0) : void 0;
  }

  // src/captions/subtitles.ts
  function readSubtitleCues(track) {
    if (!["subtitles", "captions"].includes(track.kind) || !track.cues) return [];
    return Array.from(track.cues).filter((c) => Number.isFinite(c.startTime) && Number.isFinite(c.endTime) && c.startTime >= 0 && c.endTime > c.startTime && typeof c.text === "string" && c.text.trim().length > 0).map((c) => ({ id: uid(), revision: 1, startMs: Math.round(c.startTime * 1e3), endMs: Math.round(c.endTime * 1e3), text: c.text, language: languageCode(track.language?.split("-")[0]), source: "platform" })).filter((c) => c.endMs > c.startMs).sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
  }

  // src/captions/platform-captions.ts
  async function json(url, signal) {
    const response = await fetch(url, { credentials: url.host === "api.bilibili.com" ? "include" : "omit", signal });
    if (!response.ok) throw new Error("\u5B57\u5E55\u6682\u4E0D\u53EF\u7528");
    return response.json();
  }
  async function trackRows(track, signal) {
    if (!track.subtitle_url) return [];
    const url = new URL(track.subtitle_url, location.href);
    if (url.protocol !== "https:" || !/(^|\.)(bilibili\.com|hdslb\.com|bilivideo\.com|biliimg\.com)$/.test(url.hostname)) return [];
    const data = await json(url, signal);
    if (!Array.isArray(data.body)) return [];
    return data.body.slice(0, 5e3).filter((r) => Number.isFinite(r.from) && Number.isFinite(r.to) && r.to > r.from && r.from >= 0 && typeof r.content === "string").map((r) => ({ startMs: Math.round(r.from * 1e3), endMs: Math.round(r.to * 1e3), text: r.content.trim(), language: languageCode(track.lan?.replace(/^ai-/i, "").split("-")[0]) }));
  }
  async function biliLines(key, signal) {
    const match = key.match(/^bilibili:(BV[a-zA-Z0-9]{10}|av\d+):p(\d+)$/);
    if (!match) return [];
    const view = new URL("https://api.bilibili.com/x/web-interface/view");
    view.searchParams.set(match[1].startsWith("av") ? "aid" : "bvid", match[1].replace(/^av/, ""));
    const metadata = (await json(view, signal)).data;
    const cid = metadata?.pages?.find((p) => p.page === Number(match[2]))?.cid;
    if (!cid) return [];
    const info = new URL("https://api.bilibili.com/x/player/v2");
    info.searchParams.set("aid", String(metadata.aid));
    info.searchParams.set("cid", String(cid));
    const tracks = (await json(info, signal)).data?.subtitle?.subtitles ?? [];
    const source = tracks.find((t) => /^(ja|jp)/i.test(t.lan ?? "")) ?? tracks.find((t) => !/^(?:ai-)?zh/i.test(t.lan ?? "")) ?? tracks[0];
    if (!source) return [];
    const primary = await trackRows(source, signal);
    const zh = tracks.find((t) => t !== source && /^(?:ai-)?zh/i.test(t.lan ?? ""));
    if (zh) {
      const timings = new Map((await trackRows(zh, signal).catch(() => [])).map((s) => [s.startMs + "-" + s.endMs, s.text]));
      for (const s of primary) s.chineseText = timings.get(s.startMs + "-" + s.endMs);
    }
    return primary;
  }

  // desktop/media.ts
  var catalogKey = "";
  var catalog = [];
  var catalogRequest;
  function requestCatalog(key) {
    if (key === catalogKey) return;
    catalogKey = key;
    catalog = [];
    catalogRequest?.abort();
    const controller = catalogRequest = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1e4);
    void biliLines(key, controller.signal).then((rows) => {
      if (catalogKey === key) catalog = rows;
    }).catch(() => {
    }).finally(() => clearTimeout(timeout));
  }
  var adapter;
  var generation = 0;
  var result = { run: "", state: "idle" };
  var timer = 0;
  var clearRange;
  dismissBilibiliLoginPrompts();
  var theater = true;
  var focusStyle = document.createElement("style");
  focusStyle.textContent = `
html[data-sg-screen] {background:black!important;overflow:hidden!important}
html[data-sg-screen] body * {visibility:hidden!important}
html[data-sg-screen] [data-sg-video] {visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;object-fit:contain!important;background:black!important;z-index:2147483647!important}
html[data-sg-screen] :has([data-sg-video]) {transform:none!important;contain:none!important;clip-path:none!important;overflow:visible!important}
html[data-sg-screen] .bili-mini-mask, html[data-sg-screen] .bili-mini-mask * {visibility:visible!important}
html[data-sg-screen] video::cue {color:transparent;background:transparent}`;
  document.head.append(focusStyle);
  function cancel(state = "idle") {
    generation++;
    clearRange?.();
    clearRange = void 0;
    clearInterval(timer);
    timer = 0;
    adapter?.cancelSeek();
    result = { ...result, state };
  }
  function currentKey() {
    if (location.protocol === "file:") return "demo:cafe";
    try {
      return resolveSource(location.href).videoKey;
    } catch {
      return "";
    }
  }
  function bind(key) {
    if (currentKey() !== key) {
      cancel("interrupted");
      adapter?.dispose();
      adapter = void 0;
      document.documentElement.removeAttribute("data-sg-screen");
      throw new Error("\u539F\u7AD9\u5DF2\u5207\u6362\u89C6\u9891\uFF0C\u8BF7\u91CD\u65B0\u5BFC\u5165\u5F53\u524D\u89C6\u9891\u94FE\u63A5\u3002");
    }
    const chosen = Array.from(document.querySelectorAll("video")).filter((v) => v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0).sort((a, b) => b.videoWidth * b.videoHeight - a.videoWidth * a.videoHeight)[0];
    if (adapter && (!adapter.valid || adapter.video !== chosen)) {
      cancel("interrupted");
      adapter.video.removeAttribute("data-sg-video");
      adapter.dispose();
      adapter = void 0;
    }
    if (chosen && !adapter) {
      const src = chosen.currentSrc;
      adapter = new VideoAdapter(chosen, key, [], () => chosen.isConnected && chosen.currentSrc === src && currentKey() === key);
      chosen.setAttribute("data-sg-video", "");
    }
    document.documentElement.toggleAttribute("data-sg-screen", Boolean(theater && adapter && !adapter.ad));
    return adapter;
  }
  async function command(c) {
    if (c.op === "site") theater = !theater;
    if (c.op === "range") theater = true;
    const a = bind(c.key);
    if (!a || a.ad) return { ready: false, site: !theater };
    const v = a.video;
    if (c.op === "seek") {
      if (!Number.isFinite(c.from)) throw new Error("\u65F6\u95F4\u65E0\u6548");
      cancel();
      await a.seek(Math.min(a.duration, Math.max(0, c.from)));
    } else if (c.op === "toggle") {
      cancel();
      if (v.paused) await a.play();
      else a.pause();
    } else if (c.op === "stop") {
      cancel();
      a.pause();
    } else if (c.op === "range") {
      const from = c.from, to = c.to;
      if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from || to > a.duration + 50) throw new Error("\u5BF9\u767D\u65F6\u95F4\u8D85\u51FA\u89C6\u9891\u8303\u56F4");
      cancel();
      const ticket = generation;
      await a.seek(from);
      if (ticket !== generation) throw new Error("\u5DF2\u5207\u6362\u7247\u6BB5");
      result = { run: c.run, state: "playing" };
      const onSeek = () => {
        if (ticket === generation && !a.seekingControlled) {
          a.pause();
          cancel("interrupted");
        }
      };
      let startedAt = performance.now();
      const end = () => {
        if (ticket !== generation) return;
        const position = a.position;
        if (!a.valid || a.ad) {
          a.pause();
          cancel("interrupted");
        } else if (!v.seeking && (position >= to - 15 && position <= from + (performance.now() - startedAt) * Math.max(1, v.playbackRate) + 400 || v.ended)) {
          a.pause();
          cancel("finished");
        } else if (v.paused && !v.seeking && !a.seekingControlled) {
          cancel("interrupted");
        }
      };
      await a.play();
      if (ticket === generation) {
        startedAt = performance.now();
        v.addEventListener("seeking", onSeek);
        clearRange = () => v.removeEventListener("seeking", onSeek);
        timer = window.setInterval(end, 20);
      }
    }
    let cues = [];
    if (c.tracks) {
      requestCatalog(c.key);
      const tracks = Array.from(v.textTracks).filter((t) => ["captions", "subtitles"].includes(t.kind));
      const track = tracks.find((t) => t.mode === "showing") ?? tracks.find((t) => t.mode === "hidden") ?? tracks[0];
      if (track) {
        if (track.mode === "disabled") track.mode = "hidden";
        cues = readSubtitleCues(track).slice(0, 5e3).map(({ startMs, endMs, text }) => ({ startMs, endMs, text }));
      }
    }
    return { ready: true, duration: a.duration, position: Math.round(a.position), paused: v.paused, title: document.title, language: Array.from(v.textTracks).find((t) => t.language)?.language ?? "", site: !theater, result, cues: cues?.length ? cues : c.tracks ? catalog : [] };
  }
  Object.assign(globalThis, { shenggeMedia: command });
})();
