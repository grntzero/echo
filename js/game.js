




(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const DT = 1 / 60;
  const G = (TG.G = {
    phase: 'loading', tick: 0, time: 0, realT: 0, gauge: 0, combo: 0, comboT: 0, maxCombo: 0, notes: 0, popped: 0, rescued: 0, bossStarted: false,
    floor: 1, fogPop: 0, floorDone: false, level: 1, xp: 0, xpNeed: 10, pendingCards: 0, cardOpen: null, cardN: 0, revived: false,
    paused: false, bot: false, freeze: 0, hash: 0, cards: {}, mod: { size: 0, fast: 0, more: 0, magnet: 0, charge: 1 },
    settings: { bgm: 0.8, sfx: 0.9, lefty: false, shake: true, atk: 'auto', atkSet: false, cam: 'strong' },
    inBig: false, inPick: -1, inCard: -1, afters: [], camZoom: 1, machK: 1, drawT: 0, arT: 0,
  });
  const P = () => TG.PL;

  const isPlay = () => G.phase === 'floor' || G.phase === 'shelter' || G.phase === 'bossIntro' || G.phase === 'boss';



  const FLOORS = [null,
    { budget: 88, cap: 20, iv: [1.35, 0.9], grp: [3, 5], clump: 0, echo: 0, tick: 0, spd: 1.4, split: 1, cocoonAt: 0.35, title: '1층 · 안개 방울이 와요!', sub: '「소리」 버튼을 꾹! 소리 방울이 나가요' },
    { budget: 120, cap: 28, iv: [1.15, 0.8], grp: [4, 7], clump: 5, echo: 0, tick: 0, spd: 1.65, split: 2, cocoonAt: 0.45, title: '2층 · 안개 뭉치가 굴러와요!', sub: '터지면 둘로 나뉘어요' },
    { budget: 150, cap: 36, iv: [1.0, 0.7], grp: [5, 8], clump: 6, echo: 4, tick: 8, spd: 1.85, split: 3, cocoonAt: 0.45, title: '3층 · 메아리 안개 등장!', sub: '한 번은 통! 튕겨요. 두 번째에 퐁' },
  ];
  const REC_V = 12;
  const XP0 = 10, XP_STEP = 24;
  const REROLL_MAX = 2;
  const REST_HEAL = 2;
  const AIM_N = 256;
  const AIM_ASSIST = 0.21;
  const AIM_ASSIST_ONE = 0.5;
  const END_HOLD = 0.9;

  const AUTO = { range: 0.75, cd: 1.5, cdBolt: 1.2 };
  const REST = [{ id: 'heal', name: '소리 회복', icon: 'heal' }, { id: 'shield', name: '보호 방울', icon: 'shield' }, { id: 'notes', name: '음표 선물', icon: 'notes' }];

  const GRUNT_REST = [null, ['smile', '잘했어! 하나 골라 봐~'], ['ok', '마지막 층이야. 숨 고르고 가자!']];


  let DUNGEON = TG.DUNGEONS.pipe, LV = 1, LK = TG.levelK(1);
  function setDungeon(id, lv) { DUNGEON = TG.DN.get(id); LV = Math.max(1, Math.min(TG.LEVEL_MAX, lv | 0 || 1)); LK = TG.levelK(LV); G.floors = FLOORS.map((f, i) => f && scaledFloor(f, i)); RULE = DUNGEON.rule || {}; TG.F.rule = RULE; if (TG.F.setLook) TG.F.setLook(DUNGEON.id); }
  let RULE = {};

  function scaledFloor(f, i) { const o = Object.assign({}, f); o.budget = Math.round(f.budget * LK.num); o.cap = Math.round(f.cap * LK.num); o.iv = [f.iv[0] * LK.iv, f.iv[1] * LK.iv]; o.spd = f.spd * LK.spd; const t = DUNGEON.floors && DUNGEON.floors[i]; if (t) { o.title = t.title; o.sub = t.sub; } return o; }
  const FL = (n) => (G.floors || FLOORS)[n];
  const TUT_KEY = 'ez_tut_pipe';



  const CU_DUR = { normal: 3.0, rank: 1.5, pose: 1.25 };
  const CHEER = {
    def: [[0, 'cheer'], [0.42, 'jump'], [0.78, 'pose']],
    sefo: [[0, 'cheer'], [0.3, 'jump'], [0.57, 'jump'], [0.8, 'pose']],
    gunner: [[0, 'helmet'], [0.22, 'salute'], [0.62, 'jump'], [0.8, 'thumb']],
    moshee: [[0, 'star'], [0.08, 'dj'], [0.82, 'pose']],
    sseni: [[0, 'spin'], [0.3, 'starhand'], [0.72, 'vee']],
    berri: [[0, 'shake'], [0.42, 'jump'], [0.68, 'petals']],
  };
  const tutDone = () => { try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return false; } };
  G.tutDone = tutDone;
  const SSEL = (face, text, dur, delay) => { try { TG.H.gruntSay(text, dur || 2.6, face, delay); } catch (e) {   } };

  function gearOf(st, lvl) { const s = { power: (st && st.power) | 0, guard: (st && st.guard) | 0, move: (st && st.move) | 0, rate: (st && st.rate) | 0 }, a = TG.W.abilityStars(s); a.lvl = lvl | 0 || 1; a.st = s; return a; }


  try { Object.assign(G.settings, JSON.parse(localStorage.getItem('tg_slice_set') || '{}')); } catch (e) {   }
  if (!G.settings.atkSet) G.settings.atk = 'auto';
  { const qa = new URLSearchParams(location.search).get('atk'); if (qa === 'auto' || qa === 'manual') G.settings.atk = qa; }
  if (G.settings.atk !== 'auto') G.settings.atk = 'manual';
  if (!['off', 'mid', 'strong'].includes(G.settings.cam)) G.settings.cam = 'strong';
  const isAuto = () => G.settings.atk === 'auto';
  function saveSet() { try { localStorage.setItem('tg_slice_set', JSON.stringify(G.settings)); } catch (e) {   } }

  const HZ = window.GZHaptics ? window.GZHaptics.init({ key: 'tg_haptics', maxSeg: 150, maxTotal: 420, minGap: 50 }) : null;
  const VIB = {
    hit: [[14], 1], hit2: [[20], 2], hit3: [[28], 2], kill: [[30], 2], killBig: [[45], 3], rescue: [[25], 2], shield: [[18], 2],
    hurt: [[40, 60, 40], 4], big: [[70, 40, 50], 4], bossLand: [[110, 60, 70, 60, 120], 5], bossPhase: [[80, 50, 80], 4],
    bossLast: [[60], 5], bossPop: [[150, 70, 90, 60, 50], 6], covered: [[60, 80, 90], 5],
  };
  let hzHitT = -1e9;
  function vib(name) {
    if (!HZ) return;
    try {
      if (name === 'hit' || name === 'hit2') { const t = performance.now(); if (t - hzHitT < 110) return; hzHitT = t; }
      const v = VIB[name]; if (v) HZ.play(name, v[0], v[1]);
    } catch (e) {   }
  }
  G.vib = vib; G.VIB = VIB;


  window.addEventListener('load', boot);
  let last = 0, acc = 0;
  function boot() {
    TG.H.init();
    TG.R.init(document.getElementById('c'));
    TG.onResize = () => TG.H.resize();
    TG.H.resize();
    TG.FX.initText(document.getElementById('fxText'));
    let k1 = 0, k2 = 0;
    const prog = () => TG.H.loadProg((k1 * 0.75 + k2 * 0.25) * 0.78);
    Promise.all([TG.M.load((k) => { k1 = k; prog(); }), TG.A.preload().then(() => { k2 = 1; prog(); })])
      .then(async () => {
        const sc = TG.R.scene;
        const rest = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(f); setTimeout(f, 80); });
        const steps = [() => TG.AR.build(sc), () => TG.FX.init(sc), () => TG.PL.init(sc), () => TG.F.init(sc), () => { TG.WV.init(sc); TG.C.init(sc); TG.FL.init(sc); TG.AS.init(sc); if (TG.RES) TG.RES.init(sc); },
          () => { TG.PL.mixer.update(0.01); TG.H.makeFace(); applyPickUI(); }, warmup];
        for (let i = 0; i < steps.length; i++) { steps[i](); TG.H.loadProg(0.78 + 0.22 * (i + 1) / steps.length); await rest(); }
        applySettings();
        bindInput();
        TG.H.show(TG.H.loading, false);
        if (TG.Q.bench) { startPlay(true); G.bot = true; G.bench = true; TG.Q.god = true; }
        else if (TG.Q.auto) { G.bot = true; startPlay(true); }
        else toTitle();
        if (TG.Q.jump) setTimeout(() => api.jump(TG.Q.jump), 300);
        last = performance.now();
        requestAnimationFrame(frame);
      })
      .catch((e) => { console.error(e); document.querySelector('#loading .ltxt').textContent = '불러오기 실패: ' + e.message; });
  }


  function warmup() {
    const R = TG.R, F = TG.F, FX = TG.FX, shown = [], inst = [];
    try {
      R.scene.traverse((o) => { if (!o.visible) { o.visible = true; shown.push(o); } if (o.isInstancedMesh && o.count === 0) { o.count = 1; inst.push(o); } });
      for (const k in FX.CELL) FX.emit(FX.CELL[k], 0, 1, 0, { life: 1, size: 0.1 });
      FX.ring(0, 0, { r0: 1, r1: 2, dur: 1 }); FX.ring(0, 0, { wall: true, r0: 1, r1: 2, dur: 1 });
      FX.update(0.05, null);
      R.camera.position.set(0, 30, 34); R.camera.lookAt(0, 0, 0); R.camera.updateMatrixWorld(true);
      R.followShadow(0, 0);
      const mapId0 = TG.AR.mapId; TG.AR.mapId = null;
      R.render(0);
      TG.AR.mapId = mapId0;
      if (F.bossObj && F.bossObj.mats) { const m0 = F.bossObj.mesh.material; for (const k of ['cloud', 'tree']) { F.bossObj.mesh.material = F.bossObj.mats[k]; R.render(0); } F.bossObj.mesh.material = m0; }
      if (F.setLook && TG.LOOKS) { for (const id of TG.LOOKS.ids()) { if (TG.M.dunNeed && TG.M.dunNeed(id)) continue; F.setLook(id); } F.setLook('pipe'); }
    } catch (e) {   }
    shown.forEach((o) => { o.visible = false; }); inst.forEach((o) => { o.count = 0; });
    try { FX.clear(); } catch (e) {   }
  }

  function applySettings() {
    const s = G.settings;
    TG.A.setVol(s.bgm, s.sfx);
    document.body.classList.toggle('lefty', !!s.lefty);
    document.body.classList.toggle('atkAuto', isAuto());
    document.querySelectorAll('[data-cam]').forEach((b) => { const on = b.dataset.cam === s.cam; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('[data-atk]').forEach((b) => { const on = b.dataset.atk === s.atk; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    applyBtnLabels();
    document.getElementById('optShake').classList.toggle('on', s.shake !== false);
    document.getElementById('optLefty').classList.toggle('on', !!s.lefty);
    document.getElementById('optVibe').classList.toggle('on', !HZ || HZ.on);
    document.getElementById('optBgm').value = Math.round(s.bgm * 100);
    document.getElementById('optSfx').value = Math.round(s.sfx * 100);
  }


  function applyBtnLabels() {
    const h = TG.hero || TG.HEROES.sefo;
    const l = document.querySelector('#btnSnd .lbl'); if (l) { l.textContent = h.shotName || '소리'; if (isAuto()) { const t = document.createElement('span'); t.className = 'autoTag'; t.textContent = '자동'; l.appendChild(t); } }
    const b = document.querySelector('#btnBig .lbl'); if (b) b.textContent = h.bigSay || '큰 소리';
  }

  G.after = function (ticks, fn) { G.afters.push({ t: Math.max(1, ticks | 0), fn }); };
  function runAfters() {
    const a = G.afters;
    for (let i = 0; i < a.length; i++) { if (--a[i].t <= 0) { const fn = a[i].fn; a.splice(i, 1); i--; fn(); } }
  }

  function resetRun(keepFx) {
    if (TG.U && G.uq) TG.U.clear();
    G.tick = 0; G.time = 0; G.realT = 0; G.gauge = 0; G.combo = 0; G.comboT = 0; G.maxCombo = 0; G.notes = 0; G.popped = 0; G.rescued = 0; G.bossStarted = false;
    G.floor = 1; G.fogPop = 0; G.floorDone = false; G.cocoonDone = false; G.level = 1; G.xp = 0; G.xpNeed = XP0; G.pendingCards = 0; G.cardOpen = null; G.cardN = 0; G.revived = false;
    G.rerollLeft = REROLL_MAX; G.rerollN = 0; G.inReroll = false; G.reviveT = 0; if (TG.H.reviveCount) TG.H.reviveCount(null); if (G.skillOpen) closeSkills();
    G.rankMode = !!(TG.Q && TG.Q.rank) || !!(G.netRun && G.netRun.mode === 'rank') || !!(G.replay && G.replay.rank);
    G.spawnT = 1.0; G.clumpT = 4; G.echoT = 3; G.tickT = 5; G.autoCd = 0.3; G.stillT = 0; G.faceDir = 0; G.fireOn = false; G.fireDir = 0; G.shots = 0; G.aimShots = 0; G.lined = 0; G.hintT = 0; G.hurts = 0; G.guards = 0; G.testIn = null; G.endT = 0; G.clear = false; G.cheered = false; G.freeze = 0; G.hash = 0; G.hsCd = 0;
    G.gaugeLock = 0; G.hintStage = 0; G.moved = 0; G.afters.length = 0; G.inBig = false; G.inPick = -1; G.inCard = -1; G.botW = 0; G.botStuck = 0; G.botSideT = 0; G.botSideS = 1; G.botLx = 0; G.botLz = 0; G.botCocT = 0; G.machSlow = false; G.camFocusK = 0.45;
    G.autoTicks = 0; G.playTicks = 0; G.autoShots = 0; G.autoOn = false;
    G.snap = null; G.paid = null; G.loot = null; G.lootInfo = null; if (TG.LOOT) TG.LOOT.clear(); if (TG.H.lootShow) TG.H.lootShow(false);
    G.petMoveT = 0; G.petJoins = 0;
    G.lastPopT = 0; G.arrowU = null; G.arrowSaid = false; G.danceN = 0; G.dancePops = 0; G.flyN = 0; G.beamN = 0; G.paintN = 0; G.slowN = G.shrinkN = G.tileN = G.seedN = G.seedPops = G.nudgeN = G.decoN = G.cuStars = G.cuPetals = G.cuSpin = 0; G.decoWordT = null; G.slowSeq = 0; G.mirrorSeq = 0; G.bubSeq = 0; G.res = resInit(); G.r5 = res5Init(); G.mirrorN = G.mirrorChains = G.darkN = G.darkPops = G.lineN = 0; G.friendWord = null;
    G.denyT = -9; G.shelterT = 0; G.shelterPick = -1; G.covT = 0; G.biT = 0; G.biStage = 0; G.lid = null; G.countAt = null; G.lastCount = -1;
    TG.F.reset(); TG.WV.reset(); if (!keepFx) TG.FX.clear(); TG.PL.reset(); TG.PL.setRest(false); TG.C.reset(); TG.FL.reset(); TG.AS.reset();
    TG.H.hideCards(); TG.H.hideShelter(); TG.H.gruntHide(); TG.H.hintSet(null); if (TG.H.resSay) TG.H.resSay(null); if (TG.RES) TG.RES.hide();
    TG.PL.stillLv = 0; TG.PL.idleT = 0; G.result = null;
    G.hemiT = 1.35; G.camZoom = 1; G.cu = null; G.clearInfo = null; if (!G.floors) G.floors = FLOORS.map((f, i) => f && scaledFloor(f, i));
    cam.lx = cam.lz = cam.vlx = cam.vlz = cam.gx = cam.gz = cam.hold = cam.cT = cam.m = cam.mT = 0;
  }


  G.pz2Hooks = 1; G.setHeroNow = (h, a, n) => setHeroNow(h, a, n); G.startIntro = () => startIntro();
  const pzOn = () => { try { return !!(TG.PZ2 && TG.PZ2.active && TG.PZ2.active()); } catch (e) { return false; } };
  function pzCall(name, a) { const Z = TG.PZ2; if (!Z || !Z[name] || !TG.PLAZA2) return undefined; try { return Z[name](a); } catch (e) { if (Z.fail) Z.fail(e); return undefined; } }
  function toTitle() {
    resetRun();
    G.phase = 'title'; G.replay = null; if (TG.H.hideDunCard) TG.H.hideDunCard();
    G.titleSnap = 0.6;
    TG.PL.x = 0; TG.PL.z = 3.5; TG.PL.px = 0; TG.PL.pz = 3.5; TG.PL.yaw = TG.PL.tyaw = 0;
    TG.H.show(TG.H.title, true); TG.H.show(TG.H.hud, false); TG.H.show(TG.H.result, false); TG.H.show(TG.H.pause, false);
    TG.A.bgm('bgm_win', 0.6, true);
    G.paused = false;
    applyTheme(null);
    TG.H.hubRefresh(true, !!G.backFromRun); G.backFromRun = false;
    pzCall('enter');
    TG.H.sselTitleStart();
  }




  function dunOk(id) {
    const AR = TG.AR, M = TG.M; if (!AR.mapLate || !AR.mapLate[id] || !M.dunVer || G.dunPass === id) return true;
    const r = AR.maps[id]; return !!r && r.mv === M.dunVer(id) && !M.dunTry(id);
  }
  function dunGate(id, cb) {
    if (G.dunWait) return;
    const H = TG.H, M = TG.M, hold = !!G.replay && !G.replayWait; if (hold) G.replayWait = 'map';
    if (H.loadScene) H.loadScene(id); H.show(H.loading, true); H.loadProg(0.2);
    const t0 = performance.now(), lock = [H.title, H.hud, H.result].filter((e) => e && !e.inert); lock.forEach((e) => { e.inert = true; });
    const tick = setInterval(() => { const t = (performance.now() - t0) / 1000; H.loadProg(0.2 + 0.55 * (1 - Math.exp(-t / 2.2))); }, 120);
    G.dunWait = (async () => {
      let fresh = false;
      try {
        try { if (M.dunTry(id)) fresh = await M.dun(id, 8000); } catch (e) { console.warn(e); }
        clearInterval(tick); H.loadProg(0.8);
        try { const made = TG.AR.needMap(id); if (fresh && TG.F.lookRenew) TG.F.lookRenew(id); if (made || fresh) dunWarm(id); } catch (e) { console.warn(e); }
        clearInterval(tick); H.loadProg(1); await new Promise((r) => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(go); setTimeout(go, 80); });
      } finally { clearInterval(tick); lock.forEach((e) => { e.inert = false; }); H.show(H.loading, false); G.dunWait = null; if (hold && G.replayWait === 'map') G.replayWait = null; }
      G.dunPass = id; try { cb(); } finally { G.dunPass = null; }
    })();
  }

  function dunWarm(id) {
    const AR = TG.AR, R = TG.R, F = TG.F, map0 = AR.mapId, look0 = F.lookId, cam = R.camera, cp = cam.position.clone(), cq = cam.quaternion.clone(), o = F.bossObj, m0 = o.mesh.material, vis = o.group.visible;
    try {
      AR.setMap(id); F.setLook(id);
      const d = TG.DN.get(id), v = d.rule && d.rule.boss && d.rule.boss.var; if (v && o.mats[v]) o.mesh.material = o.mats[v]; o.group.visible = true;
      cam.position.set(0, 30, 34); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true);
      const mid = AR.mapId; AR.mapId = id; R.render(0); AR.mapId = mid;
    } catch (e) {   }
    o.mesh.material = m0; o.group.visible = vis; cam.position.copy(cp); cam.quaternion.copy(cq); cam.updateMatrixWorld(true);
    try { AR.setMap(map0); if (AR.setFloorLook) AR.setFloorLook(AR.floorN); F.setLook(look0 || 'pipe'); } catch (e) {   }
  }

  function showHud() {
    TG.H.show(TG.H.title, false); TG.H.show(TG.H.hud, true); TG.H.show(TG.H.result, false);
    TG.H.show(TG.H.stick, TG.isTouch); TG.H.show(TG.H.keyHint, !TG.isTouch);
  }


  function pickThenGo() { if (G.phase !== 'title' || G.dunWait || G.goWait) return; if (TG.netRun || !TG.H.dunOpen || !TG.H.dunOpen()) startIntro(); }
  TG.H.onDunGo = () => { if (G.phase !== 'title' || G.dunWait || G.goWait) return;
    if (window.GZView) GZView.request('start');
    if (G.heroWait) { G.goWait = true; TG.H.title.inert = true; TG.H.loadScene(TG.DN.get(TG.DN.sel.dun).id); TG.H.show(TG.H.loading, true); TG.H.loadProg(0.15); setTimeout(() => { if (G.goWait) TG.H.loadProg(0.5); }, 300); return; }
     if (pzOn() && TG.PZ2.zoomed()) { G.dunSure = true; pzCall('go'); if (TG.PZ2.state !== 'leave') G.dunSure = false; } else startIntro(); };
  G.pickThenGo = () => { if (G.dunSure) { G.dunSure = false; startIntro(); } else pickThenGo(); };
  function goFlush() { if (!G.goWait || G.heroWait) return; G.goWait = false; TG.H.title.inert = false; TG.H.show(TG.H.loading, false); TG.H.onDunGo(); }
  function startIntro() {
    if (G.heroWait || G.dunWait) return;
    { const id = TG.DN.get(TG.DN.sel.dun).id, ph = G.phase; if (!TG.netRun && !dunOk(id)) { dunGate(id, () => { if (G.phase === ph) startIntro(); }); return; } }
    G.dunSure = false; TG.H.show(TG.H.dunPick, false);
    pickFromHub();
    resetRun();
    showHud();
    G.phase = 'intro'; G.introT = 0; G.replay = null;
    TG.PL.root.visible = false; TG.PL.ring.visible = false;
    TG.A.stopBgm(0.4);
    const mh = TG.AR.manholeMeshes[0];
    G.lid = { mesh: mh, t: 0, y0: mh.position.y };
    G.cardHold = 0; if (TG.H.dunPre) TG.H.dunPre(DUNGEON.id);
    G.dunBanner = false;
  }

  function pickFromHub() { setDungeon(TG.DN.sel.dun, TG.DN.sel.lv); applyTheme(DUNGEON, LV); if (DUNGEON.res && TG.RES && DUNGEON.owner !== TG.heroId) TG.RES.preload(DUNGEON.owner); }

  const THEME0 = { bg: 0x9fd7f2, sky: 0xdcefff, ground: 0xd9a878, pulse: 0xff7a52 };

  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  const mixC = (hex, tint, k) => tmpA.set(hex).lerp(tmpB.set(tint), k);
  function applyTheme(d, lv) {
    const t = Object.assign({}, THEME0, (d && d.theme) || {}), R = TG.R; if (!R || !R.scene) return;
    const L = (d && TG.LEVEL_LOOK && TG.LEVEL_LOOK[lv || 1]) || TG.LEVEL_LOOK[1], k = L.mix;
    try {
      const bg = mixC(t.bg, L.bg, k).clone();
      R.scene.background.copy(bg); R.renderer.setClearColor(bg);
      R.hemi.color.copy(mixC(t.sky, L.sky, k * 0.8)).multiplyScalar(0.84); R.hemi.groundColor.copy(mixC(t.ground, L.ground, k * 0.8)).multiplyScalar(0.8);
      R.sun.color.set(L.sun); R.sun.intensity = 2.3 * L.sunK; G.sunBase = R.sun.intensity; G.sunCol = L.sun;
      if (R.scene.fog) { R.scene.fog.color.copy(bg); R.scene.fog.near = 36 - 20 * L.fog; R.scene.fog.far = L.fog < 0.01 ? 500 : 220 - 220 * L.fog; }
      if (TG.AR.setMap) TG.AR.setMap(d ? d.id : 'pipe');
      if (TG.AR.setFloorLook) TG.AR.setFloorLook(d ? (TG.AR.floorN || 0) : 0);
      if (TG.AR.floorMat) TG.AR.floorMat.color.copy(mixC(0xffffff, L.floor, k));
      if (TG.AR.pulse) TG.AR.pulse.material.color.set(t.pulse).multiplyScalar(1.3);
      if (TG.F.setLevelLook) TG.F.setLevelLook(d ? L : null);
      if (!d && TG.F.setLook) TG.F.setLook('pipe');
    } catch (e) {   }
    G.themeId = d ? d.id : null; G.lvLook = d ? L.n : 1; G.lvHemiK = d ? L.hemiK : 1;
  }

  function startPlay(skipIntro) {
    if (G.dunWait) return;
    { const rp0 = G.replay, ph = G.phase, id = TG.DN.get(rp0 ? rp0.dun || 'pipe' : TG.netRun ? TG.netRun.dun : skipIntro ? TG.DN.sel.dun : DUNGEON.id).id;
      if ((skipIntro || rp0 || TG.netRun) && !dunOk(id)) { dunGate(id, () => { if (G.replay === rp0 && G.phase === ph) startPlay(skipIntro); }); return; } }
    { const rp0 = G.replay; if (rp0) { const rh = rp0.hero || 'sefo', ra = rp0.assist || 'none'; if (rh !== TG.heroId || ra !== TG.assistId) setHeroNow(rh, ra, true); } }
    { const rp0 = G.replay; if (rp0) { setDungeon(rp0.dun || 'pipe', rp0.lv || 1); applyTheme(DUNGEON, LV); } else if (TG.netRun) { TG.DN.select(TG.netRun.dun, TG.netRun.lv); setDungeon(TG.netRun.dun, TG.netRun.lv); applyTheme(DUNGEON, LV); } else if (skipIntro) pickFromHub(); }
    G.netRun = G.replay ? null : TG.netRun || null; TG.netRun = null;
    resetRun(!skipIntro);
    { const rp0 = G.replay;

      if (rp0) { G.eq = rp0.eq && TG.K ? (() => { const o = {}; let t = 0; TG.K.EFFECTS.forEach((e) => { o[e.id] = (+rp0.eq[e.id] || 0) / 100; t += +rp0.eq[e.id] || 0; }); o.total = +(t / 100).toFixed(4); return o; })() : null; G.gear = Array.isArray(rp0.st) && TG.W ? gearOf({ power: rp0.st[0], guard: rp0.st[1], move: rp0.st[2], rate: rp0.st[3] }, rp0.gl || 1) : null; G.starAuto = 0; }
      else { G.eq = (!G.rankMode || (G.netRun && G.netRun.mode === 'rank')) && TG.K ? TG.K.bonus() : null; G.starAuto = (!G.rankMode && !G.bot && TG.W) ? TG.W.starAuto() : 0; G.gear = (!G.rankMode && TG.W) ? gearOf(TG.W.data.st, TG.W.data.lvl) : null; } }
    G.pet = null; if (TG.PET) TG.PET.begin({ G, replay: G.replay, bot: G.bot, rank: G.rankMode, net: !!G.netRun, lv: LV });
    P().guardAcc = 0;
    if (TG.C && TG.C.recalc) TG.C.recalc();
    if (TG.U) TG.U.setup();
    if (skipIntro) showHud();
    const p = P();
    p.x = p.px = 0; p.z = p.pz = 3.2; p.root.visible = true; p.ring.visible = true;
    const rp = G.replay;
    G.seed = rp ? rp.seed : G.netRun ? G.netRun.seed >>> 0 : (TG.Q.seed != null ? TG.Q.seed >>> 0 : (Math.random() * 4294967296) >>> 0);
    let first;
    if (rp) first = !!rp.first;
    else if (G.netRun && G.netRun.mode === 'rank') first = false;
    else if (TG.Q.first != null) first = TG.Q.first === '1';
    else if (TG.Q.seed != null) first = true;
    else { try { first = !localStorage.getItem('tg_slice_boss'); } catch (e) { first = true; } }
    G.firstBoss = first;
    G.tutRun = !rp && !G.bot && !tutDone();
    if (rp) TG.Q.god = !!rp.god;
    TG.simSeed(G.seed);
    G.rec = { v: REC_V, seed: G.seed, first: first ? 1 : 0, god: TG.Q.god ? 1 : 0, hero: TG.heroId, assist: TG.assistId, dun: DUNGEON.id, lv: LV, ticks: [], cards: [] }; if (G.uq && G.uq.def && G.uq.def.key) G.rec.uqk = G.uq.def.key;
    if (!rp) {
      if (G.eq && G.eq.total > 0 && TG.K) { const b = TG.K.bonusPct(), o = {}; TG.K.EFFECTS.forEach((e) => { o[e.id] = b[e.id]; }); G.rec.eq = o; }
      if (G.gear && TG.W && TG.W.data.lvl > 1) G.rec.gl = TG.W.data.lvl;
      if (G.gear && G.gear.stars > 0) G.rec.st = [G.gear.st.power, G.gear.st.guard, G.gear.st.move, G.gear.st.rate];
      if (G.rankMode) G.rec.rank = 1;
      if (G.pet && G.pet.fx) G.rec.pet = G.pet.id; }
    G.rpI = 0; G.rpN = 0; G.replayDone = false;
    TG.A.bgm(DUNGEON.music.floor || 'bgm_battle', 0.8);
    startFloor(1);
    if (G.petMsg && !G.replay) { const pm = G.petMsg; setTimeout(() => { if (isPlay() && !G.replay) SSEL(pm[0], pm[1], 2.6); }, 3000); }
    if (G.starAuto > 0 && TG.W) { const said = TG.W.autoMsg(G.starAuto); setTimeout(() => { if (isPlay() && !G.replay) SSEL('wink', said, 2.4); }, 5800); }
  }

  function updateIntro(dt) {
    G.introT += dt;
    if (!G.dunBanner && G.introT >= 0.05) {
      G.dunBanner = true;
      const say = DUNGEON.tut ? (tutDone() ? DUNGEON.again : DUNGEON.tag) : DUNGEON.tag, lvs = TG.DN.hasLevels(DUNGEON.id);
      if (TG.H.showDunCard && TG.H.showDunCard(DUNGEON, lvs ? LV + '단계 · ' + TG.LEVELS[LV].say : '', say, 1.45)) G.cardHold = 1.1;
      else { G.cardHold = 0; TG.H.showBanner(DUNGEON.name, DUNGEON.tut ? (tutDone() ? (LV > 1 ? TG.LEVELS[LV].say + ' · ' : '') + DUNGEON.again : DUNGEON.tag) : TG.LEVELS[LV].say + ' · ' + DUNGEON.tag, 'gold', 1.6); }
    }
    const t = G.introT - (G.cardHold || 0), L = G.lid;
    if (t < 0) return;

    if (t < 0.9) {
      const k = TG.dm.sin(t * 40) * 0.04 * (t > 0.3 ? 1 : 0);
      L.mesh.position.y = L.y0 + Math.max(0, k);
      if (t > 0.3 && !L.r1) { L.r1 = true; TG.A.play('sfx_bonk', { rate: 0.7, gain: 0.6 }); }
    } else {
      if (!L.flip) {
        L.flip = true; L.vy = 9; L.y = 0.02; L.rot = 0;
        TG.A.play('sfx_bonk', { rate: 0.55, gain: 0.95 }); TG.A.play('sfx_steam', { gain: 0.6 });
        TG.FX.steam(L.mesh.position.x, L.mesh.position.z); TG.FX.shake(0.3);
        TG.PL.root.visible = true; TG.PL.ring.visible = true;
        TG.PL.introLaunch(L.mesh.position.x, L.mesh.position.z, 0, 3.2, () => {
          TG.FX.shake(0.35); TG.FX.ring(0, 3.2, { r0: 0.5, r1: 3.5, dur: 0.45, color: 0xfff3d6, width: 0.2 }); TG.A.play('sfx_bonk', { rate: 1.1, gain: 0.7 });
          G.countAt = G.introT + 0.35;
        });
      }
      L.vy -= 30 * dt; L.y += L.vy * dt; L.rot += dt * 14;
      if (L.y <= 0.015) { L.y = 0.015; L.vy = Math.abs(L.vy) > 2 ? -L.vy * 0.35 : 0; L.rot = Math.round(L.rot / Math.PI) * Math.PI; }
      L.mesh.position.y = L.y; L.mesh.position.x = TG.AR.manholes[0][0] + Math.min(1.2, (t - 0.9) * 2.4); L.mesh.rotation.x = L.rot;
    }
    if (G.countAt != null) {
      const c = G.introT - G.countAt;
      if (c >= 0 && G.lastCount < 0) { G.lastCount = 0; TG.H.countShow('출발!', true); TG.A.countBeep(true); TG.PL.kick(5); }
      if (c >= 0.7) { TG.H.countHide(); G.countAt = null; G.lastCount = -1; startPlay(false); }
    }
  }


  function startFloor(n) {
    const f = FL(n);
    G.phase = 'floor'; G.floor = n; G.fogPop = 0; G.floorDone = false; G.cocoonDone = false;
    if (TG.AR.setFloorLook) TG.AR.setFloorLook(n);
    G.spawnT = 1.0; G.clumpT = 3; G.echoT = 2.5; G.tickT = 6;
    G.hemiT = 1.35; G.camZoom = 1;
    G.lastPopT = G.time; G.arrowU = null; G.arrowSaid = false;
    TG.H.hideShelter(); TG.H.gruntHide();
    const hg = n === 1 && TG.hero.guide;
    TG.H.showBanner(f.title, n === 1 && isAuto() ? (hg ? hg.auto : '가까운 안개에 소리 방울이 저절로 나가요') : hg ? hg.man : n === 1 ? '「' + TG.hero.shotName + '」 버튼을 꾹! 소리 방울이 나가요' : f.sub, '', 2.4);
    if (n === 1) SSEL(isAuto() ? 'ok' : 'wink', isAuto() ? '소리 방울은 저절로! 넌 음표만 주워~' : TG.isTouch ? '안개 온다! 「' + TG.hero.shotName + '」 꾹 눌러 봐!' : '안개 온다! 마우스 꾹 눌러 봐!', 3.2, 2.4);
    else if (n === 2) SSEL('think', '뭉치는 터지면 둘로 나뉘어! 조심~', 3.0, 2.4);
    else SSEL('wink', '메아리는 두 번 맞혀야 퐁! 할 수 있지?', 3.0, 2.4);
    if (n > 1) TG.A.countBeep(true);
    if (n > 1 && TG.RES && TG.RES.mode === 'welcome') TG.RES.hide();
    if (n === 1 && DUNGEON.res && DUNGEON.owner && DUNGEON.owner !== TG.heroId) { TG.H.resSay(DUNGEON.owner, DUNGEON.ownerName, DUNGEON.welcome || '', false, 3.8, DUNGEON.color); if (TG.RES) TG.RES.show(DUNGEON.owner, 'welcome', P()); }
  }
  G.fogLeft = function () {
    if (G.phase === 'shelter' || G.floorDone) return 0;
    return Math.max(0, 1 - G.fogPop / FL(G.floor).budget);
  };






  function res5Init() { return { tT: 0, tempo: 0, tempoN: 0, coilSeq: 0, coilN: 0, coilPops: 0, coilPulled: 0, coilSkip: 0, sunHits: 0, spT: 0, spI: 0, spN: 0, spPush: 0, echoSeq: 0, echoN: 0, echoPush: 0, echoW: [] }; }
  const lv5 = () => (TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV) : {});
  function tempoK(R) { const d = RULE.tempo, k = lv5(), ph = R.tT % d.per; return ph >= d.slowAt ? (k.slow || d.slow) : ph >= d.fastAt ? (k.fast || d.fast) : 1; }
  G.inSun = function (x, z) { const d = RULE.sun; if (!d) return false; const per = lv5().per || d.per, a = (G.r5.tT / per) * 6.2832; return TG.dm.hypot(x, z) > 1.2 && Math.abs(TG.angDiff(a, TG.dm.atan2(x, z))) < d.half; }
  function res5Sim(dt, p) {
    const R = G.r5, L = TG.F.list, FX = TG.FX, live = (u) => u.state === 'live' && u.kind !== 'cocoon' && u.kind !== 'tick';
    R.tT += dt;
    if (RULE.tempo) {
      const k = tempoK(R), st = k > 1 ? 1 : k < 1 ? -1 : 0;
      for (const u of L) if (live(u)) u.tk = k;
      if (st !== R.tempo) { R.tempo = st; if (st) { R.tempoN++; FX.text(st > 0 ? '빠르게!' : '천천히~', p.x, 3.2, p.z, 'word'); TG.A.play('sfx_bonk', { rate: st > 0 ? 2.2 : 1.2, gain: 0.3 }); } }
    }
    if (RULE.coil) for (const u of L) if (u.coilT > 0 && u.state === 'live') { u.coilT -= dt; const dx = u.coilX - u.x, dz = u.coilZ - u.z, d = TG.dm.hypot(dx, dz); if (d > 1.1) { const m = Math.min(d - 1.1, dt * 12); u.x += (dx / d) * m; u.z += (dz / d) * m; } }
    if (RULE.splash) {
      const d = RULE.splash, k = lv5(), V = TG.AR.vents2, gap = k.gap || d.gap, push = k.push || d.push;
      R.spT += dt;
      if (R.spT >= gap) {
        R.spT -= gap; const i = R.spI % 4, x = V[i][0], z = V[i][1]; R.spI++; R.spN++;
        for (const u of L) if (live(u) && u.spawnT >= 0.3 && TG.dm.ipow((u.x - x), 2) + TG.dm.ipow((u.z - z), 2) < d.r * d.r) { const ax = u.x - p.x, az = u.z - p.z, al = TG.dm.hypot(ax, az) || 1; u.vx += (ax / al) * push * 2.6; u.vz += (az / al) * push * 2.6; R.spPush++; }
        FX.ring(x, z, { r0: 0.6, r1: d.r, dur: 0.45, color: 0x9fe8ff, width: 0.26, hdr: 1.2 }); FX.ring(x, z, { wall: true, r0: 0.5, r1: 1.2, dur: 0.5, color: 0xd8fbff, h: 2.6, alpha: 0.6 });
        FX.text('촤악!', x, 3.0, z, 'word'); TG.A.play('sfx_steam', { rate: 1.6, gain: 0.4 });
      }
    }
  }
  function resCoilPop(u) {
    const R = G.r5, d = RULE.coil, k = lv5(), r = k.r || d.r, p = P(), FX = TG.FX; R.coilPops++;
    FX.text('쏙!', u.x, u.y + 1.9, u.z, 'cheer'); FX.ring(u.x, u.z, { r0: r, r1: 0.6, dur: 0.45, color: 0xff7cc0, width: 0.25, hdr: 1.25 });
    if (TG.dm.hypot(p.x - u.x, p.z - u.z) < 2.5) { R.coilSkip++; return; }
    for (const v of TG.F.list) if (v !== u && v.state === 'live' && v.kind !== 'cocoon' && v.kind !== 'tick' && TG.dm.ipow((v.x - u.x), 2) + TG.dm.ipow((v.z - u.z), 2) < r * r && TG.dm.hypot(v.x - p.x, v.z - p.z) > 1.5) { v.coilT = d.t; v.coilX = u.x; v.coilZ = u.z; v.stun = Math.max(v.stun || 0, d.t); R.coilPulled++; }
    TG.A.play('sfx_pick', { rate: 1.7, gain: 0.4 });
  }
  function echoFire(dir, lv, n) {
    if (!RULE.echo5) return TG.WV.fire(dir, lv, n);
    const R = G.r5, d = RULE.echo5, n0 = TG.WV.pending.length;
    const r = TG.WV.fire(dir, lv, n);
    R.echoSeq++;
    if (R.echoSeq % d.n === 0) {
      R.echoN++; const p = P();
      for (let i = n0; i < TG.WV.pending.length; i++) { const q = TG.WV.pending[i]; if (q.drop || q.w2) continue; if (!q.bolt) q.dmgK = (q.dmgK || 1) * d.k; R.echoW.push({ q, w: null, seen: new Set(), life: 3 }); }
      TG.FX.text('잔향!', p.x, 3.0, p.z, 'cheer'); TG.FX.ring(p.x, p.z, { r0: 0.6, r1: 3.2, dur: 0.4, color: 0xff9a4a, width: 0.24, hdr: 1.3 }); TG.A.play('sfx_pick', { rate: 0.9, gain: 0.4 });
    }
    return r;
  }
  function res5Echo(dt) {
    const R = G.r5; if (!R.echoW.length) return;
    const push = RULE.echo5.push, p = P(), byId = {};
    for (const u of TG.F.list) byId[u.id] = u;
    const shove = (u) => { if (!u || u.state !== 'live' || u.kind === 'cocoon') return; const ax = u.x - p.x, az = u.z - p.z, al = TG.dm.hypot(ax, az) || 1; u.vx += (ax / al) * push * 2.6; u.vz += (az / al) * push * 2.6; R.echoPush++; };
    R.echoW = R.echoW.filter((e) => {
      e.life -= dt; if (e.life <= 0) return false;
      if (!e.w) { if (TG.WV.pending.indexOf(e.q) >= 0) return true; e.w = (e.q.bolt ? TG.WV.bolts.find((b) => b.dir === e.q.dir && !b.done) : TG.WV.pool.find((w) => w.on && !w.done && w.dir === e.q.dir && w.t < 0.1)) || null; if (!e.w) return false; e.id = e.w.id; }
      if (e.w.id !== e.id) return false;
      for (const k of e.w.hit) if (k !== 'boss' && !e.seen.has(k)) { e.seen.add(k); shove(byId[k]); }
      return !e.w.done && (e.q.bolt ? TG.WV.bolts.indexOf(e.w) >= 0 : e.w.on);
    });
  }



  function resInit() { return { pads: [0, 1, 2].map(() => ({ t: 0, cd: 0 })), drums: [0, 0, 0, 0, 0, 0], dialN: 0, dialSlow: 0, bubN: 0, bubPops: 0, bubJumps: 0, drumN: 0, drumHits: 0 }; }
  function resSim(dt, p) {
    const R = G.res, L = TG.F.list, lvk = TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV) : {};
    if (RULE.dial && (G.phase === 'floor' || G.phase === 'boss') && !p.resting) {
      const V = TG.AR.vents2, d = RULE.dial;
      for (let i = 0; i < 3 && i < V.length; i++) {
        const q = R.pads[i]; if (q.cd > 0) { q.cd -= dt; q.t = 0; continue; }
        const on = TG.dm.ipow((p.x - V[i][0]), 2) + TG.dm.ipow((p.z - V[i][1]), 2) < 1.25 * 1.25;
        q.t = on ? q.t + dt : 0;
        if (q.t >= d.hold) {
          q.t = 0; q.cd = lvk.cd || 6; R.dialN++;
          for (const u of L) if (u.state === 'live' && u.kind !== 'cocoon' && u.kind !== 'tick' && TG.dm.ipow((u.x - V[i][0]), 2) + TG.dm.ipow((u.z - V[i][1]), 2) < d.r * d.r) { u.dialT = lvk.dur || 2; R.dialSlow++; }
          TG.FX.ring(V[i][0], V[i][1], { r0: 0.6, r1: d.r, dur: 0.5, color: 0x7ff0a8, width: 0.22, hdr: 1.2 }); TG.FX.ring(V[i][0], V[i][1], { wall: true, r0: 0.5, r1: 1.4, dur: 0.35, color: 0xe6fff0, h: 1.2, alpha: 0.6 });
          TG.FX.text('딸깍!', V[i][0], 2.6, V[i][1], 'word'); TG.A.play('sfx_bonk', { rate: 1.9, gain: 0.35 }); vib('kill');
        }
      }
    }
    for (const u of L) {
      if (u.dialT > 0) { u.dialT -= dt; u.slowK *= RULE.dial ? RULE.dial.slow : 1; }
      if (u.bubJ > 0) u.bubJ -= dt;
    }
  }
  function resBubblePop(u) {
    const R = G.res, jd = (TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV).jump : 0) || 0.8, FX = TG.FX; R.bubPops++;
    for (const v of TG.F.list) if (v !== u && v.state === 'live' && v.kind !== 'cocoon' && v.kind !== 'tick' && TG.dm.ipow((v.x - u.x), 2) + TG.dm.ipow((v.z - u.z), 2) < 3.5 * 3.5) { v.bubJ = jd; v.stun = Math.max(v.stun || 0, jd); R.bubJumps++; }
    FX.text('다 같이!', u.x, u.y + 1.9, u.z, 'cheer'); FX.ring(u.x, u.z, { r0: 0.5, r1: 3.5, dur: 0.45, color: 0xfff1b8, width: 0.25, hdr: 1.25 });
    TG.A.play('sfx_pick', { rate: 1.45, gain: 0.45 });
  }
  function resDrum(dt) {
    const R = G.res, S = TG.AR.SPOTS.speakers, d = RULE.drum, lvk = TG.RES_LV ? TG.RES_LV(DUNGEON.id, LV) : {}, k = lvk.k || d.k, FX = TG.FX;
    for (let j = 0; j < S.length && j < 6; j++) if (R.drums[j] > 0) R.drums[j] -= dt;
    const hitDrum = (j, dmg) => {
      const x = S[j][0], z = S[j][1]; R.drums[j] = lvk.cd || d.cd; R.drumN++;
      for (const u of TG.F.list) if (u.state === 'live' && u.kind !== 'cocoon' && u.spawnT >= 0.3 && TG.dm.ipow((u.x - x), 2) + TG.dm.ipow((u.z - z), 2) < d.r * d.r) { R.drumHits++; G.hitUnit(u, dmg * k, x, z, true, 0, [1.3, 1.4, 2.4]); }
      FX.ring(x, z, { r0: 0.8, r1: d.r, dur: 0.4, color: 0xb4bcff, width: 0.26, hdr: 1.3 }); FX.ring(x, z, { wall: true, r0: 0.7, r1: d.r * 0.8, dur: 0.35, color: 0xd8dcff, h: 1.6, alpha: 0.55 });
      FX.text('둥!', x, 3.0, z, 'word'); TG.A.play('sfx_bonk', { rate: 0.6, gain: 0.5 });
    };
    for (const w of TG.WV.pool) {
      if (!w.on || w.done) continue;
      for (let j = 0; j < S.length && j < 6; j++) {
        if (R.drums[j] > 0) continue;
        const dx = S[j][0] - w.x, dz = S[j][1] - w.z, dd = TG.dm.hypot(dx, dz);
        if (Math.abs(dd - w.r) > w.L.band * 0.5 + 0.9) continue;
        if (Math.abs(TG.angDiff(w.dir, TG.dm.atan2(dx, dz))) > w.L.half + TG.dm.atan2(0.9, Math.max(dd, 0.5))) continue;
        hitDrum(j, w.L.dmg * (w.dmgK || 1));
      }
    }
    for (const b of TG.WV.bolts) {
      if (b.done) continue;
      for (let j = 0; j < S.length && j < 6; j++) { if (R.drums[j] > 0) continue; if (TG.dm.ipow((b.x - S[j][0]), 2) + TG.dm.ipow((b.z - S[j][1]), 2) < 1.1 * 1.1) hitDrum(j, b.L.dmg); }
    }
  }
  function spawnPoint(minD) {
    const p = P();
    for (let i = 0; i < 20; i++) {
      let x, z;
      if (TG.sr() < 0.3) { const m = TG.AR.manholes[(TG.sr() * TG.AR.manholes.length) | 0]; x = m[0]; z = m[1]; }
      else {
        const side = (TG.sr() * 4) | 0, AR = TG.AR;
        if (side < 2) { x = TG.srr(-AR.bx + 1, AR.bx - 1); z = side ? AR.bz - 0.8 : -AR.bz + 0.8; } else { z = TG.srr(-AR.bz + 1, AR.bz - 1); x = side === 2 ? AR.bx - 0.8 : -AR.bx + 0.8; }
      }
      if (TG.dm.hypot(x - p.x, z - p.z) >= minD && !TG.AR.blocked(x, z, 0.5)) return [x, z];
    }
    return [P().x > 0 ? -16 : 16, 0];
  }
  function spawnGroup(kind, n) {
    const [x, z] = spawnPoint(kind === 'clump' ? 9 : 8);
    TG.FX.ring(x, z, { r0: 0.3, r1: 2.2, dur: 0.5, color: kind === 'echo' ? 0x9fc4ff : RULE.mirror ? 0x9ff4ff : 0xc9c2ea, width: 0.25 });
    TG.FX.popBurst(x, 0.6, z, 0.6);

    const line = RULE.line && kind !== 'clump' && n > 1, la = line ? TG.dm.atan2(P().x - x, P().z - z) : 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28, r = n > 1 ? 0.9 : 0;
      const u = line ? TG.F.spawn(kind, x - TG.dm.sin(la) * i * 1.15, z - TG.dm.cos(la) * i * 1.15) : TG.F.spawn(kind, x + TG.dm.cos(a) * r, z + TG.dm.sin(a) * r);
      if (!u) continue;
      u.spawnT = -i * 0.08;
      u.walk = TG.LOOKS && TG.LOOKS.walk ? TG.LOOKS.walk(DUNGEON.id, kind) : 'float';
      if (RULE.dark && kind === 'clump' && G.floor >= 2 && F_count('dark') < 2) { u.dark = true; G.darkN = (G.darkN || 0) + 1; }
      if (line) { u.line = true; u.spd = kind === 'bubble' ? 3.1 : u.spd; u.ph = 0; G.lineN = (G.lineN || 0) + 1; }
      if (RULE.mirror && kind === 'bubble') { G.mirrorSeq = (G.mirrorSeq || 0) + 1; if (G.mirrorSeq % RULE.mirror === 0) { u.mirror = true; G.mirrorN = (G.mirrorN || 0) + 1; } }
      if (RULE.bubble && kind === 'bubble') { G.bubSeq = (G.bubSeq || 0) + 1; if (G.bubSeq % RULE.bubble === 0) { u.bub = true; G.res.bubN++; } }
      if (RULE.coil && kind === 'bubble') { G.r5.coilSeq++; if (G.r5.coilSeq % (lv5().n || RULE.coil.n) === 0) { u.coil = true; G.r5.coilN++; } }
      if (RULE.slowpoke && kind === 'bubble') { G.slowSeq = (G.slowSeq || 0) + 1; if (G.slowSeq % RULE.slowpoke === 0) { u.slow = true; u.scale = 1.5; u.hp = u.maxHp = 3; u.spd *= 0.55; G.slowN = (G.slowN || 0) + 1; } }
    }
    if (RULE.seed && kind === 'bubble' && n >= 2 && F_count('seed') < 4) {
      const u = TG.F.spawn('bubble', x + TG.dm.cos(0.8) * 1.6, z + TG.dm.sin(0.8) * 1.6, { small: true }); if (u) { u.spawnT = -0.2; u.seed = true; u.scale = 0.7; u.spd = 2.6; G.seedN = (G.seedN || 0) + 1; }
    }
  }
  const F_count = (flag) => { let n = 0; for (const u of TG.F.list) if (u.state === 'live' && u[flag]) n++; return n; };
  function updateSpawns(dt) {
    if (G.floorDone || G.bench) return;
    const f = FL(G.floor), F = TG.F;
    const live = F.liveVal(), k = Math.min(1, G.fogPop / f.budget);
    const left = f.budget - G.fogPop - live;
    const room = left > 0 && live < f.cap;
    G.spawnT -= dt;
    if (G.spawnT <= 0) {
      G.spawnT = TG.lerp(f.iv[0], f.iv[1], k);
      if (room) {
        const n = Math.max(1, Math.min(left, f.grp[0] + ((TG.sr() * (f.grp[1] - f.grp[0] + 1)) | 0))), parts = Math.min(f.split || 1, n);
        for (let i = 0; i < parts; i++) spawnGroup('bubble', Math.floor(n / parts) + (i < n % parts ? 1 : 0));
      }
    }
    if (f.clump) { G.clumpT -= dt; if (G.clumpT <= 0) { G.clumpT = f.clump; if (room && left >= 3 && F.count('clump') < 5) spawnGroup('clump', 1); } }
    if (f.echo) { G.echoT -= dt; if (G.echoT <= 0) { G.echoT = f.echo; if (room && left >= 4 && F.count('echo') < 8) spawnGroup('echo', 2); } }
    if (f.tick) { G.tickT -= dt; if (G.tickT <= 0) { G.tickT = f.tick; if (room && left >= 6 && F.count('tick') < 8) { F.spawnTickLine(3, P().x, P().z); TG.A.tick(0.7); } } }

    if (!G.cocoonDone && k >= f.cocoonAt) {
      G.cocoonDone = true;
      for (let i = 0; i < 12; i++) {
        const x = TG.srr(-13, 13), z = TG.srr(-8, 9);
        if (TG.dm.hypot(x - P().x, z - P().z) > 6 && !TG.AR.blocked(x, z, 1.6)) { const u = F.spawn('cocoon', x, z, { slot: G.floor % 3 }); if (u) { TG.FX.popBurst(x, 1, z, 1.2); TG.FX.text('도와줘요!', x, 3.4, z, 'thanks'); } break; }
      }
    }

    if (left <= 0 && live <= 0 && G.fogPop < f.budget) { G.fogPop = f.budget; floorClear(); }
  }
  function fogGain(u) {
    if (G.phase !== 'floor' || G.floorDone || !u.val || G.bench) return;
    G.fogPop += u.val;
    if (G.fogPop >= FL(G.floor).budget) floorClear();
  }
  function floorClear() {
    if (G.floorDone) return;
    G.floorDone = true;
    TG.H.showBanner(G.floor + '층 안개 걷힘!', '', 'gold', 1.8);
    TG.A.cheer(1); TG.FX.shake(0.15);
    P().noHurt = Math.max(P().noHurt, 2.5);

    TG.F.list.forEach((u, i) => {
      if (u.state !== 'live') { if (u.kind === 'tick' && u.state === 'dance') { u.state = 'leave'; u.dieT = 0; } return; }
      if (u.kind === 'cocoon') { u.prog = 2; return; }
      if (u.kind === 'tick') { u.state = 'leave'; u.dieT = 0; return; }
      u.byBig = true;
      G.after(8 + i * 2, () => { if (u.state === 'live') { u.state = 'dying'; u.dieT = 0; } });
    });
    G.after(100, () => { if (G.phase !== 'floor') return; if (G.floor < 3) toShelter(); else startBossIntro(); });
  }


  function toShelter() {
    G.phase = 'shelter'; G.shelterT = 0; G.shelterPick = -1; G.shelterEnd = 1e9;
    G.hemiT = 1.42; G.camZoom = 0.92;
    P().noHurt = 2;
    TG.H.showShelter(REST, (i) => { G.inPick = i; });
    { const g = GRUNT_REST[G.floor] || GRUNT_REST[1]; SSEL(g[0], g[1], 9.5); }
    TG.H.showBanner('쉼터', '잠깐 쉬어 가요', 'gold', 1.6);
    TG.A.syn('shelter'); TG.A.duck(0.45, 9);
    TG.FX.ring(P().x, P().z, { r0: 0.6, r1: 5, dur: 0.7, color: 0xffe9a8, width: 0.2 });
  }
  function applyRest(i, auto) {
    const p = P(), FX = TG.FX, id = REST[i] ? REST[i].id : 'heal';
    G.shelterPick = i; G.shelterEnd = G.shelterT + 0.9;
    TG.H.markShelter(i);
    TG.A.syn('cardPick');
    if (id === 'heal') { p.hp = Math.min(p.maxHp, p.hp + REST_HEAL); FX.text(auto ? '저절로 회복!' : '소리 크기 회복!', p.x, 4.0, p.z, 'heal'); for (let k = 0; k < 8; k++) FX.emit(FX.CELL.heart, p.x + TG.fra(-1, 1), 1 + TG.fra(0, 1), p.z + TG.fra(-1, 1), { vy: TG.fra(1.5, 3), life: 0.8, size: 0.5, size1: 0.2, color: [2.2, 0.7, 0.6], rot: 0, pop: true }); }
    else if (id === 'shield') { p.shield = 1; FX.text('보호 방울!', p.x, 4.0, p.z, 'word'); FX.ring(p.x, p.z, { r0: 0.4, r1: 2.4, dur: 0.5, color: 0x8fdcff, width: 0.3 }); }
    else { TG.F.dropNotes(p.x, p.z, 8, 1.3); FX.text('음표 선물!', p.x, 4.0, p.z, 'cheer'); }
    p.glow = 0.5; p.kick(3);
  }
  function updateShelter(dt, inp) {
    G.shelterT += dt;
    if (G.shelterPick < 0) {
      if (inp.pick >= 0 && inp.pick < REST.length && G.shelterT > 0.4) applyRest(inp.pick, false);
      else if (G.shelterT >= 10) applyRest(0, true);
    } else if (G.shelterT >= G.shelterEnd) startFloor(G.floor + 1);
  }


  function startBossIntro() {
    G.phase = 'bossIntro'; G.bossStarted = true; G.biT = 0; G.biStage = 0;
    if (TG.RES && TG.RES.mode === 'welcome') TG.RES.hide();
    if (TG.AR.setFloorLook) TG.AR.setFloorLook(4);
    G.machSlow = true; G.hemiT = 1.1; G.camFocusK = kidK(0.5);
    P().noHurt = 6;
    try { TG.F.bossObj.mat.color.set(TG.hero.kid ? 0x8a85ac : 0x77729a); } catch (e) {   }
    TG.A.stopBgm(0.7); TG.A.syn('bossIn');
    TG.H.hintSet(null);
  }
  function updateBossIntro(dt) {
    G.biT += dt;
    const p = P();
    if (G.biStage === 0 && G.biT >= 0.9) {
      G.biStage = 1;
      const b = TG.F.startBoss(G.firstBoss); scaleBoss(b);
      TG.A.bgm(DUNGEON.music.boss || 'bgm_boss', 1.6); TG.A.duck(0.5, 1.6);
      G.camFocusK = kidK(0.75);
      TG.FX.ring(b.x, b.z, { r0: 11, r1: 1.5, dur: 1.5, color: 0xdcd8cc, width: 0.12, alpha: 0.4, hdr: 1.0 });
    }
    if (G.biStage >= 1 && TG.F.boss) { const b = TG.F.boss; p.tyaw = TG.dm.atan2(b.x - p.x, b.z - p.z); p.faceLock = 0.3; }
  }
  function scaleBoss(b) { b.hp = b.maxHp = Math.round(b.maxHp * LK.hp); b.spdK *= LK.boss; b.lv = LV; if (b.cfg && b.cfg.order9 && LV >= 9) b.order = b.cfg.order9; }
  G.onBossLand = function () {
    const b = TG.F.boss, FX = TG.FX;
    G.machSlow = false; G.biStage = 2;
    FX.shake(0.7); FX.hitstop(70); FX.punch(0.05); vib('bossLand');
    FX.ring(b.x, b.z, { r0: 1, r1: 10, dur: 0.6, color: 0xfff3d6, width: 0.1, hdr: 1.1, alpha: 0.7 });
    FX.ring(b.x, b.z, { r0: 1, r1: 7, dur: 0.5, color: 0xdcd8cc, width: 0.1, delay: 0.1, hdr: 1.0, alpha: 0.4 });
    FX.dust(b.x, b.z, 16, 2.4);
    const cute = !!(RULE.boss && RULE.boss.cute);
    if (cute) { FX.trauma = Math.min(FX.trauma || 0, 0.3); TG.A.play('sfx_big', { rate: 0.95, gain: 0.4 }); }
    else { TG.A.play('sfx_big', { rate: 0.6, gain: TG.hero.kid ? 0.55 : 0.9 }); if (!TG.hero.kid) TG.A.boom(); }
    TG.H.showBanner(DUNGEON.bossName || '큰 침묵 안개', DUNGEON.bossSub || '노래를 꽁꽁 숨긴 안개예요', cute ? 'gold name' : 'boss name', 2.2);
    if (cute) SSEL('smile', RULE.boss.var === 'tree' ? '큰 나무가 잠들었어요! 꽃으로 깨워 주자!' : '미러볼 구름이 삐졌어요! 물감으로 꾸며 주자!', 3.0);
    else if (RULE.boss && RULE.boss.bossSay) SSEL('surprise', RULE.boss.bossSay, 3.0);
    else SSEL('surprise', RULE.boss && RULE.boss.var === 'drill' ? '헉, 헬멧 쓴 큰 안개야! 구령에 맞춰 굴러와!' : RULE.boss && RULE.boss.var === 'dark' ? '헉, DJ 큐브가 꺼졌어! 불을 켜 주자!' : RULE.boss && RULE.boss.var === 'gym' ? '헉, 뜀틀 위에 큰 안개야! 구령 4박에 조심!' : '헉, 엄청 큰 안개야! 같이 해 보자!', 3.0);
    G.camZoom = 0.74; G.camFocusK = kidK(0.85);
    G.after(84, () => { if (G.phase === 'bossIntro') { G.phase = 'boss'; G.camZoom = 1.12; G.camFocusK = 0.45; G.hemiT = 1.35; } });
  };




  const HS = { hit: 50, hit2: 84, hit3: 100, bounce: 17, pop: 50, popBig: 84, convert: 67, boss: 50, boss2: 84, cd: 0.14, cdPop: 0.14, max: 400 };
  G.HS = HS;
  let mirrorBusy = false;
  G.hitUnit = function (u, dmg, ox, oz, quiet, level, tint) {
    if (RULE.sun && dmg < 50 && G.inSun(u.x, u.z)) { dmg *= lv5().k || RULE.sun.k; G.r5.sunHits++; }
    if (u.bubJ > 0 && dmg < 50) dmg *= 1.2;
    const big = dmg >= 50, lv = level || 0;
    const r = TG.F.damage(u, dmg, ox, oz, big);
    if (!r) return null;
    const FX = TG.FX;
    const y = u.y + (u.kind === 'clump' ? 0.8 : u.kind === 'tick' ? 0.8 : 0.1);
    if (r === 'bounce') {
      for (let i = 0; i < 3; i++) FX.emit(FX.CELL.ring, u.x, y, u.z, { life: 0.34 + i * 0.12, size: 0.5, size1: 2.4 + i * 1.3, color: [0.8, 1.4, 2.4], alpha: 0.9 });
      FX.text('통!', u.x, y + 1.6, u.z, 'echo');
      TG.A.syn('echo');
      if (G.hsCd <= 0) { FX.hitstop(HS.bounce); G.hsCd = 0.1; }
      return r;
    }
    if (!quiet) {
      if (lv >= 2) { FX.hitstop(lv === 3 ? HS.hit3 : HS.hit2); FX.shake(lv === 3 ? 0.28 : 0.18); }
      else if (G.hsCd <= 0) { FX.hitstop(HS.hit); G.hsCd = HS.cd; FX.shake(lv === 1 ? 0.1 : 0.07); }
      P().kick(1.4);
      TG.A.play('sfx_pop', { rate: 2.1 + lv * 0.15 + TG.fra(-0.08, 0.08), gain: 0.16 });
      TG.A.syn('thud', { lv });
    }
    FX.hitSeq(u.x, y, u.z, lv, tint);
    if ((!quiet || big) && r !== 'convert') vib(big ? 'hit3' : lv >= 3 ? 'hit3' : lv >= 2 ? 'hit2' : 'hit');
    if (!big && !(RULE.boss && RULE.boss.cute && G.phase === 'boss')) FX.dmg('u' + u.id, Math.round(dmg * 120), u.x, y + 1.0, u.z, lv);
    addCombo();
    if (u.slow && r === 'hit' && u.scale > 0.95) { u.scale = Math.max(0.95, u.scale - 0.25); G.shrinkN = (G.shrinkN || 0) + 1; FX.text('작아졌다!', u.x, y + 1.8, u.z, 'word'); FX.ring(u.x, u.z, { r0: 1.6, r1: 0.5, dur: 0.3, color: 0xc39bff, width: 0.2 }); }
    if (u.mirror && !mirrorBusy && RULE.mirror && dmg < 50) {
      let best = null, bd = TG.dm.ipow((RULE.mirrorR || 6), 2);
      for (const v of TG.F.list) { if (v === u || v.state !== 'live' || v.kind === 'cocoon' || v.kind === 'tick' || v.spawnT < 0.3) continue; const q = TG.dm.ipow((v.x - u.x), 2) + TG.dm.ipow((v.z - u.z), 2); if (q < bd) { bd = q; best = v; } }
      if (best) {
        mirrorBusy = true; G.mirrorChains = (G.mirrorChains || 0) + 1;
        FX.ring(u.x, u.z, { r0: 0.3, r1: 2.0, dur: 0.3, color: 0x9ff4ff, width: 0.2, hdr: 1.2 }); FX.text('튕!', u.x, y + 1.9, u.z, 'echo');
        for (let i = 0; i < 6; i++) { const k = (i + 1) / 7; FX.emit(FX.CELL.sparkle, u.x + (best.x - u.x) * k, y + 0.8, u.z + (best.z - u.z) * k, { vy: 1.5, life: 0.3, size: 0.45, size1: 0, color: [0.9, 2.3, 2.5] }); }
        try { G.hitUnit(best, dmg, u.x, u.z, true, lv, [0.9, 2.3, 2.5]); } finally { mirrorBusy = false; }
      }
    }
    if (!quiet) TG.A.hitSmall();
    if (r === 'convert') {
      FX.popBurst(u.x, 1, u.z, 1.0, [0.8, 2.2, 2.0]);
      FX.text('춤추는 째깍이!', u.x, 2.6, u.z, 'word');
      for (let i = 0; i < 6; i++) FX.emit(FX.CELL.note2, u.x, 1.2, u.z, { vx: TG.fra(-3, 3), vy: TG.fra(3, 6), vz: TG.fra(-3, 3), life: 0.9, size: 0.6, size1: 0.3, color: [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.6, 2.2, 2.0]][i % 3], grav: 6, pop: true });
      TG.A.pop(G.combo, true); TG.A.play('sfx_pick', { rate: 1.5, gain: 0.6 });
      FX.hitstop(HS.convert); FX.shake(0.18); vib('kill');
      if (!u.byBig) addGauge(8);
      G.popped++; G.lastPopT = G.time; G.arrowU = null;
      TG.F.dropNotes(u.x, u.z, 4, 1, !!u.byBig);
      fogGain(u);
    } else if (u.kind === 'clump') { FX.shake(0.05); }
    return r;
  };
  G.hitBoss = function (dmg, x, z, quiet, level) {
    const r = TG.F.damageBoss(dmg);
    if (!r) return;
    const b = TG.F.boss, FX = TG.FX;
    const lv = dmg >= 5 ? 3 : dmg >= 3 ? 2 : dmg >= 2 ? 1 : 0;
    const cute = !!b.cute, cc = cute ? (b.variant === 'tree' ? [2.3, 1.0, 1.5] : [1.6, 1.1, 2.5]) : null;
    FX.hitSeq(x, 2.4 + TG.fra(-0.5, 0.8), z, Math.min(lv, 1), cute ? cc : [1.4, 1.34, 1.22], cute ? cc : [1.2, 1.17, 1.08]);
    if (cute) { for (let i = 0; i < 3; i++) FX.emit(b.variant === 'tree' ? FX.CELL.flower : FX.CELL.sparkle, x + TG.fra(-0.6, 0.6), 2.2 + TG.fra(0, 1.2), z + TG.fra(-0.6, 0.6), { vy: TG.fra(1, 2.5), life: 0.5, size: 0.5, size1: 0.1, color: cc, rot: 0, vrot: 4, pop: true }); G.decoN = (G.decoN || 0) + 1;
      if (G.decoWordT == null || G.time - G.decoWordT >= 0.5) { G.decoWordT = G.time; FX.text(RULE.boss.word || '톡!', b.x, 4.6 * b.scale + 0.6 + (b.floatY || 0), b.z, 'word'); } }
    else FX.dmg('boss', Math.round(dmg * 120), b.x, 4.6 * b.scale + 0.6, b.z, lv);
    addCombo();
    if (!quiet && r !== 'phase' && r !== 'dead') vib(lv >= 2 ? 'hit2' : 'hit');
    if (!quiet) { TG.A.hitSmall(); TG.A.syn('thud', { lv: Math.min(lv, 2) }); if (G.hsCd <= 0) { FX.hitstop(lv >= 2 ? HS.boss2 : HS.boss); G.hsCd = HS.cd; P().kick(1.4); FX.shake(lv >= 2 ? 0.16 : 0.08); } }
    if (r === 'phase') {
      FX.hitstop(100); FX.shake(0.55); FX.punch(0.06); TG.R.bloomPulse = 0.12; vib('bossPhase');
      FX.popBurst(b.x, 2.5, b.z, 2.0, [1.3, 1.26, 1.16]); FX.ring(b.x, b.z, { r0: 1, r1: 8, dur: 0.5, color: 0xfff3d6, width: 0.1, alpha: 0.7, hdr: 1.1 });
      if (cute) { FX.text(b.variant === 'tree' ? '꽃이 피었어요!' : '보라로 물들었어요!', b.x, 5 + (b.floatY || 0), b.z, 'cheer'); SSEL('cheer', b.variant === 'tree' ? '나무가 꿈틀! 조금 더 꾸며 주자!' : '구름이 살짝 웃었어! 더 꾸며 주자!', 2.4); }
      else { FX.text('작아졌어요!', b.x, 5, b.z, 'word'); SSEL('cheer', '작아졌다! 그대로 계속 가!', 2.4); }
      TG.A.syn('bossPhase'); TG.A.pop(0, true);
      TG.F.dropNotes(b.x, b.z, 8, 1.6);
    } else if (r === 'dead') {

      if (cute) { FX.hitstop(120); FX.shake(0.2); TG.H.showBanner(RULE.boss.friendWord || '친구가 됐어요!', RULE.boss.friendSub || '', 'gold', 1.6); G.friendWord = RULE.boss.friendWord || '친구가 됐어요!'; } else { FX.hitstop(400); FX.shake(0.5); }
      TG.A.duck(0.2, 2.2); TG.A.stopBgm(0.5); vib('bossLast');
      P().noHurt = 9;
    }
  };


  G.onPop = function (u) {
    const FX = TG.FX, big = u.kind === 'clump';
    const y = u.y + (big ? 0.7 : 0.1);
    FX.popBurst(u.x, y, u.z, big ? 1.8 : 1, u.kind === 'echo' ? [0.8, 1.2, 2.0] : null);
    for (let i = 0; i < (big ? 4 : 2); i++) FX.emit(i % 2 ? FX.CELL.note : FX.CELL.note2, u.x, y + 0.3, u.z, { vx: TG.fra(-2.5, 2.5), vy: TG.fra(4, 6.5), vz: TG.fra(-2.5, 2.5), life: 0.8, size: 0.55, size1: 0.3, color: [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.7, 1.9, 2.4]][(TG.fr() * 3) | 0], grav: 9, pop: true, vrot: TG.fra(-3, 3), rot: 0 });
    TG.A.pop(G.combo, big);
    vib(big ? 'killBig' : 'kill');
    if (big) { FX.hitstop(HS.popBig); FX.shake(0.22); FX.punch(0.025); FX.text('퐁!', u.x, y + 1.6, u.z, 'pop'); }
    else if (u.byBig && G.combo > 0 && G.combo % 10 === 0) FX.text('퐁!', u.x, y + 1.2, u.z, 'pop');
    G.popped++;
    if (u.seed) { G.seedPops = (G.seedPops || 0) + 1; FX.text('열매 익었다!', u.x, y + 1.7, u.z, 'cheer'); for (let i = 0; i < 5; i++) FX.emit(FX.CELL.heart, u.x, y + 0.4, u.z, { vx: TG.fra(-2, 2), vy: TG.fra(3, 5.5), vz: TG.fra(-2, 2), life: 0.8, size: 0.5, size1: 0.2, color: [2.4, 0.7, 0.8], grav: 7, rot: 0, pop: true }); TG.FL.add(u.x, u.z, false); TG.A.play('sfx_pick', { rate: 1.6, gain: 0.5 }); }
    if (u.bub && RULE.bubble) resBubblePop(u);
    if (u.coil && RULE.coil) resCoilPop(u);
    if (u.dark) { G.darkPops = (G.darkPops || 0) + 1; FX.text('불 켜졌다!', u.x, y + 1.9, u.z, 'cheer'); FX.ring(u.x, u.z, { r0: 0.5, r1: 6, dur: 0.6, color: 0x9ff4ff, width: 0.25, hdr: 1.3, alpha: 0.8 }); TG.R.bloomPulse = Math.max(TG.R.bloomPulse || 0, 0.3); TG.A.play('sfx_pick', { rate: 1.3, gain: 0.5 }); }
    if (!u.byBig && !big && G.hsCd <= 0) { FX.hitstop(HS.pop); G.hsCd = HS.cdPop; }
    if (!u.byBig) addGauge(big ? 8 : u.kind === 'echo' ? 6 : 4);
    G.lastPopT = G.time; G.arrowU = null;
    TG.F.dropNotes(u.x, u.z, big ? 3 : u.kind === 'echo' ? 2 : 1, 1, !!u.byBig);
    if (big) {
      const a = TG.sr() * 6.283;
      for (let i = 0; i < 2; i++) {
        const b = a + i * Math.PI;
        const v = TG.F.spawn('bubble', u.x + TG.dm.cos(b) * 0.7, u.z + TG.dm.sin(b) * 0.7, { vx: TG.dm.cos(b) * 7, vz: TG.dm.sin(b) * 7, small: true });
        if (v) { v.spawnT = 0.25; v.y = 0.8; v.byBig = u.byBig; if (G.floorDone) G.after(20, () => { if (v.state === 'live') { v.byBig = true; v.state = 'dying'; v.dieT = 0; } }); }
      }
    }
    fogGain(u);
  };

  G.onHurt = function (src, res) {
    const FX = TG.FX, p = P();
    { const k = src && src.kind ? src.kind : src === TG.F.boss ? 'boss' : '?'; (G.hurtBy || (G.hurtBy = {}))[k] = (G.hurtBy[k] || 0) + 1; }
    if (res === 'coat') return;
    if (res === 'shield') {
      TG.A.syn('shield'); FX.shake(0.12); vib('shield');
      FX.text('보호 방울 톡!', p.x, 3.6, p.z, 'word');
      FX.ring(p.x, p.z, { r0: 0.6, r1: 3, dur: 0.4, color: 0x8fdcff, width: 0.3 });
      return;
    }
    if (res === 'guard') {
      TG.A.syn('shield'); FX.shake(0.1); vib('shield');
      FX.text('보호!', p.x, 3.6, p.z, 'word');
      FX.ring(p.x, p.z, { r0: 0.6, r1: 2.6, dur: 0.35, color: 0xffd23f, width: 0.28 });
      G.guards = (G.guards | 0) + 1;
      return;
    }
    TG.A.syn('boing'); TG.A.play('sfx_bonk', { gain: 0.45, rate: TG.fra(0.95, 1.1) });
    FX.shake(0.32); FX.hitstop(50); vib(p.hp <= 0 ? 'covered' : 'hurt');
    FX.text('뽀잉!', p.x, 3.6, p.z, 'boing');
    for (let i = 0; i < 5; i++) FX.emit(FX.CELL.star, p.x, 1.6, p.z, { vx: TG.fra(-3, 3), vy: TG.fra(2, 5), vz: TG.fra(-3, 3), life: 0.45, size: 0.4, size1: 0.1, color: [2.2, 2.2, 2.2], grav: 8, pop: true });
    G.combo = 0; G.hurts++;
    if (p.hp <= 0 && TG.C.tryRevive && TG.C.tryRevive(p)) {
      G.revived = true; G.reviveT = TG.C.NUM.reviveDown; G.pendingCards = Math.max(0, G.pendingCards); G.fireOn = false;
      p.setRest(true); p.noHurt = Math.max(p.noHurt, 0.2); p.inv = Math.max(p.inv, 0.2);
      TG.H.reviveCount(Math.ceil(G.reviveT)); SSEL('surprise', '앗! 잠깐만, 다시 일어날게!', 2.4);
      TG.A.syn('covered'); TG.A.duck(0.3, 1.2);
      for (let i = 0; i < 10; i++) FX.emit(FX.CELL.sparkle, p.x + TG.fra(-1, 1), 0.4 + TG.fra(0, 1.2), p.z + TG.fra(-1, 1), { vy: TG.fra(1, 3), life: 0.6, size: 0.4, size1: 0, color: [1.4, 2.5, 1.0] });
      return;
    }
    if (p.hp <= 0) toCovered();
    else if (p.hp === 1 && p.maxHp > 1) { SSEL('surprise', '앗, 한 칸 남았어! 조심조심~', 2.4); if (TG.PET) TG.PET.onHp1(); }
  };
  G.onPick = function (n) {
    const nk = TG.C && TG.C.noteK ? TG.C.noteK() : 1;
    G.notes += nk; if (nk > 1) TG.C.noteX2N++;
    TG.A.pick();
    TG.FX.emit(TG.FX.CELL.glow, n.x, n.y, n.z, { life: 0.15, size: 0.8 * nk, size1: 1.4 * nk, color: nk > 1 ? [2.4, 2.0, 0.5] : [2.0, 1.7, 0.6], alpha: 0.45 });
    if (!n.noGauge) addGauge(1.5 * nk);

    G.xp += nk;
    if (G.xp >= G.xpNeed) { G.xp -= G.xpNeed; G.level++; G.xpNeed = XP0 + XP_STEP * (G.level - 1); G.pendingCards++; }
  };

  G.onRescue = function (u) {
    const FX = TG.FX;
    G.rescued++;
    FX.popBurst(u.x, 1.2, u.z, 2.0); FX.shake(0.1); vib('rescue');
    FX.ring(u.x, u.z, { r0: 0.5, r1: 4, dur: 0.5, color: 0xffe07a, width: 0.25 });
    for (let i = 0; i < 10; i++) FX.emit(i % 2 ? FX.CELL.heart : FX.CELL.sparkle, u.x + TG.fra(-0.8, 0.8), 1.4, u.z + TG.fra(-0.8, 0.8), { vx: TG.fra(-2, 2), vy: TG.fra(2, 5), vz: TG.fra(-2, 2), life: 0.9, size: 0.5, size1: 0.15, color: i % 2 ? [2.3, 0.8, 0.9] : [2.4, 2.1, 1.0], grav: 4, rot: 0, pop: true });
    FX.text('고마워요!', u.x, 3.6, u.z, 'thanks');
    TG.A.syn('rescue');
    TG.F.dropNotes(u.x, u.z, 6, 1.3);
  };
  G.bossName = () => DUNGEON.bossName || '큰 침묵 안개';
  G.onNudge = function (b) { G.nudgeN = (G.nudgeN || 0) + 1; };
  G.onBossPop = function (b) {
    const FX = TG.FX;
    if (b.friend) {
      const tree = b.variant === 'tree', cfg = RULE.boss || {};
      FX.hitstop(60); FX.shake(0.25); TG.R.bloomPulse = 0.5; vib('bossPhase'); G.friendN = (G.friendN || 0) + 1;
      TG.A.play('sfx_big', { gain: 0.5, rate: 1.25 }); TG.A.syn('rescue'); TG.A.play('sfx_pick', { rate: 1.4, gain: 0.8 });
      SSEL('cheer', tree ? '열매가 전부 익었다! 고마워, 큰 나무!' : '미러볼 구름이 웃었다! 댄스홀 반짝!', 3.0);
      const by = 2.4 + (b.floatY || 0);
      for (let i = 0; i < 3; i++) FX.ring(b.x, b.z, { r0: 1, r1: 12 + i * 3, dur: 0.8 + i * 0.15, color: tree ? [0xff9ccb, 0xffe36b, 0xcdebb0][i] : [0xc39bff, 0xffffff, 0xff9ccb][i], width: 0.14, delay: i * 0.12 });
      if (tree) { for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283 + TG.fr() * 0.3, r = TG.fra(1.5, 4.2); FX.emit(i % 2 ? FX.CELL.heart : FX.CELL.flower, b.x + TG.dm.cos(a) * r, by + TG.fra(0.5, 3.2), b.z + TG.dm.sin(a) * r, { vx: TG.dm.cos(a) * 1.2, vy: TG.fra(-0.5, 1.5), vz: TG.dm.sin(a) * 1.2, life: TG.fra(1.4, 2.2), size: TG.fra(0.6, 0.9), size1: 0.5, color: i % 2 ? [2.4, 0.7, 0.8] : [2.3, 1.2, 1.6], grav: 1.5, drag: 0.8, vrot: TG.fra(-2, 2), rot: 0, pop: true }); } }
      else { for (let i = 0; i < 60; i++) { const a = TG.fr() * 6.283, r = TG.fra(0.5, 6); FX.emit(i % 3 ? FX.CELL.sparkle : FX.CELL.star, b.x + TG.dm.cos(a) * r, by + TG.fra(-1, 3), b.z + TG.dm.sin(a) * r, { vy: TG.fra(0.5, 2.5), life: TG.fra(0.8, 1.6), size: 0.6, size1: 0, color: i % 2 ? [2.4, 2.3, 2.5] : [1.9, 1.3, 2.7], rot: 0, vrot: 5 }); } }
      TG.F.list.forEach((u, i) => { if (u.kind === 'tick') { if (u.state === 'live') { u.state = 'dance'; u.danceT = 0; } return; } if (u.state === 'live' && u.kind !== 'cocoon') { u.byBig = true; G.after(6 + i * 2, () => { if (u.state === 'live') { u.state = 'dying'; u.dieT = 0; } }); } });
      TG.F.zone.on = false;
      endBoss(b);
      try { localStorage.setItem('tg_slice_boss', '1'); } catch (e) {   }
      return;
    }
    FX.hitstop(130); FX.shake(0.9); FX.punch(0.09); TG.R.bloomPulse = 0.4; vib('bossPop');
    TG.A.play('sfx_bossend', { gain: 1 }); TG.A.boom();
    FX.popBurst(b.x, 2.4, b.z, 4);
    for (let i = 0; i < 3; i++) FX.ring(b.x, b.z, { r0: 1, r1: 16 + i * 4, dur: 0.9 + i * 0.15, color: [0xffd966, 0xff8a5b, 0xffffff][i], width: 0.16, delay: i * 0.12 });
    FX.ring(b.x, b.z, { wall: true, r0: 2, r1: 14, dur: 0.8, color: 0xffd966, h: 2.2, alpha: 0.5, hdr: 1 });

    const cols = [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.7, 1.9, 2.4], [1.9, 0.8, 2.2], [0.8, 2.2, 0.9]];
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 6.283 + TG.fr() * 0.2, sp = TG.fra(7, 15);
      FX.emit([FX.CELL.note, FX.CELL.note2, FX.CELL.flower][i % 3], b.x, 2.5, b.z, { vx: TG.dm.cos(a) * sp, vy: TG.fra(6, 12), vz: TG.dm.sin(a) * sp, life: TG.fra(1.6, 2.4), size: TG.fra(0.7, 1.1), size1: 0.5, color: cols[i % 5], grav: 5, drag: 0.4, vrot: TG.fra(-3, 3), rot: 0, pop: true });
    }
    for (let i = 0; i < 40; i++) FX.emit(FX.CELL.sparkle, b.x + TG.fra(-3, 3), TG.fra(1, 4), b.z + TG.fra(-3, 3), { vy: TG.fra(1, 4), life: TG.fra(0.6, 1.2), size: 0.6, size1: 0, color: [2.4, 2.2, 1.4] });

    TG.F.list.forEach((u, i) => {
      if (u.kind === 'tick') { if (u.state === 'live') { u.state = 'dance'; u.danceT = 0; } return; }
      if (u.state === 'live' && u.kind !== 'cocoon') { u.byBig = true; G.after(6 + i * 2, () => { if (u.state === 'live') { u.state = 'dying'; u.dieT = 0; } }); }
    });
    TG.F.zone.on = false;
    endBoss(b);
    try { localStorage.setItem('tg_slice_boss', '1'); } catch (e) {   }
  };






  const NO_LOOT = new URLSearchParams(location.search).get('loot') === '0';
  function endBoss(b) {
    G.clear = true; G.endT = 0; G.hemiT = 1.5;
    G.snap = { time: G.time, tick: G.tick, hash: G.hash, notes: G.notes, popped: G.popped, combo: G.maxCombo, level: G.level, hurts: G.hurts, cards: G.cardN, rescued: G.rescued, floor: G.floor };
    const pay = payClear();
    const pg = G.paid && G.paid.gear && G.paid.gear.pet && TG.PET ? G.paid.gear.pet : null, pv = pg ? TG.PET.vis.pos() : null;
    if (pay && TG.LOOT && !NO_LOOT && TG.LOOT.spawn(pay, b.x, b.z, pg ? { obj: pg, x: pv.x, z: pv.z, y: pv.y, col: TG.PET.INFO[G.paid.gear.petId] ? TG.PET.INFO[G.paid.gear.petId].col : null } : null) > 0) { startLoot(); return; }
    TG.F.dropNotes(b.x, b.z, 16, 2, true);
    G.phase = 'bossEnd';
    startCloseup();
  }

  function payClear() {
    G.paid = null;
    if (G.replay || G.bot || G.tutRun || G.rankMode || !TG.DN.hasLevels(DUNGEON.id)) return null;
    const net = G.netRun && TG.net && TG.net.active() ? G.netRun : null;
    if (net) {
      if (!TG.W || !TG.LOOT) return null;
      return TG.LOOT.fromPayout(TG.W.payout({ lv: LV, dun: DUNGEON.id, box: false }, true));
    }
    const ci = TG.DN.markClear(DUNGEON.id, LV); G.clearInfo = ci;
    const stamp = { first: ci.first, next: ci.next, nextName: ci.next ? TG.LEVELS[ci.next].name : null, box: ci.boxNew ? TG.LEVELS[LV].box : null, gear: TG.LEVELS[LV].gear };
    const gear = TG.W ? TG.W.payout({ lv: LV, dun: DUNGEON.id, box: ci.boxNew, pet: TG.PET ? TG.PET.endTag() : null }) : null;
    const card = TG.K ? TG.K.award({ dun: DUNGEON.id, lv: LV, box: ci.boxNew && !!TG.LEVELS[LV].boxCard, dupGear: TG.PET ? TG.PET.dupTag() : false }) : null;
    G.paid = { stamp, gear, card };
    return gear && TG.LOOT ? TG.LOOT.fromPayout(gear) : null;
  }
  function startLoot() {
    const L = TG.LOOT;
    G.phase = 'loot'; G.loot = { t: 0, r0: performance.now(), vac: false, tap: false, sndT: 0, n0: L.list.length, total: L.total, why: null };
    G.after(14, () => { TG.FX.trauma = 0; });
    if (DUNGEON.music.end) G.after(12, () => { if (G.phase === 'loot' || G.cu) TG.A.play(DUNGEON.music.end, { gain: 0.8 }); });
    else G.after(12, () => { if (G.phase === 'loot' || G.cu) TG.A.bgm('bgm_win', 0.25, false); });
    vib('rescue');
    SSEL('cheer', '톱니가 쏟아졌어! 주워 봐~ 안 주워도 다 네 거야!', 3.4);
    if (TG.H.lootShow) TG.H.lootShow(true, 0, L.total, false, lootPet());
  }
  const lootPet = () => { const L = TG.LOOT; return L && L.petTotal > 0 && G.pet && TG.PET ? { got: L.petGot, total: L.petTotal, name: TG.PET.INFO[G.pet.id].name, col: L.petCol } : null; };
  G.lootTap = function () { if (G.phase === 'loot' && G.loot) G.loot.tap = true; };
  G.lootClock = () => performance.now();
  function updateLoot(dt) {
    const c = G.loot, L = TG.LOOT, p = P(); if (!c) return;
    c.t += dt; p.noHurt = 9;
    const real = (G.lootClock() - c.r0) / 1000;
    if (!c.vac && (c.tap || c.t >= L.DUR || real >= L.REAL)) { c.vac = true; c.vacT = c.t; c.vacReal = real; c.why = c.tap ? 'tap' : c.t >= L.DUR ? 'game' : 'real'; }
    let got = L.sim(dt, p.x, p.z, c.vac);
    if (c.vac && L.list.length && real >= L.REAL + 1) { got = got.concat(L.list.slice()); for (const n of L.list) { L.got += n.v; if (n.pet) L.petGot += n.v; L.gotV[n.g] = (L.gotV[n.g] || 0) + n.v; } L.list.length = 0; }
    if (got.length) {
      for (const n of got) for (let i = 0; i < (n.v > 1 ? 6 : 3); i++) TG.FX.emit(TG.FX.CELL.sparkle, p.x + TG.fra(-0.4, 0.4), 1.2 + TG.fra(0, 0.8), p.z + TG.fra(-0.4, 0.4), { vy: TG.fra(1, 3), life: 0.4, size: 0.4, size1: 0, color: [2.4, 2.0, 0.7] });
      if (c.sndT <= 0) { TG.A.play('sfx_pick', { rate: 1.2 + Math.min(0.6, (L.got / Math.max(1, L.total)) * 0.6), gain: 0.55 }); c.sndT = 0.12; }
      if (TG.H.lootShow) TG.H.lootShow(true, L.got, L.total, false, lootPet());
    }
    c.sndT -= dt;
    if (!L.list.length) {
      const lp = lootPet();
      G.lootInfo = { t: +c.t.toFixed(3), real: +real.toFixed(3), why: c.why || 'all', vacT: c.vacT == null ? null : +c.vacT.toFixed(3), vacReal: c.vacReal == null ? null : +c.vacReal.toFixed(3), pieces: c.n0, total: c.total, got: L.got, petGot: L.petGot, petTotal: L.petTotal };
      G.loot = null; L.clear();
      if (TG.H.lootShow) TG.H.lootShow(true, G.lootInfo.got, G.lootInfo.total, true, lp);
      G.phase = 'bossEnd'; G.endT = 0;
      startCloseup(CU_DUR.pose, true);
    }
  }


  function startCloseup(durOv, afterLoot) {
    const home = DUNGEON.owner === TG.heroId;
    G.cu = { t: 0, dur: durOv || (G.rankMode ? CU_DUR.rank : CU_DUR.normal), skip: false, steps: CHEER[TG.heroId] || CHEER.def, done: 0, home, yaw: 0.35, loot: !!afterLoot };
    G.after(14, () => { TG.FX.trauma = 0; });
    if (afterLoot) {   }
    else if (DUNGEON.music.end) G.after(12, () => { if (G.cu) TG.A.play(DUNGEON.music.end, { gain: 0.8 }); });
    else G.after(12, () => { if (G.cu) TG.A.bgm('bgm_win', 0.25, false); });
    if (home) SSEL('cheer', (DUNGEON.owner === 'sseni' || DUNGEON.owner === 'berri' ? '꼬마 쎌도 ' : '쎌도 ') + '같이 춤! 야호!', G.cu.dur + 0.3);
    else SSEL('cheer', DUNGEON.owner ? DUNGEON.ownerName + ' 던전 친구들이 손을 흔들어!' : '해냈다! 너 최고야!', G.cu.dur + 0.3);
    if (DUNGEON.res && DUNGEON.owner && !home) { TG.H.resSay(DUNGEON.owner, DUNGEON.ownerName, DUNGEON.cheer || '', true, G.cu.dur + 0.6, DUNGEON.color); if (TG.RES) TG.RES.show(DUNGEON.owner, 'cheer', P()); }
    document.body.classList.add('closeup'); TG.H.cuSkip(true);
    P().cuPose = null;
  }
  function closeupStep(name) {
    const p = P(), FX = TG.FX;
    if (name === 'cheer') { p.act.cheer.reset(); p.act.cheer.setEffectiveWeight(1); p.act.cheer.fadeIn(0.08); p.act.cheer.play(); p.cheerT = 0; p.cheerOut = false; TG.H.say('야호!', (G.cu ? G.cu.dur : 3) + 0.2); confetti(p, 14); }
    else if (name === 'jump') { p.bigJump(() => { FX.ring(p.x, p.z, { r0: 0.4, r1: 2.6, dur: 0.4, color: 0xfff3d6, width: 0.16 }); FX.dust(p.x, p.z, 8, 1.0); TG.A.play('sfx_bonk', { rate: 1.2, gain: 0.5 }); confetti(p, 8); }); }
    else if (name === 'pose') { p.cuPose = null; idleHold(p, false); if (!p.playSpecial('victory')) { p.act.cheer.reset(); p.act.cheer.setEffectiveWeight(1); p.act.cheer.play(); p.cheerT = 0; } TG.R.bloomPulse = 0.25; confetti(p, 10); }

    else if (name === 'helmet') { idleHold(p, true); p.cuPose = { name: 'helmet', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.22 }; TG.H.say('헬멧 고쳐 쓰고…', 0.9); }
    else if (name === 'salute') { idleHold(p, true); p.cuPose = { name: 'salute', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.4 }; TG.H.say('경례!', (G.cu ? G.cu.dur : 3) * 0.4 + 0.2); confetti(p, 12); TG.A.play('sfx_bonk', { rate: 1.6, gain: 0.3 }); }
    else if (name === 'thumb') { idleHold(p, true); p.cuPose = { name: 'thumb', t: 0, dur: 9 }; TG.H.say('엄지 척!', (G.cu ? G.cu.dur : 3) * 0.25 + 0.2); TG.R.bloomPulse = 0.25; confetti(p, 10); }
    else if (name === 'star') { if (p.face) p.face('stareyes', (G.cu ? G.cu.dur : 3) + 0.5); if (p.faceFlash) p.faceFlash(1.2); TG.R.bloomPulse = 0.3; }
    else if (name === 'dj') { idleHold(p, true); p.cuPose = { name: 'dj', t: 0, dur: 9 }; TG.H.say('DJ 모쉬!', (G.cu ? G.cu.dur : 3) * 0.74 + 0.2); confetti(p, 14); }

    else if (name === 'spin') { if (G.cu) G.cu.spin = { t: 0, dur: Math.max(0.4, G.cu.dur * 0.28) }; TG.H.say('빙글~', (G.cu ? G.cu.dur : 3) * 0.3 + 0.1); for (let i = 0; i < 10; i++) FX.emit(FX.CELL.star, p.x + TG.fra(-1, 1), 1.2 + TG.fra(0, 1.5), p.z + TG.fra(-1, 1), { vy: TG.fra(1.5, 3), life: 0.6, size: 0.45, size1: 0.1, color: [1.8, 1.2, 2.6], rot: 0, vrot: 5, pop: true }); }
    else if (name === 'starhand') { idleHold(p, true); p.cuPose = { name: 'starhand', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.42 }; TG.H.say('별빛 톡톡!', (G.cu ? G.cu.dur : 3) * 0.42 + 0.2); G.cuStarT = 0; }
    else if (name === 'vee') { idleHold(p, true); p.cuPose = { name: 'vee', t: 0, dur: 9 }; TG.H.say('브이!', (G.cu ? G.cu.dur : 3) * 0.28 + 0.6); TG.R.bloomPulse = 0.25; confetti(p, 12); }
    else if (name === 'shake') { idleHold(p, true); p.cuPose = { name: 'shake', t: 0, dur: (G.cu ? G.cu.dur : 3) * 0.4 }; TG.H.say('샤카샤카!', (G.cu ? G.cu.dur : 3) * 0.4 + 0.6); confetti(p, 10); }
    else if (name === 'petals') { p.cuPose = null; idleHold(p, false); if (!p.playSpecial('victory')) { p.act.cheer.reset(); p.act.cheer.setEffectiveWeight(1); p.act.cheer.play(); p.cheerT = 0; } TG.H.say('꽃잎 날려라~', (G.cu ? G.cu.dur : 3) * 0.32 + 0.6); TG.R.bloomPulse = 0.25;
      for (let i = 0; i < 26; i++) { FX.emit(i % 3 ? FX.CELL.flower : FX.CELL.heart, p.x + TG.fra(-2.2, 2.2), 3.2 + TG.fra(0, 2.4), p.z + TG.fra(-1.5, 1.5), { vx: TG.fra(-0.8, 0.8), vy: TG.fra(-1.2, -0.3), vz: TG.fra(-0.5, 0.5), life: TG.fra(1.2, 2.0), size: TG.fra(0.5, 0.8), size1: 0.3, color: [[2.3, 1.0, 1.5], [2.4, 1.6, 1.9], [2.0, 1.2, 2.2]][i % 3], grav: 0.6, drag: 1.5, vrot: TG.fra(-3, 3), rot: TG.fra(-0.5, 0.5), pop: true }); G.cuPetals = (G.cuPetals || 0) + 1; } }
  }

  function idleHold(p, on) { const a = p.act && p.act.idle; if (!a) return; if (on) { a.time = 0; a.paused = true; } else a.paused = false; }
  G.idleHold = idleHold;
  G.pressStar = function () { if (isPlay() && !G.paused && !G.cardOpen && !G.bot) G.inStar = true; };
  G.skipStar = function () { if (G.uq && G.uq.act && !G.uq.act.fired) G.inSkipStar = true; };
  function confetti(p, n) { const FX = TG.FX, cols = [[2.4, 0.6, 0.5], [2.4, 2.0, 0.6], [0.7, 1.9, 2.4], [1.9, 0.8, 2.2]]; for (let i = 0; i < n; i++) FX.emit([FX.CELL.note, FX.CELL.note2, FX.CELL.sparkle][i % 3], p.x + TG.fra(-1.2, 1.2), 1.2 + TG.fra(0, 2.2), p.z + TG.fra(-1.2, 1.2), { vy: TG.fra(2, 4), life: TG.fra(0.6, 1.1), size: 0.5, size1: 0.2, color: cols[i % 4], rot: 0, vrot: TG.fra(-3, 3), pop: true }); }
  function updateCloseup(dt) {
    const c = G.cu, p = P(); if (!c) return;
    c.t += dt; p.noHurt = 9;
    if (c.spin) {
      c.spin.t += dt; const k = Math.min(1, c.spin.t / c.spin.dur), e = k * k * (3 - 2 * k); c.yaw = 0.35 + 6.2832 * e; p.yaw = c.yaw; G.cuSpin = e;
      if (k >= 1) { c.spin = null; c.yaw = 0.35; p.yaw = 0.35; }
    }
    p.tyaw = c.yaw; p.faceLock = 0.3;
    if (p.cuPose && p.cuPose.name === 'starhand') { G.cuStarT = (G.cuStarT || 0) + dt; if (G.cuStarT >= 0.09) { G.cuStarT = 0; G.cuStars = (G.cuStars || 0) + 1; const hx = p.x + TG.dm.sin(p.yaw) * 0.55 + TG.dm.cos(p.yaw) * 0.45, hz = p.z + TG.dm.cos(p.yaw) * 0.55 - TG.dm.sin(p.yaw) * 0.45; TG.FX.emit(TG.FX.CELL.star, hx, 1.75 + TG.fra(-0.1, 0.1), hz, { vx: TG.fra(-1.2, 1.2), vy: TG.fra(1.2, 2.6), vz: TG.fra(-0.6, 0.6), life: 0.55, size: 0.42, size1: 0.05, color: [1.9, 1.3, 2.7], rot: 0, vrot: 6, pop: true }); } }
    while (c.done < c.steps.length && c.steps[c.done][0] * c.dur <= c.t) { closeupStep(c.steps[c.done][1]); c.done++; }
    if (p.cuPose) { p.cuPose.t += dt; if (p.cuPose.t >= p.cuPose.dur) { p.cuPose = null; idleHold(p, false); } }
    if (c.skip || c.t >= c.dur + 0.25) { endCloseup(); finish(true); }
  }
  function endCloseup() { G.cu = null; P().cuPose = null; idleHold(P(), false); document.body.classList.remove('closeup'); TG.H.cuSkip(false); if (TG.RES) TG.RES.hide(); }
  G.skipCloseup = function () { if (G.cu) G.cu.skip = true; };

  function addCombo() {
    G.combo++; G.comboT = 1.2; if (G.combo > G.maxCombo) G.maxCombo = G.combo;
    const ms = { 10: ['좋아요!', 0], 25: ['대단해요!', 1], 50: ['톱니골 최고!', 2] }[G.combo];
    if (ms) { TG.FX.text(ms[0], P().x, 4.3, P().z, 'cheer'); TG.A.cheer(ms[1]); TG.FX.shake(0.06); }
    if (TG.PET) TG.PET.onCombo(G.combo, addGauge);
  }

  G.addGauge = (v) => addGauge(v);
  function addGauge(v) {
    if (G.gaugeLock > 0) return;
    const before = G.gauge;
    G.gauge = Math.min(100, G.gauge + v * G.mod.charge * ((TG.hero && TG.hero.bigChargeK) || 1) * (G.eq && G.eq.rainbow ? 1 + G.eq.rainbow : 1));
    if (before < 100 && G.gauge >= 100) { TG.A.syn('bigReady'); TG.FX.text('큰 소리 준비!', P().x, 3.2, P().z, 'word'); }
  }







  const BIG = {



    dance: { R: 14.5, all: true, voiceAt: 0, voiceLen: 2.80, dur: 2.80, boss: 16, bossR: 16, beat: 0.377, beat0: 0.174 },
    push: { R: 11.5, spd: 26, max: 1.6, dmg: 3, boss: 12 },
    beam: { R: 12.5 },
    flower: { R: 12.5, boss: 12 },
    paint: { R: 10.5, spin: 0.5, bossDmg: 2.5 },
  };
  const bigVoice = () => { const h = TG.hero; if (h && h.ult) TG.A.play(h.ult, { gain: 0.95 }); };
  function bigSound() {
    const p = P();
    if (!(G.phase === 'floor' || G.phase === 'boss') || G.gauge < 100 || p.airborne || p.resting) return false;
    G.gauge = 0; G.gaugeLock = 3.0;
    const lv = p.stillLv || 0, pow = 1 + lv * 0.12;
    G.stillT = 0;
    TG.H.say(TG.hero.bigSay || '다 같이 손 머리 위로!', 1.8);
    TG.A.duck(0.35, 1.4);
    TG.A.ui(1.2);
    if (TG.hero.big !== 'dance') bigVoice();
    p.noHurt = Math.max(p.noHurt, 1.6);
    {
      const FX = TG.FX, c = TG.hero.color || 0xe5352b;
      TG.H.bigFire(); TG.A.charge(3);
      FX.ring(p.x, p.z, { r0: 0.5, r1: 4.2, dur: 0.2, color: 0xffd966, width: 0.3, hdr: 1.5 });
      FX.ring(p.x, p.z, { r0: 3.6, r1: 1.0, dur: 0.42, color: c, width: 0.22, alpha: 0.85 });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; FX.emit(FX.CELL.sparkle, p.x + TG.dm.cos(a) * 1.3, 0.4, p.z + TG.dm.sin(a) * 1.3, { vy: TG.fra(5, 8), life: 0.4, size: 0.55, size1: 0, color: [2.5, 2.0, 0.8] }); }
      FX.punch(0.02); TG.R.bloomPulse = Math.max(TG.R.bloomPulse, 0.12);
    }
    p.bigJump(() => {
      const FX = TG.FX, x = p.x, z = p.z, kind = TG.hero.big;
      if (kind === 'dance') return bigDance(x, z, pow, lv);
      if (kind === 'push') return bigPush(x, z, pow, lv);
      if (kind === 'beam') return bigBeam(x, z, pow, lv);
      if (kind === 'paint') return bigPaint(x, z, pow, lv);
      if (TG.H4 && TG.H4.BIG[kind]) return TG.H4.BIG[kind](x, z, pow, lv, G);
      const flower = kind === 'flower', R2 = (flower ? BIG.flower.R : 12.5) * pow, bf = TG.hero.bigFx || {};
      FX.hitstop(80); FX.shake(flower ? 0.4 : 0.75); FX.punch(flower ? 0.05 : 0.1); TG.R.bloomPulse = 0.32; vib('big');
      TG.A.play('sfx_big', { gain: flower ? 0.6 : 1, rate: flower ? 1.15 : 1 }); if (!flower) TG.A.boom(); else TG.A.syn('rescue');
      if (flower) {
        FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.65, color: 0xff7fb6, width: 0.12, hdr: 1.4 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.88, dur: 0.7, color: 0xfff0a8, width: 0.1, delay: 0.12, hdr: 1.3, alpha: 0.85 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.76, dur: 0.75, color: 0xff9ccb, width: 0.08, delay: 0.24, hdr: 1.3, alpha: 0.8 });
        FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.96, dur: 0.6, color: 0xff8fc4, h: 1.6, alpha: 0.4, hdr: 1 });
        for (let pI = 0; pI < 8; pI++) for (let j = 0; j < 6; j++) { const a = (pI / 8) * 6.283 + TG.dm.sin(j) * 0.3, rr = (j + 1) / 6; FX.emit(j % 2 ? FX.CELL.flower : FX.CELL.heart, x + TG.dm.cos(a) * 9 * pow * rr, 0.4, z + TG.dm.sin(a) * 9 * pow * rr, { vy: TG.fra(2.5, 5), life: TG.fra(0.8, 1.2), size: TG.fra(0.9, 1.3), size1: 0.3, color: [[2.3, 1.0, 1.5], [2.4, 2.0, 0.9], [2.0, 1.2, 2.2]][(pI + j) % 3], grav: 5, vrot: TG.fra(-3, 3), rot: TG.fra(-0.4, 0.4), pop: true }); }
        if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + 1); FX.text('회복!', x + 1.6, 4.6, z, 'heal'); }
        p.shield = Math.max(p.shield, 1); p.glow = 0.8;
        FX.text('꽃잎 보호막!', x - 2.2, 2.6, z, 'word');
        for (let k = 0; k < 6; k++) TG.FL.add(x + TG.dm.cos(k * 1.047) * 2.6, z + TG.dm.sin(k * 1.047) * 2.6, false);
      } else {
        FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.65, color: bf.c || 0xe5352b, width: 0.12, hdr: 1.4 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.88, dur: 0.7, color: bf.c2 || 0xffc23a, width: 0.1, delay: 0.12, hdr: 1.3, alpha: 0.85 });
        FX.ring(x, z, { r0: 0.8, r1: R2 * 0.76, dur: 0.75, color: bf.c3 || 0xff8a5b, width: 0.08, delay: 0.24, hdr: 1.3, alpha: 0.8 });
        FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.96, dur: 0.6, color: bf.c || 0xff6a4a, h: 1.6, alpha: 0.45, hdr: 1 });
        FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.8, dur: 0.7, color: bf.c2 || 0xffd966, h: 1.2, delay: 0.15, alpha: 0.4, hdr: 1 });
        FX.noteFlower(x, z, 9 * pow);
        if (bf.word) { FX.text(bf.word, x, 4.6, z, 'cheer'); TG.A.play('sfx_bonk', { rate: 0.7, gain: 0.6 }); }
      }
      FX.dust(x, z, 14, 1.6);
      TG.AS.onBig(x, z, G);

      for (const u of TG.F.list) {
        if (u.state !== 'live' || u.kind === 'cocoon') continue;
        const d = TG.dm.hypot(u.x - x, u.z - z);
        if (d > R2) continue;
        u.byBig = true;
        G.after(1 + Math.round(d * 2.7), () => { if (u.state === 'live') G.hitUnit(u, 99, x, z, true, 3); });
      }
      const b = TG.F.boss;
      if (b && b.state === 'fight' && TG.dm.hypot(b.x - x, b.z - z) < 15 * pow) G.after(15, () => G.hitBoss(Math.round(BIG.flower.boss * (1 + lv * 0.25)), b.x, b.z, true));
    });
    if (TG.PET) TG.PET.onBig(G.after, isPlay);
    return true;
  }




  function bigDance(x, z, pow, lv) {
    const FX = TG.FX, F = TG.F, D = BIG.dance, R2 = D.R * pow, ticks = Math.round(D.dur * 60), vTicks = Math.round(D.voiceAt * 60);
    FX.hitstop(70); FX.shake(0.4); FX.punch(0.06); TG.R.bloomPulse = 0.3; vib('big');
    TG.A.play('sfx_bonk', { rate: 0.9, gain: 0.8 }); TG.A.play('sfx_gym', { gain: 0.9 }); TG.A.duck(0.3, D.dur + 1.9);
    G.danceMusicAt = G.time;
    FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.6, color: 0xe5352b, width: 0.12, hdr: 1.4 });
    FX.ring(x, z, { r0: 0.8, r1: R2 * 0.85, dur: 0.7, color: 0xffd966, width: 0.1, delay: 0.1, hdr: 1.3, alpha: 0.85 });
    FX.dust(x, z, 14, 1.6);
    FX.text('다 같이 체조!', x, 4.6, z, 'cheer');
    const p = P(); p.noHurt = Math.max(p.noHurt, D.dur + 0.6);
    let n = 0;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      if (!D.all && TG.dm.hypot(u.x - x, u.z - z) > R2 + u.r * u.scale) continue;
      u.dance = D.dur; u.danceK = 0; u.byBig = true; u.vx = u.vz = 0; u.stun = 0; n++;
      if (u.leap) u.leap = null; if (u.dash) u.dash = 0;
    }
    G.danceN += n;
    const sayNow = () => { bigVoice(); G.danceVoiceAt = G.time; };
    if (vTicks <= 0) sayNow(); else G.after(vTicks, () => { if (isPlay()) sayNow(); });

    for (let k = 0; k * D.beat + D.beat0 < D.dur; k++) G.after(Math.max(1, Math.round((k * D.beat + D.beat0) * 60)), () => { for (const u of F.list) if (u.dance > 0 && u.state === 'live') FX.emit(FX.CELL.sparkle, u.x, u.y + 1.4 * u.scale, u.z, { vy: 2, life: 0.3, size: 0.5, size1: 0, color: [2.5, 2.2, 1.0] }); });
    TG.AS.onBig(x, z, G);
    G.after(ticks, () => {
      G.danceBoomAt = G.time;
      if (isPlay()) { TG.A.play('sfx_big', { gain: 0.9 }); TG.A.boom(); FX.shake(0.5); FX.punch(0.08); TG.R.bloomPulse = 0.3; }
      FX.ring(x, z, { wall: true, r0: 2.2, r1: R2 * 0.96, dur: 0.6, color: 0xff6a4a, h: 1.6, alpha: 0.45, hdr: 1 });
      FX.noteFlower(x, z, 9 * pow);
      for (const u of F.list) {
        if (u.state !== 'live' || !(u.dance > 0)) continue;
        u.dance = 0;
        const d = TG.dm.hypot(u.x - x, u.z - z);
        G.after(1 + Math.round(d * 0.9), () => { if (u.state === 'live') { G.dancePops++; G.hitUnit(u, 99, x, z, true, 3); } });
      }
      const b = F.boss;
      if (b && b.state === 'fight' && (D.all || TG.dm.hypot(b.x - x, b.z - z) < D.bossR * pow)) G.hitBoss(Math.round(D.boss * (1 + lv * 0.25)), b.x, b.z, true);
    });
    return true;
  }


  function bigPush(x, z, pow, lv) {
    const FX = TG.FX, F = TG.F, Pu = BIG.push, R2 = Pu.R * pow, dir0 = G.fireOn ? G.fireDir : G.faceDir;
    FX.hitstop(60); FX.shake(0.4); FX.punch(0.06); TG.R.bloomPulse = 0.3; vib('big');
    const bf = TG.hero.bigFx || {};
    TG.A.play('sfx_big', { gain: 0.8, rate: 1.1 }); if (bf.word) TG.A.play('sfx_bonk', { rate: 1.3, gain: 0.45 }); else TG.A.countBeep(true);
    FX.ring(x, z, { r0: 0.8, r1: R2, dur: 0.45, color: bf.c || 0xa7b04f, width: 0.16, hdr: 1.4 });
    FX.ring(x, z, { r0: 0.8, r1: R2 * 0.8, dur: 0.5, color: bf.c2 || 0xffe88a, width: 0.1, delay: 0.08, hdr: 1.3, alpha: 0.85 });
    FX.ring(x, z, { wall: true, r0: 1.5, r1: R2, dur: 0.5, color: bf.c3 || 0xdce383, h: 1.4, alpha: 0.4, hdr: 1 });
    FX.dust(x, z, 12, 1.4);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 6.283; FX.emit(FX.CELL.note, x + TG.dm.sin(a) * 2.2, 1.2, z + TG.dm.cos(a) * 2.2, { vx: TG.dm.sin(a) * 9, vy: 2, vz: TG.dm.cos(a) * 9, life: 0.5, size: 0.5, size1: 0.1, color: bf.spark || [2.2, 2.3, 1.0], drag: 2, rot: 0 }); }
    let n = 0;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      const dx = u.x - x, dz = u.z - z, d = TG.dm.hypot(dx, dz);
      if (d > R2 + u.r * u.scale) continue;
      const a = d < 0.3 ? dir0 : TG.dm.atan2(dx, dz);
      u.fly = { vx: TG.dm.sin(a) * Pu.spd, vz: TG.dm.cos(a) * Pu.spd, t: 0, max: Pu.max, dmg: Pu.dmg }; u.byBig = true; u.dance = 0; u.stun = 0; u.leap = null; u.dash = 0; n++;
      FX.emit(FX.CELL.sparkle, u.x, u.y + 1.2, u.z, { vy: 2, life: 0.3, size: 0.6, size1: 0, color: [2.4, 2.4, 1.2] });
    }
    G.flyN += n;
    if (n) FX.text(bf.word || '밀착!', x + TG.dm.sin(dir0) * 2.4, 3.6, z + TG.dm.cos(dir0) * 2.4, 'word');
    TG.AS.onBig(x, z, G);
    const b = F.boss;
    if (b && b.state === 'fight' && TG.dm.hypot(b.x - x, b.z - z) < R2 + 3) G.after(10, () => G.hitBoss(Math.round(Pu.boss * (1 + lv * 0.25)), b.x, b.z, true));
    return true;
  }


  function bigBeam(x, z, pow, lv) {
    const FX = TG.FX, dir = G.fireOn ? G.fireDir : G.faceDir, R2 = BIG.beam.R * pow;
    FX.hitstop(60); FX.shake(0.35); FX.punch(0.05); TG.R.bloomPulse = 0.3; vib('big');
    const bf = TG.hero.bigFx || {};
    TG.A.play('sfx_big', { gain: 0.75, rate: 1.05 }); TG.A.play('sfx_pick', { rate: bf.word ? 1.6 : 2.2, gain: 0.5 });
    FX.ring(x, z, { r0: 0.8, r1: 5, dur: 0.45, color: bf.c || 0x2fe0f0, width: 0.14, hdr: 1.3 });
    FX.dust(x, z, 10, 1.3);
    for (let k = 0; k < 4; k++) { const a = dir + k * Math.PI / 2; for (let j = 1; j <= 5; j++) FX.emit(FX.CELL.dot, x + TG.dm.sin(a) * j * 1.6, 2.2, z + TG.dm.cos(a) * j * 1.6, { vy: 1.5, life: 0.5 + j * 0.05, size: 0.4, size1: 0.1, color: bf.spark || [0.9, 2.3, 2.5], drag: 3 }); }
    TG.PL.face && TG.PL.face('stareyes', 1.9);
    G.beamN++;
    G.after(2, () => { if (isPlay()) { TG.WV.beamStart(P().x, P().z, dir, R2, lv, bf); if (bf.spin === 'body') P().spin = { t: 0, dur: TG.WV.BEAM.hold + TG.WV.BEAM.spin, turns: TG.WV.BEAM.turns }; } });
    G.after(2 + Math.round(TG.WV.BEAM.hold * 60), () => { if (isPlay() && TG.WV.beam.on) { TG.A.play('sfx_wave', { rate: 1.6, gain: 0.7 }); TG.A.play('sfx_pick', { rate: 1.4, gain: 0.5 }); FX.shake(0.3); FX.text(bf.word || '샥!', P().x + 1.5, 4.4, P().z, 'word'); } });
    TG.AS.onBig(x, z, G);
    return true;
  }



  function paintBurst(x, z, dir, R2, spinDur, G, o) {
    const FX = TG.FX, ticks = Math.round(spinDur * 60), rows = 16;
    for (let i = 0; i < rows; i++) {
      G.after(Math.max(1, Math.round(ticks * i / rows)), () => {
        const a = dir + (i / rows) * Math.PI * 2;
        for (let k = 0; k < 4; k++) FX.emit(FX.CELL.drop, x + TG.dm.sin(a) * 0.9, 1.4, z + TG.dm.cos(a) * 0.9, { vx: TG.dm.sin(a) * (7 + k * 4.5), vy: TG.fra(3, 6.5), vz: TG.dm.cos(a) * (7 + k * 4.5), life: 0.55 + k * 0.1, size: 0.8 - k * 0.12, size1: 0.45, color: [1.0, 0.5, 2.1], grav: 8, drag: 1.2, rot: 0 });
        if (i % 4 === 0) FX.ring(x, z, { r0: 0.6, r1: R2 * (0.5 + 0.5 * i / rows), dur: 0.5, color: 0xa46bff, width: 0.1, hdr: 1.3, alpha: 0.7 });
      });
    }
    const m = TG.WV.mistStart(x, z, R2, o || {});
    G.paintN = (G.paintN || 0) + 1;
    return m;
  }
  G.paintBurst = paintBurst;
  function bigPaint(x, z, pow, lv) {
    const FX = TG.FX, Pa = BIG.paint, R2 = Pa.R * pow, dir = G.fireOn ? G.fireDir : G.faceDir, p = P();
    FX.hitstop(50); FX.punch(0.04); TG.R.bloomPulse = 0.25; vib('big');
    TG.A.play('sfx_big', { gain: 0.7, rate: 1.2 }); TG.A.play('sfx_wave', { rate: 1.5, gain: 0.6 }); TG.A.syn('rescue');
    FX.dust(x, z, 10, 1.3);
    FX.text('보라 물감!', x + TG.dm.sin(dir) * 2.4, 3.8, z + TG.dm.cos(dir) * 2.4, 'word');
    p.spin = { t: 0, dur: Pa.spin, turns: 1 };
    { const v = TG.H.zoneVig; if (v) { v.classList.remove('on'); void v.offsetWidth; v.style.boxShadow = 'inset 0 0 40px 8px rgba(164,107,255,0.65)'; v.classList.add('on'); setTimeout(() => { v.style.boxShadow = ''; }, 320); } }
    paintBurst(x, z, dir, R2, Pa.spin, G, { boss: true, bossDmg: Pa.bossDmg, pang: true });
    p.noHurt = Math.max(p.noHurt, Pa.spin + 1.0);
    TG.AS.fastAll();
    TG.AS.onBig(x, z, G);
    return true;
  }



  function aimAssist(p, dir, range) {
    const st = TG.hero && TG.hero.style; let best = dir, ba = st && (st.bolt || st.shout) ? AIM_ASSIST_ONE : AIM_ASSIST, r2 = range * range;
    for (const u of TG.F.list) {
      if (u.state !== 'live' || u.spawnT < 0.3 || u.kind === 'cocoon') continue;
      const dx = u.x - p.x, dz = u.z - p.z;
      if (dx * dx + dz * dz > r2) continue;
      const an = TG.dm.atan2(dx, dz), a = Math.abs(TG.angDiff(dir, an));
      if (a < ba - 1e-9) { ba = a; best = an; }
    }
    const b = TG.F.boss;
    if (b && b.state === 'fight' && TG.dm.hypot(b.x - p.x, b.z - p.z) - b.r * b.scale * 0.8 < range) {
      const an = TG.dm.atan2(b.x - p.x, b.z - p.z), a = Math.abs(TG.angDiff(dir, an));
      if (a < ba - 1e-9) { ba = a; best = an; }
    }
    return best;
  }
  function updateFire(dt, input, inp) {
    const p = P();
    const mag = TG.dm.hypot(input.x, input.z);
    if (mag > 0.15) G.faceDir = TG.dm.atan2(input.x, input.z);
    const still = mag < 0.1 && !p.airborne && !p.resting && G.phase !== 'shelter';
    if (still) G.stillT = Math.min(1.6, G.stillT + dt); else G.stillT = Math.max(0, G.stillT - dt * 6);
    const slv = G.stillT < 0.45 ? 0 : G.stillT < 0.95 ? 1 : G.stillT < 1.5 ? 2 : 3;
    if (slv !== (p.stillLv || 0)) {
      if (slv > (p.stillLv || 0)) { TG.A.charge(slv); p.kick(1.2); chargeBurst(slv); }
      p.stillLv = slv;
    }
    p.charging = slv > 0; p.chargeLevel = slv;
    G.autoCd -= dt;
    const can = p.cheerT < 0 && !p.airborne && !p.resting && (G.phase === 'floor' || G.phase === 'boss');


    let autoT = null;
    if (inp.auto && !inp.fire && can) autoT = TG.WV.target(p.x, p.z, TG.WV.stat(0).range * AUTO.range);
    G.autoOn = !!autoT;
    G.fireOn = (!!inp.fire || !!autoT) && can;
    p.keepFace = G.phase === 'floor' || G.phase === 'boss';
    if (!G.fireOn) return;
    if (autoT) {
      const L0 = TG.WV.stat(0), dir = TG.dm.atan2(autoT.x - p.x, autoT.z - p.z);
      G.fireDir = dir; p.tyaw = dir; p.faceLock = Math.max(p.faceLock, 0.12);
      if (G.autoCd <= 0) { echoFire(dir, 0, 1 + G.mod.more); G.autoCd = L0.cd * (TG.hero.style && TG.hero.style.bolt ? AUTO.cdBolt : AUTO.cd) * TG.AS.cdMul(); G.shots++; G.autoShots++; }
      return;
    }
    if (inp.aim != null) G.faceDir = inp.aim;
    const L = TG.WV.stat(slv);
    const dir = aimAssist(p, G.faceDir, L.range);
    G.fireDir = dir;
    p.tyaw = dir; p.faceLock = Math.max(p.faceLock, 0.12);
    if (G.autoCd <= 0) {
      echoFire(dir, slv, 1 + G.mod.more); G.autoCd = L.cd * TG.AS.cdMul(); G.stillT = 0;
      G.shots++; if (inp.aim != null) G.aimShots++;
    }
  }
  function chargeBurst(lv) {
    const p = P(), FX = TG.FX, col = [[2.4, 1.2, 0.8], [2.4, 0.6, 0.45], [2.6, 2.1, 0.7]][lv - 1];
    for (let i = 0; i < 6 + lv * 3; i++) {
      const a = (i / (6 + lv * 3)) * 6.283;
      FX.emit(FX.CELL.sparkle, p.x + TG.dm.cos(a) * (1.2 + lv * 0.4), 0.3, p.z + TG.dm.sin(a) * (1.2 + lv * 0.4), { vx: -TG.dm.cos(a) * 2, vy: TG.fra(2, 4), vz: -TG.dm.sin(a) * 2, life: 0.4, size: 0.4 + lv * 0.1, size1: 0, color: col });
    }
    FX.ring(p.x, p.z, { r0: 0.8, r1: 2.2 + lv * 0.6, dur: 0.3, color: [0xff8a5b, 0xe5352b, 0xffd966][lv - 1], width: 0.25 });
  }


  function openCard() {
    const opts = TG.C.offer(), p = P();
    G.pendingCards--;
    if (!opts.length) { p.hp = Math.min(p.maxHp, p.hp + 1); return; }
    G.cardOpen = { opts }; G.inCard = -1; G.inReroll = false; G.cardAt = performance.now();
    TG.H.showCards(opts, (i) => { G.inCard = i; }, { left: G.rerollLeft, onReroll: () => { G.inReroll = true; } });
    TG.A.syn('levelUp'); TG.A.duck(0.4, 1.2);
    TG.FX.ring(p.x, p.z, { r0: 0.6, r1: 4.5, dur: 0.5, color: 0xffd23f, width: 0.25 });
    keys.KeyA = keys.KeyD = keys.KeyW = keys.KeyS = keys.ArrowLeft = keys.ArrowRight = keys.ArrowUp = keys.ArrowDown = keys.Space = false; mouse.down = false;
  }

  function doReroll() {
    const c = G.cardOpen; if (!c || !(G.rerollLeft > 0)) return false;
    G.rerollLeft--; G.rerollN++;
    c.opts = TG.C.offer(c.opts); c.rerolled = true;
    G.rec.cards.push(-1); G.cardN++;
    G.inCard = -1;
    TG.H.showCards(c.opts, (i) => { G.inCard = i; }, { left: G.rerollLeft, onReroll: () => { G.inReroll = true; } });
    TG.A.syn('ui'); TG.A.play('sfx_pick', { rate: 1.3, gain: 0.5 });
    return true;
  }

  function openSkills() {
    if (G.skillOpen || G.cardOpen || !(G.phase === 'floor' || G.phase === 'shelter' || G.phase === 'bossIntro' || G.phase === 'boss')) return false;
    G.skillOpen = true; G.skillOpenN = (G.skillOpenN || 0) + 1;
    const h = TG.hero;
    TG.H.showSkills({ hero: { name: h.name, shot: h.shotName || '소리 방울', big: h.bigSay || '큰 소리' }, cards: TG.C.picked() });
    TG.H.onSkillsClose = closeSkills;
    TG.A.pause(true);
    stick.id = null; stick.x = stick.y = 0; fire.id = null; fire.aim = false; fire.kx = fire.ky = 0; mouse.down = false; keys.Space = false;
    return true;
  }
  function closeSkills() {
    if (!G.skillOpen) return false;
    G.skillOpen = false; TG.H.hideSkills(); if (!G.paused) TG.A.pause(false);
    return true;
  }

  function reviveTick(dt) {
    const p = P(), N = TG.C.NUM;
    if (!(G.reviveT > 0)) return;
    const before = Math.ceil(G.reviveT); G.reviveT -= dt; const after = Math.ceil(Math.max(0, G.reviveT));
    p.noHurt = Math.max(p.noHurt, 0.2); p.inv = Math.max(p.inv, 0.2);
    if (after !== before && after > 0) { TG.H.reviveCount(after); TG.A.countBeep(false); }
    if (G.reviveT <= 0) {
      G.reviveT = 0; p.setRest(false); p.hp = 1; p.inv = Math.max(p.inv, N.reviveGuard); p.noHurt = Math.max(p.noHurt, N.reviveGuard);
      TG.H.reviveCount(null); G.revivedAt = G.time;
      if (p.playSpecial && p.act && p.act.arise) p.playSpecial('arise');
      TG.FX.text('일어나!', p.x, 4.4, p.z, 'cheer'); SSEL('cheer', '일어나! 아직 할 수 있어!', 2.4);
      TG.FX.ring(p.x, p.z, { r0: 0.5, r1: 4.5, dur: 0.5, color: 0x8cf06a, width: 0.3, hdr: 1.3 });
      for (let i = 0; i < 12; i++) TG.FX.emit(TG.FX.CELL.sparkle, p.x + TG.fra(-1, 1), 0.5 + TG.fra(0, 1.5), p.z + TG.fra(-1, 1), { vy: TG.fra(2, 5), life: 0.7, size: 0.5, size1: 0, color: [1.4, 2.5, 1.0] });
      TG.A.syn('rescue'); p.glow = 0.8; p.kick(3);
    }
  }
  function chooseCard(i) {
    const c = G.cardOpen; if (!c) return;
    if (!(i >= 0 && i < c.opts.length)) i = 0;
    const id = c.opts[i], p = P();
    TG.C.apply(id);
    G.rec.cards.push(i); G.cardN++;
    G.cardOpen = null; G.inCard = -1;
    TG.H.hideCards();
    TG.A.syn('cardPick');
    TG.FX.text(TG.C.byId[id].name, p.x, 4.3, p.z, 'cheer');
    p.glow = 0.35; p.kick(4); p.noHurt = Math.max(p.noHurt, 0.8); if (p.joy) p.joy();
  }
  function botCard() {
    const pri = ['bounce', 'pierce', 'more', 'size', 'poy', 'fast', 'rogun', 'woad', 'heart', 'charge', 'magnet', 'move'], o = G.cardOpen.opts;
    let best = 0, bp = 99;
    o.forEach((id, i) => { const q = pri.indexOf(id); if (q < bp) { bp = q; best = i; } });
    return best;
  }


  function toCovered() {
    const p = P(), FX = TG.FX;
    if (G.phase === 'covered' || G.phase === 'result') return;
    G.prevPhase = G.phase; G.phase = 'covered'; G.covT = 0;
    G.fireOn = false; G.pendingCards = 0;
    p.setRest(true);
    if (TG.hero.kid) {
      TG.H.showBanner('꽃잎에 싸여 쉬는 중', '다음에 다시!', 'gold', 1.2);
      TG.A.syn('shelter'); TG.A.duck(0.3, 1.6);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; FX.emit(FX.CELL.flower, p.x + TG.dm.cos(a) * 2.6, 0.4 + TG.fra(0, 0.8), p.z + TG.dm.sin(a) * 2.6, { vx: -TG.dm.cos(a) * 2.2, vz: -TG.dm.sin(a) * 2.2, life: 0.8, size: 0.7, size1: 0.9, color: [2.3, 1.1, 1.6], alpha: 0.9, drag: 2.8, vrot: TG.fra(-2, 2), rot: 0 }); }
    } else {
      TG.H.showBanner('안개에 폭 덮임', '다음에 다시!', 'boss', 1.2);
      TG.A.syn('covered'); TG.A.duck(0.3, 1.6);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; FX.emit(FX.CELL.bubble, p.x + TG.dm.cos(a) * 2.8, 0.5 + TG.fra(0, 0.8), p.z + TG.dm.sin(a) * 2.8, { vx: -TG.dm.cos(a) * 3.4, vz: -TG.dm.sin(a) * 3.4, life: 0.6, size: 0.9, size1: 1.15, color: [0.6, 0.48, 0.95], alpha: 0.85, drag: 3.2, rot: 0 }); }
    }
  }
  function updateCovered(dt) {
    const p = P();
    G.covT += dt;
    for (const u of TG.F.list) { if (u.kind !== 'tick' && u.kind !== 'cocoon' && u.state === 'live') { const dx = u.x - p.x, dz = u.z - p.z, d = TG.dm.hypot(dx, dz) || 1; if (d < 9) { u.vx = (dx / d) * 4; u.vz = (dz / d) * 4; } } }
    if (G.covT >= END_HOLD) finish(false);
  }


  const keys = {};
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const fire = { id: null, ox: 0, oy: 0, aim: false, dir: 0, kx: 0, ky: 0 };
  const mouse = { down: false, x: 0, y: 0, seen: false };
  function pressBig() { if (isPlay() && !G.paused && !G.cardOpen) G.inBig = true; }

  const mv = new T.Vector3();
  function mouseDir() {
    const c = TG.R.camera, p = P();
    mv.set((mouse.x / TG.R.w) * 2 - 1, -(mouse.y / TG.R.h) * 2 + 1, 0.5).unproject(c).sub(c.position);
    if (mv.y > -1e-4) return G.faceDir;
    const k = (0.9 - c.position.y) / mv.y;
    const dx = c.position.x + mv.x * k - p.rx, dz = c.position.z + mv.z * k - p.rz;
    return dx * dx + dz * dz < 0.04 ? G.faceDir : TG.dm.atan2(dx, dz);
  }

  function readFire() {
    if (fire.id != null) return { on: true, a: fire.aim ? fire.dir : null };
    if (mouse.down || keys.Space) return { on: true, a: mouse.seen ? mouseDir() : null };
    return { on: false, a: null };
  }
  const aimCode = (a) => (a == null ? 0 : ((Math.round((a / (Math.PI * 2)) * AIM_N) % AIM_N) + AIM_N) % AIM_N + 1);
  const aimOf = (c) => (c ? ((c - 1) / AIM_N) * Math.PI * 2 : null);
  function bindInput() {
    const unlock = () => TG.A.unlock();
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    window.addEventListener('keydown', (e) => {
      keys[e.code] = true;
      const num = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
      if (num != null && !G.paused) { if (G.cardOpen) G.inCard = num; else if (G.phase === 'shelter') G.inPick = num; }
      if (e.code === 'KeyR' && !G.paused && G.cardOpen) G.inReroll = true;
      if (e.code === 'Space') e.preventDefault();
      if ((e.code === 'KeyE' || e.code === 'KeyQ' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) pressBig();
      if (e.code === 'KeyF' && !e.repeat) G.pressStar();
      if (e.code === 'Enter' && G.uq && G.uq.act) G.skipStar();
      if ((e.code === 'Escape' || e.code === 'KeyP') && G.skillOpen) { closeSkills(); return; }
      const dunUp = G.phase === 'title' && !TG.H.dunPick.classList.contains('hide');
      if (dunUp && e.code === 'Escape') { TG.H.dunClose(); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
      if (e.code === 'Enter' && G.phase === 'title' && !e.repeat && !G.dunWait && !G.goWait) { const fe = document.activeElement; if (dunUp && fe && fe.tagName === 'BUTTON' && TG.H.dunPick.contains(fe)) return;   if (dunUp) TG.H.dunGo.click(); else if (pzOn() && TG.PZ2.zoomed()) pzCall('go'); else pickThenGo(); }
      if ((e.code === 'Enter' || e.code === 'Space') && G.phase === 'bossEnd' && G.cu) G.skipCloseup();
      if ((e.code === 'Enter' || e.code === 'Space') && G.phase === 'loot') G.lootTap();
    });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });
    window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; fire.id = null; if (isPlay() && !G.bot) setPause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && isPlay() && !G.bot) setPause(true); });
    window.addEventListener('contextmenu', (e) => e.preventDefault());

    const btnBig = document.getElementById('btnBig');
    const btnSnd = document.getElementById('btnSnd');
    const btnStar = document.getElementById('btnStar');
    window.addEventListener('pointerdown', (e) => {
      const tgt = e.target;
      if (tgt.closest && tgt.closest('button, input, .panel, #face')) return;
      if (G.phase === 'loot') {
        const left = e.clientX < innerWidth / 2;
        if (e.pointerType !== 'mouse' && (left !== !!G.settings.lefty) && stick.id == null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = 0; stick.y = 0; }
        else G.lootTap();
        return;
      }
      if (!isPlay() || G.paused || G.cardOpen) return;
      if (tgt.closest && tgt.closest('#btnStar')) { G.pressStar(); btnStar.classList.add('press'); setTimeout(() => btnStar.classList.remove('press'), 140); return; }
      if (tgt.closest && tgt.closest('#btnBig')) { pressBig(); btnBig.classList.add('press'); setTimeout(() => btnBig.classList.remove('press'), 140); return; }
      if (e.pointerType === 'mouse') {
        mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true;
        if (e.button === 0) mouse.down = true; else if (e.button === 2) pressBig();
        return;
      }


      const inBtn = (el, pad) => { const r = el.getBoundingClientRect(); return r.width > 0 && TG.dm.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) <= r.width / 2 + pad; };
      if (inBtn(btnBig, 6 * TG.H.s)) return;
      if (btnStar && !btnStar.classList.contains('hide') && inBtn(btnStar, 6 * TG.H.s)) return;
      if ((tgt.closest && tgt.closest('#btnSnd')) || inBtn(btnSnd, 20 * TG.H.s)) {
        if (fire.id == null) { fire.id = e.pointerId; fire.ox = e.clientX; fire.oy = e.clientY; fire.aim = false; fire.kx = fire.ky = 0; }
        return;
      }

      const left = e.clientX < innerWidth / 2;
      if ((left !== !!G.settings.lefty) && stick.id == null) {
        stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = 0; stick.y = 0;
      }
    });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; return; }
      if (fire.id === e.pointerId) {
        const R = 44 * TG.H.s, dead = 13 * TG.H.s;
        let dx = e.clientX - fire.ox, dy = e.clientY - fire.oy;
        const d = TG.dm.hypot(dx, dy);
        if (d > R) { fire.ox += (dx / d) * (d - R); fire.oy += (dy / d) * (d - R); dx = e.clientX - fire.ox; dy = e.clientY - fire.oy; }
        if (d > dead) { fire.aim = true; fire.dir = TG.dm.atan2(dx, dy); }
        fire.kx = dx / R; fire.ky = dy / R;
        return;
      }
      if (stick.id === e.pointerId) {
        const R = 56 * TG.H.s;
        let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
        const d = TG.dm.hypot(dx, dy);
        if (d > R) {
          stick.ox += (dx / d) * (d - R); stick.oy += (dy / d) * (d - R);
          dx = e.clientX - stick.ox; dy = e.clientY - stick.oy;
        }
        stick.x = dx / R; stick.y = dy / R;
      }
    });
    const up = (e) => {
      if (e.pointerType === 'mouse') { if (e.button === 0 || e.type === 'pointercancel') mouse.down = false; return; }
      if (fire.id === e.pointerId) { fire.id = null; fire.aim = false; fire.kx = fire.ky = 0; }
      if (stick.id === e.pointerId) { stick.id = null; stick.x = stick.y = 0; }
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);


    const click = (id, fn) => document.getElementById(id).addEventListener('click', (e) => { TG.A.unlock(); TG.A.ui(1); fn(e); });
    click('startBtn', () => { GZView.request('start'); pickThenGo(); });

    document.querySelectorAll('[data-gq]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1); GZView.setQuality(b.dataset.gq); }));
    GZView.onQuality((m) => document.querySelectorAll('[data-gq]').forEach((b) => { const on = b.dataset.gq === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }));

    GZView.initFs({ anchor: '#pauseBtn', appName: '에코 제로', isPlay: () => isPlay() && !G.paused,
      onHelp: () => { if ((isPlay() || G.phase === 'intro' || G.phase === 'covered') && !G.paused) setPause(true); },
      onState: (on) => { const b = document.getElementById('optFs'); if (!b) return; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? '⛶ 전체화면 끄기' : '⛶ 전체화면'; } });
    GZView.initHud(() => ({ pr: TG.R.pr, fps: TG.R.fps, w: TG.R.renderer.domElement.width, h: TG.R.renderer.domElement.height, extra: 'MSAA ' + TG.R.composer.renderTarget1.samples }));
    click('pauseBtn', () => togglePause());
    click('resumeBtn', () => setPause(false));
    click('homeBtn', () => { setPause(false); G.backFromRun = true; toTitle(); });
    click('againBtn', () => { TG.H.show(TG.H.result, false); startIntro(); });
    click('resHomeBtn', () => { TG.H.show(TG.H.result, false); G.backFromRun = true; toTitle(); });
    click('optShake', () => { G.settings.shake = G.settings.shake === false; applySettings(); saveSet(); });
    click('optFs', (e) => { e.preventDefault(); e.stopPropagation(); GZView.toggle('menu'); });
    click('optVibe', () => { if (HZ) { HZ.toggle(); if (HZ.on) HZ.play('toggle', [30], 9); } applySettings(); });
    document.querySelectorAll('[data-atk]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1); setAtk(b.dataset.atk); }));
    document.querySelectorAll('[data-cam]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1); G.settings.cam = b.dataset.cam; applySettings(); saveSet(); }));
    aqInit();
    click('optLefty', () => { G.settings.lefty = !G.settings.lefty; applySettings(); saveSet(); });

    TG.H.onFace = () => { TG.A.unlock(); openSkills(); };
    document.querySelectorAll('[data-hero]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); if (G.phase === 'title') setHeroNow(b.dataset.hero, TG.assistId); }));
    document.querySelectorAll('[data-assist]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); TG.A.unlock(); TG.A.ui(1.1); if (G.phase === 'title') setHeroNow(TG.heroId, b.dataset.assist); }));

    document.getElementById('optBgm').addEventListener('input', (e) => { G.settings.bgm = e.target.value / 100; applySettings(); saveSet(); });
    document.getElementById('optSfx').addEventListener('input', (e) => { G.settings.sfx = e.target.value / 100; applySettings(); saveSet(); });
  }

  const kidK = (v) => (TG.hero && TG.hero.kid ? 1 : v);

  function setHeroNow(h, a, noSave) {
    const r = TG.pickHero(h, a, noSave);
    const need = TG.hero.model && TG.hero.model !== 'sefo' && !TG.M.has(TG.hero.model) ? TG.hero.model : null;
    G.heroWait = need;
    applyHero();
    if (need) {
      const done = (why) => { if (G.heroWait !== need) return; G.heroWait = null; if (why) console.warn(why); try { if (TG.hero.model === need) applyHero(true); else applyPickUI(); } finally { goFlush(); } };
      const to = setTimeout(() => done('주인공 모델 20초 안에 못 받음 — SEFO 모습으로 계속: ' + need), 20000);
      TG.M.hero(need).then(() => { clearTimeout(to); done(); }, (e) => { clearTimeout(to); done(e.message); });
    } else goFlush();
    return r;
  }
  function applyHero(late) {
    TG.PL.setHero(TG.R.scene); TG.PL.mixer.update(0.01); TG.H.makeFace();
    if (late && G.phase !== 'title') { applyPickUI(); return; }
    TG.AS.set(TG.assistId); TG.C.recalc();
    if (G.phase === 'title') { TG.PL.x = TG.PL.px = 0; TG.PL.z = TG.PL.pz = 3.5; TG.PL.yaw = TG.PL.tyaw = 0; TG.AS.reset(); }
    if (G.heroWait && G.phase === 'title') { TG.PL.root.visible = false; TG.PL.ring.visible = false; }
    applyPickUI();
  }
  function applyPickUI() {
    document.querySelectorAll('[data-hero]').forEach((b) => { const on = b.dataset.hero === TG.heroId; b.classList.toggle('on', on); b.classList.toggle('busy', on && !!G.heroWait); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('[data-assist]').forEach((b) => { const on = b.dataset.assist === TG.assistId, bad = b.dataset.assist === TG.heroId; b.classList.toggle('on', on); b.classList.toggle('hide', bad); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.body.classList.toggle('heroKid', !!(TG.hero && TG.hero.kid));
    document.body.classList.toggle('heroWait', !!G.heroWait);
    applyBtnLabels();
  }

  function setAtk(m) {
    G.settings.atk = m === 'auto' ? 'auto' : 'manual'; G.settings.atkSet = true;
    applySettings(); saveSet(); aqPaint();
  }
  G.setAtk = setAtk; G.isAuto = isAuto;





  const AQ = { el: null, armTO: null, arm: null, key: '', at: 0, ARM: 2000, W: 98, H: 64 };
  function aqPaint() {
    const el = AQ.el; if (!el) return;
    const cur = isAuto() ? 'auto' : 'manual';
    if (AQ.arm === cur) { clearTimeout(AQ.armTO); AQ.armTO = null; AQ.arm = null; }
    el.classList.toggle('man', cur === 'manual'); el.classList.toggle('arm', !!AQ.arm);
    el.querySelector('.aqL').textContent = AQ.arm ? '한 번 더 톡!' : '쏘기';
    const tiny = el.classList.contains('compact');
    el.querySelectorAll('.aqB').forEach((b) => { const on = b.dataset.aq === cur; b.querySelector('span').textContent = (tiny && AQ.arm === b.dataset.aq) ? '한 번 더' : b.dataset.aq === 'auto' ? '자동' : '수동'; b.classList.toggle('on', on); b.classList.toggle('arm', b.dataset.aq === AQ.arm); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', (b.dataset.aq === 'auto' ? '자동' : '수동') + (on ? ' (지금)' : AQ.arm === b.dataset.aq ? ' — 한 번 더 누르면 바뀜' : ' — 두 번 누르면 바뀜')); });
  }
  function aqDisarm() { if (!AQ.el) return; clearTimeout(AQ.armTO); AQ.armTO = null; AQ.arm = null; aqPaint(); }
  function aqInit() {
    const el = document.getElementById('atkQuick'); if (!el || !el.querySelector('.aqB')) return; AQ.el = el;
    el.querySelectorAll('.aqB').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); e.preventDefault(); TG.A.unlock();
      if (e.detail > 0) b.blur();
      if (!isPlay() || G.paused || G.cardOpen || G.replay || G.bot) return;
      const want = b.dataset.aq, cur = isAuto() ? 'auto' : 'manual';
      if (want === cur) { aqDisarm(); b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); TG.A.ui(0.6); SSEL('ok', cur === 'auto' ? '지금 자동이야!' : '지금 수동이야!', 1.5); return; }
      if (AQ.arm !== want) { AQ.arm = want; aqPaint(); TG.A.ui(0.85); clearTimeout(AQ.armTO); AQ.armTO = setTimeout(aqDisarm, AQ.ARM); return; }
      aqDisarm(); setAtk(want); aqPaint(); TG.A.ui(1.15); if (HZ) HZ.play('toggle', [30], 9);
      SSEL(isAuto() ? 'ok' : 'wink', isAuto() ? '자동! 소리 방울이 저절로 나가~' : TG.isTouch ? '수동! ' + (G.settings.lefty ? '왼쪽' : '오른쪽') + ' 아래 빨간 큰 단추를 꾹 눌러 쏴!' : '수동! 마우스 꾹 눌러 쏴!', 2.6);
    }));
    window.addEventListener('resize', () => { AQ.key = ''; });
    aqPaint();
  }

  function aqPlace() {
    const el = AQ.el, s = TG.H.s || 1, vw = innerWidth, vh = innerHeight;
    const R = (q) => { const e = document.querySelector(q); if (!e || e.classList.contains('hide') || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return r.width > 1 ? r : null; };
    const pause = R('#pauseBtn'), map = R('#mapBox'), prog = R('#prog');
    if (!pause) return false;
    const key = vw + 'x' + vh + ':' + Math.round(pause.left) + ':' + G.settings.lefty;
    if (key === AQ.key) return true;
    const compact = vh < 360; el.classList.toggle('compact', compact); AQ.H = compact ? 50 : 64; if (compact !== AQ.compact) { AQ.compact = compact; aqPaint(); }
    const w = AQ.W, h = AQ.H, m = 4, bw = Math.min(380 * s, vw * 0.46);
    const fsSz = 44, fsBox = { left: pause.left + pause.width / 2 - fsSz / 2, right: pause.left + pause.width / 2 + fsSz / 2, top: pause.bottom + 12, bottom: pause.bottom + 12 + fsSz };
    const pad = (r, n) => r && { left: r.left - n, right: r.right + n, top: r.top - n, bottom: r.bottom + n };
    const keep = [prog, pause, map, fsBox, R('#hpBox'),
      pad(R('#btnBig'), 12), pad(R('#btnSnd'), 12), pad(R('#btnStar'), 12),
      { left: vw / 2 - bw / 2, right: vw / 2 + bw / 2, top: 46 * s, bottom: 46 * s + 44 * s },
      { combo: 1, left: vw - 24 * s - 70 * s, right: vw - 24 * s + 8, top: vh * 0.36 - 6, bottom: vh * 0.36 + 62 * s },
      { left: 0, right: Math.min(vw * 0.46, 360 * s), top: 102 * s - 8, bottom: 102 * s + 84 * s }].filter(Boolean);

    const below = Math.max(pause.bottom, map ? map.bottom : 0) + 6;
    const cand = [[pause.left - 8 - w, pause.top], [pause.left - 8 - w, pause.bottom + 6], [pause.left, below], [pause.left, Math.max(below, fsBox.bottom + 6)]];
    const mapI = map ? cand.push([Math.min(vw - 4 - w, Math.max(map.right - w, fsBox.right + m + 2)), below]) - 1 : -1;
    let pi = -1, bi = 0, ba = 1e9; AQ.why = [];
    const area = (x, y, i) => keep.reduce((t, r) => (r.combo && i === mapI) ? t : t + Math.max(0, Math.min(x + w + m, r.right) - Math.max(x - m, r.left)) * Math.max(0, Math.min(y + h + m, r.bottom) - Math.max(y - m, r.top)), 0);
    for (let i = 0; i < cand.length; i++) {
      const [x, y] = cand[i];
      if (x < 4 || y < 4 || x + w > vw - 4 || y + h > vh - 4) { AQ.why.push(i + ':edge'); continue; }
      const a = area(x, y, i); if (a < ba) { ba = a; bi = i; }
      if (a > 0) { AQ.why.push(i + ':keep' + keep.map((r, k) => ((r.combo && i === mapI) ? 0 : Math.max(0, Math.min(x + w + m, r.right) - Math.max(x - m, r.left)) * Math.max(0, Math.min(y + h + m, r.bottom) - Math.max(y - m, r.top))) > 0 ? k : '').filter((v) => v !== '').join('/')); continue; }
      pi = i; break;
    }
    const pick = cand[pi >= 0 ? pi : bi];
    el.style.left = Math.round(pick[0]) + 'px'; el.style.top = Math.round(pick[1]) + 'px'; AQ.key = key; AQ.spot = pi;
    const cb = document.getElementById('combo'); if (cb) cb.style.top = (pi >= 0 && pi === mapI) ? Math.round(Math.max(vh * 0.36, pick[1] + h + 26)) + 'px' : '';
    return true;
  }
  function aqTick() {
    const el = AQ.el; if (!el) return;
    const show = !!(TG.H.hud && !TG.H.hud.classList.contains('hide') && isPlay() && !G.replay && !G.bot);
    if (show === el.classList.contains('hide')) { el.classList.toggle('hide', !show); if (!show) aqDisarm(); else { AQ.key = ''; aqPaint(); } }
    if (!show) return;
    if (el.classList.contains('man') === isAuto()) aqPaint();
    const now = performance.now(); if (now - AQ.at > 500) { AQ.at = now; aqPlace(); }
  }
  function togglePause() { if (isPlay() || G.phase === 'intro' || G.phase === 'covered') setPause(!G.paused); }
  function setPause(on) {
    G.paused = on; TG.H.show(TG.H.pause, on);
    TG.A.pause(on);
    if (on) { stick.id = null; stick.x = stick.y = 0; fire.id = null; fire.aim = false; fire.kx = fire.ky = 0; mouse.down = false; keys.Space = false; }
  }

  function readMove() {
    let x = 0, z = 0;
    if (keys.KeyA || keys.ArrowLeft) x -= 1; if (keys.KeyD || keys.ArrowRight) x += 1;
    if (keys.KeyW || keys.ArrowUp) z -= 1; if (keys.KeyS || keys.ArrowDown) z += 1;
    if (x || z) { const l = TG.dm.hypot(x, z); return { x: x / l, z: z / l }; }
    if (stick.id != null) { const l = TG.dm.hypot(stick.x, stick.y); const k = l > 1 ? 1 / l : 1; return { x: stick.x * k, z: stick.y * k }; }
    return { x: 0, z: 0 };
  }


  function bossAvoid(p) {
    const b = TG.F.boss, o = { x: 0, z: 0, only: false };
    if (!b || b.state !== 'fight') return o;
    const hr = b.r * b.scale + 0.6, pt = b.pat;
    for (const q of b.drops) {
      const dx = p.x - q.x, dz = p.z - q.z, d = TG.dm.hypot(dx, dz);
      if (d < 3.3) { const k = (3.3 - d) * 3.5 / Math.max(d, 0.2); o.x += (d < 0.05 ? 1 : dx) * k; o.z += dz * k; }
    }
    if (!pt) return o;
    if (pt.type === 'roll') {
      for (const s of pt.segs) {
        const sn = TG.dm.sin(s.dir), cs = TG.dm.cos(s.dir), rx = p.x - s.x, rz = p.z - s.z;
        const along = rx * sn + rz * cs, side = rx * cs - rz * sn;
        if (along < -hr - 1 || along > s.len + hr + 1 || Math.abs(side) > hr + 1.6) continue;
        const k = (side >= 0 ? 1 : -1) * 5;
        o.x += cs * k; o.z += -sn * k;
      }
    } else if (pt.type === 'slam' && !pt.done) {
      const dx = p.x - pt.tx, dz = p.z - pt.tz, d = TG.dm.hypot(dx, dz), need = hr + 1.6;
      if (d < need) { const k = 6 / Math.max(d, 0.2); o.x += (d < 0.05 ? 1 : dx) * k; o.z += dz * k; }
    } else if (pt.type === 'sweep' && pt.whip) {
      const px = p.x - pt.cx, pz = p.z - pt.cz, pd = TG.dm.hypot(px, pz) || 0.01;
      if (pd < pt.len + 1.5) { const pa = TG.dm.atan2(px, pz), back = pt.a0 + pt.arc * 0.5 + Math.PI, dB = Math.abs(TG.angDiff(pa, back)); if (dB < 0.9) { o.x = 0; o.z = 0; } else { o.x = px / pd; o.z = pz / pd; } o.only = true; }
    } else if (pt.type === 'squeeze' && pt.out) {
      const px = p.x - pt.cx, pz = p.z - pt.cz, pd = TG.dm.hypot(px, pz) || 0.01, ringR = pt.r;
      if (pd > ringR - 1.2 && pd < ringR + 6) {
        const pa = TG.dm.atan2(px, pz); let best = 9;
        for (const g of pt.gaps) { const a = TG.angDiff(pa, g); if (Math.abs(a) < Math.abs(best)) best = a; }
        if (Math.abs(best) > pt.hw * 0.5) { const tx = TG.dm.cos(pa), tz = -TG.dm.sin(pa), turn = TG.clamp(best * pd / 1.2, -1, 1), rx = px / pd, rz = pz / pd; const vx = tx * turn + rx * 0.35, vz = tz * turn + rz * 0.35, l = TG.dm.hypot(vx, vz) || 1; o.x = vx / l; o.z = vz / l; } else { o.x = 0; o.z = 0; }
        o.only = true;
      }
    } else if (pt.type === 'squeeze') {
      const px = p.x - pt.cx, pz = p.z - pt.cz, pd = TG.dm.hypot(px, pz) || 0.01;
      const ringR = pt.t < pt.pre ? pt.R0 : pt.r;
      if (pd < ringR + 1.2) {
        const pa = TG.dm.atan2(px, pz);
        let ga = 0, best = 9;
        for (const g of pt.gaps) { const a = TG.angDiff(pa, g); if (Math.abs(a) < Math.abs(best)) { best = a; ga = g; } }
        const tx = TG.dm.cos(pa), tz = -TG.dm.sin(pa), rx = px / pd, rz = pz / pd;
        const turn = TG.clamp(best * pd / 1.2, -1, 1), out = Math.abs(best) < pt.hw * 0.55 ? 1 : pd < pt.R1 + 2.5 ? 0.5 : 0;
        const vx = tx * turn + rx * out, vz = tz * turn + rz * out, l = TG.dm.hypot(vx, vz) || 1;
        o.x = (vx / l) * (1 + 0) + o.x * 0.15; o.z = (vz / l) + o.z * 0.15; o.only = true;
        const n = TG.dm.hypot(o.x, o.z) || 1; if (n > 1) { o.x /= n; o.z /= n; }
      }
    }
    return o;
  }


  function botInput(dt) {
    const p = P(), F = TG.F;
    let mx = 0, mz = 0, nearFog = 1e9;
    for (const u of F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon') continue;
      const dx = p.x - u.x, dz = p.z - u.z, d2 = dx * dx + dz * dz;
      if (d2 < nearFog) nearFog = d2;
      if (d2 < 20) { const w = 1 / Math.max(d2, 0.5); mx += dx * w * 3.2; mz += dz * w * 3.2; }
    }
    { let nu = null, nd2 = 1e9; for (const u of F.list) { if (u.state !== 'live' || u.kind === 'cocoon') continue; const q = TG.dm.ipow((u.x - p.x), 2) + TG.dm.ipow((u.z - p.z), 2); if (q < nd2) { nd2 = q; nu = u; } }
      if (nu && nd2 > 42 && !(F.boss && F.boss.state === 'fight')) { const d = Math.sqrt(nd2); mx += ((nu.x - p.x) / d) * 1.2; mz += ((nu.z - p.z) / d) * 1.2; } }
    const b = F.boss;
    if (b && (b.state === 'fight' || b.state === 'land')) {
      const dx = p.x - b.x, dz = p.z - b.z, d = TG.dm.hypot(dx, dz) || 1;
      if (d < 7.5) { mx += (dx / d) * 2.2; mz += (dz / d) * 2.2; } else { mx += (-dz / d) * 0.6; mz += (dx / d) * 0.6; }
      const av = bossAvoid(p);
      if (av.only) return { x: av.x, z: av.z };
      mx += av.x; mz += av.z;
    }
    G.botW += dt * 0.35;
    const wx = TG.dm.cos(G.botW) * 8, wz = TG.dm.sin(G.botW) * 5 + 2;
    mx += (wx - p.x) * 0.08; mz += (wz - p.z) * 0.08;
    let near = null, nd = 36;
    for (const n of F.notes) { const d = TG.dm.ipow((n.x - p.x), 2) + TG.dm.ipow((n.z - p.z), 2); if (d < nd) { nd = d; near = n; } }
    if (near) { mx += (near.x - p.x) * 0.12; mz += (near.z - p.z) * 0.12; }

    let hold = false, coc = false;
    for (const u of F.list) {
      if (u.kind !== 'cocoon' || u.state !== 'live') continue;
      coc = true;
      const dx = u.x - p.x, dz = u.z - p.z, d = TG.dm.hypot(dx, dz) || 1;
      if (d < 2.2 && nearFog > 16) hold = true; else if (nearFog > 25 && G.botCocT < 480) { G.botCocT++; mx += (dx / d) * 2.4; mz += (dz / d) * 2.4; }
    }
    if (!coc) G.botCocT = 0;
    if (F.zone.on) { const d = TG.dm.hypot(p.x, p.z); if (d > F.zone.R - 3) { mx -= (p.x / d) * 3; mz -= (p.z / d) * 3; } }
    const AR = TG.AR;
    if (p.x > AR.bx - 2) mx -= 1.5; if (p.x < -AR.bx + 2) mx += 1.5; if (p.z > AR.bz - 2) mz -= 1.5; if (p.z < -AR.bz + 2) mz += 1.5;
    const l = TG.dm.hypot(mx, mz);

    if (G.gauge >= 100) {
      let cnt = 0; for (const u of F.list) if (u.state === 'live' && u.kind !== 'cocoon' && TG.dm.ipow((u.x - p.x), 2) + TG.dm.ipow((u.z - p.z), 2) < 100) cnt++;
      if (cnt >= 6 || (b && b.state === 'fight')) G.inBig = true;
    }
    if (TG.H5 && TG.H5.botPress && TG.H5.botPress()) G.inBig = true;

    if (G.phase === 'shelter' && G.shelterPick < 0 && G.shelterT > 2) G.inPick = p.hp < p.maxHp ? 0 : 1;
    if (hold) return { x: 0, z: 0 };
    if (l <= 0.2) { G.botStuck = 0; return { x: 0, z: 0 }; }
    let ox = mx / Math.max(1, l), oz = mz / Math.max(1, l);

    if (TG.dm.hypot(p.x - G.botLx, p.z - G.botLz) < 0.02) G.botStuck++; else G.botStuck = 0;
    G.botLx = p.x; G.botLz = p.z;
    if (G.botStuck > 24) { G.botStuck = 0; G.botSideT = 50; G.botSideS = -G.botSideS; }
    if (G.botSideT > 0) { G.botSideT--; const s = G.botSideS, tx = -oz * s, tz = ox * s; ox = tx * 0.9 + ox * 0.3; oz = tz * 0.9 + oz * 0.3; }
    return { x: ox, z: oz };
  }


  const cam = { x: 0, z: 3, dist: 8, pitch: 0.6, yaw: 0, look: new T.Vector3(), lx: 0, lz: 0, vlx: 0, vlz: 0, gx: 0, gz: 0, hold: 0, cx: 0, cz: 0, cT: 0 };




  const LEAD = { X: 4.8, Z: 2.8, MID: 0.6, IN: 7.0, TURN_W: 3.4, OUT: 3.2, HOLD: 0.8, TURN: 0.1, TURN_BACK: 0.25, START: 0.06, BOSS: 0.35, BOSS_MID: 0.3, MIN: 0.6 };
  const CAM_MODE = { off: 0, mid: LEAD.MID, strong: 1 };
  function leadStep(o, dt, vx, vz, maxs, k, lock) {
    if (dt <= 0) return o;
    const sp = TG.dm.hypot(vx, vz), moving = sp > LEAD.MIN && k > 0;
    if (moving && !lock) {
      const ux = vx / sp, uz = vz / sp, m = Math.min(1, sp / Math.max(0.1, maxs)) * k;
      const gl = TG.dm.hypot(o.gx, o.gz), cosT = gl > 1e-6 ? (ux * o.gx / LEAD.X + uz * o.gz / LEAD.Z) / TG.dm.hypot(o.gx / LEAD.X, o.gz / LEAD.Z) : -2;
      if (cosT > 0.82) {
        if (m >= (o.m || 0) - 0.05) { o.m = m; o.mT = 0; } else { o.mT = (o.mT || 0) + dt; if (o.mT >= LEAD.HOLD) o.m = m; }
        o.gx = ux * o.m * LEAD.X; o.gz = uz * o.m * LEAD.Z; o.cT = 0;
      }
      else {
        if (o.cT > 0 && ux * o.cx + uz * o.cz > 0.82) o.cT += dt; else { o.cx = ux; o.cz = uz; o.cT = dt; }
        const need = cosT === -2 ? LEAD.START : cosT < -0.17 ? LEAD.TURN_BACK : LEAD.TURN;
        if (o.cT >= need) { o.m = m; o.mT = 0; o.gx = ux * m * LEAD.X; o.gz = uz * m * LEAD.Z; o.cT = 0; o.turn = cosT !== -2 && cosT < 0.5; }
      }
      o.hold = 0;
    } else if (!lock) {
      o.hold += dt; o.cT = 0;
      if (o.hold >= LEAD.HOLD || k <= 0) { o.gx = 0; o.gz = 0; o.m = 0; }
    }
    const back = TG.dm.hypot(o.gx, o.gz) < 1e-6;
    if (o.turn && TG.dm.hypot(o.gx - o.lx, o.gz - o.lz) < 0.4) o.turn = false;
    const w = back ? LEAD.OUT : o.turn ? LEAD.TURN_W : LEAD.IN;
    for (let t = dt; t > 1e-9; t -= 1 / 120) {
      const h = Math.min(t, 1 / 120);
      o.vlx += (w * w * (o.gx - o.lx) - 2 * w * o.vlx) * h; o.vlz += (w * w * (o.gz - o.lz) - 2 * w * o.vlz) * h;
      o.lx += o.vlx * h; o.lz += o.vlz * h;
    }
    return o;
  }

  const BA = { list: [], t: -1, key: '', side: 0, s: 0, hold: 0, v: 0, on: '' };
  function btnRects() {
    const R = TG.R, key = R.w + 'x' + R.h + document.body.classList.contains('lefty');
    if (BA.key === key && BA.t >= 0 && G.drawT - BA.t < 0.4 && G.drawT >= BA.t) return BA.list;
    const was = BA.list.filter((b) => b.on).map((b) => b.id); BA.t = G.drawT; BA.key = key; BA.list.length = 0;
    const cv = R.renderer.domElement.getBoundingClientRect(), mid = cv.width / 2;
    for (const id of ['btnBig', 'btnSnd', 'btnStar', 'stickBase']) {
      const el = document.getElementById(id); if (!el || !el.offsetParent) continue;
      const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) continue;
      const l = b.left - cv.left, rr = b.right - cv.left, bt = b.bottom - cv.top;
      if (id === 'stickBase' && Math.abs((l + rr) / 2 - mid) < cv.width * 0.25) { el.classList.remove('see'); continue; }
      BA.list.push({ id, el, see: el.classList.contains('see'), on: was.includes(id), l, r: rr, t: b.top - cv.top, b: bt > cv.height - 48 ? cv.height + 99 : bt });
    }
    return BA.list;
  }
  function btnDodge(p, tx, tz, ty, dist, pitch, boss) {
    const R = TG.R, tn = Math.tan((R.camera.fov * Math.PI) / 360), sp = TG.dm.sin(pitch), cp = TG.dm.cos(pitch), W = R.w, H = R.h;
    const at = (y, z) => { const ry = y - ty - sp * dist, rz = z - tz - cp * dist, dep = -ry * sp - rz * cp; return { k: H / 2 / (dep * tn), y: H / 2 - ((ry * cp - rz * sp) * H) / 2 / (dep * tn) }; };
    const ft = at(0, p.rz), hd = at(2.3, p.rz), hw = 0.8 * ft.k + 6, x = W / 2 + (p.rx - tx) * ft.k, yb = ft.y + 0.32 * ft.k;
    const L = btnRects().filter((b) => { const m = b.on ? 14 : 3; return yb > b.t - m && hd.y < b.b + m; });
    const over = (b, s) => x + s + hw > b.l + 0.5 && x + s - hw < b.r - 0.5, hit = (s) => L.some((b) => over(b, s));
    const fin = (side, s) => { if (side !== BA.side) BA.hold = 1.5; BA.side = side; BA.s = s; for (const b of BA.list) b.on = side !== 0 && L.includes(b) && over(b, 0); return -s / ft.k; };
    const keep = BA.hold > 0;
    if (!L.length || !hit(0)) return keep && BA.side ? -BA.s / ft.k : fin(0, 0);
    let lo = -1e9, hi = 1e9;
    if (boss) { const kb = at(0, boss.z).k, bx = W / 2 + (boss.x - tx) * kb, g = (BA.side ? -0.6 : 0.8) * kb, q = kb / ft.k; if (bx > g && bx < W - g) { lo = (g - bx) / q; hi = (W - g - bx) / q; } }
    const C = { '-1': null, 1: null };
    for (const b of L) for (const c of [b.l - hw - x, b.r + hw - x]) {
      if (x + c < hw || x + c > W - hw || hit(c)) continue;
      const k = c < 0 ? -1 : 1; if (C[k] === null || Math.abs(c) < Math.abs(C[k])) C[k] = c;
    }
    if (keep) { if (BA.side === 0) return fin(0, 0); const c = C[BA.side]; if (c !== null && c >= lo && c <= hi) return fin(BA.side, C[BA.side]); }
    let side = 0, best = 1e9;
    for (const k of [-1, 1]) { const c = C[k]; if (c === null) continue; const v = Math.abs(c) - (k === BA.side ? 40 : 0) + (c < lo || c > hi ? 1e4 : 0); if (v < best) { best = v; side = k; } }
    if (best > 5e3) side = 0;
    return fin(side, side ? C[side] : 0);
  }
  function dodgeStep(dt, want) {
    BA.hold = Math.max(0, BA.hold - dt); BA.v += TG.clamp((want - BA.v) * Math.min(1, dt * 10), -8 * dt, 8 * dt);
    return BA.v;
  }
  function btnFade(p) {
    const on = G.phase === 'boss' || G.phase === 'floor' || G.phase === 'shelter';
    if (!on) { if (BA.seen) { BA.seen = false; document.querySelectorAll('.see').forEach((e) => e.classList.remove('see')); BA.t = -1; } return; }
    const R = TG.R, W = R.w, H = R.h, v = BA.vec || (BA.vec = new T.Vector3());
    let any = false, x = 0, fy = 0, hy = 0, h2 = 0;
    if (on) { v.set(p.rx, 0, p.rz).project(R.camera); x = ((v.x + 1) / 2) * W; fy = ((1 - v.y) / 2) * H; v.set(p.rx + 0.8, 0, p.rz).project(R.camera); h2 = Math.abs(((v.x + 1) / 2) * W - x); v.set(p.rx, 2.3, p.rz).project(R.camera); hy = ((1 - v.y) / 2) * H; }
    for (const b of btnRects()) {
      const cov = on ? (Math.max(0, Math.min(x + h2, b.r) - Math.max(x - h2, b.l)) * Math.max(0, Math.min(fy, b.b) - Math.max(hy, b.t))) / Math.max(1, 2 * h2 * (fy - hy)) : 0;
      const see = cov > (b.see ? 0.08 : 0.2); any = any || see;
      if (see !== b.see) { b.see = see; b.el.classList.toggle('see', see); }
    }
    BA.seen = any;
  }
  function updateCamera(dt) {
    const p = P(), R = TG.R, c = R.camera;
    const aspect = R.w / R.h;
    let dist, pitch, yaw = 0, tx, tz, ty = 0.6, bossCam = false;
    const pzc = G.phase === 'title' && pzOn() ? pzCall('cam') : null;
    if (pzc) { dist = pzc.dist; pitch = pzc.pitch; yaw = pzc.yaw; tx = pzc.tx; tz = pzc.tz; ty = pzc.ty; }
    else if (G.phase === 'title') {
      const t = G.drawT, f = G.titleFit || 1;
      dist = 9.6 * f; pitch = 0.36; yaw = -0.18 + TG.dm.sin(t * 0.25) * 0.12;
      tx = p.rx - 3.0 * f + (G.titleShift || 0); tz = p.rz - 0.6 * f; ty = 2.0 * f;
    } else {
      const base = aspect > 2 ? 20.8 : 22.5;
      dist = base * G.camZoom; ty = 1.0;
      pitch = 0.82;

      const cm = CAM_MODE[G.settings.cam] != null ? CAM_MODE[G.settings.cam] : 1;
      const lk = cm * (G.phase === 'boss' ? LEAD.BOSS : (G.phase === 'floor' || G.phase === 'shelter') ? 1 : 0);
      leadStep(cam, G.paused || G.cardOpen || G.freeze > 0 || G.skillOpen ? 0 : dt, p.vx, p.vz, p.MAXSPD * (p.spdMul || 1), lk, p.airborne);
      const ff = lk > 0 && G.phase !== 'boss' ? 1 / 6 : 0;
      tx = p.rx + cam.lx + p.vx * ff;
      tz = p.rz + cam.lz + p.vz * ff - dist * 0.045;
      tx = TG.clamp(tx, -13.5, 13.5); tz = TG.clamp(tz, -9.5, 9.5);
      if (G.phase === 'result') { dist = 11.5; pitch = 0.5; tx = p.rx + 3.4; tz = p.rz; ty = 1.6; }
      if (G.phase === 'covered') { dist = 14; tx = p.rx; tz = p.rz; }
      const b = TG.F.boss;
      if (G.phase === 'boss' && b && TG.F.bossObj.group.visible) {

        const dx = b.x - p.rx, dz = b.z - p.rz, far = base * 1.5;
        const needZ = dz < 0 ? (-dz + 3.9) / 0.469 : (dz + 1.4) / 0.427, needX = (Math.abs(dx) + 6) / (0.633 * aspect);
        dist = TG.clamp(Math.max(dist, needZ, needX), base, far);
        const X = 0.317 * aspect * dist;
        if (lk > 0) { tx += (b.x - p.rx) * LEAD.BOSS_MID * cm; }
        tx = TG.clamp(tx, b.x - (X - 3.6), b.x + (X - 3.6)); tx = TG.clamp(tx, p.rx - (X - 2.6), p.rx + (X - 2.6));
        tz = p.rz - dist * 0.08 + cam.lz + (lk > 0 ? (b.z - p.rz) * LEAD.BOSS_MID * cm : 0);
        tz = Math.min(tz, b.z + 0.2 * dist - 3.9); tz = Math.max(tz, b.z - 0.237 * dist - 1.4);
        tz = TG.clamp(tz, p.rz - 0.295 * dist, p.rz + 0.19 * dist - 2.8);
        bossCam = true;
      } else if (G.phase === 'bossIntro' && b && TG.F.bossObj.group.visible) { const kb = G.camFocusK; tx = TG.clamp(TG.lerp(p.rx, b.x, kb), -11.5, 11.5); tz = TG.clamp(TG.lerp(p.rz, b.z, kb) - 1, -9, 6.8); }
      else if (G.phase === 'bossIntro') { tx = TG.lerp(p.rx, 0, 0.5); tz = TG.lerp(p.rz, 1, 0.5) - 1; }
      if (G.phase === 'boss' || G.phase === 'floor' || G.phase === 'shelter') { if (BA.on !== G.phase) { BA.on = G.phase; BA.v = BA.s = BA.side = BA.hold = 0; } const b0 = btnDodge(p, tx, tz, ty, dist, pitch, bossCam ? b : null); tx += dodgeStep(dt, b0); }
      if (G.phase === 'bossEnd' && G.cu) { const h = TG.hero.height * 1.2; dist = 6.8; pitch = 0.2; yaw = G.cu.yaw; tx = p.rx; tz = p.rz; ty = h * 0.52; bossCam = false; }
      if (G.uq && G.uq.act && G.uq.act.t < G.uq.act.dur * 0.5 && !bossCam && !G.uq.act.wide) { dist = Math.min(dist, 12.5); ty = 1.4; }
    }
    if (api.camOv) { const o = api.camOv; dist = o.dist; pitch = o.pitch; yaw = o.yaw; tx = p.rx; tz = p.rz; ty = o.ty; cam.dist = dist; cam.pitch = pitch; cam.yaw = yaw; cam.x = tx; cam.z = tz; cam.ty = ty; }
    if ((G.titleSnap > 0 || pzc) && G.phase === 'title') { G.titleSnap -= dt; cam.x = tx; cam.z = tz; cam.dist = dist; cam.pitch = pitch; cam.yaw = yaw; cam.ty = ty; }
    const cu = G.phase === 'bossEnd' && G.cu, cuK = cu ? (G.cu.dur < 2 ? 7 : 4) : 0;
    const k = G.phase === 'title' ? 3 : G.phase === 'intro' ? 2.2 : cu ? cuK : bossCam ? 3.2 : 6;
    cam.x = TG.damp(cam.x, tx, k, dt); cam.z = TG.damp(cam.z, tz, k, dt);
    cam.dist = TG.damp(cam.dist, dist, G.phase === 'intro' ? 2 : cu ? cuK * 0.8 : bossCam ? 2.2 : 3, dt); cam.pitch = TG.damp(cam.pitch, pitch, 2.5, dt); cam.yaw = TG.damp(cam.yaw, yaw, 2.5, dt);
    cam.ty = TG.damp(cam.ty || ty, ty, 3, dt);
    const sh = TG.FX.camUpdate(dt);
    const d = cam.dist * (1 - sh.zoom);
    const cp = TG.dm.cos(cam.pitch), sp = TG.dm.sin(cam.pitch);
    c.position.set(cam.x + TG.dm.sin(cam.yaw) * cp * d, cam.ty + sp * d, cam.z + TG.dm.cos(cam.yaw) * cp * d);
    cam.look.set(cam.x, cam.ty, cam.z);
    c.lookAt(cam.look);
    c.translateX(sh.x); c.translateY(sh.y);
    c.rotateZ(sh.roll);
    btnFade(p);
    R.followShadow(cam.x, cam.z - 2);
    if (G.phase === 'title' && !pzc) titleFitUpdate(dt);
  }


  let fitBox = null;
  const _fv = new T.Vector3();
  function heroBox() {
    const PL = P(); if (!PL.model) return null;
    if (fitBox && fitBox.m === PL.model && G.drawT - fitBox.t < 0.5) return fitBox;
    PL.root.updateMatrixWorld(true);
    const bb = new T.Box3(), v = new T.Vector3();
    PL.model.traverse((o) => {
      if (!o.isMesh || o.userData.isOutline || !o.visible || !o.geometry || !o.geometry.attributes.position) return;
      const pos = o.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 1500));
      for (let i = 0; i < pos.count; i += step) { v.fromBufferAttribute(pos, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); bb.expandByPoint(v); }
    });
    if (bb.isEmpty()) return null;
    const r = PL.root.position;
    fitBox = { m: PL.model, t: G.drawT, x0: bb.min.x - r.x, x1: bb.max.x - r.x, z0: bb.min.z - r.z, z1: bb.max.z - r.z, top: (bb.max.y - r.y) * 1.04 };
    return fitBox;
  }
  let fitMeasT = -1;
  function titleFitUpdate(dt) {
    const snap = G.titleSnap > 0;
    if (G.titleFitT) G.titleFit = snap ? G.titleFitT : TG.damp(G.titleFit || G.titleFitT, G.titleFitT, G.titleFitT > (G.titleFit || 1) ? 20 : 3, dt);
    if (G.titleShiftT != null) G.titleShift = snap ? G.titleShiftT : TG.damp(G.titleShift || 0, G.titleShiftT, G.titleShiftT > (G.titleShift || 0) ? 12 : 2, dt);
    if (!snap && G.drawT - fitMeasT < 0.1 && G.drawT >= fitMeasT) return;
    fitMeasT = G.drawT;
    const pick = document.getElementById('charPick'), PL = P();
    {
      const gb = document.getElementById('gzBeta');
      if (pick) { const top = gb && gb.style.visibility !== 'hidden' ? Math.round(gb.getBoundingClientRect().bottom + 6) : null; const v = top ? top + 'px' : ''; if (pick.style.top !== v) pick.style.top = v; }
    }
    if (!pick || !pick.offsetParent || !PL.root.visible || G.heroWait) return;
    if (TG.PLAZA_RES && TG.RES && TG.RES.plazaLock && TG.RES.plazaLock()) return;
    const hb = heroBox(); if (!hb) return;
    const c = TG.R.camera, cvr = TG.R.renderer.domElement.getBoundingClientRect(), H = cvr.height || innerHeight, rx = PL.root.position.x, rz = PL.root.position.z;
    c.updateMatrixWorld();
    let head = 1e9;
    for (const x of [hb.x0, hb.x1]) for (const z of [hb.z0, hb.z1]) { _fv.set(rx + x, hb.top, rz + z).project(c); head = Math.min(head, cvr.top + (1 - _fv.y) / 2 * H); }
    _fv.set(rx, 0, rz).project(c); const feet = cvr.top + (1 - _fv.y) / 2 * H;
    const L = pick.getBoundingClientRect().bottom + 8, fc = cam.dist / 9.6;

    const bub = document.querySelector('#sselTitle .gtxt');
    if (bub && bub.offsetParent) {
      const br = (TG.PLAZA_RES && TG.RES && TG.RES.plazaBub && TG.RES.plazaBub()) || bub.getBoundingClientRect();
      let right = -1e9, hLo = -1e9;
      for (const x of [hb.x0, hb.x1]) for (const z of [hb.z0, hb.z1]) for (const y of [hb.top * 0.62, hb.top]) { _fv.set(rx + x, y, rz + z).project(c); right = Math.max(right, cvr.left + (_fv.x + 1) / 2 * cvr.width); hLo = Math.max(hLo, cvr.top + (1 - _fv.y) / 2 * cvr.height); }
      _fv.set(rx, 0, rz).project(c); const fx0 = _fv.x; _fv.set(rx + 1, 0, rz).project(c); const ppu = Math.abs(_fv.x - fx0) / 2 * cvr.width || 1;
      const yOv = br.bottom > head && br.top < hLo, over = yOv ? right - (br.left - 6) : -1e9, cur = G.titleShift || 0;
      const base = cam.x - (rx - 3.0 * fc);
      let want = cur;
      if (over > 0) want = base + over / ppu; else if (!yOv) want = 0; else if (over < -24) want = base + (over + 24) / ppu;
      want = TG.clamp(want, 0, 1.6 * (G.titleFit || 1));
      G.titleShiftT = want; if (snap) G.titleShift = want;
    }
    if (!(feet > L + 20)) return;
    const need = TG.clamp(fc * (feet - head) / (feet - L), 1, 1.8);
    G.titleFitT = need; if (snap || !G.titleFit) G.titleFit = need;
  }


  function frame(now) {
    requestAnimationFrame(frame);
    const rdt = TG.clamp((now - last) / 1000 || 0.016, 0, 0.1) * (api.slowK || 1);
    last = now;
    TG.R.trackFrame(rdt);
    TG.R.renderer.info.reset();
    if (!G.paused && !TG.H.portrait && !G.skillOpen) {
      const k = api.simK || 1;
      acc += rdt * k;
      let n = 0; const maxN = 5 * k;
      while (acc >= DT && n < maxN) { acc -= DT; n++; simTick(); }
      if (acc >= DT) acc = 0;
    }
    const al = G.paused || G.cardOpen || G.freeze > 0 ? 1 : TG.clamp(acc / DT, 0, 1);
    draw(rdt, al);
  }


  function simTick() {
    if (G.cardOpen) {
      let c = null;
      if (G.replay) c = G.replay.cards[G.cardN] != null ? G.replay.cards[G.cardN] : 0;
      else if (G.inReroll) { G.inReroll = false; c = -1; }
      else if (G.inCard >= 0) c = G.inCard;
      else if (G.bot && (G.fast || performance.now() - G.cardAt > 900)) c = botCard();
      else if (G.fast) c = 0;
      if (c == null) return;
      if (c === -1) { if (!doReroll() && G.replay) chooseCard(0); return; }
      chooseCard(c);
      return;
    }
    if (G.freeze > 0) { if (G.fast) G.freeze = 0; else { G.freeze--; G.hsFrames = (G.hsFrames || 0) + 1; return; } }
    step(nextInput());
    G.tick++;
    if (G.tick % 30 === 0 && !G.snap) {
      const p = P();
      const q = (Math.round(p.x * 1000) * 73856093) ^ (Math.round(p.z * 1000) * 19349663) ^ (G.notes * 83492791) ^ (G.popped << 8) ^ TG.F.list.length ^ (Math.round(G.gauge * 10) << 16) ^ (p.hp << 24);
      G.hash = (Math.imul(G.hash, 31) + q) | 0;
    }
  }


  function nextInput() {
    let ix = 0, iz = 0, fl = 0;
    const rp = G.replay;
    if (rp && G.rec) {
      const t = rp.ticks;
      if (G.rpI < t.length) {
        ix = t[G.rpI]; iz = t[G.rpI + 1]; fl = t[G.rpI + 2];
        if (++G.rpN >= t[G.rpI + 3]) { G.rpI += 4; G.rpN = 0; }
      } else G.replayDone = true;
    } else {
      let m = { x: 0, z: 0 }, f = { on: false, a: null };
      if (G.phase === 'loot' && !P().resting) { m = readMove(); if (G.testIn) m = { x: G.testIn.x || 0, z: G.testIn.z || 0 }; }
      else if (isPlay() && !P().resting) {
        m = G.bot ? botInput(DT) : readMove();
        f = readFire();
        if (G.bot) { const h = readMove(); if (h.x || h.z) m = h; }

        if ((G.bot || G.testAuto) && !f.on && !isAuto()) { const p = P(), t = TG.WV.target(p.x, p.z, TG.WV.stat(p.stillLv || 0).range - 0.3); if (t) f = { on: true, a: TG.dm.atan2(t.x - p.x, t.z - p.z) }; }
        if (G.testIn) { const q = G.testIn; m = { x: q.x || 0, z: q.z || 0 }; f = { on: !!q.fire, a: q.aim == null ? null : q.aim }; if (q.big) G.inBig = true; }
      }
      ix = Math.round(TG.clamp(m.x, -1, 1) * 100); iz = Math.round(TG.clamp(m.z, -1, 1) * 100);


      fl = (G.inBig ? 1 : 0) | ((G.inPick + 1) << 1) | (f.on ? 8 : 0) | ((f.on ? aimCode(f.a) : 0) << 4) | (isAuto() ? 8192 : 0) | (G.inStar ? 16384 : 0) | (G.inSkipStar ? 32768 : 0);
    }
    G.inBig = false; G.inPick = -1; G.inStar = false; G.inSkipStar = false;
    if (G.rec && !G.snap && G.phase !== 'title' && G.phase !== 'intro' && G.phase !== 'result') {
      const t = G.rec.ticks, n = t.length;
      if (n && t[n - 4] === ix && t[n - 3] === iz && t[n - 2] === fl) t[n - 1]++; else t.push(ix, iz, fl, 1);
    }
    return { x: ix / 100, z: iz / 100, big: !!(fl & 1), pick: ((fl >> 1) & 3) - 1, fire: !!(fl & 8), aim: aimOf((fl >> 4) & 511), auto: !!(fl & 8192), star: !!(fl & 16384), starSkip: !!(fl & 32768) };
  }

  function step(inp) {
    const dt = DT, p = P();
    G.realT += dt;
    runAfters();
    if (G.phase === 'intro') updateIntro(dt);
    const play = isPlay(), lootOn = G.phase === 'loot';
    const input = (play || lootOn) && !p.resting ? inp : { x: 0, z: 0 };
    if (lootOn) updateLoot(dt);
    if (play) {
      G.time += dt;
      if (G.phase === 'floor') updateSpawns(dt);
      else if (G.phase === 'shelter') updateShelter(dt, inp);
      else if (G.phase === 'bossIntro') updateBossIntro(dt);
      if (G.bench) benchTick(dt);
      updateFire(dt, input, inp);
      if (G.phase === 'floor' || G.phase === 'boss') { G.playTicks++; if (inp.auto) G.autoTicks++; }
      if (inp.big && !(TG.H4 && TG.H4.press && TG.H4.press(G)) && !bigSound() && G.realT - (G.denyT || -9) > 0.4) {
        G.denyT = G.realT; TG.H.bigDeny(G.gauge < 100 ? '아직!' : '잠깐!'); TG.A.ui(0.55);
      }
      if (inp.star && TG.U) TG.U.press(); if (inp.starSkip && TG.U) TG.U.skip();
      reviveTick(dt);
      TG.C.sim(dt, p, G);
      if (TG.H4) TG.H4.sim(dt, p, G, input);
      TG.WV.zones(dt, G);
      if (RULE.dial || RULE.bubble) resSim(dt, p);
      if ((RULE.tempo || RULE.coil || RULE.splash || RULE.sun) && (G.phase === 'floor' || G.phase === 'boss')) res5Sim(dt, p);
      updateHints(dt, input);
      updateArrow();
    } else { p.charging = false; p.stillLv = 0; G.fireOn = false; p.keepFace = false; }
    if (G.phase === 'covered') updateCovered(dt);

    if (TG.U) TG.U.sim(dt);
    p.sim(dt, input, play || G.phase === 'intro' || lootOn);
    {
      const fk = G.phase === 'floor' ? FL(G.floor).spd : LK.spd, L = TG.F.list;
      for (let i = 0; i < L.length; i++) { const u = L[i]; if (!u.gk) { u.gk = 1; u.spd *= fk; u.gx = u.x; u.gz = u.z; u.gs = 1; if (LK.hp !== 1 && u.kind !== 'cocoon') { u.hp = u.maxHp = Math.max(1, Math.round(u.maxHp * LK.hp)); } } }

      if (G.tick % 120 === 0 && play) for (let i = 0; i < L.length; i++) {
        const u = L[i]; if (u.state !== 'live' || u.kind === 'cocoon' || u.kind === 'tick' || u.spawnT < 2) continue;
        const dx = p.x - u.x, dz = p.z - u.z, d = TG.dm.hypot(dx, dz) || 1;
        if (d > 5 && TG.dm.hypot(u.x - u.gx, u.z - u.gz) < 0.3) { u.gs = -u.gs; u.vx += (dz / d) * 7 * u.gs; u.vz += (-dx / d) * 7 * u.gs; }
        u.gx = u.x; u.gz = u.z;
      }
    }
    TG.F.update(dt, G.realT, p, G);
    TG.WV.update(dt, G);
    if (RULE.drum && (G.phase === 'floor' || G.phase === 'boss')) resDrum(dt);
    if (RULE.echo5) res5Echo(dt);
    TG.FL.sim(dt, p, G, play && (G.phase === 'floor' || G.phase === 'boss' || G.phase === 'shelter'));
    TG.AS.sim(dt, p, G, G.phase === 'floor' || G.phase === 'boss');
    G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
    if (TG.PET) TG.PET.simStep(dt);
    G.gaugeLock = Math.max(0, G.gaugeLock - dt); G.hsCd = Math.max(0, G.hsCd - dt);

    if (G.phase === 'bossEnd') {
      G.endT += dt;
      if (G.cu) updateCloseup(dt);
      else if (G.endT > 3.9) finish(true);
    }

    if (G.pendingCards > 0 && (G.phase === 'floor' || G.phase === 'boss' || G.phase === 'shelter') && !p.airborne && !p.resting) openCard();
  }



  const ARROW = { wait: 8, few: 3 };
  function updateArrow() {
    if (G.phase !== 'floor' || G.floorDone || G.bench) { G.arrowU = null; return; }
    const p = P(); let n = 0, best = null, bd = 1e18;
    for (const u of TG.F.list) {
      if (u.state !== 'live' || u.kind === 'cocoon' || u.kind === 'tick' || u.spawnT < 0) continue;
      n++; if (n > ARROW.few) { G.arrowU = null; return; }
      const d = TG.dm.ipow((u.x - p.x), 2) + TG.dm.ipow((u.z - p.z), 2); if (d < bd) { bd = d; best = u; }
    }
    G.arrowU = best && G.time - G.lastPopT >= ARROW.wait ? best : null;
  }
  const _av = new T.Vector3();
  function drawArrow() {
    const u = G.arrowU, H = TG.H;
    if (!u || !isPlay() || G.paused || G.cardOpen) { if (G.arrowShown) { G.arrowShown = false; H.arrowHide(); } return; }
    const R = TG.R, W = R.w, Hh = R.h, s = H.s || 1, m = 44 * s;
    _av.set(u.x, (u.y || 0) + 1.0, u.z).project(R.camera);
    const sx = (_av.x * 0.5 + 0.5) * W, sy = (-_av.y * 0.5 + 0.5) * Hh, behind = _av.z > 1;
    if (!behind && sx > m && sx < W - m && sy > m && sy < Hh - m) { if (G.arrowShown) { G.arrowShown = false; H.arrowHide(); } return; }
    const p = P(); _av.set(p.rx, 1.0, p.rz).project(R.camera);
    const cx = (_av.x * 0.5 + 0.5) * W, cy = (-_av.y * 0.5 + 0.5) * Hh;
    let dx = sx - cx, dy = sy - cy; if (behind) { dx = -dx; dy = -dy; }
    const ang = TG.dm.atan2(dy, dx), l = TG.dm.hypot(dx, dy) || 1;

    let k = 1e9; if (dx > 0) k = Math.min(k, (W - m - cx) / dx); if (dx < 0) k = Math.min(k, (m - cx) / dx); if (dy > 0) k = Math.min(k, (Hh - m - cy) / dy); if (dy < 0) k = Math.min(k, (m - cy) / dy);
    if (!(k < 1e8)) k = 1; k = Math.max(0, Math.min(k, 1));
    const ex = TG.clamp(cx + dx * k, m, W - m), ey = TG.clamp(cy + dy * k, m * 1.6, Hh - m);
    H.arrowAt(ex, ey, ang);
    if (!G.arrowShown) { G.arrowShown = true; if (!G.arrowSaid) { G.arrowSaid = true; SSEL('think', '저쪽에 안개가 남았어!', 2.6); } }
  }


  function updateHints(dt, input) {
    const H = TG.H;
    if (G.hintStage === 0) {
      H.hintSet(TG.isTouch ? (G.settings.lefty ? '오른쪽 엄지로 움직여요' : '왼쪽 엄지로 움직여요') : 'WASD로 움직여요');
      G.moved += TG.dm.hypot(input.x, input.z) * dt;
      if (G.moved > 0.7 || G.shots > 0) G.hintStage = 1;
    } else if (G.hintStage === 1) {
      H.hintSet(isAuto() ? '가까운 안개에 소리 방울이 저절로 나가요' : TG.isTouch ? '「' + TG.hero.shotName + '」 버튼을 꾹 누르고 있어요' : '마우스 왼쪽 버튼을 꾹 누르고 있어요');
      if (G.shots >= 3) { G.hintStage = isAuto() ? 3 : 2; G.hintT = 0; if (isAuto()) H.hintSet(null); }
    } else if (G.hintStage === 2) {
      G.hintT += dt;
      if (isAuto()) { G.hintStage = 3; H.hintSet(null); return; }
      H.hintSet(TG.isTouch ? '누른 채 끌면 그쪽으로 나가요' : '마우스가 가리키는 쪽으로 나가요');
      if (G.aimShots >= 2 || G.hintT > 7) { G.hintStage = 3; H.hintSet(null); }
    } else if (G.hintStage === 3) {
      if (G.notes >= 3) { G.hintStage = 4; H.hintSet(null); }
      else if (TG.F.notes.length || G.notes > 0) H.hintSet('음표 방울을 주워요');
      else H.hintSet(null);
    } else if (G.hintStage === 4) {
      if (G.gauge >= 100) H.hintSet(TG.isTouch ? '「' + TG.hero.bigSay + '」 버튼을 눌러요!' : 'E 키로 큰 소리 「' + TG.hero.bigSay + '」!');
      else if (G.gaugeLock > 0) { G.hintStage = 5; H.hintSet(null); if (G.tutRun) SSEL('cheer', '좋아! 움직이기·줍기·큰 소리 다 배웠어!', 2.8, 1.2); }
    }
  }


  function draw(rdt, al) {
    const p = P();
    const vis = G.paused || G.freeze > 0 || G.skillOpen ? 0 : rdt;
    G.drawT += vis;
    const play = isPlay();
    {
      const live = (G.phase === 'floor' || G.phase === 'boss') && !p.resting, human = !G.replay && !G.bot && !G.testIn;
      p.aimR = TG.WV.stat(p.stillLv || 0).range;
      if (live && G.fireOn) { p.aimK = G.autoOn ? 0.55 : 1; p.aimDir = G.fireDir; }
      else if (live && human && !TG.isTouch && mouse.seen) { p.aimK = 0.4; p.aimDir = mouseDir(); }
      else p.aimK = 0;
      TG.H.sndBtn(fire.id != null || (G.fireOn && !human), fire.kx, fire.ky);
    }
    p.draw(vis, al);
    TG.F.draw(vis, G.drawT, p, al);
    if (TG.LOOT) TG.LOOT.draw(G.drawT, al);
    TG.WV.draw(al, vis, G.drawT);
    TG.C.draw(vis, G.drawT, p);
    TG.FL.draw(G.drawT);
    TG.AS.draw(vis, G.drawT, al);
    if (TG.RES) TG.RES.draw(vis);
    if (TG.PET) { try { TG.PET.draw(vis); } catch (e) { if (!G.petErr) { G.petErr = 1; console.warn('펫 그림 오류(게임은 계속)', e); } } }
    if (TG.PLAZA2 && TG.PZ2) pzCall('draw', vis);

    G.machK = TG.damp(G.machK, G.machSlow ? 0.08 : 1, G.machSlow ? 5 : 2.5, rdt);
    G.arT += vis * G.machK;
    TG.AR.update(vis * G.machK, G.arT, play ? p : null);
    TG.AR.beat(TG.dm.ipow(Math.max(0, TG.dm.cos(G.arT * Math.PI * 2 / 0.5)), 4));
    TG.FX.crowd = TG.F.list.length;
    TG.FX.update(vis, null);
    {
      const nd = RULE.dark ? F_count('dark') : 0, bd = RULE.boss && RULE.boss.var === 'dark' && G.phase === 'boss' && TG.F.boss && TG.F.boss.stun <= 0 ? (RULE.boss.dim || 1) : 0;
      G.darkK = TG.damp(G.darkK || 0, Math.min(1, nd * 0.5 + bd * 0.6), 2.5, rdt);
      if (G.darkK < 0.002 && (G.darkK0 || 0) < 0.002) G.darkK = 0; G.darkK0 = G.darkK;
    }
    TG.R.hemi.intensity = TG.damp(TG.R.hemi.intensity, (G.hemiT || 1.35) * (1 - 0.42 * (G.darkK || 0)) * (G.lvHemiK || 1) * (TG.AR.flK ? TG.AR.flK.hemi : 1), 2.5, rdt);
    if (RULE.tiles && isPlay() && !G.paused && G.phase !== 'shelter') {
      G.tileT = (G.tileT || 0) + vis; if (p.speed > 0.6 && G.tileT >= 0.22) { G.tileT = 0; G.tileN = (G.tileN || 0) + 1; TG.FX.ring(p.x, p.z, { r0: 0.3, r1: 1.5, dur: 0.38, color: [0xc39bff, 0x8ff4ff, 0xff9ccb, 0xfff0a8][G.tileN % 4], width: 0.22, hdr: 1.1, alpha: 0.8 }); }
    }
    if (RULE.seed && isPlay() && !G.paused) for (const u of TG.F.list) if (u.seed && u.state === 'live' && TG.fr() < 0.2) TG.FX.emit(TG.FX.CELL.heart, u.x + TG.fra(-0.3, 0.3), 0.25, u.z + TG.fra(-0.3, 0.3), { vy: 0.2, life: 0.35, size: 0.38, size1: 0.3, color: [2.3, 0.6, 0.7], rot: 0, alpha: 0.9 });
    { const b = TG.F.boss; if (b && b.cute && b.variant === 'tree' && b.state === 'fight' && b.phase === 0 && !G.paused) { G.zzT = (G.zzT || 0) + vis; if (G.zzT >= 1.3) { G.zzT = 0; G.zzN = (G.zzN || 0) + 1; TG.FX.text('zZ…', b.x + 2.2 * b.scale, 5.2 * b.scale + 0.8, b.z, 'word'); } } }
    if (DUNGEON.beat && isPlay() && !G.paused) {
      const bt = 60 / DUNGEON.beat.bpm; G.beatT = (G.beatT || 0) + vis;
      if (G.beatT >= bt) { G.beatT -= bt; G.beatN = (G.beatN || 0) + 1; let first = null; for (const u of TG.F.list) if (u.state === 'live' && u.line) { if (!first) first = u; TG.FX.emit(TG.FX.CELL.sparkle, u.x, u.y + 1.5 * u.scale, u.z, { vy: 1.6, life: 0.25, size: 0.4, size1: 0, color: [2.4, 2.4, 1.2] }); }
        if (first && G.beatN % 4 === 0 && DUNGEON.beat.call) { TG.FX.text(DUNGEON.beat.call[((G.beatN / 4) | 0) % DUNGEON.beat.call.length], first.x, first.y + 2.4 * first.scale, first.z, 'word'); G.callN = (G.callN || 0) + 1; } }
    }
    if (TG.isTouch && TG.H.hud && !TG.H.hud.classList.contains('hide')) {
      const s = TG.H.s, R = 56 * s;
      if (stick.id == null) { const vp = TG.vp(); const ix = G.settings.lefty ? vp.w - 100 * s : 100 * s; TG.H.stickAt(ix, vp.h - 92 * s, 0, 0, false); }
      else { const l = TG.dm.hypot(stick.x, stick.y), k = l > 1 ? 1 / l : 1; TG.H.stickAt(stick.ox, stick.oy, stick.x * k * R, stick.y * k * R, true); }
    }
    document.body.classList.toggle('ended', G.phase === 'result' || G.phase === 'bossEnd' || G.phase === 'covered');
    document.body.classList.toggle('loot', G.phase === 'loot');
    document.body.classList.toggle('cine', G.phase === 'bossIntro');
    document.body.classList.toggle('panelOpen', G.phase === 'result' || G.paused);
    if (TG.H.hud && !TG.H.hud.classList.contains('hide')) TG.H.update(rdt, G);
    aqTick();
    updateCamera(rdt);
    drawArrow();
    TG.R.U.uTime.value = G.drawT;
    TG.R.render(rdt);
    G.drawCalls = TG.R.renderer.info.render.calls; G.tris = TG.R.renderer.info.render.triangles;
  }

  function finish(clear) {
    G.phase = 'result';
    const p = P();
    const stars = clear ? 3 : (G.bossStarted ? 2 : 1);
    if (G.cu) endCloseup();
    TG.H.hintSet(null); TG.H.hideCards(); TG.H.hideShelter(); TG.H.gruntHide();
    if (!clear) { TG.A.stopBgm(0.3); G.after(8, () => TG.A.bgm('bgm_win', 0.1, false)); p.setRest(true); }
    else { TG.A.bgm('bgm_win', 0.25, false); p.stopSpecial(); p.playSpecial('victory'); }
    if (TG.H.lootShow) TG.H.lootShow(false);
    const S = G.snap || { time: G.time, tick: G.tick, hash: G.hash, notes: G.notes, popped: G.popped, combo: G.maxCombo, level: G.level, hurts: G.hurts, cards: G.cardN, rescued: G.rescued, floor: G.floor };
    G.result = { clear, time: S.time, fogs: S.popped, combo: S.combo, notes: S.notes, stars, tick: S.tick, hash: S.hash, level: S.level, rescued: S.rescued, floor: S.floor, boss: !!G.bossStarted, hurts: S.hurts, cards: S.cards,
      atk: G.autoTicks <= 0 ? 'manual' : G.autoTicks >= G.playTicks ? 'auto' : 'mixed', autoShots: G.autoShots, dungeon: DUNGEON.id, dungeonName: DUNGEON.name, lv: LV, lvName: TG.LEVELS[LV].name, tut: !!G.tutRun, rank: !!G.rankMode };
    if (G.pet) G.result.pet = { id: G.pet.id, fx: !!G.pet.fx, trial: !!G.pet.trial, trialLeft: G.pet.trialLeft == null ? null : G.pet.trialLeft };
    if (G.lootInfo) G.result.loot = G.lootInfo;
    const net = G.netRun && !G.replay && TG.net && TG.net.active() ? G.netRun : null;
    if (net) { G.result.net = { runId: net.id, mode: net.mode, status: 'pending' }; if (clear && !G.tutRun && !G.rankMode && TG.DN.hasLevels(DUNGEON.id)) { const ci = TG.DN.markClear(DUNGEON.id, LV); G.clearInfo = ci; G.result.stamp = { first: ci.first, next: ci.next, nextName: ci.next ? TG.LEVELS[ci.next].name : null, box: null, gear: TG.LEVELS[LV].gear }; } TG.net.submit(net, G.rec, G.result); }
    else if (clear && G.paid) {
      G.result.stamp = G.paid.stamp; if (G.paid.gear) G.result.gear = G.paid.gear; if (G.paid.card) G.result.card = G.paid.card;
    } else if (clear && !G.replay && !G.bot && !G.tutRun && !G.rankMode && TG.DN.hasLevels(DUNGEON.id)) {
      const ci = TG.DN.markClear(DUNGEON.id, LV); G.clearInfo = ci;
      G.result.stamp = { first: ci.first, next: ci.next, nextName: ci.next ? TG.LEVELS[ci.next].name : null, box: ci.boxNew ? TG.LEVELS[LV].box : null, gear: TG.LEVELS[LV].gear };

      if (TG.W && !G.rankMode) G.result.gear = TG.W.payout({ lv: LV, dun: DUNGEON.id, box: ci.boxNew, pet: TG.PET ? TG.PET.endTag() : null });

      if (TG.K && !G.rankMode) G.result.card = TG.K.award({ dun: DUNGEON.id, lv: LV, box: ci.boxNew && !!TG.LEVELS[LV].boxCard, dupGear: TG.PET ? TG.PET.dupTag() : false });
    } else if (!clear && !G.replay && !G.bot && !G.tutRun && !G.rankMode && TG.W && TG.DN.hasLevels(DUNGEON.id)) {
      G.result.fall = TG.W.payoutFall({ lv: LV, dun: DUNGEON.id, reached: G.bossStarted ? 4 : Math.max(1, Math.min(3, G.floor | 0)), of: 4, pet: TG.PET ? TG.PET.fallTag() : null });
    }
    if (G.tutRun && (clear || G.hintStage >= 5)) { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {   } }
    TG.H.showResult(G.result);
  }


  function benchTick(dt) {
    const F = TG.F;
    const n = F.count('bubble');
    for (let i = n; i < 80; i++) {
      const a = TG.sr() * 6.28, r = TG.srr(4, 13);
      const u = F.spawn('bubble', TG.clamp(P().x + TG.dm.cos(a) * r, -18, 18), TG.clamp(P().z + TG.dm.sin(a) * r, -12, 12));
      if (u) u.spawnT = 0.5;
    }
    if (F.count('clump') < 4) spawnGroup('clump', 1);
    if (F.count('tick') < 5) F.spawnTickLine(5, P().x, P().z);
    G.gaugeLock = 0; G.gauge = Math.min(100, G.gauge + dt * 6);
    G.benchT = (G.benchT || 0) + dt;
    if (G.benchT > 0.25) { G.benchT = 0; TG.FX.popBurst(TG.srr(-8, 8) + P().x, 1, TG.srr(-5, 5) + P().z, 1); }
  }


  const ensurePlay = () => { if (!isPlay()) startPlay(true); };
  const api = {
    state() {
      if (G.phase === 'loading' || !TG.PL.root) return { phase: G.phase };
      const p = P(), F = TG.F;
      return {
        phase: G.phase === 'floor' ? 'floor' + G.floor : G.phase, floor: G.floor, tick: G.tick, time: +G.time.toFixed(2), lives: p.hp, maxLives: p.maxHp, shield: p.shield,
        fogLeft: +G.fogLeft().toFixed(3), fogs: F.list.filter((u) => u.state === 'live' && u.kind !== 'tick' && u.kind !== 'cocoon').length,
        ticks: F.list.filter((u) => u.kind === 'tick').length, echoes: F.count('echo'), cocoons: F.count('cocoon'), boss: F.boss ? { hp: F.boss.hp, state: F.boss.state, phase: F.boss.phase } : null,
        fps: +TG.R.fps.toFixed(1), drawCalls: G.drawCalls, tris: G.tris, pixelRatio: TG.R.pr, gauge: Math.round(G.gauge), gaugeLock: +G.gaugeLock.toFixed(2), combo: G.combo, maxCombo: G.maxCombo,
        notes: G.notes, level: G.level, xp: G.xp, popped: G.popped, rescued: G.rescued, revived: G.revived, cards: Object.assign({}, G.cards), cardOpen: G.cardOpen ? G.cardOpen.opts.slice() : null,
        still: p.stillLv || 0, shots: G.shots, autoShots: G.autoShots, autoOn: !!G.autoOn, atk: G.settings.atk, hurts: G.hurts, fire: !!G.fireOn, fireDir: +TG.angDiff(0, G.fireDir || 0).toFixed(3), particles: TG.FX.count(), waves: TG.WV.activeCount(), paused: G.paused, x: +p.x.toFixed(3), z: +p.z.toFixed(3), hash: G.hash, seed: G.seed, replayDone: !!G.replayDone,
        hero: TG.heroId, assist: TG.assistId, petal: TG.FL.petal || 0, flowers: TG.FL.count(), healed: TG.FL.healed || 0, waveFlowers: TG.WV.flowers || 0, as: TG.AS.state(),
        danceN: G.danceN || 0, dancePops: G.dancePops || 0, dancing: F.list.filter((u) => u.state === 'live' && u.dance > 0).length, flyN: G.flyN || 0, flying: F.list.filter((u) => u.state === 'live' && !!u.fly).length,
        beamOn: !!(TG.WV.beam && TG.WV.beam.on), beamT: TG.WV.beam ? +TG.WV.beam.t.toFixed(2) : 0, beamPops: TG.WV.beamPops || 0, arrow: G.arrowU ? { id: G.arrowU.id, x: +G.arrowU.x.toFixed(2), z: +G.arrowU.z.toFixed(2) } : null, arrowShown: !!G.arrowShown, sinceLastPop: +(G.time - (G.lastPopT || 0)).toFixed(2),
        look: { id: F.lookId || null, name: F.lookName || null, map: TG.AR.mapId, mapVis: Object.keys(TG.AR.maps || {}).filter((k) => TG.AR.maps[k].group.visible), floorTex: TG.AR.floorMat && TG.AR.floorMat.map ? TG.AR.floorMat.map.uuid : null, mapMeshes: TG.AR.map ? TG.AR.map.group.children.length : 0, mapVerts: TG.AR.map ? TG.AR.map.verts || 0 : 0, lv: G.lvLook || 1, mood: (TG.LEVEL_LOOK && TG.LEVEL_LOOK[G.lvLook || 1] || {}).mood || null, bg: TG.R.scene.background.getHexString(), sun: TG.R.sun.color.getHexString(), sunK: +TG.R.sun.intensity.toFixed(2), fogFar: TG.R.scene.fog ? Math.round(TG.R.scene.fog.far) : null, floor: TG.AR.floorMat ? TG.AR.floorMat.color.getHexString() : null, mon: F.bubbleMesh ? F.bubbleMesh.material.color.getHexString() : null, glowK: F.lv ? F.lv.glowK : 0, boss: F.bossObj ? F.bossObj.mat.color.getHexString() : null, bossGeo: F.bossObj ? F.bossObj.mesh.geometry.uuid : null, bubbleGeo: F.bubbleMesh ? F.bubbleMesh.geometry.uuid : null, partsSpin: F.bossObj ? F.bossObj.partsSpin !== false : null, hemiK: G.lvHemiK || 1 },
        hub: { dungeon: DUNGEON.id, name: DUNGEON.name, tutDone: tutDone(), tutRun: !!G.tutRun, tag: (document.getElementById('hubTag') || {}).textContent || '', lv: LV, lvName: TG.LEVELS[LV].name, k: Object.assign({}, LK), sel: Object.assign({}, TG.DN.sel), cleared: TG.DN.cleared(DUNGEON.id), theme: G.themeId },
        floorCfg: { budget: FL(G.floor).budget, cap: FL(G.floor).cap, spd: +FL(G.floor).spd.toFixed(3), iv: FL(G.floor).iv.map((v) => +v.toFixed(3)) }, fogHp: F.list.filter((u) => u.state === 'live' && u.kind === 'bubble').map((u) => u.maxHp).slice(0, 5),
        cu: G.cu ? { t: +G.cu.t.toFixed(2), dur: G.cu.dur, skip: G.cu.skip, done: G.cu.done, home: G.cu.home } : null, camDist: +cam.dist.toFixed(2), bgm: TG.A.bgmName, tempLoops: Object.assign({}, TG.A.tempUsed || {}), skipShown: !!(TG.H.cuSkipBtn && !TG.H.cuSkipBtn.classList.contains('hide')),
        heroWait: G.heroWait || null, replayWait: G.replayWait || null, face: TG.PL.faceState ? TG.PL.faceState() : null,

        rule: Object.assign({}, RULE, { boss: RULE.boss ? RULE.boss.var : null }), beta: TG.beta(), r5: G.r5 ? Object.assign({}, G.r5, { echoW: G.r5.echoW.length, tT: +G.r5.tT.toFixed(2) }) : null, coils: TG.F.list.filter((u) => u.state === 'live' && u.coil).length, coilT: TG.F.list.filter((u) => u.coilT > 0).length, tk: (TG.F.list.find((u) => u.state === 'live' && u.tk) || {}).tk || null, res: G.res ? Object.assign({}, G.res, { pads: G.res.pads.map((q) => +q.cd.toFixed(2)), drums: G.res.drums.map((v) => +v.toFixed(2)) }) : null, dialT: TG.F.list.filter((u) => u.dialT > 0).length, bubs: TG.F.list.filter((u) => u.state === 'live' && u.bub).length, bubJ: TG.F.list.filter((u) => u.bubJ > 0).length, bossPat: TG.F.boss && TG.F.boss.pat ? TG.F.boss.pat.type + (TG.F.boss.pat.rush ? ':rush' : '') + (TG.F.boss.pat.rail ? ':rail' : '') + (TG.F.boss.pat.drum4 ? ':drum' + TG.F.boss.pat.drum4 : '') + (TG.F.boss.pat.two ? ':two' : '') + (TG.F.boss.pat.tick ? ':tick' + TG.F.boss.pat.tick : '') + (TG.F.boss.pat.echo8 ? ':echo' + TG.F.boss.pat.echo8 : '') + (TG.F.boss.pat.whip ? ':whip' + TG.F.boss.pat.whip : '') + (TG.F.boss.pat.out ? ':out' + TG.F.boss.pat.gaps.length : '') + (TG.F.boss.pat.sun ? ':sun' : '') : null, bossOrderN: TG.F.boss && TG.F.boss.order ? TG.F.boss.order.map((r) => r.length) : null, bossDrops: TG.F.boss ? TG.F.boss.drops.length : 0, bossLv: TG.F.boss ? TG.F.boss.lv || null : null, lineN: G.lineN || 0, lines: F.list.filter((u) => u.state === 'live' && u.line).length, wallPops: F.wallPops || 0, mirrorN: G.mirrorN || 0, mirrors: F.list.filter((u) => u.state === 'live' && u.mirror).length, mirrorChains: G.mirrorChains || 0,
        darkN: G.darkN || 0, darks: F.list.filter((u) => u.state === 'live' && u.dark).length, darkPops: G.darkPops || 0, darkK: +(G.darkK || 0).toFixed(3), hemi: +TG.R.hemi.intensity.toFixed(3), callN: G.callN || 0, beatN: G.beatN || 0, cuPose: p.cuPose ? { name: p.cuPose.name, t: +p.cuPose.t.toFixed(2) } : null, cuPoseK: +(TG.PL.cuPoseK || 0).toFixed(3), bossVar: F.boss ? (F.boss.variant || null) : null, bossOrder: F.boss && F.boss.order ? F.boss.order.length : 0,

        bossCute: !!(F.boss && F.boss.cute), bossGauge: F.boss && F.boss.cute ? +(1 - F.boss.hp / F.boss.maxHp).toFixed(3) : null, bossGaugeWord: F.boss ? (F.boss.gauge || null) : null, friend: !!(F.boss && F.boss.friend), friendN: G.friendN || 0, friendWord: G.friendWord || null, nudgeN: G.nudgeN || 0, decoN: G.decoN || 0, bossVisible: !!(F.bossObj && F.bossObj.group.visible), bossMat: F.bossObj && F.bossObj.mesh ? (F.bossObj.mesh.material === F.bossObj.mats.cloud ? 'cloud' : F.bossObj.mesh.material === F.bossObj.mats.tree ? 'tree' : 'def') : null,
        slowN: G.slowN || 0, slows: F.list.filter((u) => u.state === 'live' && u.slow).map((u) => +u.scale.toFixed(2)), shrinkN: G.shrinkN || 0, tileN: G.tileN || 0, seedN: G.seedN || 0, seeds: F.list.filter((u) => u.state === 'live' && u.seed).length, seedPops: G.seedPops || 0, cuSpin: +(G.cuSpin || 0).toFixed(3), cuStars: G.cuStars || 0, cuPetals: G.cuPetals || 0,

        bolts: TG.WV.bolts.length, boltHits: TG.WV.boltHits || 0, boltChains: TG.WV.boltChains || 0, boltPierces: TG.WV.boltPierces || 0,
        shoutHits: TG.WV.shoutHits || 0, shoutStuns: TG.WV.shoutStuns || 0, stunned: F.list.filter((u) => u.state === 'live' && u.stun > 0).length,
        mists: TG.WV.mists.map((m) => ({ x: +m.x.toFixed(2), z: +m.z.toFixed(2), R: +m.R.toFixed(2), t: +m.t.toFixed(2), dur: m.dur, stainDur: m.stainDur, live: m.t < m.dur })), mistDots: TG.WV.mistDots || 0, mistBoss: TG.WV.mistBoss || 0, misted: F.list.filter((u) => u.state === 'live' && u.mistT > 0).length, stained: F.list.filter((u) => u.state === 'live' && u.stainT > 0).length,
        slowed: F.list.filter((u) => u.state === 'live' && u.slowK < 0.999).map((u) => +u.slowK.toFixed(3)),
        danceMusicAt: G.danceMusicAt == null ? null : +G.danceMusicAt.toFixed(2), danceVoiceAt: G.danceVoiceAt == null ? null : +G.danceVoiceAt.toFixed(2), danceBoomAt: G.danceBoomAt == null ? null : +G.danceBoomAt.toFixed(2),
        headSpin: +(TG.PL.headSpin || 0).toFixed(3), bodySpin: !!TG.PL.spin, hurtBy: Object.assign({}, G.hurtBy || {}), cardMax: Object.fromEntries(TG.C.DEFS.map((d) => [d.id, TG.C.maxOf(d.id)])),
        eq: G.eq || null, collect: TG.K ? TG.K.snap() : null, colShown: !!(TG.H.colPick && !TG.H.colPick.classList.contains('hide')), cardShown: !!(TG.H.cardView && !TG.H.cardView.classList.contains('hide')),
        wallet: TG.W ? TG.W.snap() : null, walShown: !!(TG.H.walPick && !TG.H.walPick.classList.contains('hide')),
        starAuto: G.starAuto | 0, lootOn: G.phase === 'loot', snapTick: G.snap ? G.snap.tick : null,
        gear: G.gear || null, guardAcc: +((P().guardAcc || 0).toFixed(4)), guards: G.guards | 0, spdMul: +((P().spdMul || 1).toFixed(4)), jumpShown: !!(TG.H.walJump && !TG.H.walJump.classList.contains('hide')),
        uq: TG.U ? TG.U.state() : null,
        remix: TG.C.state ? TG.C.state() : null, rank: !!G.rankMode, netRun: G.netRun ? { id: G.netRun.id, mode: G.netRun.mode, seed: G.netRun.seed } : null, recEq: G.rec && G.rec.eq ? G.rec.eq : null, recGl: G.rec ? (G.rec.gl | 0) : 0,
        rerollLeft: G.rerollLeft, rerollN: G.rerollN || 0, skillOpen: !!G.skillOpen, skillOpenN: G.skillOpenN || 0, reviveT: +(G.reviveT || 0).toFixed(2), resting: !!p.resting, rerollBtn: TG.H.rerollBtn ? { text: TG.H.rerollBtn.textContent, off: TG.H.rerollBtn.classList.contains('off') } : null, skillRows: TG.H.skList ? TG.H.skList.querySelectorAll('.skRow').length : 0,
      };
    },
    spawn(kind, n, near) {
      n = n || 1;
      if (kind === 'tickline' || kind === 'tick') { TG.F.spawnTickLine(n, P().x, P().z); return; }
      for (let i = 0; i < n; i++) { const a = TG.sr() * 6.28, r = near || TG.srr(5, 10); const u = TG.F.spawn(kind, TG.clamp(P().x + TG.dm.cos(a) * r, -18, 18), TG.clamp(P().z + TG.dm.sin(a) * r, -12, 12), { slot: i }); if (u) u.spawnT = 0.5; }
    },
    jump(name) {
      if (G.dunWait) { G.dunWait.then(() => api.jump(name)); return; }
      if (name !== 'title' && name !== 'intro' && !isPlay()) { const id = TG.DN.get(TG.DN.sel.dun).id; if (!dunOk(id)) { dunGate(id, () => api.jump(name)); return; } }
      if (name === 'title') return toTitle();
      if (name === 'intro') return startIntro();
      if (name === 'play' || name === 'floor1' || name === 'wave1') return startPlay(true);
      if (name === 'floor2' || name === 'wave2') { ensurePlay(); return startFloor(2); }
      if (name === 'floor3' || name === 'wave3') { ensurePlay(); return startFloor(3); }
      if (name === 'shelter') { ensurePlay(); TG.F.reset(); G.floorDone = true; return toShelter(); }
      if (name === 'card') { ensurePlay(); G.pendingCards++; return; }
      if (name === 'feat') { ensurePlay(); ['poy', 'woad', 'rogun'].forEach((id) => { TG.C.apply(id); TG.C.apply(id); }); return; }
      if (name === 'echo') { ensurePlay(); startFloor(3); api.spawn('echo', 5, 6); return; }
      if (name === 'cocoon') { ensurePlay(); const u = TG.F.spawn('cocoon', P().x + 3.4, P().z - 0.5, { slot: 1 }); if (u) u.spawnT = 0.5; return; }
      if (name === 'covered' || name === 'covered2') { ensurePlay(); TG.Q.god = false; P().hp = 0; return toCovered(); }
      if (name === 'boss') { ensurePlay(); TG.F.reset(); G.floor = 3; G.floorDone = true; return startBossIntro(); }
      if (name === 'bossfight') { ensurePlay(); TG.F.reset(); G.floor = 3; G.floorDone = true; startBossIntro(); G.machSlow = false; const b = TG.F.startBoss(G.firstBoss); scaleBoss(b); TG.A.bgm(DUNGEON.music.boss || 'bgm_boss', 0.5); b.y = 0.3; b.scale = 1; b.state = 'fight'; G.phase = 'boss'; G.camZoom = 1.12; G.camFocusK = 0.45; G.hemiT = 1.35; P().noHurt = 1; return; }
      if (name === 'bossend') { api.jump('bossfight'); const b = TG.F.boss; b.hp = 1; G.hitBoss(5, b.x, b.z, false); return; }
      if (name === 'big') { ensurePlay(); G.gaugeLock = 0; G.gauge = 100; return bigSound(); }
      if (name === 'result') { ensurePlay(); G.time = Math.max(G.time, 236); G.popped = Math.max(G.popped, 212); G.maxCombo = Math.max(G.maxCombo, 38); G.notes = Math.max(G.notes, 180); return finish(true); }
      if (name === 'rest' || name === 'fail') { ensurePlay(); G.time = Math.max(G.time, 74); G.popped = Math.max(G.popped, 41); G.notes = Math.max(G.notes, 30); G.maxCombo = Math.max(G.maxCombo, 12); return finish(false); }
    },
    bot(on) { G.bot = on !== false; },
    tutReset() { try { localStorage.removeItem(TUT_KEY); } catch (e) {   } return tutDone(); },
    tutSet() { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {   } return tutDone(); },
    dungeon(id, lv) { const ok = TG.DN.select(id, lv); if (G.phase === 'title') TG.H.hubRefresh(true, false); return { ok, sel: Object.assign({}, TG.DN.sel) }; },
    lvReset(id) { TG.DN.reset(id || DUNGEON.id); return TG.DN.cleared(id || DUNGEON.id); },
    wallet() { return TG.W ? TG.W.snap() : null; },
    walletReset() { return TG.W ? TG.W.reset() : null; },
    walletDay(d) { if (TG.W) { TG.W._today = d || null; } return TG.W ? TG.W.today() : null; },
    walletMerge(g) { const ok = TG.W ? TG.W.merge(g) : false; if (TG.H.walRender && TG.H.walPick && !TG.H.walPick.classList.contains('hide')) TG.H.walRender(); return ok; },

    walletLevel(n) { if (TG.W && n != null) { TG.W.data.lvl = Math.max(1, Math.min(TG.W.LV_MAX, n | 0)); TG.W.starFix(); TG.W.save(); if (G.phase === 'title') TG.H.hubRefresh(true, false); } return TG.W ? TG.W.data.lvl : null; },
    walletGive(g, n) { if (TG.W) { TG.W.data.g[g | 0] = Math.max(0, (TG.W.data.g[g | 0] | 0) + (n | 0)); TG.W.save(); if (TG.H.walRender && TG.H.walPick && !TG.H.walPick.classList.contains('hide')) TG.H.walRender(); } return TG.W ? TG.W.snap() : null; },
    walletUp() { return TG.H.walUp_ ? TG.H.walUp_() : (TG.W ? TG.W.levelUp() : null); },
    gear() { return G.gear || null; },

    starPut(id) { const r = TG.W ? TG.W.starPut(id) : null; if (TG.H.starRender && TG.H.starShown && TG.H.starShown()) TG.H.starRender(); return r; },
    starTake(id) { return TG.W ? TG.W.starTake(id) : false; },
    starEven() { return TG.W ? TG.W.starEven() : 0; },
    starClear() { return TG.W ? TG.W.starClear() : 0; },
    starSet(o) { if (TG.W) { TG.W.data.st = Object.assign({ power: 0, guard: 0, move: 0, rate: 0 }, o || {}); TG.W.starFix(); TG.W.save(); } return TG.W ? TG.W.snap() : null; },
    starOpen() { return TG.H.starOpen ? TG.H.starOpen() : false; },

    loot() { const c = G.loot, L = TG.LOOT; return { phase: G.phase, on: !!c, t: c ? +c.t.toFixed(3) : null, vac: c ? c.vac : null, why: c ? c.why : null, left: L ? L.list.length : 0, got: L ? L.got : 0, total: L ? L.total : 0, info: G.lootInfo || null, snap: G.snap ? Object.assign({}, G.snap) : null, paid: !!G.paid, cu: G.cu ? { dur: G.cu.dur, loot: !!G.cu.loot, t: +G.cu.t.toFixed(2) } : null, magR: L ? L.magR() : null, pieces: L ? L.list.map((n) => n.v) : [] }; },
    lootTap() { G.lootTap(); return !!(G.loot && G.loot.tap); },
    lootClock(f) { G.lootClock = typeof f === 'function' ? f : () => performance.now(); return true; },
    lootPieces(o) { return TG.LOOT ? TG.LOOT.pieces(o) : null; },

    pet() { return TG.PET ? TG.PET.state() : null; },
    petPick(id) { return TG.PET ? TG.PET.pick(id) : null; },
    petReset() { return TG.PET ? TG.PET.reset() : null; },
    petForce(id) { if (TG.PET) TG.PET.force = id || null; return TG.PET ? TG.PET.force : null; },
    petOwn(o) { if (TG.PET) TG.PET._own = Object.assign({}, o || {}); return TG.PET ? Object.assign({}, TG.PET._own) : null; },
    petOpen() { return TG.PET ? TG.PET.open() : false; },
    petClose() { if (TG.PET) TG.PET.close(); return true; },
    hurt() { const p = P(); const h = p.hurt(p.x + 1, p.z); if (h) G.onHurt({ kind: 'test' }, h); return { res: h, hp: p.hp, acc: +((p.guardAcc || 0).toFixed(4)) }; },

    cards() { return TG.K ? TG.K.snap() : null; },
    cardsReset() { return TG.K ? TG.K.reset() : null; },
    cardGive(artist, idx, g) { const r = TG.K ? TG.K.give(artist, idx == null ? null : idx, g || 1) : null; if (G.phase === 'title') TG.H.hubRefresh(true, false); return r; },
    cardForce(list, cells) { if (TG.K) { TG.K._force = (list || []).slice(); TG.K._cell = (cells || []).slice(); } return true; },
    cardEquip(slot, id) { const ok = TG.K ? TG.K.equip(slot, id) : false; if (TG.H.colRender && TG.H.colPick && !TG.H.colPick.classList.contains('hide')) TG.H.colRender(); return ok; },
    cardSwap(id) { return TG.K ? TG.K.swap(id) : null; },
    cardUp(id) { return TG.K ? TG.K.upgrade(id) : false; },
    cardBonus() { return TG.K ? TG.K.bonusPct() : null; },
    cardOf(id) { return TG.K ? TG.K.card(id) : null; },
    colOpen(artist) { return TG.H.colOpen ? TG.H.colOpen(artist) : false; },
    colClose() { if (TG.H.colClose_) TG.H.colClose_(); return true; },
    cardOpen(id) { return TG.H.cardOpen ? TG.H.cardOpen(id) : false; },
    waveStat(lv) { return TG.WV.stat(lv || 0); },
    magnetR() { return (4.2 + (G.mod ? G.mod.magnet : 0)) * (G.eq && G.eq.note ? 1 + G.eq.note : 1); },
    beta(on) { if (on != null) TG.BETA_OPEN_ALL = !!on; if (G.phase === 'title') TG.H.hubRefresh(true, false); return TG.beta(); },
    skipCloseup() { G.skipCloseup(); },

    uq() { return TG.U ? TG.U.state() : null; },
    star() { G.inStar = true; return true; },
    starSkip() { G.skipStar(); return !!G.inSkipStar; },
    uqVoices() { return TG.U ? TG.U.voiceInfo() : null; },
    uqDefs() { return TG.U ? JSON.parse(JSON.stringify({ DUR: TG.U.DUR, BOSS: TG.U.BOSS, PROB: TG.U.PROB, FLAG: TG.U.FLAG, DEFS: TG.U.DEFS })) : null; },
    uqPick(h, k) { return TG.U ? TG.U.pick(h, k) : false; },
    uqKids() { return TG.U && TG.U.kidsState ? TG.U.kidsState() : null; },

    hero(h, a) { if (h) setHeroNow(h, a == null ? TG.assistId : a); return { hero: TG.heroId, assist: TG.assistId }; },
    god(on) { TG.Q.god = on !== false; },
    pause(on) { setPause(on !== false); },
    aq() { return { spot: AQ.spot, why: AQ.why, key: AQ.key }; },
    big() { G.gaugeLock = 0; G.gauge = 100; return bigSound(); },
    pressBig() { G.inBig = true; },

    autoFire(on) { G.testAuto = on !== false; },
    input(o) { G.testIn = o || null; },
    avoid() { const a = bossAvoid(P()); return { x: a.x, z: a.z, only: a.only }; },
    card(i) { G.inCard = i | 0; },
    reroll() { return G.replay ? false : doReroll(); },
    skills(on) { return on === false ? closeSkills() : openSkills(); },
    rest(i) { G.inPick = i | 0; },
    give(id, n) { for (let i = 0; i < (n || 1); i++) TG.C.apply(id); },
    set(k, v) { if (k === 'lives') P().hp = v; else if (k === 'floorSlow') TG.WV.MIST.floorSlow = !!v; else if (k === 'gauge') { G.gaugeLock = 0; G.gauge = v; } else if (k === 'notes') { for (let i = 0; i < v; i++) G.onPick({ x: P().x, y: 1, z: P().z }); } else G[k] = v; },
    settings: G.settings,
    simK: Math.max(1, Math.min(16, Number(new URLSearchParams(location.search).get('sim')) || 1)),
    speed(k) { api.simK = Math.max(1, Math.min(16, k | 0)); },
    slow(k) { api.slowK = k > 0 && k < 1 ? k : 1; },
    hs() { return { table: Object.assign({}, HS), freeze: G.freeze, frames: G.hsFrames || 0, cd: +G.hsCd.toFixed(3), trauma: +TG.FX.trauma.toFixed(3), drawT: +G.drawT.toFixed(3) }; },
    hsReset() { G.hsFrames = 0; },

    run(n) {
      if (G.replayWait) return api.state();
      G.fast = true;
      let guard = 0;
      for (let i = 0; i < n && guard < n * 4; guard++) { const t0 = G.tick; simTick(); if (G.tick !== t0) i++; if (G.phase === 'result') break; }
      G.fast = false;
      return api.state();
    },

    rec() { return G.rec ? JSON.parse(JSON.stringify(G.rec)) : null; },
    replay(rec) { if (!rec || rec.v !== REC_V) { console.warn('옛 기록(v' + (rec && rec.v) + ') — 규칙이 바뀌어 재생하지 않음(지금 v' + REC_V + ')'); return false; } G.replay = rec; G.bot = false;


      { const h = TG.HEROES[rec.hero || 'sefo'], need = h && h.model !== 'sefo' && TG.M.hero && !TG.M.has(h.model) ? h.model : null;
        if (need) { G.replayWait = need; const go = () => { if (G.replay === rec && G.replayWait === need) { G.replayWait = null; startPlay(true); } }; TG.M.hero(need).then(go, go); return true; } }
      startPlay(true); return true; },
    recVersion: REC_V,
    result() { return G.result || null; },
    texts() { return TG.H.allText(); },

    cam(o) { api.camOv = o ? Object.assign({ dist: 6, pitch: 0.25, yaw: 0, ty: 1.6 }, o) : null; },
    face(yaw) { const p = P(); p.tyaw = p.yaw = yaw; p.faceLock = 99; },

    autoCfg() { return Object.assign({}, AUTO); },
    camInfo() { const p = P(); return { mode: G.settings.cam, lx: cam.lx, lz: cam.lz, cx: cam.x, cz: cam.z, px: p.rx, pz: p.rz, dist: cam.dist, LEAD: Object.assign({}, LEAD) }; },
    leadSim(seq, dt) {
      dt = dt || 1 / 60; const o = { lx: 0, lz: 0, vlx: 0, vlz: 0, gx: 0, gz: 0, hold: 0, cx: 0, cz: 0, cT: 0 }, out = [], maxs = P().MAXSPD;
      for (const [vx, vz, k, n, lock] of seq) for (let i = 0; i < n; i++) { const x0 = o.lx, z0 = o.lz; leadStep(o, dt, vx, vz, maxs, k, !!lock); out.push([+o.lx.toFixed(4), +o.lz.toFixed(4), +TG.dm.hypot(o.lx - x0, o.lz - z0).toFixed(5)]); }
      return out;
    },

    atk(m) { if (m) setAtk(m); return G.settings.atk; },
    camMode(m) { if (m) { G.settings.cam = m; applySettings(); saveSet(); } return G.settings.cam; },
    audio(vol) { return TG.A.measure(vol); },
    unitPos() { return TG.F.list.map((u) => ({ id: u.id, kind: u.kind, state: u.state, x: u.x, z: u.z, vx: u.vx, vz: u.vz, small: u.val === 0 })); },
    waveTarget() { const p = P(); const t = TG.WV.target(p.x, p.z, 30); return t ? { id: t.id, boss: !!t.boss, kind: t.kind } : null; },
  };
  window.__tg = api;
})();
