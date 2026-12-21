// 劇情全部在 3D 裡演：鏡頭切到說話的人、對話框、選項、情緒姿態；小遊戲仍用 2D 版
import * as THREE from "three";

const css = `
#s3{position:fixed;left:0;right:0;bottom:0;z-index:30;display:none;padding:0 4vw 3.2vh;pointer-events:none}
#s3 .box{pointer-events:auto;max-width:980px;margin:0 auto;background:linear-gradient(180deg,rgba(28,20,12,.86),rgba(18,12,6,.92));border:1px solid rgba(214,180,120,.55);border-radius:14px;padding:16px 22px 18px;box-shadow:0 8px 30px rgba(0,0,0,.5);color:#f3e7cf;font:20px/1.65 "Noto Serif TC",serif;min-height:96px;position:relative;cursor:pointer}
#s3 .nm{position:absolute;top:-17px;left:18px;padding:3px 16px;border-radius:999px;font-size:16px;font-weight:700;color:#1b1208;background:#e6c98d;box-shadow:0 2px 8px rgba(0,0,0,.35)}
#s3 .nm:empty{display:none}
#s3 .tx.narr{font-style:italic;color:#e8dcc2}
#s3 .go{position:absolute;right:16px;bottom:8px;font-size:14px;opacity:.7;animation:s3b 1s infinite}
@keyframes s3b{50%{transform:translateY(3px)}}
#s3c{position:fixed;inset:0;z-index:31;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:rgba(0,0,0,.25)}
#s3c button{min-width:min(560px,86vw);padding:13px 18px;border-radius:12px;border:1px solid #d6b478;background:rgba(30,20,10,.92);color:#f6e8c8;font:18px "Noto Serif TC",serif;cursor:pointer}
#s3c button:hover{background:rgba(80,55,25,.95)}
#s3c .pr{color:#f6e8c8;font:18px "Noto Serif TC",serif;text-shadow:0 2px 6px #000;margin-bottom:6px}
#s3o{position:fixed;inset:0;z-index:32;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.72);cursor:pointer}
#s3o img{max-width:86vw;max-height:78vh;border-radius:10px;box-shadow:0 10px 40px #000;border:6px solid #e8dcc0}
#s3o .pg{max-width:min(640px,86vw);background:#efe3c6;color:#3a2a18;padding:28px 34px;border-radius:6px;font:19px/1.9 "Noto Serif TC",serif;box-shadow:0 10px 40px #000;white-space:pre-line}
#s3o .pg b{display:block;text-align:center;font-size:22px;margin-bottom:10px}
#s3skip{position:fixed;top:12px;right:12px;z-index:33;display:none;padding:6px 14px;border-radius:999px;border:1px solid #d6b478;background:rgba(20,14,8,.8);color:#f3e7cf;font:14px sans-serif;cursor:pointer}
#s3bar1,#s3bar2{position:fixed;left:0;right:0;height:0;background:#000;z-index:29;transition:height .5s}
#s3bar1{top:0}#s3bar2{bottom:0}
`;

