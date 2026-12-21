// 《塊肉餘生錄》3D 版：主程式
import * as THREE from "three";
import { World, mat, windowGlow } from "./kit.js";
import { Person } from "./people.js";
import { createStory3D } from "./story3d.js";
import { makeSky, skyWeather, makeDistance, scatterGrass, addSmoke, spawnWalkers, makeBirds } from "./scenery.js";
import { BEATS, heroFor, MAP_NAMES } from "./beats.js";
import { MAPS } from "./maps.js";
import { ITEMS, QUESTS } from "./items.js";

const $ = (id) => document.getElementById(id);
const SAVE = "cf3d_save_v1";
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const isTouch = matchMedia("(pointer:coarse)").matches || "ontouchstart" in window;

// ---------- 畫面
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.6 : 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$("view").appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 400);
const hemi = new THREE.HemisphereLight(0xcfe0f0, 0x5a4a38, 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 2048 : 4096, isTouch ? 2048 : 4096); sun.shadow.radius = 3;
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun); scene.add(sun.target);
scene.fog = new THREE.Fog(0xcfd8e0, 40, 160);
// 天空（雲、太陽光暈、星星）＋遠山樹林＋飛鳥
const sky = makeSky(scene);
const distance = makeDistance(scene);
const birds = makeBirds(scene);
// 手機轉向時，iPhone 的 innerWidth 會晚一點才更新：多種事件都聽，主迴圈裡也再檢查
let lastW = 0, lastH = 0;
function viewSize() { const vv = window.visualViewport; return [Math.round(vv ? vv.width : innerWidth), Math.round(vv ? vv.height : innerHeight)]; }
function resize() { const [w, h] = viewSize(); if (w === lastW && h === lastH) return; lastW = w; lastH = h; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener("resize", resize); addEventListener("orientationchange", () => { [100, 300, 700].forEach((t) => setTimeout(resize, t)); });
window.visualViewport?.addEventListener("resize", resize); document.addEventListener("fullscreenchange", () => setTimeout(resize, 200));
resize();

// ---------- 時間與天氣
const SKY = {
  day: { sky: 0x7fb0dc, fog: 0xc8d8e2, sun: 0xfff2dc, si: 2.7, hemi: 1.15, el: 0.9, exp: 1.05, lamps: false },
  dusk: { sky: 0xd99a6a, fog: 0xc08a6a, sun: 0xffa060, si: 1.6, hemi: 0.7, el: 0.25, exp: 1.0, lamps: true },
  morning: { sky: 0xa8c4e0, fog: 0xe6d8cc, sun: 0xffd2a0, si: 2.0, hemi: 0.9, el: 0.35, exp: 1.05, lamps: false },
  night: { sky: 0x101826, fog: 0x141c28, sun: 0x8aa0d0, si: 0.35, hemi: 0.25, el: 0.7, exp: 1.25, lamps: true },
};
let weather = "clear", rainPts = null, flashT = 0, nextBolt = 5;
let timeOverride = null, lastTime = ["day", "clear"];
const TIME_NAMES = [[null, "🕰 自動"], ["morning", "🌅 清晨"], ["day", "☀️ 白天"], ["dusk", "🌇 黃昏"], ["night", "🌙 夜晚"]];
function setTime(time = "day", w = "clear") {
  lastTime = [time, w]; if (timeOverride) time = timeOverride;
  const s = SKY[time] || SKY.day; weather = w;
  let skyC = new THREE.Color(s.sky), fog = new THREE.Color(s.fog), si = s.si;
  if (w === "rain" || w === "storm" || w === "fog") { skyC.lerp(new THREE.Color(0x6a7078), .6); fog.lerp(new THREE.Color(0x707880), .6); si *= w === "fog" ? .45 : .35; }
  if (w === "snow") { skyC.lerp(new THREE.Color(0xc8d0dc), .4); fog.lerp(new THREE.Color(0xdde4ec), .5); }
  scene.background = skyC; scene.fog.color = fog;
  skyWeather(sky, time, w, skyC.clone().multiplyScalar(time === "night" ? .5 : .72), fog, new THREE.Color(s.sun));
  birds.visible = time === "day" && w === "clear";
  scene.fog.near = w === "fog" ? 4 : w === "storm" ? 8 : w === "rain" ? 20 : 40;
  scene.fog.far = w === "fog" ? 45 : w === "storm" ? 70 : w === "rain" ? 110 : 170;
  sun.color.set(s.sun); sun.intensity = si; hemi.intensity = s.hemi * (w === "clear" ? 1 : .8);
  sun.userData.el = s.el; renderer.toneMappingExposure = s.exp;
  windowGlow(time === "night" ? 1.4 : time === "dusk" ? .9 : (w === "rain" || w === "storm" || w === "fog") ? .5 : .12);
  if (rainPts) { scene.remove(rainPts); rainPts = null; }
  if (w === "rain" || w === "storm" || w === "snow") {
    const n = w === "storm" ? 9000 : w === "snow" ? 3000 : 5000; const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 60; p[i * 3 + 1] = Math.random() * 25; p[i * 3 + 2] = (Math.random() - .5) * 60; }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    rainPts = new THREE.Points(g, new THREE.PointsMaterial({ color: w === "snow" ? 0xffffff : 0xaabbcc, size: w === "snow" ? .12 : .06, transparent: true, opacity: w === "snow" ? .9 : .6, depthWrite: false }));
    rainPts.userData.kind = w; scene.add(rainPts);
  }
  if (world) world.root.traverse((o) => { if (o.isPointLight && o.userData.lamp) o.visible = s.lamps; });
  ambient.set(w, MAPS[curMap]?.sound);
}

