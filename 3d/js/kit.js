// 建模工具：程式生成的材質貼圖 + 常用物件（房子、家具、樹、船……）
import * as THREE from "three";

// ---------- 小工具
let seed = 1;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
export const setSeed = (s) => { seed = s; };
const rr = (a, b) => a + rnd() * (b - a);

function canvasTex(w, h, draw, repeat = [1, 1]) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function noise(g, w, h, n, col, a0, a1, s0 = 1, s1 = 3) {
  n = Math.round(n * w * h / 65536);
  for (let i = 0; i < n; i++) {
    g.globalAlpha = rr(a0, a1); g.fillStyle = col;
    const s = rr(s0, s1); g.fillRect(rnd() * w, rnd() * h, s, s);
  }
  g.globalAlpha = 1;
}
const hex = (c) => "#" + new THREE.Color(c).getHexString();
function shade(c, f) { const k = new THREE.Color(c); k.multiplyScalar(f); return "#" + k.getHexString(); }

// ---------- 材質貼圖（快取）
const TEX = {};
const texMakers = {
  wood: (g, w, h) => {
    g.fillStyle = "#7a5634"; g.fillRect(0, 0, w, h);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const y = i * h / n; g.fillStyle = shade("#7a5634", rr(0.8, 1.15)); g.fillRect(0, y, w, h / n - 2);
      g.fillStyle = "#3d2814"; g.fillRect(0, y + h / n - 2, w, 2);
      for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(50,30,15,${rr(0.08, 0.25)})`; g.beginPath(); const yy = y + rr(2, h / n - 4); g.moveTo(0, yy); g.bezierCurveTo(w * .3, yy + rr(-3, 3), w * .6, yy + rr(-3, 3), w, yy + rr(-2, 2)); g.stroke(); }
      const jx = rr(0, w); g.fillStyle = "#3d2814"; g.fillRect(jx, y, 2, h / n);
    }
  },
  floor: (g, w, h) => texMakers.wood(g, w, h),
  plaster: (g, w, h) => { g.fillStyle = "#e6dcc6"; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, "#b8a98a", .05, .2, 1, 4); noise(g, w, h, 500, "#fff", .1, .3, 2, 6); },
  wallpaper: (g, w, h) => {
    g.fillStyle = "#c9b48e"; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = "rgba(120,80,60,.25)"; g.fillRect(x, 0, 12, h); }
    for (let y = 16; y < h; y += 48) for (let x = 22; x < w; x += 32) { g.fillStyle = "rgba(140,60,60,.35)"; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = "rgba(70,100,60,.35)"; g.fillRect(x - 1, y + 4, 2, 8); }
    noise(g, w, h, 1500, "#6b5233", .03, .1);
  },
  greenpaper: (g, w, h) => {
    g.fillStyle = "#7d8f6a"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 40) for (let x = (y / 40) % 2 * 20; x < w; x += 40) { g.fillStyle = "rgba(230,220,180,.25)"; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 6, y + 14); g.lineTo(x, y + 22); g.lineTo(x - 6, y + 14); g.fill(); }
    noise(g, w, h, 1500, "#2b3322", .03, .12);
  },
  brick: (g, w, h) => {
    g.fillStyle = "#8a8070"; g.fillRect(0, 0, w, h);
    const bh = h / 16, bw = w / 6;
    for (let r = 0; r < 16; r++) for (let c = -1; c < 7; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0); g.fillStyle = shade(["#8e4a35", "#9c5a3e", "#7d3f2e", "#a0664a"][Math.floor(rnd() * 4)], rr(.85, 1.1));
      g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3);
    }
    noise(g, w, h, 2500, "#2a1a10", .05, .2);
  },
  stone: (g, w, h) => {
    g.fillStyle = "#6f6a60"; g.fillRect(0, 0, w, h);
    const rows = 8;
    for (let r = 0; r < rows; r++) { let x = -rr(0, 40); while (x < w) { const sw = rr(40, 90); g.fillStyle = shade("#9a9284", rr(.75, 1.1)); g.fillRect(x + 2, r * h / rows + 2, sw - 4, h / rows - 4); x += sw; } }
    noise(g, w, h, 3000, "#3a362f", .05, .25);
  },
  cobble: (g, w, h) => {
    g.fillStyle = "#4a463f"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = shade("#8a8478", rr(.6, 1.1)); g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(8, 14), rr(6, 11), rnd() * 3, 0, 7); g.fill(); }
    noise(g, w, h, 2000, "#222", .05, .2);
  },
  grass: (g, w, h) => {
    g.fillStyle = "#58703a"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.globalAlpha = .12; g.fillStyle = rnd() < .5 ? "#6d8a44" : "#465e2c"; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(20, 60), rr(15, 45), rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    noise(g, w, h, 9000, "#7d9450", .15, .5, 1, 3); noise(g, w, h, 5000, "#3c5226", .15, .4, 1, 3); noise(g, w, h, 300, "#a59a55", .2, .4, 2, 5);
    for (let i = 0; i < 2200 * w * h / 65536; i++) { const x = rnd() * w, y = rnd() * h; g.strokeStyle = `rgba(${rr(60, 150) | 0},${rr(110, 180) | 0},${rr(40, 80) | 0},${rr(.3, .7)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y - rr(3, 7)); g.stroke(); }
  },
  sand: (g, w, h) => { g.fillStyle = "#cdb98f"; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, "#a8946c", .1, .35); noise(g, w, h, 4000, "#e8dcbf", .1, .4); },
  dirt: (g, w, h) => { g.fillStyle = "#8a7255"; g.fillRect(0, 0, w, h); noise(g, w, h, 8000, "#5e4a35", .1, .35, 1, 4); noise(g, w, h, 3000, "#b09a78", .1, .3); },
  roof: (g, w, h) => {
    g.fillStyle = "#3d3a3a"; g.fillRect(0, 0, w, h);
    const rows = 10;
    for (let r = 0; r < rows; r++) for (let c = -1; c < 9; c++) { const x = c * w / 8 + (r % 2 ? w / 16 : 0); g.fillStyle = shade("#5a4844", rr(.7, 1.15)); g.fillRect(x + 1, r * h / rows, w / 8 - 2, h / rows - 2); }
  },
  thatch: (g, w, h) => { g.fillStyle = "#8f7a4a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.strokeStyle = `rgba(${rr(60, 190)|0},${rr(50, 150)|0},${rr(30, 80)|0},.5)`; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y + rr(10, 22)); g.stroke(); } },
  tar: (g, w, h) => { g.fillStyle = "#2c2620"; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.fillStyle = shade("#3a3128", rr(.8, 1.2)); g.fillRect(0, i * h / 10, w, h / 10 - 2); } noise(g, w, h, 2000, "#000", .1, .3); },
  rug: (g, w, h) => {
    g.fillStyle = "#7a2e2a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d8b56a"; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28);
    g.lineWidth = 3; g.strokeStyle = "#2f4a5a"; g.strokeRect(30, 30, w - 60, h - 60);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "#d8b56a" : "#2f4a5a"; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 50 - i * 14, h / 2 - 50 - i * 14, 0, 0, 7); g.fill(); }
    noise(g, w, h, 3000, "#000", .03, .1);
  },
  slate: (g, w, h) => { g.fillStyle = "#2c3331"; g.fillRect(0, 0, w, h); noise(g, w, h, 2000, "#677", .05, .2); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; g.font = "28px serif"; g.fillStyle = "rgba(240,240,230,.7)"; g.fillText("Latin · Grammar", 30, 60); g.fillText("amo, amas, amat", 40, 110); },
  paper: (g, w, h) => { g.fillStyle = "#efe4c8"; g.fillRect(0, 0, w, h); noise(g, w, h, 600, "#a08a60", .05, .15); g.fillStyle = "rgba(40,30,20,.6)"; for (let y = 24; y < h - 10; y += 14) g.fillRect(16, y, rr(w * .5, w - 32), 2); },
  water: (g, w, h) => { g.fillStyle = "#3d6a78"; g.fillRect(0, 0, w, h); },
  snow: (g, w, h) => { g.fillStyle = "#eef2f6"; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, "#c8d2dc", .1, .4); },
  rock: (g, w, h) => { g.fillStyle = "#7c776d"; g.fillRect(0, 0, w, h); noise(g, w, h, 9000, "#4a463e", .1, .4, 1, 5); noise(g, w, h, 3000, "#b3ad9f", .1, .3); },
};
export function tex(name, rx = 1, ry = 1) {
  const key = name;
  if (!TEX[key]) { setSeed(name.length * 977 + 13); TEX[key] = canvasTex(512, 512, texMakers[name]); TEX[key].anisotropy = 8; }
  const t = TEX[key].clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return t;
}

