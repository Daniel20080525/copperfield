// 各章的 3D 地圖
import * as THREE from "three";
import * as K from "./kit.js";
import { BEATS } from "./beats.js";
const { mat, box, cyl, ground, wall, house, rnd, setSeed } = K;

// 室內隔間牆（世界座標）
const partition = (W, x0, z0, x1, z1, doors = [], h = 3.4, tex = "wallpaper") => wall(W, { x0, z0, x1, z1, h, m: mat(tex), doors: doors.map((at) => ({ at, w: 1.2 })) });
function gravestone(W, x, z, s = 1, ry = 0) {
  const g = new THREE.Group();
  g.add(box(.6 * s, .9 * s, .14, mat("stone"), 0, .45 * s, 0));
  const top = cyl(.3 * s, .3 * s, .14, mat("stone"), 12, 0, .9 * s, 0); top.rotation.x = Math.PI / 2; g.add(top);
  g.position.set(x, 0, z); g.rotation.y = ry + (rnd() - .5) * .15; g.rotation.z = (rnd() - .5) * .1; W.add(g); W.block(x - .35, z - .15, x + .35, z + .15); return g;
}
function bench(W, x, z, ry = 0) { const g = new THREE.Group(); const m = mat("wood"); g.add(box(1.6, .06, .4, m, 0, .45, 0)); g.add(box(1.6, .4, .05, m, 0, .7, -.18)); for (const sx of [-.7, .7]) g.add(box(.06, .45, .4, mat("iron"), sx, .22, 0)); g.position.set(x, 0, z); g.rotation.y = ry; W.add(g); W.blockMesh(g); return g; }
function path(W, pts, w = 2.4, texName = "dirt") {
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const len = Math.hypot(bx - ax, bz - az);
    const g = new THREE.PlaneGeometry(w, len + w * .5); const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * w / 3, uv.getY(k) * len / 3);
    const m = new THREE.Mesh(g, mat(texName)); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(bx - ax, bz - az) + Math.PI; m.position.set((ax + bx) / 2, .015 + i * .001, (az + bz) / 2); m.receiveShadow = true; W.add(m);
  }
}
function dune(W, x, z, sx, sy, sz) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat("sand")); m.scale.set(sx, sy, sz); m.position.set(x, -.05, z); m.receiveShadow = true; W.add(m); for (let i = 0; i < sx * 2; i++) { const t = box(.04, .4, .04, mat("leaf", { color: 0x8a9a5a }), x + (rnd() - .5) * sx * 1.4, sy * .7, z + (rnd() - .5) * sz * 1.2, false); t.rotation.z = (rnd() - .5) * .6; W.add(t); } W.block(x - sx * .7, z - sz * .7, x + sx * .7, z + sz * .7); }
function nets(W, x, z, ry = 0) { const g = new THREE.Group(); for (const px of [-1.5, 1.5]) g.add(cyl(.05, .05, 2.2, mat("darkwood"), 6, px, 1.1, 0)); const n = box(3, 1.4, .02, new THREE.MeshStandardMaterial({ color: 0x5a5040, transparent: true, opacity: .55, side: THREE.DoubleSide }), 0, 1.3, 0, false); g.add(n); g.add(box(3.1, .04, .04, mat("darkwood"), 0, 2.05, 0)); g.position.set(x, 0, z); g.rotation.y = ry; W.add(g); return g; }
function townRow(W, z, x0, x1, step = 7, tex = ["brick", "plaster", "stone"], seedN = 3) {
  setSeed(seedN);
  for (let x = x0; x < x1; x += step) { const w = step - .6, h = 3 + rnd() * 1.2, fl = rnd() > .5 ? 2 : 1; house(W, { x, z, w, d: 6, h, floors: fl, wallTex: tex[Math.floor(rnd() * tex.length)], doors: [{ side: "s", at: .5 }], light: false, lit: true }); }
}