// ---------- 環境音（程式合成：海浪、雨、風、鳥）
const ambient = (() => {
  let ctx = null, nodes = [];
  function noiseBuf() { const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } return b; }
  function src(gain, freq, lfo = 0) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain; s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
    if (lfo) { const o = ctx.createOscillator(); o.frequency.value = lfo; const og = ctx.createGain(); og.gain.value = gain * .8; o.connect(og); og.connect(g.gain); o.start(); nodes.push(o); }
    nodes.push(s); return s;
  }
  return {
    unlock() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (ctx && ctx.state === "suspended") ctx.resume(); },
    set(w, kind) {
      if (!ctx) return; nodes.forEach((n) => { try { n.stop(); } catch (e) {} }); nodes = [];
      if (kind === "sea") src(w === "storm" ? .5 : .18, w === "storm" ? 900 : 500, .12);
      if (w === "rain") src(.12, 4000); if (w === "storm") { src(.3, 5000); src(.25, 300, .3); }
      if (kind === "wind" || w === "snow") src(.08, 600, .08);
      if (kind === "town") src(.05, 1200);
      if (kind === "room") src(.025, 400);
    },
    thunder() { if (!ctx) return; const s = ctx.createBufferSource(); s.buffer = noiseBuf(); const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 180; const g = ctx.createGain(); g.gain.setValueAtTime(.9, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + 3); s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(); s.stop(ctx.currentTime + 3); },
    chime() { if (!ctx) return; const o = ctx.createOscillator(); o.type = "sine"; o.frequency.setValueAtTime(880, ctx.currentTime); o.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + .15); const g = ctx.createGain(); g.gain.setValueAtTime(.15, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + .8); o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + .8); },
  };
})();