// ---------- 材質
const MATS = {};
const BUMP = { brick: 2.2, stone: 2.5, cobble: 3, roof: 1.8, wood: .8, floor: .8, thatch: 1.5, rock: 2.5, grass: 1.2, dirt: 1, plaster: .6, tar: .8 };
const WINDOWS = [];
// 白天窗戶是暗色玻璃，傍晚和夜裡亮起燈
export function windowGlow(level) { for (const m of WINDOWS) m.emissiveIntensity = m.userData.lit ? level : .03; }
export function mat(name, opts = {}) {
  const key = name + JSON.stringify(opts);
  if (MATS[key]) return MATS[key];
  let m;
  const solid = (color, r = .85, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: metal });
  switch (name) {
    case "wood": case "floor": case "plaster": case "wallpaper": case "greenpaper": case "brick": case "stone": case "cobble":
    case "grass": case "sand": case "dirt": case "roof": case "thatch": case "tar": case "rug": case "slate": case "paper": case "snow": case "rock":
      { const mp = tex(name, opts.rx || 1, opts.ry || 1); m = new THREE.MeshStandardMaterial({ map: mp, roughness: .9, color: opts.color || 0xffffff });
        if (BUMP[name]) { m.bumpMap = mp; m.bumpScale = BUMP[name]; } } break;
    case "darkwood": m = solid(0x3b2616, .7); break;
    case "paint": m = solid(opts.color || 0xe8e0cc, .8); break;
    case "brass": m = solid(0xb08a3a, .35, .8); break;
    case "iron": m = solid(0x2a2a2a, .5, .6); break;
    case "glass": m = new THREE.MeshStandardMaterial({ color: 0xbfd8e6, roughness: .05, metalness: .1, transparent: true, opacity: .35 }); break;
    case "glow": m = new THREE.MeshBasicMaterial({ color: opts.color || 0xffd890 }); break;
    case "window": m = new THREE.MeshStandardMaterial({ color: 0x2a3a4a, emissive: opts.color || 0xffc070, emissiveIntensity: opts.on ? 1.2 : 0.05, roughness: .15, metalness: .3 }); m.userData.lit = !!opts.on; WINDOWS.push(m); break;
    case "cloth": m = solid(opts.color || 0x8a3030, .95); break;
    case "leaf": m = solid(opts.color || 0x4a6a30, .9); break;
    case "fire": m = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: .9 }); break;
    default: m = solid(opts.color || 0x999999);
  }
  MATS[key] = m; return m;
}