export const MAPS = {
  // ======================================================== 烏鴉巢（第一～四章）
  rookery: {
    sound: "wind",
    build(W) {
      setSeed(11);
      W.bounds = { x0: -40, z0: -34, x1: 34, z1: 34 };
      ground(W, 160, 160, "grass", 0, 0);
      path(W, [[0, 34], [0, 22], [0, 2], [0, -1]], 2.2);
      path(W, [[0, 12], [-12, 10], [-20, 6]], 1.6);
      path(W, [[1, 10], [9, 8], [14, 6]], 1.4);
      // 主屋
      const H = house(W, { x: 0, z: -6, w: 16, d: 10, h: 3.4, wallTex: "plaster", inTex: "wallpaper", roofTex: "roof", roofH: 3, doors: [{ side: "s", at: .5 }], windows: { s: 4, n: 3, e: 2, w: 2 }, lit: true, lightI: 3 });
      partition(W, -1.2, -1.1, -1.2, -10.9, [3.2]);
      // ---- 客廳（西側）
      K.fireplace(W, -7.55, -6, Math.PI / 2, true);
      K.rug(W, -4.6, -6, 3.6, 2.6);
      K.armchair(W, -5.6, -4.4, Math.PI * .8, 0x7a3b3b);
      K.armchair(W, -5.4, -7.8, Math.PI * .2, 0x6a4a5a);
      K.table(W, -3, -9.4, 0, 1.6, .8, 0xe8dcc8); K.chair(W, -3.6, -8.6, Math.PI); K.chair(W, -2.4, -8.6, Math.PI);
      K.shelf(W, -4, -10.65, 0, 2.2, 2.2);
      K.lamp(W, -3, -9.4, .8); K.candle(W, -7.55, -5.2, 1.43);
      K.chair(W, -2, -3, Math.PI * 1.2, 0x5b3a22);
      // 母親的針線籃
      const basket = cyl(.22, .18, .18, mat("wood"), 10, -5, .1, -3.6); W.add(basket);
      K.memento(W, "rk_sewing", -5, -3.6, .45, "母親的針線籃", "母親坐在爐火邊縫衣服時，小大衛總愛數著她的指頭。後來，謨士東先生來了，這個籃子就很少再打開了。");
      // ---- 廚房（東側）
      K.fireplace(W, 7.55, -7.5, -Math.PI / 2, true);
      K.table(W, 3.8, -6.2, 0, 1.8, 1); K.chair(W, 3.8, -5.2, Math.PI); K.chair(W, 2.6, -6.2, Math.PI / 2); K.chair(W, 5, -6.2, -Math.PI / 2);
      K.shelf(W, 4, -10.65, 0, 2.6, 1.8, false);
      for (let i = 0; i < 6; i++) W.add(cyl(.12, .08, .04, mat("paint", { color: 0xeaeaf0 }), 10, 3 + i * .4, 1.25, -10.55));
      K.barrel(W, 7, -2.2); K.barrel(W, 6.2, -2); K.crate(W, 7, -10.2, .7);
      K.memento(W, "rk_croc", 3.6, -6.2, 1.0, "鱷魚書", "佩格蒂最愛聽小大衛念《鱷魚的故事》。她一邊縫著襪子，一邊用蠟燭頭擦針，聽到睡著都不肯承認。");
      K.lamp(W, 3.8, -6.2, .8);
      // ---- 花園（東）
      for (const [x, z, c] of [[10, 4, [0xd04a6a, 0xf0d050]], [14, 4, [0xe8e8ff, 0x9a5ad0]], [10, 9, [0xf08a4a, 0xf0d050]], [14, 9, [0xd04a6a, 0xe8e8ff]]]) K.flowerBed(W, x, z, 3, 1.4, c);
      bench(W, 12, 12.5, Math.PI);
      K.bush(W, 17.5, 3, 1.2, 0xe86a8a); K.bush(W, 17.5, 7, 1.1); K.bush(W, 17.5, 11, 1.2, 0xf0f0f0); K.bush(W, 8, 13, 1);
      K.fence(W, 7.5, 1.5, 19, 1.5, 0xe8e2d0, .9); K.fence(W, 19, 1.5, 19, 15, 0xe8e2d0, .9);
      K.tree(W, 22, 8, 1.2); K.tree(W, 24, -4, 1.4);
      // 夏天的蝴蝶（小光點）
      // ---- 大榆樹（屋後）——烏鴉巢其實沒有烏鴉
      for (const [x, z, s] of [[-6, -20, 1.8], [2, -22, 2.1], [10, -19, 1.7], [-14, -18, 1.6], [16, -24, 1.9], [-2, -28, 1.7]]) {
        const t = K.tree(W, x, z, s);
        const nest = new THREE.Mesh(new THREE.TorusGeometry(.35, .14, 6, 10), mat("paint", { color: 0x3a2a1a })); nest.rotation.x = Math.PI / 2; nest.position.set(.3, 3.4 * s, .2); t.add(nest);
      }
      K.memento(W, "rk_nest", 2, -20, .5, "空蕩蕩的鳥巢", "這棟房子叫「烏鴉巢」，可是貝西姨婆一眼就看出來：樹上的巢早就空了，一隻烏鴉也沒有。就像她說的——名不副實。");
      // ---- 前院與大門
      K.fence(W, -30, 22, -1.4, 22, 0xd8d2c0, 1.1); K.fence(W, 1.4, 22, 30, 22, 0xd8d2c0, 1.1);
      for (const sx of [-1.4, 1.4]) { W.add(box(.35, 1.6, .35, mat("stone"), sx, .8, 22)); W.add(new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), mat("stone"))).position.set(sx, 1.75, 22); }
      K.fence(W, -30, 22, -30, -30, 0xd8d2c0, 1.1); K.fence(W, 30, 22, 30, -30, 0xd8d2c0, 1.1);
      K.bush(W, -3, 3, 1.1); K.bush(W, 3, 3, 1.1); K.bush(W, -6, 1.5, 1, 0xe86a8a); K.bush(W, 6, 1.5, 1, 0xf0f0f0);
      K.tree(W, -10, 16, 1.3); K.tree(W, 12, 18, 1.1);
      // 晾衣繩（佩格蒂的）
      for (const x of [-10, -16]) W.add(cyl(.05, .05, 2, mat("darkwood"), 6, x, 1, -1));
      W.add(box(6, .01, .01, mat("paint", { color: 0xddd8c8 }), -13, 1.9, -1, false));
      for (let i = 0; i < 4; i++) W.add(box(.6, .7, .02, mat("cloth", { color: [0xf0ece0, 0xb04a3a, 0xe0d8c0, 0x6a7a9a][i] }), -15 + i * 1.3, 1.5, -1, false));
      // ---- 墓園與教堂（西）
      K.fence(W, -34, -3, -15, -3, 0x8a8070, .8); K.fence(W, -34, 15, -15, 15, 0x8a8070, .8); K.fence(W, -34, -3, -34, 15, 0x8a8070, .8);
      K.fence(W, -15, -3, -15, 4.5, 0x8a8070, .8); K.fence(W, -15, 7.5, -15, 15, 0x8a8070, .8);
      house(W, { x: -26, z: -10, w: 9, d: 6, h: 5, wallTex: "stone", inTex: "stone", roofTex: "roof", roofH: 3, doors: [{ side: "s", at: .5 }], windows: { s: 2, e: 2, w: 2, n: 0 }, lit: false, light: false });
      const tower = box(3, 11, 3, mat("stone"), -31.5, 5.5, -10); W.add(tower); W.blockMesh(tower); W.camBlock.push(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4, 4), mat("roof")); spire.position.set(-31.5, 13, -10); spire.rotation.y = Math.PI / 4; W.add(spire);
      setSeed(5);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) if (!(r === 1 && c === 2)) gravestone(W, -31 + c * 3.2 + rnd(), 1 + r * 4 + rnd(), .9 + rnd() * .4);
      gravestone(W, -24.6, 5, 1.25);
      K.flowerBed(W, -24.6, 5.9, 1.2, .5, [0xf0f0f0, 0xe8d050]);
      K.memento(W, "rk_grave", -24.6, 6.4, .6, "父親的墓碑", "大衛出生前六個月，父親就已長眠於此。小時候，他從客廳的窗戶望出去，總覺得父親一個人躺在黑夜裡的墓園，很孤單。");
      K.tree(W, -20, -1, 1.3, "pine"); K.tree(W, -33, 12, 1.2, "pine");
      // 外圍樹林
      setSeed(21);
      for (let i = 0; i < 40; i++) { const a = rnd() * Math.PI * 2, r = 36 + rnd() * 20; K.tree(W, Math.cos(a) * r, Math.sin(a) * r, 1 + rnd() * .8, rnd() > .7 ? "pine" : "oak"); }
      // 劇情地點
      W.spot("spawn", 0, 30, Math.PI);
      W.spot("gate", 0, 25, Math.PI);
      W.spots.parlour = { x: -4.8, z: -5.4, ry: -Math.PI / 2, r: .8 };
      W.spot("kitchen", 3.8, -4.6, 0);
      W.spots.garden = { x: 11.5, z: 6.5, ry: Math.PI / 2, r: 1 };
      W.spot("churchyard", -24.6, 7.6, Math.PI);
      W.spot("from_yarmouth", 0, 28, Math.PI); W.spot("from_salem", 0, 28, Math.PI);
      W.extras = [["villager", -8, 28, 0.4], ["villager_f", 18, 26, -1]];
    },
  },

  // ======================================================== 雅茅斯（第二、七、八、十一章）
  yarmouth: {
    sound: "sea",
    build(W) {
      setSeed(31);
      W.bounds = { x0: -46, z0: -38, x1: 40, z1: 32 };
      ground(W, 200, 118, "sand", 0, -41);
      ground(W, 200, 60, "grass", 0, -90, .01);
      // 潮濕的沙灘（靠海那一條顏色較深）
      const wet = ground(W, 200, 6, "sand", 0, 17, .005); wet.material = wet.material.clone(); wet.material.color = new THREE.Color(0x9a8a6a);
      K.water(W, 400, 160, 0, 98, -.15);
      // 海水阻擋（木堤除外）
      W.block(-200, 17, 12.6, 200); W.block(15.4, 17, 200, 200);
      // 船屋：倒扣的黑色舊船
      house(W, { x: 0, z: -2, w: 11, d: 6, h: 2.7, wallTex: "tar", inTex: "wood", floorTex: "floor", roofTex: "tar", roofType: "hull", doors: [{ side: "s", at: .62 }], windows: { s: 2, n: 1, e: 1, w: 1 }, lit: true, lightI: 4 });
      // 船屋內部
      K.table(W, -1.2, -2.2, 0, 1.8, 1, 0xe8e0d0); K.chair(W, -2.3, -2.2, Math.PI / 2); K.chair(W, -.1, -2.2, -Math.PI / 2); K.chair(W, -1.2, -1.2, Math.PI);
      K.lamp(W, -1.2, -2.2, .8, 0xffc070, 3);
      K.shelf(W, -3, -4.7, 0, 2, 1.6, false);
      for (let i = 0; i < 5; i++) W.add(cyl(.06, .05, .1, mat("paint", { color: [0xe0e8f0, 0x8ab0d0, 0xf0e0c0][i % 3] }), 8, -3.8 + i * .38, .9, -4.6));
      K.bed(W, 4, -3.6, Math.PI / 2, 0xd8dce8);
      K.crate(W, 4.6, -.6, .7); K.barrel(W, 3.4, -.3, .8);
      const bible = box(.3, .08, .22, mat("paint", { color: 0x3a1a12 }), -1.2, .82, -2.5); W.add(bible);
      K.memento(W, "ym_bible", -1.2, -2.5, 1.05, "船屋的《聖經》", "桌上有一本大大的《聖經》，牆上還掛著亞伯拉罕獻以撒的畫。佩格蒂先生不識字，卻把它擦得一塵不染。");
      K.memento(W, "ym_knit", 2.8, -3.6, .9, "葛米治太太的毛線", "「我是個孤苦伶仃的人，什麼事都跟我作對。」葛米治太太總是這麼說，可是佩格蒂先生從來不嫌她。");
      // 屋外
      nets(W, -8, -1, .3); nets(W, -9, 4, -.2); nets(W, 8, 4, .1);
      K.boat(W, -14, 6, .4, 1, true); K.boat(W, 10, 9, -.3, .9, true); K.boat(W, -4, 12, 1.2, 1.1, false); K.boat(W, 22, 13, .8, 1, false);
      for (const [x, z] of [[6, 2], [7, 3], [-6, 6], [-6.8, 5.4]]) K.barrel(W, x, z, .8);
      K.crate(W, 5.5, 5.5, .7); K.crate(W, 6.2, 6.3, .6);
      // 曬魚架
      for (let i = 0; i < 3; i++) { W.add(cyl(.04, .04, 1.8, mat("darkwood"), 6, -18 + i * 2, .9, -2)); }
      W.add(box(4.2, .04, .04, mat("darkwood"), -16, 1.7, -2, false));
      for (let i = 0; i < 8; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.08, .35, 5), mat("paint", { color: 0xb0b8b8 })); f.position.set(-17.8 + i * .5, 1.45, -2); f.rotation.z = Math.PI; W.add(f); }
      // 沙丘
      for (const [x, z, sx, sz] of [[-26, -8, 6, 4], [-30, 4, 5, 3], [26, -6, 6, 4], [30, 4, 4, 3], [-12, -16, 4, 3], [14, -16, 5, 3]]) dune(W, x, z, sx, 1.4, sz);
      for (let i = 0; i < 14; i++) K.rock(W, -40 + i * 6 + rnd() * 2, 16 + rnd() * .5, .3 + rnd() * .5);
      // 貝殼與海灘
      for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.05 + rnd() * .04, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat("paint", { color: [0xf0e8d8, 0xe8c8b0, 0xd8d0e0][i % 3] })); s.position.set(-30 + rnd() * 60, 0, 10 + rnd() * 6); W.add(s); }
      K.memento(W, "ym_shell", -6, 14.5, .3, "艾蜜莉的貝殼", "小艾蜜莉說，她想當一位淑女，這樣就能送舅舅一件天藍色的外套、一雙長筒靴。她說這話時，正踮著腳走在木樁上，好像隨時會掉進海裡。");
      // 木堤
      const deck = box(2.6, .2, 18, mat("wood", { rx: 1, ry: 6 }), 14, .25, 22, true); W.add(deck);
      for (let z = 14; z <= 30; z += 2.5) for (const sx of [12.8, 15.2]) W.add(cyl(.12, .12, 1.6, mat("darkwood"), 6, sx, -.3, z));
      W.add(box(.08, .9, 18, mat("darkwood"), 12.75, .8, 22)); W.add(box(.08, .9, 18, mat("darkwood"), 15.25, .8, 22));
      W.block(12.4, 13, 12.75, 31); W.block(15.25, 13, 15.6, 31); W.block(12.4, 30.9, 15.6, 32);
      // 巴吉斯家與馬車道
      path(W, [[-40, -30], [-30, -10], [-22, -6], [-6, -5]], 2.6, "dirt");
      K.cart(W, -31, -9, .4); K.horse(W, -30, -12, .4 + Math.PI, 0x6a4a2a);
      house(W, { x: -24, z: -26, w: 7, d: 5.5, h: 3, wallTex: "brick", inTex: "plaster", roofTex: "thatch", roofH: 2.4, doors: [{ side: "s", at: .5 }], lit: true });
      K.bed(W, -25.5, -27, Math.PI / 2); K.chair(W, -23, -26, 0); K.fireplace(W, -21, -26, -Math.PI / 2, true);
      const box2 = box(.6, .4, .4, mat("darkwood"), -25.6, .4, -24.6); W.add(box2);
      K.memento(W, "ym_box", -25.6, -24.6, .85, "巴吉斯的錢箱", "巴吉斯先生總說自己「有點緊」，其實他把積蓄都藏在床底下的箱子裡，箱子上寫著「舊衣服」。");
      // 遠處小鎮
      townRow(W, -40, -44, 40, 7.5, ["brick", "plaster"], 7);
      // 燈塔
      W.add(cyl(1.2, 1.6, 12, mat("paint", { color: 0xe8e2d8 }), 14, 36, 6, -14)); W.add(cyl(1.3, 1.3, 1.4, mat("glow", { color: 0xffe0a0 }), 14, 36, 12.6, -14)); W.block(34.4, -15.6, 37.6, -12.4);
      // 地點
      W.spot("spawn", -26, -4, Math.PI * .6);
      W.spot("cart", -28, -7, Math.PI / 2);
      W.spots.boathouse = { x: -1.2, z: -3.4, ry: 0, r: .9 };
      W.spot("pier", 14, 28, Math.PI);
      W.spot("beach", 4, 13, 0);
      W.spot("barkis", -24, -21.5, Math.PI);
      W.spot("from_rookery", -26, -4, Math.PI * .6);
      W.extras = [["fisher", -10, 9, .5], ["fisher", 9, 12.5, 2.4], ["villager_f", -18, -6, 1.2]];
    },
  },

  // ======================================================== 薩倫學校（第三章）
  salem: {
    sound: "wind",
    build(W) {
      setSeed(41);
      W.bounds = { x0: -30, z0: -26, x1: 30, z1: 34 };
      ground(W, 160, 160, "grass", 0, 0);
      ground(W, 40, 30, "dirt", 0, -6, .01);
      path(W, [[0, 34], [0, 9]], 3, "cobble");
      // 高高的磚牆
      const WL = (x0, z0, x1, z1, doors = []) => wall(W, { x0, z0, x1, z1, h: 3.2, m: mat("brick"), doors });
      WL(-20, 9, -1.6, 9); WL(1.6, 9, 20, 9); WL(-20, -21, 20, -21); WL(-20, -21, -20, 9); WL(20, -21, 20, 9);
      for (const sx of [-1.6, 1.6]) W.add(box(.6, 3.8, .6, mat("stone"), sx, 1.9, 9));
      K.sign(W, 0, 9.4, 0, "薩倫學校", 3);
      // 鐵門
      for (const sx of [-1, 1]) { const gate = new THREE.Group(); for (let i = 0; i < 4; i++) gate.add(cyl(.025, .025, 2.6, mat("iron"), 6, sx * (.2 + i * .35), 1.3, 0)); gate.add(box(1.5, .05, .05, mat("iron"), sx * .75, 2.3, 0)); gate.position.set(sx * 1.4, 0, 9); gate.rotation.y = sx * 1.3; gate.children.forEach((c) => c.position.x -= sx * 1.4 * 0); W.add(gate); }
      // 校舍（兩層）
      house(W, { x: 0, z: -13, w: 20, d: 10, h: 3.6, floors: 2, wallTex: "brick", inTex: "plaster", floorTex: "floor", roofTex: "roof", roofH: 3, doors: [{ side: "s", at: .5 }], windows: { s: 5, n: 4, e: 2, w: 2 }, lit: true, lightI: 4 });
      // 教室
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        const x = -6 + c * 4.5, z = -9.6 - r * 1.5;
        const d = box(3, .06, .5, mat("darkwood"), x, .78, z); W.add(d); W.add(box(3, .75, .06, mat("darkwood"), x, .4, z + .22));
        W.add(box(3, .06, .35, mat("wood"), x, .45, z + .6)); W.block(x - 1.5, z - .25, x + 1.5, z + .3);
        for (let k = 0; k < 3; k++) W.add(box(.3, .02, .22, mat("slate"), x - 1 + k, .82, z, false));
      }
      // 講台與黑板
      const plat = box(5, .3, 2, mat("darkwood"), 0, .15, -16.6); W.add(plat);
      K.desk(W, 0, -16.4, Math.PI);
      const bb = box(5, 1.8, .08, mat("slate"), 0, 2, -17.9, false); W.add(bb);
      const cane = cyl(.015, .015, .9, mat("darkwood"), 5, .5, .85, -16.3); cane.rotation.z = 1.4; W.add(cane);
      K.memento(W, "sl_cane", .5, -16.3, 1.1, "克里克爾校長的藤條", "克里克爾校長說話的聲音很小，因為他喉嚨壞了，所以他寧可用手上的藤條「說話」。全校只有斯提福茲，他從來不敢打。");
      K.shelf(W, -8.5, -17.6, 0, 2.4, 2.2); K.shelf(W, 8.5, -17.6, 0, 2.4, 2.2);
      K.candle(W, 0.4, -16.4, .82);
      // 刻滿名字的門
      const door = box(1.2, 2.2, .1, mat("wood"), -9.95, 1.1, -3.5); door.rotation.y = Math.PI / 2; W.add(door);
      K.memento(W, "sl_door", -9.6, -3.5, 1.3, "刻滿名字的門", "操場邊有一扇舊門，上面刻滿了學生的名字。大衛一個一個讀過去，猜每個人看到他背上的牌子時，會怎麼笑他。J・斯提福茲的名字刻得又深又大。");
      // 操場
      K.tree(W, -14, 2, 1.1); K.tree(W, 14, 3, 1.2); K.tree(W, -15, -18, 1); K.tree(W, 15, -18, 1.1);
      bench(W, -10, 5, 0); bench(W, 10, 5, 0);
      const placard = box(.7, .5, .03, mat("paper"), 6, 1.2, 4); W.add(placard); W.add(cyl(.03, .03, 1.2, mat("darkwood"), 5, 6, .6, 4.05));
      K.memento(W, "sl_placard", 6, 4.2, 1.6, "「小心他，他會咬人」", "謨士東先生要大衛背上這塊牌子。他咬了繼父的手，於是全校的人都知道：這個新來的孩子會咬人。");
      // 小屋：校長太太的客廳
      house(W, { x: -14, z: -4, w: 7, d: 6, h: 3, wallTex: "brick", inTex: "greenpaper", roofTex: "roof", roofH: 2, doors: [{ side: "e", at: .5 }], lit: true });
      K.armchair(W, -15.5, -5, Math.PI / 2, 0x4a3a5a); K.table(W, -13.5, -5.5, 0, 1, .8, 0xe8e0d0); K.fireplace(W, -17.3, -4, Math.PI / 2, true);
      // 牆外：道路與馬車
      K.cart(W, -5, 16, .1); K.horse(W, -5, 13.2, Math.PI + .1);
      for (let i = 0; i < 10; i++) K.tree(W, -28 + i * 6, 30 + rnd() * 3, 1 + rnd() * .5);
      W.spot("spawn", -2, 20, Math.PI);
      W.spot("gate", -3.5, 15.5, Math.PI);
      W.spots.classroom = { x: 0, z: -14.6, ry: Math.PI, r: .9 };
      W.spot("office", -14.5, -3.5, Math.PI / 2);
      W.spot("from_rookery", -2, 20, Math.PI);
      W.extras = [["schoolboy", -6, 2, .3], ["schoolboy", 8, -2, -2], ["schoolboy", 3, 4, 2.6]];
    },
  },
};

