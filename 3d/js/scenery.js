// 畫面升級：天空雲層、遠山與樹林、草叢野花、煙囪炊煙、路人、飛鳥
import * as THREE from "three";
import { Person } from "./people.js";

const isTouch = matchMedia("(pointer:coarse)").matches;
const R = () => Math.random();

// ---------------- 天空（漸層＋太陽光暈＋飄動的雲＋夜晚星星）
export function makeSky(scene) {
  const u = {
    top: { value: new THREE.Color(0x5a8cc4) }, bot: { value: new THREE.Color(0xdbe6ec) },
    sunDir: { value: new THREE.Vector3(.3, .5, .2).normalize() }, sunCol: { value: new THREE.Color(0xfff0d0) },
    time: { value: 0 }, cloud: { value: .45 }, night: { value: 0 }, grey: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `
      uniform vec3 top, bot, sunCol, sunDir; uniform float time, cloud, night, grey; varying vec3 p;
      float h21(vec2 q){ return fract(sin(dot(q, vec2(127.1,311.7)))*43758.5453); }
      float nz(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
        return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 q){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*nz(q); q*=2.03; a*=.5; } return s; }
      void main(){
        float h = p.y;
        vec3 col = mix(bot, top, pow(clamp(h*1.35, 0., 1.), .55));
        float s = max(dot(p, sunDir), 0.);
        col += sunCol * (pow(s, 900.)*3. + pow(s, 40.)*.35 + pow(s, 6.)*.12) * (1. - night*.85) * (1.-grey*.8);
        if (h > 0.) {
          vec2 uv = p.xz / (h + .18) * .9 + vec2(time*.006, time*.002);
          float c = fbm(uv*1.6) + .5*fbm(uv*4.3 + 7.);
          float cov = smoothstep(1.25 - cloud*.9, 1.55 - cloud*.7, c) * smoothstep(.0, .22, h);
          vec3 lit = mix(vec3(1.), sunCol, .25) * (1. - night*.82);
          vec3 shade = mix(bot, vec3(.45,.48,.55), .5) * (1. - night*.8);
          vec3 cc = mix(shade, lit, smoothstep(.9, 1.6, c + s*.4));
          col = mix(col, cc, cov * .92);
          float st = step(.9965, h21(floor(p.xz/(h+.05)*180.))) * night * (1. - cov) * smoothstep(.05,.3,h);
          col += vec3(st);
        }
        gl_FragColor = vec4(col, 1.);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), m);
  dome.renderOrder = -1; scene.add(dome);
  return { dome, u };
}
export function skyWeather(sky, time, w, topC, botC, sunCol) {
  const u = sky.u; u.top.value.copy(topC); u.bot.value.copy(botC); u.sunCol.value.copy(sunCol);
  u.night.value = time === "night" ? 1 : 0;
  const bad = w === "rain" || w === "storm" || w === "fog" || w === "snow";
  u.cloud.value = w === "storm" ? 1.25 : bad ? 1.05 : time === "dusk" ? .55 : .42;
  u.grey.value = bad ? 1 : 0;
}

// ---------------- 遠景：三層山丘剪影＋一圈樹林（在霧裡淡淡出現，讓地平線不再空白）
export function makeDistance(scene) {
  const g = new THREE.Group(); g.userData.kind = "distance";
  const layers = [[135, 10, 0x5d7461], [165, 16, 0x6f8592], [200, 26, 0x8da0ae]];
  for (const [rad, amp, col] of layers) {
    const N = 180, pos = [], idx = [];
    const ph = R() * 10;
    for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2;
      const hgt = amp * (.55 + .3 * Math.sin(a * 3 + ph) + .2 * Math.sin(a * 7.3 + ph * 2) + .12 * Math.sin(a * 17 + ph));
      const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      pos.push(x, -6, z, x, hgt, z);
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: true }));
    mesh.renderOrder = -0.5; g.add(mesh);
  }
  // 樹林（尖的松樹和圓的闊葉樹混在一起）
  const n = isTouch ? 140 : 280;
  const cone = new THREE.ConeGeometry(2.4, 8, 7); cone.translate(0, 4, 0);
  const ball = new THREE.IcosahedronGeometry(3.2, 1); ball.translate(0, 5, 0);
  const tmA = new THREE.InstancedMesh(cone, new THREE.MeshLambertMaterial({ color: 0x3f5f48 }), n);
  const tmB = new THREE.InstancedMesh(ball, new THREE.MeshLambertMaterial({ color: 0x4f7046, flatShading: true }), n);
  const o = new THREE.Object3D(); let ia = 0, ib = 0;
  for (let i = 0; i < n * 2; i++) {
    const a = R() * Math.PI * 2, rad = 112 + R() * 34, s = .7 + R() * .8;
    o.position.set(Math.cos(a) * rad, -1.5, Math.sin(a) * rad); o.scale.set(s, s * (.8 + R() * .5), s); o.rotation.y = R() * 6; o.updateMatrix();
    if (R() < .45) { if (ia < n) tmA.setMatrixAt(ia++, o.matrix); } else if (ib < n) tmB.setMatrixAt(ib++, o.matrix);
  }
  tmA.count = ia; tmB.count = ib; g.add(tmA);
  const tm = tmB;
  g.add(tm);
  // 城市剪影（倫敦等城鎮用）：維多利亞式的斜屋頂、煙囪、教堂尖塔和聖保羅大教堂圓頂
  const town = new THREE.Group();
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
  const roofG = new THREE.ConeGeometry(.72, .45, 4); roofG.rotateY(Math.PI / 4); roofG.translate(0, .225, 0);
  const tn = isTouch ? 110 : 200;
  const mW = new THREE.MeshLambertMaterial({ color: 0x6a5f55 }), mR = new THREE.MeshLambertMaterial({ color: 0x46403c });
  const bm = new THREE.InstancedMesh(box, mW, tn), rm = new THREE.InstancedMesh(roofG, mR, tn), cm = new THREE.InstancedMesh(box, mR, tn);
  for (let i = 0; i < tn; i++) {
    const a = i / tn * Math.PI * 2 + R() * .015, rad = 78 + R() * 22, w = 5 + R() * 6, d = 5 + R() * 3, h = 5 + R() * 5;
    const px = Math.cos(a) * rad, pz = Math.sin(a) * rad;
    o.position.set(px, -1, pz); o.rotation.set(0, -a, 0); o.scale.set(d, h, w); o.updateMatrix(); bm.setMatrixAt(i, o.matrix);
    o.position.y = h - 1; o.scale.set(d * 1.05, 2 + R() * 2, w * 1.05); o.updateMatrix(); rm.setMatrixAt(i, o.matrix);
    o.position.y = h - 1; o.scale.set(.8, 2.6 + R() * 1.5, .8); o.updateMatrix(); cm.setMatrixAt(i, o.matrix);
  }
  town.add(bm, rm, cm);
  const spire = new THREE.ConeGeometry(1.4, 13, 4); spire.translate(0, 6.5, 0);
  for (const a of [.6, 2.3, 4.4]) { const t = new THREE.Mesh(box, mR); t.scale.set(3.5, 14, 3.5); t.position.set(Math.cos(a) * 90, -1, Math.sin(a) * 90); const sp = new THREE.Mesh(spire, mR); sp.position.set(t.position.x, 13, t.position.z); town.add(t, sp); }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mR); dome.position.set(Math.cos(3.3) * 105, 16, Math.sin(3.3) * 105);
  const drum = new THREE.Mesh(box, mW); drum.scale.set(14, 17, 14); drum.position.set(dome.position.x, -1, dome.position.z); town.add(drum, dome);
  town.visible = false; g.add(town); g.userData.town = town;
  scene.add(g);
  return g;
}

// ---------------- 草叢與野花：撒在草地上，避開道路、建築和水
function bladeTex(flower) {
  const c = document.createElement("canvas"); c.width = 64; c.height = 64; const x = c.getContext("2d");
  if (!flower) { c.width = c.height = 128; x.scale(2, 2);
    for (let i = 0; i < 22; i++) {
      const bx = 6 + R() * 52, lean = (R() - .5) * 18, hgt = 30 + R() * 30;
      const gr = x.createLinearGradient(0, 64, 0, 64 - hgt); gr.addColorStop(0, "#4a6430"); gr.addColorStop(.5, "#6e8a40"); gr.addColorStop(1, R() < .5 ? "#cfe58a" : "#a9cf66");
      x.strokeStyle = gr; x.lineWidth = 1.2 + R() * 1.8; x.beginPath(); x.moveTo(bx, 64); x.quadraticCurveTo(bx + lean * .3, 64 - hgt * .6, bx + lean, 64 - hgt); x.stroke();
    }
  } else {
    x.strokeStyle = "#4a6a2a"; x.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = 10 + R() * 44, top = 18 + R() * 26; x.beginPath(); x.moveTo(bx, 64); x.lineTo(bx + (R() - .5) * 8, top); x.stroke();
      x.fillStyle = "#fff"; x.beginPath(); x.arc(bx, top, 4 + R() * 2, 0, 7); x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function scatterGrass(W) {
  const grounds = []; const blockers = [];
  W.root.traverse((o) => { if (o.userData && o.userData.ground) (o.userData.ground === "grass" ? grounds : blockers).push(o.userData); });
  if (!grounds.length) return;
  const inside = (b, x, z, pad) => Math.abs(x - b.x) < b.w / 2 + pad && Math.abs(z - b.z) < b.d / 2 + pad;
  const ok = (x, z) => {
    for (const b of blockers) if (inside(b, x, z, .4)) return false;
    for (const b of (W.foot || [])) if (inside(b, x, z, .6)) return false;
    for (const c of W.colliders) if (x > c.x0 - .5 && x < c.x1 + .5 && z > c.z0 - .5 && z < c.z1 + .5) return false;
    return true;
  };
  const geo = new THREE.PlaneGeometry(.6, .5); geo.translate(0, .25, 0);
  const g2 = geo.clone().rotateY(Math.PI / 2); const both = mergeTwo(geo, g2);
  const kinds = [
    { tex: bladeTex(false), per: isTouch ? 1.4 : 2.4, cols: [0xd8e4c0, 0xc8d8a8, 0xb8c898], s: [.35, .8] },
    { tex: bladeTex(true), per: isTouch ? .03 : .06, cols: [0xffffff, 0xffe070, 0xff9ab8, 0xc8a8ff], s: [.6, 1] },
  ];
  for (const k of kinds) {
    let total = 0; for (const gr of grounds) total += gr.w * gr.d;
    const n = Math.min(isTouch ? 6000 : 16000, Math.floor(total * k.per));
    const mesh = new THREE.InstancedMesh(both, new THREE.MeshLambertMaterial({ map: k.tex, alphaTest: .45, side: THREE.DoubleSide }), n);
    const o = new THREE.Object3D(); const col = new THREE.Color(); let placed = 0, tries = 0;
    while (placed < n && tries < n * 4) {
      tries++;
      const gr = grounds[Math.floor(R() * grounds.length)];
      const x = gr.x + (R() - .5) * gr.w, z = gr.z + (R() - .5) * gr.d;
      if (!ok(x, z)) continue;
      const s = k.s[0] + R() * (k.s[1] - k.s[0]);
      o.position.set(x, gr.y || 0, z); o.rotation.y = R() * 3; o.scale.set(s, s * (.8 + R() * .5), s); o.updateMatrix();
      mesh.setMatrixAt(placed, o.matrix); mesh.setColorAt(placed, col.set(k.cols[Math.floor(R() * k.cols.length)])); placed++;
    }
    mesh.count = placed; mesh.receiveShadow = true; W.add(mesh);
  }
}
function mergeTwo(a, b) {
  const g = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const A = a.attributes[name].array, B = b.attributes[name].array; const arr = new Float32Array(A.length + B.length); arr.set(A); arr.set(B, A.length);
    g.setAttribute(name, new THREE.BufferAttribute(arr, a.attributes[name].itemSize));
  }
  const ia = a.index.array, ib = b.index.array, off = a.attributes.position.count; const idx = new Uint16Array(ia.length + ib.length); idx.set(ia); for (let i = 0; i < ib.length; i++) idx[ia.length + i] = ib[i] + off;
  g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
}

// ---------------- 煙囪炊煙
let puffTex = null;
function smokeTex() {
  if (puffTex) return puffTex;
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
  const g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, "rgba(235,235,235,.8)"); g.addColorStop(1, "rgba(235,235,235,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); puffTex = new THREE.CanvasTexture(c); return puffTex;
}
export function addSmoke(W, parent, x, y, z) {
  const puffs = [];
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), transparent: true, depthWrite: false, opacity: 0 }));
    s.position.set(x, y, z); s.userData.t = i / 6; parent.add(s); puffs.push(s);
  }
  W.updaters.push((T, dt) => {
    for (const s of puffs) {
      s.userData.t = (s.userData.t + dt * .12) % 1; const k = s.userData.t;
      s.position.set(x + k * 1.6, y + k * 4.5, z + Math.sin(k * 6 + x) * .4);
      const sc = .6 + k * 2.6; s.scale.set(sc, sc, sc); s.material.opacity = Math.sin(k * Math.PI) * .45;
    }
  });
}

// ---------------- 路人：在街道上散步的鎮民（只在城鎮地圖）
const TOWN = { londonst: 9, canterbury: 8, yarmouth: 6, dock: 7, warehouse: 4, road: 3, dover: 3 };
export function spawnWalkers(W, mapId, blockedAt) {
  const n = TOWN[mapId]; if (!n) return [];
  const ids = mapId === "yarmouth" || mapId === "dock" ? ["fisher", "villager", "villager_f", "fisher", "boy"] : ["villager", "villager_f", "villager", "villager_f", "boy", "schoolboy"];
  const b = W.bounds, list = [];
  const pick = () => { for (let i = 0; i < 40; i++) { const x = b.x0 + 3 + R() * (b.x1 - b.x0 - 6), z = b.z0 + 3 + R() * (b.z1 - b.z0 - 6); if (!blockedAt(x, z, .4)) return [x, z]; } return null; };
  for (let i = 0; i < (isTouch ? Math.ceil(n * .6) : n); i++) {
    const at = pick(); if (!at) continue;
    const p = new Person(ids[i % ids.length]); p.root.position.set(at[0], 0, at[1]); W.add(p.root);
    list.push({ p, tx: at[0], tz: at[1], wait: R() * 3, sp: .9 + R() * .5 });
  }
  W.updaters.push((T, dt) => {
    for (const w of list) {
      const pos = w.p.root.position; pos.y = W.heightAt ? W.heightAt(pos.x, pos.z) : 0;
      if (w.wait > 0) { w.wait -= dt; w.p.speed = 0; w.p.update(dt, T); continue; }
      const dx = w.tx - pos.x, dz = w.tz - pos.z, d = Math.hypot(dx, dz);
      if (d < .4) { w.wait = 1 + R() * 4; const nt = pick(); if (nt) { w.tx = nt[0]; w.tz = nt[1]; } w.p.speed = 0; w.p.update(dt, T); continue; }
      const nx = pos.x + dx / d * w.sp * dt, nz = pos.z + dz / d * w.sp * dt;
      if (blockedAt(nx, nz, .3)) { const nt = pick(); if (nt) { w.tx = nt[0]; w.tz = nt[1]; } w.wait = .5; continue; }
      pos.x = nx; pos.z = nz;
      let want = Math.atan2(dx, dz), r = want - w.p.root.rotation.y; while (r > Math.PI) r -= Math.PI * 2; while (r < -Math.PI) r += Math.PI * 2;
      w.p.root.rotation.y += r * Math.min(1, dt * 5); w.p.speed = w.sp; w.p.update(dt, T);
    }
  });
  return list;
}

// ---------------- 飛鳥（白天晴天，遠處盤旋）
export function makeBirds(scene) {
  const g = new THREE.Group(); const birds = [];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-.6, 0, .1, 0, 0, -.1, 0, 0, .1, .6, 0, .1, 0, 0, -.1, 0, 0, .1], 3));
  const m = new THREE.MeshBasicMaterial({ color: 0x2a2a2a, side: THREE.DoubleSide, fog: true });
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(geo, m); b.userData = { a: R() * 6, r: 20 + R() * 25, h: 18 + R() * 10, s: .15 + R() * .1, f: R() * 6, cx: (R() - .5) * 30, cz: (R() - .5) * 30 }; g.add(b); birds.push(b); }
  scene.add(g);
  g.userData.tick = (T, dt) => {
    for (const b of birds) {
      const u = b.userData; u.a += u.s * dt;
      b.position.set(u.cx + Math.cos(u.a) * u.r, u.h + Math.sin(u.a * 3) * 1.5, u.cz + Math.sin(u.a) * u.r);
      b.rotation.y = -u.a; const fl = Math.abs(Math.sin(T * 7 + u.f));
      b.scale.set(1.4 * (.45 + .55 * fl), 1, 1.4); b.position.y += fl * .15;
    }
  };
  return g;
}