// ---------- 世界容器：負責碰撞、相機遮擋、互動點
export class World {
  addFloor(x, z, w, d, y) { this.floors.push({ x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2, y }); }
  addMound(x, z, sx, sy, sz) { (this.mounds = this.mounds || []).push({ x, z, sx, sy, sz }); }
  addRamp(x, z, w, d, y0, y1) { this.floors.push({ x0: x - w / 2, z0: z - d / 2, x1: x + w / 2, z1: z + d / 2, y: Math.max(y0, y1), y0, y1 }); }
  heightAt(x, z) {
    let y = 0;
    for (const f of this.floors) if (x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1) { const fy = f.y0 !== undefined ? f.y0 + (f.y1 - f.y0) * (z - f.z0) / (f.z1 - f.z0) : f.y; if (fy > y) y = fy; }
    if (this.mounds) for (const m of this.mounds) { const dx = (x - m.x) / m.sx, dz = (z - m.z) / m.sz, r = dx * dx + dz * dz; if (r < 1) { const h = m.sy * Math.sqrt(1 - r) - .05; if (h > y) y = h; } }
    return y;
  }
  constructor(scene) {
    this.scene = scene; this.root = new THREE.Group(); scene.add(this.root);
    this.colliders = []; // {x0,z0,x1,z1}
    this.floors = [];    // 可以站上去的高台（碼頭等）：{x0,z0,x1,z1,y}
    this.camBlock = [];  // meshes 擋相機
    this.roofs = [];     // {mesh, box} 進屋時隱藏
    this.spots = {};     // 劇情地點
    this.updaters = [];  // 每幀更新
    this.lights = [];
    this.bounds = { x0: -60, z0: -60, x1: 60, z1: 60 };
    this.items = [];
    this.quests = [];
  }
  add(o) { this.root.add(o); return o; }
  block(x0, z0, x1, z1) { this.colliders.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) }); }
  blockMesh(m, pad = 0) {
    m.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(m);
    this.block(b.min.x - pad, b.min.z - pad, b.max.x + pad, b.max.z + pad);
  }
  spot(name, x, z, ry = 0) { this.spots[name] = { x, z, ry }; }
  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
}

// ---------- 基本形狀
export function box(w, h, d, m, x = 0, y = 0, z = 0, cast = true) {
  const g = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, z);
  mesh.castShadow = cast; mesh.receiveShadow = true; return mesh;
}
export function cyl(r0, r1, h, m, seg = 12, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; return mesh;
}
// 讓貼圖依物體大小平鋪
function uvScale(geo, sx, sy) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); uv.needsUpdate = true; return geo; }

