







(function () {
  'use strict';
  const TG = window.TG;
  const K = (TG.K = {});
  K.KEY = 'ez_w1_cards';
  K.PER = 80; K.N_OUT = 4; K.N_PLACE = 4; K.N_EFF = 5;
  K.DAY_MAX = 6;
  K.DUP_GEAR = 2;
  K.SWAP_N = 3;
  K.UP_COST = [null, 3, 6, 12];
  K.PROB = [59.9, 25, 12, 3, 0.1];
  K.CAP = { one: 10, total: 15, oneU: 15, totalU: 20 };
  K.SETS = [10, 30, 80];
  K.UNIQUE_PCT = 8;
  K.GRADES = [null,
    { g: 1, name: '1단', pct: 1, col: '#cfd3dc', ink: '#5b6170' },
    { g: 2, name: '2단', pct: 2, col: '#4cc93a', ink: '#1f5a14' },
    { g: 3, name: '3단', pct: 3, col: '#ffd23f', ink: '#7a5a10' },
    { g: 4, name: '4단', pct: 5, col: '#e5352b', ink: '#7a1a14' }];
  K.UNIQUE = { g: 5, name: '유니크', pct: 8, col: '#7a5cff', ink: '#3a2a8a' };

  K.EFFECTS = [
    { id: 'spark', name: '반짝', stat: '소리 크기', col: '#ffd23f' },
    { id: 'petal', name: '꽃잎', stat: '범위', col: '#ff8fc4' },
    { id: 'note', name: '음표', stat: '줍기 자석', col: '#4fc3f7' },
    { id: 'star', name: '별', stat: '이동', col: '#a46bff' },
    { id: 'rainbow', name: '무지개', stat: '큰 소리 충전', col: '#4cc93a' }];
  K.OUTFITS = ['무대 옷', '연습 옷', '축제 옷', '반짝 옷'];
  K.PLACES = [
    { id: 'plaza', name: '박동탑 광장', c1: '#ffe9b8', c2: '#e0a860' },
    { id: 'grove', name: '톱니 숲', c1: '#d8f5c0', c2: '#5fae5a' },
    { id: 'neon', name: '네온 거리', c1: '#3a3f8e', c2: '#15163a' },
    { id: 'hill', name: '별빛 언덕', c1: '#6a4fb0', c2: '#2a1a4f' }];

  K.ARTISTS = [
    { id: 'sefo', name: '세포', col: '#e5352b', dun: 'sefo_dome', play: true, set: { eff: 'rainbow', pct: 2 } },
    { id: 'gunner', name: '허조교', col: '#a7b04f', dun: 'gunner_camp', play: true, set: { eff: 'spark', pct: 2 } },
    { id: 'moshee', name: '모쉬', col: '#2fe0f0', dun: 'moshee_mirror', play: true, set: { eff: 'rainbow', pct: 2 } },
    { id: 'sseni', name: '쎄니', col: '#a46bff', dun: 'sseni_hall', play: true, kid: true, set: { eff: 'star', pct: 2 } },
    { id: 'berri', name: '베리', col: '#ff7fb6', dun: 'berri_orchard', play: true, kid: true, set: { eff: 'petal', pct: 2 } },
    { id: 'poy', name: '포이', col: '#00c853', dun: 'poy_dial', set: { eff: 'rainbow', pct: 2 } },
    { id: 'loki', name: '로키', col: '#ff9f1c', dun: 'loki_train', set: { eff: 'star', pct: 2 } },
    { id: 'killaton', name: '킬라톤', col: '#2e7d32', dun: 'killaton_jungle', set: { eff: 'note', pct: 3 } },
    { id: 'annaconda', name: '애나콘다', col: '#ff5fb8', dun: 'annaconda_stage', set: { eff: 'note', pct: 3 } },
    { id: 'haena', name: '해나', col: '#ffb300', dun: 'haena_sunrise', set: { eff: 'note', pct: 3 } },
    { id: 'deta', name: '데타', col: '#c6ff00', dun: 'deta_pool', set: { eff: 'petal', pct: 2 } },
    { id: 'rogun', name: '로건', col: '#3d7bff', dun: 'rogun_track', set: { eff: 'star', pct: 2 } },
    { id: 'woad', name: '오드', col: '#ff6f61', dun: 'woad_skate', set: { eff: 'spark', pct: 2 } }];

  K.ALL = K.ARTISTS;
  K.byId = {}; K.ALL.forEach((a) => (K.byId[a.id] = a));
  K.open = (artist) => !!K.byId[artist] && (!TG.isOpen || TG.isOpen(artist));
  K.ARTISTS = K.ALL.filter((a) => K.open(a.id));
  K.shown = (id) => K.open(id.slice(0, id.indexOf(':')));
  K.TOTAL = K.ARTISTS.length * K.PER;
  K.ownerOf = (dun) => { const a = K.ARTISTS.find((x) => x.dun === dun); return a ? a.id : null; };










  K.UQ_ART = {
    sefo: 'photo',
    gunner: 'photo',
    moshee: 'photo',
    sseni: 'char',
    berri: 'char',
    poy: 'photo',
    loki: 'photo',
    killaton: 'photo',
    annaconda: 'photo',
    haena: 'photo',
    deta: 'photo',
    rogun: 'photo',
    woad: 'photo',
  };
  K.UQ_NAME_LOGO = true;

  const UQ_TEST = {};
  try {
    const q = new URLSearchParams(location.search).get('cardart');
    if (q && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) q.split(',').forEach((t) => { const i = t.indexOf(':'), k = t.slice(0, i), v = t.slice(i + 1); if (v !== 'char' && v !== 'name') return; if (k === 'all') K.ALL.forEach((x) => (UQ_TEST[x.id] = v)); else if (K.byId[k]) UQ_TEST[k] = v; });
  } catch (e) {   }
  K.uqArt = (id) => { const a = K.byId[id]; if (!a) return 'name'; let m = UQ_TEST[id] || K.UQ_ART[id]; if (m === 'photo' && window.GZ_APP) m = 'char'; if (m === 'photo' && K.PHOTO[id]) return 'photo'; if ((m === 'photo' || m === 'char') && K.hasArt(a)) return 'char'; return 'name'; };


  K.parts = (idx) => ({ out: (idx / 20) | 0, place: ((idx / 5) | 0) % 4, eff: idx % 5 });
  K.cid = (artist, idx) => artist + ':' + idx;
  K.uid = (artist) => artist + ':U';
  K.split = (id) => { const i = id.indexOf(':'); return { artist: id.slice(0, i), idx: id.slice(i + 1) === 'U' ? 'U' : parseInt(id.slice(i + 1), 10) }; };
  K.isUnique = (id) => id.slice(-2) === ':U';
  K.name = (id) => { const s = K.split(id), a = K.byId[s.artist]; if (!a) return ''; if (s.idx === 'U') return a.name + ' 유니크'; const p = K.parts(s.idx); return a.name + ' · ' + K.OUTFITS[p.out] + ' · ' + K.PLACES[p.place].name; };
  K.effOf = (id) => { const s = K.split(id); if (s.idx === 'U') return K.EFFECTS.findIndex((e) => e.id === K.byId[s.artist].set.eff); return K.parts(s.idx).eff; };


  const blank = () => ({ v: 1, c: {}, u: {}, eq: [null, null, null], eqHid: [null, null, null], day: '', dayN: 0, got: 0, boxSeen: 0, swaps: 0, ups: 0, dupG: 0, updated: 0, alt: {}, betaGift: 0 });
  K.data = blank();
  K.load = function () {
    let d = null; try { d = JSON.parse(localStorage.getItem(K.KEY) || 'null'); } catch (e) { d = null; }
    K.data = blank();
    if (d && typeof d === 'object' && d.v === 1) { for (const k of Object.keys(K.data)) if (d[k] != null) K.data[k] = d[k]; }
    if (!K.data.c || typeof K.data.c !== 'object') K.data.c = {}; if (!K.data.u || typeof K.data.u !== 'object') K.data.u = {}; if (!K.data.alt || typeof K.data.alt !== 'object') K.data.alt = {};
    if (!Array.isArray(K.data.eq) || K.data.eq.length !== 3) K.data.eq = [null, null, null];
    if (!Array.isArray(K.data.eqHid) || K.data.eqHid.length !== 3) K.data.eqHid = [null, null, null];

    K.data.eq = K.data.eq.map((id, i) => { if (id && !K.shown(id) && K.own(id)) { K.data.eqHid[i] = id; return null; } return id && K.has(id) ? id : null; });
    K.data.eqHid = K.data.eqHid.map((id, i) => { if (!id || !K.own(id)) return null; if (!K.shown(id)) return id; if (!K.data.eq[i] && K.data.eq.indexOf(id) < 0) K.data.eq[i] = id; return null; });
    K.syncBox();
    return K.data;
  };
  K.save = function () { K.data.updated = Date.now(); try { localStorage.setItem(K.KEY, JSON.stringify(K.data)); } catch (e) {   } };
  K.reset = function () { try { localStorage.removeItem(K.KEY); } catch (e) {   } K.data = blank(); if (TG.W) K.data.boxSeen = TG.W.data.cards | 0; return K.snap(); };

  K.syncBox = function () {
    const W = TG.W; if (!W) return [];
    const pending = (W.data.cards | 0) - (K.data.boxSeen | 0), out = [];
    for (let i = 0; i < pending; i++) out.push(K.give(K.ARTISTS[(K.rng() * K.ARTISTS.length) | 0].id, null, K.roll(false)));
    if (pending > 0) { K.data.boxSeen = W.data.cards | 0; K.save(); }
    return out;
  };
  K.today = () => (TG.W ? TG.W.today() : new Date().toISOString().slice(0, 10));
  K.dayN = () => (K.data.day === K.today() ? (K.data.dayN | 0) : 0);


  K.rng = Math.random;
  K._force = [];
  K._cell = [];
  K.roll = function (uniqueOk) {
    if (K._force.length) { const f = K._force.shift(); return f === 'U' && !uniqueOk ? 4 : f; }
    const r = K.rng() * 100; let acc = 0;
    for (let g = 0; g < 4; g++) { acc += K.PROB[g]; if (r < acc) return g + 1; }
    return uniqueOk ? 'U' : 4;
  };
  K.own = (id) => (K.isUnique(id) ? !!K.data.u[K.split(id).artist] : !!K.data.c[id]);
  K.has = (id) => K.shown(id) && K.own(id);
  K.pickCell = function (artist, preferMissing) {
    if (K._cell.length) return K._cell.shift();
    if (preferMissing) { const miss = []; for (let i = 0; i < K.PER; i++) if (!K.data.c[K.cid(artist, i)]) miss.push(i); if (miss.length) return miss[(K.rng() * miss.length) | 0]; }
    return (K.rng() * K.PER) | 0;
  };


  K.give = function (artist, idx, g, preferMissing, dupGear) {
    const a = K.byId[artist]; if (!a || !K.open(artist)) return null;
    if (g === 'U') {
      if (!K.data.u[artist]) { K.data.u[artist] = 1; K.data.got++; K.save(); return { id: K.uid(artist), artist, idx: 'U', g: 5, unique: true, isNew: true, up: false, n: 1 }; }
      g = 4;
    }
    if (idx == null) idx = K.pickCell(artist, !!preferMissing);
    const id = K.cid(artist, idx); let c = K.data.c[id]; const isNew = !c;
    if (dupGear && !isNew && !(g > c.g) && K.count(artist) >= K.PER && TG.W && TG.W.gain) {
      TG.W.gain(1, K.DUP_GEAR); K.data.dupG = (K.data.dupG | 0) + K.DUP_GEAR; K.data.got++; K.save();
      return { id, artist, idx, g: c.g, got: g, unique: false, isNew: false, up: false, n: c.n, dupGear: K.DUP_GEAR };
    }
    if (!c) c = K.data.c[id] = { g: g, n: 1 }; else { c.n += 1; }
    const up = !isNew && g > c.g; if (up) c.g = g;
    K.data.got++; K.save();
    return { id, artist, idx, g: c.g, got: g, unique: false, isNew, up, n: c.n };
  };


  K.award = function (o) {
    const owner = K.ownerOf(o.dun), artist = owner || K.ARTISTS[(K.rng() * K.ARTISTS.length) | 0].id;
    const before = K.dayN(), capped = before >= K.DAY_MAX, cards = [];
    if (!capped) { cards.push(K.give(artist, null, K.roll(!!owner), false, !!o.dupGear)); K.data.day = K.today(); K.data.dayN = before + 1; }
    let boxCard = null;
    if (o.box) { boxCard = K.give(artist, null, K.roll(!!owner), false, !!o.dupGear); cards.push(boxCard); boxCard.box = true; }
    if (TG.W) K.data.boxSeen = TG.W.data.cards | 0;
    K.save();
    return { artist, artistName: K.byId[artist].name, cards, capped, dayN: K.dayN(), dayMax: K.DAY_MAX, box: !!o.box, set: K.setInfo(artist), dupGear: cards.reduce((t, c) => t + ((c && c.dupGear) | 0), 0) };
  };

  K.canSwap = (id) => { const c = K.data.c[id]; return !!c && K.shown(id) && c.n >= K.SWAP_N; };
  K.swap = function (id) {
    if (!K.canSwap(id)) return null;
    const s = K.split(id); K.data.c[id].n -= (K.SWAP_N - 1); K.data.swaps++;
    const got = K.give(s.artist, null, K.roll(false), true); got.swapFrom = id; K.save(); return got;
  };

  K.upCost = (id) => { const c = K.data.c[id]; return !c || c.g >= 4 ? 0 : K.UP_COST[c.g]; };
  K.canUp = (id) => { const n = K.upCost(id); return n > 0 && !!TG.W && TG.W.data.g[1] >= n; };
  K.upgrade = function (id) {
    const n = K.upCost(id); if (!n || !TG.W || !TG.W.spend(1, n)) return false;
    K.data.c[id].g += 1; K.data.ups++; K.save(); return true;
  };

  K.equip = function (slot, id) {
    slot |= 0; if (slot < 0 || slot > 2) return false;
    if (id == null) { K.data.eq[slot] = null; K.save(); return true; }
    if (!K.has(id)) return false;
    for (let i = 0; i < 3; i++) if (K.data.eq[i] === id) K.data.eq[i] = null;
    K.data.eq[slot] = id; K.save(); return true;
  };
  K.slotOf = (id) => K.data.eq.indexOf(id);
  K.cardPct = (id) => (K.isUnique(id) ? K.UNIQUE_PCT : K.GRADES[K.data.c[id] ? K.data.c[id].g : 1].pct);

  K.count = (artist) => { let n = 0; for (let i = 0; i < K.PER; i++) if (K.data.c[K.cid(artist, i)]) n++; return n; };
  K.total = () => { let n = 0; for (const id in K.data.c) if (K.data.c[id] && K.shown(id)) n++; return n; };
  K.setInfo = (artist) => { const n = K.count(artist), a = K.byId[artist]; return { n, fan: n >= K.SETS[0], cheer: n >= K.SETS[1], full: n >= K.SETS[2], title: n >= K.SETS[0] ? a.name + ' 팬' : null, cheerEff: a.set.eff, cheerPct: a.set.pct }; };

  K.bonusPct = function () {
    const sum = {}; K.EFFECTS.forEach((e) => (sum[e.id] = 0)); let hasU = false;
    K.data.eq.forEach((id) => { if (!id || !K.has(id)) return; if (K.isUnique(id)) hasU = true; sum[K.EFFECTS[K.effOf(id)].id] += K.cardPct(id); });
    K.ARTISTS.forEach((a) => { if (K.count(a.id) >= K.SETS[1]) sum[a.set.eff] += a.set.pct; });
    const raw = Object.assign({}, sum), one = hasU ? K.CAP.oneU : K.CAP.one, totalCap = hasU ? K.CAP.totalU : K.CAP.total;
    let total = 0; K.EFFECTS.forEach((e) => { sum[e.id] = Math.min(one, sum[e.id]); total += sum[e.id]; });
    if (total > totalCap) { const k = totalCap / total; K.EFFECTS.forEach((e) => (sum[e.id] = +(sum[e.id] * k).toFixed(2))); total = totalCap; }
    sum.raw = raw; sum.total = +total.toFixed(2); sum.hasU = hasU; sum.cap = { one, total: totalCap };
    return sum;
  };
  K.bonus = function () { const b = K.bonusPct(); const o = {}; K.EFFECTS.forEach((e) => (o[e.id] = b[e.id] / 100)); o.total = b.total / 100; return o; };
  K.snap = function () {
    const owned = {}; K.ARTISTS.forEach((a) => (owned[a.id] = K.count(a.id)));
    return { total: K.total(), max: K.TOTAL, owned, uniques: Object.keys(K.data.u).filter((a) => K.open(a)), eq: K.data.eq.slice(), bonus: K.bonusPct(), dayN: K.dayN(), dayMax: K.DAY_MAX, got: K.data.got, swaps: K.data.swaps, ups: K.data.ups, dupG: K.data.dupG | 0, boxSeen: K.data.boxSeen, key: K.KEY, cards: Object.keys(K.data.c).length };
  };
  K.card = (id) => { if (!K.has(id)) return null; const s = K.split(id); if (s.idx === 'U') return { id, artist: s.artist, idx: 'U', g: 5, n: 1, unique: true }; const c = K.data.c[id]; return { id, artist: s.artist, idx: s.idx, g: c.g, n: c.n, unique: false }; };



  K.ASSET = 'assets/cards/';
  const EFF_PATH = {
    spark: '<path d="M22 6 L25 19 L38 22 L25 25 L22 38 L19 25 L6 22 L19 19 Z" fill="#fff"/>',
    petal: '<g fill="#fff"><ellipse cx="22" cy="12" rx="5" ry="8"/><ellipse cx="22" cy="32" rx="5" ry="8"/><ellipse cx="12" cy="22" rx="8" ry="5"/><ellipse cx="32" cy="22" rx="8" ry="5"/><circle cx="22" cy="22" r="4" fill="#ffd23f"/></g>',
    note: '<path d="M18 10 v20 a5 5 0 1 1 -3 -4.6 V10 h12 v14 a5 5 0 1 1 -3 -4.6 V14 Z" fill="#fff"/>',
    star: '<path d="M22 6 L26.5 17 L38 18 L29 25.5 L32 37 L22 30.5 L12 37 L15 25.5 L6 18 L17.5 17 Z" fill="#fff"/>',
    rainbow: '<g fill="none" stroke-width="3.2" stroke-linecap="round"><path d="M8 32 a14 14 0 0 1 28 0" stroke="#ff6a4a"/><path d="M12.5 32 a9.5 9.5 0 0 1 19 0" stroke="#ffd23f"/><path d="M17 32 a5 5 0 0 1 10 0" stroke="#4fc3f7"/></g>',
  };
  K.effIcon = (eff, size) => { const e = K.EFFECTS[eff]; return '<svg class="kEff" viewBox="0 0 44 44" aria-label="' + e.name + '" role="img"' + (size ? ' width="' + size + '" height="' + size + '"' : '') + '><circle cx="22" cy="22" r="20" fill="' + e.col + '" stroke="#1b1424" stroke-width="2"/>' + EFF_PATH[e.id] + '</svg>'; };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; const f = (v) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)))); return '#' + [f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, '0')).join(''); };
  const OUT_GLOW = ['#fff3b0', '#bfe9ff', '#ffd0e8', '#fff9c4'];

  K.ART_RES = { poy: 1, loki: 1, killaton: 1, annaconda: 1, haena: 1, deta: 1, rogun: 1, woad: 1 };
  K.PHOTO = { sefo: 1, gunner: 1, moshee: 1, sseni: 1, berri: 1, poy: 1, loki: 1, killaton: 1, annaconda: 1, haena: 1, deta: 1, rogun: 1, woad: 1 };
  K.PHOTO_CHAR = false;
  K.UQ_CH = { sefo: 1, gunner: 1, moshee: 1, sseni: 1, berri: 1 };
  K.PH_FIT = { sefo: [0.003, 0.211, 0.492, 0.5657], gunner: [0.003, 0.233, 0.58, 0.4186, 1.12], moshee: [0.003, 0.277, 0.558, 0.4614, 1.2], sseni: [0.005, 0.21, 0.524, 0.4446, 1, 4], berri: [0.008, 0.211, 0.442, 0.4500, 1, 4], poy: [0.005, 0.202, 0.464, 0.4614, 0.95], loki: [0.005, 0.219, 0.506, 0.4493], killaton: [0.005, 0.241, 0.497, 0.5300], annaconda: [0.005, 0.21, 0.472, 0.4071, 0.93], haena: [0.06, 0.294, 0.6, 0.6179, 0.93, 2], deta: [0.005, 0.195, 0.512, 0.5879, 0.95], rogun: [0.005, 0.195, 0.484, 0.4564, 1.04], woad: [0.005, 0.202, 0.489, 0.4236] };
  K.LG_H = { woad: 34, loki: 15, berri: 25, deta: 32, annaconda: 25, moshee: 22 };
  K.PH_HEAD = 36; K.PH_TOP = 13;
  const phBox = (id) => { const f = K.PH_FIT[id]; if (!f) return { x: -4, y: 11, w: 108, h: 162 }; const H = K.PH_HEAD * (f[4] || 1) / (f[1] - f[0]), W = H * f[3]; return { x: 50 - f[2] * W, y: K.PH_TOP + (f[5] || 0) - f[0] * H, w: W, h: H }; };
  K.hasArt = (a) => !!(a && (a.play || K.ART_RES[a.id]));
  K.EXPRS = ['웃음', '윙크', '놀람', '신남'];
  K.exprOf = (p) => (p.place + p.eff) % 4;
  K.artFiles = (id) => { const s = K.split(id), a = K.byId[s.artist]; if (!a) return null; const p = s.idx === 'U' ? { out: 3, place: 0, eff: K.effOf(id) } : K.parts(s.idx), ch = 'ch_' + a.id + '_' + p.out + '_' + K.exprOf(p);
    return { bg: K.ASSET + 'bg_' + K.PLACES[p.place].id + '.webp', bgS: K.ASSET + 'bg_' + K.PLACES[p.place].id + '_s.webp', ch: K.hasArt(a) ? K.ASSET + ch + '.webp' : null, chS: K.hasArt(a) ? K.ASSET + ch + '_s.webp' : null, fx: K.ASSET + 'fx_' + K.EFFECTS[p.eff].id + '.webp', expr: K.EXPRS[K.exprOf(p)] }; };

  const silArt = (a, dark) => { const c = dark ? '#2a2238' : shade(a.col, -0.15); return '<g opacity="' + (dark ? '0.8' : '0.85') + '"><ellipse cx="50" cy="112" rx="22" ry="4" fill="#1b1424" opacity="0.25"/><rect x="34" y="72" width="32" height="38" rx="12" fill="' + c + '"/><rect x="25" y="78" width="9" height="20" rx="4.5" fill="' + c + '"/><rect x="66" y="78" width="9" height="20" rx="4.5" fill="' + c + '"/><circle cx="50" cy="58" r="15" fill="' + c + '"/>' + (dark ? '' : '<path d="M56 86 v12 a3.5 3.5 0 1 1 -2.2 -3.2 V84 l9 -2 v10 a3.5 3.5 0 1 1 -2.2 -3.2 V85 z" fill="#fff" opacity="0.9"/>') + '</g>'; };

  const nameArt = (a, uid, F) => {
    const lg = K.UQ_NAME_LOGO, n = Math.max(2, a.name.length), fs = Math.min(lg ? 15 : 24, (lg ? 58 : 66) / n), box = 'x="7" y="7" width="86" height="110"';
    let h = '<image href="' + K.ASSET + 'ub_' + a.id + '.webp" ' + box + ' preserveAspectRatio="xMidYMid slice"/><image href="' + F.fx + '" ' + box + ' preserveAspectRatio="xMidYMid slice" opacity="0.5"/><rect ' + box + ' fill="#17131f" opacity="0.18"/>';
    h += '<filter id="' + uid + 'ls" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="0.6" stdDeviation="0.9" flood-color="#000" flood-opacity="0.85"/></filter>';
    if (lg) {
      h += '<rect x="12" y="27" width="76" height="66" rx="8" fill="#17131f" opacity="0.62"/><rect x="12" y="27" width="76" height="66" rx="8" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.7"/><rect x="14" y="29" width="72" height="62" rx="6.5" fill="none" stroke="' + a.col + '" stroke-width="0.7" opacity="0.9"/>';
      h += '<image href="' + K.ASSET + 'lg_' + a.id + '.webp" x="18" y="31" width="64" height="32" preserveAspectRatio="xMidYMid meet" filter="url(#' + uid + 'ls)"/>';
      h += '<path d="M24 68.5 H44 M56 68.5 H76" stroke="#fff" stroke-width="0.8" opacity="0.7"/><path d="M50 64.6 L51.2 67.4 L54.2 67.6 L51.9 69.5 L52.6 72.4 L50 70.8 L47.4 72.4 L48.1 69.5 L45.8 67.6 L48.8 67.4 Z" fill="' + a.col + '" stroke="#fff" stroke-width="0.5"/>';
      h += '<text x="50" y="' + (81 + fs * 0.36).toFixed(1) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '" font-weight="900" fill="#fff" stroke="#1b1424" stroke-width="1.6" paint-order="stroke" letter-spacing="1">' + a.name + '</text>';
    } else {
      h += '<rect x="10" y="40" width="80" height="44" rx="8" fill="#17131f" opacity="0.62"/><rect x="10" y="40" width="80" height="44" rx="8" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.7"/><rect x="12" y="42" width="76" height="40" rx="6.5" fill="none" stroke="' + a.col + '" stroke-width="0.7" opacity="0.9"/>';
      h += '<text x="50" y="' + (59 + fs * 0.36).toFixed(1) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '" font-weight="900" fill="#fff" stroke="#1b1424" stroke-width="2" paint-order="stroke" letter-spacing="1.5">' + a.name + '</text>';
      h += '<path d="M24 76 H44 M56 76 H76" stroke="#fff" stroke-width="0.8" opacity="0.7"/><path d="M50 72.1 L51.2 74.9 L54.2 75.1 L51.9 77 L52.6 79.9 L50 78.3 L47.4 79.9 L48.1 77 L45.8 75.1 L48.8 74.9 Z" fill="' + a.col + '" stroke="#fff" stroke-width="0.5"/>';
    }
    return h + '<rect x="7" y="92" width="86" height="25" fill="url(#' + uid + 'v)" opacity="0.6"/><rect ' + box + ' fill="url(#' + uid + 'h)"/>';
  };
  let artN = 0; const artCache = {};

  K.art = function (id, g, size) {
    const key = id + '/' + g + '/' + (size || 0); if (artCache[key]) return artCache[key];
    const s = K.split(id), a = K.byId[s.artist] || K.ARTISTS[0], unique = s.idx === 'U', p = unique ? { out: 3, place: 0, eff: K.effOf(id) } : K.parts(s.idx);
    const G = unique ? K.UNIQUE : K.GRADES[g || 1], uid = 'ka' + (artN++), locked = g === 0, F = K.artFiles(id);
    const UM = unique && !locked ? K.uqArt(a.id) : null, UP = UM === 'photo', NM = UM === 'name', UC = UM === 'char' && !!K.UQ_CH[a.id];
    let h = '<svg class="kArt' + (locked ? ' lock' : '') + '" viewBox="0 0 100 140" role="img" aria-label="' + (locked ? '아직 없는 카드' : K.name(id)) + '"' + (size ? ' width="' + size + '" height="' + Math.round(size * 1.4) + '"' : '') + '>';
    h += '<defs><linearGradient id="' + uid + 'f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + shade(G.col, 0.55) + '"/><stop offset="0.45" stop-color="' + G.col + '"/><stop offset="1" stop-color="' + shade(G.col, -0.35) + '"/></linearGradient>'
      + (unique ? '<linearGradient id="' + uid + 'u" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset="0.5" stop-color="#7a5cff"/><stop offset="1" stop-color="#2fe0f0"/></linearGradient>' : '')
      + '<radialGradient id="' + uid + 'g" cx="0.5" cy="0.62" r="0.5"><stop offset="0" stop-color="' + OUT_GLOW[p.out] + '" stop-opacity="0.85"/><stop offset="1" stop-color="' + OUT_GLOW[p.out] + '" stop-opacity="0"/></radialGradient>'
      + ((UP || UC) ? '<filter id="' + uid + 'k" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="g"/><feFlood flood-color="#fff" flood-opacity="0.75"/><feComposite in2="g" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' : '')
      + ((UP || NM || UC) ? '<linearGradient id="' + uid + 'h" x1="0" y1="0" x2="1" y2="1"><stop offset="0.3" stop-color="#fff" stop-opacity="0"/><stop offset="0.42" stop-color="#fff" stop-opacity="0.22"/><stop offset="0.5" stop-color="#fff" stop-opacity="0"/></linearGradient>' : '')
      + ((UP || NM || UC) ? '<linearGradient id="' + uid + 'v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17131f" stop-opacity="0"/><stop offset="1" stop-color="#17131f" stop-opacity="0.9"/></linearGradient>' : '')
      + '<clipPath id="' + uid + 'c"><rect x="7" y="7" width="86" height="110" rx="6"/></clipPath>'
      + (locked ? '<filter id="' + uid + 's" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 0.16  0 0 0 0 0.13  0 0 0 0 0.22  0 0 0 0.85 0"/></filter>' : '')
      + (unique ? '<filter id="' + uid + 'b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>' : '') + '</defs>';

    h += '<rect x="1.5" y="1.5" width="97" height="137" rx="10" fill="' + (unique ? 'url(#' + uid + 'u)' : 'url(#' + uid + 'f)') + '" stroke="#1b1424" stroke-width="3"/>';
    h += '<rect x="5" y="5" width="90" height="114" rx="7.5" fill="none" stroke="' + (unique ? '#fff' : shade(G.col, 0.7)) + '" stroke-width="1.2" opacity="0.9"/>';

    h += '<g clip-path="url(#' + uid + 'c)">';
    const PH = UP ? K.ASSET + 'pc_' + a.id + '.webp' : null;
    if (PH) h += '<image href="' + K.ASSET + 'ub_' + a.id + '.webp" x="7" y="7" width="86" height="110" preserveAspectRatio="xMidYMid slice"/>' + '<image href="' + F.fx + '" x="7" y="7" width="86" height="110" preserveAspectRatio="xMidYMid slice" opacity="0.5"/>' + (() => { const b = phBox(a.id), at = 'x="' + b.x.toFixed(2) + '" y="' + b.y.toFixed(2) + '" width="' + b.w.toFixed(2) + '" height="' + b.h.toFixed(2) + '"'; return '<linearGradient id="' + uid + 'pf"><stop offset="0" stop-color="#000"/><stop offset="0.1" stop-color="#fff"/><stop offset="0.9" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="' + uid + 'pm"><rect ' + at + ' fill="url(#' + uid + 'pf)"/></mask><g mask="url(#' + uid + 'pm)"><image href="' + PH + '" ' + at + ' preserveAspectRatio="none" filter="url(#' + uid + 'k)"/></g>'; })() + '<rect x="7" y="92" width="86" height="25" fill="url(#' + uid + 'v)"/><rect x="7" y="7" width="86" height="110" fill="url(#' + uid + 'h)"/>';
    else if (UC) h += '<image href="' + K.ASSET + 'ub_' + a.id + '.webp" x="7" y="7" width="86" height="110" preserveAspectRatio="xMidYMid slice"/>' + (K.EFFECTS[p.eff].id === 'rainbow' ? '' : '<image href="' + F.fx + '" x="7" y="7" width="86" height="110" preserveAspectRatio="xMidYMid slice" opacity="0.45"/>') + '<image href="' + K.ASSET + 'uc_' + a.id + '.webp" x="13" y="9" width="74" height="93" preserveAspectRatio="xMidYMid meet" filter="url(#' + uid + 'k)"/><rect x="7" y="78" width="86" height="39" fill="url(#' + uid + 'v)"/><rect x="7" y="7" width="86" height="110" fill="url(#' + uid + 'h)"/>';
    else if (NM) h += nameArt(a, uid, F);
    else h += '<image href="' + F.bg + '" x="7" y="7" width="86" height="110" preserveAspectRatio="xMidYMid slice"' + (locked ? ' opacity="0.4"' : '') + '/>';
    if (!locked && !PH && !NM && !UC) h += '<ellipse cx="50" cy="78" rx="40" ry="42" fill="url(#' + uid + 'g)"/>';
    if (!locked && !PH && !NM && !UC) h += '<ellipse cx="50" cy="113" rx="24" ry="4.5" fill="#1b1424" opacity="0.28"/>';
    if (unique && !locked && F.ch && !PH && !NM && !UC) h += '<image href="' + F.ch + '" x="-14" y="-6" width="128" height="120" preserveAspectRatio="xMidYMin slice" opacity="0.38" filter="url(#' + uid + 'b)"/>';
    if (F.ch && PH && K.PHOTO_CHAR) h += '<image href="' + F.ch + '" x="40" y="42" width="58" height="74" preserveAspectRatio="xMidYMax meet"/>';
    else if (F.ch && !PH && !NM && !UC) h += '<image href="' + F.ch + '" x="7" y="12" width="86" height="104" preserveAspectRatio="xMidYMax meet"' + (locked ? ' filter="url(#' + uid + 's)"' : '') + '/>';
    else if (!PH && !NM && !UC) h += silArt(a, locked);
    if (!locked && !PH && !NM && !UC) h += '<image href="' + F.fx + '" x="7" y="7" width="86" height="110" preserveAspectRatio="xMidYMid slice" opacity="0.68"/>';
    h += '</g>';
    if (locked) h += '<rect x="7" y="7" width="86" height="110" rx="6" fill="#2a2238" opacity="0.35"/><text x="50" y="72" text-anchor="middle" font-size="28" font-weight="900" fill="#fff" stroke="#1b1424" stroke-width="1.5" paint-order="stroke">?</text>';

    if (!locked && (unique || g >= 3)) { const gem = unique ? '#fff' : shade(G.col, 0.75); [[7.5, 7.5], [92.5, 7.5], [7.5, 116.5], [92.5, 116.5]].forEach((c) => { h += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="2.6" fill="' + gem + '" stroke="#1b1424" stroke-width="1"/>'; }); }
    if (PH || UC) h += '<filter id="' + uid + 'ls" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="0.6" stdDeviation="0.9" flood-color="#000" flood-opacity="0.85"/></filter><image href="' + K.ASSET + 'lg_' + a.id + '.webp" x="16" y="' + (115 - (K.LG_H[a.id] || 19)) + '" width="68" height="' + (K.LG_H[a.id] || 19) + '" preserveAspectRatio="xMidYMid meet" filter="url(#' + uid + 'ls)"/>';
    else if (!NM) h += '<g transform="' + 'translate(66 10) scale(0.6)' + '">' + K.effIcon(p.eff).replace('<svg class="kEff" viewBox="0 0 44 44"', '<svg viewBox="0 0 44 44" width="44" height="44"') + '</g>';
    h += '<rect x="7" y="117" width="86" height="17" rx="4" fill="#fff6e0" stroke="#1b1424" stroke-width="1.5"/>';
    const uqN = unique && !locked && TG.U && TG.U.DEFS[a.id] ? TG.U.DEFS[a.id].name : null;
    h += '<text x="50" y="129.5" text-anchor="middle" font-size="' + (uqN ? 8.2 : 9.5) + '" font-weight="900" fill="#1b1424"' + (uqN && (a.name.length + uqN.length) > 8 ? ' textLength="78" lengthAdjust="spacingAndGlyphs"' : '') + '>' + (locked ? '?' : unique ? a.name + ' 유니크' + (uqN ? ' · ' + uqN : '') : F.ch ? a.name + ' · ' + K.OUTFITS[p.out] : a.name + ' · 곧 만나요') + '</text>';
    if (!locked) h += '<text x="12" y="19" font-size="9" font-weight="900" fill="' + G.ink + '" stroke="#fff" stroke-width="2.4" paint-order="stroke">' + (unique ? '★' : G.name) + '</text>';
    h += '</svg>';
    return (artCache[key] = h);
  };



  K.BETA_KEY = 'ez_beta_cards';
  K.BETA_HEROES = ['sefo', 'gunner', 'moshee', 'sseni', 'berri'].filter((h) => K.open(h));
  K.BETA_LIST = (() => { const a = []; K.BETA_HEROES.forEach((h, k) => { [[0, k % 4, k % 5], [1, (k + 1) % 4, (k + 2) % 5], [2, (k + 2) % 4, (k + 4) % 5]].forEach(([o, p, e]) => a.push(K.cid(h, o * 20 + p * 5 + e))); }); return a; })();
  K.BETA_TRIPLE = K.BETA_LIST[0];
  K.giftNew = null;
  K.betaGift = function () {
    if (!(TG.beta && TG.beta())) return null;
    let seen = true; try { seen = !!localStorage.getItem(K.BETA_KEY); } catch (e) {   }
    if (seen || (K.data.betaGift | 0)) return null;
    let n = 0;
    K.BETA_LIST.forEach((id) => { const s = K.split(id), reps = id === K.BETA_TRIPLE ? 3 : 1; for (let r = 0; r < reps; r++) { K.give(s.artist, s.idx, 1); n++; } });
    K.data.betaGift = K.BETA_LIST.length; K.save();
    try { localStorage.setItem(K.BETA_KEY, '1'); } catch (e) {   }
    K.giftNew = { kinds: K.BETA_LIST.length, cards: n };
    try { if (TG.H && TG.H.hubRefresh && TG.H.title && !TG.H.title.classList.contains('hide')) TG.H.hubRefresh(true, false); } catch (e) {   }
    return K.giftNew;
  };
  K.betaMsg = () => '환영 카드 ' + K.BETA_LIST.length + '장 받았어! 「카드」 단추를 눌러 봐~';
  K.probText = () => '받을 때 등급: 1단 ' + K.PROB[0] + '% · 2단 ' + K.PROB[1] + '% · 3단 ' + K.PROB[2] + '% · 4단 ' + K.PROB[3] + '% · 유니크 ' + K.PROB[4] + '%(그 아티스트 던전에서만 · 보장 없음)';
  K.load();
  K.betaGift();
})();
