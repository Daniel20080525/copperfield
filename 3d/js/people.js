// 人物：先用程式做的低多邊形人形（暫代），之後若 models/<id>.glb 存在就換成 Meshy 做的 3D 模型
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as skClone } from "three/addons/utils/SkeletonUtils.js";

// 外觀：h 身高、coat 上衣、legs 下身、skirt 是否穿裙、hair 髮色、hat 帽型
const A = (h, coat, legs, hair, o = {}) => ({ h, coat, legs, hair, ...o });
export const APPEAR = {
  david_child: A(1.15, 0x4a5a78, 0x3a3a48, 0x7a4a26, { model: "david_child" }),
  david_teen: A(1.55, 0x3d4a66, 0x34323c, 0x7a4a26, { model: "david_teen" }),
  david: A(1.78, 0x2f2a34, 0x2c2a30, 0x6a3e20, { model: "david_adult" }),
  clara: A(1.62, 0xe8dcc8, 0xd8c8b0, 0xb06a34, { skirt: true, hat: "cap" }),
  peggotty: A(1.6, 0x8a4a3a, 0x6a4a3a, 0x5a3a24, { skirt: true, hat: "cap", wide: 1.25, apron: 0xf0ead8 }),
  murdstone: A(1.86, 0x1d1c22, 0x1a1a1e, 0x141414, { hat: "top", mean: true, eye: 0x1a1a1a }),
  jane: A(1.72, 0x2a2430, 0x2a2430, 0x1a1a1a, { skirt: true, hat: "bonnet", hatc: 0x222222, mean: true }),
  danpeg: A(1.85, 0x2f4766, 0x3a3a36, 0x6a6a62, { hat: "sou", hatc: 0x2a3a4a, wide: 1.2, beard: true, old: true }),
  emily_child: A(1.1, 0x7fa3c8, 0x7fa3c8, 0xd9b060, { skirt: true }),
  emily: A(1.62, 0x6b8fb3, 0x6b8fb3, 0xd9b060, { skirt: true, hat: "bonnet", hatc: 0xe8dcc0, eye: 0x3a6aa0 }),
  ham: A(1.92, 0x5a6a48, 0x3a3a34, 0x5a3a20, { hat: "sou", hatc: 0x3a4a2a, wide: 1.2 }),
  gummidge: A(1.58, 0x4a3a3a, 0x3a3030, 0x9a9a9a, { model: "villager_f", tint: 0x9a8a9a, skirt: true, hat: "cap", shawl: 0x6a5a4a, old: true }),
  steerforth: A(1.84, 0x4a2a4a, 0xd8d0c0, 0x2a1a12),
  traddles: A(1.7, 0x5a5a32, 0x4a4a3a, 0x8a5a2a),
  creakle: A(1.7, 0x2a1e1e, 0x1e1a1a, 0xc0c0c0, { wide: 1.35, bald: true, mean: true, old: true }),
  mell: A(1.75, 0x4a4030, 0x3a3428, 0x6a4a2a, { model: "villager", tint: 0x8a8a9a, thin: true }),
  barkis: A(1.72, 0x6a5038, 0x4a3a2a, 0x7a6a5a, { hat: "top", hatc: 0x3a2a1a, wide: 1.15 }),
  micawber: A(1.7, 0x6a4a2a, 0xc8b890, 0x5a4a3a, { bald: true, wide: 1.3, hat: "top" }),
  mrsmicawber: A(1.62, 0x6a4a5a, 0x6a4a5a, 0x4a3020, { skirt: true, hat: "bonnet", hatc: 0x9a7a6a }),
  betsey: A(1.66, 0x3f5232, 0x3f5232, 0xb8b0a0, { skirt: true, hat: "bonnet", hatc: 0x2a2a2a, old: true }),
  dick: A(1.74, 0x6a6a7a, 0x8a8478, 0xd8d0c8, { old: true }),
  wickfield: A(1.78, 0x2a2a30, 0x2a2a30, 0xd0ccc4, { old: true }),
  agnes_child: A(1.25, 0x5a6a8a, 0x5a6a8a, 0x3a2a1a, { model: "emily_child", tint: 0x9aa8d0, skirt: true }),
  agnes: A(1.65, 0x4a5a7a, 0x4a5a7a, 0x3a2a1a, { skirt: true }),
  uriah: A(1.9, 0x1e1e22, 0x1e1e22, 0xb04a2a, { thin: true, mean: true, eye: 0x8a2a1a }),
  mrsheep: A(1.6, 0x1e1e22, 0x1e1e22, 0x6a5a4a, { model: "villager_f", tint: 0x707078, skirt: true, hat: "cap", hatc: 0x2a2a2a }),
  strong: A(1.72, 0x3a3030, 0x2a2626, 0xd0d0d0, { model: "creakle", tint: 0xc8c0b8, old: true }),
  annie: A(1.62, 0xd8c8d8, 0xd8c8d8, 0x6a4a2a, { model: "clara", tint: 0xe8d8f0, skirt: true }),
  spenlow: A(1.72, 0x22222a, 0x22222a, 0x8a8a8a, { model: "wickfield", tint: 0x9a9aa8, hat: "top" }),
  dora: A(1.52, 0xf0d8e0, 0xf0d8e0, 0xe0b860, { skirt: true, hat: "bonnet", hatc: 0xf0e0c0, eye: 0x3a6aa0 }),
  mrssteerforth: A(1.66, 0x5a2a3a, 0x5a2a3a, 0xd0c8c0, { model: "betsey", tint: 0xb08890, skirt: true, old: true }),
  rosa: A(1.66, 0x3a2a3a, 0x3a2a3a, 0x1a1414, { model: "jane", tint: 0xb89aa8, skirt: true }),
  littimer: A(1.78, 0x1a1a22, 0x1a1a22, 0x3a3a3a, { model: "villager", tint: 0x606070 }),
  martha: A(1.6, 0x5a4a4a, 0x4a3a3a, 0x5a3a2a, { model: "villager_f", tint: 0xa89080, skirt: true, shawl: 0x5a5040 }),
  aunts: A(1.6, 0x6a5a7a, 0x6a5a7a, 0xc0bcb4, { model: "villager_f", tint: 0xb8a8c8, skirt: true, hat: "bonnet", hatc: 0x8a6a8a, old: true }),
  boy: A(1.4, 0x5a4a3a, 0x4a3a2a, 0x3a2a1a, { hat: "cap2" }),
  villager: A(1.72, 0x5a5048, 0x3a3630, 0x4a3a2a, { hat: "cap2" }),
  villager_f: A(1.6, 0x7a6a5a, 0x7a6a5a, 0x5a3a2a, { skirt: true, hat: "cap" }),
  fisher: A(1.78, 0x3a4a5a, 0x3a3a36, 0x5a4a3a, { hat: "sou", hatc: 0x3a4a2a }),
  schoolboy: A(1.35, 0x3a3a4a, 0x2a2a30, 0x6a4a2a, { model: "boy", tint: 0x9098b0 }),
};
const SKIN = 0xf0c8a8;

