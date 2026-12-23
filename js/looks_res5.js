







(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const LK = TG.LOOKS, { P, merge, mk } = LK._kit;
  const PI = Math.PI;

  const c0 = new T.Color(), c1 = new T.Color(), CAPV = 12;
  const ratio = (hex, base) => { c0.set(hex); c1.set(base == null ? 0xffffff : base); return [Math.min(CAPV, c0.r / Math.max(0.03, c1.r)), Math.min(CAPV, c0.g / Math.max(0.03, c1.g)), Math.min(CAPV, c0.b / Math.max(0.03, c1.b))]; };
  function vc(g, base) {
    const ng = g.index ? g.toNonIndexed() : g, n = ng.getAttribute('position').count;
    if (!g.userData.vc) {
      const a = new Float32Array(n * 3), hex = g.userData.col, [r, gg, b] = hex != null ? ratio(hex, base) : [1, 1, 1];
      for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = gg; a[i * 3 + 2] = b; }
      ng.setAttribute('color', new T.BufferAttribute(a, 3));
    }
    if (!ng.getAttribute('uv')) ng.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
    ng.userData.vc = true; return ng;
  }
  const U = (parts, base) => merge(parts.map((g) => vc(g, base)), base);
  function tagged(list, base) {
    const geos = [], rng = {}; let at = 0;
    for (const [tag, g] of list) { const v = vc(g, base), n = v.getAttribute('position').count; if (tag) { const r = rng[tag] || (rng[tag] = [at, 0]); r[1] = at + n - r[0]; } geos.push(v); at += n; }
    return { geos, rng, n: at };
  }
  const tg2geo = (list, base) => { const tg = tagged(list, base), g = merge(tg.geos, base); g.userData.rng = tg.rng; g.userData.n = tg.n; return g; };

  const V = (x, y, z) => new T.Vector3(x, y, z);
  const at = (g, M, col) => { g.applyMatrix4(M); g.userData.col = col; return g; };
  const basis = (ex, ey, ez, o) => new T.Matrix4().makeBasis(ex, ey, ez).setPosition(o);
  const lcyl = (r0, r1, h, seg, x, y, z) => { const g = new T.CylinderGeometry(r0, r1, h, seg || 16); g.rotateX(PI / 2); g.translate(x || 0, y || 0, z || 0); return g; };
  const lbox = (sx, sy, sz, x, y, z, rz) => { const g = new T.BoxGeometry(sx, sy, sz); if (rz) g.rotateZ(rz); g.translate(x || 0, y || 0, z || 0); return g; };
  const ltor = (R, r, x, y, z, seg, tseg) => { const g = new T.TorusGeometry(R, r, tseg || 6, seg || 20); g.translate(x || 0, y || 0, z || 0); return g; };
  const torA = (x, y, z, R, r, arc, col, rot, seg) => mk(new T.TorusGeometry(R, r, 6, seg || 8, arc), x, y, z, col, rot);
  const starY = (x, y, z, R, r, d, col, ry, n) => {
    const s = new T.Shape(); n = n || 5;
    for (let i = 0; i < n * 2; i++) { const a = PI / 2 + (i / (n * 2)) * PI * 2, rr = i % 2 ? r : R; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -d / 2);
    return mk(g, x, y, z, col, [0, ry || 0, 0]);
  };
  const gearG = (R, d, teeth) => { const s = new T.Shape(), N = teeth * 4; for (let i = 0; i <= N; i++) { const a = (i / N) * PI * 2, k = i % 4, rr = k === 0 || k === 3 ? R * 0.78 : R; if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -d / 2); return g; };
  const shapeG = (pts, d, curve) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: curve || 4 }); g.translate(0, 0, -d / 2); return g; };
  const tubeG = (pts, r, seg, rad, closed) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], p[2])), !!closed), seg, r, rad || 5, !!closed);
  const disc = (p, nrm, r, h, col) => { const g = new T.CylinderGeometry(r, r, h, 12); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), nrm.clone().normalize())); g.translate(p.x, p.y, p.z); g.userData.col = col; return g; };

  function orig(geo) {
    let c = geo.userData._orig; if (c) return c;
    const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), o = geo.getAttribute('outlineNormal');
    c = geo.userData._orig = { p: p.array.slice(), n: n ? n.array.slice() : null, o: o ? o.array.slice() : null };
    return c;
  }
  const _m = new T.Matrix4();
  function rotRange(g, rg, piv, axis, ang) {
    if (!rg) return; const c = orig(g), pa = g.getAttribute('position').array, na = g.getAttribute('normal').array, on = g.getAttribute('outlineNormal'), oa = on ? on.array : null;
    _m.makeRotationAxis(axis, ang); const e = _m.elements;
    for (let j = rg[0] * 3, end = (rg[0] + rg[1]) * 3; j < end; j += 3) {
      const x = c.p[j] - piv.x, y = c.p[j + 1] - piv.y, z = c.p[j + 2] - piv.z;
      pa[j] = e[0] * x + e[4] * y + e[8] * z + piv.x; pa[j + 1] = e[1] * x + e[5] * y + e[9] * z + piv.y; pa[j + 2] = e[2] * x + e[6] * y + e[10] * z + piv.z;
      let a = c.n[j], b = c.n[j + 1], d = c.n[j + 2]; na[j] = e[0] * a + e[4] * b + e[8] * d; na[j + 1] = e[1] * a + e[5] * b + e[9] * d; na[j + 2] = e[2] * a + e[6] * b + e[10] * d;
      if (oa) { a = c.o[j]; b = c.o[j + 1]; d = c.o[j + 2]; oa[j] = e[0] * a + e[4] * b + e[8] * d; oa[j + 1] = e[1] * a + e[5] * b + e[9] * d; oa[j + 2] = e[2] * a + e[6] * b + e[10] * d; }
    }
  }
  const dirty = (g) => { g.getAttribute('position').needsUpdate = true; g.getAttribute('normal').needsUpdate = true; const on = g.getAttribute('outlineNormal'); if (on) on.needsUpdate = true; };

  const _e = new T.Euler(), _p0 = new T.Vector3(), _p1 = new T.Vector3();
  function sway(o, st, ax, val, abs, kd, dt, piv) {
    const g = o.group, r = g.rotation, prev = st[ax] || 0;
    if (!abs) r[ax] -= prev * Math.exp(-kd * dt);
    if (piv) { _e.copy(r); _p0.copy(piv).multiply(g.scale).applyEuler(_e); }
    r[ax] += val; st[ax] = val;
    if (piv) { _e.copy(r); _p1.copy(piv).multiply(g.scale).applyEuler(_e); g.position.add(_p0.sub(_p1)); }
  }
  const resetP = (o) => { o.pgr.position.set(0, 0, 0); o.pgr.rotation.set(0, 0, 0); o.pgr.scale.set(1, 1, 1); };
  const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));


  const WHITE = 0xf6f8fc, CREAM = 0xfff4dc, INK = 0x26303a, NAVY = 0x24305a;
  const RBLUE = 0x3d7bff, RBLUE_D = 0x2a55c8, RGOLD = 0xf0b93a, RGOLD_L = 0xffd76a, RGOLD_D = 0xc98f1e, RRED = 0xe8483a;
  const MAG = 0xf2459b, NEON = 0xff6fd8, PLUM = 0x4a1440, GOLD2 = 0xffcf4a, PURP2 = 0x8a3fd0, LAVP = 0xd9a8ff;
  const ORG = 0xff9a3d, ORG_D = 0xe86a24, SUNY = 0xffc83a, PURP = 0x8a5ad8, PINKL = 0xffc2d6, SKYB = 0x8fd6ff, COPPER = 0xc8743a, DOME = 0xf6ecd4;
  const LIME = 0xb8f23a, LIME_D = 0x7fc21e, AQUA = 0x6fcff5, AQUA_D = 0x3fa9e6, AQUA_L = 0xb4ecff, BLK = 0x2a2d33;
  const CORAL = 0xff6f61, CORAL_L = 0xffa894, CREAMW = 0xfff1d6, GRAY = 0x8a8f9e, PINKS = 0xff6f91, YELS = 0xffc85a;


  const RG_TINT = 0xf2cf5a;
  const WE = (50 * PI) / 180, WN = V(0, Math.sin(WE), Math.cos(WE)), WUP = V(0, Math.cos(WE), -Math.sin(WE)), WX = V(1, 0, 0);
  const WR = 1.9, WC = V(0, 1.5, 0.55), WPIV = WC.clone().addScaledVector(WN, 0.33);
  const WH = WC.clone().addScaledVector(WUP, WR);
  const LE = (20 * PI) / 180, LN = V(0, Math.sin(LE), Math.cos(LE)), LUP = V(0, Math.cos(LE), -Math.sin(LE)), LC = WH.clone().addScaledVector(LUP, WR);
  const WEYE = WC.clone().addScaledVector(WN, 0.3).addScaledVector(WUP, -0.42), WM = V(0, Math.sin(0.44), Math.cos(0.44)), WFC = WEYE.clone().addScaledVector(WM, -2.2);
  const W_HANDS = [[-55, 60], [-28, 32], [-112, 116]];
  LK.rogun_track = { name: '스톱워치 안개', names: { bubble: '스톱워치 안개', clump: '허들 뭉치', echo: '바통 메아리' },
    walk: { bubble: 'sprint', clump: 'hop', echo: 'zig' },
    bubble: (b) => { const out = [P.sph(0, 0.02, 0, 0.62, 16, WHITE, [1, 1, 0.9]), P.tor(0, 0.02, -0.02, 0.62, 0.07, RGOLD, [0, 0, 0], 24), P.sph(0, 0.02, -0.12, 0.56, 12, RGOLD_D, [1, 1, 0.8]),
        P.cyl(0, 0.7, -0.02, 0.07, 0.07, 0.16, RGOLD, null, 8), P.cyl(0, 0.82, -0.02, 0.16, 0.16, 0.1, RGOLD_L, null, 12), P.cyl(0.44, 0.5, -0.02, 0.06, 0.06, 0.16, RGOLD, [0, 0, -0.78], 6),
        P.box(0, 0.33, 0.52, [0.055, 0.3, 0.04], NAVY), P.sph(0, 0.18, 0.55, 0.05, 6, RRED),
        P.sph(-0.27, -0.6, 0.12, 0.17, 8, RBLUE, [1, 0.6, 1.5]), P.sph(0.27, -0.6, 0.12, 0.17, 8, RBLUE, [1, 0.6, 1.5]), P.box(-0.27, -0.68, 0.15, [0.26, 0.06, 0.46], WHITE), P.box(0.27, -0.68, 0.15, [0.26, 0.06, 0.46], WHITE)];
      [[0, 0.55], [0.52, 0.02], [-0.52, 0.02]].forEach(([x, y]) => out.push(P.box(x, y, Math.sqrt(Math.max(0.01, 0.62 * 0.62 - x * x - (y - 0.02) * (y - 0.02))) * 0.9, [0.05, 0.05, 0.05], NAVY)));
      return U(out, b); },
    clump: (b) => { const out = [P.sph(0, 0.82, 0.06, 0.86, 16, RBLUE), P.sph(0.78, 0.55, -0.1, 0.48, 10, RBLUE), P.sph(-0.78, 0.55, -0.1, 0.48, 10, RBLUE), P.sph(0, 0.45, -0.6, 0.5, 8, RBLUE_D),
        P.tor(0, 1.3, 0.06, 0.6, 0.09, WHITE, null, 20), P.sph(0.5, 1.48, -0.1, 0.14, 6, WHITE),
        P.cyl(-1.22, 0.5, 0.88, 0.07, 0.07, 0.9, WHITE, null, 8), P.cyl(1.22, 0.5, 0.88, 0.07, 0.07, 0.9, WHITE, null, 8), P.box(-1.22, 0.05, 0.6, [0.16, 0.08, 0.72], RRED), P.box(1.22, 0.05, 0.6, [0.16, 0.08, 0.72], RRED)];
      for (let i = 0; i < 6; i++) out.push(P.box(-1.0 + i * 0.4, 0.42, 0.9, [0.4, 0.2, 0.08], i % 2 ? WHITE : RBLUE_D));
      out.push(P.box(-1.22, 0.42, 0.9, [0.12, 0.24, 0.1], RRED), P.box(1.22, 0.42, 0.9, [0.12, 0.24, 0.1], RRED));
      return U(out, b); },
    echo: (b) => { const out = [P.cyl(0, 0.02, 0, 0.42, 0.42, 1.5, RGOLD, [0, 0, PI / 2], 18), P.sph(0.75, 0.02, 0, 0.42, 12, RGOLD_L, [0.35, 1, 1]), P.sph(-0.75, 0.02, 0, 0.42, 12, RGOLD_L, [0.35, 1, 1]),
        P.tor(0.5, 0.02, 0, 0.43, 0.05, RBLUE, [0, PI / 2, 0], 18), P.tor(-0.5, 0.02, 0, 0.43, 0.05, RBLUE, [0, PI / 2, 0], 18)];
      for (let i = 0; i < 4; i++) out.push(P.box(-0.95 - i * 0.12, 0.12 + Math.sin(i * 1.6) * 0.12, -0.45 - i * 0.38, [0.1, 0.04, 0.46], i % 2 ? 0x8fc4ff : RBLUE, [0.2, 0.35 * (i % 2 ? 1 : -1), 0]));
      [[0.35, 0.3], [-0.2, -0.2]].forEach(([x, y]) => out.push(P.box(x, y, -0.75, [0.05, 0.05, 0.7], WHITE)));
      return U(out, b); },
    boss: (b) => {
      const M = basis(WX, WUP, WN, WC), list = [[null, P.cyl(0, 0.16, 0.3, 2.3, 2.35, 0.32, RBLUE, null, 26)], [null, P.tor(0, 0.33, 0.3, 2.28, 0.06, WHITE, null, 28)], [null, P.cyl(0, 0.36, 0.3, 2.05, 2.1, 0.06, RBLUE_D, null, 22)],
        [null, at(lcyl(WR, WR, 0.5, 28), M, RGOLD)], [null, at(ltor(WR, 0.16, 0, 0, 0.25, 30, 5), M, RGOLD_L)], [null, at(lcyl(WR - 0.1, WR - 0.1, 0.06, 28, 0, 0, 0.27), M, CREAM)], [null, at(ltor(WR - 0.32, 0.025, 0, 0, 0.3, 24, 3), M, 0xe9d6a8)]];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2, big = i % 3 === 0; list.push([null, at(lcyl(big ? 0.13 : 0.08, big ? 0.13 : 0.08, 0.06, 6, Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0.31), M, big ? NAVY : RGOLD)]); }
      const hand = (L, w, col) => { const g = lbox(w, L, 0.08, 0, L / 2 - 0.12, 0.36); g.applyMatrix4(M); g.userData.col = col; return g; };
      list.push(['hh', hand(0.9, 0.24, INK)], ['hm', hand(1.3, 0.17, INK)], [null, at(new T.SphereGeometry(0.15, 10, 7).translate(0, 0, 0.36), M, RGOLD)]);
      const E3 = WC.clone().addScaledVector(WX, WR);
      list.push([null, P.cyl(E3.x + 0.2, E3.y, E3.z, 0.12, 0.12, 0.35, RGOLD, [0, 0, PI / 2], 10)], [null, P.cyl(E3.x + 0.42, E3.y, E3.z, 0.22, 0.22, 0.24, RGOLD_L, [0, 0, PI / 2], 12)], [null, P.tor(E3.x + 0.42, E3.y, E3.z, 0.23, 0.04, RGOLD_D, [0, PI / 2, 0], 14)],
        [null, P.tor(E3.x + 0.72, E3.y + 0.05, E3.z - 0.05, 0.25, 0.07, RGOLD, [0, PI / 2, 0], 16)]);
      const cur = new T.CatmullRomCurve3([V(E3.x + 0.8, E3.y + 0.25, E3.z - 0.1), V(2.85, 3.0, -0.1), V(2.55, 4.1, -1.35), V(2.0, 2.8, -2.4), V(1.45, 0.3, -2.7)]), NL = 19, q = new T.Quaternion();
      for (let i = 0; i < NL; i++) { const u = (i + 0.5) / NL, p = cur.getPointAt(u), t = cur.getTangentAt(u), side = V(0, 1, 0).cross(t).normalize(), up = t.clone().cross(side).normalize(), g = new T.TorusGeometry(0.15, 0.05, 3, 7); g.scale(1.35, 1, 1);
        g.applyMatrix4(new T.Matrix4().makeBasis(t, i % 2 ? side : up, i % 2 ? up : side)); g.translate(p.x, p.y, p.z); g.userData.col = i % 2 ? RGOLD_D : RGOLD; list.push([null, g]); }
      list.push([null, P.tor(1.35, 0.2, -2.75, 0.22, 0.06, RGOLD, null, 14)], [null, P.box(0.95, 0.2, -2.8, [0.6, 0.08, 0.1], RGOLD)], [null, P.box(0.72, 0.2, -2.7, [0.1, 0.08, 0.2], RGOLD)], [null, P.box(0.86, 0.2, -2.7, [0.08, 0.08, 0.16], RGOLD)]);
      return tg2geo(list, b); },
    parts: () => {
      const M = basis(WX, LUP, LN, LC);
      return [at(lcyl(WR, WR * 0.98, 0.32, 32), M, RGOLD), at(lcyl(WR - 0.15, WR - 0.15, 0.04, 32, 0, 0, 0.17), M, 0xffe9a8), at(ltor(WR - 0.04, 0.13, 0, 0, 0.12, 36), M, RBLUE), at(ltor(WR * 0.55, 0.035, 0, 0, 0.2, 28), M, RGOLD), at(ltor(WR * 0.3, 0.035, 0, 0, 0.2, 20), M, RGOLD),
        at(new T.SphereGeometry(0.16, 8, 6).translate(0, 0, 0.2), M, RBLUE), P.cyl(WH.x, WH.y, WH.z, 0.13, 0.13, 1.1, RGOLD_D, [0, 0, PI / 2], 10)]; },
    spin: false,
    bossC: [WFC.x, WFC.y, WFC.z],
    bossFace: { var: 'watch', mat: { color: RG_TINT, key: 'bosswatch', rim: 0.45, spec: 0.5, flashCol: 'vec3(1.0, 0.95, 0.8)', gy0: '0.0', gy1: '3.2', cx: WFC.x.toFixed(3), cy: WFC.y.toFixed(3), cz: WFC.z.toFixed(3), sep: 0.26, ey: +WM.y.toFixed(3), size: 0.19,
      faces: [{ mouth: 'flat' }, { mouth: 'o', sweat: true }, { lid: 0.5, mouth: 'wavy', sweat: true }] } },
    bossDraw: (function () {
      let cyc = 0, hh = W_HANDS[0][0], hm = W_HANDS[0][1], lh = null, lm = null; const st = {};
      return function (o, b, t, dt, ph) {
        const beat = 0.5 / (1 + ph * 0.25); cyc += dt / beat;
        const f = cyc - Math.floor(cyc), j = (f < 0.2 ? Math.sin((f / 0.2) * PI) * 0.12 : 0) + (b.flash > 0.3 ? (b.flash - 0.3) * 0.25 : 0);
        const ry = WH.y * Math.cos(j) - WH.z * Math.sin(j), rz = WH.y * Math.sin(j) + WH.z * Math.cos(j);
        o.pgr.rotation.set(j, 0, 0); o.pgr.position.set(0, WH.y - ry, WH.z - rz); o.pgr.scale.set(1, 1, 1);
        sway(o, st, 'z', Math.sin(PI * cyc * 0.5) * 0.105, !!b.wob, 8, dt, null);
        const tg = W_HANDS[Math.max(0, Math.min(2, ph | 0))], tick = f < 0.12 ? 3 : 0; hh += (tg[0] - hh) * (1 - Math.exp(-6 * dt)); hm += (tg[1] + tick - hm) * (1 - Math.exp(-10 * dt));
        const g = o.mesh.geometry, R = g.userData.rng;
        if (R && R.hh && (lh === null || Math.abs(hh - lh) > 0.05 || Math.abs(hm - lm) > 0.05) && g.getAttribute('position').count === g.userData.n) { lh = hh; lm = hm; rotRange(g, R.hh, WPIV, WN, (-hh * PI) / 180); rotRange(g, R.hm, WPIV, WN, (-hm * PI) / 180); dirty(g); }
      };
    })(),
  };


  const AN_TINT = 0xff7cc0, HS = 0.125, HT = (15 * PI) / 180, HC = V(0, 2.78, 0);
  const HN = V(0, Math.sin(HT), Math.cos(HT)), HUP = V(0, Math.cos(HT), -Math.sin(HT)), HM = basis(V(1, 0, 0), HUP, HN, HC);
  const heartPts = (k, n) => { const out = []; n = n || 56; for (let i = 0; i < n; i++) { const t = (i / n) * PI * 2, s = Math.sin(t); out.push([16 * s * s * s * HS * k, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * HS * k + 0.3 * (1 - k)]); } return out; };
  const HEYE = V(0, 0.12, 0.22).applyMatrix4(HM), HFC = HEYE.clone().addScaledVector(HN, -2.2);
  let anCol = null;
  LK.annaconda_stage = { name: '네온 리본 안개', names: { bubble: '네온 리본 안개', clump: '선물상자 뭉치', echo: '탬버린 메아리' },
    walk: { bubble: 'coil', clump: 'spin', echo: 'dash' },
    bubble: (b) => U([P.sph(0, 0.02, 0, 0.62, 16, MAG, [1, 0.98, 1]), P.sph(0.46, -0.28, -0.1, 0.26, 8, MAG), P.sph(-0.46, -0.28, -0.1, 0.26, 8, MAG), P.sph(0, -0.05, -0.56, 0.3, 8, 0xd8307f),
      P.tor(0, 0.02, 0, 0.78, 0.06, NEON, [PI / 2 - 0.5, 0, 0.45], 28), P.tor(0, 0.02, 0, 0.78, 0.022, 0xffffff, [PI / 2 - 0.5, 0, 0.45], 28),
      P.sph(0.66, -0.36, 0.32, 0.12, 8, GOLD2), P.box(0.68, -0.42, 0.43, [0.12, 0.025, 0.02], 0x8a5a10), P.cyl(0.62, -0.22, 0.3, 0.02, 0.02, 0.12, GOLD2, null, 4)], b),
    clump: (b) => { const out = [P.box(0, 0.75, 0.06, [1.55, 1.36, 1.4], PURP2), P.box(0, 1.5, 0.06, [1.72, 0.24, 1.56], MAG),
        P.box(0, 0.75, 0.77, [0.24, 1.36, 0.03], GOLD2), P.box(0, 0.75, -0.65, [0.24, 1.36, 0.03], GOLD2), P.box(0, 1.63, 0.06, [0.26, 0.03, 1.58], GOLD2), P.box(0.78, 0.75, 0.06, [0.03, 1.36, 0.24], GOLD2), P.box(-0.78, 0.75, 0.06, [0.03, 1.36, 0.24], GOLD2),
        P.tor(-0.32, 1.86, 0.06, 0.26, 0.08, GOLD2, [0, 0, 0.55], 14), P.tor(0.32, 1.86, 0.06, 0.26, 0.08, GOLD2, [0, 0, -0.55], 14), P.sph(0, 1.72, 0.06, 0.14, 8, 0xffe07a),
        P.cyl(-0.2, 1.62, 0.4, 0.05, 0.08, 0.4, GOLD2, [0.6, 0, 0.3], 5), P.cyl(0.2, 1.62, 0.4, 0.05, 0.08, 0.4, GOLD2, [0.6, 0, -0.3], 5)];
      [[0.79, 1.15, 0.5], [0.79, 0.35, -0.35], [-0.79, 1.05, -0.4], [-0.79, 0.35, 0.45]].forEach(([x, y, z]) => out.push(P.sph(x, y, z, 0.11, 6, LAVP, [0.3, 1, 1])));
      return U(out, b); },
    echo: (b) => { const out = [P.sph(0, 0.02, -0.05, 0.4, 10, MAG), P.tube(0, 0.02, 0.42, 0.64, 0.64, 0.26, GOLD2, [PI / 2, 0, 0], 24), P.cyl(0, 0.02, 0.46, 0.62, 0.62, 0.05, 0xfff0e6, [PI / 2, 0, 0], 24), P.tor(0, 0.02, 0.55, 0.64, 0.035, 0xe0a020, [0, 0, 0], 24)];
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6, x = Math.cos(a) * 0.66, y = 0.02 + Math.sin(a) * 0.66; out.push(P.cyl(x, y, 0.42, 0.1, 0.1, 0.035, GOLD2, [0, 0, a], 8), P.cyl(x * 1.06, y * 1.06, 0.42, 0.1, 0.1, 0.035, 0xfff0a0, [0, 0, a], 8)); }
      for (let i = 0; i < 4; i++) out.push(P.sph(Math.sin(i * 1.3) * 0.25, -0.55 - i * 0.12, -0.2 - i * 0.3, 0.16 - i * 0.02, 6, i % 2 ? NEON : MAG, [1.6, 0.35, 1]));
      return U(out, b); },
    boss: (b) => {
      const list = [[null, P.cyl(0, 0.22, 0.1, 2.25, 2.35, 0.44, 0x3a1650, null, 32)], [null, P.tor(0, 0.44, 0.1, 2.25, 0.07, GOLD2, null, 36)], [null, P.box(0, 0.12, 2.2, [1.6, 0.24, 0.5], 0x5a2370)], [null, P.tor(0, 0.46, 0.1, 1.6, 0.03, 0x9a5ad8, null, 30)],
        [null, at(shapeG(heartPts(1.0), 0.32), HM, 0xc8287f)], [null, at(shapeG(heartPts(0.9), 0.4).translate(0, 0, 0.03), HM, PLUM)],
        ['neon', at(tubeG(heartPts(0.95).map(([x, y]) => [x, y, 0.27]), 0.12, 64, 5, true), HM, NEON)],
        [null, P.cyl(-0.7, 0.9, -0.1, 0.07, 0.09, 1.0, GOLD2, [0, 0, 0.35], 8)], [null, P.cyl(0.7, 0.9, -0.1, 0.07, 0.09, 1.0, GOLD2, [0, 0, -0.35], 8)]];
      heartPts(1.07, 16).forEach(([x, y], i) => list.push(['b' + i, at(new T.SphereGeometry(0.11, 7, 5).translate(x, y, 0.08), HM, 0xffe9a0)]));
      return tg2geo(list, b); },
    parts: () => {
      const out = [], CAB = [[[-1.2, 3.4, -0.35], [-1.8, 2.6, -1.2], [-0.6, 1.8, -1.6], [-1.5, 0.9, -2.2], [-2.0, 0.25, -2.6]], [[0.4, 3.8, -0.4], [0.9, 2.9, -1.4], [-0.2, 2.1, -1.9], [0.6, 1.0, -2.0], [0.9, 0.25, -2.9]],
        [[1.3, 3.0, -0.3], [2.0, 2.2, -1.0], [1.2, 1.6, -1.8], [1.9, 0.7, -1.9], [2.2, 0.25, -2.4]], [[-0.4, 2.2, -0.3], [-0.2, 1.4, -1.0], [-1.0, 1.0, -1.3], [-0.6, 0.5, -2.3], [-0.2, 0.25, -3.0]]], COL = [0x2b2533, PURP2, 0x2b2533, MAG];
      CAB.forEach((c, i) => { c = c.map(([x, y, z]) => [x * 0.88, y, z * 0.9]); const g = tubeG(c, 0.14, 22, 5); g.userData.col = COL[i]; out.push(g); const e = c[c.length - 1], p = c[c.length - 2], a = Math.atan2(e[0] - p[0], e[2] - p[2]);
        out.push(P.box(e[0], e[1], e[2], [0.34, 0.28, 0.42], i % 2 ? GOLD2 : 0x4a4256, [0, a, 0]), P.box(e[0] + Math.sin(a) * 0.3 - Math.cos(a) * 0.08, e[1], e[2] + Math.cos(a) * 0.3 + Math.sin(a) * 0.08, [0.05, 0.06, 0.22], 0xd8dce4, [0, a, 0]), P.box(e[0] + Math.sin(a) * 0.3 + Math.cos(a) * 0.08, e[1], e[2] + Math.cos(a) * 0.3 - Math.sin(a) * 0.08, [0.05, 0.06, 0.22], 0xd8dce4, [0, a, 0])); });
      return out; },
    spin: false,
    bossC: [HFC.x, HFC.y, HFC.z],
    bossFace: { var: 'heart', mat: { color: AN_TINT, key: 'bossheart', rim: 0.5, spec: 0.35, flashCol: 'vec3(1.05, 0.85, 1.0)', gy0: '0.4', gy1: '4.4', cx: HFC.x.toFixed(3), cy: HFC.y.toFixed(3), cz: HFC.z.toFixed(3), sep: 0.3, ey: +HN.y.toFixed(3), size: 0.29,
      faces: [{ brow: true, mouth: 'pout' }, { brow: 'worry', mouth: 'o', sweat: true }, { lid: 0.45, brow: 'worry', mouth: 'wavy', sweat: true }] } },
    bossDraw: (function () {
      let cyc = 0, last = -1;
      return function (o, b, t, dt, ph) {
        const beat = 0.5 / (1 + ph * 0.3); cyc += dt / beat;
        const k = Math.floor(cyc), f = cyc - k, bob = Math.abs(Math.sin(PI * cyc)) * 0.12;
        o.group.position.y += bob; o.group.scale.y *= 1 - bob * 0.3; o.group.scale.x *= 1 + bob * 0.12; o.group.scale.z *= 1 + bob * 0.12;
        o.pgr.rotation.set(0, Math.sin(t * 1.3) * 0.05, Math.sin(t * 1.7) * 0.02); o.pgr.position.set(0, 0, 0); o.pgr.scale.set(1, 1, 1);
        const g = o.mesh.geometry, R = g.userData.rng; if (!R || !R.neon || g.getAttribute('position').count !== g.userData.n) return;
        const dim = f > 0.78 || (ph >= 1 && Math.sin(t * 23) > 0.75), key = (dim ? 1 : 0) + (k % 2) * 2 + (b.flash > 0.2 ? 4 : 0);
        if (key === last) return; last = key;
        const ca = g.getAttribute('color'), a = ca.array, oc = anCol && anCol.g === g ? anCol.c : (anCol = { g, c: a.slice() }).c;
        const put = (rg, m) => { for (let j = rg[0] * 3, e = (rg[0] + rg[1]) * 3; j < e; j++) a[j] = oc[j] * m; };
        put(R.neon, b.flash > 0.2 ? 1.25 : dim ? 0.38 : 1.12);
        for (let i = 0; i < 16; i++) put(R['b' + i], (i + k) % 2 ? 0.55 : 1.15);
        ca.needsUpdate = true;
      };
    })(),
  };


  const HA_TINT = 0xf1e4c8, DR = 2.5;
  const SC0 = V(0, 0.8, -0.6).setLength(DR - 0.05), SDIR = V(-0.3, 0.75, -0.6).normalize(), SAX = SDIR.clone().cross(V(0, 1, 0)).normalize();
  const SUNC = V(0, 3.42, 0.62), DEYE = V(0, Math.sin(0.85), Math.cos(0.85)).multiplyScalar(DR), DFC = V(0, 0.5, -0.6);
  let haRng = null;
  LK.haena_sunrise = { name: '햇살 구슬 안개', names: { bubble: '햇살 구슬 안개', clump: '꼬마 행성 뭉치', echo: '별똥 메아리' },
    walk: { bubble: 'rise', clump: 'orbit', echo: 'dash' },
    bubble: (b) => U([P.sph(0, 0.02, 0, 0.6, 16, ORG), starY(0, 0.02, -0.16, 1.0, 0.74, 0.14, SUNY, 0, 10), P.tor(0, 0.02, -0.04, 0.62, 0.05, SUNY, [0, 0, 0], 24), P.sph(0, -0.04, -0.52, 0.3, 8, ORG_D)], b),
    clump: (b) => U([P.sph(0, 0.85, 0.05, 0.88, 18, PURP), P.sph(-0.55, 1.35, 0.3, 0.16, 8, 0x6e44b8, [1, 1, 0.4]), P.sph(0.62, 0.45, 0.45, 0.13, 8, 0x6e44b8, [1, 1, 0.4]), P.sph(0.7, 1.25, -0.3, 0.18, 8, 0x6e44b8),
      P.tor(0, 0.85, 0.05, 1.32, 0.22, PINKL, [PI / 2 + 0.35, 0, 0.28], 36), P.tor(0, 0.85, 0.05, 1.06, 0.05, 0xfff0f4, [PI / 2 + 0.35, 0, 0.28], 32), P.sph(1.3, 1.65, -0.35, 0.2, 8, SUNY)], b),
    echo: (b) => { const out = [P.sph(0, 0.02, 0, 0.5, 14, SUNY), P.star(0, 0.02, 0.05, 0.95, 0.5, 0.3, 0xffb020, 5), P.cone(0, 0.06, -1.0, 0.4, 1.35, SKYB, [-PI / 2 - 0.12, 0, 0], 12), P.cone(0, 0.1, -1.55, 0.22, 0.9, 0xd6f1ff, [-PI / 2 - 0.12, 0, 0], 10)];
      [[0.45, 0.4, -1.3], [-0.4, -0.15, -1.6], [0.2, -0.35, -2.0]].forEach(([x, y, z]) => out.push(P.oct(x, y, z, 0.1, 0xffffff, [1, 1.3, 1])));
      return U(out, b); },
    boss: (b) => {
      const out = [mk(new T.SphereGeometry(DR, 36, 14, 0, PI * 2, 0, PI / 2), 0, 0.05, 0, DOME), P.tor(0, 0.12, 0, DR, 0.18, COPPER, null, 40), P.tor(0, 0.62, 0, Math.sqrt(DR * DR - 0.57 * 0.57) + 0.02, 0.07, COPPER, null, 40),
        mk(new T.SphereGeometry(DR + 0.03, 4, 10, PI * 1.5 - 0.24, 0.48, 0, 1.35), 0, 0.05, 0, 0x2c3358),
        P.box(SC0.x, SC0.y, SC0.z, [1.0, 0.5, 0.7], COPPER), P.cyl(0, DR + 0.08, 0.35, 0.2, 0.26, 0.2, COPPER, null, 10)];
      [-1, 1].forEach((s) => { out.push(mk(new T.TorusGeometry(DR + 0.01, 0.06, 4, 16, PI / 2), 0, 0.05, 0, COPPER, [0, PI / 2 + s * 1.05, 0]), mk(new T.TorusGeometry(DR + 0.01, 0.06, 4, 16, PI / 2), 0, 0.05, 0, COPPER, [0, PI / 2 + s * 2.1, 0])); const d = V(0.52 * s, 0.6, 0.72).normalize(); out.push(disc(d.clone().multiplyScalar(DR + 0.01).add(V(0, 0.05, 0)), d, 0.3, 0.05, 0xff8a3a)); });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; if (Math.abs(Math.sin(a)) < 0.5 && Math.cos(a) > 0) continue; out.push(P.sph(Math.sin(a) * (DR - 0.02), 0.38, Math.cos(a) * (DR - 0.02), 0.07, 5, COPPER)); }
      return U(out, b); },
    parts: () => {
      const M = basis(SAX, SDIR, SAX.clone().cross(SDIR).normalize(), SC0), cy = (r0, r1, h, y, col, seg) => { const g = new T.CylinderGeometry(r0, r1, h, seg || 18); g.translate(0, y, 0); return at(g, M, col); };
      const list = [['scope', cy(0.46, 0.36, 3.1, 0.95, 0x34508f)], ['scope', cy(0.5, 0.5, 0.22, 2.4, ORG)], ['scope', cy(0.43, 0.43, 0.16, 1.15, ORG)], ['scope', cy(0.4, 0.4, 0.16, -0.25, ORG)], ['scope', cy(0.36, 0.36, 0.05, 2.52, 0xbfe6ff)], ['scope', cy(0.14, 0.18, 0.5, -0.75, 0x2c3358, 10)],
        ['scope', at(new T.SphereGeometry(0.2, 8, 6), M, COPPER)],
        [null, P.cyl(SUNC.x, (DR + 0.15 + SUNC.y) / 2, SUNC.z - 0.2, 0.06, 0.06, SUNC.y - DR - 0.1, COPPER, null, 6)], ['sun', mk(gearG(0.58, 0.14, 10), SUNC.x, SUNC.y, SUNC.z, SUNY)], ['sun', mk(new T.CylinderGeometry(0.34, 0.34, 0.2, 16), SUNC.x, SUNC.y, SUNC.z, ORG, [PI / 2, 0, 0])],
        ['sun', mk(new T.CylinderGeometry(0.16, 0.16, 0.24, 12), SUNC.x, SUNC.y, SUNC.z, 0xffe27a, [PI / 2, 0, 0])]];
      const tg = tagged(list, 0xffffff); haRng = tg; return tg.geos; },
    spin: false,
    bossC: [DFC.x, DFC.y, DFC.z],
    bossFace: { var: 'dome', mat: { color: HA_TINT, key: 'bossdome', rim: 0.35, spec: 0.2, flashCol: 'vec3(1.0, 0.95, 0.85)', gy0: '0.0', gy1: '2.6', cx: DFC.x.toFixed(3), cy: DFC.y.toFixed(3), cz: DFC.z.toFixed(3), sep: 0.28, ey: +DEYE.clone().sub(DFC).normalize().y.toFixed(3), size: 0.25,
      faces: [{ lid: 0.62, mouth: 'o' }, { lid: 0.12, brow: true, mouth: 'pout' }, { lid: 0.55, brow: 'worry', mouth: 'wavy', sweat: true }] } },
    bossDraw: (function () {
      let cyc = 0, rot = 0; const st = {};
      return function (o, b, t, dt, ph) {
        const beat = 0.5 / (1 + ph * 0.25); cyc += dt / beat; rot += dt * (0.8 + ph * 0.5);
        sway(o, st, 'y', Math.sin(t * 0.7) * 0.26, false, 3, dt, null);
        resetP(o);
        const g = o.parts.geometry, TGR = haRng; if (!TGR || g.getAttribute('position').count !== TGR.n) return;
        rotRange(g, TGR.rng.scope, SC0, SAX, Math.sin(PI * cyc * 0.5) * 0.13 + (b.flash > 0.3 ? 0.08 : 0));
        rotRange(g, TGR.rng.sun, SUNC, V(0, 0, 1), -rot); dirty(g);
      };
    })(),
  };


  const DE_TINT = 0xc8f25a, WCZ = 2.2, WRHO = 3.2, WPHI = (70 * PI) / 180;
  const WPROF = [[-1.3, 0], [-1.38, 0.7], [-1.32, 1.6], [-1.12, 2.5], [-0.75, 3.3], [-0.25, 3.85], [0.3, 4.0], [0.7, 3.84], [0.9, 3.48], [0.74, 3.12], [0.42, 3.0], [0.1, 2.86], [-0.16, 2.55], [-0.27, 2.0], [-0.2, 1.3], [0.1, 0.6], [0.6, 0.18], [1.25, 0]];
  const wTap = (phi) => 0.22 + 0.78 * Math.pow(Math.max(0, Math.cos((phi / WPHI) * PI * 0.5)), 0.55);
  const WCOL = (i) => (i >= 7 && i <= 9 ? 0xffffff : i === 6 || i === 10 ? AQUA_L : i <= 2 ? AQUA_D : AQUA);
  function waveGeo(base) {
    const nP = WPROF.length, nS = 30, pos = [], col = [], idx = [], cc = WPROF.map((_, i) => ratio(WCOL(i), base));
    let area = 0; for (let i = 0; i < nP; i++) { const a = WPROF[i], c = WPROF[(i + 1) % nP]; area += a[0] * c[1] - c[0] * a[1]; }
    const put = (phi, u, y, c) => { const s = wTap(phi), rho = WRHO - u * s; pos.push(rho * Math.sin(phi), y * s, WCZ - rho * Math.cos(phi)); col.push(c[0], c[1], c[2]); };
    for (let j = 0; j <= nS; j++) { const phi = -WPHI + (j / nS) * 2 * WPHI; for (let i = 0; i < nP; i++) put(phi, WPROF[i][0], WPROF[i][1], cc[i]); }
    for (let j = 0; j < nS; j++) for (let i = 0; i < nP; i++) { const a = j * nP + i, b2 = (j + 1) * nP + i, c = j * nP + ((i + 1) % nP), d = (j + 1) * nP + ((i + 1) % nP); if (area < 0) idx.push(a, c, b2, b2, c, d); else idx.push(a, b2, c, b2, d, c); }
    const cu = WPROF.reduce((s, p) => s + p[0], 0) / nP, cy = WPROF.reduce((s, p) => s + p[1], 0) / nP;
    [-1, 1].forEach((sgn) => { const phi = sgn * WPHI, o = pos.length / 3; for (let i = 0; i < nP; i++) put(phi, WPROF[i][0], WPROF[i][1], cc[i]); put(phi, cu, cy, cc[0]); const ci = o + nP;
      for (let i = 0; i < nP; i++) { const a = o + i, c = o + ((i + 1) % nP); if ((area < 0) === (sgn < 0)) idx.push(ci, a, c); else idx.push(ci, c, a); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); g.computeVertexNormals();
    g.userData.vc = true; return g;
  }
  const DEYE2 = V(0, 1.45, WCZ - (WRHO + 0.22)), WFC2 = DEYE2.clone().add(V(0, -0.05, -1.1)), FLAGP = V(-0.35, 3.85, WCZ - (WRHO - 0.1) * Math.cos(-0.11));
  function waveCurl(x, y, z, A, outP, nx, ny, nz, outN) {
    const dz = WCZ - z, rho = Math.hypot(x, dz) || 1, sp = x / rho, cp = dz / rho, phi = Math.atan2(x, dz), s = wTap(Math.max(-WPHI, Math.min(WPHI, phi))), uP = -0.6 * s, yP = 2.3 * s, h = y - yP;
    if (h <= 0) { outP[0] = x; outP[1] = y; outP[2] = z; if (outN) { outN[0] = nx; outN[1] = ny; outN[2] = nz; } return; }
    const a = A * sm(h / (1.7 * s)), ca = Math.cos(a), sa = Math.sin(a), f = WRHO - rho - uP, f2 = f * ca + h * sa, h2 = -f * sa + h * ca, rho2 = WRHO - uP - f2;
    outP[0] = rho2 * sp; outP[1] = yP + h2; outP[2] = WCZ - rho2 * cp;
    if (outN) { const nr = nx * sp - nz * cp, nt = nx * cp + nz * sp, nf = -nr, nf2 = nf * ca + ny * sa, nh2 = -nf * sa + ny * ca, nr2 = -nf2; outN[0] = nr2 * sp + nt * cp; outN[1] = nh2; outN[2] = -nr2 * cp + nt * sp; }
  }
  let deRng = null;
  LK.deta_pool = { name: '라임 물방울 안개', names: { bubble: '라임 물방울 안개', clump: '튜브 뭉치', echo: '깃발 메아리' },
    walk: { bubble: 'splash', clump: 'roll', echo: 'jump' },
    bubble: (b) => { const out = [P.sph(0, 0.0, 0, 0.6, 16, AQUA, [1, 1, 0.95]), P.cone(0, 0.62, -0.12, 0.37, 0.62, AQUA, [-0.35, 0, 0], 14), P.sph(-0.3, 0.32, 0.43, 0.08, 6, 0xffffff), P.sph(0, -0.05, -0.52, 0.28, 8, AQUA_D)];
      for (let i = 0; i < 4; i++) out.push(P.sph(0, 0.66 + Math.sin((i / 3) * PI) * 0.12, 0.3 - i * 0.2, 0.17 - i * 0.015, 8, i % 2 ? LIME_D : LIME, [0.35, 1, 0.8]));
      return U(out, b); },
    clump: (b) => { const out = [P.sph(0, 0.85, 0.06, 0.84, 18, AQUA), P.sph(0, 0.5, -0.55, 0.5, 8, AQUA_D), P.sph(0.4, 1.4, 0.5, 0.1, 6, 0xffffff)];
      for (let k = 0; k < 8; k++) out.push(torA(0, 0.48, 0.06, 0.98, 0.31, PI / 4 + 0.01, k % 2 ? 0xffffff : LIME, [PI / 2, (k * PI) / 4, 0], 6));
      for (let i = 0; i < 3; i++) out.push(P.sph(0, 1.62 + Math.sin(i) * 0.05, 0.3 - i * 0.28, 0.14, 7, LIME, [0.35, 1, 0.8]));
      return U(out, b); },
    echo: (b) => { const fl = [[-0.55, 0.45], [0.75, 0.45], [0.58, 0.24], [0.75, 0.03], [0.58, -0.18], [0.75, -0.4], [-0.55, -0.4]];
      const out = [P.sph(0, 0.0, -0.05, 0.36, 10, AQUA), mk(shapeG(fl, 0.12), 0.05, 0.03, 0.62, LIME), P.box(0, -0.28, 0.69, [1.12, 0.12, 0.03], BLK), P.box(0, 0.33, 0.69, [1.12, 0.05, 0.03], LIME_D),
        P.cyl(-0.56, -0.12, 0.62, 0.05, 0.05, 1.7, RGOLD, null, 8), P.sph(-0.56, 0.78, 0.62, 0.1, 8, RGOLD_L), P.sph(-0.56, -0.98, 0.62, 0.07, 6, RGOLD)];
      return U(out, b); },
    boss: (b) => tg2geo([['wave', waveGeo(b)], [null, P.sph(-2.75, 0.18, 1.15, 0.35, 8, 0xffffff, [1, 0.5, 1])], [null, P.sph(2.75, 0.18, 1.15, 0.35, 8, 0xffffff, [1, 0.5, 1])], [null, P.sph(0, 0.12, 1.55, 0.45, 8, AQUA_L, [2.2, 0.3, 0.8])]], b),
    parts: () => {
      const fs = [[0, 0], [1.3, 0], [1.04, 0.21], [1.3, 0.425], [1.04, 0.64], [1.3, 0.85], [0, 0.85]];
      const list = [[null, P.cyl(FLAGP.x, FLAGP.y + 0.7, FLAGP.z, 0.06, 0.07, 1.6, RGOLD, null, 8)], [null, P.sph(FLAGP.x, FLAGP.y + 1.55, FLAGP.z, 0.13, 8, RGOLD_L)],
        ['flag', mk(shapeG(fs, 0.06), FLAGP.x + 0.06, FLAGP.y + 0.45, FLAGP.z, LIME)], ['flag', mk(new T.BoxGeometry(1.2, 0.12, 0.08), FLAGP.x + 0.58, FLAGP.y + 0.66, FLAGP.z, BLK)]];
      const rc = V(2.32, 2.4, 0.42); for (let k = 0; k < 8; k++) { const g = new T.TorusGeometry(0.5, 0.17, 6, 6, PI / 4 + 0.01); g.rotateZ((k * PI) / 4); g.rotateY(0.75); g.translate(rc.x, rc.y, rc.z); g.userData.col = k % 2 ? 0xffffff : LIME; list.push([null, g]); }
      const tg = tagged(list, 0xffffff); deRng = tg; return tg.geos; },
    spin: false,
    bossC: [WFC2.x, WFC2.y, WFC2.z],
    bossFace: { var: 'wave', mat: { color: DE_TINT, key: 'bosswave', rim: 0.45, spec: 0.45, flashCol: 'vec3(0.9, 1.0, 1.05)', gy0: '0.0', gy1: '4.0', cx: WFC2.x.toFixed(3), cy: WFC2.y.toFixed(3), cz: WFC2.z.toFixed(3), sep: 0.26, ey: +DEYE2.clone().sub(WFC2).normalize().y.toFixed(3), size: 0.27,
      faces: [{ lid: 0.25, mouth: 'pout' }, { mouth: 'o', sweat: true }, { lid: 0.55, mouth: 'wavy', sweat: true }] } },
    bossDraw: (function () {
      let cyc = 0; const op = [0, 0, 0], onv = [0, 0, 0], fp = [0, 0, 0];
      return function (o, b, t, dt, ph) {
        const beat = 0.5 / (1 + ph * 0.25); cyc += dt / beat;
        const A = 0.05 + 0.2 * (0.5 - 0.5 * Math.cos(PI * cyc * 0.5)) + (b.flash > 0.3 ? 0.08 : 0);
        o.group.position.y += Math.abs(Math.sin(PI * cyc * 0.5)) * 0.06;
        const g = o.mesh.geometry, R = g.userData.rng;
        if (R && R.wave && g.getAttribute('position').count === g.userData.n) {
          const c = orig(g), pa = g.getAttribute('position').array, na = g.getAttribute('normal').array, on = g.getAttribute('outlineNormal'), oa = on ? on.array : null;
          for (let j = R.wave[0] * 3, e = (R.wave[0] + R.wave[1]) * 3; j < e; j += 3) {
            waveCurl(c.p[j], c.p[j + 1], c.p[j + 2], A, op, c.n[j], c.n[j + 1], c.n[j + 2], onv); pa[j] = op[0]; pa[j + 1] = op[1]; pa[j + 2] = op[2]; na[j] = onv[0]; na[j + 1] = onv[1]; na[j + 2] = onv[2];
            if (oa) { waveCurl(c.p[j], c.p[j + 1], c.p[j + 2], A, op, c.o[j], c.o[j + 1], c.o[j + 2], onv); oa[j] = onv[0]; oa[j + 1] = onv[1]; oa[j + 2] = onv[2]; }
          }
          dirty(g);
        }
        waveCurl(FLAGP.x, FLAGP.y, FLAGP.z, A, fp); o.pgr.position.set(fp[0] - FLAGP.x, fp[1] - FLAGP.y, fp[2] - FLAGP.z); o.pgr.rotation.set(0, 0, 0); o.pgr.scale.set(1, 1, 1);
        const pg = o.parts.geometry, TGR = deRng; if (!TGR || pg.getAttribute('position').count !== TGR.n) return;
        const c = orig(pg), pa = pg.getAttribute('position').array, rg = TGR.rng.flag;
        for (let j = rg[0] * 3, e = (rg[0] + rg[1]) * 3; j < e; j += 3) { const u = Math.max(0, c.p[j] - FLAGP.x); pa[j + 2] = c.p[j + 2] + Math.sin(t * 9 + ph - u * 3.2) * 0.14 * Math.min(1, u / 1.0); }
        pg.getAttribute('position').needsUpdate = true;
      };
    })(),
  };


  const WO_TINT = 0xff8a6a, BE = PI / 4, BD = V(0, Math.sin(BE), -Math.cos(BE)), BN = V(0, Math.cos(BE), Math.sin(BE)), BX = V(1, 0, 0), BC = V(0, 2.25, 0);
  const BM = basis(BX, BD, BN, BC), BTAIL = BC.clone().addScaledVector(BD, -3.0), BEYE = BC.clone().addScaledVector(BN, 0.2).addScaledVector(BD, 0.3), BFC = BEYE.clone().addScaledVector(V(0, Math.sin(0.5), Math.cos(0.5)), -2.3);
  const stadium = (w, L) => { const s = [], r = w / 2, h = L / 2 - r; for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI; s.push([Math.cos(a) * r, h + Math.sin(a) * r]); } for (let i = 0; i <= 10; i++) { const a = PI + (i / 10) * PI; s.push([Math.cos(a) * r, -h + Math.sin(a) * r]); } return s; };
  const WHEEL = [[-1.1, -2.0], [1.1, -2.0], [-1.1, 2.0], [1.1, 2.0]], WZ = 0.66;
  let woRng = null;
  LK.woad_skate = { name: '코랄 바퀴 안개', names: { bubble: '코랄 바퀴 안개', clump: '램프 뭉치', echo: '그라인드 메아리' },
    walk: { bubble: 'carve', clump: 'slide', echo: 'rail' },
    bubble: (b) => { const out = [P.sph(0, 0.04, 0, 0.58, 16, CORAL), P.sph(0, 0.0, -0.5, 0.28, 8, 0xe85a4c), P.sph(0.36, 0.38, 0.28, 0.08, 6, CORAL_L),
        P.box(0, -0.62, 0.02, [1.0, 0.08, 0.5], PURP), P.cyl(0.5, -0.62, 0.02, 0.25, 0.25, 0.08, PURP, null, 12), P.cyl(-0.5, -0.62, 0.02, 0.25, 0.25, 0.08, PURP, null, 12), P.box(0, -0.575, 0.02, [1.4, 0.02, 0.12], ORG)];
      [-0.42, 0.42].forEach((x) => [-0.17, 0.17].forEach((z) => out.push(P.cyl(x, -0.77, z, 0.12, 0.12, 0.1, CREAMW, [0, 0, PI / 2], 10))));
      return U(out, b); },
    clump: (b) => { const sh = []; for (let i = 0; i <= 8; i++) { const k = i / 8, x = -1.5 + k * 2.3, y = k * 2.6 - Math.sin(k * PI) * 0.06; sh.push([x, y]); } sh.reverse(); sh.unshift([1.05, 0], [1.05, 2.6]);
      const ang = Math.atan2(2.6, 2.3), out = [mk(shapeG(sh, 1.3), 0, 0, 0.06, ORG), mk(new T.BoxGeometry(3.42, 0.06, 1.32), -0.35 - Math.sin(ang) * 0.04, 1.3 + Math.cos(ang) * 0.04, 0.06, GRAY, [0, 0, ang]),
        P.cyl(0.84, 2.63, 0.06, 0.08, 0.08, 1.42, 0xc9d0d8, [PI / 2, 0, 0], 8), P.box(1.08, 1.3, 0.06, [0.06, 2.6, 1.32], 0xd9772a), P.box(-0.35, 0.03, 0.06, [3.0, 0.06, 1.34], 0x6a6f7c)];
      [[0.6, 0.35], [-0.55, 0.35], [0.85, 1.9]].forEach(([x, y]) => out.push(P.sph(x, y, 0.72, 0.045, 5, 0x6a6f7c)));
      return U(out, b); },
    echo: (b) => { const out = [P.box(0, 0.02, 0.55, [0.62, 1.2, 0.1], CORAL), P.cyl(0, 0.62, 0.55, 0.31, 0.31, 0.1, CORAL, [PI / 2, 0, 0], 14), P.cyl(0, -0.58, 0.55, 0.31, 0.31, 0.1, CORAL, [PI / 2, 0, 0], 14),
        P.box(0, 0.55, 0.61, [0.6, 0.18, 0.02], PURP), P.box(0, -0.52, 0.61, [0.6, 0.18, 0.02], ORG), P.box(0, 0.62, 0.66, [0.4, 0.1, 0.1], RGOLD), P.box(0, -0.58, 0.66, [0.4, 0.1, 0.1], RGOLD), P.sph(0, 0.0, 0.1, 0.38, 10, CORAL)];
      [0.62, -0.58].forEach((y) => [-0.3, 0.3].forEach((x) => out.push(P.cyl(x, y, 0.74, 0.12, 0.12, 0.1, CREAMW, [0, 0, PI / 2], 10))));
      out.forEach((g) => g.rotateZ(0.32));
      for (let i = 0; i < 3; i++) out.push(P.tor(0.1 * i, 0.0, -0.3 - i * 0.42, 0.55 - i * 0.12, 0.06 - i * 0.01, i % 2 ? 0xffb45a : ORG, [0, 0, 0], 20));
      return U(out, b); },
    boss: (b) => {
      const list = [[null, at(shapeG(stadium(1.8, 6.0), 0.1).translate(0, 0, -0.05), BM, CORAL)], [null, at(shapeG(stadium(1.8, 6.0), 0.1).translate(0, 0, 0.05), BM, 0xffa98c)], [null, at(lbox(1.66, 5.0, 0.06, 0, 0, -0.11), BM, 0x2e2a36)]];
      [[1.65, 2.05, PURP], [1.25, 1.62, PINKS], [-1.62, -1.25, ORG], [-2.05, -1.65, YELS]].forEach(([a, c, col]) => list.push([null, at(lbox(1.78, c - a, 0.03, 0, (a + c) / 2, 0.115), BM, col)]));
      [-2.0, 2.0].forEach((y) => list.push([null, at(lbox(0.75, 0.55, 0.12, 0, y, 0.16), BM, RGOLD)], [null, at(lbox(1.4, 0.24, 0.24, 0, y, 0.48), BM, RGOLD)], [null, at(lcyl(0.1, 0.1, 0.2, 8, 0, y, 0.3), BM, RGOLD_D)], [null, at(lcyl(0.07, 0.07, 2.4, 8).rotateY(PI / 2).translate(0, y, WZ), BM, 0xc9d0d8)]));
      return tg2geo(list, b); },
    parts: () => {
      const list = [];
      WHEEL.forEach(([x, y], i) => { const g = new T.CylinderGeometry(0.62, 0.62, 0.48, 20); g.rotateZ(PI / 2); g.translate(x, y, WZ); list.push(['w' + i, at(g, BM, CREAMW)]);
        const h = new T.CylinderGeometry(0.28, 0.28, 0.5, 12); h.rotateZ(PI / 2); h.translate(x, y, WZ); list.push(['w' + i, at(h, BM, CORAL)]);
        const r = new T.TorusGeometry(0.47, 0.045, 4, 18); r.rotateY(PI / 2); r.translate(x + (x > 0 ? 0.25 : -0.25), y, WZ); list.push(['w' + i, at(r, BM, ORG)]); });
      const tg = tagged(list, 0xffffff); woRng = tg; return tg.geos; },
    spin: false,
    bossC: [BFC.x, BFC.y, BFC.z],
    bossFace: { var: 'board', mat: { color: WO_TINT, key: 'bossboard', rim: 0.4, spec: 0.25, flashCol: 'vec3(1.05, 0.9, 0.85)', gy0: '0.0', gy1: '4.4', cx: BFC.x.toFixed(3), cy: BFC.y.toFixed(3), cz: BFC.z.toFixed(3), sep: 0.27, ey: +Math.sin(0.5).toFixed(3), size: 0.26,
      faces: [{ brow: true, mouth: 'smile' }, { brow: 'worry', mouth: 'o', sweat: true }, { lid: 0.5, brow: 'worry', mouth: 'pout', sweat: true }] } },
    bossDraw: (function () {
      let cyc = 0, wa = 0; const st = {}, piv = BTAIL.clone(), axs = WHEEL.map(([x, y]) => V(x, y, WZ).applyMatrix4(BM));
      return function (o, b, t, dt, ph) {
        const beat = 0.5 / (1 + ph * 0.25); cyc += dt / beat;
        const nod = -Math.pow(Math.abs(Math.sin(PI * cyc * 0.5)), 2) * 0.12 - (b.flash > 0.3 ? 0.06 : 0);
        sway(o, st, 'x', nod, !!b.roll, 6, dt, piv);
        resetP(o);
        if (b.roll > 0) wa += dt * 14;
        const g = o.parts.geometry, TGR = woRng; if (!TGR || g.getAttribute('position').count !== TGR.n) return;
        if (g.userData._wa === wa) return; g.userData._wa = wa;
        for (let i = 0; i < 4; i++) rotRange(g, TGR.rng['w' + i], axs[i], BX, wa);
        dirty(g);
      };
    })(),
  };
})();