const TILE = { cobble: 1.6, stone: 2.2, floor: 3, wood: 3, brick: 2.5, snow: 5, dirt: 3 };
export function ground(W, w, d, texName, x = 0, z = 0, y = 0) {
  const ts = TILE[texName] || 4;
  const g = uvScale(new THREE.PlaneGeometry(w, d), w / ts, d / ts);
  const m = new THREE.Mesh(g, mat(texName)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  m.userData.ground = texName; Object.assign(m.userData, { w, d, x, z, y });
  W.add(m); return m;
}
// 一面牆（可留門洞/窗洞），沿 x 或 z 軸
export function wall(W, { x0, z0, x1, z1, h = 3, t = 0.2, m, mIn, doors = [], windows = [], y = 0, collide = true, cam = true }) {
  const grp = new THREE.Group(); W.add(grp);
  const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
  grp.position.set(x0, y, z0); grp.rotation.y = -ang;
  // 把牆切成片段：門洞（地到 2.2m）、窗洞（1~2m）
  const holes = [...doors.map((d) => ({ c: d, w: d.w || 1.2, y0: 0, y1: d.h || 2.25, door: true })), ...windows.map((wd) => ({ c: wd, w: wd.w || 1, y0: wd.y0 || 1, y1: wd.y1 || 2.1 }))]
    .map((o) => ({ ...o, a: (o.c.at ?? o.c) - o.w / 2, b: (o.c.at ?? o.c) + o.w / 2 })).sort((p, q) => p.a - q.a);
  const piece = (a, b, ya, yb) => {
    if (b - a < 0.01 || yb - ya < 0.01) return;
    const g = uvScale(new THREE.BoxGeometry(b - a, yb - ya, t), (b - a) / 3, (yb - ya) / 3);
    const mesh = new THREE.Mesh(g, mIn ? [m, m, m, m, m, mIn] : m);
    mesh.position.set((a + b) / 2, (ya + yb) / 2, 0); mesh.castShadow = true; mesh.receiveShadow = true; grp.add(mesh);
    if (cam) W.camBlock.push(mesh);
  };
  // 同一個水平位置的洞（例如一樓和二樓的窗）要一起切
  const cols = [];
  for (const o of holes) { let c = cols.find((k) => Math.abs(k.a - o.a) < .01 && Math.abs(k.b - o.b) < .01); if (!c) cols.push(c = { a: o.a, b: o.b, list: [] }); c.list.push(o); }
  let cur = 0;
  for (const c of cols) {
    piece(cur, c.a, 0, h);
    c.list.sort((p, q) => p.y0 - q.y0);
    let y = 0;
    for (const o of c.list) { piece(c.a, c.b, y, o.y0); y = o.y1; }
    piece(c.a, c.b, y, h);
    for (const o of c.list) {
      if (!o.door) { // 窗玻璃與窗框
        const gl = box(o.b - o.a, o.y1 - o.y0, 0.04, mat("window", { on: !!o.c.lit }), (o.a + o.b) / 2, (o.y0 + o.y1) / 2, 0, false); grp.add(gl);
        const fm = mat("paint", { color: 0xe9e2d0 });
        grp.add(box(o.b - o.a + .1, .06, t + .08, fm, (o.a + o.b) / 2, o.y0, 0));
        grp.add(box(.05, o.y1 - o.y0, t + .06, fm, (o.a + o.b) / 2, (o.y0 + o.y1) / 2, 0));
        grp.add(box(o.b - o.a, .04, t + .06, fm, (o.a + o.b) / 2, (o.y0 + o.y1) / 2, 0));
      } else {
        const fm = mat("darkwood");
        grp.add(box(.1, o.y1, t + .1, fm, o.a, o.y1 / 2, 0)); grp.add(box(.1, o.y1, t + .1, fm, o.b, o.y1 / 2, 0)); grp.add(box(o.b - o.a + .2, .12, t + .1, fm, (o.a + o.b) / 2, o.y1, 0));
        if (o.c.leaf) { const lf = box(o.b - o.a - .05, o.y1 - .05, .06, mat("darkwood"), 0, 0, 0); const piv = new THREE.Group(); piv.position.set(o.a, 0, t / 2 + .05); lf.position.set((o.b - o.a) / 2, o.y1 / 2, 0); piv.add(lf); piv.rotation.y = -1.7; grp.add(piv); }
      }
    }
    cur = c.b;
  }
  piece(cur, len, 0, h);
  // 碰撞：沿牆切段，跳過門洞
  if (collide) {
    const segs = []; let c = 0; for (const o of holes.filter((o) => o.door)) { segs.push([c, o.a]); c = o.b; } segs.push([c, len]);
    const dx = (x1 - x0) / len, dz = (z1 - z0) / len;
    for (const [a, b] of segs) if (b - a > 0.01) {
      const ax = x0 + dx * a, az = z0 + dz * a, bx = x0 + dx * b, bz = z0 + dz * b;
      W.block(Math.min(ax, bx) - t / 2 - .05, Math.min(az, bz) - t / 2 - .05, Math.max(ax, bx) + t / 2 + .05, Math.max(az, bz) + t / 2 + .05);
    }
  }
  return grp;
}

// 房子：矩形、可走進去、屋頂在進屋時隱藏
// doors: [{side:'s'|'n'|'e'|'w', at: 0~1 (沿邊比例)}], windows 同理（每邊自動加）
export function house(W, o) {
  const { x, z, w, d, h = 3.2, floors = 1, wallTex = "plaster", inTex = "wallpaper", floorTex = "floor", roofTex = "roof", roofH = 2.2, rot = 0 } = o;
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; W.add(g);
  { const c = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)); (W.foot = W.foot || []).push({ x, z, w: w * c + d * sn, d: d * c + w * sn }); }
  const sub = { colliders: [], camBlock: W.camBlock, add: (ob) => (g.add(ob), ob),
    block(x0, z0, x1, z1) { this.colliders.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) }); } };
  const m = mat(wallTex), mIn = mat(inTex);
  const H = h * floors;
  const sides = {
    s: [-w / 2, d / 2, w / 2, d / 2], n: [w / 2, -d / 2, -w / 2, -d / 2],
    e: [w / 2, d / 2, w / 2, -d / 2], w: [-w / 2, -d / 2, -w / 2, d / 2],
  };
  for (const [k, [ax, az, bx, bz]] of Object.entries(sides)) {
    const len = Math.hypot(bx - ax, bz - az);
    const doors = (o.doors || []).filter((dd) => dd.side === k).map((dd) => ({ at: dd.at * len, w: dd.w || 1.3, leaf: true }));
    const wins = [];
    const nW = o.windows?.[k] ?? Math.max(0, Math.floor(len / 3.2));
    for (let i = 0; i < nW; i++) {
      const at = (i + 0.5) * len / nW; if (doors.some((dd) => Math.abs(dd.at - at) < 1.3)) continue;
      for (let f = 0; f < floors; f++) wins.push({ at, w: .95, y0: f * h + 1, y1: f * h + 2.3, lit: o.lit });
    }
    wall(sub, { x0: ax, z0: az, x1: bx, z1: bz, h: H, m, mIn, doors, windows: wins });
  }
  // 地板
  const fl = box(w, .1, d, mat(floorTex, { rx: w / 3, ry: d / 3 }), 0, -.045, 0, false); g.add(fl);
  // 樓上地板（第二層當天花板）
  if (floors > 1) g.add(box(w, .15, d, mat("paint", { color: 0xd9cfb8 }), 0, h, 0, false));
  // 天花板 + 屋頂（進屋時隱藏）
  const roof = new THREE.Group(); g.add(roof);
  const ceil = box(w, .12, d, mat("paint", { color: 0xd9cfb8 }), 0, H, 0, false); roof.add(ceil);
  if (o.roofType === "hull") {
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(d / 2 + .5, d / 2 + .5, w + 1.4, 20, 1, false, -Math.PI / 2, Math.PI), mat(roofTex, { rx: 3, ry: 2 }));
    hull.rotation.z = Math.PI / 2; hull.scale.set(.55, 1, 1); hull.position.y = H; hull.castShadow = true; roof.add(hull);
    const keel = box(w + 2, .25, .25, mat("darkwood"), 0, H + (d / 2 + .5) * .55, 0); roof.add(keel);
    const pipe = cyl(.12, .12, 1.6, mat("iron"), 8, w / 2 - 1.2, H + 1.6, .8); roof.add(pipe);
  } else {
  const slope = Math.hypot(d / 2 + .4, roofH);
  const rm = mat(roofTex, { rx: w / 2, ry: 2 });
  const p1 = box(w + .8, .18, slope, rm, 0, H + roofH / 2, d / 4 + .1); p1.rotation.x = Math.atan2(roofH, d / 2 + .4); roof.add(p1);
  const p2 = box(w + .8, .18, slope, rm, 0, H + roofH / 2, -d / 4 - .1); p2.rotation.x = -Math.atan2(roofH, d / 2 + .4); roof.add(p2);
  // 山牆
  const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, roofH); tri.lineTo(-d / 2, 0);
  const tg = new THREE.ExtrudeGeometry(tri, { depth: .2, bevelEnabled: false });
  for (const sx of [-1, 1]) { const tm = new THREE.Mesh(tg, m); tm.rotation.y = Math.PI / 2; tm.position.set(sx * w / 2 - (sx > 0 ? .2 : 0) + (sx < 0 ? 0 : 0), H, 0); tm.castShadow = true; roof.add(tm); }
  // 煙囪
  if (o.chimney !== false) { const ch = box(.7, roofH + 1.6, .7, mat("brick"), w / 2 - .8, H + roofH / 2 + .6, 0); roof.add(ch); ch.userData.chimney = (roofH + 1.6) / 2; }
  }
  // 進屋判定框（世界座標）
  const toWorld = (px, pz) => { const v = new THREE.Vector3(px, 0, pz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot); return [v.x + x, v.z + z]; };
  const c1 = toWorld(-w / 2, -d / 2), c2 = toWorld(w / 2, d / 2);
  W.roofs.push({ obj: roof, x0: Math.min(c1[0], c2[0]), z0: Math.min(c1[1], c2[1]), x1: Math.max(c1[0], c2[0]), z1: Math.max(c1[1], c2[1]) });
  // 把子碰撞轉成世界座標
  for (const cb of sub.colliders) {
    const a = toWorld(cb.x0, cb.z0), b = toWorld(cb.x1, cb.z1);
    W.block(a[0], a[1], b[0], b[1]);
  }
  // 室內燈
  if (o.light !== false) { const L = new THREE.PointLight(0xffc98a, o.lightI ?? 6, Math.max(w, d) * 1.4, 1.6); L.position.set(0, h - .4, 0); g.add(L); }
  return { g, local: (px, pz) => toWorld(px, pz), inner: { w, d, h } };
}

