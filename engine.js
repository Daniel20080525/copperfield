// 《塊肉餘生錄》2D 劇情遊戲引擎
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const stage = $("stage");
  const SAVE_KEY = "copperfield_save_v1";
  const PROG_KEY = "copperfield_progress_v1";

  // ---------- 畫面縮放（任何視窗大小都保持 16:9）
  function fit() {
    const s = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `translate(-50%,-50%) scale(${s})`;
  }
  window.addEventListener("resize", fit); fit();

  // ---------- 儲存（瀏覽器不允許時改用記憶體）
  const mem = {};
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return mem[k] || null; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  let progress = store.get(PROG_KEY) || { unlocked: 1, diary: {} };
  function saveProgress() { store.set(PROG_KEY, progress); }

  function toast(msg) { const t = $("toast"); t.textContent = msg; t.style.opacity = 1; clearTimeout(t._h); t._h = setTimeout(() => t.style.opacity = 0, 1600); }

  // ---------- 圖片（找不到就畫替代圖，遊戲仍可玩）
  const imgCache = {};
  function loadImg(src) {
    if (!imgCache[src]) imgCache[src] = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    return imgCache[src];
  }
  function placeholderChar(name, color) {
    const c = document.createElement("canvas"); c.width = 420; c.height = 660; const g = c.getContext("2d");
    g.fillStyle = color || "#5b3b20"; g.globalAlpha = .85;
    g.beginPath(); g.arc(210, 170, 95, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(60, 660); g.quadraticCurveTo(70, 300, 210, 290); g.quadraticCurveTo(350, 300, 360, 660); g.fill();
    g.globalAlpha = 1; g.fillStyle = "#fff"; g.font = "bold 40px serif"; g.textAlign = "center"; g.fillText(name, 210, 500);
    return c;
  }
  async function charImage(id, expr) {
    const def = CHARS[id] || { name: id, img: id };
    for (const e of [expr || "normal", "normal", "happy", "sad", "angry", "surprised", "scared"]) {
      const im = await loadImg(`art/char_${def.img}_${e}.webp`);
      if (im) { const x = im.cloneNode(); return x; }
    }
    return placeholderChar(def.name, def.color);
  }
  function placeholderBg(name) {
    const c = document.createElement("canvas"); c.width = 1280; c.height = 720; const g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, "#6e5a44"); gr.addColorStop(1, "#2a1e12");
    g.fillStyle = gr; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = "rgba(255,240,210,.35)"; g.font = "40px serif"; g.textAlign = "center"; g.fillText("〔" + (BG_NAMES[name] || name) + "〕", 640, 300);
    return c.toDataURL();
  }
  const BG_NAMES = window.BG_NAMES || {};

  // ---------- 音樂（程式即時合成，不需要音樂檔）
  let actx = null, master = null, musicNodes = [], musicTimer = null, curMusic = null, rainNoise = null;
  function audio() {
    if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = .55; master.connect(actx.destination); }
    if (actx.state === "suspended") actx.resume();
    return actx;
  }
  const MOODS = {
    warm:   { bpm: 72, root: 60, scale: [0,2,4,5,7,9,11], prog: [0,5,3,4], wave: "triangle", lead: "sine", vol: .16 },
    sea:    { bpm: 96, root: 62, scale: [0,2,4,5,7,9,11], prog: [0,4,5,3], wave: "triangle", lead: "triangle", vol: .15 },
    tense:  { bpm: 60, root: 57, scale: [0,2,3,5,7,8,10], prog: [0,5,3,6], wave: "sawtooth", lead: "sine", vol: .07 },
    sad:    { bpm: 54, root: 57, scale: [0,2,3,5,7,8,10], prog: [0,5,2,6], wave: "sine", lead: "triangle", vol: .16 },
    city:   { bpm: 108, root: 55, scale: [0,2,4,5,7,9,11], prog: [0,3,4,0], wave: "square", lead: "triangle", vol: .05 },
    hope:   { bpm: 80, root: 65, scale: [0,2,4,5,7,9,11], prog: [0,4,5,3], wave: "triangle", lead: "sine", vol: .16 },
    love:   { bpm: 66, root: 64, scale: [0,2,4,5,7,9,11], prog: [0,5,1,4], wave: "sine", lead: "sine", vol: .17 },
    storm:  { bpm: 50, root: 50, scale: [0,1,3,5,7,8,10], prog: [0,1,5,6], wave: "sawtooth", lead: "sawtooth", vol: .06 },
    comic:  { bpm: 120, root: 62, scale: [0,2,4,5,7,9,11], prog: [0,3,4,4], wave: "square", lead: "square", vol: .045 },
    finale: { bpm: 70, root: 60, scale: [0,2,4,5,7,9,11], prog: [0,4,5,3,0,5,3,4], wave: "triangle", lead: "sine", vol: .17 }
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function tone(freq, t, dur, type, vol, dest) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.08, dur * .3));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + dur + .05);
  }
  function stopMusic() { clearInterval(musicTimer); musicTimer = null; curMusic = null; }
  function playMusic(name) {
    if (name === curMusic) return;
    stopMusic(); if (!name || name === "stop" || !MOODS[name]) return;
    curMusic = name; const m = MOODS[name]; audio();
    const beat = 60 / m.bpm; let bar = 0; let next = actx.currentTime + .1;
    const deg = (d) => m.root + m.scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
    const schedule = () => {
      while (next < actx.currentTime + 1.2) {
        const d = m.prog[bar % m.prog.length];
        [0, 2, 4].forEach((k) => tone(mtof(deg(d + k) - 12), next, beat * 4, m.wave, m.vol * .55));
        tone(mtof(deg(d) - 24), next, beat * 4, "sine", m.vol * .8);
        for (let i = 0; i < 4; i++) {
          if (Math.random() < (name === "storm" ? .35 : .7)) {
            const step = [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)];
            tone(mtof(deg(d + step) + 12), next + i * beat, beat * (Math.random() < .3 ? 2 : 1), m.lead, m.vol * .7);
          }
        }
        next += beat * 4; bar++;
      }
    };
    schedule(); musicTimer = setInterval(schedule, 400);
  }
  function noiseBuffer() {
    const b = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b;
  }
  function sfx(name) {
    audio(); const t = actx.currentTime;
    if (name === "thunder") {
      const s = actx.createBufferSource(); s.buffer = noiseBuffer(); const f = actx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 300;
      const g = actx.createGain(); g.gain.setValueAtTime(.9, t); g.gain.exponentialRampToValueAtTime(.001, t + 2.5);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 2.6);
    } else if (name === "wave") {
      const s = actx.createBufferSource(); s.buffer = noiseBuffer(); const f = actx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 500;
      const g = actx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.35, t + 1); g.gain.linearRampToValueAtTime(0, t + 2.4);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 2.5);
    } else if (name === "door") { tone(110, t, .25, "square", .12); tone(82, t + .12, .3, "square", .1); }
    else if (name === "bell") { [0, .5, 1].forEach((d) => tone(880, t + d, 1.4, "sine", .12)); }
    else if (name === "slap") { tone(200, t, .12, "square", .25); }
    else if (name === "heart") { tone(60, t, .18, "sine", .5); tone(60, t + .28, .18, "sine", .4); }
  }
  function setRainSound(on) {
    if (on && !rainNoise) {
      audio(); const s = actx.createBufferSource(); s.buffer = noiseBuffer(); s.loop = true;
      const f = actx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 900; const g = actx.createGain(); g.gain.value = .12;
      s.connect(f); f.connect(g); g.connect(master); s.start(); rainNoise = s;
    } else if (!on && rainNoise) { rainNoise.stop(); rainNoise = null; }
  }

  // ---------- 雨
  const rc = $("rain").getContext("2d"); let rainOn = false; const drops = [];
  for (let i = 0; i < 260; i++) drops.push({ x: Math.random() * 1400, y: Math.random() * 720, v: 14 + Math.random() * 10 });
  (function rainLoop() {
    rc.clearRect(0, 0, 1280, 720);
    if (rainOn) { rc.strokeStyle = "rgba(200,215,235,.45)"; rc.lineWidth = 1.3; rc.beginPath();
      for (const d of drops) { rc.moveTo(d.x, d.y); rc.lineTo(d.x - 6, d.y + 18); d.y += d.v; d.x -= 3; if (d.y > 720) { d.y = -20; d.x = Math.random() * 1400; } }
      rc.stroke(); }
    requestAnimationFrame(rainLoop);
  })();

  // ---------- 狀態
  const S = { ch: 0, frames: [], bg: null, music: null, fx: "none", rain: false, chars: {}, log: [], auto: false, skip: false };
  let typing = null, waitingClick = false, inChoice = false, busy = false;

  async function setBg(name) {
    if (S.bg === name) return; S.bg = name;
    const im = await loadImg(`art/bg_${name}.jpg`);
    const url = im ? `url("art/bg_${name}.jpg")` : `url(${placeholderBg(name)})`;
    const b2 = $("bg2"); b2.style.backgroundImage = url; b2.style.opacity = 1;
    await sleep(S.skip ? 50 : 900);
    $("bg").style.backgroundImage = url; b2.style.transition = "none"; b2.style.opacity = 0; void b2.offsetWidth; b2.style.transition = "";
  }
  const FX = {
    none:  "transparent",
    sepia: "rgba(160,110,40,.28)",
    dark:  "rgba(0,0,0,.45)",
    night: "rgba(10,20,60,.42)",
    storm: "rgba(20,30,40,.5)",
    warm:  "rgba(255,170,80,.16)",
    cold:  "rgba(60,90,130,.25)"
  };
  function setFx(name) {
    if (name === "shake") { stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake"); return; }
    if (name === "flash") { const f = $("flash"); f.style.transition = "none"; f.style.opacity = .9; void f.offsetWidth; f.style.transition = "opacity .6s"; f.style.opacity = 0; return; }
    if (name === "rain") { rainOn = true; S.rain = true; setRainSound(true); return; }
    if (name === "norain") { rainOn = false; S.rain = false; setRainSound(false); return; }
    S.fx = name; $("tint").style.background = FX[name] || FX.none;
    $("bg").style.filter = name === "sepia" ? "sepia(.55)" : "none";
  }
  async function showChar(id, expr, pos) {
    let el = S.chars[id] && S.chars[id].el;
    if (!el) { el = document.createElement("div"); el.className = "char"; $("chars").appendChild(el); }
    el.className = "char pos-" + (pos || (S.chars[id] && S.chars[id].pos) || "center");
    const im = await charImage(id, expr); el.innerHTML = ""; el.appendChild(im);
    if ((pos || "") === "center" || el.classList.contains("pos-center")) { el.style.left = "50%"; el.style.transform = "translateX(-50%)"; }
    else { el.style.left = ""; el.style.transform = ""; }
    S.chars[id] = { el, expr: expr || "normal", pos: pos || (S.chars[id] && S.chars[id].pos) || "center" };
    requestAnimationFrame(() => el.classList.add("on"));
  }
  function hideChar(id) {
    const ids = id === "all" ? Object.keys(S.chars) : [id];
    for (const k of ids) { const c = S.chars[k]; if (!c) continue; c.el.classList.remove("on"); const el = c.el; setTimeout(() => el.remove(), 500); delete S.chars[k]; }
  }
  function focusSpeaker(id) { for (const k in S.chars) S.chars[k].el.classList.toggle("dim", !!id && k !== id); }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function typeText(text) {
    return new Promise((resolve) => {
      const el = $("text"); el.textContent = ""; let i = 0; $("next").style.visibility = "hidden";
      const speed = S.skip ? 0 : 28;
      const finish = () => { clearInterval(typing.h); el.textContent = text; typing = null; $("next").style.visibility = "visible"; resolve(); };
      typing = { finish };
      if (!speed) { finish(); return; }
      typing.h = setInterval(() => { i++; el.textContent = text.slice(0, i); if (i >= text.length) finish(); }, speed);
    });
  }
  function waitClick() {
    return new Promise((resolve) => {
      waitingClick = resolve;
      if (S.skip) setTimeout(() => { if (waitingClick === resolve) { waitingClick = null; resolve(); } }, 60);
      else if (S.auto) setTimeout(() => { if (waitingClick === resolve) { waitingClick = null; resolve(); } }, 1600 + $("text").textContent.length * 55);
    });
  }
  function advance() {
    if (inChoice) return;
    if (typing) { typing.finish(); return; }
    if (waitingClick) { const r = waitingClick; waitingClick = null; hush(); r(); }
  }
  $("box").addEventListener("click", advance);
  $("stage").addEventListener("click", (e) => { if (e.target.id === "tint" || e.target.id === "chars" || e.target.id === "flash" || e.target.id === "rain") advance(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); advance(); }
    if (e.key === "Control") { S.skip = true; $("bSkip").classList.add("on"); }
  });
  document.addEventListener("keyup", (e) => { if (e.key === "Control") { S.skip = false; $("bSkip").classList.remove("on"); } });

  // ---- 角色配音（用裝置內建的中文語音，每個角色不同音高、語速）
  const VOICE = (() => {
    const kid = ["david_child", "emily_child", "agnes_child", "boy"];
    const old = ["betsey", "gummidge", "mrsheep", "aunts", "mrssteerforth", "peggotty"];
    const fem = ["clara", "agnes", "dora", "emily", "rosa", "martha", "annie", "mrsmicawber", "jane"];
    const v = {};
    kid.forEach((k) => v[k] = { f: true, p: 1.55, r: 1.05 });
    old.forEach((k) => v[k] = { f: true, p: 1.0, r: .95 });
    fem.forEach((k) => v[k] = { f: true, p: 1.25, r: 1.0 });
    Object.assign(v, {
      david_teen: { f: false, p: 1.2, r: 1.05 }, david: { f: false, p: 1.0, r: 1.0 }, steerforth: { f: false, p: 1.05, r: 1.05 },
      traddles: { f: false, p: 1.15, r: 1.1 }, micawber: { f: false, p: .85, r: .95 }, murdstone: { f: false, p: .65, r: .85 },
      creakle: { f: false, p: .6, r: .85 }, uriah: { f: false, p: .9, r: .8 }, danpeg: { f: false, p: .75, r: .9 },
      ham: { f: false, p: .9, r: .95 }, barkis: { f: false, p: .7, r: .85 }, dick: { f: false, p: 1.1, r: 1.0 },
      wickfield: { f: false, p: .8, r: .85 }, strong: { f: false, p: .85, r: .85 }, spenlow: { f: false, p: .85, r: .95 },
      mell: { f: false, p: .9, r: .9 }, littimer: { f: false, p: .8, r: .85 }, man: { f: false, p: .8, r: .95 }
    });
    return v;
  })();
  let voiceOn = (() => { try { return localStorage.getItem("cf_voice") !== "0"; } catch (e) { return true; } })();
  let zhVoices = null;
  function pickVoices() {
    if (!window.speechSynthesis) return null;
    const all = speechSynthesis.getVoices().filter((v) => /zh|cmn|Chinese/i.test(v.lang + v.name));
    if (!all.length) return null;
    const tw = all.filter((v) => /TW|HK|Hant/i.test(v.lang + v.name));
    const pool = tw.length ? tw : all;
    const male = pool.find((v) => /Zhiwei|Yunjhe|Kangkang|Yunxi|male|男/i.test(v.name) && !/female/i.test(v.name));
    const fem = pool.find((v) => /Hanhan|Yating|HsiaoChen|HsiaoYu|Huihui|Xiaoxiao|female|女/i.test(v.name)) || pool[0];
    return { m: male || fem, f: fem };
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => { zhVoices = pickVoices(); };
  function speak(id, text) {
    if (!voiceOn || S.skip || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      if (!zhVoices) zhVoices = pickVoices();
      const u = new SpeechSynthesisUtterance(text.replace(/[（(][^）)]*[）)]/g, ""));
      const cfg = id ? (VOICE[id] || { f: false, p: 1, r: 1 }) : { f: true, p: .95, r: 1.0 };
      if (zhVoices) u.voice = cfg.f ? zhVoices.f : zhVoices.m;
      u.lang = (u.voice && u.voice.lang) || "zh-TW";
      // 只有一個語音的裝置：用音高把男女分開
      const same = !zhVoices || zhVoices.f === zhVoices.m;
      u.pitch = Math.max(0, Math.min(2, cfg.p * (same && !cfg.f ? .8 : 1)));
      u.rate = cfg.r; u.volume = .95;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function hush() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) {} }

  async function say(id, text, expr) {
    const box = $("box"), nm = $("name");
    if (id) {
      box.classList.remove("narr"); const def = CHARS[id] || { name: id };
      nm.textContent = def.name; nm.style.background = def.color || "#5b3b20"; nm.style.display = "block";
      if (expr && S.chars[id] && S.chars[id].expr !== expr) await showChar(id, expr, S.chars[id].pos);
      focusSpeaker(id);
    } else { box.classList.add("narr"); nm.style.display = "none"; focusSpeaker(null); }
    S.log.push({ who: id ? (CHARS[id] || {}).name : "", text }); if (S.log.length > 300) S.log.shift();
    speak(id, text);
    await typeText(text); await waitClick();
  }
  function choose(options) {
    return new Promise((resolve) => {
      inChoice = true; const box = $("choices"); box.innerHTML = ""; box.style.display = "flex";
      options.forEach((o) => { const b = document.createElement("div"); b.className = "choice"; b.textContent = o.text;
        b.onclick = (e) => { e.stopPropagation(); box.style.display = "none"; inChoice = false; S.log.push({ who: "（選擇）", text: o.text }); resolve(o); };
        box.appendChild(b); });
    });
  }
  async function banner(t1, t2, t3, hold) {
    const b = $("banner"); b.querySelector(".t1").textContent = t1 || ""; b.querySelector(".t2").textContent = t2 || ""; b.querySelector(".t3").textContent = t3 || "";
    b.style.opacity = 1; b.style.pointerEvents = "auto";
    await sleep(S.skip ? 300 : 1300);
    if (!S.skip) { await new Promise((r) => { const h = () => { b.removeEventListener("click", h); r(); }; b.addEventListener("click", h); setTimeout(h, hold || 4200); }); }
    b.style.opacity = 0; b.style.pointerEvents = "none"; await sleep(800);
  }

  // ---------- 執行劇本
  async function setCg(name) {
    const el = $("cg");
    if (!name) { S.cg = null; el.style.opacity = 0; return; }
    S.cg = name; hideChar("all");
    const im = await loadImg(`art/cg_${name}.jpg`);
    el.style.backgroundImage = im ? `url("art/cg_${name}.jpg")` : `url(${placeholderBg(name)})`;
    el.style.opacity = 1; await sleep(S.skip ? 50 : 1000);
  }
  async function runNested(list) {
    const frames = [{ list, i: 0 }];
    while (frames.length) {
      const f = frames[frames.length - 1];
      if (f.i >= f.list.length) { frames.pop(); continue; }
      await exec(f.list[f.i++], frames);
    }
  }
  async function explore(ex) {
    if (ex.bg) await setBg(ex.bg);
    const layer = $("explore"); const seen = new Set();
    const need = ex.need === undefined ? ex.spots.length : ex.need;
    $("box").style.opacity = 0;
    while (true) {
      layer.querySelectorAll(".spot").forEach((n) => n.remove());
      $("exPrompt").textContent = ex.prompt || "四處看看吧（點擊發光的地方）";
      ex.spots.forEach((sp, k) => {
        const d = document.createElement("div"); d.className = "spot" + (seen.has(k) ? " seen" : "");
        d.style.left = sp.x + "px"; d.style.top = sp.y + "px"; d.innerHTML = `<span>${sp.label}</span>`; d.dataset.k = k;
        layer.appendChild(d);
      });
      const done = $("exDone"); done.style.display = seen.size >= need ? "block" : "none";
      layer.style.display = "block";
      if (S.skip) { layer.style.display = "none"; $("box").style.opacity = 1; return; }
      const pick = await new Promise((res) => {
        layer.onclick = (e) => { e.stopPropagation(); const t = e.target.closest(".spot"); if (t) res(+t.dataset.k); else if (e.target === done) res(-1); };
      });
      layer.style.display = "none"; $("box").style.opacity = 1;
      if (pick < 0) return;
      seen.add(pick); await runNested(ex.spots[pick].then || []);
      $("box").style.opacity = 0;
    }
  }
  // 動作互動：click 點擊目標、hold 按住、mash 連續點擊
  function act(a) {
    return new Promise((resolve) => {
      if (S.skip) { resolve(); return; }
      const L = $("act"), T = $("actTarget"), ring = T.querySelector(".ring"), bar = $("actBar"), fill = bar.firstElementChild;
      $("actPrompt").textContent = a.prompt || "";
      T.style.left = (a.x || 640) + "px"; T.style.top = (a.y || 330) + "px"; T.querySelector("span").textContent = a.label || "";
      ring.style.strokeDashoffset = 327; fill.style.width = 0; bar.style.display = a.type === "mash" ? "block" : "none";
      T.classList.toggle("pulse", a.type !== "hold"); T.dataset.hint = a.type === "hold" ? "按住" : a.type === "mash" ? "連點" : "點我";
      $("box").style.opacity = 0; L.style.display = "block";
      const done = () => { L.style.display = "none"; $("box").style.opacity = 1; L.onmousedown = L.onmouseup = L.onmouseleave = L.onclick = null; L.ontouchstart = L.ontouchend = null; clearInterval(h); if (a.sfx) sfx(a.sfx); resolve(); };
      let h = null, p = 0;
      const near = (e) => { const r = stage.getBoundingClientRect(), k = r.width / 1280; const x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k; return Math.hypot(x - (a.x || 640), y - (a.y || 330)) < 110; };
      if (a.type === "hold") {
        const secs = a.secs || 2; let down = false;
        L.onmousedown = (e) => { if (near(e)) down = true; }; L.onmouseup = L.onmouseleave = () => { down = false; };
        L.ontouchstart = () => { down = true; }; L.ontouchend = () => { down = false; };
        h = setInterval(() => { p = Math.max(0, Math.min(1, p + (down ? .05 / secs : -.02))); ring.style.strokeDashoffset = 327 * (1 - p); if (p >= 1) done(); }, 50);
      } else if (a.type === "mash") {
        const n = a.times || 10;
        L.onclick = (e) => { e.stopPropagation(); p++; fill.style.width = (100 * p / n) + "%"; ring.style.strokeDashoffset = 327 * (1 - p / n); if (a.tick) sfx(a.tick); if (p >= n) done(); };
      } else {
        L.onclick = (e) => { e.stopPropagation(); if (near(e)) done(); };
      }
    });
  }
  async function exec(c, frames) {
    frames = frames || S.frames;
    if (c.act) { await act(c.act); }
    if (c.cg !== undefined) await setCg(c.cg);
    if (c.explore) { await explore(c.explore); return; }
    if (c.game) { $("box").style.opacity = 0; S.lastGame = await window.MINI[c.game]({ sleep, sfx, playMusic, skip: S.skip, $ }); $("box").style.opacity = 1; if (S.music) { const m = S.music; curMusic = null; playMusic(m); } }
    if (c.bg) await setBg(c.bg);
    if (c.music) { S.music = c.music; playMusic(c.music); }
    if (c.sfx) sfx(c.sfx);
    if (c.fx) [].concat(c.fx).forEach(setFx);
    if (c.hide) [].concat(c.hide).forEach(hideChar);
    if (c.show) await showChar(c.show, c.expr, c.pos);
    if (c.wait) await sleep(S.skip ? 30 : c.wait);
    if (c.say) await say(c.say, c.text, c.expr2 || (c.show ? null : c.expr));
    if (c.narr) await say(null, c.narr);
    if (c.diary) { const ch = STORY.chapters[S.ch]; progress.diary[ch.id] = c.diary; saveProgress(); toast("回憶日記已更新"); }
    if (c.card) await banner(c.card[0], c.card[1], c.card[2], 5000);
    if (c.choice) {
      $("box").classList.add("narr"); $("name").style.display = "none";
      const pr = c.prompt || (c.choice[0] && c.choice[0].prompt); $("text").textContent = pr || "（你要怎麼做？）";
      const o = await choose(c.choice);
      if (o.then) frames.push({ list: o.then, i: 0 });
    }
  }
  async function runChapter(idx, startAt) {
    if (busy) return; busy = true;
    S.ch = idx; const ch = STORY.chapters[idx];
    if (idx + 1 > progress.unlocked) { progress.unlocked = idx + 1; saveProgress(); }
    S.frames = [{ list: ch.script, i: startAt || 0 }];
    if (!startAt) { setCg(null); hideChar("all"); $("text").textContent = ""; await banner(`第 ${idx + 1} 章`, ch.title, ch.quote); }
    while (S.frames.length) {
      const f = S.frames[S.frames.length - 1];
      if (f.i >= f.list.length) { S.frames.pop(); continue; }
      const cmd = f.list[f.i++];
      await exec(cmd);
    }
    busy = false;
    if (idx + 1 < STORY.chapters.length) {
      progress.unlocked = Math.max(progress.unlocked, idx + 2); saveProgress(); autosave(idx + 1, 0);
      runChapter(idx + 1, 0);
    } else { await ending(); }
  }
  async function ending() {
    hideChar("all"); setFx("norain"); playMusic("finale");
    await banner("終", "塊肉餘生錄", "感謝遊玩。改編自查爾斯・狄更斯《塊肉餘生錄》（David Copperfield, 1850）。", 9000);
    if (EMBED) return; openDiary(); showTitle();
  }

  // ---------- 存檔 / 讀檔
  function snapshot(ch, i) {
    return { ch, i, bg: S.bg, cg: S.cg, music: S.music, fx: S.fx, rain: S.rain,
      chars: Object.fromEntries(Object.entries(S.chars).map(([k, v]) => [k, { expr: v.expr, pos: v.pos }])) };
  }
  function autosave(ch, i) { store.set(SAVE_KEY, snapshot(ch, i)); }
  function manualSave() {
    const top = S.frames[0]; if (!top) return;
    store.set(SAVE_KEY, snapshot(S.ch, Math.max(0, top.i - 1))); toast("已存檔");
  }
  async function loadSave() {
    const s = store.get(SAVE_KEY); if (!s) { toast("沒有存檔，從頭開始"); return newGame(); }
    hideTitle(); hideChar("all"); S.bg = null;
    if (s.bg) await setBg(s.bg); if (s.music) { S.music = s.music; playMusic(s.music); }
    setFx(s.fx || "none"); setFx(s.rain ? "rain" : "norain");
    if (s.cg) await setCg(s.cg);
    for (const [k, v] of Object.entries(s.chars || {})) await showChar(k, v.expr, v.pos);
    runChapter(s.ch, s.i);
  }

  // ---------- 介面
  function showTitle() { $("title").style.display = "flex"; playMusic("warm"); }
  function hideTitle() { $("title").style.display = "none"; }
  function newGame() { audio(); hideTitle(); S.log = []; runChapter(0, 0); }
  function openPanel(id) { $(id).style.display = "block"; }
  function closePanels() { document.querySelectorAll(".panel").forEach((p) => p.style.display = "none"); }
  document.querySelectorAll(".panel .close").forEach((b) => b.onclick = (e) => { e.stopPropagation(); closePanels(); });
  function openLog() {
    $("logList").innerHTML = S.log.slice(-120).map((l) => `<div class="log-item">${l.who ? `<b>${l.who}</b>` : ""}${escapeHtml(l.text)}</div>`).join("") || "<p>還沒有對話。</p>";
    openPanel("logPanel"); $("logPanel").scrollTop = 1e9;
  }
  function openDiary() {
    $("diaryList").innerHTML = STORY.chapters.map((c, i) => progress.diary[c.id]
      ? `<div class="diary"><div class="d">第 ${i + 1} 章・${c.title}</div>${escapeHtml(progress.diary[c.id])}</div>` : "").join("")
      || "<p>完成章節後，大衛會在這裡寫下回憶。</p>";
    openPanel("diaryPanel");
  }
  function openChapters() {
    $("chapList").innerHTML = "";
    STORY.chapters.forEach((c, i) => {
      const d = document.createElement("div"); const locked = i + 1 > progress.unlocked;
      d.className = "chap" + (locked ? " locked" : "");
      d.innerHTML = `<div class="n">第 ${i + 1} 章</div><div class="t">${locked ? "？？？" : c.title}</div>`;
      if (!locked) d.onclick = () => { closePanels(); audio(); hideTitle(); S.bg = null; runChapter(i, 0); };
      $("chapList").appendChild(d);
    });
    openPanel("chapPanel");
  }
  const escapeHtml = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const stop = (fn) => (e) => { e.stopPropagation(); fn(); };
  $("tNew").onclick = stop(newGame);
  $("tLoad").onclick = stop(() => { audio(); loadSave(); });
  $("tChap").onclick = stop(openChapters);
  $("tDiary").onclick = stop(openDiary);
  $("tFull").onclick = stop(async () => {
    try { const d = document.documentElement; await (d.requestFullscreen ? d.requestFullscreen() : d.webkitRequestFullscreen()); } catch (e) { toast("這個瀏覽器不支援全螢幕"); }
    try { await screen.orientation.lock("landscape"); } catch (e) {}
    setTimeout(fit, 300);
  });
  document.addEventListener("fullscreenchange", () => setTimeout(fit, 200));
  $("bAuto").onclick = stop(() => { S.auto = !S.auto; $("bAuto").classList.toggle("on", S.auto); if (S.auto && waitingClick && !typing) advance(); });
  $("bSkip").onclick = stop(() => { S.skip = !S.skip; $("bSkip").classList.toggle("on", S.skip); if (S.skip) advance(); });
  $("bLog").onclick = stop(openLog);
  const vBtn = $("bVoice"); if (vBtn) { vBtn.classList.toggle("on", voiceOn);
    vBtn.onclick = stop(() => { voiceOn = !voiceOn; vBtn.classList.toggle("on", voiceOn); try { localStorage.setItem("cf_voice", voiceOn ? "1" : "0"); } catch (e) {} if (!voiceOn) hush(); }); }
  $("bDiary").onclick = stop(openDiary);
  $("bSave").onclick = stop(manualSave);
  $("bTitle").onclick = stop(() => { manualSave(); location.reload(); });
  // 手機：點畫面空白處也能前進
  stage.addEventListener("touchend", (e) => { const id = e.target.id; if (["tint","chars","flash","rain","bg","bg2","cg"].includes(id)) { e.preventDefault(); advance(); } }, { passive: false });
  ["menu", "choices", "title", "mini", "act", "explore"].forEach((id) => $(id).addEventListener("click", (e) => e.stopPropagation()));

  // ---------- 3D 版嵌入模式：由 3D 世界呼叫，只播放某章的一段劇情
  const EMBED = /[?&]embed=1/.test(location.search);
  async function playSegment(idx, from, to, showBanner) {
    if (busy) return; busy = true;
    S.ch = idx; const ch = STORY.chapters[idx];
    if (idx + 1 > progress.unlocked) { progress.unlocked = idx + 1; saveProgress(); }
    setCg(null); hideChar("all"); $("text").textContent = "";
    if (showBanner) await banner(`第 ${idx + 1} 章`, ch.title, ch.quote);
    S.frames = [{ list: ch.script.slice(from, to), i: 0 }];
    while (S.frames.length) {
      const f = S.frames[S.frames.length - 1];
      if (f.i >= f.list.length) { S.frames.pop(); continue; }
      await exec(f.list[f.i++]);
    }
    busy = false; setCg(null); hideChar("all");
    stopMusic(); S.music = null;
  }
  // 預先載入第一章需要的圖
  document.title = "塊肉餘生錄";
  if (EMBED) {
    document.body.classList.add("embed"); hideTitle();
    $("bTitle").style.display = "none";
    window.addEventListener("message", async (e) => {
      const m = e.data || {};
      if (m.type === "ping") { parent.postMessage({ type: "ready" }, "*"); return; }
      if (m.type === "play") {
        audio();
        await playSegment(m.ch, m.from, m.to, m.banner);
        parent.postMessage({ type: "done", ch: m.ch, from: m.from, diary: progress.diary }, "*");
      } else if (m.type === "ending") { await ending(); parent.postMessage({ type: "done", ending: true }, "*"); }
    });
    parent.postMessage({ type: "ready" }, "*");
  } else showTitle();
  window.__game = { S, runChapter, progress, playSegment };
})();
