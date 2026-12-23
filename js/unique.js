









(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const U = (TG.U = {});
  U.PROB = 0.1;
  U.DUR = { normal: 2.8, rank: 1.5 };
  U.BOSS = 30;
  U.FLAG = { star: 16384, skip: 32768 };
  U.KEYS = ['sefo', 'gunner', 'moshee', 'sseni', 'berri'];

  U.DEFS = {
    sefo: { id: 'sefo', name: '필승 모드!', say: '필승!', voice: 'uq_sefo', color: 0xe5352b, color2: 0xffd23f,
      desc: '팔각모 쓰고 「필승!」 → 층 전체 퐁 + 보스 30 → 10초 필승 모드(범위 +20% · 간격 −20% · 이동 +15%)',
      bonus: { kind: 'power', dur: 10, range: 0.20, rate: 0.20, move: 0.15 }, endSay: '필승 모드 끝!', during: '힘이 넘쳐요!',
      alt: { key: 'kids', name: '세포키즈 출동!', ready: true, note: '' } },
    gunner: { id: 'gunner', name: '전원 집합!', say: '전원 집합!', voice: 'uq_gunner', color: 0xa7b04f, color2: 0xffe88a,
      desc: '호루라기 → 네 친구가 달려와 큰 소리 짧게 → 경례! → 층 전체 퐁 + 보스 30 → 5초 멈춤 둘레 2배',
      bonus: { kind: 'stunR', dur: 5, k: 2 } },
    moshee: { id: 'moshee', name: '픽셀 폭죽', say: '픽셀 폭죽!', voice: 'uq_moshee', color: 0x2fe0f0, color2: 0xff5fb8,
      desc: '큐브 ★_★ 번쩍 → 픽셀 빔이 바둑판으로 층 전체 → 전부 퐁 + ^_^ → 5초 푸슝 빔 튕김 +2',
      bonus: { kind: 'bounce', dur: 5, n: 2 } },
    sseni: { id: 'sseni', name: '보라 세상', say: '보라 세상!', voice: 'uq_sseni', color: 0xa46bff, color2: 0xe4d2ff,
      desc: '손 한 번 흔들면 층 전체가 보라로 물들어 반짝이로 퐁 → 5초 안개 느려짐 · 나 빨라짐',
      bonus: { kind: 'slow', dur: 5, fog: 0.6, move: 0.25 } },
    berri: { id: 'berri', name: '베리 비!', say: '베리 비!', voice: 'uq_berri', color: 0xff7fb6, color2: 0xfff0a8,
      desc: '마라카스 샤카샤카 → 딸기 방울 비가 층 전체에 톡톡 → 전부 퐁 + 나(와 친구) 회복 1칸',
      bonus: { kind: 'heal', n: 1 } },
  };

  U.ALT = {
    kids: { id: 'sefo', key: 'kids', vis: 'kids', name: '세포키즈 출동!', say: '세포키즈 출동!', voice: 'uq_sefo_kids', color: 0x7a4fe6, color2: 0x2fd9c0,
      desc: '세포키즈 8명이 쏟아져 나와 맵을 휘저으며 춤 → 다 같이 「쿵!」 → 층 전체 퐁 + 보스 30 → 5초 세포키즈 3명이 세포 둘레를 돌며 가까운 안개 퐁',
      bonus: { kind: 'kids', dur: 5, n: 3, r: 2.3, reach: 1.7, every: 0.6, w: 2.4 }, endSay: '또 만나요!', during: '같이 춤춰요!' },
  };
  U.altOf = function (hero) { const d = U.DEFS[hero]; if (!d || !d.alt || !d.alt.ready) return 'power'; const K = TG.K; const k = K && K.data && K.data.alt ? K.data.alt[hero] : null; return k === d.alt.key ? k : 'power'; };
  U.pick = function (hero, key) {
    const d = U.DEFS[hero], K = TG.K; if (!d || !d.alt || !d.alt.ready || !K || !K.data) return false;
    if (key !== 'power' && key !== d.alt.key) return false;
    if (!K.data.alt || typeof K.data.alt !== 'object') K.data.alt = {};
    if (key === 'power') delete K.data.alt[hero]; else K.data.alt[hero] = key;
    K.save(); return true;
  };
  U.defFor = function (hero, altKey) { const d = U.DEFS[hero] || null; if (d && d.alt && d.alt.ready && altKey === d.alt.key && U.ALT[altKey]) return U.ALT[altKey]; return d; };
  const G = () => TG.G, P = () => TG.PL, F = () => TG.F, FX = () => TG.FX, A = () => TG.A, H = () => TG.H;
  const fra = (a, b) => TG.fra(a, b);


  U.setup = function () {
    const g = G(), hero = TG.heroId;
    let avail = false, def = null;
    if (U.DEFS[hero]) {
      if (g.replay) { avail = true; def = U.defFor(hero, g.replay.uqk || 'power'); }
      else { avail = !!(TG.K && TG.K.has(TG.K.uid(hero)) && TG.K.data.eq.indexOf(TG.K.uid(hero)) >= 0); def = U.defFor(hero, U.altOf(hero)); }
    }
    g.uq = { def, avail, used: false, act: null, bonus: null, bonusT: 0, bonusDur: 0, pops: 0, bossHit: 0, n: 0, skipped: false, voice: null, healed: 0, pressDeny: 0, kidPops: 0, kidT: 0, kidPos: null };
    g.uqPose = false;
    U.clearVis();
    U.sync();
  };
  U.clear = function () { const g = G(); if (g.uq && g.uq.act) U.end(true); U.bonusStop(true); g.uq = null; g.uqPose = false; U.clearVis(); U.sync(); };
  U.canUse = function () { const g = G(); return !!(g.uq && g.uq.avail && !g.uq.used && !g.uq.act && (g.phase === 'floor' || g.phase === 'boss') && !P().airborne && !P().resting); };

  U.press = function () {
    const g = G(); if (!g.uq || !g.uq.def) return false;
    if (!U.canUse()) {
      if (g.realT - (g.uq.pressDeny || -9) > 0.4) { g.uq.pressDeny = g.realT; H().starDeny(g.uq.used ? '다음 판에!' : g.uq.act ? '잠깐!' : '아직!'); A().ui(0.55); }
      return false;
    }
    U.start(); return true;
  };
  U.skip = function () { const g = G(), a = g.uq && g.uq.act; if (!a || a.fired) return false; a.t = a.dur; a.skipped = true; g.uq.skipped = true; return true; };


  U.start = function () {
    const g = G(), p = P(), def = g.uq.def, dur = g.rankMode ? U.DUR.rank : U.DUR.normal;
    g.uq.used = true;
    const a = (g.uq.act = { t: 0, dur, fired: false, skipped: false, x: p.x, z: p.z, step: 0, hero: def.vis || def.id, timers: {}, wide: false });
    p.noHurt = Math.max(p.noHurt, dur + 0.8);
    FX().trauma = 0;
    let n = 0;
    for (const u of F().list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      u.byBig = true; u.vx = u.vz = 0; if (u.leap) u.leap = null; if (u.dash) u.dash = 0; if (u.fly) u.fly = null;
      if (def.id === 'gunner') { u.stun = dur + 0.3; u.stunK = 0; u.dance = 0; }
      else { u.dance = dur + 0.3; u.danceK = 0; u.stun = 0; }
      u.uq = true; n++;
    }
    g.uq.n = n;
    A().duck(0.35, dur + 0.6); A().ui(1.3);
    H().starFire(); H().cuSkip(true); document.body.classList.add('uqAct');
    g.uqPose = true; g.idleHold(p, true);
    U.voice(def);
    H().say(def.say, Math.min(1.8, dur));
    const vis = VIS[def.vis || def.id]; if (vis && vis.start) vis.start(a);
  };

  U.voice = function (def) {
    const g = G(); if (!def.voice) return;
    g.uq.voice = A().tempUsed && A().tempUsed[def.voice] ? 'temp' : A().buffers[def.voice] ? 'file' : 'none';
    A().play(def.voice, { gain: 0.95 });
  };
  U.voiceInfo = () => U.KEYS.map((k) => U.DEFS[k]).concat(Object.keys(U.ALT).map((k) => U.ALT[k])).map((d) => ({ id: d.key ? d.id + '_' + d.key : d.id, key: d.voice, path: 'assets/audio/' + d.voice + '.mp3', has: !!(A().buffers && A().buffers[d.voice]), temp: !!(A().tempUsed && A().tempUsed[d.voice]), say: d.say }));


  U.sim = function (dt) {
    const g = G(), p = P(); if (!g.uq) return;
    const a = g.uq.act;
    if (a && !(g.phase === 'floor' || g.phase === 'boss' || g.phase === 'bossEnd')) { U.end(true); return; }
    if (a) {
      a.t += dt; p.noHurt = Math.max(p.noHurt, 0.8); FX().trauma = 0;
      if (p.cuPose) { p.cuPose.t += dt; if (p.cuPose.t >= p.cuPose.dur) { p.cuPose = null; } }
      const vis = VIS[a.hero]; if (vis && vis.tick) vis.tick(a, dt);
      if (!a.fired && a.t >= a.dur) { a.fired = true; U.fire(a); }
      if (a.fired && a.t >= a.dur + 0.35) U.end(false);
    }
    if (g.uq.bonus) {
      const b = g.uq.bonus;
      if (b.kind === 'slow') { for (const u of F().list) if (u.state === 'live' && u.kind !== 'cocoon') { u.slowK *= b.fog; u.mistT = Math.max(u.mistT || 0, 0.12); } const bs = F().boss; if (bs && bs.state === 'fight') bs.slowK = Math.min(bs.slowK, Math.max(0.7, b.fog)); }
      if (b.kind === 'kids') U.kidsBonus(b, dt);
      g.uq.bonusT -= dt;
      const vis = VIS[g.uq.def.vis || g.uq.def.id]; if (vis && vis.bonusTick) vis.bonusTick(g.uq, dt);
      if (g.uq.bonusT <= 0) U.bonusStop(false);
    }
  };

  U.kidsBonus = function (b, dt) {
    const g = G(), p = P(), q = g.uq, el = q.bonusDur - q.bonusT, pos = [];
    for (let i = 0; i < b.n; i++) { const ang = el * b.w + i * (6.2832 / b.n); pos.push({ x: p.x + TG.dm.sin(ang) * b.r, z: p.z + TG.dm.cos(ang) * b.r, ang }); }
    q.kidPos = pos; q.kidT += dt;
    if (q.kidT >= b.every) {
      q.kidT -= b.every;
      const live = F().list.filter((u) => u.state === 'live' && u.kind !== 'cocoon'), hits = [];
      for (const k of pos) { let best = null, bd = b.reach * b.reach; for (const u of live) { if (hits.indexOf(u) >= 0) continue; const d = TG.dm.ipow((u.x - k.x), 2) + TG.dm.ipow((u.z - k.z), 2); if (d < bd) { bd = d; best = u; } } if (best) { hits.push(best); k.hit = true; } }
      for (const u of hits) { if (u.state === 'live') { q.kidPops++; g.hitUnit(u, 99, p.x, p.z, true, 3); } }
    }
  };

  U.fire = function (a) {
    const g = G(), p = P(), def = g.uq.def, x = p.x, z = p.z, fx = FX();
    A().play('sfx_big', { gain: 0.9 }); A().boom(); fx.punch(0.08); TG.R.bloomPulse = 0.35; g.vib && g.vib('big');
    fx.ring(x, z, { r0: 0.8, r1: 30, dur: 0.7, color: def.color, width: 0.14, hdr: 1.5 });
    fx.ring(x, z, { r0: 0.8, r1: 26, dur: 0.8, color: def.color2, width: 0.1, delay: 0.1, hdr: 1.3, alpha: 0.85 });
    fx.ring(x, z, { wall: true, r0: 2.2, r1: 28, dur: 0.7, color: def.color, h: 1.6, alpha: 0.4, hdr: 1 });
    fx.noteFlower(x, z, 9);
    fx.text('전부 퐁!', x, 4.6, z, 'cheer');
    for (const u of F().list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      u.dance = 0; u.stun = 0; u.uq = false; u.byBig = true;
      const d = TG.dm.hypot(u.x - x, u.z - z);
      g.after(1 + Math.round(d * 0.9), () => { if (u.state === 'live') { g.uq.pops++; g.hitUnit(u, 99, x, z, true, 3); } });
    }
    const b = F().boss;
    if (b && b.state === 'fight') { g.hitBoss(U.BOSS, b.x, b.z, true); g.uq.bossHit += U.BOSS; }
    const vis = VIS[def.vis || def.id]; if (vis && vis.fire) vis.fire(a);
    U.bonusStart(def);
  };
  U.end = function (force) {
    const g = G(), p = P(); if (!g.uq || !g.uq.act) return;
    const vis = VIS[g.uq.act.hero]; if (vis && vis.end) vis.end(g.uq.act, force);
    g.uq.act = null; g.uqPose = false; p.cuPose = null; g.idleHold(p, false);
    document.body.classList.remove('uqAct'); if (!g.cu) H().cuSkip(false);
  };

  U.bonusStart = function (def) {
    const g = G(), p = P(), b = def.bonus; if (!b) return;
    if (b.kind === 'heal') {
      if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + b.n); g.uq.healed++; FX().text('회복!', p.x + 1.6, 4.6, p.z, 'heal'); p.glow = 0.8; }
      else FX().text('소리 가득!', p.x + 1.6, 4.6, p.z, 'word');
      A().syn('rescue'); return;
    }
    g.uq.bonus = b; g.uq.bonusT = b.dur; g.uq.bonusDur = b.dur;
    if (TG.C && TG.C.recalc) TG.C.recalc();
    if (def.during) g.after(30, () => { if (g.uq && g.uq.bonus) FX().text(def.during, P().x, 4.2, P().z, 'cheer'); });
  };
  U.bonusStop = function (quiet) {
    const g = G(); if (!g.uq || !g.uq.bonus) return;
    const def = g.uq.def; g.uq.bonus = null; g.uq.bonusT = 0; g.uq.kidPos = null;
    if (TG.C && TG.C.recalc) TG.C.recalc();
    const vis = VIS[def.vis || def.id]; if (vis && vis.bonusEnd) vis.bonusEnd(quiet);
    if (!quiet && def.endSay) { H().say(def.endSay, 1.2); FX().text(def.endSay, P().x, 4.2, P().z, 'word'); }
  };

  U.bonusOf = (kind) => { const g = G(); return g && g.uq && g.uq.bonus && g.uq.bonus.kind === kind ? g.uq.bonus : null; };
  U.move = () => { const g = G(); return g && g.uq && g.uq.bonus && g.uq.bonus.move ? g.uq.bonus.move : 0; };
  U.stat = function (o, st) {
    const g = G(), b = g && g.uq && g.uq.bonus; if (!b) return o;
    if (b.kind === 'power') { o.range *= 1 + b.range; o.cd *= 1 - b.rate; }
    else if (b.kind === 'stunR' && st && st.shout) { o.splash *= b.k; }
    else if (b.kind === 'bounce' && st && st.bolt) { o.bounce = (o.bounce || 0) + b.n; }
    return o;
  };
  U.state = function () {
    const g = G(); if (!g || !g.uq) return null; const q = g.uq;
    return { hero: q.def ? q.def.id : null, name: q.def ? q.def.name : null, avail: q.avail, used: q.used, act: q.act ? { t: +q.act.t.toFixed(2), dur: q.act.dur, fired: q.act.fired, skipped: q.act.skipped, step: q.act.step } : null,
      bonus: q.bonus ? q.bonus.kind : null, bonusT: +q.bonusT.toFixed(2), bonusDur: q.bonusDur, pops: q.pops, bossHit: q.bossHit, n: q.n, skipped: q.skipped, voice: q.voice, healed: q.healed,
      btn: H().btnStar ? { shown: !H().btnStar.classList.contains('hide') && !!(H().hud && !H().hud.classList.contains('hide')), used: H().btnStar.classList.contains('used'), label: (H().starLbl || {}).textContent || '' } : null,
      hat: !!(vis.hat && vis.hat.visible), proxies: vis.proxies ? vis.proxies.filter((o) => o.visible).length : 0, alt: q.def ? (U.DEFS[q.def.id] && U.DEFS[q.def.id].alt ? U.DEFS[q.def.id].alt.name : null) : null,
      altKey: q.def ? (q.def.key || 'power') : null, kidPops: q.kidPops, kids: KIDS.shown(), kidPos: q.kidPos ? q.kidPos.map((k) => [+k.x.toFixed(2), +k.z.toFixed(2)]) : null };
  };

  U.sync = function () { if (H().starSync) H().starSync(G()); };


  const vis = { hat: null, badge: null, proxies: null, built: {} };
  U.vis = vis;
  U.clearVis = function () { if (vis.hat) vis.hat.visible = false; if (vis.badge) vis.badge.visible = false; if (vis.proxies) vis.proxies.forEach((o) => { o.visible = false; }); KIDS.hideAll(); };
  U.kidsState = () => KIDS.state();
  const pose = (name, dur) => { const p = P(); p.cuPose = { name, t: 0, dur: dur || 9 }; };
  const every = (a, key, iv, fn) => { const t = a.timers; if (t[key] == null) t[key] = a.t; if (a.t - t[key] >= iv) { t[key] = a.t; fn(); } };

  function buildSefo() {
    const p = P(), B = p.bones; if (!B || !B.Head || vis.hat || !p.toon || !p.body) return;
    const red = p.toon({ color: 0xe5352b, gain: 1.1, rim: 0.4, spec: 0.25 }), yel = p.toon({ color: 0xffd23f, gain: 1.15, rim: 0.5, spec: 0.4 }), ink = p.toon({ color: 0x1b1424, gain: 0.9 });

    const box = new T.Box3().setFromObject(p.model), top = box.max.y, hw = (box.max.x - box.min.x) * 0.5;
    const r = TG.clamp(hw * 0.88, 0.5, 0.95);
    const g = new T.Group();
    const tp = new T.Mesh(new T.CylinderGeometry(r * 0.86, r * 0.96, r * 0.5, 8), red); tp.position.y = r * 0.42; g.add(tp); TG.R.addOutline(tp, 1.0);
    const band = new T.Mesh(new T.CylinderGeometry(r * 1.0, r * 1.0, r * 0.13, 8), yel); band.position.y = r * 0.18; g.add(band);
    const brim = new T.Mesh(new T.CylinderGeometry(r * 1.12, r * 1.18, r * 0.11, 24), ink); brim.position.set(0, r * 0.1, r * 0.42); brim.scale.set(1, 1, 0.72); g.add(brim);
    const mark = new T.Mesh(new T.CircleGeometry(r * 0.2, 16), yel); mark.position.set(0, r * 0.5, r * 0.9); g.add(mark);
    g.visible = false; g.userData.top = top; g.userData.r = r;
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 9; } });
    p.body.add(g); vis.hat = g;
    {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 48; const c = cv.getContext('2d');
      c.fillStyle = '#e5352b'; c.fillRect(0, 0, 128, 48); c.strokeStyle = '#1b1424'; c.lineWidth = 6; c.strokeRect(3, 3, 122, 42);
      c.fillStyle = '#fff'; c.font = '900 30px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('세포', 64, 26);
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
      const m = new T.Mesh(new T.PlaneGeometry(r * 0.9, r * 0.34), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide }));
      m.visible = false; m.renderOrder = 10; p.body.add(m); vis.badge = m;
    }
  }
  const hv = new T.Vector3();
  function followSefo() {
    const p = P(), B = p.bones; if (!vis.hat || !B) return;
    const hat = vis.hat, r = hat.userData.r;
    if (hat.visible && B.Head) { B.Head.getWorldPosition(hv); p.body.worldToLocal(hv); hat.position.set(hv.x, hv.y + 0.82, hv.z + 0.02); hat.rotation.y = 0; }
    if (vis.badge && vis.badge.visible && B.Spine02) { B.Spine02.getWorldPosition(hv); p.body.worldToLocal(hv); vis.badge.position.set(hv.x + 0.16, hv.y + r * 0.25, hv.z + r * 1.0); }
  }

  function buildProxies() {
    if (vis.proxies || !P().toon) return;
    const sc = TG.R.scene, out = [];
    ['sefo', 'moshee', 'sseni', 'berri'].forEach((id) => {
      const h = TG.HEROES[id], mat = P().toon({ color: h.color, gain: 1.05, rim: 0.4, spec: 0.3 }), skin = P().toon({ color: 0xffe0c2, gain: 1.05, rim: 0.3 });
      const g = new T.Group(), kid = h.kid ? 0.84 : 1;
      const body = new T.Mesh(T.CapsuleGeometry ? new T.CapsuleGeometry(0.55 * kid, 0.9 * kid, 6, 14) : new T.CylinderGeometry(0.55 * kid, 0.6 * kid, 1.6 * kid, 14), mat); body.position.y = 1.0 * kid; g.add(body); TG.R.addOutline(body, 1.0);
      const head = new T.Mesh(id === 'moshee' ? new T.BoxGeometry(1.0, 1.0, 1.0) : new T.SphereGeometry(0.62 * kid, 18, 14), id === 'moshee' ? P().toon({ color: 0x1b1424, gain: 1.0, rim: 0.5 }) : skin); head.position.y = (1.95) * kid; g.add(head); TG.R.addOutline(head, 1.0);
      const cap = new T.Mesh(new T.SphereGeometry(0.64 * kid, 18, 10, 0, 6.283, 0, 1.2), mat); cap.position.y = 2.02 * kid; g.add(cap);
      if (id === 'moshee') { const eyes = new T.Mesh(new T.PlaneGeometry(0.7, 0.3), new T.MeshBasicMaterial({ color: 0x2fe0f0 })); eyes.position.set(0, 2.0, 0.51); g.add(eyes); }
      g.visible = false; g.userData.id = id; g.userData.name = h.name; g.userData.col = h.color; g.userData.bigSay = h.bigSay;
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.renderOrder = 9; } });
      sc.add(g); out.push(g);
    });
    vis.proxies = out;
  }




  const KIDS = { N: 8, H: 2.8, built: false, group: null, parts: {}, rigs: [], kids: [], mode: 'off' };
  const kidHk = (i) => 0.955 + (i % 4) * 0.0267 + (i >= 4 ? 0.0133 : 0);
  const KCOL = { jersey: 0x6b3fd6, num: 0x2fd9c0, white: 0xffffff, skins: [0xffe3c8, 0xf6d2b0, 0xe9b98f, 0xd9a278], hairs: [0x5a3a22, 0x2b1d14, 0x8a4b2a, 0x3f2a1e, 0x6e4a2e], shoes: [0xffffff, 0xff9ad1, 0x9ff2e2, 0xfff28a], glasses: [0xff5fb8, 0xb34bff] };
  function kidCanvas(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = TG.R.maxAniso || 4; return tx; }
  function kidBuild() {
    if (KIDS.built) return; KIDS.built = true;
    const R = TG.R, sc = R.scene, grp = (KIDS.group = new T.Group()); grp.name = 'sefokids'; grp.visible = false; sc.add(grp);
    const N = KIDS.N;

    const faceTx = kidCanvas(256, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const cx = 64, cy = 66;
      c.fillStyle = '#ffb3c0'; c.globalAlpha = 0.7; [[cx - 30, cy + 10], [cx + 30, cy + 10]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 7, 4.5, 0, 0, 6.283); c.fill(); }); c.globalAlpha = 1;
      c.fillStyle = '#1b1424'; [[cx - 15, cy - 2], [cx + 15, cy - 2]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 5.2, 6.4, 0, 0, 6.283); c.fill(); });
      c.fillStyle = '#fff'; [[cx - 17, cy - 5], [cx + 13, cy - 5]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 1.9, 0, 6.283); c.fill(); });
      c.strokeStyle = '#1b1424'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy + 6, 8, 0.25, 2.89); c.stroke();
      c.fillStyle = '#e8536d'; c.beginPath(); c.arc(cx, cy + 9, 4.2, 0, 3.1416); c.fill(); });

    const jerseyTx = kidCanvas(512, 256, (c, w, h) => { c.fillStyle = '#6b3fd6'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2fd9c0'; c.fillRect(0, 0, w, 14); c.fillStyle = '#fff'; c.fillRect(0, 14, w, 5);
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(252, 20, 8, 236); c.fillStyle = '#fff'; [60, 110, 160].forEach((y) => { c.beginPath(); c.arc(256, y, 7, 0, 6.283); c.fill(); });
      c.font = '900 118px Arial Black, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.strokeStyle = '#fff'; c.strokeText('34', 256, 150); c.fillStyle = '#2fd9c0'; c.fillText('34', 256, 150); });

    const glassTx = kidCanvas(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); const heart = (x, y, r) => { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.5, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.5, y - r * 1.3, x + r * 1.5, y - r * 0.2, x, y + r); c.closePath(); };
      c.strokeStyle = '#1b1424'; c.lineWidth = 16; c.fillStyle = '#fff'; [[80, 64], [176, 64]].forEach(([x, y]) => { heart(x, y, 40); c.stroke(); c.fill(); }); c.fillStyle = '#fff'; c.fillRect(112, 52, 32, 12); c.strokeStyle = '#1b1424'; c.lineWidth = 3; c.strokeRect(112, 52, 32, 12);
      c.fillStyle = 'rgba(255,255,255,0.55)'; [[64, 50], [160, 50]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x, y, 10, 6, -0.6, 0, 6.283); c.fill(); }); });
    const toon = (o) => R.toon(o), mat = {
      skin: toon({ map: faceTx, gain: 1.1, rim: 0.4, spec: 0.1, sat: 1.05 }), skinPlain: toon({ color: 0xffffff, gain: 1.1, rim: 0.4, spec: 0.1 }), hair: toon({ color: 0xffffff, gain: 1.05, rim: 0.35, spec: 0 }),
      jersey: toon({ map: jerseyTx, gain: 1.12, rim: 0.45, spec: 0.15, sat: 1.1 }), purple: toon({ color: KCOL.jersey, gain: 1.12, rim: 0.45, spec: 0.15 }), white: toon({ color: 0xf6f3ff, gain: 1.1, rim: 0.4, spec: 0.2 }), shoe: toon({ color: 0xffffff, gain: 1.1, rim: 0.4, spec: 0.1 }),
      glass: new T.MeshBasicMaterial({ map: glassTx, transparent: true, alphaTest: 0.5, side: T.DoubleSide, depthWrite: false }),
    };
    const geo = (g, tx, ty, tz) => { if (tx || ty || tz) g.translate(tx || 0, ty || 0, tz || 0); return g; };
    const cap = (r, len, rs, cs) => T.CapsuleGeometry ? new T.CapsuleGeometry(r, len, rs, cs) : new T.CylinderGeometry(r, r, len + r * 2, cs);
    const jerseyGeo = new T.CylinderGeometry(0.40, 0.50, 0.78, 16); jerseyGeo.rotateY(Math.PI); jerseyGeo.translate(0, 0.39, 0);
    const shoeGeo = new T.SphereGeometry(0.2, 12, 9); shoeGeo.scale(0.85, 0.55, 1.25); shoeGeo.translate(0, -0.57, 0.06);
    const defs = [
      ['head', new T.SphereGeometry(0.58, 20, 14), mat.skin, 'head', 1.0, 'skin'],
      ['hair', geo(new T.SphereGeometry(0.63, 20, 12, 0, 6.283, 0, 1.25), 0, 0.04, -0.1), mat.hair, 'head', 1.0, 'hair'],
      ['tailL', geo(new T.SphereGeometry(0.25, 12, 10), 0, 0, 0), mat.hair, 'tailL', 1.0, 'hair'], ['tailR', geo(new T.SphereGeometry(0.25, 12, 10), 0, 0, 0), mat.hair, 'tailR', 1.0, 'hair'],
      ['bun', geo(new T.SphereGeometry(0.27, 12, 10), 0, 0.62, -0.1), mat.hair, 'head', 1.0, 'hair'],
      ['glasses', geo(new T.PlaneGeometry(0.95, 0.48), 0, 0, 0), mat.glass, 'glasses', 0, 'glass'],
      ['jersey', jerseyGeo, mat.jersey, 'torso', 1.0, null], ['belt', geo(new T.CylinderGeometry(0.48, 0.48, 0.09, 16), 0, 0.0, 0), mat.white, 'torso', 1.0, null],
      ['pants', geo(new T.CylinderGeometry(0.47, 0.43, 0.42, 16), 0, -0.2, 0), mat.white, 'torso', 1.0, null],
      ['legL', geo(new T.CylinderGeometry(0.19, 0.17, 0.62, 10), 0, -0.31, 0), mat.white, 'legL', 1.0, null], ['legR', geo(new T.CylinderGeometry(0.19, 0.17, 0.62, 10), 0, -0.31, 0), mat.white, 'legR', 1.0, null],
      ['pocketL', geo(new T.BoxGeometry(0.1, 0.22, 0.2), -0.19, -0.3, 0.02), mat.white, 'legL', 1.0, null], ['pocketR', geo(new T.BoxGeometry(0.1, 0.22, 0.2), 0.19, -0.3, 0.02), mat.white, 'legR', 1.0, null],
      ['shoeL', shoeGeo, mat.shoe, 'legL', 1.0, 'shoe'], ['shoeR', shoeGeo.clone(), mat.shoe, 'legR', 1.0, 'shoe'],
      ['armL', geo(cap(0.13, 0.46, 4, 10), 0, -0.36, 0), mat.skinPlain, 'armL', 1.0, 'skin'], ['armR', geo(cap(0.13, 0.46, 4, 10), 0, -0.36, 0), mat.skinPlain, 'armR', 1.0, 'skin'],
      ['sleeveL', geo(new T.CylinderGeometry(0.2, 0.17, 0.3, 10), 0, -0.1, 0), mat.purple, 'armL', 1.0, null], ['sleeveR', geo(new T.CylinderGeometry(0.2, 0.17, 0.3, 10), 0, -0.1, 0), mat.purple, 'armR', 1.0, null],
    ];
    defs.forEach(([name, g, m, node, ol, colKind]) => {
      const im = new T.InstancedMesh(g, m, N); im.frustumCulled = false; im.castShadow = name !== 'glasses'; im.receiveShadow = false; im.renderOrder = name === 'glasses' ? 10 : 9; im.name = 'kid_' + name;
      if (colKind) { im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); }
      grp.add(im); if (ol) { const o = R.addOutline(im, ol); o.frustumCulled = false; }
      KIDS.parts[name] = { im, node, colKind };
    });

    const styles = [0, 1, 2, 3, 0, 2, 1, 3];
    const col = new T.Color();
    for (let i = 0; i < N; i++) {
      const root = new T.Object3D(), body = new T.Object3D(), torso = new T.Object3D(), head = new T.Object3D(), glasses = new T.Object3D(), tailL = new T.Object3D(), tailR = new T.Object3D();
      const armL = new T.Object3D(), armR = new T.Object3D(), legL = new T.Object3D(), legR = new T.Object3D();
      root.add(body); body.add(torso, head, armL, armR, legL, legR); head.add(glasses, tailL, tailR);
      torso.position.set(0, 0.95, 0); head.position.set(0, 2.17, 0); armL.position.set(-0.5, 1.62, 0); armR.position.set(0.5, 1.62, 0); legL.position.set(-0.21, 0.74, 0); legR.position.set(0.21, 0.74, 0);
      glasses.position.set(0, 0.46, 0.38); glasses.rotation.x = -0.95;
      const st = styles[i], low = st === 3; tailL.position.set(-0.6, low ? -0.3 : -0.05, -0.12); tailR.position.set(0.6, low ? -0.3 : -0.05, -0.12); tailL.scale.set(1, 1.6, 1); tailR.scale.set(1, 1.6, 1);
      const hk = kidHk(i);
      root.scale.setScalar((KIDS.H / 2.75) * hk);
      KIDS.rigs.push({ root, body, torso, head, glasses, tailL, tailR, armL, armR, legL, legR });
      const kid = { i, h: +(KIDS.H * hk).toFixed(2), style: st, skin: KCOL.skins[i % 4], hair: KCOL.hairs[(i * 3) % 5], shoe: KCOL.shoes[(i * 5) % 4], glass: KCOL.glasses[i % 2], x: 0, z: 0, y: 0, yaw: 0, vis: false, sq: 1, lean: 0, swing: 0, armUp: 0, armWave: 0, headTilt: 0, fade: 1 };
      KIDS.kids.push(kid);
      for (const name in KIDS.parts) { const P_ = KIDS.parts[name]; if (!P_.colKind) continue; const c = P_.colKind === 'skin' ? kid.skin : P_.colKind === 'hair' ? kid.hair : P_.colKind === 'shoe' ? kid.shoe : kid.glass; col.setHex(c); P_.im.setColorAt(i, col); }
    }
    for (const name in KIDS.parts) { const im = KIDS.parts[name].im; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
    KIDS.hideAll();
  }
  const kM = new T.Matrix4(), kZero = new T.Matrix4().makeScale(0, 0, 0);
  KIDS.hideAll = function () { if (!KIDS.built) return; KIDS.kids.forEach((k) => { k.vis = false; }); KIDS.group.visible = false; KIDS.mode = 'off'; };
  KIDS.shown = () => (KIDS.built && KIDS.group.visible ? KIDS.kids.filter((k) => k.vis).length : 0);
  KIDS.state = () => ({ built: KIDS.built, mode: KIDS.mode, shown: KIDS.shown(), parts: Object.keys(KIDS.parts).length, draws: KIDS.built ? KIDS.group.children.length : 0, kids: KIDS.kids.map((k) => ({ i: k.i, h: k.h, vis: k.vis, x: +k.x.toFixed(2), z: +k.z.toFixed(2), y: +k.y.toFixed(2), style: k.style })) });

  KIDS.draw = function () {
    if (!KIDS.built) return; const any = KIDS.kids.some((k) => k.vis); KIDS.group.visible = any; if (!any) return;
    KIDS.kids.forEach((k, i) => {
      const r = KIDS.rigs[i], f = k.vis ? k.fade : 0;
      r.root.position.set(k.x, k.y, k.z); r.root.rotation.set(0, k.yaw, 0); const sx = (KIDS.H / 2.75) * kidHk(i) * f; r.root.scale.set(sx, sx * k.sq, sx);
      r.body.rotation.set(k.lean, 0, k.swing * 0.08); r.head.rotation.set(k.headTilt * 0.3, 0, k.headTilt);

      r.armL.rotation.set(k.swing * 0.9 * (1 - k.armUp), 0, (0.25 + 2.6 * k.armUp) + k.armWave * 0.35 * k.armUp); r.armR.rotation.set(-k.swing * 0.9 * (1 - k.armUp), 0, -(0.25 + 2.6 * k.armUp) + k.armWave * 0.35 * k.armUp);
      r.legL.rotation.set(-k.swing * 0.8, 0, 0); r.legR.rotation.set(k.swing * 0.8, 0, 0);
      r.tailL.visible = r.tailR.visible = k.style === 0 || k.style === 3;
      r.root.updateMatrixWorld(true);
    });
    for (const name in KIDS.parts) {
      const P_ = KIDS.parts[name], im = P_.im;
      KIDS.kids.forEach((k, i) => {
        const r = KIDS.rigs[i]; let hide = !k.vis;
        if (name === 'tailL' || name === 'tailR') hide = hide || !(k.style === 0 || k.style === 3); else if (name === 'bun') hide = hide || k.style !== 1;
        im.setMatrixAt(i, hide ? kZero : r[P_.node].matrixWorld);
      });
      im.instanceMatrix.needsUpdate = true;
    }
  };
  const kidsArena = (x, z, m) => { const AR = TG.AR; return [TG.clamp(x, -AR.bx + m, AR.bx - m), TG.clamp(z, -AR.bz + m, AR.bz - m)]; };
  const smooth = (k) => { k = TG.clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const VIS = {
    kids: {
      start(a) { kidBuild(); const p = P(), k = a.dur / 2.8, AR = TG.AR; a.k = k; a.step = 0; a.wide = true;
        a.tb = 0.55 * k; a.tg = 2.0 * k; a.tj = 2.5 * k; a.beat = 0; a.trailT = 0;
        p.glow = 0.8; pose('cheerup', 9); FX().text('세포키즈 출동!', p.x, 4.8, p.z, 'cheer'); TG.R.bloomPulse = 0.25;
        FX().ring(p.x, p.z, { r0: 0.6, r1: 5, dur: 0.5, color: 0x7a4fe6, width: 0.16, hdr: 1.3 }); FX().ring(p.x, p.z, { r0: 0.4, r1: 4, dur: 0.5, color: 0x2fd9c0, width: 0.1, delay: 0.08, hdr: 1.2, alpha: 0.8 });
        const rx = Math.min(AR.bx * 0.78, 9.5), rz = Math.min(AR.bz * 0.78, 6.5);
        a.kd = KIDS.kids.map((kd, i) => { const ang = i * (6.2832 / KIDS.N) + fra(-0.25, 0.25), d = fra(3.4, 5.6); const [tx, tz] = kidsArena(p.x + TG.dm.sin(ang) * d, p.z + TG.dm.cos(ang) * d, 0.8);
          kd.vis = true; kd.fade = 1; kd.sq = 1; kd.x = p.x; kd.z = p.z; kd.y = 0; kd.yaw = ang; kd.armUp = 1; kd.swing = 0; kd.lean = 0;
          return { kd, d0: i * 0.045 * k, d1: (0.42 + i * 0.045) * k, tx, tz, ang, ph0: ang + 1.6, dir: i % 2 ? 1 : -1, rx, rz, gx: 0, gz: 0, sx: 0, sz: 0, gathered: false }; });
        KIDS.mode = 'burst'; KIDS.draw(); },
      tick(a, dt) { const p = P(), k = a.k, t = a.t, AR = TG.AR, cx = Math.abs(p.x) < AR.bx * 0.5 ? p.x * 0.5 : 0, cz = Math.abs(p.z) < AR.bz * 0.5 ? p.z * 0.5 : 0;
        if (a.step === 0 && t >= a.tb) { a.step = 1; KIDS.mode = 'sweep'; pose('dj', 9); A().play('sfx_pick', { rate: 1.4, gain: 0.4 }); }
        if (a.step === 1 && t >= a.tg) { a.step = 2; KIDS.mode = 'gather'; a.kd.forEach((q, i) => { q.sx = q.kd.x; q.sz = q.kd.z; const ang = i * (6.2832 / KIDS.N); const [gx, gz] = kidsArena(p.x + TG.dm.sin(ang) * 2.0, p.z + TG.dm.cos(ang) * 2.0, 0.5); q.gx = gx; q.gz = gz; }); FX().text('모여라!', p.x + 2.4, 3.4, p.z, 'word'); }
        if (a.step === 2 && t >= a.tj) { a.step = 3; KIDS.mode = 'jump'; pose('thumb', 9); A().play('sfx_pick', { rate: 0.8, gain: 0.5 }); }
        if (a.step >= 1 && a.step <= 2) every(a, 'beat', 0.5, () => { a.beat++; FX().ring(p.x, p.z, { r0: 0.6, r1: 3.2, dur: 0.45, color: a.beat % 2 ? 0x7a4fe6 : 0x2fd9c0, width: 0.14, alpha: 0.8 }); A().play('sfx_wave', { rate: 1.3 + (a.beat % 2) * 0.2, gain: 0.3 }); });
        a.trailT += dt;
        a.kd.forEach((q, i) => { const kd = q.kd; let moving = false;
          if (t < a.tb) {
            const s = TG.clamp((t - q.d0) / Math.max(0.01, q.d1 - q.d0), 0, 1), e = 1 - (1 - s) * (1 - s);
            kd.x = p.x + (q.tx - p.x) * e; kd.z = p.z + (q.tz - p.z) * e; kd.y = TG.dm.sin(Math.PI * s) * 2.6; kd.yaw = q.ang + s * 6.2832 * 1.5; kd.armUp = 1; kd.armWave = TG.dm.sin(t * 14 + i); kd.swing = 0; kd.sq = s < 1 ? 1 : 1;
            if (s >= 1 && !q.landed) { q.landed = true; for (let j = 0; j < 5; j++) FX().emit(FX().CELL.puff, kd.x + fra(-0.4, 0.4), 0.2, kd.z + fra(-0.4, 0.4), { vy: fra(0.8, 1.6), life: 0.35, size: 0.5, size1: 0.1, color: [2.2, 2.2, 2.4], alpha: 0.7 }); }
          } else if (t < a.tg) {
            const u = t - a.tb, blend = smooth(u / (0.3 * k)), ph = q.ph0 + q.dir * u * (0.55 * 6.2832 / (1.45 * k)), wob = 1 + 0.12 * TG.dm.sin(u * 9 + i);
            const [ex, ez] = kidsArena(cx + TG.dm.sin(ph) * q.rx * wob, cz + TG.dm.cos(ph) * q.rz * wob, 0.6);
            const nx = q.tx + (ex - q.tx) * blend, nz = q.tz + (ez - q.tz) * blend; const dx = nx - kd.x, dz = nz - kd.z; if (dx * dx + dz * dz > 1e-6) kd.yaw = TG.dm.atan2(dx, dz); kd.x = nx; kd.z = nz; moving = true;
            kd.y = Math.abs(TG.dm.sin(u * 12.6 + i * 0.7)) * 0.32; kd.armUp = 1; kd.armWave = TG.dm.sin(u * 12.6 + i); kd.swing = TG.dm.sin(u * 12.6 + i * 0.7) * 0.9; kd.lean = 0.12; kd.headTilt = TG.dm.sin(u * 6.3 + i) * 0.18;
          } else if (t < a.tj) {
            const s = smooth((t - a.tg) / Math.max(0.01, a.tj - a.tg)); kd.x = q.sx + (q.gx - q.sx) * s; kd.z = q.sz + (q.gz - q.sz) * s; kd.y = Math.abs(TG.dm.sin(s * 9.4)) * 0.25 * (1 - s);
            kd.yaw = TG.dm.atan2(p.x - kd.x, p.z - kd.z); kd.armUp = 1 - s * 0.5; kd.swing = TG.dm.sin(t * 12) * 0.8 * (1 - s); kd.lean = 0.1 * (1 - s); kd.headTilt = 0; kd.armWave = 0;
          } else {
            const s = TG.clamp((t - a.tj) / Math.max(0.01, a.dur - a.tj), 0, 1); kd.armUp = s < 0.4 ? 0.2 : 1; kd.armWave = 0; kd.swing = 0; kd.lean = 0;
            if (s < 0.4) { kd.sq = 1 - 0.18 * (s / 0.4); kd.y = 0; } else { const j = (s - 0.4) / 0.6; kd.sq = 1 + 0.1 * TG.dm.sin(Math.PI * j); kd.y = TG.dm.sin(Math.PI * j) * 1.9; }
            kd.yaw = TG.dm.atan2(p.x - kd.x, p.z - kd.z);
          }
          if (moving && a.trailT >= 0.1) FX().emit(i % 2 ? FX().CELL.note : FX().CELL.star, kd.x + fra(-0.3, 0.3), 0.4, kd.z + fra(-0.3, 0.3), { vy: fra(1.2, 2.4), life: 0.45, size: 0.4, size1: 0.1, color: i % 2 ? [1.2, 2.5, 2.3] : [1.9, 1.3, 2.7], rot: 0, vrot: 4, pop: true });
        });
        if (a.trailT >= 0.1) a.trailT = 0;
        KIDS.draw(); },
      fire(a) { const p = P(), g = G(); A().play('sfx_kids_stomp', { gain: 0.9 }); FX().text('쿵!', p.x, 5.4, p.z, 'cheer'); FX().ring(p.x, p.z, { r0: 1.0, r1: 9, dur: 0.5, color: 0xfff0a8, width: 0.22, hdr: 1.4, y: 0.06 });
        a.kd.forEach((q) => { const kd = q.kd; kd.y = 0; kd.sq = 0.72; for (let j = 0; j < 4; j++) FX().emit(FX().CELL.puff, kd.x + fra(-0.5, 0.5), 0.15, kd.z + fra(-0.5, 0.5), { vy: fra(0.6, 1.4), life: 0.4, size: 0.6, size1: 0.15, color: [2.3, 2.3, 2.5], alpha: 0.75 }); });
        g.vib && g.vib('big'); KIDS.mode = 'stomp'; KIDS.draw(); },
      end(a, force) { if (force || !G().uq.bonus) { a.kd.forEach((q) => { q.kd.vis = false; }); KIDS.hideAll(); KIDS.draw(); return; }

        a.kd.forEach((q, i) => { const kd = q.kd; kd.sq = 1; kd.y = 0; if (i >= 3) { kd.bye = 0.5; } }); KIDS.mode = 'bonus'; },
      bonusTick(q, dt) { const b = q.bonus, p = P(); if (!b || !q.kidPos) return;
        KIDS.kids.forEach((kd, i) => { if (!kd.vis) return;
          if (i < b.n) { const kp = q.kidPos[i]; const dx = kp.x - kd.x, dz = kp.z - kd.z; kd.yaw = dx * dx + dz * dz > 1e-6 ? TG.dm.atan2(dx, dz) : kd.yaw; kd.x = kp.x; kd.z = kp.z; kd.y = Math.abs(TG.dm.sin((b.dur - q.bonusT) * 12 + i * 2)) * 0.28; kd.armUp = 1; kd.armWave = TG.dm.sin((b.dur - q.bonusT) * 10 + i); kd.swing = TG.dm.sin((b.dur - q.bonusT) * 12 + i) * 0.8; kd.lean = 0.12;
            if (kp.hit) { kp.hit = false; FX().ring(kd.x, kd.z, { r0: 0.3, r1: 2.2, dur: 0.3, color: 0x2fd9c0, width: 0.12, alpha: 0.8 }); A().play('sfx_pick', { rate: 1.6, gain: 0.3 }); } }
          else { kd.bye -= dt; kd.armUp = 1; kd.armWave = TG.dm.sin(kd.bye * 24) * 1.2; kd.fade = TG.clamp(kd.bye / 0.25, 0, 1); if (kd.bye <= 0) { kd.vis = false; for (let j = 0; j < 6; j++) FX().emit(FX().CELL.sparkle, kd.x + fra(-0.4, 0.4), 0.8 + fra(0, 1.6), kd.z + fra(-0.4, 0.4), { vy: fra(1, 3), life: 0.4, size: 0.45, size1: 0, color: [2.4, 2.0, 2.6] }); } } });
        KIDS.draw(); },
      bonusEnd(quiet) { if (!KIDS.built) return; KIDS.kids.forEach((kd) => { if (!kd.vis) return; kd.vis = false; if (!quiet) for (let j = 0; j < 8; j++) FX().emit(FX().CELL.sparkle, kd.x + fra(-0.4, 0.4), 0.8 + fra(0, 1.6), kd.z + fra(-0.4, 0.4), { vy: fra(1, 3), life: 0.4, size: 0.45, size1: 0, color: [2.4, 2.0, 2.6] }); });
        if (!quiet) A().play('sfx_pick', { rate: 0.9, gain: 0.5 }); KIDS.hideAll(); KIDS.draw(); },
    },
    sefo: {
      start(a) { buildSefo(); a.step = 0; const p = P();
        FX().ring(p.x, p.z, { wall: true, r0: 0.6, r1: 2.2, dur: 0.4, color: 0xe5352b, h: 4.5, alpha: 0.55, hdr: 1.2 }); FX().ring(p.x, p.z, { wall: true, r0: 0.4, r1: 1.8, dur: 0.4, color: 0xffd23f, h: 5.5, alpha: 0.5, delay: 0.08, hdr: 1.2 });
        for (let i = 0; i < 18; i++) FX().emit(FX().CELL.sparkle, p.x + fra(-0.8, 0.8), 0.3, p.z + fra(-0.8, 0.8), { vy: fra(5, 9), life: 0.45, size: 0.5, size1: 0, color: i % 2 ? [2.5, 0.9, 0.7] : [2.5, 2.1, 0.7] });
        A().play('sfx_bonk', { rate: 0.85, gain: 0.7 }); p.glow = 1; },
      tick(a) { const p = P(); followSefo();
        if (a.step === 0 && a.t >= 0.4 * (a.dur / 2.8)) { a.step = 1; if (vis.hat) vis.hat.visible = true; if (vis.badge) vis.badge.visible = true; pose('fist', 9); FX().text('필승 모드!', p.x, 4.6, p.z, 'cheer'); A().syn('bossPhase'); TG.R.bloomPulse = 0.3; }
        every(a, 'ring', 0.5, () => { a.ringK = !a.ringK; FX().ring(p.x, p.z, { r0: 0.5, r1: 2.6, dur: 0.5, color: a.ringK ? 0xe5352b : 0xffd23f, width: 0.14, alpha: 0.8 }); }); },
      fire() { const p = P(); FX().text('전부 퐁!', p.x, 5.2, p.z, 'cheer'); },
      end() {   },
      bonusTick(q, dt) { const p = P(); followSefo(); q.ringT = (q.ringT || 0) + dt; if (q.ringT >= 0.5) { q.ringT = 0; q.ringK = !q.ringK; FX().ring(p.x, p.z, { r0: 1.0, r1: 1.7, dur: 0.5, color: q.ringK ? 0xe5352b : 0xffd23f, width: 0.12, alpha: 0.6 }); } },
      bonusEnd(quiet) { if (vis.hat) vis.hat.visible = false; if (vis.badge) vis.badge.visible = false; if (!quiet) { const p = P(); for (let i = 0; i < 12; i++) FX().emit(FX().CELL.sparkle, p.x + fra(-0.6, 0.6), 1.5 + fra(0, 1.8), p.z + fra(-0.6, 0.6), { vy: fra(1, 3), life: 0.4, size: 0.45, size1: 0, color: [2.5, 2.1, 0.8] }); A().play('sfx_pick', { rate: 0.9, gain: 0.5 }); } },
    },
    gunner: {
      start(a) { buildProxies(); a.step = 0; A().play('sfx_whistle_gunner', { gain: 0.9 }); pose('whistle', a.dur * 0.3); const p = P();
        const k = a.dur / 2.8, AR = TG.AR, corners = [[-AR.bx * 0.85, -AR.bz * 0.85], [AR.bx * 0.85, -AR.bz * 0.85], [-AR.bx * 0.85, AR.bz * 0.85], [AR.bx * 0.85, AR.bz * 0.85]];
        a.pr = (vis.proxies || []).map((g, i) => { const ang = -0.9 + i * 0.6; const tx = p.x + TG.dm.sin(ang) * 2.4, tz = p.z + TG.dm.cos(ang) * 2.4; g.position.set(corners[i][0], 0, corners[i][1]); g.rotation.set(0, 0, 0); g.visible = true; return { g, x0: corners[i][0], z0: corners[i][1], tx, tz, t0: 0.4 * k, t1: (1.2 + i * 0.08) * k, big: (1.4 + i * 0.16) * k, said: false, didBig: false }; });
        a.saluteAt = 2.1 * k; a.goneAt = 2.55 * k; },
      tick(a, dt) { const p = P();
        (a.pr || []).forEach((q) => { const g = q.g; if (!g.visible) return;
          const k = TG.clamp((a.t - q.t0) / Math.max(0.01, q.t1 - q.t0), 0, 1), e = k * k * (3 - 2 * k);
          g.position.x = q.x0 + (q.tx - q.x0) * e; g.position.z = q.z0 + (q.tz - q.z0) * e; g.position.y = k < 1 ? Math.abs(TG.dm.sin(a.t * 18)) * 0.35 : 0;
          g.rotation.y = TG.dm.atan2(p.x - g.position.x, p.z - g.position.z);
          if (k >= 1 && !q.said) { q.said = true; FX().text(g.userData.name, g.position.x, 3.2, g.position.z, 'word'); }
          if (a.t >= q.big && !q.didBig) { q.didBig = true; FX().ring(g.position.x, g.position.z, { r0: 0.4, r1: 3.2, dur: 0.35, color: g.userData.col, width: 0.16, hdr: 1.4 }); FX().text(g.userData.bigSay, g.position.x, 4.0, g.position.z, 'cheer'); A().play('sfx_pick', { rate: 1.3 + Math.random() * 0.4, gain: 0.4 }); for (let i = 0; i < 6; i++) FX().emit(FX().CELL.note, g.position.x + fra(-0.5, 0.5), 2.2, g.position.z + fra(-0.5, 0.5), { vy: fra(2, 4), life: 0.5, size: 0.45, size1: 0.1, color: [2.2, 2.2, 1.0], rot: 0, pop: true }); }
          if (a.t >= a.saluteAt) g.rotation.z = Math.min(0.18, g.rotation.z + dt * 1.4);
          if (a.t >= a.goneAt) { g.visible = false; for (let i = 0; i < 8; i++) FX().emit(FX().CELL.sparkle, g.position.x + fra(-0.5, 0.5), 1 + fra(0, 1.8), g.position.z + fra(-0.5, 0.5), { vy: fra(1, 3), life: 0.4, size: 0.45, size1: 0, color: [2.4, 2.4, 1.2] }); } });
        if (a.step === 0 && a.t >= a.saluteAt) { a.step = 1; pose('salute', 9); FX().text('경례!', p.x, 4.6, p.z, 'cheer'); A().play('sfx_bonk', { rate: 1.6, gain: 0.3 }); } },
      end(a) { (a.pr || []).forEach((q) => { q.g.visible = false; }); },
    },
    moshee: {
      start(a) { a.step = 0; const p = P(); if (p.face) p.face('stareyes', a.dur + 0.5); if (p.faceFlash) p.faceFlash(1.0); TG.R.bloomPulse = 0.45;
        FX().ring(p.x, p.z, { r0: 0.8, r1: 7, dur: 0.45, color: 0x2fe0f0, width: 0.18, hdr: 1.6 }); A().play('sfx_pick', { rate: 2.2, gain: 0.5 }); pose('dj', 9);
        const AR = TG.AR, k = a.dur / 2.8; a.rows = []; const nx = 7, nz = 5; for (let j = 0; j < nz; j++) a.rows.push({ at: (0.5 + j * 0.34) * k, z: -AR.bz + (j + 0.5) * (2 * AR.bz / nz), nx, done: false }); },
      tick(a) { const AR = TG.AR;
        a.rows.forEach((r) => { if (r.done || a.t < r.at) return; r.done = true; a.step++;
          for (let i = 0; i < r.nx; i++) { const x = -AR.bx + (i + 0.5) * (2 * AR.bx / r.nx); FX().emit(FX().CELL.dot, x, 0.3, r.z, { vy: 2.2, life: 0.55, size: 0.9, size1: 0.2, color: [0.9, 2.3, 2.5], drag: 2 }); FX().emit(FX().CELL.ring, x, 0.1, r.z, { life: 0.4, size: 0.4, size1: 2.2, color: [0.9, 2.3, 2.5], alpha: 0.8 }); }
          FX().ring(0, r.z, { r0: 0.4, r1: AR.bx * 1.4, dur: 0.3, color: 0x2fe0f0, width: 0.1, alpha: 0.6, hdr: 1.2, y: 0.08 }); A().play('sfx_wave', { rate: 1.5 + a.step * 0.08, gain: 0.35 }); }); },
      fire() { const p = P(); if (p.face) p.face('happy', 2.0); },
    },
    sseni: {
      start(a) { a.step = 0; const p = P(); p.spin = { t: 0, dur: 0.5, turns: 1 }; A().play('sfx_twinkle_sseni', { gain: 0.8 });
        const v = H().zoneVig; if (v) { v.classList.remove('on'); void v.offsetWidth; v.style.boxShadow = 'inset 0 0 40px 8px rgba(164,107,255,0.65)'; v.classList.add('on'); setTimeout(() => { v.style.boxShadow = ''; }, 320); }
        a.floodAt = 0.5 * (a.dur / 2.8); },
      tick(a, dt) { const p = P();
        if (a.step === 0 && a.t >= a.floodAt) { a.step = 1; pose('starhand', 9); FX().ring(p.x, p.z, { wall: true, r0: 1, r1: 34, dur: 1.5 * (a.dur / 2.8), color: 0xa46bff, h: 2.2, alpha: 0.5, hdr: 1.1 }); FX().ring(p.x, p.z, { r0: 1, r1: 34, dur: 1.5 * (a.dur / 2.8), color: 0xa46bff, width: 0.3, alpha: 0.7, hdr: 1.2 }); FX().text('보라 세상!', p.x, 4.6, p.z, 'cheer'); }
        if (a.step >= 1) {
          const R = 34 * TG.clamp((a.t - a.floodAt) / (1.5 * (a.dur / 2.8)), 0, 1);
          for (const u of F().list) { if (u.state !== 'live' || u.kind === 'cocoon' || !u.uq) continue; if (TG.dm.ipow((u.x - p.x), 2) + TG.dm.ipow((u.z - p.z), 2) > R * R) continue; u.mistT = Math.max(u.mistT || 0, 0.15); u.scale = Math.max(0.6, u.scale - dt * 0.35); if (TG.fr() < 0.05) FX().emit(FX().CELL.star, u.x + fra(-0.4, 0.4), u.y + 1.4 * u.scale, u.z, { vy: 1.5, life: 0.4, size: 0.4, size1: 0, color: [1.9, 1.3, 2.7], rot: 0, vrot: 6, pop: true }); }
        } },
      fire() { const p = P(); for (let i = 0; i < 24; i++) FX().emit(FX().CELL.star, p.x + fra(-6, 6), 1 + fra(0, 2.5), p.z + fra(-4, 4), { vy: fra(1.5, 3.5), life: 0.6, size: 0.5, size1: 0.1, color: [1.9, 1.3, 2.7], rot: 0, vrot: 5, pop: true }); },
    },
    berri: {
      start(a) { a.step = 0; A().play('sfx_maraca_berri', { gain: 0.85 }); pose('shake', a.dur * 0.4); a.rainAt = 0.5 * (a.dur / 2.8); a.rainEnd = a.dur - 0.15; },
      tick(a) { const p = P();
        if (a.step === 0 && a.t >= a.rainAt) { a.step = 1; FX().text('베리 비!', p.x, 4.6, p.z, 'cheer'); }
        if (a.t >= a.rainAt && a.t < a.rainEnd) every(a, 'rain', 0.08, () => {
          const AR = TG.AR; let n = 0;
          for (const u of F().list) { if (u.state !== 'live' || u.kind === 'cocoon' || !u.uq) continue; if (n++ > 24) break; FX().emit(FX().CELL.drop, u.x + fra(-0.6, 0.6), 5.5 + fra(0, 1.5), u.z + fra(-0.6, 0.6), { vy: -7, life: 0.6, size: 0.55, size1: 0.3, color: [2.3, 0.9, 1.3], grav: 4, rot: 0 }); }
          for (let i = 0; i < 4; i++) FX().emit(i % 2 ? FX().CELL.drop : FX().CELL.heart, fra(-AR.bx, AR.bx), 5.5 + fra(0, 1.5), fra(-AR.bz, AR.bz), { vy: -7, life: 0.65, size: 0.5, size1: 0.25, color: [2.3, 1.0, 1.5], grav: 4, rot: 0, vrot: 3 });
          if (a.timers.rainN == null) a.timers.rainN = 0; a.timers.rainN++; }); },
      fire() { const p = P(); for (let i = 0; i < 16; i++) FX().emit(i % 2 ? FX().CELL.flower : FX().CELL.heart, p.x + fra(-3, 3), 1 + fra(0, 2), p.z + fra(-2, 2), { vy: fra(1.5, 3.5), life: 0.7, size: 0.55, size1: 0.2, color: [2.3, 1.0, 1.5], grav: 3, rot: 0, vrot: 3, pop: true }); },
    },
  };
})();
