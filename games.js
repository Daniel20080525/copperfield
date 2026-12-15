// 劇情小遊戲：都改編自原著真的發生過的事。結果只影響當下的感受，不改變劇情。
window.MINI = (function () {
  "use strict";
  const W = 1280, H = 720;
  let cv, g, ui, root;
  function setup(api) {
    root = api.$("mini"); cv = api.$("miniCv"); g = cv.getContext("2d"); ui = api.$("miniUi");
    ui.innerHTML = ""; root.style.display = "block";
  }
  function close() { root.style.display = "none"; ui.innerHTML = ""; g.clearRect(0, 0, W, H); }
  function el(cls, html, parent) { const d = document.createElement("div"); d.className = cls; d.innerHTML = html; (parent || ui).appendChild(d); return d; }
  function card(title, text, btn) {
    return new Promise((res) => {
      const d = el("start", `<h3>${title}</h3><p>${text}</p><p style="opacity:.7;font-size:18px">${btn || "點一下開始"}</p>`);
      d.onclick = (e) => { e.stopPropagation(); d.remove(); res(); };
    });
  }
  const bgCache = {};
  function bgImg(name) {
    if (!bgCache[name]) { const im = new Image(); im.src = `art/bg_${name}.jpg`; bgCache[name] = im; }
    return bgCache[name];
  }
  function drawBg(name, dark) {
    const im = bgImg(name);
    if (im.complete && im.naturalWidth) g.drawImage(im, 0, 0, W, H);
    else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#5a4632"); gr.addColorStop(1, "#1e150c"); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    if (dark) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, W, H); }
  }
  function loop(fn) {
    return new Promise((res) => {
      let last = performance.now(), stop = false;
      const tick = (t) => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (fn(dt, () => stop = true) === false) stop = true; if (stop) res(); else requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
  function clickPos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }

  // ------------------------------------------------ 1. 酒行洗瓶子
  async function bottles(api) {
    if (api.skip) return { score: 0 };
    setup(api);
    await card("酒行的一天", "把流過來的空酒瓶洗乾淨、貼上標籤。<br>點一下瓶子：清洗；再點一下：貼標籤封蠟。<br>工頭在看著你，動作要快。");
    const hud = el("hud", ""); const msg = el("msg", ""); msg.style.opacity = 0;
    const thoughts = [[8, "手好冷……水裡全是酒味。"], [17, "我曾經想當一個有學問的人。"], [26, "斯提福茲和特拉德爾，現在在做什麼呢？"], [35, "媽媽……"], [42, "我會不會一輩子都待在這裡？"]];
    let t = 0, spawn = 0, done = 0, missed = 0; const bs = [];
    const onClick = (e) => { const p = clickPos(e); for (const b of bs) if (Math.abs(p.x - b.x) < 34 && p.y > b.y - 110 && p.y < b.y + 10 && b.s < 2) { b.s++; if (b.s === 2) { done++; api.sfx("door"); } break; } };
    cv.addEventListener("click", onClick);
    await loop((dt) => {
      t += dt; spawn -= dt;
      if (spawn <= 0 && t < 45) { bs.push({ x: W + 40, y: 560, s: 0 }); spawn = Math.max(.9, 2.2 - t * .03); }
      drawBg("warehouse", .55);
      g.fillStyle = "#3b2a1a"; g.fillRect(0, 570, W, 26);
      for (const b of bs) b.x -= (70 + t * 2.4) * dt;
      for (let i = bs.length - 1; i >= 0; i--) if (bs[i].x < -40) { if (bs[i].s < 2) { missed++; msg.textContent = "工頭：「動作快點，小鬼！」"; msg.style.opacity = 1; setTimeout(() => msg.style.opacity = 0, 1200); } bs.splice(i, 1); }
      for (const b of bs) {
        g.save(); g.translate(b.x, b.y);
        g.fillStyle = b.s === 0 ? "#4b5a3a" : "#5f8a5a"; g.beginPath(); g.roundRect(-22, -90, 44, 90, 10); g.fill();
        g.fillRect(-9, -128, 18, 40);
        if (b.s === 0) { g.fillStyle = "rgba(60,40,20,.6)"; g.beginPath(); g.arc(-6, -40, 10, 0, 7); g.arc(8, -62, 7, 0, 7); g.fill(); }
        if (b.s === 2) { g.fillStyle = "#efe2c0"; g.fillRect(-18, -60, 36, 26); g.fillStyle = "#8b1e1e"; g.fillRect(-9, -134, 18, 10); }
        g.restore();
      }
      for (const [at, s] of thoughts) if (t > at && t - dt <= at) { msg.textContent = "（" + s + "）"; msg.style.opacity = 1; setTimeout(() => msg.style.opacity = 0, 3000); }
      hud.textContent = `完成：${done} 瓶　漏掉：${missed} 瓶　剩下 ${Math.max(0, Math.ceil(45 - t))} 秒`;
      return !(t > 45 && bs.length === 0);
    });
    cv.removeEventListener("click", onClick);
    await card("下班了", `今天你洗了 ${done} 個瓶子。<br>明天，還有後天，還有大後天……<br>都會是一樣的。`, "點一下繼續");
    close(); return { score: done };
  }

  // ------------------------------------------------ 2. 逃往多佛
  async function dover(api) {
    if (api.skip) return {};
    setup(api);
    await card("逃往多佛", "身上只剩三個半便士。從倫敦到多佛，要走六天。<br>每天決定要怎麼撐下去。體力用完會倒在路邊。");
    const towns = ["倫敦", "布萊克希斯", "羅徹斯特", "查塔姆", "坎特伯雷", "多佛附近", "多佛"];
    let money = 3.5, hp = 70, day = 0, vest = true, coat = true;
    const hud = el("hud", ""); const msg = el("msg", ""); const opts = el("opts", "");
    const draw = () => {
      drawBg("road", .25);
      g.fillStyle = "rgba(20,14,8,.75)"; g.fillRect(140, 140, 1000, 120);
      g.fillStyle = "#c9a45c"; g.fillRect(180, 205, 920 * (day / 6), 8);
      g.strokeStyle = "#f1e4c8"; g.strokeRect(180, 205, 920, 8);
      g.fillStyle = "#f1e4c8"; g.font = "18px serif"; g.textAlign = "center";
      towns.forEach((n, i) => { g.fillText(n, 180 + 920 * i / 6, 190); g.beginPath(); g.arc(180 + 920 * i / 6, 209, 6, 0, 7); g.fill(); });
      g.font = "30px serif"; g.fillText("🚶", 180 + 920 * day / 6, 250);
      hud.textContent = `第 ${day + 1} 天　錢：${money} 便士　體力：${hp}`;
    };
    const ask = (text, choices) => new Promise((res) => {
      msg.style.bottom = "130px"; msg.textContent = text; opts.innerHTML = "";
      choices.forEach((c) => { if (c.ok === false) return; const b = document.createElement("div"); b.className = "choice"; b.textContent = c.t; b.onclick = (e) => { e.stopPropagation(); res(c); }; opts.appendChild(b); });
    });
    const events = ["天剛亮，你在乾草堆旁醒來，渾身被露水打濕。", "炎熱的大太陽底下，路上全是塵土。", "一個流浪漢擋住了路，向你要錢。你拔腿就跑。", "腳底的水泡破了，每走一步都好痛。", "遠遠地，你看見了坎特伯雷大教堂的尖塔。", "你聞到了海的味道。"];
    while (day < 6) {
      draw();
      const c = await ask(events[day], [
        { t: "買一條麵包（1 便士，體力 +20）", k: "bread", ok: money >= 1 },
        { t: "賣掉背心（+9 便士）", k: "vest", ok: vest },
        { t: "賣掉外套（+18 便士，但夜裡會很冷）", k: "coat", ok: coat && !vest },
        { t: "什麼都不做，繼續趕路", k: "walk" }
      ]);
      if (c.k === "bread") { money -= 1; hp = Math.min(100, hp + 20); }
      if (c.k === "vest") { vest = false; money += 9; continue; }
      if (c.k === "coat") { coat = false; money += 18; msg.textContent = "收舊衣的老頭一直大吼「喔，我的肺和肝！」，拖到天黑才付錢。"; await api.sleep(2200); continue; }
      hp -= coat ? 22 : 30; day++;
      if (hp <= 0) { draw(); opts.innerHTML = ""; msg.textContent = "你眼前一黑，倒在路邊……醒來時，一位好心的修路工人給了你一點水和麵包。"; hp = 30; await api.sleep(3200); }
    }
    draw(); opts.innerHTML = "";
    await card("第六天", "又髒又破，鞋子快要掉了。<br>但你終於走到了多佛。", "點一下繼續");
    close(); return { money, hp };
  }

  // ------------------------------------------------ 3. 趕驢子
  async function donkey(api) {
    if (api.skip) return { score: 0 };
    setup(api);
    await card("珍妮特！有驢子！", "姨婆最痛恨有人牽驢子踩她的草地。<br>驢子一出現就點牠，把牠趕出草地！");
    const hud = el("hud", ""); const msg = el("msg", ""); msg.style.opacity = 0;
    let t = 0, spawn = 0, shoo = 0, ate = 0; const ds = [];
    const shouts = ["珍妮特！有驢子！", "滾出去！", "這是我的草地！", "特洛，幫我趕！"];
    const onClick = (e) => { const p = clickPos(e); for (const d of ds) if (!d.run && Math.hypot(p.x - d.x, p.y - d.y) < 70) { d.run = true; shoo++; api.sfx("slap"); msg.textContent = "姨婆：「" + shouts[shoo % shouts.length] + "」"; msg.style.opacity = 1; setTimeout(() => msg.style.opacity = 0, 900); break; } };
    cv.addEventListener("click", onClick);
    await loop((dt) => {
      t += dt; spawn -= dt;
      if (spawn <= 0 && t < 30) { const L = Math.random() < .5; ds.push({ x: L ? -60 : W + 60, y: 430 + Math.random() * 200, v: (L ? 1 : -1) * (60 + t * 3), run: false, eat: 0 }); spawn = Math.max(.7, 1.8 - t * .03); }
      drawBg("dover", 0);
      g.fillStyle = "rgba(90,150,70,.35)"; g.fillRect(200, 400, 880, 260);
      for (let i = ds.length - 1; i >= 0; i--) {
        const d = ds[i];
        if (d.run) d.x += (d.v > 0 ? -1 : 1) * 500 * dt;
        else if (d.x > 260 && d.x < 1020 && d.eat < 3) { d.eat += dt; if (d.eat >= 3) { ate++; d.run = true; } }
        else d.x += d.v * dt;
        if (d.x < -120 || d.x > W + 120) { ds.splice(i, 1); continue; }
        g.save(); g.translate(d.x, d.y); g.scale(d.v > 0 ? 1 : -1, 1);
        g.fillStyle = "#8a8a8a"; g.beginPath(); g.ellipse(0, 0, 55, 30, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(52, -32, 20, 14, -.5, 0, 7); g.fill();
        g.fillRect(38, -70, 7, 26); g.fillRect(50, -72, 7, 26);
        g.fillStyle = "#6a6a6a"; [-35, -15, 20, 38].forEach((x) => g.fillRect(x, 20, 9, 36));
        g.fillStyle = "#222"; g.beginPath(); g.arc(60, -36, 3, 0, 7); g.fill();
        if (!d.run && d.eat > 0) { g.fillStyle = "#3a7a2a"; g.font = "20px serif"; g.fillText("嚼嚼", 40, -60); }
        g.restore();
      }
      hud.textContent = `趕走：${shoo} 隻　草地被吃：${ate} 口　剩下 ${Math.max(0, Math.ceil(30 - t))} 秒`;
      return !(t > 30 && ds.length === 0);
    });
    cv.removeEventListener("click", onClick);
    await card("草地保衛戰", ate <= 2 ? `你趕走了 ${shoo} 隻驢子！<br>姨婆滿意地點點頭：「這孩子，有前途。」` : `你趕走了 ${shoo} 隻驢子，可是草地還是被吃了 ${ate} 口。<br>姨婆氣得直跺腳，迪克先生卻笑得好開心。`, "點一下繼續");
    close(); return { score: shoo };
  }

  // ------------------------------------------------ 4. 練速記
  async function shorthand(api) {
    if (api.skip) return { score: 0 };
    setup(api);
    await card("速記練習", "特拉德爾假裝在國會演講，你要把他說的話用速記符號記下來。<br>看到符號，選出它代表的字。同樣的符號會重複出現，記住它們！");
    const words = ["主席", "先生", "國家", "法律", "人民", "財政", "反對", "贊成"];
    const sym = words.map((w, i) => { let s = i * 97 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 4 }, () => [r(), r()]); });
    const hud = el("hud", ""); const msg = el("msg", ""); const opts = el("opts", "");
    let right = 0;
    for (let round = 0; round < 10; round++) {
      const k = Math.floor(Math.random() * (round < 4 ? 4 : 8));
      drawBg("london", .6);
      g.fillStyle = "#f4ead6"; g.fillRect(440, 160, 400, 260);
      g.strokeStyle = "#2b1d12"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath();
      const p = sym[k]; g.moveTo(480 + p[0][0] * 320, 190 + p[0][1] * 200);
      for (let j = 1; j < p.length; j++) g.quadraticCurveTo(480 + p[j - 1][1] * 320, 190 + p[j][0] * 200, 480 + p[j][0] * 320, 190 + p[j][1] * 200);
      g.stroke();
      hud.textContent = `第 ${round + 1} / 10 題　答對：${right}`;
      msg.style.bottom = "130px"; msg.textContent = "特拉德爾：「" + ["主席先生！", "本人強烈反對！", "為了國家與人民！", "這條法律……"][round % 4] + "」";
      const choices = new Set([k]); while (choices.size < 3) choices.add(Math.floor(Math.random() * (round < 4 ? 4 : 8)));
      const limit = Math.max(2500, 6000 - round * 400);
      const pick = await new Promise((res) => {
        opts.innerHTML = ""; [...choices].sort(() => Math.random() - .5).forEach((c) => { const b = document.createElement("div"); b.className = "choice"; b.textContent = words[c]; b.onclick = (e) => { e.stopPropagation(); res(c); }; opts.appendChild(b); });
        setTimeout(() => res(-1), limit);
      });
      opts.innerHTML = "";
      if (pick === k) { right++; msg.textContent = "✓ 記下來了！"; } else { msg.textContent = pick < 0 ? `太慢了！這個符號是「${words[k]}」。` : `寫錯了，這個符號是「${words[k]}」。`; }
      await api.sleep(1100);
    }
    await card("練習結束", `十題答對 ${right} 題。<br>${right >= 7 ? "特拉德爾：「太厲害了！你一定能當上國會記者！」" : "那些符號比蝌蚪還難認……可是為了姨婆和朵拉，明天還要繼續練。"}`, "點一下繼續");
    close(); return { score: right };
  }

  // ------------------------------------------------ 5. 暴風雨拉繩
  async function rope(api) {
    if (api.skip) return { score: 0 };
    setup(api);
    await card("拉住繩子！", "漢姆腰上綁著繩子衝進了海裡。<br>當指針進入綠色區域時，點擊或按空白鍵用力拉！");
    const hud = el("hud", ""); const msg = el("msg", "");
    let t = 0, pos = 0, dir = 1, pulls = 0, miss = 0, flash = 0; const zone = [0.42, 0.58];
    const act = () => { if (pos > zone[0] && pos < zone[1]) { pulls++; msg.textContent = ["拉！", "再拉！", "漢姆，撐住！", "用力！"][pulls % 4]; } else { miss++; msg.textContent = "繩子從手裡滑掉了……"; } };
    const onClick = (e) => { e.stopPropagation(); act(); };
    const onKey = (e) => { if (e.key === " ") { e.preventDefault(); act(); } };
    cv.addEventListener("click", onClick); document.addEventListener("keydown", onKey);
    await loop((dt) => {
      t += dt; pos += dir * dt * (0.9 + t * .05); if (pos > 1) { pos = 1; dir = -1; } if (pos < 0) { pos = 0; dir = 1; }
      drawBg("storm_beach", .35);
      if (Math.random() < .01) { flash = 1; api.sfx("thunder"); }
      if (flash > 0) { g.fillStyle = `rgba(255,255,255,${flash * .7})`; g.fillRect(0, 0, W, H); flash -= dt * 2; }
      g.strokeStyle = "rgba(200,215,235,.4)"; g.beginPath();
      for (let i = 0; i < 120; i++) { const x = Math.random() * W, y = Math.random() * H; g.moveTo(x, y); g.lineTo(x - 8, y + 22); } g.stroke();
      g.fillStyle = "rgba(20,14,8,.8)"; g.fillRect(340, 600, 600, 40);
      g.fillStyle = "#3a8a3a"; g.fillRect(340 + 600 * zone[0], 600, 600 * (zone[1] - zone[0]), 40);
      g.fillStyle = "#fff"; g.fillRect(340 + 600 * pos - 4, 592, 8, 56);
      hud.textContent = `拉住了 ${pulls} 次`;
      return t < 22;
    });
    cv.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey);
    await card("……", "我們拚了命地拉著那條繩子。<br>可是大海，比所有人的力氣加起來都還要大。", "點一下繼續");
    close(); return { score: pulls };
  }


  // ------------------------------------------------ 挑戰：躲過克里克爾校長的藤條
  async function salem(api) {
    if (api.skip) return { score: 0 };
    setup(api);
    await card("偷偷溜回座位", "你被罰站在教室後面。趁克里克爾校長轉身寫黑板的時候，按住畫面往前走，回到你的座位。<br>他一轉回來就要立刻放手！被看到一次就要重來。<br>（越接近座位，他轉身越快）");
    const hud = el("hud", ""); const msg = el("msg", ""); msg.style.opacity = 0;
    let hold = false, x = 120, look = false, timer = 1.6, warn = 0, caught = 0, t = 0, win = false, grace = 0;
    const dn = (e) => { e.preventDefault(); hold = true; }, up = () => { hold = false; };
    cv.addEventListener("pointerdown", dn); window.addEventListener("pointerup", up);
    const say = (s) => { msg.textContent = s; msg.style.opacity = 1; clearTimeout(say.h); say.h = setTimeout(() => msg.style.opacity = 0, 1400); };
    await loop((dt) => {
      t += dt; timer -= dt; grace -= dt;
      const hard = Math.min(1, (x - 120) / 900);
      if (timer <= 0) {
        if (!look && warn <= 0) { warn = .45 - hard * .2; }
        else if (!look) { look = true; timer = .9 + Math.random() * 1.1; warn = 0; }
        else { look = false; timer = 1.1 + Math.random() * (1.8 - hard) ; }
      }
      if (warn > 0) { warn -= dt; if (warn <= 0) timer = 0; }
      if (hold && !look) x += 210 * dt;
      if (hold && look && grace <= 0) { caught++; x = 120; grace = .8; api.sfx("thunder"); say(["「站住！你這個咬人的小東西！」", "「我看見你了！」", "「回去罰站！」"][caught % 3]); }
      drawBg("salem_room", .35);
      g.save(); g.translate(1040, 470);
      g.fillStyle = look ? "#7a2020" : "#3a2c22"; g.beginPath(); g.ellipse(0, -40, 60, 110, 0, 0, 7); g.fill();
      g.fillStyle = "#e8c8a8"; g.beginPath(); g.arc(0, -170, 42, 0, 7); g.fill();
      if (look) { g.fillStyle = "#000"; g.beginPath(); g.arc(-14, -175, 5, 0, 7); g.arc(14, -175, 5, 0, 7); g.fill(); }
      else { g.fillStyle = "#5a4030"; g.beginPath(); g.arc(0, -178, 44, Math.PI, 0); g.fill(); }
      g.restore();
      if (warn > 0) { g.fillStyle = "rgba(255,220,120,.9)"; g.font = "bold 46px serif"; g.fillText("咳……", 980, 250); }
      g.fillStyle = "#6b4a2b"; g.fillRect(1120 - 40, 560, 120, 30); g.fillStyle = "#efe2c0"; g.font = "22px serif"; g.fillText("你的座位", 1095, 610);
      g.save(); g.translate(x, 600); g.fillStyle = "#24324a"; g.fillRect(-18, -90, 36, 90); g.fillStyle = "#f0d2b4"; g.beginPath(); g.arc(0, -108, 18, 0, 7); g.fill();
      g.fillStyle = "#efe2c0"; g.fillRect(-26, -78, 52, 22); g.fillStyle = "#3a2a1a"; g.font = "13px serif"; g.fillText("會咬人", -20, -62); g.restore();
      hud.textContent = `被抓到：${caught} 次　　${look ? "他在看！不要動！" : hold ? "快走……" : "按住畫面前進"}`;
      if (x >= 1080) { win = true; return false; }
      if (t > 75) return false;
    });
    cv.removeEventListener("pointerdown", dn); window.removeEventListener("pointerup", up);
    await card(win ? "成功溜回座位" : "下課鐘響了", win ? (caught ? `被抓到 ${caught} 次，終於坐回位子上。<br>特拉德爾在桌子底下偷偷對你比了個大拇指。` : "一次都沒被發現！<br>特拉德爾在桌子底下偷偷對你比了個大拇指。") : "你始終沒能回到座位。<br>可是下課鐘救了你一次。", "點一下繼續");
    close(); return { score: win ? Math.max(1, 5 - caught) : 0 };
  }

  // ------------------------------------------------ 挑戰：迪克先生的風箏
  async function kite(api) {
    if (api.skip) return { score: 0 };
    setup(api);
    await card("幫迪克先生放風箏", "按住畫面讓風箏往上飛，放開會往下掉。<br>躲開樹枝和海鷗，接住風裡飄來的「陳情書」紙頁。<br>迪克先生說：風會把他腦子裡亂七八糟的念頭，全部帶走。");
    const hud = el("hud", ""); let hold = false, y = 360, vy = 0, t = 0, got = 0, hits = 0, inv = 0; const obs = [], pages = [];
    const dn = (e) => { e.preventDefault(); hold = true; }, up = () => { hold = false; };
    cv.addEventListener("pointerdown", dn); window.addEventListener("pointerup", up);
    let spawn = 0, ps = 1;
    await loop((dt) => {
      t += dt; spawn -= dt; ps -= dt; inv -= dt;
      vy += (hold ? -900 : 650) * dt; vy *= .96; y = Math.max(60, Math.min(640, y + vy * dt));
      const sp = 260 + t * 6;
      if (spawn <= 0) { const top = Math.random() < .5; obs.push({ x: W + 60, y: top ? 60 + Math.random() * 200 : 420 + Math.random() * 220, r: 34 + Math.random() * 20, bird: top }); spawn = Math.max(.55, 1.4 - t * .02); }
      if (ps <= 0) { pages.push({ x: W + 30, y: 120 + Math.random() * 460 }); ps = 1.6 + Math.random(); }
      drawBg("dover", .1);
      for (const o of obs) o.x -= sp * dt; for (const p of pages) p.x -= sp * .8 * dt;
      g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2; g.beginPath(); g.moveTo(80, 700); g.quadraticCurveTo(200, y + 200, 300, y + 30); g.stroke();
      g.save(); g.translate(300, y); g.rotate(Math.sin(t * 3) * .1 + vy * .0004);
      g.fillStyle = inv > 0 && Math.floor(t * 12) % 2 ? "rgba(255,255,255,.4)" : "#f4ecd8"; g.beginPath(); g.moveTo(0, -46); g.lineTo(34, 0); g.lineTo(0, 46); g.lineTo(-34, 0); g.closePath(); g.fill();
      g.strokeStyle = "#5a4030"; g.stroke(); g.fillStyle = "#5a4030"; g.font = "12px serif"; g.fillText("陳情書", -18, 4); g.restore();
      for (const o of obs) { g.fillStyle = o.bird ? "#e8e8e8" : "#2f5a2a"; g.beginPath(); if (o.bird) { g.moveTo(o.x - 30, o.y); g.quadraticCurveTo(o.x - 12, o.y - 22, o.x, o.y); g.quadraticCurveTo(o.x + 12, o.y - 22, o.x + 30, o.y); g.lineWidth = 6; g.strokeStyle = "#ddd"; g.stroke(); } else { g.arc(o.x, o.y, o.r, 0, 7); g.fill(); } }
      for (const p of pages) { g.fillStyle = "#fff8e0"; g.fillRect(p.x - 14, p.y - 18, 28, 36); g.fillStyle = "#8a7050"; g.fillRect(p.x - 9, p.y - 8, 18, 2); g.fillRect(p.x - 9, p.y, 18, 2); }
      for (let i = obs.length - 1; i >= 0; i--) { const o = obs[i]; if (Math.hypot(o.x - 300, o.y - y) < o.r + 26 && inv <= 0) { hits++; inv = 1.2; api.sfx("thunder"); } if (o.x < -80) obs.splice(i, 1); }
      for (let i = pages.length - 1; i >= 0; i--) { const p = pages[i]; if (Math.hypot(p.x - 300, p.y - y) < 46) { got++; pages.splice(i, 1); api.sfx("door"); } else if (p.x < -40) pages.splice(i, 1); }
      hud.textContent = `接到的紙頁：${got}　撞到：${hits} / 5　剩下 ${Math.max(0, Math.ceil(50 - t))} 秒`;
      return t < 50 && hits < 5;
    });
    cv.removeEventListener("pointerdown", dn); window.removeEventListener("pointerup", up);
    await card(hits < 5 ? "風箏飛得好高" : "風箏掉下來了", hits < 5 ? `你接住了 ${got} 張紙頁。<br>迪克先生拍著手說：「看哪，特洛伍德！它飛得比教堂的尖塔還高！」` : "迪克先生把風箏撿回來，拍拍上面的草。<br>「沒關係，風明天還會來的。」", "點一下繼續");
    close(); return { score: got };
  }

  // ------------------------------------------------ 挑戰：查出烏利亞的假帳
  async function ledger(api) {
    if (api.skip) return { score: 0 };
    setup(api);
    await card("查帳", "米考伯先生偷偷抄出了事務所的帳目。<br>每一行都是「收入 ＋ 收入 ＝ 合計」，其中有幾行的合計被烏利亞動了手腳。<br>在 60 秒內找出所有算錯的行！點錯會扣時間。");
    const hud = el("hud", ""); const msg = el("msg", ""); msg.style.opacity = 0;
    const rows = []; const bad = new Set();
    while (bad.size < 6) bad.add(Math.floor(Math.random() * 16));
    for (let i = 0; i < 16; i++) { const a = 12 + Math.floor(Math.random() * 88), b = 12 + Math.floor(Math.random() * 88); let c = a + b; if (bad.has(i)) c += [-10, 10, -9, 9, 1, -1, 100][Math.floor(Math.random() * 7)]; rows.push({ a, b, c, bad: bad.has(i), found: false, wrong: 0 }); }
    let t = 60, found = 0;
    const onClick = (e) => { const p = clickPos(e); const col = p.x < 640 ? 0 : 1; const i = Math.floor((p.y - 120) / 66); if (i < 0 || i > 7) return; const r = rows[col * 8 + i]; if (!r || r.found) return;
      if (r.bad) { r.found = true; found++; api.sfx("door"); } else { r.wrong = 1; t -= 4; msg.textContent = "這一行是對的……（扣 4 秒）"; msg.style.opacity = 1; setTimeout(() => msg.style.opacity = 0, 1000); } };
    cv.addEventListener("click", onClick);
    await loop((dt) => {
      t -= dt;
      g.fillStyle = "#e9dcbc"; g.fillRect(0, 0, W, H); g.fillStyle = "#5a3a1a"; g.font = "bold 30px serif"; g.fillText("威克菲爾與希普事務所　收支帳簿", 380, 70);
      g.font = "30px serif";
      rows.forEach((r, k) => { const col = Math.floor(k / 8), i = k % 8; const x = 60 + col * 640, y = 120 + i * 66;
        g.fillStyle = r.found ? "rgba(200,40,40,.25)" : r.wrong > 0 ? "rgba(120,120,120,.2)" : (i % 2 ? "rgba(0,0,0,.04)" : "rgba(0,0,0,.08)"); g.fillRect(x - 10, y, 580, 60);
        g.fillStyle = "#2a1a0a"; g.fillText(`£${r.a}　＋　£${r.b}　＝　£${r.c}`, x + 20, y + 42);
        if (r.found) { g.strokeStyle = "#b02020"; g.lineWidth = 4; g.beginPath(); g.ellipse(x + 470, y + 30, 70, 26, 0, 0, 7); g.stroke(); }
        if (r.wrong > 0) r.wrong -= dt; });
      hud.textContent = `找到假帳：${found} / 6　剩下 ${Math.max(0, Math.ceil(t))} 秒`;
      return t > 0 && found < 6;
    });
    cv.removeEventListener("click", onClick);
    await card(found === 6 ? "證據齊全了！" : "時間到", found === 6 ? "六筆假帳全部被你圈出來了。<br>米考伯先生激動得眼眶發紅：「有了這些，那個惡棍再也跑不掉了！」" : `你找到了 ${found} 筆假帳。<br>米考伯先生說：「夠了，剩下的交給我和特拉德爾先生！」`, "點一下繼續");
    close(); return { score: found };
  }

  return { bottles, dover, donkey, shorthand, rope, salem, kite, ledger };
})();