// ---------- 遊戲狀態
let world = null, curMap = null, hero = null, heroId = null, npcs = {}, beatIdx = 0, inStory = false, paused = true;
const save = store.get(SAVE) || { beat: 0, items: [] };
const player = { x: 0, z: 0, ry: 0, vx: 0, vz: 0 };
const camS = { yaw: 0, pitch: 0.32, dist: 5.2, tdist: 5.2 };
const marker = new THREE.Group(); scene.add(marker);
{
  const ring = new THREE.Mesh(new THREE.RingGeometry(.7, .85, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = .05; marker.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, 7, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 3.5; marker.add(beam); marker.userData = { ring, beam };
}

// ---------- 載入地圖
async function loadMap(id) {
  if (curMap === id && world) return;
  if (world) { world.dispose(); }
  for (const k in npcs) delete npcs[k];
  world = new World(scene); curMap = id;
  const def = MAPS[id] || MAPS._fallback(id);
  def.build(world);
  // 白天也要讓路燈有開關資訊
  world.root.traverse((o) => { if (o.isPointLight && o.parent && o.position.y > 3) o.userData.lamp = true; });
  // 畫面升級：草叢野花、炊煙、路人、遠景
  try {
    scatterGrass(world);
    const chs = []; world.root.traverse((o) => { if (o.userData && o.userData.chimney) chs.push(o); });
    for (const c of chs) addSmoke(world, c.parent, c.position.x, c.position.y + c.userData.chimney, c.position.z);
    spawnWalkers(world, id, blockedAt);
    distance.visible = !["yarmouth", "dock"].includes(id);
    distance.userData.town.visible = ["londonst", "warehouse", "canterbury", "davidhome", "spenlow"].includes(id);
  } catch (e) { console.warn("scenery", e); }
  if (hero) world.root.add(hero.root);
}
function spawnAt(spotName) {
  const sp = world.spots[spotName] || world.spots.spawn || { x: 0, z: 0, ry: 0 };
  player.x = sp.x; player.z = sp.z; player.ry = sp.ry || 0; camS.yaw = player.ry + Math.PI;
}
function setHero(id) {
  if (heroId === id && hero) return;
  if (hero) hero.root.parent?.remove(hero.root);
  hero = new Person(id); heroId = id; world?.root.add(hero.root);
}
function placeCast(beat) {
  for (const k in npcs) { npcs[k].root.parent?.remove(npcs[k].root); delete npcs[k]; }
  const sp = world.spots[beat.at] || world.spots.spawn;
  const ids = [beat.npc, ...(beat.cast || [])].filter(Boolean);
  const NAMES = window.CHARS || {};
  ids.forEach((id, i) => {
    const p = new Person(id, (NAMES[id]?.name) || "");
    const a = (sp.ry || 0) + (i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.5 + Math.floor((i - 1) / 2) * .45));
    const r = i === 0 ? 0 : 1.4 + .25 * i;
    const o = world.spots[beat.at + "_" + id];
    let px = o ? o.x : sp.x + Math.sin(a) * r * (sp.r || 1), pz = o ? o.z : sp.z + Math.cos(a) * r * (sp.r || 1);
    [px, pz] = collide(px, pz, .3);
    p.root.position.set(px, 0, pz);
    p.root.rotation.y = (sp.ry || 0) + Math.PI;
    world.root.add(p.root); npcs[id] = p;
  });
  // 地圖自帶的路人
  (world.extras || []).forEach(([id, x, z, ry]) => { if (npcs[id]) return; const p = new Person(id); p.root.position.set(x, 0, z); p.root.rotation.y = ry || 0; world.root.add(p.root); npcs["_" + id + x] = p; });
}
const needMissing = (b) => !!(b && b.need && !save.items.includes(b.need));
function questFor(b) { return world.quests.find((q) => q.id === b.need); }
function refreshObj() {
  const b = BEATS[beatIdx]; if (!b) return;
  if (needMissing(b)) { const q = questFor(b); $("objT").innerHTML = `<span class="need">先找到：${q ? q.label : "關鍵物品"}</span><div class="hintline">${b.needHint || ""}</div>`; }
  else $("objT").textContent = b.obj;
}
function targetPos(beat) {
  if (needMissing(beat)) { const q = questFor(beat); if (q) return { x: q.x, z: q.z }; }
  if (beat.npc && npcs[beat.npc]) { const p = npcs[beat.npc].root.position; return { x: p.x, z: p.z }; }
  const sp = world.spots[beat.at] || world.spots.spawn; return { x: sp.x, z: sp.z };
}

// ---------- 劇情（呼叫 2D 引擎）
const frame = $("story");
let storyReady = false, storyResolve = null;
addEventListener("message", (e) => {
  const m = e.data || {};
  if (m.type === "ready") storyReady = true;
  if (m.type === "done" && storyResolve) { const r = storyResolve; storyResolve = null; r(m); }
});
function waitReady() { return new Promise((res) => { const t = setInterval(() => { if (storyReady) { clearInterval(t); res(); } else { try { frame.contentWindow.postMessage({ type: "ping" }, "*"); } catch (e) {} } }, 150); }); }
const NOSTORY = /nostory=1/.test(location.search);
let cine = null; const cineLook = new THREE.Vector3(), camTarget = new THREE.Vector3();
function setCine(pos, look) {
  const far = !cine || (pos && camera.position.distanceTo(pos) > 2.5);
  cine = pos ? { pos: pos.clone(), look: look.clone(), snap: far } : null;
  const show = !cine; for (const k in npcs) if (npcs[k].tag) npcs[k].tag.visible = show; if (hero?.tag) hero.tag.visible = show;
}
function getActor(id) {
  if (!id) return null;
  if (id === heroId) return hero;
  if (npcs[id]) return npcs[id];
  // 劇本裡出現、但這個場景還沒放的人：放在主角前方
  const p = new Person(id, (window.CHARS?.[id]?.name) || "");
  const a = player.ry + (Object.keys(npcs).length % 2 ? .6 : -.6);
  let [px, pz] = collide(player.x + Math.sin(a) * 1.8, player.z + Math.cos(a) * 1.8, .3);
  p.root.position.set(px, 0, pz); p.root.rotation.y = Math.atan2(player.x - px, player.z - pz);
  world.root.add(p.root); npcs[id] = p; return p;
}
async function miniGame(ch, idx) { // 小遊戲：借用 2D 版
  $("story").style.display = "block"; await waitReady();
  const done = new Promise((res) => (storyResolve = res));
  frame.contentWindow.postMessage({ type: "play", ch, from: idx, to: idx + 1, banner: false }, "*");
  await done; $("story").style.display = "none";
}
const s3api = { setCine, getActor, heroActor: () => hero, heroId: () => heroId, game: miniGame, sfx: () => {}, clear: clearDist };
const story3d = createStory3D(s3api);
// 鏡頭能退多遠不撞到東西（牆、家具都算，人和草不算）
function clearDist(from, dir, far) {
  const r = new THREE.Raycaster(from, dir, 0, far); const objs = [];
  world.root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.visible) objs.push(o); });
  const h = r.intersectObjects(objs, false); return h.length ? h[0].distance : far;
}
// 頭上的小箭頭：可以互動的人/物，和劇情裡正在說話的人
const ARROWS = []; const arrowGeo = new THREE.ConeGeometry(.11, .24, 4); arrowGeo.rotateX(Math.PI);
const arrowMat = new THREE.MeshBasicMaterial({ color: 0xffd25a, depthTest: false, transparent: true, opacity: .95 });
function arrowsAt(list) {
  while (ARROWS.length < list.length) { const m = new THREE.Mesh(arrowGeo, arrowMat); m.renderOrder = 999; scene.add(m); ARROWS.push(m); }
  ARROWS.forEach((m, i) => { const p = list[i]; m.visible = !!p; if (p) { m.position.set(p.x, p.y + Math.sin(T * 3 + i) * .06, p.z); m.rotation.y = T * 1.5; } });
}
async function playBeat(beat) {
  if (NOSTORY) return;
  inStory = true; ambient.unlock();
  // 劇情開始前，讓主角面對這段劇情的人
  const first = BEATS.findIndex((b) => b.ch === beat.ch) === BEATS.indexOf(beat);
  if (first) banner(`第 ${beat.ch + 1} 章`, window.STORY?.chapters[beat.ch]?.title || "");
  try { await story3d.play(beat); } catch (e) { console.error(e); } finally { inStory = false; setCine(null); }
}
function fade(v, ms = 600) { const f = $("fade"); f.style.transition = `opacity ${ms}ms`; f.style.opacity = v; return new Promise((r) => setTimeout(r, ms + 30)); }
function banner(title, sub) { const b = $("loc"); $("locT").textContent = title; $("locS").textContent = sub || ""; b.classList.remove("show"); void b.offsetWidth; b.classList.add("show"); }