export function createStory3D(api) {
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
  const el = (h) => { const d = document.createElement("div"); d.innerHTML = h; const n = d.firstElementChild; document.body.appendChild(n); return n; };
  const box = el(`<div id="s3"><div class="box"><div class="nm"></div><div class="tx"></div><div class="go">▼</div></div></div>`);
  const chc = el(`<div id="s3c"></div>`), ov = el(`<div id="s3o"></div>`), skip = el(`<button id="s3skip">跳過這段 ⏭</button>`);
  const bar1 = el(`<div id="s3bar1"></div>`), bar2 = el(`<div id="s3bar2"></div>`);
  const nm = box.querySelector(".nm"), tx = box.querySelector(".tx");
  let advance = null, typing = null, skipping = false, pendingChoice = null;
  const next = () => { if (typing) { typing(); return; } if (advance) { const a = advance; advance = null; a(); } };
  box.addEventListener("click", next);
  addEventListener("keydown", (e) => { if (box.style.display === "block" && (e.key === " " || e.key === "Enter" || e.key === "e" || e.key === "E")) { e.preventDefault(); next(); } });
  skip.onclick = () => { skipping = true; if (typing) typing(); next(); if (pendingChoice) { const r = pendingChoice; pendingChoice = null; chc.style.display = "none"; r(-1); } if (ov.style.display === "flex") ov.click(); };
  const wait = () => new Promise((r) => (advance = r));
  async function type(name, text, narr) {
    nm.textContent = name || ""; tx.className = "tx" + (narr ? " narr" : ""); box.style.display = "block";
    if (skipping) { tx.textContent = text; return; }
    let i = 0, stop = false; tx.textContent = "";
    await new Promise((res) => { typing = () => { stop = true; }; const tick = () => { if (stop || i >= text.length) { tx.textContent = text; typing = null; res(); return; } tx.textContent = text.slice(0, ++i); setTimeout(tick, 28); }; tick(); });
    if (skipping) return;
    await wait();
  }
  function choose(opts, prompt) {
    if (skipping) return Promise.resolve(-1);
    return new Promise((res0) => {
      const res = (i) => { pendingChoice = null; res0(i); }; pendingChoice = res;
      chc.innerHTML = prompt ? `<div class="pr">${prompt}</div>` : ""; chc.style.display = "flex";
      opts.forEach((o, i) => { const b = document.createElement("button"); b.textContent = o; b.onclick = () => { chc.style.display = "none"; res(i); }; chc.appendChild(b); });
    });
  }
  function overlay(html) { return new Promise((res) => { ov.innerHTML = html; ov.style.display = "flex"; ov.onclick = () => { ov.style.display = "none"; res(); }; if (skipping) ov.click(); }); }
  const nameOf = (id) => (window.CHARS?.[id]?.name) || "";

  // 鏡頭：一場戲只用一個穩定的「全景」鏡位，把在場的人都框進來；
  // 只有新的人加入、或說話的人跑出畫面時才換位，而且慢慢移過去（不暈、不穿模）
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let cast = [], shot = null;
  api.speaker = null;
  function inShot(a) {
    if (!shot || !a) return false;
    const p = a.root.position, d = V(p.x - shot.pos.x, 0, p.z - shot.pos.z), f = V(shot.look.x - shot.pos.x, 0, shot.look.z - shot.pos.z).normalize();
    const len = d.length(); if (len < 1.2) return false; d.normalize();
    return d.dot(f) > Math.cos(.42);
  }
  let anchor = null;
  function frame(force) {
    const h = api.heroActor(); if (!h) return;
    const an = anchor && anchor.root ? anchor : h, ap = an.root.position;
    // 只框跟「說話的人」在同一處（6 公尺內）的人，遠處的人不硬塞進畫面
    const list = cast.filter((a) => a && a.root).concat([h]).filter((a, i, arr) => arr.indexOf(a) === i && a.root.position.distanceTo(ap) < 6);
    if (!list.includes(an)) list.push(an);
    if (!force && shot && list.every(inShot)) return;
    const c = V(0, 0, 0); list.forEach((a) => c.add(a.root.position)); c.multiplyScalar(1 / list.length);
    let spread = 0; list.forEach((a) => spread = Math.max(spread, a.root.position.distanceTo(c)));
    const want = Math.max(3.4, spread * 1.6 + 2.6);
    // 角色們的平均朝向 → 優先從正面拍
    const fy = h.root.rotation.y; let best = null;
    for (let i = 0; i < 16; i++) {
      const yaw = fy + i * Math.PI / 8, dir = V(Math.sin(yaw), .32, Math.cos(yaw)).normalize();
      const from = V(c.x, 1.25, c.z), free = api.clear ? api.clear(from, dir, want + .6) : want;
      const front = Math.cos(i * Math.PI / 8);   // 越正面分數越高
      const score = Math.min(free, want) / want * 3 + front * .8 - (free < 2 ? 3 : 0);
      if (!best || score > best.score) best = { score, dir, d: Math.min(want, free - .5) };
    }
    const look = V(c.x, 1.15, c.z);
    shot = { pos: look.clone().addScaledVector(best.dir, Math.max(1.6, best.d)), look };
    api.setCine(shot.pos, shot.look);
  }
  function face(a, b) { if (!a || !b || a === b) return; const p = a.root.position, q = b.root.position; a.root.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); }
  function shotOn(speaker, listener) {
    if (!speaker) return;
    anchor = speaker; if (!cast.includes(speaker)) cast.push(speaker);
    if (listener && !cast.includes(listener)) cast.push(listener);
    if (listener && speaker.root.position.distanceTo(listener.root.position) < 8) { face(speaker, listener); face(listener, speaker); }
    frame(false);
  }
  function wide() { frame(false); }

  async function run(list, ctx) {
    for (const e of list) {
      if (e.say) {
        const a = api.getActor(e.say); a && a.setExpr && a.setExpr(e.expr);
        const other = e.say === ctx.hero ? ctx.last : api.heroActor();
        shotOn(a, other && other !== a ? other : null);
        if (a) a.talking = 99; api.speaker = a;
        await type(nameOf(e.say), e.text, false);
        if (a) a.talking = 0; api.speaker = null;
        if (e.say !== ctx.hero) ctx.last = a;
      } else if (e.narr) { wide(); await type("", e.narr, true); }
      else if (e.show) { const a = api.getActor(e.show); a && a.setExpr && a.setExpr(e.expr); }
      else if (e.choice) { box.style.display = "none"; let i = await choose(e.choice.map((c) => c.text)); if (i < 0) i = 0; await run(e.choice[i].then || [], ctx); }
      else if (e.act) {
        box.style.display = "none"; wide();
        if (e.act.type === "hold") await choose([`按住不放：${e.act.label}`], e.act.prompt);
        else await choose([e.act.label], e.act.prompt);
        if (e.act.sfx) api.sfx && api.sfx(e.act.sfx);
      } else if (e.explore) {
        const sp = e.explore.spots, seen = new Set(), need = Math.min(e.explore.need || sp.length, sp.length);
        while (true) {
          box.style.display = "none"; wide();
          const opts = sp.map((s) => (seen.has(s) ? "✓ " : "") + s.label); if (seen.size >= need) opts.push("繼續 →");
          const i = await choose(opts, e.explore.prompt);
          if (i < 0 || i >= sp.length) break; seen.add(sp[i]); await run(sp[i].then || [], ctx);
          if (seen.size === sp.length) break;
        }
      } else if (e.cg) { box.style.display = "none"; await overlay(`<img src="../art/cg_${e.cg}.jpg">`); }
      else if (e.diary) { box.style.display = "none"; await overlay(`<div class="pg"><b>— 日記 —</b>${e.diary}</div>`); }
      else if (e.card) { box.style.display = "none"; const c = e.card; await overlay(`<div class="pg"><b>${c[0] || ""}</b>${c.slice(1).filter(Boolean).join("\n\n")}</div>`); }
      else if (e.game) { if (skipping) continue; box.style.display = "none"; api.setCine(null); await api.game(ctx.ch, ctx.idx); frame(true); }
    }
  }

  async function play(beat) {
    const script = window.STORY?.chapters?.[beat.ch]?.script || [];
    skipping = false; skip.style.display = "block"; bar1.style.height = bar2.style.height = "7vh";
    const ctx = { ch: beat.ch, hero: api.heroId(), last: null, idx: 0 };
    cast = []; shot = null; anchor = null; frame(true);
    for (let i = beat.from; i < beat.to && i < script.length; i++) { ctx.idx = i; await run([script[i]], ctx); }
    box.style.display = "none"; chc.style.display = "none"; skip.style.display = "none"; bar1.style.height = bar2.style.height = "0";
    api.setCine(null);
  }
  return { play };
}
