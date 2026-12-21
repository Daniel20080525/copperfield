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
  let advance = null, typing = null, skipping = false;
  const next = () => { if (typing) { typing(); return; } if (advance) { const a = advance; advance = null; a(); } };
  box.addEventListener("click", next);
  addEventListener("keydown", (e) => { if (box.style.display === "block" && (e.key === " " || e.key === "Enter" || e.key === "e" || e.key === "E")) { e.preventDefault(); next(); } });
  skip.onclick = () => { skipping = true; next(); if (ov.style.display === "flex") ov.click(); };
  const wait = () => new Promise((r) => (advance = r));
  async function type(name, text, narr) {
    nm.textContent = name || ""; tx.className = "tx" + (narr ? " narr" : ""); box.style.display = "block";
    if (skipping) { tx.textContent = text; return; }
    let i = 0, stop = false; tx.textContent = "";
    await new Promise((res) => { typing = () => { stop = true; }; const tick = () => { if (stop || i >= text.length) { tx.textContent = text; typing = null; res(); return; } tx.textContent = text.slice(0, ++i); setTimeout(tick, 28); }; tick(); });
    await wait();
  }
  function choose(opts, prompt) {
    if (skipping) return Promise.resolve(opts[opts.length - 1] === "繼續 →" ? opts.length - 1 : 0);
    return new Promise((res) => {
      chc.innerHTML = prompt ? `<div class="pr">${prompt}</div>` : ""; chc.style.display = "flex";
      opts.forEach((o, i) => { const b = document.createElement("button"); b.textContent = o; b.onclick = () => { chc.style.display = "none"; res(i); }; chc.appendChild(b); });
    });
  }
  function overlay(html) { return new Promise((res) => { ov.innerHTML = html; ov.style.display = "flex"; ov.onclick = () => { ov.style.display = "none"; res(); }; if (skipping) ov.click(); }); }
  const nameOf = (id) => (window.CHARS?.[id]?.name) || "";

  // 鏡頭：對著說話的人（從聽的人肩膀後方看過去）
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function shotOn(speaker, listener) {
    if (!speaker) return;
    const sp = speaker.root.position, hh = (speaker.ap?.h || 1.7) * .92;
    let dir;
    if (listener && listener !== speaker) {
      const lp = listener.root.position; dir = V(lp.x - sp.x, 0, lp.z - sp.z);
      if (dir.lengthSq() < .01) dir = V(Math.sin(speaker.root.rotation.y), 0, Math.cos(speaker.root.rotation.y));
      dir.normalize();
      speaker.root.rotation.y = Math.atan2(dir.x, dir.z);
      listener.root.rotation.y = Math.atan2(-dir.x, -dir.z);
    } else dir = V(Math.sin(speaker.root.rotation.y), 0, Math.cos(speaker.root.rotation.y));
    const side = V(dir.z, 0, -dir.x);
    const pos = sp.clone().addScaledVector(dir, 1.75).addScaledVector(side, 1.05); pos.y = hh + .05;
    api.setCine(pos, V(sp.x, hh - .05, sp.z));
  }
  function wide() {
    const h = api.heroActor(); if (!h) return;
    const p = h.root.position, f = V(Math.sin(h.root.rotation.y), 0, Math.cos(h.root.rotation.y));
    const side = V(f.z, 0, -f.x);
    api.setCine(p.clone().addScaledVector(f, 4.2).addScaledVector(side, 2.2).add(V(0, 2.4, 0)), V(p.x, 1.1, p.z));
  }

  async function run(list, ctx) {
    for (const e of list) {
      if (e.say) {
        const a = api.getActor(e.say); a && a.setExpr && a.setExpr(e.expr);
        const other = e.say === ctx.hero ? ctx.last : api.heroActor();
        shotOn(a, other && other !== a ? other : null);
        if (a) a.talking = 99;
        await type(nameOf(e.say), e.text, false);
        if (a) a.talking = 0;
        if (e.say !== ctx.hero) ctx.last = a;
      } else if (e.narr) { wide(); await type("", e.narr, true); }
      else if (e.show) { const a = api.getActor(e.show); a && a.setExpr && a.setExpr(e.expr); }
      else if (e.choice) { box.style.display = "none"; const i = await choose(e.choice.map((c) => c.text)); await run(e.choice[i].then || [], ctx); }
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
          if (i >= sp.length) break; seen.add(sp[i]); await run(sp[i].then || [], ctx);
          if (seen.size === sp.length) break;
        }
      } else if (e.cg) { box.style.display = "none"; await overlay(`<img src="../art/cg_${e.cg}.jpg">`); }
      else if (e.diary) { box.style.display = "none"; await overlay(`<div class="pg"><b>— 日記 —</b>${e.diary}</div>`); }
      else if (e.card) { box.style.display = "none"; const c = e.card; await overlay(`<div class="pg"><b>${c[0] || ""}</b>${c.slice(1).filter(Boolean).join("\n\n")}</div>`); }
      else if (e.game) { box.style.display = "none"; api.setCine(null); await api.game(ctx.ch, ctx.idx); }
    }
  }

  async function play(beat) {
    const script = window.STORY?.chapters?.[beat.ch]?.script || [];
    skipping = false; skip.style.display = "block"; bar1.style.height = bar2.style.height = "7vh";
    const ctx = { ch: beat.ch, hero: api.heroId(), last: null, idx: 0 };
    for (let i = beat.from; i < beat.to && i < script.length; i++) { ctx.idx = i; await run([script[i]], ctx); }
    box.style.display = "none"; chc.style.display = "none"; skip.style.display = "none"; bar1.style.height = bar2.style.height = "0";
    api.setCine(null);
  }
  return { play };
}