// ---------- 進行到某節點
async function goBeat(i, fromLoad = false) {
  beatIdx = i; save.beat = i; store.set(SAVE, save);
  if (i >= BEATS.length) return finale();
  const b = BEATS[i];
  const mapChanged = curMap !== b.map;
  if (mapChanged || fromLoad) await fade(1, 400);
  await loadMap(b.map);
  setHero(heroFor(b));
  if (mapChanged || fromLoad) spawnAt(b.auto ? b.at : (world.spots["from_" + (BEATS[i - 1]?.map)] ? "from_" + BEATS[i - 1].map : "spawn"));
  setTime(b.time, b.weather || "clear");
  placeCast(b);
  refreshObj(); $("objC").textContent = `第 ${b.ch + 1} 章・${window.STORY?.chapters[b.ch]?.title || ""}`;
  if (mapChanged || fromLoad) { await fade(0, 600); banner(MAP_NAMES[b.map] || "", b.note || ""); }
  if (b.auto) { await sleep(900); await runBeat(); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function runBeat() {
  const b = BEATS[beatIdx]; if (!b || inStory) return;
  await playBeat(b);
  await goBeat(beatIdx + 1);
  await fade(0, 500);
}
async function finale() {
  inStory = true; await fade(1);
  $("story").style.display = "block"; await waitReady();
  const done = new Promise((res) => (storyResolve = res));
  frame.contentWindow.postMessage({ type: "ending" }, "*"); await fade(0, 400); await done;
  $("story").style.display = "none"; inStory = false; save.beat = 0; store.set(SAVE, save); showTitle();
}

// ---------- 輸入
const keys = {};
addEventListener("keydown", (e) => { keys[e.code] = true; if (e.code === "KeyE" || e.code === "Enter" || e.code === "Space") interact(); if (e.code === "Escape") { if (itemOpen) closeItem(); else if ($("album").style.display === "flex") $("aClose").onclick(); else toggleMenu(); } });
addEventListener("keyup", (e) => { keys[e.code] = false; });
let drag = null;
const view = $("view");
view.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") return; drag = { x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); ambient.unlock(); });
view.addEventListener("pointermove", (e) => { if (!drag || e.pointerType === "touch") return; camS.yaw -= (e.clientX - drag.x) * .006; camS.pitch = clamp(camS.pitch + (e.clientY - drag.y) * .004, -.15, 1.1); drag = { x: e.clientX, y: e.clientY }; });
view.addEventListener("pointerup", () => { drag = null; });
view.addEventListener("wheel", (e) => { camS.tdist = clamp(camS.tdist + e.deltaY * .004, 1.6, 14); }, { passive: true });

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 手機：左半搖桿、右半轉鏡頭
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 }, look = { id: null, x: 0, y: 0 };
view.addEventListener("touchstart", (e) => {
  ambient.unlock();
  for (const t of e.changedTouches) {
    if (t.clientX < innerWidth * .45 && joy.id === null) { joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0; const s = $("stick"); s.style.display = "block"; s.style.left = t.clientX + "px"; s.style.top = t.clientY + "px"; }
    else if (look.id === null) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
view.addEventListener("touchmove", (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) { const dx = t.clientX - joy.ox, dy = t.clientY - joy.oy, l = Math.hypot(dx, dy), m = 55; const k = l > m ? m / l : 1; joy.x = dx * k / m; joy.y = dy * k / m; $("knob").style.transform = `translate(${dx * k}px,${dy * k}px)`; }
    if (t.identifier === look.id) { camS.yaw -= (t.clientX - look.x) * .008; camS.pitch = clamp(camS.pitch + (t.clientY - look.y) * .005, -.15, 1.1); look.x = t.clientX; look.y = t.clientY; }
  }
  e.preventDefault();
}, { passive: false });
const endTouch = (e) => { for (const t of e.changedTouches) { if (t.identifier === joy.id) { joy.id = null; joy.x = joy.y = 0; $("stick").style.display = "none"; $("knob").style.transform = ""; } if (t.identifier === look.id) look.id = null; } };
view.addEventListener("touchend", endTouch); view.addEventListener("touchcancel", endTouch);
const tapBtn = (id, fn) => { const el = $(id); el.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); fn(); }); el.addEventListener("touchstart", (e) => e.stopPropagation(), { passive: true }); };
let runToggle = false;
function setRun(v) { runToggle = v; $("bRun").classList.toggle("on", runToggle); $("bRun").textContent = runToggle ? "跑步中" : "跑"; $("runTag").style.display = runToggle ? "block" : "none"; }
tapBtn("bAct", () => interact());
// 畫面遠近（＋／－按鈕、雙指縮放）與時段切換
const zoom = (k) => { camS.tdist = clamp(camS.tdist * k, 1.6, 14); };
tapBtn("bZin", () => zoom(.8)); tapBtn("bZout", () => zoom(1.25));
let timeIdx = 0;
tapBtn("bTime", () => { timeIdx = (timeIdx + 1) % TIME_NAMES.length; timeOverride = TIME_NAMES[timeIdx][0]; $("bTime").textContent = TIME_NAMES[timeIdx][1]; setTime(...lastTime); });
let pinch = null;
view.addEventListener("touchstart", (e) => { if (e.touches.length === 2) { const [a, b] = e.touches; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: camS.tdist }; } }, { passive: true });
view.addEventListener("touchmove", (e) => { if (pinch && e.touches.length === 2) { const [a, b] = e.touches; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); camS.tdist = clamp(pinch.z * pinch.d / d, 1.6, 14); } }, { passive: true });
view.addEventListener("touchend", (e) => { if (e.touches.length < 2) pinch = null; }, { passive: true });
tapBtn("bRun", () => setRun(!runToggle));
tapBtn("bMenu", () => toggleMenu());
addEventListener("keydown", (e) => { if (e.code === "KeyR") setRun(!runToggle); if (e.code === "KeyB") openAlbum(); });