// 名牌
function nameTag(text, color = "#3a2410") {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d");
  g.fillStyle = "rgba(25,18,10,.72)"; g.beginPath(); g.roundRect(4, 8, 248, 48, 22); g.fill();
  g.fillStyle = "#f5e6c0"; g.font = "bold 30px 'Noto Serif TC',serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 33);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(1.1, .275, 1); s.renderOrder = 10;
  return s;
}

// 臉：畫在頭部球體上的貼圖（眼白、虹膜、睫毛、眉毛、鼻子、嘴巴、腮紅）
const FACE = {};
function faceTex(ap) {
  const key = [ap.hair, ap.eye || 0, ap.skirt ? 1 : 0, ap.old ? 1 : 0, ap.mean ? 1 : 0].join();
  if (FACE[key]) return FACE[key];
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#f0c8a8"; g.fillRect(0, 0, 512, 256);
  const cx = 128, ey = 146, hair = "#" + new THREE.Color(ap.hair).getHexString(), iris = "#" + new THREE.Color(ap.eye || 0x4a3420).getHexString();
  g.save(); g.translate(cx, ey + 10); g.scale(1.35, 1.35); g.translate(-cx, -ey - 10);
  // 腮紅
  for (const sx of [-1, 1]) { const gr = g.createRadialGradient(cx + sx * 40, ey + 34, 2, cx + sx * 40, ey + 34, 20); gr.addColorStop(0, ap.skirt ? "rgba(230,120,120,.45)" : "rgba(220,130,110,.25)"); gr.addColorStop(1, "rgba(230,120,120,0)"); g.fillStyle = gr; g.fillRect(cx + sx * 40 - 22, ey + 12, 44, 44); }
  for (const sx of [-1, 1]) {
    const x = cx + sx * 24;
    g.fillStyle = "#fffaf2"; g.beginPath(); g.ellipse(x, ey, 11, ap.mean ? 5 : 8, 0, 0, 7); g.fill();
    g.fillStyle = iris; g.beginPath(); g.arc(x + sx * .5, ey + 1, 6.2, 0, 7); g.fill();
    g.fillStyle = "#120c08"; g.beginPath(); g.arc(x + sx * .5, ey + 1, 3, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(x - 2, ey - 2, 1.8, 0, 7); g.fill();
    g.strokeStyle = "#2a1a10"; g.lineWidth = ap.skirt ? 3 : 2.2; g.beginPath(); g.ellipse(x, ey, 11.5, ap.mean ? 5.5 : 8.5, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    // 眉毛
    g.strokeStyle = hair; g.lineWidth = ap.skirt ? 3 : 4.5; g.beginPath();
    if (ap.mean) { g.moveTo(x - sx * 13, ey - 16); g.lineTo(x + sx * 11, ey - 10); } else { g.moveTo(x - 12, ey - 14 + (sx > 0 ? 0 : 0)); g.quadraticCurveTo(x, ey - 20, x + 12, ey - 14); }
    g.stroke();
    if (ap.old) { g.strokeStyle = "rgba(120,70,50,.45)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + sx * 14, ey + 2); g.lineTo(x + sx * 20, ey - 2); g.moveTo(x + sx * 14, ey + 6); g.lineTo(x + sx * 20, ey + 6); g.stroke(); }
  }
  // 鼻子
  g.strokeStyle = "rgba(150,90,70,.7)"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx - 2, ey + 6); g.quadraticCurveTo(cx + 6, ey + 22, cx - 3, ey + 26); g.stroke();
  // 嘴巴
  g.strokeStyle = ap.skirt ? "#b0505a" : "#8a4a3a"; g.lineWidth = 3; g.beginPath();
  if (ap.mean) { g.moveTo(cx - 12, ey + 44); g.lineTo(cx + 12, ey + 42); } else { g.moveTo(cx - 11, ey + 40); g.quadraticCurveTo(cx, ey + 47, cx + 11, ey + 40); }
  g.stroke();
  if (ap.skirt) { g.fillStyle = "rgba(200,90,100,.5)"; g.beginPath(); g.ellipse(cx, ey + 43, 7, 2.5, 0, 0, 7); g.fill(); }
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; FACE[key] = t; return t;
}
function buildProcedural(ap) {
  const g = new THREE.Group(); const H = ap.h, k = H / 1.75, wd = (ap.wide || 1) * (ap.thin ? .85 : 1);
  const M = (c, r = .85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; };
  const legLen = .82 * k, torso = .62 * k, headR = .13 * k + .03;
  const rig = { legs: [], arms: [] };
  if (ap.skirt) {
    const sk = part(new THREE.CylinderGeometry(.16 * k * wd, .36 * k * wd, legLen + .05, 14), M(ap.legs), 0, legLen / 2, 0); g.add(sk);
    if (ap.apron) g.add(part(new THREE.BoxGeometry(.32 * k * wd, legLen * .8, .02), M(ap.apron), 0, legLen * .55, .3 * k * wd * .8));
  } else {
    for (const sx of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(sx * .09 * k * wd, legLen, 0);
      piv.add(part(new THREE.CylinderGeometry(.065 * k, .055 * k, legLen, 8), M(ap.legs), 0, -legLen / 2, 0));
      piv.add(part(new THREE.BoxGeometry(.1 * k, .07 * k, .22 * k), M(0x1e1612), 0, -legLen + .03, .05 * k));
      g.add(piv); rig.legs.push(piv);
    }
  }
  const body = part(new THREE.CylinderGeometry(.15 * k * wd, .17 * k * wd, torso, 12), M(ap.coat), 0, legLen + torso / 2, 0); g.add(body);
  if (!ap.skirt) g.add(part(new THREE.CylinderGeometry(.17 * k * wd, .19 * k * wd, .28 * k, 12), M(ap.coat), 0, legLen + .02, 0)); // 外套下擺
  if (ap.shawl) g.add(part(new THREE.ConeGeometry(.26 * k * wd, .3 * k, 12), M(ap.shawl), 0, legLen + torso - .08, 0));
  g.add(part(new THREE.CylinderGeometry(.05 * k, .05 * k, .08 * k, 8), M(0xf2ede0), 0, legLen + torso + .02, 0)); // 領子
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * .2 * k * wd, legLen + torso - .05, 0);
    piv.add(part(new THREE.CylinderGeometry(.05 * k, .045 * k, .58 * k, 8), M(ap.coat), 0, -.29 * k, 0));
    piv.add(part(new THREE.SphereGeometry(.045 * k, 8, 6), M(SKIN), 0, -.6 * k, 0));
    g.add(piv); rig.arms.push(piv);
  }
  const hy = legLen + torso + .08 * k + headR;
  const head = part(new THREE.SphereGeometry(headR, 24, 16), new THREE.MeshStandardMaterial({ map: faceTex(ap), roughness: .7 }), 0, hy, 0); head.scale.set(.92, 1.05, .95); g.add(head);
  // 耳朵、脖子
  for (const sx of [-1, 1]) { const ear = part(new THREE.SphereGeometry(headR * .22, 8, 6), M(SKIN, .7), sx * headR * .9, hy, 0); ear.scale.set(.5, 1, .8); g.add(ear); }
  g.add(part(new THREE.CylinderGeometry(headR * .38, headR * .42, .1 * k, 10), M(SKIN, .7), 0, hy - headR * .95, 0));
  // 頭髮
  if (!ap.bald) { const hr = part(new THREE.SphereGeometry(headR * 1.06, 14, 10, 0, Math.PI * 2, 0, Math.PI * .47), M(ap.hair, .9), 0, hy + .01, -.01); g.add(hr); if (ap.skirt) g.add(part(new THREE.SphereGeometry(headR * .55, 10, 8), M(ap.hair, .9), 0, hy - .02, -headR * .9)); }
  else g.add(part(new THREE.TorusGeometry(headR * .9, .03, 6, 14, Math.PI), M(ap.hair), 0, hy - .02, -.02));
  if (ap.beard) g.add(part(new THREE.SphereGeometry(headR * .75, 10, 8, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55), M(ap.hair), 0, hy - .04, .04));
  // 帽子
  const hc = ap.hatc ?? 0x1e1a18;
  if (ap.hat === "top") { g.add(part(new THREE.CylinderGeometry(headR * 1.5, headR * 1.5, .02, 14), M(hc), 0, hy + headR * .75, 0)); g.add(part(new THREE.CylinderGeometry(headR * .9, headR * .95, .26 * k, 14), M(hc), 0, hy + headR * .75 + .13 * k, 0)); }
  if (ap.hat === "bonnet") g.add(part(new THREE.SphereGeometry(headR * 1.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * .6), M(hc), 0, hy + .02, -.03));
  if (ap.hat === "cap") g.add(part(new THREE.SphereGeometry(headR * 1.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * .5), M(ap.hatc ?? 0xf4efe4), 0, hy + .03, -.02));
  if (ap.hat === "sou") { g.add(part(new THREE.CylinderGeometry(headR * 1.7, headR * 1.7, .02, 14), M(hc), 0, hy + headR * .6, 0)); g.add(part(new THREE.SphereGeometry(headR * 1.05, 12, 8, 0, Math.PI * 2, 0, Math.PI * .5), M(hc), 0, hy + headR * .45, 0)); }
  if (ap.hat === "cap2") g.add(part(new THREE.CylinderGeometry(headR * 1.1, headR * 1.05, .1, 12), M(hc), 0, hy + headR * .8, .02));
  return { g, rig, headY: hy + headR };
}

