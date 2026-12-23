





(function () {
  'use strict';
  const TG = window.TG;
  const W = (TG.W = {});
  W.KEY = 'ez_w1_wallet';
  W.PREFIX = 'ez_w1_';
  W.MERGE_N = 5;
  W.DAY_FULL = 8;
  W.OVER_RATE = 0.3;
  W.CRUMB = { from: 4, n: 5 };
  W.BOX_FULL = true;
  W.FIRST_BONUS = 2;
  W.PET_END = 0.25;
  W.PET_FALL = 0.7;
  W.FALL_MAX = 0.6;

  W.GRADES = [null,
    { g: 1, name: '톱니', lv: '1~20', from: 2, to: 20, teeth: 6, c1: '#cfd3dc', c2: '#8f96a6', ink: '#5b6170' },
    { g: 2, name: '잘 만들어진 톱니', lv: '21~40', from: 21, to: 40, teeth: 8, c1: '#f4f6fa', c2: '#aab2c4', ink: '#5b6170', shine: true },
    { g: 3, name: '반짝반짝 톱니', lv: '41~60', from: 41, to: 60, teeth: 8, c1: '#d6f3ff', c2: '#5fc6ff', ink: '#1f6fa0', shine: true, stars: true },
    { g: 4, name: '황동 톱니', lv: '61~80', from: 61, to: 80, teeth: 10, c1: '#ffe39a', c2: '#c9a23a', ink: '#7a5a10', shine: true },
    { g: 5, name: '박동 톱니', lv: '81~92', from: 81, to: 92, teeth: 10, c1: '#ffb3b3', c2: '#e5352b', ink: '#8a1a14', shine: true, pulse: true },
    { g: 6, name: '에코 톱니', lv: '93~99', from: 93, to: 99, teeth: 12, c1: '#d9ccff', c2: '#7a5cff', ink: '#3a2a8a', shine: true, echo: true },
  ];
  W.GRADE_MAX = 6;


  W.LV_MAX = 99;
  W.CURVE_EXP = 0.85;
  W.MAXP = { power: 0.90, guard: 0.80, move: 0.25, rate: 0.35 };
  W.ABIL = [
    { id: 'power', name: '소리 세기', note: '안개가 더 빨리 퐁' },
    { id: 'guard', name: '보호', note: '안개에 닿아도 가끔 보호' },
    { id: 'move', name: '이동 속도', note: '더 빨리 달려요' },
    { id: 'rate', name: '소리 간격', note: '소리가 더 자주 나가요' }];

  W.ability = function (l) {
    l = Math.max(1, Math.min(W.LV_MAX, l | 0 || 1)); const k = Math.pow((l - 1) / (W.LV_MAX - 1), W.CURVE_EXP), o = {};
    for (const id in W.MAXP) o[id] = +(W.MAXP[id] * k).toFixed(4);
    o.lvl = l; return o;
  };
  W.abilityPct = function (l) { const a = W.ability(l), o = {}; for (const id in W.MAXP) o[id] = Math.round(a[id] * 100); return o; };





  W.STAR = { cap: 25, tiers: [[10, 1.0], [20, 0.7], [25, 0.4]], even: (99 - 1) / 4 };
  W.STAR_IDS = ['power', 'guard', 'move', 'rate'];
  W.STAR_ORDER = ['power', 'guard', 'rate', 'move'];
  W.STAR_NOTE = { power: '안개가 더 빨리 퐁!', guard: '안개에 닿아도 가끔 막아 줘!', move: '더 빨리 슝슝 달려!', rate: '소리가 더 자주 나가!' };
  const starUnits = (s) => { let u = 0, prev = 0; for (const [upto, w] of W.STAR.tiers) { const take = Math.max(0, Math.min(s, upto) - prev); u += take * w; prev = upto; if (s <= upto) break; } return u; };
  const STAR_UNIT_EVEN = starUnits(W.STAR.even);
  W.starVal = function (id, s) { s = Math.max(0, Math.min(W.STAR.cap, +s || 0)); return W.MAXP[id] * starUnits(s) / STAR_UNIT_EVEN; };
  W.starStep = function (id, k) { return W.starVal(id, k) - W.starVal(id, k - 1); };
  W.abilityStars = function (st) { const o = {}; let n = 0; for (const id of W.STAR_IDS) { const s = st ? (st[id] | 0) : 0; n += s; o[id] = +W.starVal(id, s).toFixed(4); } o.stars = n; return o; };
  W.starPct = function (st) { const a = W.abilityStars(st), o = {}; for (const id of W.STAR_IDS) o[id] = Math.round(a[id] * 100); return o; };
  W.starsAll = function () { return Math.max(0, (W.data.lvl | 0) - 1); };
  W.starsUsed = function () { let n = 0; for (const id of W.STAR_IDS) n += W.data.st[id] | 0; return n; };
  W.starsLeft = function () { return Math.max(0, W.starsAll() - W.starsUsed()); };
  W.starFix = function () {
    const s = W.data.st = Object.assign({ power: 0, guard: 0, move: 0, rate: 0 }, W.data.st && typeof W.data.st === 'object' ? W.data.st : {});
    for (const id of W.STAR_IDS) s[id] = Math.max(0, Math.min(W.STAR.cap, s[id] | 0));
    for (const k of Object.keys(s)) if (W.STAR_IDS.indexOf(k) < 0) delete s[k];
    let over = W.starsUsed() - W.starsAll();
    while (over > 0) { let big = W.STAR_IDS[0]; for (const id of W.STAR_IDS) if (s[id] > s[big]) big = id; s[big]--; over--; }
  };
  const evenFill = (n) => {
    let put = 0; const s = W.data.st;
    for (let j = 0; j < n; j++) { let best = null; for (const id of W.STAR_ORDER) if (s[id] < W.STAR.cap && (best == null || s[id] < s[best])) best = id; if (!best) break; s[best]++; put++; }
    return put;
  };
  W.starPut = function (id) {
    if (W.STAR_IDS.indexOf(id) < 0) return { ok: false, why: 'id' };
    const s = W.data.st; if (s[id] >= W.STAR.cap) return { ok: false, id, n: s[id], full: true, why: 'full', left: W.starsLeft() };
    if (W.starsLeft() <= 0) return { ok: false, id, n: s[id], why: 'none', left: 0 };
    s[id]++; W.save();
    return { ok: true, id, n: s[id], gain: +(W.starStep(id, s[id]) * 100).toFixed(1), full: s[id] >= W.STAR.cap, left: W.starsLeft() };
  };
  W.starTake = function (id) { const s = W.data.st; if (W.STAR_IDS.indexOf(id) < 0 || !(s[id] > 0)) return false; s[id]--; W.save(); return true; };
  W.starEven = function () { const n = evenFill(W.starsLeft()); if (n) W.save(); return n; };
  W.starClear = function () { const n = W.starsUsed(); for (const id of W.STAR_IDS) W.data.st[id] = 0; W.save(); return n; };
  W.starAuto = function () { return W.starsLeft() > 0 ? W.starEven() : 0; };
  W.starIntroDone = function () { if (!(W.data.sIntro | 0)) { W.data.sIntro = 1; W.save(); } };
  W.migMsg = function (n) { return '지금까지 모은 별 ' + n + '개를 골고루 넣어 뒀어! 바꾸고 싶으면 눌러 봐~'; };
  W.autoMsg = function (n) { return '남은 별 ' + n + '개, 골고루 넣었어!'; };

  W.gradeFor = function (to) { to |= 0; for (let g = 1; g <= W.GRADE_MAX; g++) if (to >= W.GRADES[g].from && to <= W.GRADES[g].to) return g; return to >= 93 ? 6 : 1; };

  W.NEED_ANCH = { 2: 6, 5: 9, 10: 13, 20: 22, 21: 20, 30: 26, 40: 32, 41: 24, 50: 30, 60: 36, 61: 26, 70: 33, 80: 40, 81: 31, 90: 46, 92: 49, 93: 36, 96: 50, 99: 63 };
  W.NEED_MUL = 6;
  W.NEED = [null, null];
  { const ks = Object.keys(W.NEED_ANCH).map(Number).sort((a, b) => a - b);
    for (let to = 2; to <= W.LV_MAX; to++) {
      let n;
      if (W.NEED_ANCH[to] != null) n = W.NEED_ANCH[to];
      else { let lo = null, hi = null; for (const k of ks) { if (k < to) lo = k; if (k > to && hi == null) hi = k; } n = Math.round(W.NEED_ANCH[lo] + (W.NEED_ANCH[hi] - W.NEED_ANCH[lo]) * (to - lo) / (hi - lo)); }
      W.NEED[to] = { g: W.gradeFor(to), n: n * W.NEED_MUL };
    } }
  W.needFor = function (to) { to |= 0; return to >= 2 && to <= W.LV_MAX ? W.NEED[to] : null; };
  W.needTotal = function () { const t = [0, 0, 0, 0, 0, 0, 0]; for (let to = 2; to <= W.LV_MAX; to++) t[W.NEED[to].g] += W.NEED[to].n; return t.slice(1); };
  W.nextNeed = function () { return W.needFor(W.data.lvl + 1); };
  W.canLevelUp = function () { const nd = W.nextNeed(); return !!nd && W.data.g[nd.g] >= nd.n; };

  W.levelUp = function () {
    const nd = W.nextNeed(); if (!nd || W.data.g[nd.g] < nd.n) return { ok: false, from: W.data.lvl, to: W.data.lvl, need: nd };
    const from = W.data.lvl, to = from + 1;
    W.data.g[nd.g] -= nd.n; W.data.lvl = to; W.data.ups = (W.data.ups | 0) + 1; W.data.spent = (W.data.spent | 0) + nd.n; W.save();
    const nn = W.needFor(to + 1);
    return { ok: true, from, to, spent: { g: nd.g, n: nd.n }, jump: to % 10 === 0 || to === W.LV_MAX, newGrade: !!(nn && nn.g !== nd.g), max: to === W.LV_MAX, need: nn, ab: W.abilityStars(W.data.st), star: 1, firstStar: to === 2, left: W.starsLeft() };
  };

  W.jumpMsg = function (lv) {
    if (lv >= W.LV_MAX) return '레벨 99! 톱니골 최고 친구다~ 정말 대단해!';
    const M = { 10: '레벨 10! 톱니가 반짝반짝~ 소리가 더 커졌어!', 20: '레벨 20! 벌써 이만큼 컸네! 다음은 잘 만들어진 톱니야!', 30: '레벨 30! 안개들이 깜짝 놀라겠다~', 40: '레벨 40! 반짝반짝 톱니로 올라갈 차례야!', 50: '레벨 50! 절반 왔어! 톱니골이 응원해~', 60: '레벨 60! 이제 황동 톱니야. 멋지다!', 70: '레벨 70! 소리가 톱니골 끝까지 울려~', 80: '레벨 80! 박동 톱니가 두근두근!', 90: '레벨 90! 에코 톱니까지 조금만 더!' };
    return M[lv] || ('레벨 ' + lv + '! 와, 정말 대단해!');
  };



  const blank = () => ({ v: 3, g: [0, 0, 0, 0, 0, 0, 0], lvl: 1, day: '', runs: 0, got: [0, 0, 0, 0, 0, 0, 0], merges: 0, cards: 0, gold: 0, spent: 0, ups: 0, falls: 0, firsts: 0, gift: 0, st: { power: 0, guard: 0, move: 0, rate: 0 }, sIntro: 0, sMig: 0, pf: [0, 0, 0, 0, 0, 0, 0], pb: 0, updated: 0 });
  W.LEGACY_FRAG_KEYS = ['ez_w1_frag', 'ez_frag', 'ez_w1_shards', 'ez_shards'];
  W.BETA_GIFT = 500; W.GIFT_KEY = 'ez_beta_gift';
  W.data = blank();
  W.load = function () {
    let d = null; try { d = JSON.parse(localStorage.getItem(W.KEY) || 'null'); } catch (e) { d = null; }
    W.data = blank(); W.migrated = null;
    let oldV = 0;
    if (d && typeof d === 'object' && (d.v === 1 || d.v === 2 || d.v === 3)) {
      for (const k of Object.keys(W.data)) if (d[k] != null && k !== 'v') W.data[k] = d[k];
      if (!Array.isArray(W.data.g) || W.data.g.length !== 7) W.data.g = blank().g; if (!Array.isArray(W.data.got) || W.data.got.length !== 7) W.data.got = blank().got;
      if (d.v === 1) W.migrated = { from: 1, to: 3 }; else if (d.v === 2) W.migrated = { from: 2, to: 3 };
      oldV = d.v;
    }
    for (let i = 1; i <= 6; i++) { W.data.g[i] = Math.max(0, (W.data.g[i] | 0)); W.data.got[i] = Math.max(0, (W.data.got[i] | 0)); }
    W.data.lvl = Math.max(1, Math.min(W.LV_MAX, W.data.lvl | 0 || 1));
    if (!Array.isArray(W.data.pf) || W.data.pf.length !== 7) W.data.pf = blank().pf; for (let i = 0; i < 7; i++) { const f = +W.data.pf[i]; W.data.pf[i] = f > 0 && f < 1 ? f : 0; } W.data.pb = Math.max(0, W.data.pb | 0);
    W.data.v = 3; W.starFix();
    if (oldV === 1 || oldV === 2) {
      const n = evenFill(W.starsLeft()); W.data.sMig = n; if (n > 0) W.data.sIntro = 1; W.migrated.stars = n;
    }

    let frag = 0; try { for (const k of W.LEGACY_FRAG_KEYS) { const v = localStorage.getItem(k); if (v != null) { frag += Math.max(0, parseInt(v, 10) || 0); localStorage.removeItem(k); } } } catch (e) {   }
    if (frag > 0) { W.data.g[1] += frag; W.data.got[1] += frag; W.migrated = Object.assign(W.migrated || {}, { frag }); }

    let gifted = true; try { gifted = !!localStorage.getItem(W.GIFT_KEY); } catch (e) {   }
    if (TG.beta && TG.beta() && !gifted && !(W.data.gift | 0)) { W.data.g[1] += W.BETA_GIFT; W.data.gift = W.BETA_GIFT; W.save(); try { localStorage.setItem(W.GIFT_KEY, '1'); } catch (e) {   } }
    if (W.migrated) W.save();
    return W.data;
  };
  W.save = function () { W.data.updated = Date.now(); try { localStorage.setItem(W.KEY, JSON.stringify(W.data)); } catch (e) {   } };
  W.reset = function () { try { localStorage.removeItem(W.KEY); } catch (e) {   } W.data = blank(); return W.snap(); };
  W.wipe = function () {
    const ks = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(W.PREFIX) === 0) ks.push(k); } ks.forEach((k) => localStorage.removeItem(k)); localStorage.removeItem('ez_beta_cards'); } catch (e) {   }
    W.data = blank(); return ks.length;
  };

  W.today = function () { if (W._today) return W._today; const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  W.runsToday = function () { return W.data.day === W.today() ? (W.data.runs | 0) : 0; };
  W.total = function () { let n = 0; for (let i = 1; i <= 6; i++) n += W.data.g[i]; return n; };


  W.reward = function (lv) { const L = TG.LEVELS[lv] || TG.LEVELS[1]; return { run: Object.assign({}, L.gearN || {}), box: Object.assign({}, L.boxN || {}), card: !!L.boxCard, gold: !!L.boxGold }; };
  const scale = (obj, rate) => { const o = {}; for (const k of Object.keys(obj)) { const n = obj[k] | 0; o[k] = rate >= 1 ? Math.round(n * rate) : Math.max(n > 0 ? 1 : 0, Math.round(n * rate)); } return o; };
  const addTo = (obj) => { for (const k of Object.keys(obj)) { const g = k | 0; if (g >= 1 && g <= 6) { W.data.g[g] += obj[k] | 0; W.data.got[g] += obj[k] | 0; } } };


  W.payout = function (o, dry) {
    if (dry) { const keep = JSON.stringify(W.data), ss = W.save; W.save = function () {}; try { return W.payout(o, false); } finally { W.save = ss; W.data = JSON.parse(keep); } }
    const lv = Math.max(1, Math.min(TG.LEVEL_MAX, o.lv | 0 || 1)), rw = W.reward(lv);
    const before = W.runsToday(), over = before >= W.DAY_FULL, rate = over ? W.OVER_RATE : 1;
    const run = scale(rw.run, rate);
    const crumb = lv >= W.CRUMB.from ? scale({ 1: W.CRUMB.n }, rate)[1] : 0;
    const box = o.box ? (W.BOX_FULL ? rw.box : scale(rw.box, rate)) : null;
    const first = before === 0 && W.FIRST_BONUS > 0 ? scale(rw.run, W.FIRST_BONUS) : null;
    addTo(run); if (crumb) { W.data.g[1] += crumb; W.data.got[1] += crumb; } if (box) addTo(box); if (first) { addTo(first); W.data.firsts = (W.data.firsts | 0) + 1; }
    let pet = null, petN = 0;
    if (o.pet && !over && W.PET_END > 0) { pet = {}; for (const k of Object.keys(run)) { const g = k | 0; if (g < 1 || g > 6) continue; const f = (+W.data.pf[g] || 0) + (run[k] | 0) * W.PET_END, b = Math.floor(f + 1e-9); W.data.pf[g] = +(f - b).toFixed(4); if (b > 0) { pet[g] = b; petN += b; } } if (petN) { addTo(pet); W.data.pb = (W.data.pb | 0) + petN; } }
    if (o.box && rw.card) W.data.cards += 1;
    if (o.box && rw.gold) W.data.gold += 1;
    W.data.day = W.today(); W.data.runs = before + 1;
    W.save();
    const runs = W.data.runs;
    return { lv, dun: o.dun || null, run, crumb, box, first, card: !!(o.box && rw.card), gold: !!(o.box && rw.gold), rate, over, runs, full: W.DAY_FULL, rest: W.restMsg(runs, over), total: W.total(), pet: petN ? pet : null, petN, petId: o.pet || null };
  };

  W.payoutFall = function (o) {
    const lv = Math.max(1, Math.min(TG.LEVEL_MAX, o.lv | 0 || 1)), rw = W.reward(lv);
    const of = o.of || 4, reached = Math.max(1, Math.min(of, o.reached | 0 || 1)), ratio = reached / of;
    const fm = o.pet === 'kkoma' ? W.PET_FALL : W.FALL_MAX;
    const over = W.runsToday() >= W.DAY_FULL, rate = over ? W.OVER_RATE : 1, k = fm * ratio * rate;
    const run = scale(rw.run, k);
    addTo(run); W.data.falls = (W.data.falls | 0) + 1; W.save();
    return { lv, dun: o.dun || null, run, reached, of, ratio, pct: Math.round(fm * ratio * 100), rate, over, fall: true, total: W.total(), say: '조금만 더! 톱니는 챙겼어!', pet: o.pet === 'kkoma' ? 'kkoma' : null, max: fm };
  };

  W.restMsg = function (runs, over) {
    if (over) return '쉬는 시간! 오늘은 톱니가 30%만 와. 내일 또 하자~';
    if (runs >= W.DAY_FULL) return '오늘 ' + W.DAY_FULL + '판! 톱니는 다 챙겼어. 이제 잠깐 쉬었다 하자~';
    return null;
  };

  W.canMerge = function (g) { g |= 0; return g >= 1 && g < W.GRADE_MAX && W.data.g[g] >= W.MERGE_N; };
  W.merge = function (g) { if (!W.canMerge(g)) return false; g |= 0; W.data.g[g] -= W.MERGE_N; W.data.g[g + 1] += 1; W.data.merges += 1; W.save(); return true; };

  W.gain = function (g, n) { g |= 0; n |= 0; if (g < 1 || g > W.GRADE_MAX || n <= 0) return false; W.data.g[g] += n; W.data.got[g] += n; W.save(); return true; };
  W.spend = function (g, n) { g |= 0; n |= 0; if (g < 1 || g > W.GRADE_MAX || n <= 0 || W.data.g[g] < n) return false; W.data.g[g] -= n; W.data.spent = (W.data.spent | 0) + n; W.save(); return true; };


  const gearPath = (teeth, R, r, cx, cy) => {
    const pts = [], n = teeth * 4, step = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) { const k = i % 4, rad = k === 0 || k === 3 ? r : R, a = (i + (k === 1 ? 0.15 : k === 2 ? -0.15 : 0)) * step - Math.PI / 2; pts.push((cx + Math.cos(a) * rad).toFixed(2) + ',' + (cy + Math.sin(a) * rad).toFixed(2)); }
    return 'M' + pts.join('L') + 'Z';
  };
  const iconCache = {};
  W.icon = function (g, size) {
    g = Math.max(1, Math.min(W.GRADE_MAX, g | 0)); const key = g + ':' + (size || 0);
    if (iconCache[key]) return iconCache[key];
    const G = W.GRADES[g], id = 'wg' + g;
    let s = '<svg class="gIco g' + g + '" viewBox="0 0 44 44" aria-label="' + G.name + '" role="img"' + (size ? ' width="' + size + '" height="' + size + '"' : '') + '>';
    s += '<defs><radialGradient id="' + id + '" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="' + G.c1 + '"/><stop offset="1" stop-color="' + G.c2 + '"/></radialGradient></defs>';
    if (G.echo) s += '<circle cx="22" cy="22" r="20.5" fill="none" stroke="' + G.c2 + '" stroke-width="1.6" opacity="0.55"/><circle cx="22" cy="22" r="17.5" fill="none" stroke="' + G.c1 + '" stroke-width="1.2" opacity="0.7"/>';
    if (G.pulse) s += '<circle cx="22" cy="22" r="20.5" fill="none" stroke="' + G.c2 + '" stroke-width="2" opacity="0.5" stroke-dasharray="4 3"/>';
    s += '<path d="' + gearPath(G.teeth, G.echo || G.pulse ? 15.5 : 18, G.echo || G.pulse ? 12 : 14, 22, 22) + '" fill="url(#' + id + ')" stroke="' + G.ink + '" stroke-width="2" stroke-linejoin="round"/>';
    s += '<circle cx="22" cy="22" r="5" fill="#fff" stroke="' + G.ink + '" stroke-width="2"/>';
    if (G.shine) s += '<path d="M14 15 q3 -4 7 -5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>';
    if (G.stars) s += '<path d="M35 7 l1.4 3 3 1.4 -3 1.4 -1.4 3 -1.4 -3 -3 -1.4 3 -1.4z M8 33 l1 2.2 2.2 1 -2.2 1 -1 2.2 -1 -2.2 -2.2 -1 2.2 -1z" fill="#fff" stroke="' + G.ink + '" stroke-width="1"/>';
    if (G.pulse) s += '<path d="M15 24 h3 l2 -5 3 10 2 -7 2 2 h2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" transform="translate(0,6)" opacity="0.95"/>';
    if (G.echo) s += '<path d="M31 11 q6 3 6 11 M35 9 q8 4 8 13" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.9"/>';
    s += '</svg>';
    return (iconCache[key] = s);
  };

  W.text = function (obj) { const a = []; for (let g = 1; g <= 6; g++) if (obj && obj[g] > 0) a.push(W.GRADES[g].name + ' ×' + obj[g]); return a.join(' · '); };
  W.html = function (obj, size) { const a = []; for (let g = 1; g <= 6; g++) if (obj && obj[g] > 0) a.push('<span class="gw">' + W.icon(g, size || 22) + '<b>×' + obj[g] + '</b></span>'); return a.join(''); };
  W.snap = function () { return { g: W.data.g.slice(1), lvl: W.data.lvl, total: W.total(), day: W.data.day, runs: W.runsToday(), got: W.data.got.slice(1), merges: W.data.merges, cards: W.data.cards, gold: W.data.gold, ups: W.data.ups | 0, falls: W.data.falls | 0, firsts: W.data.firsts | 0, need: W.nextNeed(), canUp: W.canLevelUp(), ab: W.starPct(W.data.st), abNext: null, st: Object.assign({}, W.data.st), stars: { all: W.starsAll(), used: W.starsUsed(), left: W.starsLeft() }, sIntro: W.data.sIntro | 0, sMig: W.data.sMig | 0, v: W.data.v, migrated: W.migrated || null, today: W.today(), key: W.KEY, pf: W.data.pf.slice(), pb: W.data.pb | 0 }; };
  W.load();
})();