// ---------- 互動
let nearTarget = false, nearItem = null, nearNpc = null;
let lastAct = 0;
function interact() {
  if (inStory || paused) return;
  if (performance.now() - lastAct < 350) return; lastAct = performance.now();
  ambient.unlock();
  if (itemOpen) return closeItem();
  if (nearTarget) return runBeat();
  if (nearItem) return pickItem(nearItem);
  if (nearNpc) return chatter(nearNpc);
}
function pickItem(it) {
  if (!save.items.includes(it.id)) { save.items.push(it.id); store.set(SAVE, save); }
  it.obj.visible = false; ambient.chime();
  if (it.quest) { const b = BEATS[beatIdx]; refreshObj(); showItem("取得重要物品：" + it.label, it.text, `現在可以去：${b ? b.obj : ""}　（點一下關閉）`); $("item").classList.add("key"); return; }
  $("item").classList.remove("key");
  showItem(it.label, it.text, `已收進收藏冊（回憶 ${save.items.filter((i) => !i.startsWith("q_")).length} / ${ITEMS.length}）　點一下關閉`);
}
let itemOpen = false;
function showItem(t, d, n) { $("itemT").textContent = t; $("itemD").textContent = d; $("itemN").textContent = n; $("item").classList.add("show"); itemOpen = true; clearTimeout(showItem.h); showItem.h = setTimeout(closeItem, 12000); }
function closeItem() { $("item").classList.remove("show"); itemOpen = false; }
$("item").addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); closeItem(); });
// ---------- 收藏冊
function openAlbum() {
  if (inStory) return;
  const box = $("albumList"); box.innerHTML = "";
  let lastMap = null;
  for (const it of ITEMS) {
    if (it.map !== lastMap) { lastMap = it.map; const h = document.createElement("div"); h.className = "amap"; h.textContent = MAP_NAMES[it.map] || it.map; box.appendChild(h); }
    const got = save.items.includes(it.id);
    const d = document.createElement("button"); d.className = "aitem" + (got ? "" : " locked");
    d.innerHTML = got ? `<b>${it.label}</b>` : `<b>？？？</b>`;
    if (got) d.onclick = () => { $("albumRead").innerHTML = `<h3>${it.label}</h3><p>${it.text}</p>`; };
    box.appendChild(d);
  }
  const qh = document.createElement("div"); qh.className = "amap"; qh.textContent = "重要物品（推動劇情用）"; box.prepend(qh);
  const qbox = document.createElement("div"); qh.after(qbox);
  for (const q of QUESTS) { const got = save.items.includes(q.id); const d = document.createElement("button"); d.className = "aitem key" + (got ? "" : " locked"); d.innerHTML = got ? `<b>${q.label}</b>` : "<b>？？？</b>"; if (got) d.onclick = () => { $("albumRead").innerHTML = `<h3>${q.label}</h3><p>${q.text}</p>`; }; qbox.appendChild(d); }
  const nMem = save.items.filter((i) => !i.startsWith("q_")).length, nQ = save.items.length - nMem;
  $("albumN").textContent = `回憶 ${nMem} / ${ITEMS.length}　・　重要物品 ${nQ} / ${QUESTS.length}`;
  $("albumRead").innerHTML = "<p>點選左邊已收集的回憶，就能重新閱讀。沒找到的會顯示「？？？」，可以回到那個地方找找看。</p>";
  $("menu").style.display = "none"; $("album").style.display = "flex"; paused = true;
}
$("aClose").onclick = () => { $("album").style.display = "none"; paused = $("title").style.display === "flex"; };
const CHAT = {
  villager: ["今天的風真大啊。", "聽說牧師家的太太又生病了。", "年輕人，走路要看路喔。"],
  villager_f: ["市場的魚今天特別新鮮。", "你是誰家的孩子？", "這條路走到底就是教堂。"],
  fisher: ["海上要變天了。", "雅茅斯的鯡魚是全英國最好的！", "小伙子，要不要看看我的網？"],
  schoolboy: ["校長今天心情很差，小心點。", "你看到斯提福茲了嗎？他什麼都敢做。", "我想念家裡的布丁。"],
  boy: ["要送東西嗎？六便士。"],
};
function chatter(p) {
  const pool = CHAT[p.id] || ["……"]; const line = pool[Math.floor(Math.random() * pool.length)];
  p.talking = 2.5; bubble(p, line);
}
function bubble(p, text) { const b = $("bubble"); b.textContent = text; b.dataset.who = p.id; b.style.display = "block"; clearTimeout(bubble.h); bubble.h = setTimeout(() => (b.style.display = "none"), 2600); bubble.p = p; }