// ---------- 家具與道具（傳入 parent group 或 World）
const P = (W) => (W.add ? W : { add: (o) => (W.add(o), o) });
function place(W, obj, x, z, ry = 0, y = 0, collide = true, pad = 0) {
  obj.position.set(x, y, z); obj.rotation.y = ry; W.add(obj);
  if (collide && W.blockMesh) W.blockMesh(obj, pad);
  return obj;
}
export function table(W, x, z, ry = 0, w = 1.6, d = .9, cloth = null) {
  const g = new THREE.Group(); const m = mat("darkwood");
  g.add(box(w, .07, d, cloth ? mat("cloth", { color: cloth }) : m, 0, .76, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(.07, .74, .07, m, sx * (w / 2 - .08), .37, sz * (d / 2 - .08)));
  return place(W, g, x, z, ry);
}
export function chair(W, x, z, ry = 0, color = 0x5b3a22) {
  const g = new THREE.Group(); const m = mat("paint", { color });
  g.add(box(.45, .05, .45, m, 0, .45, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(.04, .45, .04, m, sx * .19, .22, sz * .19));
  g.add(box(.45, .5, .04, m, 0, .72, -.2));
  return place(W, g, x, z, ry, 0, false);
}
export function armchair(W, x, z, ry = 0, color = 0x7a3b3b) {
  const g = new THREE.Group(); const m = mat("cloth", { color });
  g.add(box(.85, .45, .8, m, 0, .25, 0)); g.add(box(.85, .7, .2, m, 0, .75, -.32)); g.add(box(.18, .35, .8, m, -.36, .6, 0)); g.add(box(.18, .35, .8, m, .36, .6, 0));
  return place(W, g, x, z, ry);
}
export function bed(W, x, z, ry = 0, color = 0xe8e0d0) {
  const g = new THREE.Group();
  g.add(box(1.1, .35, 2, mat("darkwood"), 0, .25, 0)); g.add(box(1.05, .18, 1.9, mat("cloth", { color }), 0, .5, 0));
  g.add(box(.9, .14, .35, mat("cloth", { color: 0xffffff }), 0, .65, -.75)); g.add(box(1.1, 1.1, .08, mat("darkwood"), 0, .55, -1));
  return place(W, g, x, z, ry);
}
export function shelf(W, x, z, ry = 0, w = 1.4, h = 2, books = true) {
  const g = new THREE.Group(); const m = mat("darkwood");
  g.add(box(w, h, .05, m, 0, h / 2, -.17)); g.add(box(.05, h, .38, m, -w / 2, h / 2, 0)); g.add(box(.05, h, .38, m, w / 2, h / 2, 0));
  const n = Math.round(h / .45);
  for (let i = 0; i <= n; i++) {
    const y = i * h / n; g.add(box(w, .04, .36, m, 0, y + .02, 0));
    if (books && i < n) { let bx = -w / 2 + .06; while (bx < w / 2 - .1) { const bw = rr(.04, .09), bh = rr(.22, .36); g.add(box(bw, bh, .24, mat("paint", { color: [0x6b2a22, 0x2c3d5a, 0x3e5230, 0x7a5a2a, 0x4a2a40][Math.floor(rnd() * 5)] }), bx + bw / 2, y + .04 + bh / 2, 0, false)); bx += bw + .005; } }
  }
  return place(W, g, x, z, ry);
}
export function fireplace(W, x, z, ry = 0, lit = true) {
  const g = new THREE.Group(); const m = mat("stone");
  g.add(box(1.8, 1.2, .5, m, 0, .6, 0)); g.add(box(2, .12, .6, mat("darkwood"), 0, 1.25, .02));
  g.add(box(1, .8, .52, mat("iron"), 0, .45, .02));
  if (lit) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(.22, .5, 6), mat("fire")); f.position.set(0, .3, .2); g.add(f);
    const f2 = f.clone(); f2.scale.set(.7, .7, .7); f2.position.x = .2; g.add(f2);
    const L = new THREE.PointLight(0xff8a3a, 4, 7, 1.5); L.position.set(0, .6, .7); g.add(L);
    W.updaters?.push((t) => { L.intensity = 3.5 + Math.sin(t * 13) * .5 + Math.sin(t * 7.3) * .4; f.scale.y = 1 + Math.sin(t * 11) * .15; f2.scale.y = .7 + Math.sin(t * 9 + 1) * .12; });
  }
  // 壁爐上的擺設
  g.add(cyl(.05, .05, .25, mat("brass"), 8, -.6, 1.43, 0)); g.add(cyl(.05, .05, .25, mat("brass"), 8, .6, 1.43, 0));
  g.add(box(.3, .3, .08, mat("darkwood"), 0, 1.47, -.1));
  return place(W, g, x, z, ry);
}
export function lamp(W, x, z, y = .8, color = 0xffc070, I = 2.5, dist = 6) {
  const g = new THREE.Group();
  g.add(cyl(.08, .1, .05, mat("brass"), 10, 0, 0, 0)); g.add(cyl(.02, .02, .25, mat("brass"), 6, 0, .14, 0));
  const glass = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), mat("glow", { color })); glass.position.y = .32; g.add(glass);
  const L = new THREE.PointLight(color, I, dist, 1.6); L.position.y = .35; g.add(L);
  g.position.set(x, y, z); W.add(g); return g;
}
export function candle(W, x, z, y = .8) {
  const g = new THREE.Group(); g.add(cyl(.025, .025, .18, mat("paint", { color: 0xf2ead8 }), 6, 0, .09, 0));
  const fl = new THREE.Mesh(new THREE.SphereGeometry(.025, 6, 5), mat("glow", { color: 0xffb040 })); fl.scale.y = 1.8; fl.position.y = .21; g.add(fl);
  const L = new THREE.PointLight(0xffa040, 1.2, 3.5, 1.8); L.position.y = .25; g.add(L);
  g.position.set(x, y, z); W.add(g); W.updaters?.push((t) => { L.intensity = 1.1 + Math.sin(t * 17 + x) * .2; }); return g;
}
export function rug(W, x, z, w = 3, d = 2, ry = 0) { const m = box(w, .02, d, mat("rug"), 0, .015, 0, false); m.position.set(x, .015, z); m.rotation.y = ry; W.add(m); return m; }
export function desk(W, x, z, ry = 0) {
  const g = new THREE.Group(); const m = mat("darkwood");
  g.add(box(1.3, .06, .7, m, 0, .76, 0)); g.add(box(.4, .7, .66, m, -.42, .38, 0)); g.add(box(.4, .7, .66, m, .42, .38, 0));
  g.add(box(.5, .02, .35, mat("paper"), 0, .8, 0, false)); g.add(cyl(.03, .03, .06, mat("iron"), 6, .4, .82, -.15));
  return place(W, g, x, z, ry);
}
export function crate(W, x, z, s = .8, ry = 0) { return place(W, box(s, s, s, mat("wood", { rx: .5, ry: .5 }), 0, s / 2, 0), x, z, ry); }
export function barrel(W, x, z, s = 1) {
  const g = new THREE.Group(); g.add(cyl(.33 * s, .33 * s, .9 * s, mat("wood"), 14, 0, .45 * s, 0));
  const mid = cyl(.37 * s, .37 * s, .5 * s, mat("wood"), 14, 0, .45 * s, 0); g.add(mid);
  for (const y of [.12, .45, .78]) g.add(cyl(.375 * s, .375 * s, .04, mat("iron"), 14, 0, y * s, 0));
  return place(W, g, x, z, 0);
}
export function bottleRack(W, x, z, ry = 0) {
  const g = new THREE.Group(); const m = mat("darkwood"); g.add(box(1.8, 1.6, .4, m, 0, .8, -.05));
  for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const b = cyl(.04, .04, .3, mat("paint", { color: [0x234a2a, 0x3a2a18, 0x2a3a4a][(r + c) % 3] }), 6); b.rotation.x = Math.PI / 2; b.position.set(-.8 + c * .2, .2 + r * .3, .12); g.add(b); }
  return place(W, g, x, z, ry);
}
export function tree(W, x, z, s = 1, kind = "oak") {
  const g = new THREE.Group();
  g.add(cyl(.18 * s, .28 * s, 2.6 * s, mat("paint", { color: 0x4a3626 }), 8, 0, 1.3 * s, 0));
  const lc = kind === "pine" ? 0x2f4a2a : [0x4f6b33, 0x5a7838, 0x46602e][Math.floor(rnd() * 3)];
  if (kind === "pine") { for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.6 - i * .4) * s, 1.8 * s, 9), mat("leaf", { color: lc })); c.position.y = (2.4 + i * 1) * s; c.castShadow = true; g.add(c); } }
  else for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(.9, 1.4) * s, 1), mat("leaf", { color: lc })); sp.position.set(rr(-.8, .8) * s, rr(2.8, 3.8) * s, rr(-.8, .8) * s); sp.castShadow = true; g.add(sp); }
  W.add(g); g.position.set(x, 0, z); g.rotation.y = rnd() * 6; W.block?.(x - .35 * s, z - .35 * s, x + .35 * s, z + .35 * s);
  W.updaters?.push((t) => { g.rotation.z = Math.sin(t * .8 + x) * .015; });
  return g;
}
export function bush(W, x, z, s = 1, flowers = null) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) { const sp = new THREE.Mesh(new THREE.IcosahedronGeometry(rr(.35, .55) * s, 1), mat("leaf", { color: 0x4f6b33 })); sp.position.set(rr(-.3, .3) * s, .35 * s, rr(-.3, .3) * s); sp.castShadow = true; g.add(sp); }
  if (flowers) for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.06, 5, 4), mat("paint", { color: flowers })); f.position.set(rr(-.5, .5) * s, rr(.4, .8) * s, rr(-.5, .5) * s); g.add(f); }
  g.position.set(x, 0, z); W.add(g); return g;
}
export function flowerBed(W, x, z, w = 3, d = 1, colors = [0xd04a6a, 0xf0d050, 0xe8e8ff, 0x9a5ad0]) {
  const g = new THREE.Group(); g.add(box(w, .15, d, mat("dirt"), 0, .07, 0, false));
  for (let i = 0; i < w * d * 14; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.05, 5, 4), mat("paint", { color: colors[i % colors.length] })); f.position.set(rr(-w / 2, w / 2), rr(.2, .4), rr(-d / 2, d / 2)); g.add(f); const st = box(.015, .25, .015, mat("leaf"), f.position.x, .18, f.position.z, false); g.add(st); }
  g.position.set(x, 0, z); W.add(g); return g;
}
export function fence(W, x0, z0, x1, z1, color = 0xe8e2d0, h = 1) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / .5); const m = mat("paint", { color });
  const g = new THREE.Group();
  for (let i = 0; i <= n; i++) g.add(box(.07, h, .07, m, (i / n) * len, h / 2, 0));
  g.add(box(len, .06, .04, m, len / 2, h * .8, 0)); g.add(box(len, .06, .04, m, len / 2, h * .35, 0));
  g.position.set(x0, 0, z0); g.rotation.y = -Math.atan2(z1 - z0, x1 - x0); W.add(g); W.block?.(Math.min(x0, x1) - .1, Math.min(z0, z1) - .1, Math.max(x0, x1) + .1, Math.max(z0, z1) + .1);
  return g;
}
export function lampPost(W, x, z, lit = true) {
  const g = new THREE.Group(); g.add(cyl(.06, .09, 3.2, mat("iron"), 8, 0, 1.6, 0));
  const head = box(.3, .4, .3, mat("glow", { color: lit ? 0xffd080 : 0x555555 }), 0, 3.3, 0, false); g.add(head); g.add(box(.4, .06, .4, mat("iron"), 0, 3.52, 0));
  if (lit) { const L = new THREE.PointLight(0xffc070, 5, 10, 1.6); L.position.y = 3.2; g.add(L); }
  return place(W, g, x, z, 0, 0, true, .05);
}
export function boat(W, x, z, ry = 0, s = 1, upside = false) {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(-2 * s, 0); sh.quadraticCurveTo(-1.6 * s, -.9 * s, 0, -1 * s); sh.quadraticCurveTo(1.6 * s, -.9 * s, 2.2 * s, .1 * s); sh.lineTo(-2 * s, .1 * s);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.6 * s, bevelEnabled: false }); geo.translate(0, 0, -.8 * s);
  const hull = new THREE.Mesh(geo, mat("tar")); hull.castShadow = true; hull.receiveShadow = true;
  hull.position.y = upside ? .1 : 1 * s; if (upside) hull.rotation.x = Math.PI; g.add(hull);
  if (!upside) { const mast = cyl(.06, .06, 3 * s, mat("darkwood"), 6, .3 * s, 2.4 * s, 0); g.add(mast); }
  return place(W, g, x, z, ry);
}
export function cart(W, x, z, ry = 0, coach = false) {
  const g = new THREE.Group(); const m = mat(coach ? "paint" : "wood", coach ? { color: 0x6a1f1f } : {});
  if (coach) { g.add(box(1.6, 1.4, 2.6, m, 0, 1.4, 0)); g.add(box(1.7, .1, 2.7, mat("darkwood"), 0, 2.15, 0)); g.add(box(.02, .6, .8, mat("window"), .81, 1.6, 0, false)); g.add(box(.02, .6, .8, mat("window"), -.81, 1.6, 0, false)); for (let i = 0; i < 3; i++) g.add(box(.5, .4, .6, mat("wood"), rr(-.4, .4), 2.4, -.8 + i * .7)); }
  else { g.add(box(1.4, .4, 2.2, m, 0, .9, 0)); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const wh = new THREE.Mesh(new THREE.TorusGeometry(coach ? .5 : .45, .06, 6, 14), mat("darkwood")); wh.rotation.y = Math.PI / 2; wh.position.set(sx * (coach ? .88 : .78), coach ? .5 : .45, sz * .85); g.add(wh); }
  return place(W, g, x, z, ry);
}
export function horse(W, x, z, ry = 0, color = 0x5a3a24) {
  const g = new THREE.Group(); const m = mat("paint", { color });
  g.add(box(.55, .6, 1.5, m, 0, 1.2, 0)); const neck = box(.3, .7, .3, m, 0, 1.6, .75); neck.rotation.x = .5; g.add(neck); g.add(box(.25, .3, .55, m, 0, 1.9, 1.05));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(.12, .9, .12, m, sx * .18, .45, sz * .55));
  g.add(box(.08, .6, .08, mat("paint", { color: 0x221810 }), 0, 1.1, -.8));
  return place(W, g, x, z, ry);
}
export function rock(W, x, z, s = 1) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat("rock")); m.scale.y = .6; m.position.set(x, s * .3, z); m.rotation.y = rnd() * 6; m.castShadow = true; m.receiveShadow = true; W.add(m); W.block?.(x - s * .8, z - s * .8, x + s * .8, z + s * .8); return m;
}
export function sign(W, x, z, ry, text, w = 2) {
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d");
  g.fillStyle = "#2a1c10"; g.fillRect(0, 0, 512, 128); g.strokeStyle = "#c9a45a"; g.lineWidth = 6; g.strokeRect(6, 6, 500, 116);
  g.fillStyle = "#e8cf8a"; g.font = "bold 52px serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: t, roughness: .8 }));
  m.position.set(x, 2.9, z); m.rotation.y = ry; W.add(m); return m;
}
// 簡單的水面（動態波紋 shader）
export function water(W, w, d, x = 0, z = 0, y = -.05, stormy = false) {
  const geo = new THREE.PlaneGeometry(w, d, 120, 120);
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, storm: { value: stormy ? 1 : 0 }, sky: { value: new THREE.Color(0x9fb8c8) }, deep: { value: new THREE.Color(0x24414c) } },
    vertexShader: `uniform float t; uniform float storm; varying float h; varying vec3 wp;
      void main(){ vec3 p=position; float a=mix(.12,.7,storm);
        h = sin(p.x*.35+t*1.3)*a + sin(p.y*.5+t*1.7)*a*.6 + sin((p.x+p.y)*.9+t*2.3)*a*.3;
        p.z += h; vec4 w=modelMatrix*vec4(p,1.); wp=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 sky; uniform vec3 deep; uniform float storm; varying float h; varying vec3 wp;
      void main(){ vec3 V=normalize(cameraPosition-wp); float f=pow(1.-max(V.y,0.),3.);
        vec3 c=mix(deep,sky,clamp(f+h*.4,0.,1.)); c+=smoothstep(.25,.6,h)*mix(.35,.8,storm);
        gl_FragColor=vec4(c,.92); }`,
    transparent: true,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); W.add(mesh);
  W.updaters.push((t) => { m.uniforms.t.value = t; });
  W.water = m; return mesh;
}
// 用 2D 背景圖做的遠景布幕（彎曲）
export function backdrop(W, url, r = 40, h = 22, y = -1) {
  const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.CylinderGeometry(r, r, h, 48, 1, true, -Math.PI / 2 - .9, 1.8);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false }));
  m.position.y = y + h / 2; W.add(m); return m;
}
// 可撿的回憶物件（發光小物）
export function memento(W, id, x, z, y, label, text) {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc060, emissiveIntensity: 1.4 }));
  g.add(gem); const L = new THREE.PointLight(0xffd080, 1.2, 3); g.add(L);
  g.position.set(x, y, z); W.add(g);
  W.updaters.push((t) => { gem.rotation.y = t * 1.5; gem.position.y = Math.sin(t * 2 + x) * .06; });
  W.items.push({ id, x, z, obj: g, label, text });
  return g;
}
// 推動劇情的關鍵物品（藍白色光，只在需要它的時候出現）
export function quest(W, id, x, z, y, label, text) {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.18, 0), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, emissive: 0x7ac0ff, emissiveIntensity: 2 }));
  g.add(gem); const L = new THREE.PointLight(0x9ad0ff, 2.5, 4); g.add(L);
  const halo = new THREE.Mesh(new THREE.RingGeometry(.28, .34, 24), new THREE.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: .7, side: THREE.DoubleSide })); g.add(halo);
  g.position.set(x, y, z); g.visible = false; W.add(g);
  W.updaters.push((t) => { gem.rotation.y = t * 2.2; gem.position.y = Math.sin(t * 2.5) * .08; halo.rotation.x = t; halo.rotation.y = t * .7; });
  W.quests.push({ id, x, z, obj: g, label, text, quest: true });
  return g;
}
export { THREE, rr, hex };