const loader = new GLTFLoader();
const glbCache = {};
let MODEL_LIST = null;
async function tryGLB(name) {
  if (name in glbCache) return glbCache[name];
  glbCache[name] = null;
  try {
    if (!MODEL_LIST) MODEL_LIST = fetch("models/index.json").then((r) => r.ok ? r.json() : []).catch(() => []);
    const list = await MODEL_LIST; if (!list.includes(name)) return null;
    glbCache[name] = await loader.loadAsync(`models/${name}.glb`);
  } catch (e) { glbCache[name] = null; }
  return glbCache[name];
}

// 角色物件
const Q = new THREE.Quaternion(), EU = new THREE.Euler();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _sq = new THREE.Quaternion();
// 讓骨頭（上臂/前臂）指向角色自身座標裡的某個方向：不靠猜骨頭的軸向，手就不會轉到背後或插進身體
function aim(sc, bone, child, dir, k) {
  if (!bone || !child) return;
  sc.getWorldQuaternion(_sq); const inv = _q3.copy(_sq).invert();
  bone.updateWorldMatrix(true, true);
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _d.subVectors(_b, _a).applyQuaternion(inv).normalize();
  _q1.setFromUnitVectors(_d, dir);                        // 角色座標裡要轉多少
  bone.getWorldQuaternion(_q2); _q2.premultiply(inv);      // 骨頭在角色座標裡的方向
  _q2.premultiply(_q1);                                    // 轉過去之後
  bone.parent.getWorldQuaternion(Q); Q.premultiply(inv).invert();
  _q2.premultiply(Q);                                      // 換回父骨頭座標
  bone.quaternion.slerp(_q2, k);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
export class Person {
  constructor(id, label) {
    this.id = id; const ap = APPEAR[id] || APPEAR.villager; this.ap = ap;
    this.root = new THREE.Group();
    const p = buildProcedural(ap); this.body = p.g; this.rig = p.rig; this.root.add(this.body);
    this.tag = label ? nameTag(label) : null;
    if (this.tag) { this.tag.position.y = p.headY + .35; this.root.add(this.tag); }
    this.speed = 0; this.phase = Math.random() * 6; this.mixer = null; this.talking = 0;
    this.loadModel();
  }
  async loadModel() {
    const name = this.ap.model || this.id;
    const gl = await tryGLB(name); if (!gl) return;
    const sc = skClone(gl.scene); const tint = this.ap.tint;
    sc.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; if (tint) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(tint)); } } });
    const b = new THREE.Box3().setFromObject(sc); const s = this.ap.h / (b.max.y - b.min.y); sc.scale.setScalar(s); sc.position.y = -b.min.y * s; this.bs = s; this.phase = Math.random() * 6;
    this.root.remove(this.body); this.root.add(sc); this.body = sc; this.rig = null;
    // 骨架：記住站姿（A 姿勢）的每根骨頭，之後用程式擺出自然站姿、說話手勢、情緒姿態
    this.rest = []; sc.traverse((o) => { if (o.isBone) this.rest.push([o, o.quaternion.clone()]); });
    this.bn = {};
    for (const n of ["Spine1", "Spine2", "Neck", "Head", "LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftHand", "RightHand"]) {
      const bo = sc.getObjectByName("mixamorig" + n) || sc.getObjectByName("mixamorig:" + n);
      if (bo) this.bn[n] = { b: bo, q: bo.quaternion.clone() };
    }
    if (gl.animations?.length) {
      this.mixer = new THREE.AnimationMixer(sc); this.acts = {};
      for (const c of gl.animations) { const n = c.name.toLowerCase(); const k = n.includes("walk") ? "walk" : n.includes("run") ? "run" : n.includes("talk") ? "talk" : "idle"; if (!this.acts[k]) this.acts[k] = this.mixer.clipAction(c); }
      this.cur = null; this.play("idle");
    }
  }
  play(k) {
    if (!this.acts) return;
    // 站著／說話：停掉走路動畫，回到 A 姿勢，再由 pose() 擺成自然站姿
    if ((k === "idle" || k === "talk") && this.bn && this.bn.LeftArm) {
      if (!this.posed) { this.mixer.stopAllAction(); for (const [bo, q] of this.rest) bo.quaternion.copy(q); this.cur = null; this.posed = true; this.armInit = false; }
      return;
    }
    this.posed = false;
    let a = this.acts[k] || this.acts.walk || Object.values(this.acts)[0];
    if (a === this.cur) return;
    if (this.cur) this.cur.fadeOut(.25);
    a.reset(); a.setEffectiveTimeScale(1); a.fadeIn(.25).play(); this.cur = a;
  }
  setExpr(e) { this.expr = e || "normal"; }
  pose(t, dt) {
    // 情緒姿態（臉部沒有表情骨架，用頭、肩、手臂的肢體語言表達）
    const P = { normal: [0, 0, 0, 0], happy: [-.1, .07, -.03, .1], sad: [.38, 0, .14, -.05], angry: [.14, 0, .07, .2], surprised: [-.2, 0, -.05, .55], scared: [.18, .1, .1, .35], tired: [.3, .05, .1, 0] };
    const e = P[this.expr] || P.normal; const k = this.ek = (this.ek || 0) + (1 - (this.ek || 0)) * Math.min(1, dt * 4);
    const talk = this.talking > 0, ph = this.phase;
    const br = Math.sin(t * 1.6 + ph);
    const set = (n, x, y, z) => { const r = this.bn[n]; if (!r) return; Q.setFromEuler(EU.set(x, y, z)); r.b.quaternion.copy(r.q).multiply(Q); };
    set("Spine2", e[2] + br * .012, 0, 0);
    set("Neck", e[0] * .4, 0, 0);
    const nod = talk ? Math.sin(t * 6.5 + ph) * .05 + Math.sin(t * 2.1) * .03 : Math.sin(t * .5 + ph) * .015;
    set("Head", e[0] * .6 + nod, talk ? Math.sin(t * 1.3 + ph) * .08 : Math.sin(t * .3 + ph) * .04, e[1] + (talk ? Math.sin(t * 1.7) * .03 : 0));
    // 手臂：用「指向」擺姿勢——上臂朝下略往外，前臂微彎朝前，不會穿進身體
    const sc = this.body, ex = e[3], kk = Math.min(1, dt * 8);
    for (const sd of [1, -1]) {
      const L = sd > 0 ? "Left" : "Right"; const B = this.bn;
      if (!B[L + "Arm"]) continue;
      const side = Math.sign(B[L + "Arm"].b.getWorldPosition(_a).sub(sc.getWorldPosition(_b)).applyQuaternion(_q3.copy(sc.getWorldQuaternion(_sq)).invert()).x) || sd;
      const gest = talk && sd < 0;
      const up = gest ? V(side * .35, -.55 + Math.sin(t * 3.2 + ph) * .12, .55) : V(side * (.2 + ex * .5), -1 + ex * .3, .1 + br * .01);
      const fo = gest ? V(side * .1, .15 + Math.sin(t * 2.3) * .1, 1) : V(side * (.12 + ex * .4), -1, .35 + ex * .4);
      aim(sc, B[L + "Arm"].b, B[L + "ForeArm"]?.b, up, this.armInit ? kk : 1);
      aim(sc, B[L + "ForeArm"]?.b, B[L + "Hand"]?.b, fo, this.armInit ? kk : 1);
    }
    this.armInit = true;
  }
  update(dt, t) {
    if (this.mixer) {
      this.play(this.speed > 3.2 ? "run" : this.speed > .2 ? "walk" : this.talking > 0 ? "talk" : "idle"); this.mixer.update(dt);
      if (this.posed) this.pose(t, dt);
    }
    else if (this.rig) {
      this.phase += dt * (2 + this.speed * 2.2);
      const sw = Math.min(1, this.speed / 2) * .7;
      this.rig.legs.forEach((l, i) => l.rotation.x = Math.sin(this.phase + i * Math.PI) * sw);
      this.rig.arms.forEach((a, i) => a.rotation.x = -Math.sin(this.phase + i * Math.PI) * sw * .8 + (this.talking > 0 && i === 1 ? -.6 + Math.sin(t * 6) * .2 : 0));
      this.body.position.y = Math.abs(Math.sin(this.phase)) * .03 * Math.min(1, this.speed);
      if (this.speed < .1) this.body.scale.y = 1 + Math.sin(t * 1.8 + this.phase) * .008; // 呼吸
    }
    if (this.talking > 0) this.talking -= dt;
  }
}