// ---------- 碰撞
function blockedAt(x, z, r = .28) {
  for (const c of world.colliders) if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) return true;
  for (const k in npcs) { const p = npcs[k].root.position; if (Math.hypot(x - p.x, z - p.z) < .5) return true; }
  return false;
}
function moveHero(dx, dz) {
  const B = world.bounds; const stuck = blockedAt(player.x, player.z);
  let nx = clamp(player.x + dx, B.x0, B.x1), nz = clamp(player.z + dz, B.z0, B.z1);
  if (stuck || !blockedAt(nx, player.z)) player.x = nx;
  if (stuck || !blockedAt(player.x, nz)) player.z = nz;
  // 斜著卡在牆角時，試試只走一小步
  if (!stuck && Math.abs(player.x - nx) > 1e-4 && Math.abs(player.z - nz) > 1e-4) { const sx = player.x + dx * .3; if (!blockedAt(sx, player.z)) player.x = sx; }
}
function collide(nx, nz, r = .3) {
  const B = world.bounds; nx = clamp(nx, B.x0, B.x1); nz = clamp(nz, B.z0, B.z1);
  for (const c of world.colliders) {
    if (nx + r > c.x0 && nx - r < c.x1 && nz + r > c.z0 && nz - r < c.z1) {
      const px = Math.min(nx + r - c.x0, c.x1 - (nx - r)), pz = Math.min(nz + r - c.z0, c.z1 - (nz - r));
      if (px < pz) nx += (nx < (c.x0 + c.x1) / 2 ? -px : px); else nz += (nz < (c.z0 + c.z1) / 2 ? -pz : pz);
    }
  }
  for (const k in npcs) { const p = npcs[k].root.position; const dx = nx - p.x, dz = nz - p.z, d = Math.hypot(dx, dz); if (d < .55 && d > 0.001) { nx = p.x + dx / d * .55; nz = p.z + dz / d * .55; } }
  return [nx, nz];
}

