



(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const AR = (TG.AR = {});
  const W = 40, D = 28;
  AR.W = W; AR.D = D;
  AR.bx = W / 2 - 0.9; AR.bz = D / 2 - 0.9;
  AR.colliders = [];
  AR.maps = {}; AR.mapId = 'pipe'; AR.map = null;
  AR.towerPos = new T.Vector3(0, 0, -5.2);
  AR.manholes = [[0, 6.2], [-10.5, 1.5], [10.5, -1.5], [-3, -12], [4, 12.2]];
  AR.vents = [[-16.8, -10.8], [16.8, -10.8], [-16.8, 11], [16.8, 11]];
  AR.vents2 = [[-9.8, 5.6], [12.0, -4.6], [-4.2, 4.6], [15.6, -2.4]];

  const FG = { R: 2.0, r: 1.25, d: 2.98, N: 14, n: 9 };
  AR.floorGears = [[4.7, 4.9, 3.665], [-12.2, -7.0, 0.558], [11.2, 7.6, 2.269]];

  const RAIL = { x: 13.2, z0: -10.2, z1: 9.4, rad: 2.6 };

  const CRATES = [[-14.2, 8.6, 0.2], [-15.9, 9.9, -0.35], [14.6, -8.6, 0.4], [16.4, 9.6, 0.1],
    [-6.6, 7.4, 0.3], [-13.4, -3.4, 0.08], [13.2, 3.6, -0.1], [7.4, 1.6, -0.3], [-8.6, -8.2, 0.5]];
  const SPEAKERS = [[14.6, 10.6, -2.5], [-15.6, -8.8, 0.7], [-17.2, 2.6, 1.6],
    [7.6, 7.6, -0.5], [-7.6, -2.2, 0.5], [9.6, -8.0, -0.3]];
  const INNER = [CRATES[4], CRATES[5], CRATES[6], CRATES[7], CRATES[8], SPEAKERS[3], SPEAKERS[4], SPEAKERS[5]];

  const BARS = [[-9.0, -2.0, -1, 0], [7.6, 3.0, 0, 1], [-5.2, 7.6, 1, 0]];
  const PLANTERS = [[-17.6, -6], [17.6, 6], [-17.6, 6.5], [17.6, -6.5], [-9, 12.5], [9, 12.5], [-9, -12.5], [9, -12.5]];
  const LAMPS = [[-14, -13.3, 0], [-5, -13.3, 0], [5, -13.3, 0], [14, -13.3, 0], [-19.3, -6.5, Math.PI / 2], [-19.3, 6.5, Math.PI / 2], [19.3, -6.5, -Math.PI / 2], [19.3, 6.5, -Math.PI / 2]];

  AR.SPOTS = { crates: CRATES, speakers: SPEAKERS, bars: BARS, planters: PLANTERS, lamps: LAMPS, vents: AR.vents, vents2: AR.vents2, tower: AR.towerPos, R: { crate: 1.0, speaker: 1.05, bar: 0.42, planter: 0.7, lamp: 0.6, vent: 0.9, tower: 4.3 } };


  const TS = 2 / 3;

  const TILE = { red: ['#c25340', '#c85945', '#bb4d3b'], cream: ['#e3cd9f', '#e8d3a7', '#ddc696'], groutR: '#9c3f2e', groutC: '#bfa67c' };
  const TILE_FAR = 'vec3(0.65, 0.34, 0.22)';

  function tileTex() {
    const S = 64, N = 8;
    const t = TG.R.canvasTex(S * N, S * N, (c) => {
      let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const dk = (i + j) % 2 === 0, v = rnd();
        const base = dk ? TILE.red[(v * 3) | 0] : TILE.cream[(v * 3) | 0];
        const x = i * S, y = j * S;
        c.fillStyle = dk ? TILE.groutR : TILE.groutC; c.fillRect(x, y, S, S);
        c.fillStyle = base; c.fillRect(x + 2, y + 2, S - 4, S - 4);
        c.fillStyle = dk ? 'rgba(255,205,180,0.20)' : 'rgba(255,255,245,0.34)'; c.fillRect(x + 2, y + 2, S - 4, 3); c.fillRect(x + 2, y + 2, 3, S - 4);
        c.fillStyle = dk ? 'rgba(90,30,20,0.18)' : 'rgba(130,100,65,0.16)'; c.fillRect(x + 2, y + S - 5, S - 4, 3); c.fillRect(x + S - 5, y + 2, 3, S - 4);
        if (v > 0.72) { c.fillStyle = 'rgba(120,60,40,0.07)'; c.beginPath(); c.arc(x + 14 + rnd() * (S - 28), y + 14 + rnd() * (S - 28), 4 + rnd() * 6, 0, 6.3); c.fill(); }
      }
    }, { repeat: true });
    t.anisotropy = TG.R.maxAniso || 8;
    return t;
  }

  function floorDecoTex() {
    const PPU = 51.2, w = Math.round(W * PPU), h = Math.round(D * PPU);
    return TG.R.canvasTex(w, h, (c) => {
      let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const X = (x) => (x + W / 2) * PPU, Z = (z) => (z + D / 2) * PPU, u = PPU;
      const tx = X(AR.towerPos.x), tz = Z(AR.towerPos.z);

      c.fillStyle = 'rgba(120,70,48,0.10)'; c.beginPath(); c.arc(tx, tz, 10.9 * u, 0, 6.3); c.fill();

      let g = c.createRadialGradient(tx, tz, 4.9 * u, tx, tz, 6.6 * u); g.addColorStop(0, 'rgba(60,35,40,0.30)'); g.addColorStop(1, 'rgba(60,35,40,0)');
      c.fillStyle = g; c.beginPath(); c.arc(tx, tz, 6.6 * u, 0, 6.3); c.fill();

      const band = (r0, r1, n) => {
        c.lineWidth = (r1 - r0) * u; c.strokeStyle = '#b8a688'; c.beginPath(); c.arc(tx, tz, ((r0 + r1) / 2) * u, 0, 6.3); c.stroke();
        for (let k = 0; k < n; k++) {
          const a0 = (k / n) * 6.2832, a1 = ((k + 1) / n) * 6.2832 - 0.012;
          c.fillStyle = ['#d3c4a4', '#cab999', '#d9cbad'][(rnd() * 3) | 0];
          c.beginPath(); c.arc(tx, tz, (r1 - 0.05) * u, a0, a1); c.arc(tx, tz, (r0 + 0.05) * u, a1, a0, true); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(255,250,235,0.35)'; c.lineWidth = 2; c.beginPath(); c.arc(tx, tz, (r1 - 0.1) * u, a0 + 0.004, a1 - 0.004); c.stroke();
        }
        c.lineWidth = 4; c.strokeStyle = '#9d7f3c'; [r0 - 0.07, r1 + 0.07].forEach((r) => { c.beginPath(); c.arc(tx, tz, r * u, 0, 6.3); c.stroke(); });
      };
      band(5.25, 6.05, 54);
      band(10.5, 11.3, 96);

      const rr = (inset) => { const x0 = X(-RAIL.x) + inset * u, x1 = X(RAIL.x) - inset * u, y0 = Z(RAIL.z0) + inset * u, y1 = Z(RAIL.z1) - inset * u, r = (RAIL.rad - inset) * u;
        c.beginPath(); c.moveTo(x0 + r, y0); c.lineTo(x1 - r, y0); c.arc(x1 - r, y0 + r, r, -1.5708, 0); c.lineTo(x1, y1 - r); c.arc(x1 - r, y1 - r, r, 0, 1.5708); c.lineTo(x0 + r, y1); c.arc(x0 + r, y1 - r, r, 1.5708, 3.1416); c.lineTo(x0, y0 + r); c.arc(x0 + r, y0 + r, r, 3.1416, 4.7124); c.closePath(); };
      c.lineCap = 'butt';
      rr(0); c.strokeStyle = 'rgba(70,45,40,0.28)'; c.lineWidth = 1.06 * u; c.stroke();
      rr(0); c.setLineDash([0.2 * u, 0.46 * u]); c.strokeStyle = '#8a6a4c'; c.lineWidth = 0.92 * u; c.stroke();
      rr(0); c.strokeStyle = 'rgba(255,235,200,0.25)'; c.lineWidth = 0.80 * u; c.setLineDash([0.05 * u, 0.61 * u]); c.stroke(); c.setLineDash([]);
      [-0.28, 0.28].forEach((o) => {
        rr(o); c.strokeStyle = '#4a3320'; c.lineWidth = 0.19 * u; c.stroke();
        rr(o); c.strokeStyle = '#c9a23a'; c.lineWidth = 0.115 * u; c.stroke();
        rr(o - 0.02); c.strokeStyle = 'rgba(255,236,160,0.75)'; c.lineWidth = 0.03 * u; c.stroke();
      });

      const PIT = '#8c6549';
      const pit = (gx, gz, R) => {
        const px = X(gx), pz = Z(gz);
        c.fillStyle = PIT; c.beginPath(); c.arc(px, pz, (R + 0.2) * u, 0, 6.3); c.fill();
        c.strokeStyle = '#4a3320'; c.lineWidth = 0.22 * u; c.beginPath(); c.arc(px, pz, (R + 0.2) * u, 0, 6.3); c.stroke();
        c.strokeStyle = '#c9a23a'; c.lineWidth = 0.13 * u; c.beginPath(); c.arc(px, pz, (R + 0.2) * u, 0, 6.3); c.stroke();
        c.strokeStyle = 'rgba(255,236,160,0.7)'; c.lineWidth = 0.03 * u; c.beginPath(); c.arc(px, pz, (R + 0.23) * u, 3.4, 5.2); c.stroke();
        for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.2832 + 0.39; c.fillStyle = '#6b4f22'; c.beginPath(); c.arc(px + TG.dm.cos(a) * (R + 0.2) * u, pz + TG.dm.sin(a) * (R + 0.2) * u, 0.05 * u, 0, 6.3); c.fill(); }
        c.fillStyle = '#4a3320'; c.beginPath(); c.arc(px, pz, R * 0.2 * u, 0, 6.3); c.fill();
        c.fillStyle = '#c46a3a'; c.beginPath(); c.arc(px, pz, R * 0.2 * u - 3, 0, 6.3); c.fill();
        c.fillStyle = '#ffd966'; c.beginPath(); c.arc(px - R * 0.05 * u, pz - R * 0.05 * u, R * 0.06 * u, 0, 6.3); c.fill();
      };
      AR.floorGears.forEach(([gx, gz, th]) => { pit(gx, gz, FG.R); });
      AR.floorGears.forEach(([gx, gz, th]) => { pit(gx + TG.dm.cos(th) * FG.d, gz + TG.dm.sin(th) * FG.d, FG.r); });

      AR.floorGears.forEach(([gx, gz, th]) => { const mx = gx + TG.dm.cos(th) * (FG.R - 0.05), mz = gz + TG.dm.sin(th) * (FG.R - 0.05); c.fillStyle = PIT; c.beginPath(); c.arc(X(mx), Z(mz), 0.42 * u, 0, 6.3); c.fill(); });

      AR.vents2.forEach(([vx, vz]) => { const q = c.createRadialGradient(X(vx), Z(vz), 0.8 * u, X(vx), Z(vz), 1.7 * u); q.addColorStop(0, 'rgba(60,40,50,0.22)'); q.addColorStop(1, 'rgba(60,40,50,0)'); c.fillStyle = q; c.beginPath(); c.arc(X(vx), Z(vz), 1.7 * u, 0, 6.3); c.fill(); });

      const bw = 2 * TS * u, sl = 2 * TS * u;
      const slab = (x, y, ww, hh) => { c.fillStyle = '#ac9a7c'; c.fillRect(x, y, ww, hh); c.fillStyle = ['#cdbe9f', '#c5b595', '#d2c4a6'][(rnd() * 3) | 0]; c.fillRect(x + 2, y + 2, ww - 4, hh - 4); c.fillStyle = 'rgba(255,252,240,0.32)'; c.fillRect(x + 2, y + 2, ww - 4, 3); };
      for (let x = 0; x < w; x += sl) { slab(x, 0, sl, bw / 2); slab(x - sl / 2, bw / 2, sl, bw / 2); slab(x, h - bw / 2, sl, bw / 2); slab(x - sl / 2, h - bw, sl, bw / 2); }
      for (let y = bw; y < h - bw; y += sl) { slab(0, y, bw / 2, sl); slab(bw / 2, y - sl / 2, bw / 2, sl); slab(w - bw / 2, y, bw / 2, sl); slab(w - bw, y - sl / 2, bw / 2, sl); }
      c.strokeStyle = '#9d7f3c'; c.lineWidth = 5; c.strokeRect(bw + 3, bw + 3, w - 2 * bw - 6, h - 2 * bw - 6);
      c.strokeStyle = 'rgba(70,45,30,0.35)'; c.lineWidth = 2; c.strokeRect(bw + 8, bw + 8, w - 2 * bw - 16, h - 2 * bw - 16);

      const sh = 2.6 * u;
      [[0, 0, 0, sh, 0, 0, w, sh], [0, h, 0, h - sh, 0, h - sh, w, sh], [0, 0, sh, 0, 0, 0, sh, h], [w, 0, w - sh, 0, w - sh, 0, sh, h]].forEach(([x0, y0, x1, y1, rx, ry, rw, rh]) => {
        const q = c.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(70,40,45,0.22)'); q.addColorStop(1, 'rgba(70,40,45,0)'); c.fillStyle = q; c.fillRect(rx, ry, rw, rh);
      });
    });
  }
  function cobbleTex() {
    return TG.R.canvasTex(256, 256, (c) => {
      c.fillStyle = '#a89679'; c.fillRect(0, 0, 256, 256);
      let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const x = i * 32 + (j % 2) * 16, y = j * 32;
        c.fillStyle = ['#c4b596', '#bcab8b', '#cbbd9f'][(rnd() * 3) | 0];
        c.beginPath(); c.roundRect ? c.roundRect(x + 2, y + 2, 28, 28, 7) : c.rect(x + 2, y + 2, 28, 28); c.fill();
        c.fillStyle = 'rgba(255,250,235,0.3)'; c.fillRect(x + 5, y + 4, 20, 3);
      }
    }, { repeat: true });
  }
  function grassTex() {
    return TG.R.canvasTex(256, 256, (c) => {
      c.fillStyle = '#86b266'; c.fillRect(0, 0, 256, 256);
      let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let k = 0; k < 220; k++) { c.fillStyle = rnd() < 0.5 ? 'rgba(80,130,60,0.3)' : 'rgba(160,200,115,0.3)'; c.beginPath(); c.arc(rnd() * 256, rnd() * 256, 3 + rnd() * 8, 0, 6.3); c.fill(); }
    }, { repeat: true });
  }
  function roofTex() {
    return TG.R.canvasTex(128, 128, (c) => {
      c.fillStyle = '#9a4337'; c.fillRect(0, 0, 128, 128);
      for (let col = 0; col < 4; col++) for (let row = 0; row < 5; row++) {
        const x = col * 32, y = row * 32;
        c.fillStyle = (row + col) % 3 ? '#bf5a48' : '#b55241';
        c.beginPath(); c.moveTo(x + 2, y); c.lineTo(x + 2, y + 18); c.quadraticCurveTo(x + 16, y + 34, x + 30, y + 18); c.lineTo(x + 30, y); c.fill();
        c.fillStyle = 'rgba(255,190,150,0.4)'; c.fillRect(x + 6, y + 2, 4, 14);
      }
    }, { repeat: true });
  }

  function manholeTex() {
    return TG.R.canvasTex(512, 512, (c) => {
      c.translate(256, 256);
      const ring = (r, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, 6.3); c.stroke(); };
      c.fillStyle = '#2a1c20'; c.fillRect(-256, -256, 512, 512);
      c.fillStyle = '#a87b2c'; c.beginPath(); c.arc(0, 0, 234, 0, 6.3); c.fill();
      c.fillStyle = '#d2a93e'; c.beginPath(); c.arc(0, 0, 226, 0, 6.3); c.fill();
      ring(184, 7, '#7c5a1e');
      c.fillStyle = '#c0962f'; c.beginPath(); c.arc(0, 0, 180, 0, 6.3); c.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832 + 0.39, x = TG.dm.cos(a) * 206, y = TG.dm.sin(a) * 206;
        c.fillStyle = '#6b4a16'; c.beginPath(); c.arc(x + 1.5, y + 2.5, 13, 0, 6.3); c.fill();
        c.fillStyle = '#e6c25a'; c.beginPath(); c.arc(x, y, 11.5, 0, 6.3); c.fill();
        c.fillStyle = '#fff0b0'; c.beginPath(); c.arc(x - 3.5, y - 4, 4.5, 0, 6.3); c.fill();
      }

      c.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.2832, r0 = i % 2 ? 112 : 96, r1 = 160;
        c.strokeStyle = '#7c5a1e'; c.lineWidth = 15; c.beginPath(); c.moveTo(TG.dm.cos(a) * r0, TG.dm.sin(a) * r0); c.lineTo(TG.dm.cos(a) * r1, TG.dm.sin(a) * r1); c.stroke();
        c.strokeStyle = '#dcb548'; c.lineWidth = 7; c.beginPath(); c.moveTo(TG.dm.cos(a) * r0 - 2, TG.dm.sin(a) * r0 - 3); c.lineTo(TG.dm.cos(a) * r1 - 2, TG.dm.sin(a) * r1 - 3); c.stroke();
      }

      c.fillStyle = '#6b4a16'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.2832, r = (i % 4 < 2) ? 78 : 62; c.lineTo(TG.dm.cos(a) * r, TG.dm.sin(a) * r); } c.closePath(); c.fill();
      c.fillStyle = '#c46a3a'; c.beginPath(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.2832, r = (i % 4 < 2) ? 71 : 56; c.lineTo(TG.dm.cos(a) * r, TG.dm.sin(a) * r); } c.closePath(); c.fill();
      c.fillStyle = '#6b4a16'; c.beginPath(); c.arc(0, 0, 24, 0, 6.3); c.fill();
      c.fillStyle = '#e6c25a'; c.beginPath(); c.arc(0, 0, 17, 0, 6.3); c.fill();

      c.strokeStyle = 'rgba(255,244,190,0.55)'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 219, 3.5, 5.0); c.stroke();
    });
  }
  function ventTex() {
    return TG.R.canvasTex(256, 256, (c) => {
      c.translate(128, 128);
      c.fillStyle = '#2a1c20'; c.beginPath(); c.arc(0, 0, 126, 0, 6.3); c.fill();
      c.fillStyle = '#c9a23a'; c.beginPath(); c.arc(0, 0, 119, 0, 6.3); c.fill();
      c.fillStyle = '#2a2433'; c.beginPath(); c.arc(0, 0, 100, 0, 6.3); c.fill();
      c.strokeStyle = '#6e6480'; c.lineWidth = 12;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 26, -Math.sqrt(10000 - i * i * 676)); c.lineTo(i * 26, Math.sqrt(10000 - i * i * 676)); c.stroke(); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; c.fillStyle = '#6b4a16'; c.beginPath(); c.arc(TG.dm.cos(a) * 110, TG.dm.sin(a) * 110, 6, 0, 6.3); c.fill(); }
    });
  }



  const PAL = {
    stone: 0xc6b798, stone2: 0xad9c7e, brass: 0xba9a4c, copper: 0xb0714e, wall: 0xe2d8c2, wall2: 0xd4ba96, brick: 0xae6050,
    wood: 0x7a5538, leaf: 0x7fa862, leaf2: 0x689455, trunk: 0x72503c, iron: 0x4d4660, flowerR: 0xd27680, flowerY: 0xd9bd66, win: 0xffd27a,
  };
  const lists = { near: [], far: [], roof: [] };
  const colCache = {};

  function add(key, geo, x, y, z, ry, sx, sy, sz, rx, rz, grp) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const textured = key === 'roof';
    for (const k of Object.keys(g.attributes)) if (!(k === 'position' || k === 'normal' || (textured && k === 'uv'))) g.deleteAttribute(k);
    const m = new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
    g.applyMatrix4(m);
    if (textured) { lists.roof.push(g); return; }
    let hex = key, k = key === 'win' ? 1.7 : 1;
    if (typeof key === 'object') { hex = key.hex; k = key.k || 1; } else if (typeof key === 'string') hex = PAL[key];
    const c = colCache[hex] || (colCache[hex] = new T.Color(hex));
    const n = g.getAttribute('position').count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r * k; arr[i * 3 + 1] = c.g * k; arr[i * 3 + 2] = c.b * k; }
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    lists[grp || 'near'].push(g);
  }
  const addFar = (key, geo, x, y, z, ry, sx, sy, sz, rx, rz) => add(key, geo, x, y, z, ry, sx, sy, sz, rx, rz, 'far');

  function mergeLists(parent, roofMat, o) {
    const R = TG.R, out = { near: null, far: null, roof: null };
    const fm = flatMat();
    [['near', fm, true], ['far', fm, false], ['roof', roofMat, false]].forEach(([key, mat, shadow]) => {
      if (!lists[key].length || !mat) return;
      const geo = T.BufferGeometryUtils.mergeGeometries(lists[key], false);
      if (!geo) return;
      geo.computeBoundingSphere();
      const m = new T.Mesh(geo, mat);
      m.castShadow = shadow && !(o && o.noShadow); m.receiveShadow = true;
      parent.add(m); R.addOutline(m, (o && o.outline) || 0.9);
      out[key] = m;
    });
    lists.near.length = lists.far.length = lists.roof.length = 0;
    return out;
  }
  const flatMat = () => { const m = TG.R.toon({ color: 0xffffff, rim: 0.28, sat: 0.92 }); m.vertexColors = true; return m; };
  function prism() {
    let g = new T.CylinderGeometry(1, 1, 1, 3, 1);
    g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(0, 0.5, 0);
    g.scale(1, 1 / 1.5, 1 / 0.866);
    g = g.toNonIndexed(); g.computeVertexNormals();
    return g;
  }
  function gearGeo(R, r, teeth, depth) {
    const s = new T.Shape();
    const N = teeth * 4;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, k = i % 4;
      const rad = k === 0 || k === 3 ? r : R;
      const x = TG.dm.cos(a) * rad, y = TG.dm.sin(a) * rad;
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    const hole = new T.Path(); hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true); s.holes.push(hole);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.6, hp = new T.Path(); hp.absarc(TG.dm.cos(a) * r * 0.64, TG.dm.sin(a) * r * 0.64, r * 0.19, 0, Math.PI * 2, true); s.holes.push(hp); }
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -depth / 2);
    return g;
  }


  function flatGearGeo(teeth, root) {
    const s = new T.Shape(), p = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i++) {
      const a = i * p;
      [[-0.27, root], [-0.17, 1], [0.17, 1], [0.27, root]].forEach(([k, rad], j) => { const x = TG.dm.cos(a + k * p) * rad, y = TG.dm.sin(a + k * p) * rad; if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y); });
    }
    s.closePath();
    const hole = new T.Path(); hole.absarc(0, 0, 0.24, 0, Math.PI * 2, true); s.holes.push(hole);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3, hp = new T.Path(); hp.absarc(TG.dm.cos(a) * 0.55, TG.dm.sin(a) * 0.55, 0.15, 0, Math.PI * 2, true); s.holes.push(hp); }
    const g = new T.ShapeGeometry(s, 5);
    g.rotateX(-Math.PI / 2);
    return g;
  }

  const tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpS = new T.Vector3(), tmpP = new T.Vector3();
  AR.gears = [];
  AR.lamps = [];


  const culled = [];
  const frustum = new T.Frustum(), pm = new T.Matrix4(), sphere = new T.Sphere();
  function inst(src, list, o) {
    o = o || {};
    const im = new T.InstancedMesh(src.geo, src.mat, list.length);
    im.castShadow = o.shadow !== false; im.receiveShadow = true; im.frustumCulled = false;
    (o.parent || TG.R.scene).add(im); TG.R.addOutline(im, o.outline || 0.8);
    const rad = src.geo.boundingSphere.radius, cy = src.geo.boundingSphere.center.y;
    const e = { im, mats: [], ctr: [], rad: [], key: '', margin: o.margin != null ? o.margin : 2.5, map: o.map || null };
    list.forEach((p) => {
      const sc = p[3] || 1;
      e.mats.push(new T.Matrix4().compose(tmpP.set(p[0], p[4] || 0, p[1]), tmpQ.setFromEuler(tmpE.set(0, p[2], 0)), tmpS.set(sc, sc, sc)));
      e.ctr.push(new T.Vector3(p[0], (p[4] || 0) + cy * sc, p[1])); e.rad.push(rad * sc);
    });
    culled.push(e);
    return im;
  }

  AR.cull = function (cam) {
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const e of culled) {
      if (AR.mapId && e.map && e.map !== AR.mapId) { if (e.im.visible) { e.im.visible = e.im.userData.outline.visible = false; e.key = ''; } continue; }
      let n = 0, key = '';
      for (let i = 0; i < e.mats.length; i++) {
        sphere.center.copy(e.ctr[i]); sphere.radius = e.rad[i] + e.margin;
        if (!frustum.intersectsSphere(sphere)) continue;
        key += i + ',';
        if (e.dyn) e.dyn(i, tmpM); else tmpM.copy(e.mats[i]);
        e.im.setMatrixAt(n++, tmpM);
      }
      e.im.count = n; e.im.userData.outline.count = n;
      e.im.visible = e.im.userData.outline.visible = n > 0;
      if (e.dyn || key !== e.key) { e.im.instanceMatrix.needsUpdate = true; e.key = key; }
    }
  };

  AR.build = function (scene) {
    const R = TG.R;
    R.CUT_ON = true;
    const box = new T.BoxGeometry(1, 1, 1), cyl = new T.CylinderGeometry(1, 1, 1, 8), cylBig = new T.CylinderGeometry(1, 1, 1, 36), sph = new T.SphereGeometry(1, 9, 6), ico = new T.IcosahedronGeometry(1, 1);
    const roof = prism();

    const gp = new T.Group(); gp.name = 'map_pipe'; scene.add(gp);
    AR.maps.pipe = { id: 'pipe', group: gp, floorMat: null, center: null, beatObj: null, ambient: null };


    const tt = tileTex(); tt.repeat.set(W / TS / 8, D / TS / 8);


    const floorMat = R.toon({ map: tt, rim: 0, fColor: '{ float fd = smoothstep(17.0, 44.0, length(vViewPosition)); diffuseColor.rgb = mix(diffuseColor.rgb, ' + TILE_FAR + ', fd * 0.62); }\n' });
    const floor = new T.Mesh(new T.PlaneGeometry(W, D, 10, 7), floorMat);
    AR.floorMat = floorMat; AR.maps.pipe.floorMat = floorMat;
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; gp.add(floor);
    const decoMat = R.toon({ map: floorDecoTex(), rim: 0 }); decoMat.transparent = true; decoMat.depthWrite = false; decoMat.polygonOffset = true; decoMat.polygonOffsetFactor = -1; decoMat.polygonOffsetUnits = -1;
    const deco = new T.Mesh(new T.PlaneGeometry(W, D, 10, 7), decoMat);
    deco.rotation.x = -Math.PI / 2; deco.position.y = 0.004; deco.receiveShadow = true; deco.renderOrder = 1; gp.add(deco);
    const ct = cobbleTex(); ct.repeat.set(30, 24);
    const walk = new T.Mesh(new T.PlaneGeometry(76, 60, 8, 6), R.toon({ map: ct, rim: 0 }));
    walk.rotation.x = -Math.PI / 2; walk.position.y = -0.03; walk.receiveShadow = true; gp.add(walk);
    const gt = grassTex(); gt.repeat.set(40, 40);
    const grass = new T.Mesh(new T.PlaneGeometry(240, 240, 12, 12), R.toon({ map: gt, rim: 0 }));
    grass.rotation.x = -Math.PI / 2; grass.position.y = -0.08; gp.add(grass);


    const disc = new T.CircleGeometry(1, 48); disc.rotateX(-Math.PI / 2);
    const mhMat = R.toon({ map: manholeTex(), rim: 0, spec: 0.12, sat: 1.05 });
    AR.manholeMeshes = [];
    { const [x, z] = AR.manholes[0]; const m = new T.Mesh(disc, mhMat); m.position.set(x, 0.015, z); m.scale.setScalar(1.05); m.receiveShadow = true; scene.add(m); AR.manholeMeshes.push(m); }

    const flatInst = (geo, mat, pts, y, sc, parent) => { const im = new T.InstancedMesh(geo, mat, pts.length); pts.forEach((q, i) => { const k = q[3] || sc; tmpM.compose(tmpP.set(q[0], q[2] != null ? q[2] : y, q[1]), tmpQ.identity(), tmpS.set(k, 1, k)); im.setMatrixAt(i, tmpM); }); im.receiveShadow = true; im.frustumCulled = false; (parent || scene).add(im); return im; };
    flatInst(disc, mhMat, AR.manholes.slice(1), 0.015, 1.05);

    flatInst(disc, R.toon({ map: ventTex(), rim: 0 }), AR.vents.concat(AR.vents2.map(([x, z]) => [x, z, 0.014, 0.95])), 0.145, 1.15, gp);
    AR.vents.forEach(([x, z]) => {
      add('brass', cyl, x, 0.06, z, 0, 1.3, 0.14, 1.3);
      add('copper', new T.TorusGeometry(1.25, 0.12, 5, 16), x, 0.14, z, 0, 1, 1, 1, Math.PI / 2);
      AR.colliders.push({ x, z, r: 0.9 });
    });
    AR.ventAll = AR.vents.map(([x, z]) => [x, z, 1.3]).concat(AR.vents2.map(([x, z]) => [x, z, 1.05]));
    AR.ventT = AR.ventAll.map((v, i) => TG.rr(1, 5) + (i > 3 ? i - 3 : 0));


    const fgMat = R.toon({ color: 0xcfa63c, rim: 0, spec: 0, sat: 1.0 });
    fgMat.transparent = true; fgMat.depthWrite = false; fgMat.polygonOffset = true; fgMat.polygonOffsetFactor = -2; fgMat.polygonOffsetUnits = -2;
    const fgBig = new T.InstancedMesh(flatGearGeo(FG.N, 0.86), fgMat, AR.floorGears.length);
    const fgSmall = new T.InstancedMesh(flatGearGeo(FG.n, 0.77), fgMat, AR.floorGears.length);
    [fgBig, fgSmall].forEach((m) => { m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; m.renderOrder = 1.5; gp.add(m); });
    AR.fgMesh = [fgBig, fgSmall];


    BARS.forEach(([x0, z0, dx, dz]) => {
      for (let i = 0; i < 3; i++) {
        const x = x0 + dx * i * 1.2, z = z0 + dz * i * 1.2;
        add('brass', cyl, x, 0.6, z, 0, 0.15, 1.2, 0.15);
        add('copper', cyl, x, 0.12, z, 0, 0.26, 0.24, 0.26);
        add('brass', new T.SphereGeometry(1, 6, 4), x, 1.26, z, 0, 0.23, 0.2, 0.23);
      }
      const cx = x0 + dx * 1.2, cz = z0 + dz * 1.2;
      [0.5, 0.98].forEach((h) => { if (dx) add('brass', new T.CylinderGeometry(1, 1, 1, 6), cx, h, cz, 0, 0.09, 2.4, 0.09, 0, Math.PI / 2); else add('brass', new T.CylinderGeometry(1, 1, 1, 6), cx, h, cz, 0, 0.09, 2.4, 0.09, Math.PI / 2, 0); });
      for (let i = 0; i < 5; i++) AR.colliders.push({ x: x0 + dx * i * 0.6, z: z0 + dz * i * 0.6, r: 0.42, kind: 'bar' });
    });

    INNER.forEach(([x, z], i) => {
      const gx = x + (i % 2 ? 0.5 : -0.5), gz = z - 0.72;
      add('brass', cyl, gx, 1.15, gz, 0, 0.1, 2.3, 0.1);
      add('copper', cyl, gx, 0.14, gz, 0, 0.24, 0.28, 0.24);
      AR.gears.push({ x: gx, y: 2.35, z: gz + 0.02, ry: 0, s: 0.56, sp: i % 2 ? 0.9 : -0.9 });
    });


    const cw = 0.9, ch = 0.35;
    add('stone2', box, 0, ch / 2, -(D / 2 + cw / 2), 0, W + cw * 2, ch, cw);
    add('stone2', box, 0, ch / 2, D / 2 + cw / 2, 0, W + cw * 2, ch, cw);
    add('stone2', box, -(W / 2 + cw / 2), ch / 2, 0, 0, cw, ch, D);
    add('stone2', box, W / 2 + cw / 2, ch / 2, 0, 0, cw, ch, D);
    const fx = W / 2 + cw / 2, fz = D / 2 + cw / 2;
    const knob = new T.SphereGeometry(1, 6, 4);
    const post = (x, z) => {
      add('brass', cyl, x, ch + 0.8, z, 0, 0.2, 1.6, 0.2);
      add('copper', cyl, x, ch + 0.15, z, 0, 0.31, 0.3, 0.31);
      add('brass', knob, x, ch + 1.7, z, 0, 0.3, 0.26, 0.3);
    };
    const STEP = 3;
    for (let x = -fx; x <= fx + 0.01; x += (2 * fx) / Math.round((2 * fx) / STEP)) { post(x, -fz); post(x, fz); }
    for (let z = -fz + (2 * fz) / Math.round((2 * fz) / STEP); z < fz - 0.01; z += (2 * fz) / Math.round((2 * fz) / STEP)) { post(-fx, z); post(fx, z); }
    const rail = new T.CylinderGeometry(1, 1, 1, 6);
    [[-fx, -fz, fx, -fz], [-fx, fz, fx, fz], [-fx, -fz, -fx, fz], [fx, -fz, fx, fz]].forEach((r) => {
      const len = TG.dm.hypot(r[2] - r[0], r[3] - r[1]);
      const horizontalX = Math.abs(r[2] - r[0]) > 0.1;
      [0.7, 1.4].forEach((h) => {
        if (horizontalX) add('brass', rail, (r[0] + r[2]) / 2, ch + h, r[1], 0, 0.12, len, 0.12, 0, Math.PI / 2);
        else add('brass', rail, r[0], ch + h, (r[1] + r[3]) / 2, 0, 0.12, len, 0.12, Math.PI / 2, 0);
      });
    });


    const tp = AR.towerPos;
    add('stone', cylBig, tp.x, 0.22, tp.z, 0, 4.7, 0.44, 4.7);
    add('stone2', cylBig, tp.x, 0.08, tp.z, 0, 5.1, 0.16, 5.1);
    add('brass', new T.TorusGeometry(4.7, 0.12, 5, 40), tp.x, 0.46, tp.z, 0, 1, 1, 1, Math.PI / 2);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2, x = tp.x + TG.dm.cos(a) * 4.2, z = tp.z + TG.dm.sin(a) * 4.2;
      if (TG.dm.sin(a) > 0.2) continue;
      add('copper', cyl, x, 0.68, z, 0, 0.4, 0.5, 0.4);
      add('leaf', ico, x, 1.1, z, 0, 0.52, 0.4, 0.52);
      add(i % 2 ? 'flowerR' : 'flowerY', sph, x + 0.2, 1.42, z + 0.15, 0, 0.14);
    }
    AR.colliders.push({ x: tp.x, z: tp.z, r: 4.3 });


    const house = (x, z, w, d, h, ry, wallKey) => {
      const c = TG.dm.cos(ry), sn = TG.dm.sin(ry);
      const L = (lx, ly, lz) => [x + lx * c + lz * sn, ly, z - lx * sn + lz * c];
      let p = L(0, h / 2, 0); addFar(wallKey, box, p[0], p[1], p[2], ry, w, h, d);
      const rh = Math.min(3, d * 0.6);
      p = L(0, h, 0); addFar('roof', roof, p[0], p[1], p[2], ry, w + 0.5, rh, d / 2 + 0.45);
      p = L(-w * 0.28, h + rh * 0.6, -d * 0.12); addFar('brick', box, p[0], p[1], p[2], ry, 0.7, rh * 1.2, 0.7);
      const nw = Math.max(1, Math.floor(w / 2.4));
      for (let i = 0; i < nw; i++) {
        const lx = -w / 2 + (i + 0.5) * (w / nw), ly = 4.8;
        p = L(lx, ly, d / 2 + 0.04); addFar('brass', box, p[0], p[1], p[2], ry, 1.2, 1.5, 0.12);
        p = L(lx, ly, d / 2 + 0.09); addFar('win', box, p[0], p[1], p[2], ry, 0.9, 1.2, 0.06);
      }
    };
    [-34, -24, -14, -5, 5, 14, 24, 34].forEach((x, i) => house(x, -33, 8, 6, 9 + (i % 3) * 2, 0, i % 2 ? 'wall' : 'wall2'));
    [-30, -20, 22, 32].forEach((z, i) => { house(-40, z * 0.5, 7, 6, 8 + i, Math.PI / 2, 'wall'); house(40, z * 0.5, 7, 6, 8 + i, -Math.PI / 2, 'wall2'); });


    const tree = (x, z, s) => {
      addFar('trunk', cyl, x, 0.9 * s, z, 0, 0.22 * s, 1.8 * s, 0.22 * s);
      addFar('leaf', ico, x, 2.3 * s, z, TG.rr(0, 3), 1.15 * s);
      addFar('leaf2', ico, x + 0.6 * s, 1.9 * s, z + 0.3 * s, TG.rr(0, 3), 0.8 * s);
      addFar('leaf', ico, x - 0.5 * s, 2.0 * s, z - 0.4 * s, TG.rr(0, 3), 0.75 * s);
    };
    [[-31, -18, 1.5], [31, -18, 1.5], [-22.5, 17.5, 1.3], [22.5, 17.5, 1.3], [-34, 6, 1.6], [34, 6, 1.6], [-12.5, -19.5, 1.1], [12.5, -19.5, 1.1], [-3.5, -20, 1.0], [3.5, -20, 1.0]].forEach((t) => tree(t[0], t[1], t[2]));
    for (let x = -26; x <= 26; x += 3.2) { const z = 17.4 + TG.dm.sin(x) * 0.4; addFar(x % 2 ? 'leaf' : 'leaf2', ico, x, 0.5, z, x, 1.0, 0.65, 0.9); }

    const PL3 = TG.M && TG.M.planter;
    PLANTERS.forEach(([x, z], i) => {
      if (!PL3) { add('copper', cyl, x, 0.4, z, 0, 0.5, 0.8, 0.5); add('brass', new T.TorusGeometry(0.5, 0.07, 5, 12), x, 0.8, z, 0, 1, 1, 1, Math.PI / 2);
      add(i % 2 ? 'leaf' : 'leaf2', ico, x, 1.15, z, i, 0.66, 0.5, 0.66);
      add(i % 2 ? 'flowerR' : 'flowerY', sph, x + 0.26, 1.52, z + 0.18, 0, 0.15); }
      AR.colliders.push({ x, z, r: 0.7 });
    });
    if (PL3) inst(PL3, PLANTERS.map(([x, z], i) => [x, z, (i % 4) * 0.4 - 0.6]), { parent: gp, map: 'pipe' });


    const wallPanel = (x, z, ry, w, h) => {
      const c = TG.dm.cos(ry), sn = TG.dm.sin(ry);
      addFar('brick', box, x, h / 2, z, ry, w, h, 0.6);
      addFar('stone2', box, x, h + 0.14, z, ry, w + 0.4, 0.28, 0.9);
      [-1, 1].forEach((k) => addFar('stone', box, x + k * (w / 2) * c, h / 2 + 0.2, z - k * (w / 2) * sn, ry, 0.7, h + 0.4, 0.8));
    };
    wallPanel(-13.4, -17.4, 0, 8.4, 3.6); wallPanel(13.4, -17.4, 0, 8.4, 3.6);
    wallPanel(-22.9, 0, Math.PI / 2, 7.4, 3.2); wallPanel(22.9, 0, -Math.PI / 2, 7.4, 3.2);
    [[-15, 1.95, -16.95, 0, 1.75, 0.3], [-12.15, 1.45, -16.95, 0, 1.18, -0.445], [-10.3, 2.45, -16.95, 0, 0.8, 0.66],
      [15, 1.95, -16.95, 0, 1.75, -0.3], [12.15, 1.45, -16.95, 0, 1.18, 0.445], [10.3, 2.45, -16.95, 0, 0.8, -0.66],
      [-22.45, 1.75, -1.2, Math.PI / 2, 1.5, 0.35], [-22.45, 1.4, 1.35, Math.PI / 2, 1.05, -0.5],
      [22.45, 1.75, 1.2, -Math.PI / 2, 1.5, -0.35], [22.45, 1.4, -1.35, -Math.PI / 2, 1.05, 0.5]].forEach(([x, y, z, ry, sc, sp]) => AR.gears.push({ x, y, z, ry, s: sc, sp }));


    { const st = mergeLists(gp, R.toon({ map: roofTex(), color: 0xffffff, rim: 0.3, sat: 0.9 })); AR.static = [st.near, st.far, st.roof].filter((m) => m); }


    const gg = gearGeo(1, 0.82, 10, 0.26); gg.computeBoundingSphere();
    AR.gearT = 0;
    const gm = inst({ geo: gg, mat: R.toon({ color: 0xb39445, rim: 0.4, spec: 0.3, sat: 0.9 }) }, AR.gears.map((g) => [g.x, g.z, g.ry, g.s, g.y]), { shadow: false, outline: 0.9, margin: 0.5, parent: gp, map: 'pipe' });
    AR.gearMesh = gm;
    culled[culled.length - 1].dyn = (i, out) => {
      const g = AR.gears[i];
      tmpQ.setFromEuler(tmpE.set(0, g.ry, AR.gearT * g.sp, 'YXZ'));
      out.compose(tmpP.set(g.x, g.y, g.z), tmpQ, tmpS.set(g.s, g.s, g.s));
    };


    const M = TG.M;
    const tower = (AR.tower = new T.Mesh(M.tower.geo, M.tower.mat));
    tower.position.copy(tp); tower.position.y = 0.42; tower.castShadow = tower.receiveShadow = true;
    gp.add(tower);
    const tol = R.addOutline(tower, 1.15);
    const tsrc = R.outlineMat(1.15, 0.0007, true);
    tol.material = tsrc.clone(); tol.material.onBeforeCompile = tsrc.onBeforeCompile; tol.material.customProgramCacheKey = tsrc.customProgramCacheKey;

    { const off = { value: new T.Vector4(-1, 0, 6, 0.5) }; [tower.material, tol.material].forEach((m) => { const f = m.onBeforeCompile; m.onBeforeCompile = function (sh, r) { f.call(this, sh, r); if (sh.uniforms.uCutB) sh.uniforms.uCutB = off; }; }); }
    AR.towerFade = 1;
    buildClock(tower, M.tower);

    const pulse = (AR.pulse = new T.Mesh(new T.RingGeometry(4.95, 5.35, 48), new T.MeshBasicMaterial({ color: new T.Color(0xff7a52).multiplyScalar(1.3), transparent: true, opacity: 0, depthWrite: false })));
    pulse.rotation.x = -Math.PI / 2; pulse.position.set(tp.x, 0.05, tp.z); pulse.renderOrder = 2; scene.add(pulse);


    const shops = [], homes = [];
    [[-27, 'h', 1.0, 0.12], [-18, 's', 0.95, -0.1], [-9.5, 'h', 0.9, 0.05], [0, 'h', 1.1, 0], [9.5, 's', 1.0, -0.06], [18, 'h', 0.95, 0.1], [27, 's', 1.05, -0.12]]
      .forEach(([x, k, sc, ry]) => (k === 's' ? shops : homes).push([x, -21.5 - (k === 'h' ? 0.5 : 0), ry, sc]));
    [[-12, 'h'], [-3, 's'], [6, 'h'], [14.5, 's']].forEach(([z, k], i) => {
      const sc = 0.9 + (i % 2) * 0.12;
      (k === 's' ? shops : homes).push([-27.5, z, Math.PI / 2 + (i % 2 ? 0.08 : -0.08), sc]);
      (k === 's' ? homes : shops).push([27.5, z, -Math.PI / 2 + (i % 2 ? -0.08 : 0.08), sc * 0.97]);
    });
    if (M.shop) AR.shopMesh = inst(M.shop, shops, { shadow: false, margin: 0.5, parent: gp, map: 'pipe' });
    if (M.house) AR.houseMesh = inst(M.house, homes, { shadow: false, margin: 0.5, parent: gp, map: 'pipe' });
    AR.houses = shops.concat(homes);

    const lamps = LAMPS;
    if (M.lamp) AR.lampMesh = inst(M.lamp, lamps.map((l) => [l[0], l[1], l[2], 1]), { parent: gp, map: 'pipe' });
    lamps.forEach(([x, z]) => { AR.lamps.push([x, z]); AR.colliders.push({ x, z, r: 0.6 }); });

    const crates = CRATES, speakers = SPEAKERS;
    AR.crateMesh = inst(M.crate, crates, { parent: gp, map: 'pipe' });
    AR.speakerMesh = inst(M.speaker, speakers, { parent: gp, map: 'pipe' });
    crates.forEach((p) => AR.colliders.push({ x: p[0], z: p[1], r: 1.0, kind: 'crate' }));
    speakers.forEach((p) => AR.colliders.push({ x: p[0], z: p[1], r: 1.05, kind: 'speaker' }));
    AR.speakers = speakers;
    AR.towerSteamT = 2;

    AR.maps.pipe.center = { mats: [tower.material, tol.material, AR.handMat], objs: [tower, tol], hide: true };
    AR.maps.pipe.beatObj = [tower, tol];

    AR.kit = { add, addFar, mergeLists, inst, flatMat, prism, gearGeo, flatInst, geos: { box, cyl, cylBig, sph, ico, disc, knob }, PAL, W, D, fx: W / 2 + cw / 2, fz: D / 2 + cw / 2, cw, ch, lists, tmp: { tmpM, tmpQ, tmpE, tmpS, tmpP } };
    if (AR.mapKit) { try { pipeFloors(gp, AR.maps.pipe); } catch (e) { console.error('층별 모습 만들기 실패', e); } }
    (AR.mapBuilders || []).forEach((fn) => { try { fn(scene, AR); } catch (e) { console.error('맵 만들기 실패', e); } });
    AR.setMap('pipe');
    R.CUT_ON = false;
  };


  AR.flK = { hemi: 1, sun: 1, fog: 0 }; AR.floorN = 0;
  AR.setFloorLook = function (n) {
    AR.floorN = n | 0;
    for (const k in AR.maps) { const r = AR.maps[k]; if (!r.fl) continue; const on = (k === AR.mapId && r.flShow && r.flShow[AR.floorN]) || []; for (const key in r.fl) r.fl[key].visible = on.indexOf(key) >= 0; }
    const m = AR.map, L = (m && m.flLook && m.flLook[AR.floorN]) || null;
    AR.flK = { hemi: L && L.hemi != null ? Math.max(0.9, L.hemi) : 1, sun: L && L.sun != null ? L.sun : 1, fog: L && L.fog ? L.fog : 0, sunCol: L ? L.sunCol : null };
    try { const R = TG.R, G = TG.G; if (R && R.sun && G && G.sunBase) { R.sun.intensity = G.sunBase * AR.flK.sun; R.sun.color.set(G.sunCol || 0xfff1dc); if (AR.flK.sunCol) R.sun.color.lerp(new T.Color(AR.flK.sunCol), 0.45); } } catch (e) {   }
    if (m && m.onFloor) m.onFloor(AR.floorN);
  };

  AR.needMap = function (id) {
    const fn = AR.mapLate && AR.mapLate[id]; if (!fn) return false;
    const ver = TG.M && TG.M.dunVer ? TG.M.dunVer(id) : 0, old = AR.maps[id], R = TG.R, cut0 = R.CUT_ON, K = AR.kit;
    if (old && old.mv === ver) return false;
    if (old) {
      if (old.group.parent) old.group.parent.remove(old.group);
      try {
        const keep = new Set(K ? Object.keys(K.geos).map((k) => K.geos[k]) : []), done = new Set();
        const drop = (x) => { if (x && x.dispose && !done.has(x)) { done.add(x); x.dispose(); } };
        old.group.traverse((o) => {
          if (o.geometry && !keep.has(o.geometry)) drop(o.geometry);
          if (o.isInstancedMesh) drop(o);
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m) { drop(m.map); drop(m); } });
        });
      } catch (e) { console.warn(e); }
      for (let i = culled.length - 1; i >= 0; i--) if (culled[i].map === id) culled.splice(i, 1);
      delete AR.maps[id];
    }
    R.CUT_ON = true;
    try { fn(R.scene, AR); } catch (e) { console.error('맵 만들기 실패', e); if (K) K.lists.near.length = K.lists.far.length = K.lists.roof.length = 0; }
    R.CUT_ON = cut0;
    if (AR.maps[id]) AR.maps[id].mv = ver;
    if (AR.mapId === id && AR.maps[id]) { AR.setMap(id); AR.setFloorLook(AR.floorN); }
    return true;
  };
  AR.setMap = function (id) {
    if (!AR.maps[id] && AR.mapLate && AR.mapLate[id]) AR.needMap(id);
    if (!AR.maps[id]) id = 'pipe';
    AR.mapId = id;
    for (const k in AR.maps) AR.maps[k].group.visible = k === id;
    const m = (AR.map = AR.maps[id]);
    if (m.floorMat) AR.floorMat = m.floorMat;
    return id;
  };






  function pipeFloors(gp, rec) {
    const K = AR.kit, MK = AR.mapKit, add = K.add, { box, cyl, knob, sph } = K.geos, tp = AR.towerPos, PI = Math.PI, cos = TG.dm.cos, sin = TG.dm.sin;
    const COL = [0xd9543f, 0xf6ecd6, 0xe8b84a, 0x7fa862], BR = 0xba9a4c;
    const pen = new T.ConeGeometry(1, 1, 4);
    const seg = (p, q, th, col) => { const hl = TG.dm.hypot(q[0] - p[0], q[2] - p[2]); add(col, box, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, TG.dm.atan2(-(q[2] - p[2]), q[0] - p[0]), TG.dm.hypot(hl, q[1] - p[1]), th, th, 0, TG.dm.atan2(q[1] - p[1], hl)); };

    const line = (a, b, n, sag, k0) => {
      const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], ry = TG.dm.atan2(-(b[2] - a[2]), b[0] - a[0]);
      for (let i = 0; i < n; i++) { seg(P(i / n), P((i + 1) / n), 0.035, BR); const m = P((i + 0.5) / n); add(COL[(i + k0) % 4], pen, m[0], m[1] - 0.27, m[2], ry, 0.23, 0.5, 0.05, PI, 0); }
    };

    const py = 0.44, PP = [25, 57.5, 90, 122.5, 155].map((d) => [tp.x + cos(d * PI / 180) * 4.45, tp.z + sin(d * PI / 180) * 4.45]);
    PP.forEach(([x, z]) => { add(BR, cyl, x, py + 0.8, z, 0, 0.055, 1.6, 0.055); add(0xb0714e, cyl, x, py + 0.06, z, 0, 0.14, 0.12, 0.14); add(BR, knob, x, py + 1.66, z, 0, 0.11); });
    for (let i = 0; i < 4; i++) line([PP[i][0], py + 1.55, PP[i][1]], [PP[i + 1][0], py + 1.55, PP[i + 1][1]], 6, 0.3, i);
    const fy = K.ch + 1.4 - 0.3;
    for (let x = -K.fx + 0.75, i = 0; x < K.fx; x += 1.0, i++) add(COL[i % 4], pen, x, fy, -K.fz, 0, 0.26, 0.5, 0.05, PI, 0);
    for (let z = -K.fz + 0.75, i = 0; z < K.fz - 3; z += 1.0, i++) [-K.fx, K.fx].forEach((x, s) => add(COL[(i + s) % 4], pen, x, fy, z, PI / 2, 0.26, 0.5, 0.05, PI, 0));
    MK.flMesh(MK.flGroup(gp, rec, 'bunt'));
    const pd = MK.deco(MK.flGroup(gp, rec, 'paint'), (c, X, Z, u) => {
      const CC = ['rgba(204,72,54,0.9)', 'rgba(236,190,80,0.92)', 'rgba(104,156,92,0.9)'];
      const tri = (x0, z0, x1, z1, x2, z2, i) => { c.fillStyle = CC[i % 3]; c.beginPath(); c.moveTo(X(x0), Z(z0)); c.lineTo(X(x1), Z(z1)); c.lineTo(X(x2), Z(z2)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(90,50,30,0.4)'; c.lineWidth = 0.035 * u; c.lineJoin = 'round'; c.stroke(); };
      const ring = (r0, r1, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, h = (0.34 / n) * 6.2832; tri(tp.x + cos(a - h) * r0, tp.z + sin(a - h) * r0, tp.x + cos(a + h) * r0, tp.z + sin(a + h) * r0, tp.x + cos(a) * r1, tp.z + sin(a) * r1, i); } };
      ring(5.32, 5.98, 30); ring(10.57, 11.23, 60);
      const e = 2 * TS, hx = W / 2, hz = D / 2;
      for (let x = -hx + e + 0.6, i = 0; x < hx - e; x += 1.2, i++) { tri(x - 0.38, -hz + e - 0.1, x + 0.38, -hz + e - 0.1, x, -hz + 0.45, i); tri(x - 0.38, hz - e + 0.1, x + 0.38, hz - e + 0.1, x, hz - 0.45, i + 1); }
      for (let z = -hz + e + 0.6, i = 0; z < hz - e; z += 1.2, i++) { tri(-hx + e - 0.1, z - 0.38, -hx + e - 0.1, z + 0.38, -hx + 0.45, z, i + 2); tri(hx - e + 0.1, z - 0.38, hx - e + 0.1, z + 0.38, hx - 0.45, z, i); }
    }, 38.4);
    pd.position.y = 0.007; pd.renderOrder = 1.2;

    const BAL = [0xe0604c, 0xf2c14e, 0x8fbf6a, 0xf6ecd6, 0xe98fa8];
    const bunch = (x, y, z, g, k) => [[-0.27, 0.62, 0.05], [0.25, 0.8, -0.05], [0.02, 1.12, 0.12]].forEach(([ox, oy, oz], i) => { add(BAL[(k + i) % 5], g, x + ox, y + oy, z + oz, 0, 0.3, 0.37, 0.3); seg([x, y, z], [x + ox, y + oy - 0.36, z + oz], 0.022, 0x8a6a4c); });
    [0, 1, 3, 4].forEach((i) => bunch(PP[i][0], py + 1.7, PP[i][1], sph, i));
    { const n = Math.round((2 * K.fx) / 3), s = (2 * K.fx) / n; for (let i = 1; i < n; i += 2) bunch(-K.fx + s * i, K.ch + 1.9, -K.fz, knob, i); }
    { const n = Math.round((2 * K.fz) / 3), s = (2 * K.fz) / n; for (let j = 2; j < n; j += 2) { bunch(-K.fx, K.ch + 1.9, -K.fz + s * j, knob, j); bunch(K.fx, K.ch + 1.9, -K.fz + s * j, knob, j + 2); } }
    const rnd = MK.seeded(2212), quad = new T.PlaneGeometry(1, 1); quad.rotateX(-PI / 2);
    for (let i = 0; i < 150; i++) { const x = (rnd() - 0.5) * 37, z = (rnd() - 0.5) * 25, r = rnd() * 6.28; if (TG.dm.hypot(x - tp.x, z - tp.z) < 5.2) continue; add(BAL[i % 5], quad, x, 0.022, z, r, 0.2, 1, 0.11); }
    const pm = MK.flMesh(MK.flGroup(gp, rec, 'party')); if (pm) pm.receiveShadow = true;

    const GOLD = { hex: 0xc9a653, k: 1.0 };
    add(GOLD, new T.RingGeometry(4.32, 4.62, 72), 0, 0.03, 1, 0, 1, 1, 1, -PI / 2, 0);
    add({ hex: 0xb0643a, k: 1.0 }, new T.RingGeometry(3.86, 3.95, 72), 0, 0.03, 1, 0, 1, 1, 1, -PI / 2, 0);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832; add(GOLD, quad, cos(a) * 4.76, 0.03, 1 + sin(a) * 4.76, -a, 0.34, 1, 0.42); }
    const rm = MK.flMesh(MK.flGroup(gp, rec, 'ring')); if (rm) rm.receiveShadow = true;
    rec.flShow = [null, [], ['bunt', 'paint'], ['bunt', 'paint', 'party'], ['bunt', 'paint', 'ring']];
    rec.onFloor = (n) => { rec.confetti = n === 3; };
  }


  function buildClock(tower, src) {
    const C = AR.CLOCK = { x: 0.066 * src.size.x, y: 0.568 * src.size.y, z: 0.5 * src.size.z, r: 0.2 * src.size.y };
    const mat = (AR.handMat = new T.MeshBasicMaterial({ color: 0x4a2f22 }));
    const hand = (len, w) => { const g = new T.BoxGeometry(w, len, 0.06); g.translate(0, len * 0.42, 0); const m = new T.Mesh(g, mat); m.position.set(C.x, C.y, C.z); tower.add(m); return m; };
    AR.handH = hand(C.r * 0.5, C.r * 0.13); AR.handM = hand(C.r * 0.78, C.r * 0.09);
    const hub = new T.Mesh(new T.CylinderGeometry(C.r * 0.1, C.r * 0.1, 0.1, 10), mat); hub.rotation.x = Math.PI / 2; hub.position.set(C.x, C.y, C.z + 0.02); tower.add(hub);
    AR.clockParts = [AR.handH, AR.handM, hub];
  }

  AR.updateGears = function (t) {
    AR.gearT = t;
    if (!AR.fgMesh) return;
    const [big, small] = AR.fgMesh, w = 0.22;
    AR.floorGears.forEach(([x, z, th], i) => {

      tmpM.compose(tmpP.set(x, 0.012, z), tmpQ.setFromEuler(tmpE.set(0, -th + t * w, 0)), tmpS.set(FG.R, 1, FG.R)); big.setMatrixAt(i, tmpM);
      tmpM.compose(tmpP.set(x + TG.dm.cos(th) * FG.d, 0.012, z + TG.dm.sin(th) * FG.d), tmpQ.setFromEuler(tmpE.set(0, -(th + Math.PI + Math.PI / FG.n) - t * w * (FG.N / FG.n), 0)), tmpS.set(FG.r, 1, FG.r)); small.setMatrixAt(i, tmpM);
    });
    big.instanceMatrix.needsUpdate = small.instanceMatrix.needsUpdate = true;
  };


  AR.beat = function (k) {
    const bo = AR.map && AR.map.beatObj;
    if (bo) { const s = 1 + 0.02 * k; bo[0].scale.set(1 + 0.01 * k, s, 1 + 0.01 * k); bo[1].scale.copy(bo[0].scale); }
    if (AR.pulse) { AR.pulse.material.opacity = 0.3 * k; const s = 1.07 - 0.07 * k; AR.pulse.scale.set(s, s, 1); AR.pulse.visible = k > 0.02; }
  };


  AR.push = function (p, r) {
    for (const c of AR.colliders) {
      const dx = p.x - c.x, dz = p.z - c.z, d2 = dx * dx + dz * dz, rr = r + c.r;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rr - d) / d; p.x += dx * k; p.z += dz * k; }
      else if (d2 <= 1e-6 && rr > 0) { p.x = c.x + rr; }
    }
    p.x = TG.clamp(p.x, -AR.bx, AR.bx); p.z = TG.clamp(p.z, -AR.bz, AR.bz);
  };
  AR.blocked = function (x, z, r) {
    if (Math.abs(x) > AR.bx || Math.abs(z) > AR.bz) return true;
    for (const c of AR.colliders) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < (r + c.r) * (r + c.r)) return true; }
    return false;
  };



  const _cv = new T.Vector3(), _ch = new T.Vector3();
  function cutUpdate(P) {
    const U = TG.R.U.uCut.value, cam = TG.R.camera, G = TG.G;
    const on = P && P.root && P.root.visible && G && G.phase !== 'title' && !(TG.PZ2 && TG.PZ2.active && TG.PZ2.active());
    const B = TG.R.U.uCutB.value; B.x = on ? AR.bx + 1.1 : -1; B.y = AR.bz + 1.1;
    if (!on) { U.z = -1; return; }
    _cv.set(P.root.position.x, 1.3, P.root.position.z); _ch.copy(_cv).applyMatrix4(cam.matrixWorldInverse); const depth = -_ch.z;
    _cv.project(cam); _ch.set(P.root.position.x, 3.6, P.root.position.z).project(cam);
    U.set(_cv.x, _cv.y, depth, TG.clamp(Math.abs(_ch.y - _cv.y) * 1.6, 0.16, 0.6));
  }
  AR.update = function (dt, t, player) {
    AR.updateGears(t);

    if (AR.handM) { AR.handM.rotation.z = -t * 0.35; AR.handH.rotation.z = -t * 0.35 / 12 - 1.0; }

    const P = TG.PL, tp = AR.towerPos, C = AR.map && AR.map.center;
    if (C && P && P.root) {
      const dz = tp.z - P.rz, dx = Math.abs(P.rx - tp.x);
      const wide = C.beh ? 0.6 : 0;
      const behind = P.root.visible && dz > 1.2 - wide && dz < 12 + wide && dx < 5.2 + wide + dz * 0.12; C.beh = behind;
      const hide = !!C.hide && !!TG.G && TG.G.phase !== 'title';
      C.fade = TG.damp(C.fade != null ? C.fade : 1, behind ? (hide ? 0 : 0.3) : 1, hide ? 14 : 7, dt || 0.016);
      const f = C.fade, on = f < 0.985;
      for (const m of C.mats) { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true; } m.opacity = on ? f : 1; }
      for (const o of C.objs) o.renderOrder = on ? 30 : 0;
      if (C.hide) { const v = f > 0.45; for (const o of C.objs) o.visible = v; }
      if (AR.mapId === 'pipe') AR.towerFade = f;
    }
    cutUpdate(P);
    if (AR.mapId === 'pipe') {
      AR.towerSteamT -= dt;
      if (AR.towerSteamT <= 0) { AR.towerSteamT = TG.rr(3, 5); if (!(AR.towerFade < 0.45)) TG.FX.steam(AR.towerPos.x + 0.6, AR.towerPos.z - 0.4, 8.9, 1.1); }
      { const pr = AR.maps.pipe; if (pr.confetti) { pr.cfT = (pr.cfT || 0) + dt; if (pr.cfT > 0.16) { pr.cfT = 0; TG.FX.emit(TG.FX.CELL.sparkle, TG.fra(-18, 18), 6 + TG.fra(0, 2), TG.fra(-12, 12), { vy: -1.2, vx: TG.fra(-0.6, 0.6), life: 2.2, size: 0.36, size1: 0.3, color: [[2.4, 0.8, 0.7], [1.0, 2.0, 0.9], [2.4, 2.2, 0.9]][(TG.fr() * 3) | 0], vrot: 3, alpha: 0.9 }); } } }
      AR.ventT.forEach((v, i) => {
        AR.ventT[i] -= dt;
        if (AR.ventT[i] <= 0) {
          AR.ventT[i] = TG.rr(4, 8);
          const [x, z, k] = AR.ventAll[i];
          TG.FX.steam(x, z, 0.2, k);
          if (player) { const d = TG.dm.hypot(player.x - x, player.z - z); if (d < 16) TG.A.play('sfx_steam', { gain: (i > 3 ? 0.22 : 0.35) * (1 - d / 16), pan: TG.clamp((x - player.x) / 12, -1, 1) }); }
        }
      });
    } else if (AR.map && AR.map.ambient) AR.map.ambient(dt, t, player);
  };
})();