// 還沒做好的地圖：先用 2D 背景當布幕的「舞台」，保證整個劇情從頭到尾都能玩
const FALLBACK = {
  warehouse: ["warehouse", "cobble", "town"], londonst: ["london", "cobble", "town"], road: ["road", "dirt", "wind"], dover: ["dover", "grass", "wind"],
  canterbury: ["canterbury", "cobble", "town"], highgate: ["wickfield", "grass", "wind"], spenlow: ["spenlow_garden", "grass", "wind"],
  davidhome: ["david_home", "floor", "room"], dock: ["dock", "wood", "sea"], swiss: ["swiss", "snow", "wind"],
};
MAPS._fallback = (id) => {
  const [bg, gtex, sound] = FALLBACK[id] || ["rookery", "grass", "wind"];
  return {
    sound,
    build(W) {
      W.bounds = { x0: -16, z0: -14, x1: 16, z1: 16 };
      ground(W, 120, 120, gtex, 0, 0);
      K.backdrop(W, `../art/bg_${bg}.jpg`, 26, 20, -.5);
      const names = [...new Set(BEATS.filter((b) => b.map === id).map((b) => b.at))];
      names.forEach((n, i) => { const a = (i - (names.length - 1) / 2) * .5; W.spots[n] = { x: Math.sin(a) * 9, z: -Math.cos(a) * 9 + 4, ry: Math.PI + a, r: 1 }; });
      W.spot("spawn", 0, 11, Math.PI);
      setSeed(id.length);
      for (let i = 0; i < 8; i++) { const a = rnd() * Math.PI * 2; K.lampPost(W, Math.cos(a) * 14, Math.sin(a) * 12); }
    },
  };
};