// ---------- 主迴圈
const clock = new THREE.Clock(); let T = 0;
const ray = new THREE.Raycaster(); const tmpV = new THREE.Vector3(), headV = new THREE.Vector3();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), .05); T += dt;
  if ((T * 10 | 0) % 5 === 0) resize();
  if (!world || !hero) { renderer.render(scene, camera); return; }
  // 移動
  let ix = 0, iz = 0;
  if (!inStory && !paused) {
    if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
    ix += joy.x; iz += joy.y;
  }
  const il = Math.hypot(ix, iz);
  const run = keys.ShiftLeft || keys.ShiftRight || runToggle || (joy.id !== null && il > 0.92);
  const maxSp = (heroId === "david_child" ? 3.0 : 3.4) * (run ? 1.9 : 1);
  if (il > .05) {
    const a = Math.atan2(ix, iz) + camS.yaw; const sp = maxSp * Math.min(1, il);
    player.vx = Math.sin(a) * sp; player.vz = Math.cos(a) * sp;
    let d = a - player.ry; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; player.ry += d * Math.min(1, dt * 12);
  } else { player.vx *= .7; player.vz *= .7; }
  moveHero(player.vx * dt, player.vz * dt);
  hero.root.position.set(player.x, world.heightAt(player.x, player.z), player.z); hero.root.rotation.y = player.ry;
  hero.speed = Math.hypot(player.vx, player.vz); hero.update(dt, T);
  // NPC：靠近時轉頭看玩家
  for (const k in npcs) { const p = npcs[k]; const dx = player.x - p.root.position.x, dz = player.z - p.root.position.z; if (!inStory && Math.hypot(dx, dz) < 5) { const want = Math.atan2(dx, dz); let d = want - p.root.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; p.root.rotation.y += d * Math.min(1, dt * 3); } p.root.position.y = world.heightAt(p.root.position.x, p.root.position.z); p.speed = 0; p.update(dt, T); }
  // 屋頂：進屋就隱藏
  for (const r of world.roofs) r.obj.visible = !(player.x > r.x0 && player.x < r.x1 && player.z > r.z0 && player.z < r.z1);
  const indoor = world.roofs.some((r) => !r.obj.visible);
  // 相機
  camS.dist += ((indoor ? Math.min(camS.tdist, 4.2) : camS.tdist) - camS.dist) * Math.min(1, dt * 5);
  const hy = (APPEAR_H[heroId] || 1.7) * .92;
  headV.set(player.x, hy + hero.root.position.y, player.z);
  const cp = Math.cos(camS.pitch);
  tmpV.set(Math.sin(camS.yaw) * cp, Math.sin(camS.pitch), Math.cos(camS.yaw) * cp);
  let dist = camS.dist;
  ray.set(headV, tmpV); ray.far = dist;
  const hits = ray.intersectObjects(world.camBlock.filter((m) => m.visible !== false && (!m.parent || m.parent.visible)), false);
  if (hits.length) dist = Math.max(.6, hits[0].distance - .25);
  if (cine) { // 劇情鏡頭（碰到牆就往前靠，不穿牆）
    const k = 1 - Math.exp(-dt * 1.6);
    tmpV.copy(cine.pos).sub(cine.look); const want = tmpV.length(); tmpV.normalize();
    ray.set(cine.look, tmpV); ray.far = want;
    const hh = ray.intersectObjects(world.camBlock.filter((m) => m.visible !== false && (!m.parent || m.parent.visible)), false);
    const d = hh.length ? Math.max(.7, hh[0].distance - .25) : want;
    camTarget.copy(cine.look).addScaledVector(tmpV, d);
    if (cine.snap) { camera.position.copy(camTarget); cineLook.copy(cine.look); cine.snap = false; } // 換鏡位用「切」的，不從人身上飛過去
    else { camera.position.lerp(camTarget, k); cineLook.lerp(cine.look, k); }
    camera.lookAt(cineLook);
  } else {
    camera.position.copy(headV).addScaledVector(tmpV, dist);
    camera.lookAt(headV.x, headV.y + .1, headV.z);
    cineLook.set(headV.x, headV.y + .1, headV.z);
  }
  // 太陽跟著玩家（陰影範圍）
  const el = sun.userData.el ?? .9;

  sun.position.set(player.x + 25 * Math.cos(el) * .7, 30 * Math.sin(el) + 8, player.z + 25 * Math.cos(el) * .7); sun.target.position.set(player.x, 0, player.z);
  // 天氣粒子
  if (rainPts) {
    rainPts.position.set(player.x, 0, player.z); const p = rainPts.geometry.attributes.position; const k = rainPts.userData.kind;
    const fall = k === "snow" ? 1.2 : k === "storm" ? 26 : 16;
    for (let i = 0; i < p.count; i++) { let y = p.getY(i) - fall * dt; if (y < 0) y += 25; p.setY(i, y); if (k !== "rain") p.setX(i, p.getX(i) + (k === "storm" ? 6 : .4 * Math.sin(T + i)) * dt); if (p.getX(i) > 30) p.setX(i, -30); }
    p.needsUpdate = true;
  }
  if (weather === "storm") { nextBolt -= dt; if (nextBolt < 0) { flashT = .35; nextBolt = 4 + Math.random() * 7; setTimeout(() => ambient.thunder(), 400 + Math.random() * 900); } }
  if (flashT > 0) { flashT -= dt; hemi.intensity = 3 * flashT / .35 + .3; } else if (weather === "storm") hemi.intensity = .3;
  for (const f of world.updaters) f(T, dt, player);
  sky.u.time.value = T; sky.u.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();
  sky.dome.position.copy(camera.position); distance.position.set(camera.position.x, 0, camera.position.z);
  if (birds.visible) birds.userData.tick(T, dt);
  // 目標標記
  const b = BEATS[beatIdx];
  document.body.classList.toggle("ui-off", paused || inStory);
  if (b && !inStory && !paused) {
    const tp = targetPos(b); marker.visible = true; marker.position.set(tp.x, 0, tp.z);
    marker.userData.ring.scale.setScalar(1 + Math.sin(T * 3) * .08); marker.userData.beam.material.opacity = .12 + Math.sin(T * 2) * .05;
    const d = Math.hypot(tp.x - player.x, tp.z - player.z);
    nearTarget = d < 2.3 && !needMissing(b);
    // 指引箭頭
    const v = new THREE.Vector3(tp.x, 1.5, tp.z).project(camera);
    const on = v.z < 1 && Math.abs(v.x) < .9 && Math.abs(v.y) < .85;
    const ar = $("arrow"); ar.style.display = on || d < 4 ? "none" : "block";
    if (!on) { let ax = v.x, ay = v.y; if (v.z > 1) { ax = -ax; ay = -ay; } const ang = Math.atan2(-ay, ax); const R = Math.min(innerWidth, innerHeight) * .42; ar.style.left = innerWidth / 2 + Math.cos(ang) * R + "px"; ar.style.top = innerHeight / 2 + Math.sin(ang) * R + "px"; ar.style.transform = `translate(-50%,-50%) rotate(${ang}rad)`; }
    $("dist").textContent = d > 4 ? Math.round(d) + " 公尺" : "";
  } else { marker.visible = false; nearTarget = false; $("arrow").style.display = "none"; }
  // 物品與路人
  nearItem = null; for (const it of world.items) if (it.obj.visible && !save.items.includes(it.id) && Math.hypot(it.x - player.x, it.z - player.z) < 1.6) nearItem = it;
  for (const q of world.quests) { q.obj.visible = !!b && b.need === q.id && !save.items.includes(q.id) && !inStory; if (q.obj.visible && Math.hypot(q.x - player.x, q.z - player.z) < 1.8) nearItem = q; }
  world.items.forEach((it) => { if (save.items.includes(it.id)) it.obj.visible = false; });
  nearNpc = null; for (const k in npcs) { const p = npcs[k]; if (CHAT[p.id] && Math.hypot(p.root.position.x - player.x, p.root.position.z - player.z) < 1.8) nearNpc = p; }
  const act = $("bAct");
  const label = itemOpen ? "關閉" : nearTarget ? (b?.npc ? "對話" : "查看") : nearItem ? (nearItem.quest ? "取得" : "拾取") : nearNpc ? "攀談" : "";
  act.textContent = label; act.style.display = label && !inStory && !paused ? "flex" : "none";
  $("hint").textContent = !isTouch && label ? `按 E ${label}` : ""; $("hint").style.display = !isTouch && label && !inStory ? "block" : "none";
  { const L = []; const head = (a) => ({ x: a.root.position.x, y: a.root.position.y + (a.ap?.h || 1.7) + .38, z: a.root.position.z });
    if (inStory) { if (s3api.speaker && s3api.speaker.root) L.push(head(s3api.speaker)); }
    else if (!paused) {
      for (const k in npcs) { const p = npcs[k]; const d = Math.hypot(p.root.position.x - player.x, p.root.position.z - player.z); if (d < 12 && (CHAT[p.id] || (b && b.npc === k))) L.push(head(p)); }
      for (const it of world.items.concat(world.quests)) if (it.obj.visible && Math.hypot(it.x - player.x, it.z - player.z) < 9) L.push({ x: it.x, y: 1.25, z: it.z });
    }
    arrowsAt(L); }
  if (bubble.p && $("bubble").style.display === "block") { const v = bubble.p.root.position.clone(); v.y = (bubble.p.ap.h || 1.7) + .5; v.project(camera); $("bubble").style.left = (v.x + 1) / 2 * innerWidth + "px"; $("bubble").style.top = (1 - v.y) / 2 * innerHeight + "px"; }
  renderer.render(scene, camera);
}
const APPEAR_H = { david_child: 1.15, david_teen: 1.55, david: 1.78 };

