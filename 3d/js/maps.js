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
function dune(W, x, z, sx, sy, sz) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat("sand")); m.scale.set(sx, sy, sz); m.position.set(x, -.05, z); m.receiveShadow = true; W.add(m); for (let i = 0; i < sx * 2; i++) { const t = box(.04, .4, .04, mat("leaf", { color: 0x8a9a5a }), x + (rnd() - .5) * sx * 1.4, sy * .7, z + (rnd() - .5) * sz * 1.2, false); t.rotation.z = (rnd() - .5) * .6; W.add(t); } W.addMound(x, z, sx, sy, sz); }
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
      K.memento(W, "rk_croc", 3.6, -6.2, 1.0, "佩格蒂的鈕扣", "佩格蒂又胖又結實。每次她用力抱住小大衛，背後衣服的鈕扣就會「啪」地飛掉一兩顆。大衛說，佩格蒂抱過他之後，客廳地上總能撿到鈕扣。");
      K.quest(W, "q_croc", 4, -10.2, 1.35, "鱷魚書", "一本講鱷魚的故事書，書頁都被翻得軟軟的。佩格蒂最愛聽小大衛念這本書給她聽。");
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
      K.memento(W, "rk_nest", 2, -20, .5, "胎膜的廣告", "大衛出生時，頭上帶著一層薄薄的胎膜。當時的水手相信，帶著胎膜出海就不會淹死，所以家人在報紙上登廣告想賣掉它，卻沒人出價。最後拿去抽獎，被一位老太太抽中——她果然一輩子沒有淹死，因為她從來沒搭過船。");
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
      K.memento(W, "rk_grave", -24.6, 6.4, .6, "同名的父親", "大衛的父親也叫大衛・考勃菲爾，比母親大很多歲。貝西姨婆一直看不起這門婚事，說他娶了一個「蠟娃娃」——意思是年輕漂亮、卻什麼都不會的女孩。");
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
      K.memento(W, "ym_knit", 2.8, -3.6, .9, "葛米治太太的水桶", "整天說自己命苦、動不動就哭的葛米治太太，到了澳洲以後竟然變成全家最能幹的人。後來有個船夫向她求婚，她二話不說，拿起水桶就往他頭上扣。");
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
      for (const [x, z, sx, sz] of [[-38, -2, 4, 3], [-30, 6, 5, 3], [26, -6, 6, 4], [30, 4, 4, 3], [-12, -16, 4, 3], [14, -16, 5, 3]]) dune(W, x, z, sx, 1.4, sz);
      for (let i = 0; i < 14; i++) K.rock(W, -40 + i * 6 + rnd() * 2, 16 + rnd() * .5, .3 + rnd() * .5);
      // 貝殼與海灘
      for (let i = 0; i < 40; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.05 + rnd() * .04, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat("paint", { color: [0xf0e8d8, 0xe8c8b0, 0xd8d0e0][i % 3] })); s.position.set(-30 + rnd() * 60, 0, 10 + rnd() * 6); W.add(s); }
      K.memento(W, "ym_shell", -6, 14.5, .3, "船尾的小房間", "船屋旁邊的小棚子裡，龍蝦、螃蟹和小龍蝦扭成一大團。大衛睡在船尾的小房間，牆上掛著一面用牡蠣殼鑲邊的小鏡子，空氣裡永遠有魚的味道——他覺得這是全世界最棒的房間。");
      K.quest(W, "q_shell", -15, 15, .35, "最漂亮的貝殼", "一枚粉紅色、帶著螺紋的貝殼，在陽光下閃閃發亮。小艾蜜莉一定會喜歡。");
      // 木堤
      const deck = box(2.6, .2, 18, mat("wood", { rx: 1, ry: 6 }), 14, .25, 22, true); W.add(deck); W.addFloor(14, 22, 2.6, 18, .35);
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
      K.quest(W, "q_rope", -16, -2.6, 1.2, "救生繩", "一捆粗粗的麻繩，是漁夫們綁船用的。暴風雨這麼大，也許用得上。");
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
      K.memento(W, "sl_door", -9.6, -3.5, 1.3, "木腿門房湯蓋", "學校的門房叫湯蓋，裝著一條木腿，嗓門又大又兇。克里克爾校長的喉嚨壞了，說話只能小聲，所以校長每說一句，湯蓋就在旁邊大聲重複一遍。");
      // 操場
      K.tree(W, -14, 2, 1.1); K.tree(W, 14, 3, 1.2); K.tree(W, -15, -18, 1); K.tree(W, 15, -18, 1.1);
      bench(W, -10, 5, 0); bench(W, 10, 5, 0);
      const placard = box(.7, .5, .03, mat("paper"), 6, 1.2, 4); W.add(placard); W.add(cyl(.03, .03, 1.2, mat("darkwood"), 5, 6, .6, 4.05));
      K.memento(W, "sl_placard", -8, 5.2, .7, "被借走的七先令", "大衛剛到學校，斯提福茲就「替他保管」身上的七先令，順手拿去買了醋栗酒和杏仁蛋糕，晚上在宿舍請大家開派對。大衛一點也不生氣——他只覺得能被斯提福茲照顧，是一件光榮的事。");
      K.quest(W, "q_placard", 6, 4.3, 1.3, "告示牌", "牌子上寫著：「小心他，他會咬人。」謨士東先生交代過，大衛一進學校就得把它背在背上。");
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


  // ======================================================== 倫敦・泰晤士河畔酒行（第四章）
  warehouse: {
    sound: "town",
    build(W) {
      setSeed(51);
      W.bounds = { x0: -30, z0: -24, x1: 30, z1: 20 };
      ground(W, 160, 60, "cobble", 0, -10);
      K.water(W, 300, 120, 0, 76, -.6);
      W.block(-200, 16.5, 200, 200);
      // 碼頭邊緣
      W.add(box(160, .7, .6, mat("stone"), 0, -.2, 16.3));
      for (let x = -28; x <= 28; x += 4) W.add(cyl(.18, .18, 2, mat("darkwood"), 6, x, -.3, 16.8));
      // 酒行倉庫：破舊、昏暗
      house(W, { x: 0, z: -4, w: 22, d: 12, h: 4.2, wallTex: "brick", inTex: "wood", floorTex: "floor", roofTex: "roof", roofH: 2.6, doors: [{ side: "s", at: .3 }, { side: "s", at: .75 }], windows: { s: 3, n: 3, e: 1, w: 1 }, lit: false, lightI: 2.5 });
      K.sign(W, 0, 2.3, 0, "謨士東與葛林比酒行", 5);
      // 洗瓶間
      for (let i = 0; i < 3; i++) { const tub = cyl(.7, .6, .8, mat("wood"), 14, -7 + i * 2.2, .4, -1.2); W.add(tub); W.blockMesh(tub); const wtr = cyl(.62, .62, .02, new THREE.MeshStandardMaterial({ color: 0x5a6a60, roughness: .1 }), 14, -7 + i * 2.2, .75, -1.2); W.add(wtr); }
      K.bottleRack(W, -7, -9.4, 0); K.bottleRack(W, -4.6, -9.4, 0); K.bottleRack(W, -2.2, -9.4, 0);
      for (let i = 0; i < 9; i++) K.barrel(W, 3 + (i % 3) * .9, -8.6 + Math.floor(i / 3) * .9, .9);
      for (let i = 0; i < 6; i++) K.crate(W, 7.5 + (i % 2) * .9, -9 + Math.floor(i / 2) * .9, .8);
      K.table(W, -3, -4.5, 0, 2.6, 1); for (let i = 0; i < 12; i++) W.add(cyl(.04, .04, .28, mat("paint", { color: 0x234a2a }), 6, -4 + i * .18, .92, -4.5));
      K.desk(W, 8.5, -3, -Math.PI / 2); K.candle(W, 8.5, -3, .82);
      K.lamp(W, -4.5, -1.2, 2.2, 0xffb060, 2.5, 8); K.lamp(W, 4, -6, 2.2, 0xffb060, 2.5, 8);
      // 老鼠（小黑點）
      for (let i = 0; i < 4; i++) { const r = box(.18, .08, .08, mat("paint", { color: 0x2a2420 }), -9 + rnd() * 18, .05, -9.5 + rnd() * 1.5, false); W.add(r); const ph = rnd() * 6; W.updaters.push((t) => { r.position.x += Math.sin(t * 2 + ph) * .01; }); }
      K.memento(W, "wh_label", -3, -4.5, 1.3, "狄更斯的真實童年", "這一段幾乎是狄更斯自己的經歷。他十二歲時被送到倫敦的鞋油工廠，每天在鞋油罐上貼標籤，同時父親因為欠債被關進監獄。這段往事他一輩子幾乎沒跟人提過，直到寫進這本小說。");
      K.memento(W, "wh_window", 9.3, -9.5, 1.3, "維多利亞時代的童工", "十九世紀的英國，十歲上下的孩子進工廠做工是常見的事，一天常要工作十幾個小時。直到 1833 年的《工廠法》，才規定紡織廠不能雇用九歲以下的孩子，並開始限制童工的工時。");
      // 河邊
      K.boat(W, -14, 22, .3, 1.2, false); K.boat(W, 12, 24, -.4, 1.4, false);
      for (const [x, z] of [[-14, 10], [-13, 11], [14, 9], [15, 10.5], [16, 9]]) K.barrel(W, x, z, .9);
      K.cart(W, 20, 6, .2); K.horse(W, 20, 3.3, Math.PI + .2, 0x3a2a1a);
      // 起重架
      W.add(box(.3, 6, .3, mat("darkwood"), -20, 3, 14)); const arm = box(4, .25, .25, mat("darkwood"), -18.2, 5.8, 14); W.add(arm); W.add(box(.02, 3, .02, mat("iron"), -16.4, 4.3, 14, false)); W.block(-20.3, 13.7, -19.7, 14.3);
      townRow(W, -22, -30, 30, 7, ["brick", "stone"], 9);
      W.spot("spawn", -6, 10, Math.PI);
      W.spots.bottling = { x: -4.5, z: -2.6, ry: 0, r: .8 };
      W.spot("wharf", 4, 13.5, Math.PI);
      W.extras = [["villager", -10, 8, 1], ["villager", 6, 4, -2], ["boy", -1, -6.5, 0]];
    },
  },

  // ======================================================== 倫敦街頭（第四、五、七、八、十、十一、十二章）
  londonst: {
    sound: "town",
    build(W) {
      setSeed(61);
      W.bounds = { x0: -54, z0: -16, x1: 54, z1: 26 };
      ground(W, 200, 80, "cobble", 0, 0);
      ground(W, 110, 3, "stone", 0, -5.5, .01); ground(W, 110, 3, "stone", 0, 5.5, .01);
      // 北側一排
      const N = (x, w, o = {}) => house(W, { x, z: -11, w, d: 8, h: 3.4, floors: o.fl || 2, wallTex: o.t || "brick", inTex: o.in || "wallpaper", roofTex: "roof", roofH: 2.4, doors: [{ side: "s", at: o.at || .5 }], windows: { s: Math.floor(w / 2.6), n: 0, e: 0, w: 0 }, lit: true, light: !!o.light, lightI: 3 });
      const S = (x, w, o = {}) => house(W, { x, z: 11, w, d: 8, h: 3.4, floors: o.fl || 2, wallTex: o.t || "brick", inTex: o.in || "wallpaper", roofTex: "roof", roofH: 2.4, doors: [{ side: "n", at: o.at || .5 }], windows: { n: Math.floor(w / 2.6), s: 0, e: 0, w: 0 }, lit: true, light: !!o.light, lightI: 3 });
      N(-44, 8, { t: "stone" }); N(-35.5, 8); N(-27, 8, { t: "plaster" });
      // 米考伯家（溫莎台）
      N(-18, 9, { t: "brick", in: "greenpaper", light: true });
      K.table(W, -18, -12, 0, 1.8, 1, 0xe8dcc8); K.chair(W, -19, -12, Math.PI / 2); K.chair(W, -17, -12, -Math.PI / 2); K.fireplace(W, -22.1, -11, Math.PI / 2, true); K.armchair(W, -15, -13.5, -Math.PI * .8, 0x6a4a3a); K.shelf(W, -18, -14.7, 0, 1.6, 1.8);
      K.memento(W, "ld_ledger", -18, -12, 1.0, "債務人監獄", "當時欠錢還不出來，就會被關進「債務人監獄」，家人常常也跟著住進去，直到把債還清。米考伯先生被關的就是這種監獄；狄更斯的父親也曾因為欠債，被關進倫敦的馬夏爾西監獄。");
      K.sign(W, -18, -6.7, 0, "溫莎台", 2);
      N(-8.5, 8, { t: "plaster" });
      // 金十字旅館
      N(2, 12, { t: "stone", in: "wood", light: true, fl: 2 });
      K.sign(W, 2, -6.7, 0, "金十字旅館", 3);
      K.table(W, -1, -11, 0, 1.4, .9); K.table(W, 4.5, -11, 0, 1.4, .9); for (const x of [-1.7, -.3, 3.8, 5.2]) K.chair(W, x, -10.2, Math.PI);
      const bar = box(5, 1.1, .6, mat("darkwood"), 2, .55, -13.8); W.add(bar); W.blockMesh(bar); for (let i = 0; i < 7; i++) K.barrel(W, -1.4 + i * .9, -14.6, .8);
      K.candle(W, -1, -11, .8); K.candle(W, 4.5, -11, .8);
      N(13.5, 8); N(22, 8, { t: "plaster" }); N(30.5, 8, { t: "stone" }); N(39, 8);
      // 南側一排
      S(-44, 8); S(-35.5, 8, { t: "plaster" });
      // 驛站
      S(-26, 9, { t: "stone", fl: 1 }); K.sign(W, -26, 6.7, Math.PI, "驛站", 2); K.cart(W, -30, 3.2, Math.PI / 2, true); K.horse(W, -33.2, 3.2, -Math.PI / 2, 0x4a3020); K.horse(W, -33.2, 2, -Math.PI / 2, 0x2a1a12);
      S(-17, 8); S(-8.5, 8, { t: "plaster" });
      // 暗巷入口（x=0 附近）
      W.add(box(3, .01, 14, mat("dirt"), 0, .01, 14, false));
      S(8, 13, { t: "brick" }); S(19, 8, { t: "stone" });
      // 大衛的住處（白金漢街）
      S(28, 9, { t: "plaster", in: "wallpaper", light: true });
      K.bed(W, 31, 13, -Math.PI / 2); K.desk(W, 25, 13.5, Math.PI / 2); K.candle(W, 25, 13.5, .82); K.armchair(W, 28, 13.6, Math.PI, 0x5a4a3a);
      for (let i = 0; i < 3; i++) K.crate(W, 26 + i * .8, 9, .6);
      K.memento(W, "ld_luggage", 26.8, 9, .9, "房東克魯普太太", "大衛在倫敦租房時，房東克魯普太太常說自己「抽筋」，一定要喝點白蘭地才會好。她喝的當然是大衛櫃子裡的白蘭地，而且抽筋的次數越來越多。");
      K.quest(W, "q_shorthand", 16, -4.2, 1.3, "速記課本", "一本講速記的小書，滿頁都是點點、圓圈和彎彎曲曲的線條。聽說學會了，就能當國會的速記員。");
      S(38, 8, { t: "brick" });
      // 暗巷：兩側高牆、霧、盡頭是河邊的破屋
      wall(W, { x0: -1.6, z0: 15, x1: -1.6, z1: 24, h: 6, m: mat("brick") }); wall(W, { x0: 1.6, z0: 15, x1: 1.6, z1: 24, h: 6, m: mat("brick") });
      wall(W, { x0: -1.6, z0: 24, x1: 1.6, z1: 24, h: 6, m: mat("brick"), doors: [{ at: 1.6, w: 1.1 }] });
      K.lamp(W, 0, 23.5, 2.3, 0xff9a50, 1.5, 6); K.barrel(W, -.9, 18); K.crate(W, .9, 20, .6);
      // 監獄（街道東端）
      wall(W, { x0: 48, z0: -10, x1: 48, z1: 10, h: 7, m: mat("stone"), doors: [{ at: 10, w: 2.4 }] });
      W.add(box(2.6, 1.4, .8, mat("stone"), 48, 7.6, 0)); K.sign(W, 47.5, 0, -Math.PI / 2, "監獄", 2.4); W.add(box(.4, .1, .4, mat("iron"), 48, 2.6, 0));
      for (let i = 0; i < 5; i++) W.add(cyl(.03, .03, 2.4, mat("iron"), 5, 48, 1.2, -1 + i * .5));
      // 街景：路燈、攤位、馬車
      for (let x = -46; x <= 46; x += 11) { K.lampPost(W, x, -6.6); K.lampPost(W, x + 5.5, 6.6); }
      for (const [x, c] of [[-12, 0xa03030], [16, 0x30608a], [34, 0x6a8a30]]) { const st = new THREE.Group(); st.add(box(2.4, .9, 1, mat("wood"), 0, .45, 0)); st.add(box(2.6, .05, 1.4, mat("cloth", { color: c }), 0, 2, .1)); for (const sx of [-1.2, 1.2]) st.add(box(.06, 2, .06, mat("darkwood"), sx, 1, -.4)); for (let i = 0; i < 8; i++) st.add(new THREE.Mesh(new THREE.SphereGeometry(.09, 6, 5), mat("paint", { color: [0xc83a2a, 0xe8a030, 0x8ab040][i % 3] }))).position.set(-1 + i * .28, .98, 0); st.position.set(x, 0, -4.2); W.add(st); W.blockMesh(st); }
      K.cart(W, 12, 1.5, Math.PI / 2); K.horse(W, 9, 1.5, -Math.PI / 2, 0x5a4030);
      W.spot("spawn", -40, 0, -Math.PI / 2);
      W.spots.micawber = { x: -18, z: -10.6, ry: Math.PI, r: .8 };
      W.spot("coach", -26, 4.2, 0);
      W.spots.inn = { x: 2, z: -10, ry: Math.PI, r: .9 };
      W.spots.rooms = { x: 28, z: 12, ry: 0, r: .8 };
      W.spot("alley", 0, 20, Math.PI);
      W.spot("prison", 44, 0, -Math.PI / 2);
      W.extras = [["villager", -30, -3, 1.6], ["villager_f", -5, 4, -1.2], ["villager", 20, -3, 2], ["villager_f", 36, 3.5, -2.5], ["boy", -12, -2.6, 0]];
    },
  },

  // ======================================================== 通往多佛的大路（第五章）
  road: {
    sound: "wind",
    build(W) {
      setSeed(71);
      W.bounds = { x0: -24, z0: -78, x1: 24, z1: 30 };
      ground(W, 300, 300, "grass", 0, 0);
      path(W, [[0, 30], [-3, 10], [4, -14], [-2, -40], [3, -66], [0, -80]], 4, "dirt");
      // 起伏的丘陵
      for (let i = 0; i < 26; i++) { const sx = 8 + rnd() * 14, x = (rnd() > .5 ? 1 : -1) * (26 + rnd() * 40), z = 30 - rnd() * 120; const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat("grass")); m.scale.set(sx, 3 + rnd() * 5, sx * (.6 + rnd() * .6)); m.position.set(x, -.5, z); m.receiveShadow = true; W.add(m); }
      // 樹籬
      for (let z = 26; z > -76; z -= 2.2) { const off = Math.sin(z * .07) * 3; K.bush(W, -9 + off + rnd(), z, .9); K.bush(W, 10 + off + rnd(), z, .9, rnd() > .8 ? 0xf0f0f0 : null); }
      W.block(-12, -80, -9, 32); W.block(10.5, -80, 14, 32);
      // 乾草堆（大衛在這裡睡過一晚）
      for (const [x, z] of [[-6, -6], [6.5, -22]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(1.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat("thatch")); h.scale.y = 1.3; h.position.set(x, 0, z); h.castShadow = true; W.add(h); W.block(x - 1.3, z - 1.3, x + 1.3, z + 1.3); }
      K.memento(W, "rd_hay", -6, -4.2, .5, "路上的鍋匠", "去多佛的路上，一個兇惡的鍋匠攔住大衛，搶走了他的圍巾。和鍋匠同行的女人偷偷對大衛做嘴型：「快走！」大衛逃開時回頭一看，那個女人已經被鍋匠打倒在地上。");
      // 里程碑
      const mile = (z, n) => { W.add(box(.5, .9, .25, mat("stone"), 6, .45, z)); K.sign(W, 6, z, 0, `多佛 ${n} 哩`, 1.4).position.y = 1.2; };
      mile(14, 70); mile(-18, 50); mile(-48, 20); mile(-72, 6);
      // 二手衣店（大衛賣掉外套的地方）
      house(W, { x: -16, z: -32, w: 6, d: 5, h: 3, wallTex: "plaster", inTex: "plaster", roofTex: "thatch", roofH: 2, doors: [{ side: "e", at: .5 }], lit: true });
      K.sign(W, -12.8, -32, Math.PI / 2, "收購舊衣", 2);
      K.memento(W, "rd_jacket", 7, -62, .6, "白色的懸崖", "多佛的海邊懸崖是白色的，因為整片都是白堊——就是做粉筆的那種石頭。這裡是英國離歐洲大陸最近的地方，天氣好的時候，可以隔著海峽看見法國。");
      K.quest(W, "q_coins", -8.3, -32, 1.1, "賣外套換來的錢", "舊衣店老闆一直喊「喔，我的肺！我的肝！」，最後只肯付幾個便士。可是有了這點錢，大衛才能繼續往多佛走。");
      W.block(-19.5, -35, -12.5, -29); // 店在樹籬外，不讓走進去
      // 遠處的教堂尖塔（坎特伯雷）
      const sp = new THREE.Mesh(new THREE.ConeGeometry(2, 14, 6), mat("stone")); sp.position.set(30, 7, -90); W.add(sp); W.add(box(6, 16, 6, mat("stone"), 30, 8, -90));
      for (let i = 0; i < 30; i++) K.tree(W, (rnd() > .5 ? 1 : -1) * (16 + rnd() * 30), 30 - rnd() * 110, .9 + rnd() * .7, rnd() > .7 ? "pine" : "oak");
      W.spot("spawn", 0, 26, Math.PI);
      W.spot("end", 1, -70, Math.PI);
      W.extras = [["villager", 3, -36, 0], ["villager_f", -3, 4, 2]];
    },
  },

  // ======================================================== 多佛・貝西姨婆家（第五、十二章）
  dover: {
    sound: "wind",
    build(W) {
      setSeed(81);
      W.bounds = { x0: -26, z0: -26, x1: 26, z1: 18 };
      ground(W, 200, 120, "grass", 0, -40);
      // 白色懸崖與海
      const cliff = box(200, 30, 4, mat("paint", { color: 0xe8e6dc }), 0, -14.9, 21, false); W.add(cliff);
      K.water(W, 400, 200, 0, 120, -30);
      W.block(-200, 19, 200, 40); K.fence(W, -26, 18.6, 26, 18.6, 0xe8e2d0, .9);
      // 姨婆的小屋：整潔、門前一片草坪（驢子禁止進入！）
      house(W, { x: 0, z: -12, w: 12, d: 8, h: 3.2, floors: 2, wallTex: "plaster", inTex: "wallpaper", roofTex: "roof", roofH: 2.4, doors: [{ side: "s", at: .5 }], windows: { s: 4, n: 2, e: 2, w: 2 }, lit: true, lightI: 3.5 });
      // 客廳
      const bow = box(3, .5, .8, mat("cloth", { color: 0x6a7a5a }), -3.5, .25, -8.7); W.add(bow); W.blockMesh(bow);
      K.armchair(W, -3.8, -10.5, Math.PI, 0x4b5d3a); K.armchair(W, -1.5, -11.5, Math.PI * .8, 0x7a6a4a);
      K.table(W, 2, -12, 0, 1.4, 1, 0xf2ece0); K.chair(W, 1.2, -12, Math.PI / 2); K.chair(W, 2.8, -12, -Math.PI / 2);
      K.fireplace(W, -5.6, -13, Math.PI / 2, true); K.shelf(W, 3.5, -15.6, 0, 2, 2); K.rug(W, -2.5, -11.5, 3, 2.2);
      K.lamp(W, 2, -12, .8);
      // 迪克先生的風箏
      const kite = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.6), new THREE.MeshStandardMaterial({ map: K.tex("paper"), side: THREE.DoubleSide })); kite.position.set(4.5, 1.8, -15.8); kite.rotation.z = .5; W.add(kite);
      K.memento(W, "dv_kite", 4.5, -15.2, 1.3, "迪克先生的本名", "迪克先生的本名是理查・巴布利。他很討厭這個名字，因為他的親哥哥對他很壞。姨婆說：「在這個家裡，他就叫迪克先生，別的名字都不准提。」");
      // 草坪與驢子
      ground(W, 14, 10, "grass", 0, 2, .02);
      K.fence(W, -7, -3, -7, 8, 0xf0ece0, .8); K.fence(W, 7, -3, 7, 8, 0xf0ece0, .8); K.fence(W, -7, 8, -1.4, 8, 0xf0ece0, .8); K.fence(W, 1.4, 8, 7, 8, 0xf0ece0, .8);
      K.flowerBed(W, -4.5, -3.5, 4, .9); K.flowerBed(W, 4.5, -3.5, 4, .9, [0xf0f0ff, 0xe86a8a]);
      const donkey = (x, z, ry) => { const g = K.horse(W, x, z, ry, 0x8a8478); g.scale.set(.75, .7, .75); return g; };
      const d1 = donkey(-14, 6, .5), d2 = donkey(-17, 9, 1.8);
      W.updaters.push((t) => { d1.position.x = -14 + Math.sin(t * .3) * 2; d1.rotation.y = .5 + Math.cos(t * .3) * .6; });
      K.memento(W, "dv_donkey", -12, 3, .8, "姨婆的秘密", "貝西姨婆年輕時嫁給一個英俊的男人，他對她很壞，還把她的錢花光。分開以後，她仍然偷偷給他錢，一直到他死去。這是她從不對人說的往事，也是她說自己「不喜歡男人」的原因。");
      bench(W, 4, 15, Math.PI); K.tree(W, -20, -8, 1.3); K.tree(W, 18, -6, 1.2); K.tree(W, 20, 10, 1); K.tree(W, -22, 12, 1.1);
      path(W, [[0, 16], [0, 8], [0, -7.9]], 1.6, "dirt");
      W.spot("spawn", 10, 14, -Math.PI * .8);
      W.spot("gate", 0, 10, Math.PI);
      W.spots.parlour = { x: -2.6, z: -11.2, ry: Math.PI, r: .8 };
      W.extras = [["villager", -18, 3, 1]];
    },
  },


  // ======================================================== 坎特伯雷（第六、七、九、十、十二章）
  canterbury: {
    sound: "town",
    build(W) {
      setSeed(91);
      W.bounds = { x0: -40, z0: -30, x1: 40, z1: 26 };
      ground(W, 200, 200, "grass", 0, 0);
      ground(W, 90, 9, "cobble", 0, 0, .01);
      path(W, [[18, 4], [20, 14], [24, 20]], 2.6, "cobble");
      // 木骨架老房子：白牆＋深色木條
      const beams = (H, w, d, fl) => { const g = H.g; for (let f = 0; f <= fl; f++) g.add(box(w + .05, .14, d + .05, mat("darkwood"), 0, f * 3.2 + .05, 0, false)); for (let i = 0; i <= Math.floor(w / 1.6); i++) for (const sz of [-1, 1]) g.add(box(.12, 3.2 * fl, .06, mat("darkwood"), -w / 2 + i * w / Math.floor(w / 1.6), 1.6 * fl, sz * (d / 2 + .02), false)); };
      const T = (x, z, w, d, side, o = {}) => { const H = house(W, { x, z, w, d, h: 3.2, floors: o.fl || 2, wallTex: "plaster", inTex: o.in || "wallpaper", roofTex: "roof", roofH: 2.6, doors: [{ side, at: o.at || .5 }], windows: { [side]: Math.floor(w / 2.4) }, lit: true, light: !!o.light, lightI: 3.5 }); beams(H, w, d, o.fl || 2); return H; };
      T(-34, -10, 8, 7, "s"); T(-25.5, -10, 8, 7, "s");
      // 威克菲爾家（古老、樓上突出、一塵不染）
      T(-14, -11, 12, 9, "s", { in: "greenpaper", light: true });
      K.fireplace(W, -19.6, -11, Math.PI / 2, true); K.armchair(W, -17.4, -9.8, Math.PI * .7, 0x5a3a2a); K.armchair(W, -17.4, -12.6, Math.PI * .3, 0x5a3a2a);
      K.table(W, -12.5, -12, 0, 2.2, 1.1, 0xf4efe4); for (const x of [-13.4, -11.6]) { K.chair(W, x, -12.9, 0); K.chair(W, x, -11.1, Math.PI); }
      K.shelf(W, -9, -15.2, 0, 2.4, 2.2); K.rug(W, -15, -11, 3.6, 2.6); K.lamp(W, -12.5, -12, .8);
      const decanter = cyl(.08, .12, .3, mat("glass"), 10, -11.8, .93, -11.8); W.add(decanter);
      K.memento(W, "ct_decanter", -11.8, -11.8, 1.3, "「老兵」馬克勒姆太太", "安妮的母親馬克勒姆太太，學生們都偷偷叫她「老兵」。她總是替安妮的表哥傑克・馬爾頓向斯特朗博士要錢、要工作，一點也不覺得不好意思。");
      const keys = new THREE.Mesh(new THREE.TorusGeometry(.08, .015, 6, 12), mat("brass")); keys.position.set(-10, .82, -12.2); keys.rotation.x = Math.PI / 2; W.add(keys);
      K.memento(W, "ct_keys", -10, -12.4, 1.05, "彎腰看路的老房子", "威克菲爾家是一棟很老的房子，二樓整個往街道上方凸出來，長長的格子窗又凸得更遠，好像整棟房子都在彎腰看著路上的人。屋裡每個角落都擦得發亮，連門上的銅把手都閃閃發光。");
      // 事務所：烏利亞的圓形小辦公室
      T(-2, -10, 7, 7, "s", { in: "plaster", fl: 1, light: true });
      K.desk(W, -2, -11.5, 0); K.candle(W, -2.3, -11.5, .82); K.shelf(W, 0.6, -13.2, 0, 1.6, 2);
      const book = box(.35, .07, .25, mat("paint", { color: 0x5a2a1a }), -1.7, .83, -11.5); W.add(book);
      K.memento(W, "ct_tidd", -1.7, -11.5, 1.1, "《蒂德訴訟實務》", "烏利亞捧著讀的那本厚書，叫《蒂德訴訟實務》，是當時學法律的人必讀的大部頭。他說自己在「增進知識」，其實是在學怎麼抓住威克菲爾先生的把柄。");
      K.sign(W, -2, -6.3, 0, "威克菲爾與希普", 3);
      T(7, -10, 8, 7, "s"); T(15.5, -10, 8, 7, "s");
      // 南側：烏利亞家（簡陋）
      house(W, { x: -20, z: 11, w: 7, d: 6, h: 2.8, wallTex: "plaster", inTex: "plaster", roofTex: "thatch", roofH: 2, doors: [{ side: "n", at: .5 }], lit: true, lightI: 2.5 });
      K.table(W, -20, 12, 0, 1.2, .8, 0xd8d0c0); K.chair(W, -21, 12, Math.PI / 2); K.chair(W, -19, 12, -Math.PI / 2); K.candle(W, -20, 12, .8);
      for (let i = 0; i < 3; i++) W.add(cyl(.05, .04, .06, mat("paint", { color: 0xe8e0d0 }), 8, -20.3 + i * .3, .83, 12.2));
      T(-30, 11, 8, 6, "n", { fl: 1 }); T(-10, 11, 8, 6, "n");
      // 斯特朗博士的學校
      house(W, { x: 4, z: 14, w: 14, d: 8, h: 3.6, floors: 2, wallTex: "stone", inTex: "plaster", roofTex: "roof", roofH: 2.8, doors: [{ side: "n", at: .5 }], lit: true, lightI: 3 });
      for (let i = 0; i < 4; i++) { const d = box(2.4, .06, .5, mat("darkwood"), -.6 + (i % 2) * 4, .78, 15 + Math.floor(i / 2) * 1.4); W.add(d); W.blockMesh(d); }
      K.desk(W, 4, 17, Math.PI); K.shelf(W, 9, 17.6, Math.PI, 2, 2);
      K.memento(W, "ct_dict", 4, 17, 1.05, "斯特朗博士的字典", "博士花了好多年編一本希臘字根字典。照他的速度，學生們估計還要一千六百四十九年才編得完。");
      K.quest(W, "q_ledger", -20.6, 11.6, .95, "米考伯的證據", "一疊用細繩綁好的帳冊和信件，是米考伯先生偷偷抄下來的。上面記著烏利亞怎麼一步步騙走威克菲爾先生的錢。");
      K.flowerBed(W, -4, 6.5, 3, .8); K.flowerBed(W, 12, 6.5, 3, .8); bench(W, 4, 7, 0);
      // 大教堂（遠景）
      const cx = 22, cz = -24;
      W.add(box(26, 14, 10, mat("stone"), cx, 7, cz)); W.add(box(7, 30, 7, mat("stone"), cx - 4, 15, cz + 2));
      for (const dx of [-6.5, -1.5]) { const sp = new THREE.Mesh(new THREE.ConeGeometry(.6, 3, 4), mat("stone")); sp.position.set(cx + dx, 31.5, cz + 5); W.add(sp); }
      for (let i = 0; i < 5; i++) W.add(box(1.4, 5, .1, mat("window", { on: true, color: 0xffb060 }), cx - 10 + i * 4.6, 7, cz + 5.05, false));
      W.block(cx - 13, cz - 5, cx + 13, cz + 5);
      for (let x = -38; x <= 38; x += 9.5) K.lampPost(W, x, (x / 9.5) % 2 ? -4.8 : 4.8);
      K.tree(W, -38, 18, 1.2); K.tree(W, 30, 12, 1.3); K.tree(W, 34, 2, 1.1); K.tree(W, -36, -22, 1.2);
      W.spot("spawn", -38, 0, -Math.PI / 2);
      W.spot("street", -32, 0, -Math.PI / 2);
      W.spots.wickfield = { x: -14, z: -10.2, ry: Math.PI, r: .8 };
      W.spots.office = { x: -2, z: -10.4, ry: Math.PI, r: .75 };
      W.spots.heep = { x: -20, z: 10.6, ry: 0, r: .75 };
      W.spots.school = { x: 4, z: 13, ry: 0, r: .9 };
      W.extras = [["villager", -6, 2, 1.2], ["villager_f", 12, -2.8, -1.2], ["villager", 26, 1, -2]];
    },
  },

  // ======================================================== 海格特・斯提福茲家（第七、八、十一章）
  highgate: {
    sound: "wind",
    build(W) {
      setSeed(101);
      W.bounds = { x0: -26, z0: -24, x1: 26, z1: 22 };
      ground(W, 200, 200, "grass", 0, 0);
      path(W, [[0, 22], [0, 6], [0, -3]], 3, "dirt");
      house(W, { x: 0, z: -10, w: 16, d: 11, h: 3.6, floors: 2, wallTex: "brick", inTex: "greenpaper", roofTex: "roof", roofH: 3, doors: [{ side: "s", at: .5 }], windows: { s: 5, n: 3, e: 3, w: 3 }, lit: true, lightI: 3.5 });
      for (const sx of [-1.3, 1.3]) W.add(cyl(.18, .2, 3.4, mat("paint", { color: 0xeeeae0 }), 12, sx, 1.7, -4.2));
      W.add(box(3.4, .2, 1.4, mat("paint", { color: 0xeeeae0 }), 0, 3.5, -4.2));
      K.fireplace(W, -7.6, -10, Math.PI / 2, true); K.armchair(W, -5.4, -8.6, Math.PI * .7, 0x5a2a3a); K.armchair(W, -5.4, -11.6, Math.PI * .3, 0x5a2a3a);
      K.rug(W, -3, -10, 4, 3); K.table(W, 3, -11, 0, 2.4, 1.2, 0xf4efe4); K.shelf(W, 5.5, -15.2, 0, 2.6, 2.4); K.lamp(W, 3, -11, .8);
      // 牆上的肖像
      for (const [x, c] of [[-2, 0x4a3a2a], [1.5, 0x3a2a3a]]) { W.add(box(1, 1.3, .06, mat("brass"), x, 2.2, -15.35, false)); W.add(box(.85, 1.15, .07, mat("paint", { color: c }), x, 2.2, -15.33, false)); }
      // 豎琴
      const harp = new THREE.Group(); harp.add(box(.08, 1.6, .08, mat("brass"), 0, .8, 0)); harp.add(box(.7, .08, .08, mat("brass"), .35, 1.6, 0)); const arc = new THREE.Mesh(new THREE.TorusGeometry(.6, .04, 6, 14, Math.PI / 2), mat("brass")); arc.position.set(0, .9, 0); harp.add(arc); harp.position.set(6, 0, -7); W.add(harp); W.block(5.7, -7.3, 6.7, -6.7);
      K.memento(W, "hg_harp", 6, -7, 1.3, "蘿莎說話的方式", "蘿莎・達特爾從不直接說出自己的想法，總是用問句暗示別人：「真的是這樣嗎？我只是想知道而已。」大衛覺得，她的每一句話都像在磨刀。");
      K.memento(W, "hg_portrait", 1.5, -14.8, 1.6, "狄更斯的小女兒", "寫完這本書那年，狄更斯的小女兒出生了，他替她取名叫「朵拉」。可惜她只活了八個月，就葬在離這裡不遠的海格特墓園。書裡那個天真的朵拉，和現實裡的小朵拉，都沒能長大。");
      // 花園
      for (const [x, z] of [[-8, 4], [8, 4], [-8, 10], [8, 10]]) K.flowerBed(W, x, z, 4, 1.4, [0xd04a6a, 0xf0f0f0, 0x9a5ad0]);
      K.tree(W, -16, -2, 1.5); K.tree(W, 16, -4, 1.6); K.tree(W, -18, 14, 1.3); K.tree(W, 18, 14, 1.2); bench(W, 12, 8, -Math.PI / 2);
      wall(W, { x0: -22, z0: 18, x1: -2, z1: 18, h: 1.6, m: mat("brick") }); wall(W, { x0: 2, z0: 18, x1: 22, z1: 18, h: 1.6, m: mat("brick") });
      W.spot("spawn", 0, 21, Math.PI);
      W.spots.parlour = { x: -3, z: -9.4, ry: Math.PI, r: 1 };
      W.extras = [];
    },
  },

  // ======================================================== 諾伍德・斯本洛家花園（第七、八章）
  spenlow: {
    sound: "wind",
    build(W) {
      setSeed(111);
      W.bounds = { x0: -24, z0: -22, x1: 24, z1: 22 };
      ground(W, 200, 200, "grass", 0, 0);
      house(W, { x: 0, z: -14, w: 18, d: 8, h: 3.6, floors: 2, wallTex: "plaster", inTex: "wallpaper", roofTex: "roof", roofH: 3, doors: [{ side: "s", at: .5 }], windows: { s: 6 }, lit: true });
      path(W, [[0, 20], [0, 0], [0, -9.9]], 2.2, "dirt"); path(W, [[-14, 4], [14, 4]], 1.6, "dirt");
      // 花海
      setSeed(5);
      for (let i = 0; i < 12; i++) K.flowerBed(W, (i % 2 ? 1 : -1) * (4 + Math.floor(i / 2) % 3 * 4.5), -4 + Math.floor(i / 6) * 13 + (i % 3), 3.4, 1.4, [[0xf08aa0, 0xffffff], [0xe86a8a, 0xf0d050], [0xc09ae0, 0xffffff]][i % 3]);
      for (let i = 0; i < 14; i++) K.bush(W, -20 + rnd() * 40, -8 + rnd() * 26, 1, [0xf0a0b0, 0xffffff, 0xe8d050][i % 3]);
      // 涼亭
      const gz = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gz.add(cyl(.08, .08, 2.6, mat("paint", { color: 0xf4f0e6 }), 8, Math.cos(a) * 2, 1.3, Math.sin(a) * 2)); }
      const rf = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.4, 6), mat("paint", { color: 0xe8e0d0 })); rf.position.y = 3.3; gz.add(rf); gz.add(cyl(2.1, 2.1, .15, mat("wood"), 6, 0, .08, 0));
      gz.position.set(12, 0, 12); W.add(gz); bench(W, 12, 12.9, Math.PI);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; W.block(12 + Math.cos(a) * 2 - .1, 12 + Math.sin(a) * 2 - .1, 12 + Math.cos(a) * 2 + .1, 12 + Math.sin(a) * 2 + .1); }
      // 溫室
      const gh = box(6, 2.6, 4, mat("glass"), -13, 1.3, 12); W.add(gh); W.blockMesh(gh); for (let i = 0; i < 6; i++) W.add(box(.06, 2.6, 4.02, mat("paint", { color: 0xf0f0f0 }), -16 + i * 1.2, 1.3, 12, false));
      // 吉普（朵拉的小狗）
      const jip = new THREE.Group(); jip.add(box(.45, .22, .2, mat("paint", { color: 0x1a1410 }), 0, .25, 0)); jip.add(box(.18, .18, .18, mat("paint", { color: 0x1a1410 }), .28, .38, 0)); for (const sx of [-.15, .15]) for (const sz of [-.07, .07]) jip.add(box(.05, .16, .05, mat("paint", { color: 0x1a1410 }), sx, .08, sz)); jip.position.set(10, 0, 10); W.add(jip);
      W.updaters.push((t) => { jip.position.x = 10 + Math.sin(t * .7) * 3; jip.position.z = 9 + Math.cos(t * .5) * 2; jip.rotation.y = -Math.cos(t * .7) * 1.2; jip.position.y = Math.abs(Math.sin(t * 8)) * .05; });
      K.memento(W, "sp_jip", 6, 9, .5, "斯本洛先生的遺囑", "斯本洛先生是專門處理遺囑的律師，常提醒別人要把身後事安排好。沒想到他在坐馬車時突然去世，自己卻沒有留下任何遺囑，財產也比大家以為的少得多。");
      K.memento(W, "sp_flower", -4, -4, .6, "博士公堂", "斯本洛的事務所在「博士公堂」，那是倫敦一個很古老的法庭，專門處理遺囑、婚姻和海上的案件。大衛覺得那裡安靜又懶洋洋的，像一間讓人想打瞌睡的老俱樂部。");
      K.quest(W, "q_bouquet", -8.5, 9, .7, "一束花", "從花圃裡摘下的天竺葵和玫瑰。第一次見到朵拉，總不能空著手。");
      W.spot("spawn", 0, 20, Math.PI);
      W.spots.garden = { x: 2, z: 3, ry: Math.PI / 2, r: 1 };
      W.spot("gazebo", 12, 10.8, Math.PI);
      W.extras = [];
    },
  },

  // ======================================================== 大衛的家（第九、十一、十二章）
  davidhome: {
    sound: "room",
    build(W) {
      setSeed(121);
      W.bounds = { x0: -22, z0: -20, x1: 22, z1: 22 };
      ground(W, 200, 200, "grass", 0, 0);
      path(W, [[0, 22], [0, 8], [0, -1]], 1.8, "dirt");
      house(W, { x: 0, z: -7, w: 16, d: 11, h: 3.3, wallTex: "plaster", inTex: "wallpaper", roofTex: "roof", roofH: 2.6, doors: [{ side: "s", at: .5 }], windows: { s: 4, n: 3, e: 2, w: 2 }, lit: true, lightI: 3.5 });
      partition(W, 2.5, -1.6, 2.5, -12.4, [5.2], 3.3, "greenpaper");
      // 客廳兼飯廳（朵拉管家：一團亂）
      K.table(W, -2.5, -8, 0, 2.2, 1.1, 0xf4efe4); for (const x of [-3.3, -1.7]) { K.chair(W, x, -8.9, 0); K.chair(W, x, -7.1, Math.PI); }
      K.fireplace(W, -7.6, -6.5, Math.PI / 2, true); K.armchair(W, -5.6, -4, Math.PI * .75, 0xd88a9a); K.rug(W, -4.5, -5, 3, 2.2); K.lamp(W, -2.5, -8, .8);
      const lob = new THREE.Mesh(new THREE.SphereGeometry(.18, 8, 6), mat("paint", { color: 0xc83a2a })); lob.scale.set(1.6, .6, 1); lob.position.set(-2, .85, -8.2); W.add(lob);
      K.memento(W, "dh_lobster", -2, -8.2, 1.15, "靠不住的僕人", "大衛和朵拉的家換了一個又一個僕人：有的偷喝酒，有的偷東西，有個小廝甚至偷了朵拉的手錶，最後被法院判了流放。朵拉哭著說：「都是因為我不會管家。」");
      const pag = new THREE.Group(); pag.add(box(.7, .5, .6, mat("paint", { color: 0xb03a2a }), 0, .25, 0)); const pr = new THREE.Mesh(new THREE.ConeGeometry(.6, .5, 4), mat("paint", { color: 0xd8b040 })); pr.position.y = .75; pr.rotation.y = Math.PI / 4; pag.add(pr); pag.position.set(-6.5, 0, -11); W.add(pag); W.blockMesh(pag);
      K.memento(W, "dh_jip", -6.5, -10.2, .8, "朵拉的烹飪書", "大衛買了一本烹飪書送給朵拉，希望她學著管家。結果朵拉翻沒幾頁就說頭痛，那本書最後的用處，是讓吉普站在上面表演。");
      // 書房
      K.desk(W, 5.5, -11, 0); K.candle(W, 5.9, -11, .82); K.chair(W, 5.5, -10.2, Math.PI); K.shelf(W, 7.5, -8, -Math.PI / 2, 2.4, 2.2); K.shelf(W, 4, -12.2, 0, 2, 2.2);
      for (let i = 0; i < 8; i++) W.add(box(.3, .01, .22, mat("paper"), 4.3 + (i % 4) * .2, .81 + Math.floor(i / 4) * .015, -11 + (i % 2) * .05, false));
      K.memento(W, "dh_manuscript", 5.2, -11, 1.05, "狄更斯最寵愛的孩子", "狄更斯說，在他所有的書裡，他最愛《塊肉餘生錄》，稱它是自己「最寵愛的孩子」。大衛當過國會速記員、後來成為小說家——這也正是狄更斯自己走過的路。");
      K.quest(W, "q_letter", 6.3, -11, 1.05, "寫給姑姑們的信", "大衛寫了一封很長、很誠懇的信，請朵拉的兩位姑姑同意他去看朵拉。他改了好幾遍，才敢封起來。");
      // 花園
      K.flowerBed(W, -6, 3, 3, 1.2); K.flowerBed(W, 6, 3, 3, 1.2, [0xe8e8ff, 0xe86a8a]); K.tree(W, -12, 8, 1.3); K.tree(W, 12, 10, 1.2); bench(W, 8, 9, -Math.PI / 2);
      K.fence(W, -16, 16, -1.2, 16, 0xf0ece0, .9); K.fence(W, 1.2, 16, 16, 16, 0xf0ece0, .9);
      W.spot("spawn", 0, 19, Math.PI);
      W.spots.parlour = { x: -3.6, z: -5, ry: Math.PI / 2, r: .8 };
      W.spots.study = { x: 5.5, z: -9.2, ry: Math.PI, r: .8 };
      W.spots.garden = { x: 0, z: 5, ry: 0, r: 1.2 };
      W.extras = [];
    },
  },

  // ======================================================== 格雷夫森德碼頭（第十一章）
  dock: {
    sound: "sea",
    build(W) {
      setSeed(131);
      W.bounds = { x0: -30, z0: -16, x1: 30, z1: 10 };
      ground(W, 200, 60, "cobble", 0, -20);
      K.water(W, 400, 200, 0, 108, -1);
      W.add(box(200, 1, .8, mat("stone"), 0, -.45, 9.6)); W.block(-200, 9.4, 200, 200);
      // 移民船
      const ship = new THREE.Group(); const hull = box(34, 5, 8, mat("tar", { rx: 6, ry: 1 }), 0, 0, 0); ship.add(hull); ship.add(box(34.4, .3, 8.4, mat("wood"), 0, 2.6, 0));
      for (const x of [-10, 2, 12]) { ship.add(cyl(.3, .35, 22, mat("darkwood"), 8, x, 13, 0)); for (const y of [8, 14, 19]) { ship.add(box(.25, .25, 9 - (y - 8) * .3, mat("darkwood"), x, y, 0)); const sail = box(.05, 4.2, 8 - (y - 8) * .3, mat("cloth", { color: 0xeee6d2 }), x + .3, y - 2.2, 0); ship.add(sail); } }
      ship.add(box(6, 3, 7, mat("wood"), 13, 4, 0));
      ship.position.set(0, -.5, 15); W.add(ship); W.updaters.push((t) => { ship.rotation.z = Math.sin(t * .6) * .012; ship.position.y = -.5 + Math.sin(t * .8) * .08; });
      const plank = box(1.4, .12, 6, mat("wood"), -6, .9, 10); plank.rotation.x = -.25; W.add(plank); W.addRamp(-6, 10, 1.4, 6, .22, 1.7);
      K.sign(W, -6, 9, 0, "開往澳洲", 2.6);
      // 碼頭上的行李與人群
      for (let i = 0; i < 14; i++) K.crate(W, -24 + rnd() * 48, -2 + rnd() * 9, .6 + rnd() * .4, rnd()); for (let i = 0; i < 8; i++) K.barrel(W, -24 + rnd() * 48, -4 + rnd() * 10, .9);
      for (let x = -26; x <= 26; x += 13) K.lampPost(W, x, -8);
      townRow(W, -14, -30, 30, 7.5, ["brick", "stone", "plaster"], 13);
      const bag = box(.6, .4, .4, mat("paint", { color: 0x5a3a24 }), -4, .2, 4); W.add(bag);
      K.memento(W, "dk_bag", -4, 4, .7, "移民澳洲", "1850 年前後，有很多英國窮人搭船移民到澳洲，海上航程要三、四個月。政府和慈善團體會補助船票，讓他們在新的土地上重新開始——就像佩格蒂先生和米考伯一家。");
      W.spot("spawn", 0, -10, 0);
      W.spots.ship = { x: -6, z: 4, ry: Math.PI, r: 1.1 };
      W.extras = [["fisher", 8, 3, -1], ["villager", 14, 0, 2], ["villager_f", -14, 1, 1], ["villager", -18, 5, 2.4], ["villager_f", 18, 5, -2]];
    },
  },

  // ======================================================== 瑞士山谷（第十二章）
  swiss: {
    sound: "wind",
    build(W) {
      setSeed(141);
      W.bounds = { x0: -26, z0: -30, x1: 26, z1: 24 };
      ground(W, 300, 300, "snow", 0, 0);
      path(W, [[0, 24], [-2, 6], [3, -10], [0, -28]], 2.4, "dirt");
      // 群山
      for (let i = 0; i < 18; i++) { const a = rnd() * Math.PI * 2, r = 55 + rnd() * 50, h = 25 + rnd() * 35; const m = new THREE.Mesh(new THREE.ConeGeometry(h * .8, h, 7), mat("rock")); m.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r); W.add(m); const cap = new THREE.Mesh(new THREE.ConeGeometry(h * .32, h * .4, 7), mat("snow")); cap.position.set(m.position.x, h - 2 - h * .2 + .5, m.position.z); W.add(cap); }
      for (let i = 0; i < 46; i++) K.tree(W, (rnd() > .5 ? 1 : -1) * (6 + rnd() * 30), 24 - rnd() * 60, .9 + rnd() * .8, "pine");
      // 小溪
      const brook = new THREE.Mesh(new THREE.PlaneGeometry(3, 80), new THREE.MeshStandardMaterial({ color: 0x5a8aa0, roughness: .1, metalness: .2 })); brook.rotation.x = -Math.PI / 2; brook.rotation.z = .35; brook.position.set(10, .02, 0); W.add(brook);
      house(W, { x: -10, z: -12, w: 8, d: 6, h: 3, wallTex: "wood", inTex: "wood", roofTex: "roof", roofH: 2.6, doors: [{ side: "e", at: .5 }], lit: true });
      K.fireplace(W, -13.6, -12, Math.PI / 2, true); K.bed(W, -8, -13.6, Math.PI / 2); K.desk(W, -10, -9.6, Math.PI);
      K.memento(W, "sw_letter", -10, -9.6, 1.05, "每月一期的連載", "《塊肉餘生錄》最早不是一整本書，而是從 1849 年到 1850 年，每個月出版一期，總共十九期（最後一期是雙倍份量），每期一先令。當時的讀者，每個月都在等大衛的下一段人生。");
      W.spot("spawn", 0, 20, Math.PI);
      W.spots.valley = { x: 2, z: -6, ry: Math.PI, r: 1 };
      W.extras = [];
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