// ---------- 選單與標題
function toggleMenu() { if (inStory) return; const m = $("menu"); const open = m.style.display !== "flex"; m.style.display = open ? "flex" : "none"; paused = open || $("title").style.display === "flex"; if (open) renderChapters(); }
function renderChapters() {
  const box = $("chaps"); box.innerHTML = "";
  const chs = window.STORY?.chapters || [];
  const reached = Math.max(save.beat, save.maxBeat || 0);
  chs.forEach((c, i) => {
    const first = BEATS.findIndex((b) => b.ch === i); const ok = first <= reached;
    const d = document.createElement("button"); d.className = "chap" + (ok ? "" : " locked"); d.innerHTML = `<b>第 ${i + 1} 章</b><span>${ok ? c.title : "？？？"}</span>`;
    if (ok) d.onclick = async () => { $("menu").style.display = "none"; paused = false; curMap = null; await goBeat(first, true); };
    box.appendChild(d);
  });
  $("memo").textContent = `已收集回憶：${save.items.length} 件`;
}
$("mClose").onclick = () => toggleMenu();
$("mAlbum").onclick = () => openAlbum();
$("mStuck").onclick = () => {
  // 卡住時：傳送到目標附近的空地
  const b = BEATS[beatIdx]; const tp = b ? targetPos(b) : { x: 0, z: 0 };
  let best = null; for (let r = 1.5; r < 12 && !best; r += .5) for (let a = 0; a < 6.28; a += .4) { const x = tp.x + Math.sin(a) * r, z = tp.z + Math.cos(a) * r; if (!blockedAt(x, z, .4)) { best = [x, z]; break; } }
  if (best) { player.x = best[0]; player.z = best[1]; }
  toggleMenu();
};
$("mSave").onclick = () => { store.set(SAVE, save); $("mSave").textContent = "已存檔 ✓"; setTimeout(() => ($("mSave").textContent = "存檔"), 1200); };
$("mTitle").onclick = () => { $("menu").style.display = "none"; showTitle(); };
function showTitle() { $("title").style.display = "flex"; paused = true; $("tCont").style.display = save.beat > 0 ? "block" : "none"; }
async function start(i) {
  ambient.unlock(); $("title").style.display = "none"; paused = false;
  try { if (isTouch) { await document.documentElement.requestFullscreen?.(); await screen.orientation?.lock?.("landscape"); } } catch (e) {}
  curMap = null; await goBeat(i, true);
}
$("tNew").onclick = () => { save.beat = 0; save.items = []; start(0); };
$("tCont").onclick = () => start(save.beat || 0);
const _goBeat = goBeat;
// 記錄最遠進度
setInterval(() => { save.maxBeat = Math.max(save.maxBeat || 0, beatIdx); store.set(SAVE, save); }, 3000);
if (isTouch) document.body.classList.add("touch");
// 背景先載入第一張地圖當標題背景
(async () => {
  await loadMap("rookery"); setHero("david_child"); spawnAt("gate"); camS.yaw = 2.4; setTime("dusk", "clear");
  showTitle(); tick(); fade(0, 900);
  // 標題畫面鏡頭慢慢繞
  const spin = () => { if ($("title").style.display === "flex") { camS.yaw += .0012; requestAnimationFrame(spin); } }; spin();
})();
window.__g = { s3api, cam: () => camera.position, blocked: (x, z) => blockedAt(x, z), goBeat: (i) => _goBeat(i, true), BEATS, get world() { return world; }, player, camS, runBeat };
