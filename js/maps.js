






(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const AR = TG.AR;
  AR.mapBuilders = AR.mapBuilders || [];
  const PI = Math.PI;

  const late = (id, fn) => { (AR.mapLate = AR.mapLate || {})[id] = fn; AR.mapBuilders.push(() => { if (!(TG.M && TG.M.dunNeed && TG.M.dunNeed(id))) AR.needMap(id); }); };


  function start(scene, id) {
    const g = new T.Group(); g.name = 'map_' + id; g.visible = false; scene.add(g);
    const rec = { id, group: g, floorMat: null, center: null, beatObj: null, ambient: null, verts: 0 };
    AR.maps[id] = rec;
    return { g, rec };
  }

  function floor(g, tex, rx, rz, far, o) {
    const K = AR.kit, R = TG.R;
    tex.repeat.set(rx, rz);
    const m = R.toon(Object.assign({ map: tex, rim: 0, fColor: '{ float fd = smoothstep(17.0, 44.0, length(vViewPosition)); diffuseColor.rgb = mix(diffuseColor.rgb, ' + far + ', fd * 0.6); }\n' }, o || {}));
    const f = new T.Mesh(new T.PlaneGeometry(K.W, K.D, 10, 7), m);
    f.rotation.x = -PI / 2; f.receiveShadow = true; g.add(f);
    return m;
  }

  function deco(g, draw, ppu) {
    const K = AR.kit, R = TG.R, P = ppu || 25.6, w = Math.round(K.W * P), h = Math.round(K.D * P);
    const tex = R.canvasTex(w, h, (c) => draw(c, (x) => (x + K.W / 2) * P, (z) => (z + K.D / 2) * P, P, w, h));
    const m = R.toon({ map: tex, rim: 0 }); m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1;
    const d = new T.Mesh(new T.PlaneGeometry(K.W, K.D, 10, 7), m);
    d.rotation.x = -PI / 2; d.position.y = 0.004; d.receiveShadow = true; d.renderOrder = 1; g.add(d);
    return d;
  }

  function ground(g, col, y) {
    const m = TG.R.toon({ color: col, rim: 0 });
    const p = new T.Mesh(new T.PlaneGeometry(240, 240, 2, 2), m);
    p.rotation.x = -PI / 2; p.position.y = y != null ? y : -0.06; p.receiveShadow = true; g.add(p);
  }

  function center(g, rec) {
    const K = AR.kit, R = TG.R;
    const st = K.mergeLists(g, null, { outline: 0.95 });
    const m = st.near; if (!m) return;
    const ol = m.userData.outline, src = R.outlineMat(0.95, 0.0012, true);
    ol.material = src.clone(); ol.material.onBeforeCompile = src.onBeforeCompile; ol.material.customProgramCacheKey = src.customProgramCacheKey;
    rec.center = { mats: [m.material, ol.material], objs: [m, ol], fade: 1, hide: true };
    rec.beatObj = [m, ol];
  }
  function finish(rec) {
    let v = 0;
    rec.group.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.geometry && o.geometry.getAttribute('position')) v += o.geometry.getAttribute('position').count * (o.isInstancedMesh ? o.count || 1 : 1); });
    rec.verts = v;
  }
  const seeded = (s0) => { let seed = s0; return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); };

  function starGeo(R, r, d) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) { const a = PI / 2 + (i / 10) * PI * 2, rr = i % 2 ? r : R; if (i) s.lineTo(TG.dm.cos(a) * rr, TG.dm.sin(a) * rr); else s.moveTo(TG.dm.cos(a) * rr, TG.dm.sin(a) * rr); }
    s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, -d / 2); return g;
  }

  const barMid = ([x0, z0, dx, dz]) => ({ x: x0 + dx * 1.2, z: z0 + dz * 1.2, ry: dx ? 0 : PI / 2, dx, dz });


  function groundShadows(c, X, Z, u, w, h, alpha, tint) {
    const S = AR.SPOTS, col = tint || '30,20,40';
    const dot = (x, z, r) => { const q = c.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * u); q.addColorStop(0, 'rgba(' + col + ',' + alpha + ')'); q.addColorStop(0.6, 'rgba(' + col + ',' + (alpha * 0.55) + ')'); q.addColorStop(1, 'rgba(' + col + ',0)'); c.fillStyle = q; c.beginPath(); c.arc(X(x), Z(z), r * u, 0, 6.3); c.fill(); };
    S.crates.forEach(([x, z]) => dot(x, z, 1.6)); S.speakers.forEach(([x, z]) => dot(x, z, 1.6)); S.planters.forEach(([x, z]) => dot(x, z, 1.1)); S.lamps.forEach(([x, z]) => dot(x, z, 0.9)); S.bars.forEach((b) => { const m = barMid(b); dot(m.x, m.z, 1.5); });
    const d = 1.6 * u, e = 'rgba(' + col + ',' + (alpha * 0.9) + ')', e0 = 'rgba(' + col + ',0)';
    [[0, 0, w, d, 0, 0, 0, d], [0, h - d, w, d, 0, h, 0, h - d], [0, 0, d, h, 0, 0, d, 0], [w - d, 0, d, h, w, 0, w - d, 0]].forEach(([x, y, ww, hh, x0, y0, x1, y1]) => { const q = c.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, e); q.addColorStop(1, e0); c.fillStyle = q; c.fillRect(x, y, ww, hh); });
  }

  function flGroup(g, rec, name) { const gg = new T.Group(); gg.visible = false; g.add(gg); (rec.fl = rec.fl || {})[name] = gg; return gg; }
  function flMesh(parent) {
    const K = AR.kit, L = K.lists, list = L.near.concat(L.far); L.near.length = L.far.length = 0;
    if (!list.length) return null;
    const geo = T.BufferGeometryUtils.mergeGeometries(list, false); geo.computeBoundingSphere();
    const m = new T.Mesh(geo, K.flatMat()); m.castShadow = false; m.receiveShadow = false; parent.add(m);
    return m;
  }

  function walls(fn, hN, hS) {
    const K = AR.kit, fx = K.fx, fz = K.fz;
    fn('n', 0, -fz, K.W + 2 * K.cw, 0, hN); fn('s', 0, fz, K.W + 2 * K.cw, 0, hS);
    fn('w', -fx, 0, K.D, PI / 2, hN); fn('e', fx, 0, K.D, PI / 2, hN);
  }


  late('sefo_dome', function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph, ico } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'sefo_dome');
    const D2 = (TG.M && TG.M.dome2) || {};
    const RED = 0xd9543f, RED2 = 0xb9463a, CREAM = 0xe9d3a8, CREAM2 = 0xf6ecd6, BRASS = 0xba9a4c, BLUE = 0x5aa7d9, WOOD = 0xc9a46a, TAN = 0xd9c08f, WALL = 0xf1e4cc;

    const tex = R.canvasTex(512, 512, (c) => {
      const rnd = seeded(21);
      c.fillStyle = '#b48a55'; c.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 16; j++) {
        const y = j * 32, off = (j % 4) * 64 + ((j * 37) % 48);
        for (let i = -1; i < 3; i++) {
          const x = i * 256 + off, v = rnd();
          c.fillStyle = ['#dbb27a', '#d5aa70', '#e0ba84', '#d8ae75'][(v * 4) | 0]; c.fillRect(x + 1, y + 1, 254, 30);
          c.fillStyle = 'rgba(255,240,205,0.28)'; c.fillRect(x + 1, y + 1, 254, 3);
          c.fillStyle = 'rgba(120,75,35,0.10)'; for (let k = 0; k < 3; k++) c.fillRect(x + 6 + rnd() * 150, y + 7 + rnd() * 18, 40 + rnd() * 60, 1.5);
        }
      }
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.68, 0.43, 0.20)');

    deco(g, (c, X, Z, u, w, h) => {
      groundShadows(c, X, Z, u, w, h, 0.3, '70,40,30');
      c.fillStyle = 'rgba(205,72,56,0.6)'; c.fillRect(X(-18.2), Z(-12.2), 36.4 * u, 2.4 * u);
      c.strokeStyle = 'rgba(104,178,226,0.6)'; c.lineWidth = 1.5 * u; c.strokeRect(X(-17.5), Z(-9.1), 35 * u, 20.6 * u);
      [[-15.5, 0], [15.5, 0]].forEach(([x, z]) => {
        c.fillStyle = 'rgba(52,120,186,0.92)'; c.fillRect(X(x - 2.3), Z(z - 3.7), 4.6 * u, 7.4 * u);
        c.fillStyle = 'rgba(86,164,222,0.96)'; c.fillRect(X(x - 2.15), Z(z - 3.55), 4.3 * u, 7.1 * u);
        c.strokeStyle = 'rgba(40,98,160,0.5)'; c.lineWidth = 0.06 * u; c.beginPath(); [-1.78, 0, 1.78].forEach((d) => { c.moveTo(X(x - 2.15), Z(z + d)); c.lineTo(X(x + 2.15), Z(z + d)); }); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(X(x - 2.15), Z(z - 3.55), 4.3 * u, 0.22 * u);
      });
      c.lineCap = 'round';
      [['rgba(250,240,216,0.6)', 0.42], ['rgba(205,66,50,0.95)', 0.22]].forEach(([col, lw]) => {
        c.strokeStyle = col; c.lineWidth = lw * u;
        c.strokeRect(X(-18.2), Z(-12.2), 36.4 * u, 24.4 * u);
        c.beginPath(); c.moveTo(X(-18.2), Z(1)); c.lineTo(X(-5.2), Z(1)); c.moveTo(X(5.2), Z(1)); c.lineTo(X(18.2), Z(1)); c.stroke();
        [[-18.2, -12.2, 0], [18.2, -12.2, PI / 2], [18.2, 12.2, PI], [-18.2, 12.2, -PI / 2]].forEach(([x, z, a]) => { c.beginPath(); c.arc(X(x), Z(z), 3.0 * u, a, a + PI / 2); c.stroke(); });
      });
      [['rgba(250,240,216,0.55)', 0.32], ['rgba(240,142,44,0.95)', 0.16]].forEach(([col, lw]) => { c.strokeStyle = col; c.lineWidth = lw * u; c.beginPath(); c.arc(X(0), Z(1), 5.2 * u, 0, 6.3); c.stroke(); });
      c.beginPath(); c.arc(X(0), Z(1), 0.5 * u, 0, 6.3); c.fillStyle = 'rgba(240,142,44,0.9)'; c.fill();
      c.strokeStyle = 'rgba(205,66,50,0.5)'; c.lineWidth = 0.1 * u; c.beginPath(); c.arc(X(0), Z(-5.2), 5.6 * u, 0, 6.3); c.stroke();
    });
    ground(g, 0xd6c6a2);

    walls((side, cx, cz, len, ry, h) => {
      add(WALL, box, cx, h / 2, cz, ry, len, h, 0.7); add(RED, box, cx, h + 0.12, cz, ry, len + 0.2, 0.24, 0.8);
      add(CREAM, box, cx, 0.5, cz, ry, len, 0.16, 0.76);
      add(BLUE, box, cx, h * 0.5 + 0.05, cz, ry, len, 0.16, 0.74);
    }, 2.6, 1.4);
    [[-K.fx, -K.fz], [K.fx, -K.fz], [-K.fx, K.fz], [K.fx, K.fz]].forEach(([x, z], i) => { add(RED2, cylBig, x, (i < 2 ? 1.7 : 1.0), z, 0, i < 2 ? 1.1 : 0.8, i < 2 ? 3.4 : 2.0, i < 2 ? 1.1 : 0.8); add(BRASS, sph, x, (i < 2 ? 3.5 : 2.1), z, 0, 0.6, 0.4, 0.6); });
    for (let r = 0; r < 3; r++) {
      const h = 0.9 * (r + 1), d = 1.7, zz = K.fz + 0.9 + d * r + d / 2, col = r % 2 ? CREAM : RED;
      if (!D2.stand) { addFar(col, box, 0, h / 2, -zz, 0, K.W + 4 + d * r * 2, h, d); addFar(CREAM2, box, 0, h + 0.05, -zz + 0.3, 0, K.W + 4 + d * r * 2, 0.1, 0.5);
      addFar(col, box, -(K.fx + 0.9 + d * r + d / 2), h / 2, 0, PI / 2, K.D + 2 + d * r * 2, h, d); addFar(col, box, K.fx + 0.9 + d * r + d / 2, h / 2, 0, PI / 2, K.D + 2 + d * r * 2, h, d); }
      if (r === 0) addFar(RED, box, 0, 0.4, zz, 0, K.W + 4, 0.8, d);
    }
    for (let i = 0; i < 7; i++) {
      const a = PI + (i / 6) * PI, rr = 36, top = 24, cz = -12, L = TG.dm.hypot(rr, top);
      addFar(CREAM, cyl, TG.dm.cos(a) * rr / 2, top / 2, cz + TG.dm.sin(a) * rr / 2, TG.dm.atan2(-TG.dm.cos(a), -TG.dm.sin(a)), 0.45, L, 0.45, TG.dm.atan2(rr, top), 0);
    }
    addFar(RED, new T.TorusGeometry(34, 0.5, 5, 40), 0, 11.5, -12, 0, 1, 1, 1, PI / 2, 0);
    addFar(BRASS, sph, 0, 24.5, -12, 0, 1.6, 1.0, 1.6);
    if (!D2.board) { const wz = -K.fz + 0.5; add(CREAM2, box, 0, 2.3, wz, 0, 11, 1.0, 0.12); add(RED, box, 0, 2.72, wz - 0.02, 0, 11.2, 0.18, 0.14); add(RED, box, 0, 1.88, wz - 0.02, 0, 11.2, 0.18, 0.14); [-4.2, -2.1, 0, 2.1, 4.2].forEach((x, i) => add(i % 2 ? BLUE : BRASS, ico, x, 2.3, wz + 0.1, 0, 0.3)); add(BRASS, cyl, -5.7, 2.3, wz + 0.05, 0, 0.08, 1.6, 0.08); add(BRASS, cyl, 5.7, 2.3, wz + 0.05, 0, 0.08, 1.6, 0.08); }
    {
      const RUNG = 0xe2c796, GLASS = { hex: 0x9fd4f2, k: 1.12 }, SEAT = [BLUE, CREAM2, 0xe8c060, RED2], knob = new T.IcosahedronGeometry(1, 0);

      const WL = (side, t) => (du, y, dd, col, geo, sx, sy, sz) => (side === 'n' ? addFar(col, geo, t + du, y, -K.fz + 0.35 + dd, 0, sx, sy, sz) : addFar(col, geo, (side === 'w' ? -1 : 1) * (K.fx - 0.35 - dd), y, t + du, PI / 2, sx, sy, sz));
      const ladder = (side, t) => { const P = WL(side, t); [-0.85, 0.85].forEach((d) => P(d, 1.28, 0.07, WOOD, box, 0.1, 2.1, 0.12)); for (let k = 0; k < 7; k++) P(0, 0.42 + k * 0.29, 0.1, RUNG, box, 1.7, 0.07, 0.07); P(0, 2.36, 0.07, WOOD, box, 1.9, 0.1, 0.14); };
      const win = (side, t) => { const P = WL(side, t); P(0, 1.78, 0.02, CREAM2, box, 1.74, 1.02, 0.08); P(0, 1.78, 0.05, GLASS, box, 1.54, 0.82, 0.06); P(0, 1.78, 0.08, CREAM2, box, 0.07, 0.82, 0.04); P(0, 1.78, 0.08, CREAM2, box, 1.54, 0.06, 0.04); };
      [-18.6, -10.1, -8.0, 8.0, 10.1, 18.6].forEach((x) => ladder('n', x)); [-16.2, -12.4, 12.4, 16.2].forEach((x) => win('n', x));
      ['w', 'e'].forEach((sd) => { [-10.6, -8.5, 1.0, 3.1].forEach((z) => ladder(sd, z)); [-3.4, 9.2].forEach((z) => win(sd, z)); });
      for (let r = 0; r < 3; r++) {
        const h = 0.9 * (r + 1), d = 1.7, off = K.fz + 0.9 + d * r + d / 2, offx = K.fx + 0.9 + d * r + d / 2;
        for (let x = -(K.W / 2 + 1.2 + d * r), i = 0; x <= K.W / 2 + 1.2 + d * r; x += 2.3, i++) { if (!D2.stand) { addFar(SEAT[(i + r) % 4], box, x, h + 0.06, -off - 0.2, 0, 1.8, 0.12, 0.8); if ((i + r) % 3 === 0) addFar(SEAT[(i + r * 2 + 1) % 4], knob, x, h + 0.42, -off - 0.2, 0, 0.34, 0.3, 0.34); } if (r === 0) addFar(SEAT[(i + 1) % 4], box, x, 0.86, off + 0.2, 0, 1.8, 0.12, 0.8); }
        if (!D2.stand) for (let z = -(K.D / 2 + d * r), i = 0; z <= K.D / 2 - 2; z += 2.3, i++) [-1, 1].forEach((s) => { addFar(SEAT[(i + r + (s > 0 ? 2 : 0)) % 4], box, s * (offx + 0.2), h + 0.06, z, 0, 0.8, 0.12, 1.8); if ((i + r) % 3 === 1) addFar(SEAT[(i + r * 2 + (s > 0 ? 3 : 1)) % 4], knob, s * (offx + 0.2), h + 0.42, z, 0, 0.34, 0.3, 0.34); });
      }
    }

    const D3 = TG.M && TG.M.dome;
    if (D3) {
      K.inst(D3.vault, S.crates.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'sefo_dome' });

      const ballMat = R.toon({ map: D3.ball.mat.map, cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2, fColor: '{ vec2 q = vCutW.xz; if (' + S.speakers.filter((p, i) => i % 2 === 0).map(([x, z]) => 'distance(q, vec2(' + x.toFixed(2) + ', ' + z.toFixed(2) + ')) < 1.6').join(' || ') + ') { float k = smoothstep(0.12, 0.3, diffuseColor.r - max(diffuseColor.g, diffuseColor.b)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(diffuseColor.b * 1.5 + 0.03, diffuseColor.r * 0.55, diffuseColor.r), k); }' +
        ' else { float k = smoothstep(0.12, 0.3, diffuseColor.r - max(diffuseColor.g, diffuseColor.b)); if (distance(q, vec2(' + S.speakers[3][0].toFixed(2) + ', ' + S.speakers[3][1].toFixed(2) + ')) < 1.6) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(diffuseColor.r * 0.3 + 0.02, diffuseColor.r * 0.82, diffuseColor.r * 0.34), k); else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(diffuseColor.r * 1.08, diffuseColor.r * 0.8, diffuseColor.b * 0.5 + 0.03), k); } }\n' });
      K.inst({ geo: D3.ball.geo, mat: ballMat }, S.speakers.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'sefo_dome' });
      K.inst(D3.beam, S.bars.map((b) => { const m = barMid(b); return [m.x, m.z, m.ry]; }), { parent: g, map: 'sefo_dome' });
    }
    {
      const io = { parent: g, map: 'sefo_dome', shadow: false, margin: 0.6 };
      if (D2.cone) K.inst(D2.cone, S.planters.map(([x, z], i) => [x, z, i * 0.8]), io);
      if (D2.flag) {
        const near = (n) => S.lamps.filter((p, i) => i % 4 === n).map(([x, z]) => 'distance(q, vec2(' + x.toFixed(2) + ', ' + z.toFixed(2) + ')) < 2.2').join(' || ');
        const flagMat = R.toon({ map: D2.flag.mat.map, cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2, fColor: '{ vec2 q = vCutW.xz; float k = smoothstep(0.12, 0.3, diffuseColor.r - max(diffuseColor.g, diffuseColor.b)); float r0 = diffuseColor.r;' +
          ' if (' + near(1) + ') diffuseColor.rgb = mix(diffuseColor.rgb, vec3(r0 * 0.06, r0 * 0.34, r0 * 1.02), k);' +
          ' else if (' + near(2) + ') diffuseColor.rgb = mix(diffuseColor.rgb, vec3(r0 * 1.1, r0 * 0.64, r0 * 0.03), k);' +
          ' else if (' + near(3) + ') diffuseColor.rgb = mix(diffuseColor.rgb, vec3(r0 * 0.1, r0 * 0.64, r0 * 0.14), k);' +
          ' else diffuseColor.rgb = mix(diffuseColor.rgb, vec3(r0 * 1.08, r0 * 0.2, r0 * 0.3), k); }\n' });
        K.inst({ geo: D2.flag.geo, mat: flagMat }, S.lamps.map(([x, z, ry]) => [x, z, ry]), io);
      }
      if (D2.tramp) K.inst(D2.tramp, S.vents.map(([x, z], i) => [x, z, i * 0.5]), io);
      if (D2.board) K.inst(D2.board, [[0, -K.fz + 0.37 + D2.board.size.z / 2, 0]], io);
      if (D2.stand) {
        const w = D2.stand.size.x, dp = D2.stand.size.z, ks = (K.D + 2) / 3 / w, L = [];
        for (let i = 0; i < 4; i++) L.push([(i - 1.5) * w, -(K.fz + 0.9 + dp / 2), 0]);
        for (let i = 0; i < 3; i++) [-1, 1].forEach((s) => L.push([s * (K.fx + 0.9 + dp * ks / 2), (i - 1) * w * ks, -s * PI / 2, ks]));
        K.inst(D2.stand, L, Object.assign({}, io, { margin: -1.5 })).userData.outline.material = new T.MeshBasicMaterial({ visible: false });
      }
    }

    if (!D3) S.crates.forEach(([x, z, ry]) => {
      add(WOOD, box, x, 0.24, z, ry, 1.7, 0.48, 1.25); add(TAN, box, x, 0.7, z, ry, 1.5, 0.44, 1.12); add(RED, box, x, 1.14, z, ry, 1.3, 0.44, 1.0); add(CREAM, box, x, 1.42, z, ry, 1.32, 0.14, 1.02);
    });

    if (!D3) S.speakers.forEach(([x, z, ry], i) => {
      add(BRASS, new T.TorusGeometry(0.62, 0.08, 5, 14), x, 0.1, z, 0, 1, 1, 1, PI / 2, 0);
      add(i % 2 ? RED : BLUE, sph, x, 1.0, z, ry, 0.95); add(CREAM, new T.TorusGeometry(0.95, 0.07, 5, 20), x, 1.0, z, ry, 1, 1, 1, PI / 2 - 0.3, 0);
      add(CREAM2, sph, x - 0.35, 1.55, z + 0.35, 0, 0.16, 0.1, 0.16);
    });

    if (!D3) S.bars.forEach((b) => { const m = barMid(b); add(BRASS, box, m.x, 0.45, m.z, m.ry, 2.9, 0.9, 0.26); add(RED, box, m.x, 0.98, m.z, m.ry, 3.3, 0.16, 0.34); add(CREAM, box, m.x, 1.08, m.z, m.ry, 3.3, 0.06, 0.34); });

    if (!D2.cone) S.planters.forEach(([x, z]) => { add(CREAM, cyl, x, 0.04, z, 0, 0.6, 0.08, 0.6); add(RED, new T.CylinderGeometry(0.08, 0.42, 0.9, 8), x, 0.52, z, 0, 1); add(CREAM, new T.TorusGeometry(0.3, 0.05, 4, 10), x, 0.56, z, 0, 1, 1, 1, PI / 2, 0); });

    if (!D2.flag) S.lamps.forEach(([x, z, ry], i) => { add(BRASS, cyl, x, 2.0, z, 0, 0.08, 4.0, 0.08); add(BRASS, sph, x, 4.05, z, 0, 0.14); add(i % 2 ? RED : CREAM, box, x + TG.dm.cos(ry) * 0.55, 3.55, z - TG.dm.sin(ry) * 0.55, ry, 1.0, 0.62, 0.06); });

    if (!D2.tramp) S.vents.forEach(([x, z]) => { add(BLUE, cyl, x, 0.12, z, 0, 0.82, 0.22, 0.82); add(BRASS, new T.TorusGeometry(0.86, 0.1, 5, 18), x, 0.24, z, 0, 1, 1, 1, PI / 2, 0); });
    S.vents2.forEach(([x, z], i) => { add(i % 2 ? RED : BLUE, cyl, x, 0.03, z, 0, 0.9, 0.06, 0.9); add(CREAM, new T.TorusGeometry(0.9, 0.05, 4, 16), x, 0.06, z, 0, 1, 1, 1, PI / 2, 0); });
    K.mergeLists(g, null);

    const POD = D2.podium || (D3 && D3.podium);
    if (POD) {

      const podMat = D2.podium ? R.toon({ map: POD.mat.map, cut: true, gain: 1.02, gamma: 0.96, sat: 0.9, rim: 0.34, spec: 0.2, fColor: '{ float k = smoothstep(0.12, 0.3, diffuseColor.r - max(diffuseColor.g, diffuseColor.b)); float r0 = diffuseColor.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(r0 * 1.08, r0 * 0.52, r0 * 0.42), k); }\n' }) : POD.mat.clone();
      const tp = S.tower, m = new T.Mesh(POD.geo, podMat); m.position.set(tp.x, 0, tp.z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      const ol = R.addOutline(m, 0.95);
      if (D2.podium) {
        const src = ol.material, off = { value: new T.Vector4(-1, 0, 6, 0.5) }; ol.material = src.clone(); ol.material.onBeforeCompile = src.onBeforeCompile; ol.material.customProgramCacheKey = src.customProgramCacheKey;
        [m.material, ol.material].forEach((q) => { const f = q.onBeforeCompile; q.onBeforeCompile = function (sh, r) { f.call(this, sh, r); if (sh.uniforms.uCutB) sh.uniforms.uCutB = off; }; });
      }
      rec.center = { mats: [m.material, ol.material], objs: [m, ol], fade: 1, hide: true }; rec.beatObj = [m, ol];
    } else { const tp = S.tower;
      add(CREAM, cylBig, tp.x, 0.25, tp.z, 0, 4.2, 0.5, 4.2); add(RED, cylBig, tp.x, 0.75, tp.z, 0, 3.3, 0.5, 3.3); add(CREAM, cylBig, tp.x, 1.25, tp.z, 0, 2.4, 0.5, 2.4);
      add(BRASS, new T.TorusGeometry(4.2, 0.1, 5, 40), tp.x, 0.5, tp.z, 0, 1, 1, 1, PI / 2, 0);
      add(RED, sph, tp.x - 1.3, 2.7, tp.z - 0.6, 0, 1.25); add(CREAM, new T.TorusGeometry(1.25, 0.09, 5, 20), tp.x - 1.3, 2.7, tp.z - 0.6, 0, 1, 1, 1, PI / 2 - 0.3, 0);
      add(BRASS, new T.CylinderGeometry(1.35, 0.4, 2.6, 12), tp.x + 1.2, 3.4, tp.z + 0.4, 0, 1, 1, 1, PI / 2 - 0.55, 0); add(BRASS, cyl, tp.x + 1.2, 2.1, tp.z - 0.6, 0, 0.3, 1.3, 0.3, 0.5, 0); add(RED2, sph, tp.x + 1.2, 1.9, tp.z - 0.9, 0, 0.4);
      add(CREAM2, sph, tp.x - 2.6, 1.95, tp.z + 1.0, 0, 0.5, 0.42, 0.5); add(CREAM2, sph, tp.x + 2.8, 1.9, tp.z - 1.2, 0, 0.5, 0.42, 0.5);
      center(g, rec);
    }
    {
      const lamps = () => [[-9, -5], [9, -5], [-9, 6], [9, 6]].forEach(([x, z]) => { add(BRASS, cyl, x, 9.2, z, 0, 0.06, 2.4, 0.06); add(RED2, new T.CylinderGeometry(0.9, 0.5, 0.5, 10), x, 8.0, z, 0, 1); add('win', new T.CylinderGeometry(0.75, 0.75, 0.12, 10), x, 7.72, z, 0, 1); });
      lamps(); flMesh(flGroup(g, rec, 'lamps'));
      lamps(); for (let i = 0; i < 12; i++) { const x = -16.5 + i * 3.0; add([RED, BLUE, CREAM2, BRASS][i % 4], new T.ConeGeometry(0.4, 1.2, 4), x, 3.3, -K.fz + 0.1, 0, 1, 1, 0.5, PI, 0); add(BRASS, cyl, x, 3.3, -K.fz + 0.1, 0, 0.04, 1.5, 0.04); } for (let i = 0; i < 8; i++) { const z = -10.5 + i * 3.0; [-K.fx, K.fx].forEach((x) => { add([BLUE, RED, BRASS, CREAM2][i % 4], new T.ConeGeometry(0.4, 1.2, 4), x, 3.3, z, 0, 1, 1, 0.5, PI, 0); add(BRASS, cyl, x, 3.3, z, 0, 0.04, 1.5, 0.04); }); } flMesh(flGroup(g, rec, 'flags'));
      add(BRASS, cyl, 0, 11.5, 1, 0, 0.12, 6, 0.12); add(RED2, new T.CylinderGeometry(1.3, 0.7, 1.4, 12), 0, 8.4, 1, 0, 1); add({ hex: 0xfff0c0, k: 2.0 }, new T.CylinderGeometry(1.1, 1.1, 0.14, 12), 0, 7.65, 1, 0, 1); flMesh(flGroup(g, rec, 'spot'));
      {
        const cos = TG.dm.cos, sin = TG.dm.sin;
        const pd = deco(flGroup(g, rec, 'paint'), (c, X, Z, u) => {
          const CC = ['rgba(250,243,224,0.96)', 'rgba(210,74,56,0.94)', 'rgba(64,140,204,0.94)'];
          const tri = (x0, z0, x1, z1, x2, z2, i) => { c.fillStyle = CC[i % 3]; c.beginPath(); c.moveTo(X(x0), Z(z0)); c.lineTo(X(x1), Z(z1)); c.lineTo(X(x2), Z(z2)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(110,60,30,0.4)'; c.lineWidth = 0.035 * u; c.lineJoin = 'round'; c.stroke(); };
          for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.2832, hh = (0.34 / 30) * 6.2832; tri(cos(a - hh) * 5.42, 1 + sin(a - hh) * 5.42, cos(a + hh) * 5.42, 1 + sin(a + hh) * 5.42, cos(a) * 6.12, 1 + sin(a) * 6.12, i); }
          for (let x = -14.4, i = 0; x <= 14.5; x += 1.2, i++) tri(x - 0.4, 11.98, x + 0.4, 11.98, x, 11.25, i);
          for (let z = -8.4, i = 0; z <= 8.5; z += 1.2, i++) { if (Math.abs(z - 1) < 0.5) continue; tri(-17.98, z - 0.4, -17.98, z + 0.4, -18.7, z, i + 1); tri(17.98, z - 0.4, 17.98, z + 0.4, 18.7, z, i + 2); }
          const star = (x, z, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + (k / 10) * 6.2832, rr = k % 2 ? r * 0.45 : r; c.lineTo(X(x + cos(a) * rr), Z(z + sin(a) * rr)); } c.closePath(); c.fillStyle = 'rgba(250,243,224,0.92)'; c.fill(); };
          [[-15.5, -2.2], [-15.5, 0], [-15.5, 2.2], [15.5, -2.2], [15.5, 0], [15.5, 2.2]].forEach(([x, z]) => star(x, z, 0.62));
        }, 32);
        pd.position.y = 0.007; pd.renderOrder = 1.2;
        const BAL = [0xe0604c, 0x5aa7d9, 0xf2c14e, 0xf6ecd6], bsp = new T.SphereGeometry(1, 7, 5);
        const seg = (p, q, th, col) => { const hl = TG.dm.hypot(q[0] - p[0], q[2] - p[2]); add(col, box, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, TG.dm.atan2(-(q[2] - p[2]), q[0] - p[0]), TG.dm.hypot(hl, q[1] - p[1]), th, th, 0, TG.dm.atan2(q[1] - p[1], hl)); };
        const bunch = (x, z, k, ax) => { add(RED2, box, x, 0.1, z, 0, 0.26, 0.2, 0.26); [[-0.3, 1.3], [0.28, 1.56], [0.02, 1.95]].forEach(([o, y], i) => { const bx = x + (ax ? 0 : o), bz = z + (ax ? o : 0); add(BAL[(k + i) % 4], bsp, bx, y, bz, 0, 0.3, 0.37, 0.3); seg([x, 0.2, z], [bx, y - 0.36, bz], 0.022, 0x8a6a4c); }); };
        [-17.2, -14.3, -11.3, -6.6, 6.6, 11.3, 14.3, 17.2].forEach((x, i) => bunch(x, -K.fz + 0.66, i, 0));
        [-11.9, -5.2, -0.4, 4.9, 10.6].forEach((z, i) => { bunch(-K.fx + 0.66, z, i + 1, 1); bunch(K.fx - 0.66, z, i + 3, 1); });
        const rnd = seeded(2213), quad = new T.PlaneGeometry(1, 1); quad.rotateX(-PI / 2);
        for (let i = 0; i < 140; i++) { const x = (rnd() - 0.5) * 37, z = (rnd() - 0.5) * 25, r = rnd() * 6.28; if (TG.dm.hypot(x - S.tower.x, z - S.tower.z) < 4.6) continue; add(BAL[i % 4], quad, x, 0.022, z, r, 0.2, 1, 0.11); }
        const pm = flMesh(flGroup(g, rec, 'party')); if (pm) pm.receiveShadow = true;
        add({ hex: 0x8fd0ff, k: 1.3 }, new T.RingGeometry(5.52, 5.74, 72), 0, 0.03, 1, 0, 1, 1, 1, -PI / 2, 0);
        const sg = starGeo(0.46, 0.2, 0.02); for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 6.2832; add({ hex: 0xfff3c8, k: 1.5 }, sg, cos(a) * 6.3, 0.035, 1 + sin(a) * 6.3, a, 1, 1, 1, -PI / 2, 0); }
        const rm = flMesh(flGroup(g, rec, 'ring')); if (rm) rm.receiveShadow = true;
      }
      rec.flShow = [null, [], ['lamps', 'paint'], ['flags', 'paint', 'party'], ['spot', 'paint', 'ring']];
      rec.flLook = [null, { hemi: 1.0, sun: 1.05, sunCol: 0xfff1dc }, { hemi: 1.0, sun: 0.9, sunCol: 0xfff6e8 }, { hemi: 1.02, sun: 1.0, sunCol: 0xfff1dc }, { hemi: 0.9, sun: 1.3, sunCol: 0xfff0c0 }];
      rec.onFloor = (n) => { rec.confetti = n === 3; };
      rec.ambient = (dt) => { if (!rec.confetti) return; rec.t = (rec.t || 0) + dt; if (rec.t > 0.12) { rec.t = 0; TG.FX.emit(TG.FX.CELL.sparkle, TG.fra(-18, 18), 6 + TG.fra(0, 2), TG.fra(-12, 12), { vy: -1.2, vx: TG.fra(-0.6, 0.6), life: 2.2, size: 0.36, size1: 0.3, color: [[2.4, 0.8, 0.7], [0.8, 1.6, 2.4], [2.4, 2.2, 0.9]][(TG.fr() * 3) | 0], vrot: 3, alpha: 0.9 }); } };
    }
    finish(rec);
  });


  late('gunner_camp', function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'gunner_camp');
    const CON = 0x707a52, CON2 = 0x565e3e, OLIVE = 0x9aa24f, OLIVE2 = 0x6f7538, TAN = 0xd9c69c, TIRE = 0x3f3f4a, HUB = 0x9a9aa4, YEL = 0xe8c84a, STEEL = 0x6a6f7a, WHITE = 0xf2efe4, REDW = 0xd9543f, ROPE = 0x8a7a52;
    const tex = R.canvasTex(512, 512, (c) => {
      const rnd = seeded(33);
      c.fillStyle = '#bdb292'; c.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 90; k++) { c.fillStyle = rnd() < 0.5 ? 'rgba(130,115,80,0.16)' : 'rgba(225,218,190,0.18)'; c.beginPath(); c.arc(rnd() * 512, rnd() * 512, 8 + rnd() * 26, 0, 6.3); c.fill(); }
      c.strokeStyle = 'rgba(70,65,50,0.35)'; c.lineWidth = 2;
      for (let k = 0; k < 14; k++) { c.beginPath(); let x = rnd() * 512, y = rnd() * 512; c.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (rnd() - 0.5) * 70; y += (rnd() - 0.5) * 70; c.lineTo(x, y); } c.stroke(); }
      c.strokeStyle = 'rgba(80,75,60,0.25)'; c.lineWidth = 3; c.strokeRect(1, 1, 255, 255); c.strokeRect(256, 256, 255, 255); c.strokeRect(256, 1, 255, 255); c.strokeRect(1, 256, 255, 255);
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.44, 0.41, 0.30)');
    deco(g, (c, X, Z, u, w, h) => {
      groundShadows(c, X, Z, u, w, h, 0.34, '40,36,20');
      c.strokeStyle = 'rgba(40,40,30,0.13)'; c.lineWidth = 0.12 * u; c.beginPath(); for (let x = -19; x <= 19; x += 2.6) { c.moveTo(X(x + 0.6), Z(-13.3)); c.lineTo(X(x - 0.6), Z(13.3)); } for (let z = -13; z <= 13; z += 2.6) { c.moveTo(X(-19.5), Z(z + 0.3)); c.lineTo(X(19.5), Z(z - 0.3)); } c.stroke();
      c.fillStyle = 'rgba(70,60,40,0.3)'; for (let x = -16; x <= 16; x += 2.0) { [-0.35, 0.35].forEach((o, i) => { c.beginPath(); c.ellipse(X(x + i * 0.9), Z(2.4 + o), 0.18 * u, 0.32 * u, 0, 0, 6.3); c.fill(); }); }
      c.fillStyle = 'rgba(232,200,74,0.55)'; [[-10, -8], [4, -8], [-4, 9], [12, 9]].forEach(([x, z]) => { c.beginPath(); c.moveTo(X(x), Z(z - 0.9)); c.lineTo(X(x + 1.3), Z(z)); c.lineTo(X(x), Z(z + 0.9)); c.lineTo(X(x), Z(z + 0.35)); c.lineTo(X(x - 1.6), Z(z + 0.35)); c.lineTo(X(x - 1.6), Z(z - 0.35)); c.lineTo(X(x), Z(z - 0.35)); c.closePath(); c.fill(); });
      c.strokeStyle = 'rgba(232,200,74,0.85)'; c.lineWidth = 0.22 * u; c.setLineDash([1.2 * u, 0.9 * u]); c.beginPath(); c.moveTo(X(-18), Z(1)); c.lineTo(X(18), Z(1)); c.stroke(); c.setLineDash([]);
      c.strokeStyle = 'rgba(232,200,74,0.6)'; c.lineWidth = 0.14 * u; c.strokeRect(X(-18.4), Z(-12.4), 36.8 * u, 24.8 * u);
      c.strokeStyle = 'rgba(60,55,45,0.28)'; c.lineWidth = 0.32 * u; [[-12, 9, 4], [10, -6, 6], [3, 10, 3.5]].forEach(([x, z, r]) => { [-0.45, 0.45].forEach((o) => { c.beginPath(); c.arc(X(x), Z(z), (r + o) * u, 0.4, 2.9); c.stroke(); }); });
      c.fillStyle = 'rgba(232,200,74,0.5)'; for (let x = -19.5; x < 19.5; x += 2.4) { c.fillRect(X(x), Z(-13.3), 1.2 * u, 0.3 * u); c.fillRect(X(x), Z(13.0), 1.2 * u, 0.3 * u); }
      c.fillStyle = 'rgba(100,95,80,0.35)'; c.fillRect(X(-2.2), Z(-2.8), 4.4 * u, 2.6 * u); c.strokeStyle = 'rgba(232,200,74,0.6)'; c.lineWidth = 0.1 * u; c.strokeRect(X(-2.2), Z(-2.8), 4.4 * u, 2.6 * u);
    });
    ground(g, 0x6f6f62);

    walls((side, cx, cz, len, ry, h) => {
      if (side === 's') { add(CON2, box, cx, 0.5, cz, ry, len, 1.0, 0.8); add(STEEL, box, cx, 1.55, cz, ry, len, 0.08, 0.08); add(STEEL, box, cx, 2.1, cz, ry, len, 0.08, 0.08); for (let x = -K.fx; x <= K.fx + 0.01; x += 3.0) add(STEEL, cyl, x, 1.6, cz, 0, 0.07, 1.2, 0.07); return; }
      add(CON, box, cx, h / 2, cz, ry, len + 1.2, h, 1.0); add(YEL, box, cx, 0.42, cz, ry, len + 1.2, 0.22, 1.04); add(CON2, box, cx, h + 0.15, cz, ry, len + 1.6, 0.3, 1.3);
      add(STEEL, cyl, cx, h - 0.4, cz, ry === 0 ? 0 : 0, 0.16, len + 1.2, 0.16, ry === 0 ? 0 : PI / 2, ry === 0 ? PI / 2 : 0);
      const n = Math.round(len / 6);
      for (let i = 0; i <= n; i++) { const t = -len / 2 + (len / n) * i, px = ry === 0 ? cx + t : cx, pz = ry === 0 ? cz : cz + t; add(CON2, box, px, h / 2 + 0.1, pz, 0, 1.3, h + 0.2, 1.3); if (i < n) { const lx = ry === 0 ? cx + t + len / n / 2 : cx + (cx < 0 ? 0.56 : -0.56), lz = ry === 0 ? cz + 0.56 : cz + t + len / n / 2; add('win', box, lx, h - 0.9, lz, 0, 0.5, 0.3, 0.14); add(STEEL, box, lx, h - 0.7, lz, 0, 0.6, 0.1, 0.2); } }
    }, 4.2, 1.0);

    const C3 = TG.M && TG.M.camp;
    if (C3) {
      K.inst(C3.sand, S.crates.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'gunner_camp' });
      K.inst(C3.tire, S.speakers.map(([x, z], i) => [x, z, i * 1.3]), { parent: g, map: 'gunner_camp' });
      const hg = C3.hurdle.geo.clone(); hg.scale(1, 1, 0.6); hg.computeBoundingBox(); hg.computeBoundingSphere();
      K.inst({ geo: hg, mat: C3.hurdle.mat }, S.bars.map((b) => { const m = barMid(b); return [m.x, m.z, m.ry]; }), { parent: g, map: 'gunner_camp' });
    }

    if (!C3) S.crates.forEach(([x, z, ry]) => { [[-0.5, 0.3, 0.15, 0], [0.5, 0.3, -0.15, 1], [0, 0.78, 0, 0], [-0.1, 0.3, 0.75, 1], [0.25, 0.3, -0.72, 0]].forEach(([ox, y, oz, k]) => { const px = x + TG.dm.cos(ry) * ox + TG.dm.sin(ry) * oz, pz = z - TG.dm.sin(ry) * ox + TG.dm.cos(ry) * oz; add(k ? TAN : 0xc9b486, new T.CylinderGeometry(0.4, 0.46, 0.58, 9), px, y, pz, ry, 1, 1, 1, 0, PI / 2); add(ROPE, new T.TorusGeometry(0.42, 0.04, 4, 12), px, y, pz, ry, 1, 1, 1, 0, 0); add(ROPE, sph, px + TG.dm.sin(ry) * 0.38, y + 0.12, pz + TG.dm.cos(ry) * 0.38, 0, 0.11, 0.09, 0.11); }); });

    if (!C3) S.speakers.forEach(([x, z], i) => { for (let k = 0; k < 3; k++) { add(TIRE, new T.TorusGeometry(0.7, 0.27, 5, 14), x + (k === 2 ? 0.1 : 0), 0.28 + k * 0.5, z, 0, 1, 1, 1, PI / 2, 0); add(HUB, cyl, x + (k === 2 ? 0.1 : 0), 0.28 + k * 0.5, z, 0, 0.36, 0.3, 0.36); } });

    if (!C3) S.bars.forEach((b) => { const m = barMid(b); for (let i = -1; i <= 1; i += 2) add(STEEL, cyl, m.x + m.dx * 1.4 * i, 0.6, m.z + m.dz * 1.4 * i, 0, 0.08, 1.2, 0.08); [0.3, 0.7].forEach((h) => add(STEEL, box, m.x, h, m.z, m.ry, 2.9, 0.06, 0.06)); for (let i = -2; i <= 2; i++) add(STEEL, box, m.x + m.dx * 0.5 * i, 0.5, m.z + m.dz * 0.5 * i, m.ry, 0.05, 0.5, 0.05); for (let i = -2; i <= 2; i++) add(i % 2 ? REDW : WHITE, box, m.x + m.dx * 0.58 * i, 1.12, m.z + m.dz * 0.58 * i, m.ry, 0.58, 0.26, 0.14); });

    S.planters.forEach(([x, z], i) => { if (i % 2) { add(OLIVE, cyl, x, 0.55, z, 0, 0.56, 1.1, 0.56); add(WHITE, new T.TorusGeometry(0.56, 0.05, 4, 12), x, 0.3, z, 0, 1, 1, 1, PI / 2, 0); add(WHITE, new T.TorusGeometry(0.56, 0.05, 4, 12), x, 0.85, z, 0, 1, 1, 1, PI / 2, 0); add(CON2, cyl, x, 1.12, z, 0, 0.5, 0.06, 0.5); } else { add(WHITE, cyl, x, 0.04, z, 0, 0.62, 0.08, 0.62); add(REDW, new T.CylinderGeometry(0.1, 0.44, 1.0, 8), x, 0.56, z, 0, 1); add(WHITE, new T.TorusGeometry(0.3, 0.06, 4, 10), x, 0.62, z, 0, 1, 1, 1, PI / 2, 0); } });

    S.lamps.forEach(([x, z]) => { add(STEEL, cyl, x, 1.3, z, 0, 0.1, 2.6, 0.1); add(STEEL, box, x, 2.7, z, 0, 0.5, 0.22, 0.5); add('win', box, x, 2.5, z, 0, 0.38, 0.22, 0.38); });

    S.vents.forEach(([x, z]) => { add(TIRE, new T.TorusGeometry(0.66, 0.24, 5, 14), x, 0.24, z, 0, 1, 1, 1, PI / 2, 0); add(HUB, cyl, x, 0.2, z, 0, 0.3, 0.2, 0.3); });
    S.vents2.forEach(([x, z]) => { add(TAN, cyl, x, 0.03, z, 0, 0.95, 0.06, 0.95); add(OLIVE2, cyl, x, 0.06, z, 0, 0.5, 0.04, 0.5); });
    K.mergeLists(g, null);

    if (C3) {
      const tp = S.tower, m = new T.Mesh(C3.tower.geo, C3.tower.mat.clone()); m.position.set(tp.x, 0, tp.z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      const ol = R.addOutline(m, 0.95);
      rec.center = { mats: [m.material, ol.material], objs: [m, ol], fade: 1, hide: true }; rec.beatObj = [m, ol];
    } else { const tp = S.tower;
      add(CON, cylBig, tp.x, 0.2, tp.z, 0, 4.2, 0.4, 4.2); add(YEL, new T.TorusGeometry(4.2, 0.08, 4, 40), tp.x, 0.4, tp.z, 0, 1, 1, 1, PI / 2, 0);
      const tire = (x, y, z) => { add(TIRE, new T.TorusGeometry(0.95, 0.36, 6, 16), x, y, z, 0, 1, 1, 1, 0, 0); add(HUB, cyl, x, y, z, 0, 0.46, 0.5, 0.46, PI / 2, 0); };
      [-2.1, 0, 2.1].forEach((x) => tire(tp.x + x, 0.78, tp.z + 0.3)); [-1.05, 1.05].forEach((x) => tire(tp.x + x, 1.5, tp.z + 0.3)); tire(tp.x, 2.22, tp.z + 0.3);
      add(STEEL, cyl, tp.x, 3.2, tp.z - 2.4, 0, 0.1, 5.6, 0.1); add(OLIVE, box, tp.x + 0.75, 5.5, tp.z - 2.4, 0, 1.5, 0.9, 0.08); add(YEL, sph, tp.x, 6.05, tp.z - 2.4, 0, 0.18);
      add(OLIVE2, box, tp.x - 2.8, 0.7, tp.z - 2.0, 0, 1.6, 0.6, 1.2); add(YEL, box, tp.x - 2.8, 1.03, tp.z - 2.0, 0, 1.7, 0.06, 1.3);
      center(g, rec);
    }
    {
      const bulbs = () => { for (const z of [-7, 5]) { add(STEEL, box, 0, 3.9, z, 0, K.W, 0.05, 0.05); for (let x = -17; x <= 17; x += 3.4) { add(STEEL, cyl, x, 3.72, z, 0, 0.04, 0.3, 0.04); add('win', sph, x, 3.5, z, 0, 0.2); } } };
      bulbs(); flMesh(flGroup(g, rec, 'bulbs'));
      bulbs(); for (let i = 0; i < 12; i++) { const x = -16.5 + i * 3.0; add(i % 2 ? OLIVE : YEL, new T.ConeGeometry(0.42, 1.1, 4), x, 4.9, -K.fz + 0.2, 0, 1, 1, 0.5, PI, 0); add(STEEL, cyl, x, 4.9, -K.fz + 0.2, 0, 0.04, 1.4, 0.04); } flMesh(flGroup(g, rec, 'flags'));
      [[-K.fx + 1, -K.fz + 1], [K.fx - 1, -K.fz + 1], [-K.fx + 1, 4], [K.fx - 1, 4]].forEach(([x, z]) => { add(STEEL, cyl, x, 2.8, z, 0, 0.08, 5.6, 0.08); add({ hex: 0xffd27a, k: 1.9 }, new T.CylinderGeometry(0.75, 0.25, 1.1, 10), x, 5.6, z, TG.dm.atan2(-x, -z), 1, 1, 1, 1.25, 0); }); flMesh(flGroup(g, rec, 'horns'));
      rec.flShow = [null, [], ['bulbs'], ['flags'], ['horns']];
      rec.flLook = [null, { hemi: 0.96, sun: 1.18, sunCol: 0xfff3d0 }, { hemi: 1.0, sun: 0.92, sunCol: 0xfff6e0 }, { hemi: 1.0, sun: 1.0, sunCol: 0xfff1dc }, { hemi: 0.95, sun: 1.12, sunCol: 0xffe0a0 }];
    }
    finish(rec);
  });


  late('moshee_mirror', function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'moshee_mirror');
    const LAV = 0xe2e8ff, LAV2 = 0xc4caf0, DARK = 0x3c3c68, CY = { hex: 0x7ff2ff, k: 1.7 }, PK = { hex: 0xffa6e6, k: 1.6 }, MINT = { hex: 0xc4ffee, k: 1.5 };
    const tex = R.canvasTex(512, 512, (c) => {
      const rnd = seeded(45);
      c.fillStyle = '#22203f'; c.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 70; k++) { c.fillStyle = 'rgba(190,200,255,0.07)'; c.beginPath(); c.arc(rnd() * 512, rnd() * 512, 6 + rnd() * 20, 0, 6.3); c.fill(); }
      for (let i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? 'rgba(127,242,255,0.95)' : 'rgba(255,166,230,0.85)'; c.lineWidth = 4; c.beginPath(); c.moveTo(i * 128 + 1, 0); c.lineTo(i * 128 + 1, 512); c.moveTo(0, i * 128 + 1); c.lineTo(512, i * 128 + 1); c.stroke(); }
      c.strokeStyle = 'rgba(200,210,255,0.35)'; c.lineWidth = 1; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 64 + 32, 0); c.lineTo(i * 64 + 32, 512); c.moveTo(0, i * 64 + 32); c.lineTo(512, i * 64 + 32); c.stroke(); }
      for (let k = 0; k < 12; k++) { c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(((rnd() * 4) | 0) * 128 + 6, ((rnd() * 4) | 0) * 128 + 6, 118, 118); }
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.05, 0.05, 0.11)', { spec: 0.55 });
    deco(g, (c, X, Z, u, w, h) => {
      groundShadows(c, X, Z, u, w, h, 0.4, '6,4,20');
      c.lineCap = 'round'; c.strokeStyle = 'rgba(127,242,255,0.8)'; c.lineWidth = 0.2 * u; c.beginPath(); c.arc(X(0), Z(-5.2), 5.0 * u, 0, 6.3); c.stroke();
      c.strokeStyle = 'rgba(255,166,230,0.8)'; c.beginPath(); c.arc(X(0), Z(1), 4.4 * u, 0, 6.3); c.stroke();
      c.strokeStyle = 'rgba(184,255,234,0.35)'; c.lineWidth = 0.16 * u;
      [[-17, -11, -17, -3, -11, -3], [17, 11, 17, 3, 11, 3], [-17, 11, -11, 11, -11, 6], [17, -11, 11, -11, 11, -6], [-6, 12, -6, 8, 2, 8], [6, -12, 6, -8, -2, -8]].forEach(([a, b, c2, d, e, f]) => { c.beginPath(); c.moveTo(X(a), Z(b)); c.lineTo(X(c2), Z(d)); c.lineTo(X(e), Z(f)); c.stroke(); });
    });
    ground(g, 0x2e2c52);

    walls((side, cx, cz, len, ry, h) => {
      add(LAV, box, cx, h / 2, cz, ry, len + 1.0, h, 0.6); add(CY, box, cx, h + 0.08, cz, ry, len + 1.1, 0.16, 0.7); add(PK, box, cx, 0.35, cz, ry, len + 1.1, 0.12, 0.7);
      if (side === 's') return;
      const n = Math.round(len / 5);
      for (let i = 0; i <= n; i++) { const t = -len / 2 + (len / n) * i, px = ry === 0 ? cx + t : cx, pz = ry === 0 ? cz : cz + t; add(LAV2, box, px, h / 2 + 0.2, pz, 0, 0.9, h + 0.4, 0.9); add(i % 2 ? CY : PK, box, px, h + 0.55, pz, 0, 0.5, 0.3, 0.5); }
    }, 3.0, 1.3);
    { const rnd = seeded(77);
      for (let k = 0; k < 22; k++) { const side = k % 4, L = 3 + rnd() * 4, h = 2.4 + rnd() * 2.2, ry = rnd() < 0.5 ? 0 : PI / 2; let x, z; if (side === 0) { x = -34 + rnd() * 68; z = -17 - rnd() * 14; } else if (side === 1) { x = -36 - rnd() * 10; z = -14 + rnd() * 28; } else if (side === 2) { x = 24 + rnd() * 12; z = -14 + rnd() * 28; } else { x = -30 + rnd() * 60; z = 17 + rnd() * 8; }
        addFar(LAV, box, x, h / 2, z, ry, L, h, 0.5); addFar(k % 2 ? CY : PK, box, x, h + 0.08, z, ry, L, 0.14, 0.6); }
      for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2, x = TG.dm.cos(a) * 38, z = TG.dm.sin(a) * 26 - 4; addFar(LAV2, box, x, 3.5, z, 0, 0.8, 7, 0.8); addFar(k % 3 ? CY : PK, box, x, 3.5, z, 0, 0.3, 6.6, 0.95); }
    }
    const M3 = TG.M && TG.M.mirror;
    if (M3) { K.inst(M3.cube, S.crates.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'moshee_mirror' }); K.inst(M3.pillar, S.speakers.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'moshee_mirror' }); K.inst(M3.wall, S.bars.map((b) => { const m = barMid(b); return [m.x, m.z, m.ry]; }), { parent: g, map: 'moshee_mirror' }); }

    if (!M3) S.crates.forEach(([x, z, ry], i) => { add(LAV, box, x, 0.78, z, ry, 1.5, 1.5, 1.5); add(i % 2 ? CY : PK, box, x, 1.56, z, ry, 1.56, 0.1, 1.56); add(DARK, box, x, 0.06, z, ry, 1.6, 0.12, 1.6); });

    if (!M3) S.speakers.forEach(([x, z, ry], i) => { add(LAV, new T.CylinderGeometry(0.55, 0.9, 2.3, 6), x, 1.15, z, ry, 1); add(i % 2 ? PK : CY, new T.TorusGeometry(0.92, 0.07, 4, 12), x, 1.0, z, 0, 1, 1, 1, PI / 2, 0); add(DARK, cyl, x, 0.06, z, 0, 0.95, 0.12, 0.95); add(MINT, new T.CylinderGeometry(0, 0.55, 0.7, 6), x, 2.65, z, ry, 1); });

    if (!M3) S.bars.forEach((b, i) => { const m = barMid(b); add(LAV, box, m.x, 0.75, m.z, m.ry, 2.9, 1.5, 0.26); add(i % 2 ? CY : PK, box, m.x, 1.55, m.z, m.ry, 3.0, 0.1, 0.32); add(DARK, box, m.x, 0.06, m.z, m.ry, 3.0, 0.12, 0.4); });

    S.planters.forEach(([x, z], i) => { add(DARK, cyl, x, 0.5, z, 0, 0.08, 1.0, 0.08); add(DARK, cyl, x, 0.05, z, 0, 0.5, 0.1, 0.5); add(i % 2 ? PK : CY, sph, x, 1.25, z, 0, 0.42); });

    S.lamps.forEach(([x, z, ry], i) => { add(LAV2, box, x, 2.1, z, ry, 0.5, 4.2, 0.5); add(i % 2 ? CY : PK, box, x, 2.1, z, ry, 0.16, 4.0, 0.56); add(LAV, box, x, 4.3, z, ry, 0.7, 0.2, 0.7); });

    S.vents.forEach(([x, z]) => { add(DARK, cyl, x, 0.04, z, 0, 0.9, 0.08, 0.9); add(CY, cyl, x, 0.08, z, 0, 0.78, 0.04, 0.78); });
    S.vents2.forEach(([x, z], i) => { add(i % 2 ? PK : MINT, cyl, x, 0.03, z, 0, 0.9, 0.06, 0.9); });
    K.mergeLists(g, null);

    if (M3 && M3.center) {
      const tp = S.tower, m = new T.Mesh(M3.center.geo, M3.center.mat.clone()); m.position.set(tp.x, 0, tp.z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      const ol = R.addOutline(m, 0.95);
      rec.center = { mats: [m.material, ol.material], objs: [m, ol], fade: 1, hide: true }; rec.beatObj = [m, ol];
    } else { const tp = S.tower;
      add(DARK, new T.CylinderGeometry(4.2, 4.4, 0.4, 6), tp.x, 0.2, tp.z, 0, 1); add(CY, new T.TorusGeometry(3.2, 0.1, 4, 36), tp.x, 0.45, tp.z, 0, 1, 1, 1, PI / 2, 0);
      const crys = (x, z, r, h, col, tilt, ry) => add(col, new T.CylinderGeometry(0, r, h, 6), tp.x + x, 0.4 + h / 2 - 0.2, tp.z + z, ry || 0, 1, 1, 1, tilt || 0, 0);
      crys(0, 0, 1.4, 6.2, LAV, 0, 0.3); crys(-1.9, 0.6, 0.9, 3.6, CY, 0.25, 0.8); crys(1.8, 0.8, 0.9, 3.2, PK, -0.25, 1.4); crys(0.6, -1.9, 0.8, 3.0, MINT, 0.2, 0); crys(-0.9, -1.7, 0.7, 2.4, LAV, -0.2, 2.1); crys(2.2, -1.2, 0.6, 2.0, CY, 0.1, 0.5);
      add(LAV, new T.CylinderGeometry(0, 0.6, 1.6, 6), tp.x - 2.9, 1.2, tp.z - 0.4, 0, 1); add(PK, new T.CylinderGeometry(0, 0.5, 1.4, 6), tp.x + 3.0, 1.1, tp.z - 0.6, 0.4, 1);
      center(g, rec);
    }
    {
      const ems = () => { for (const [x, z] of [[-K.fx + 0.6, -6], [-K.fx + 0.6, 6], [K.fx - 0.6, -6], [K.fx - 0.6, 6], [-8, -K.fz + 0.6], [8, -K.fz + 0.6]]) { add(DARK, box, x, 3.4, z, 0, 0.3, 0.3, 0.3); add({ hex: 0xff6fc8, k: 2.0 }, sph, x, 3.4, z, 0, 0.26); } };
      ems(); flMesh(flGroup(g, rec, 'ems'));
      for (let i = 0; i < 3; i++) { const z = -12 + i * 5.5; add(i % 2 ? CY : PK, box, 0, 9.5, z, 0, K.W + 2, 0.045, 0.045); } for (let i = 0; i < 5; i++) { const x = -16 + i * 8; add(i % 2 ? PK : MINT, box, x, 9.6, -4, PI / 2, K.D - 6, 0.04, 0.04); } for (const [x, z] of [[-K.fx + 0.6, 0], [K.fx - 0.6, 0], [0, -K.fz + 0.6]]) add({ hex: 0x7ff2ff, k: 2.0 }, sph, x, 3.2, z, 0, 0.3);
      add({ hex: 0x7ff2ff, k: 1.9 }, new T.TorusGeometry(4.6, 0.16, 5, 40), 0, 0.07, 1.0, 0, 1, 1, 1, PI / 2, 0); add({ hex: 0xffa6e6, k: 1.7 }, new T.TorusGeometry(3.4, 0.12, 5, 36), 0, 0.07, 1.0, 0, 1, 1, 1, PI / 2, 0); flMesh(flGroup(g, rec, 'led'));
      rec.flShow = [null, [], ['ems'], ['neon'], ['led']];
      rec.flLook = [null, { hemi: 1.0, sun: 0.92, sunCol: 0xc8f0ff }, { hemi: 1.0, sun: 0.8, sunCol: 0xffb0e0 }, { hemi: 1.05, sun: 1.0, sunCol: 0xd0f8ff }, { hemi: 0.95, sun: 0.95, sunCol: 0xb0f0ff }];
      rec.onFloor = (n) => { rec.sparkIv = n === 3 ? 0.17 : 0.35; };
    }
    rec.ambient = (dt) => { rec.t = (rec.t || 0) + dt; if (rec.t > (rec.sparkIv || 0.35)) { rec.t = 0; const s = S.crates[(TG.fr() * S.crates.length) | 0]; TG.FX.emit(TG.FX.CELL.sparkle, s[0] + TG.fra(-0.7, 0.7), 1.7 + TG.fra(0, 0.5), s[1] + TG.fra(-0.7, 0.7), { vy: 0.5, life: 0.5, size: 0.34, size1: 0, color: TG.fr() < 0.5 ? [1.2, 2.4, 2.6] : [2.6, 1.4, 2.4] }); } };
    finish(rec);
  });


  late('sseni_hall', function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, sph, ico, knob } = K.geos, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'sseni_hall');
    const PUR = 0x8e67d6, PUR2 = 0x6d4db0, LAV = 0xdcc8ff, PINK = 0xff9ccb, GOLD = 0xe0ae2c, SILVER = 0xe6eaf4, DARK = 0x4a3a7a, STAR = { hex: 0xfff4b0, k: 1.7 }, PKL = { hex: 0xffb3d9, k: 1.45 }, CYL = { hex: 0x9ff4ff, k: 1.45 };
    const star = starGeo(1, 0.45, 0.2), starS = starGeo(1, 0.45, 0.12);
    const tex = R.canvasTex(512, 512, (c) => {
      const rnd = seeded(58);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = i * 128, y = j * 128, v = rnd(), dk = (i + j) % 2 === 0;
        c.fillStyle = '#2a1e4e'; c.fillRect(x, y, 128, 128);
        c.fillStyle = v < 0.05 ? '#ff9ccb' : v < 0.09 ? '#8ff4ff' : dk ? '#5a3fa0' : '#6b4cb8'; c.fillRect(x + 4, y + 4, 120, 120);
        c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(x + 4, y + 4, 120, 4); c.fillRect(x + 4, y + 4, 4, 120);
        c.fillStyle = 'rgba(20,10,50,0.35)'; c.fillRect(x + 4, y + 120, 120, 4); c.fillRect(x + 120, y + 4, 4, 120);
        if (v > 0.3 && rnd() < 0.12) { c.fillStyle = 'rgba(255,255,255,0.10)'; c.beginPath(); c.moveTo(x + 64, y + 20); c.lineTo(x + 76, y + 52); c.lineTo(x + 108, y + 52); c.lineTo(x + 82, y + 72); c.lineTo(x + 92, y + 106); c.lineTo(x + 64, y + 86); c.lineTo(x + 36, y + 106); c.lineTo(x + 46, y + 72); c.lineTo(x + 20, y + 52); c.lineTo(x + 52, y + 52); c.closePath(); c.fill(); }
      }
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.12, 0.08, 0.26)', { spec: 0.5 });
    deco(g, (c, X, Z, u, w, h) => {
      groundShadows(c, X, Z, u, w, h, 0.4, '10,4,30');
      { const rnd2 = seeded(23); c.fillStyle = 'rgba(255,255,255,0.16)'; for (let k = 0; k < 60; k++) { const a = rnd2() * 6.283, r = 3 + rnd2() * 12, px = X(TG.dm.cos(a) * r), pz = Z(1 + TG.dm.sin(a) * r * 0.7), sz = (0.22 + rnd2() * 0.2) * u; c.beginPath(); c.moveTo(px, pz - sz); c.lineTo(px + sz * 0.6, pz); c.lineTo(px, pz + sz); c.lineTo(px - sz * 0.6, pz); c.closePath(); c.fill(); } }
      const st = (cx, cz, Rr, a) => { c.beginPath(); for (let i = 0; i < 10; i++) { const an = -PI / 2 + (i / 10) * PI * 2, rr = i % 2 ? Rr * 0.45 : Rr; c.lineTo(X(cx) + TG.dm.cos(an) * rr * u, Z(cz) + TG.dm.sin(an) * rr * u); } c.closePath(); c.fillStyle = a; c.fill(); };
      st(0, 1, 5.0, 'rgba(255,244,176,0.28)'); st(0, 1, 2.2, 'rgba(255,255,255,0.22)');
      c.strokeStyle = 'rgba(255,244,176,0.6)'; c.lineWidth = 0.2 * u; c.beginPath(); c.arc(X(0), Z(-5.2), 5.4 * u, 0, PI); c.stroke();
      const rnd = seeded(5); for (let k = 0; k < 40; k++) st(-18 + rnd() * 36, -12 + rnd() * 24, 0.35 + rnd() * 0.3, 'rgba(255,255,255,0.35)');
    });
    ground(g, 0x3a2a66);

    walls((side, cx, cz, len, ry, h) => {
      add(side === 's' ? LAV : PUR, box, cx, h / 2, cz, ry, len + 1.0, h, 0.7); add(GOLD, box, cx, h + 0.1, cz, ry, len + 1.2, 0.2, 0.8);
      const n = Math.round(len / 1.4);
      for (let i = 0; i <= n; i++) { const t = -len / 2 + (len / n) * i, px = ry === 0 ? cx + t : cx + (cx < 0 ? 0.4 : -0.4), pz = ry === 0 ? cz + (cz < 0 ? 0.4 : -0.4) : cz + t; add(side === 's' ? 0xeadcff : PUR2, box, px, h / 2, pz, 0, 0.22, h - 0.1, 0.22); if (side !== 's' && i % 2 === 0) add(STAR, knob, px, h + 0.45, pz, 0, 0.22, 0.2, 0.22); }
    }, 3.2, 1.4);
    { const rnd = seeded(91);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2 + 0.2, x = TG.dm.cos(a) * 36, z = TG.dm.sin(a) * 25 - 3, h = 6 + rnd() * 4; addFar(GOLD, cyl, x, h / 2, z, 0, 0.18, h, 0.18); addFar(k % 2 ? STAR : PKL, star, x, h + 0.6, z, 0, 0.9); }
      for (let k = 0; k < 14; k++) addFar(k % 3 ? STAR : CYL, star, -40 + rnd() * 80, 8 + rnd() * 10, -40 + rnd() * 20, 0, 0.6 + rnd() * 0.8);
    }
    const H3 = TG.M && TG.M.hall;
    if (H3) { K.inst(H3.block, S.crates.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'sseni_hall' }); K.inst(H3.light, S.speakers.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'sseni_hall' }); K.inst(H3.rope, S.bars.map((b) => { const m = barMid(b); return [m.x, m.z, m.ry]; }), { parent: g, map: 'sseni_hall' }); }

    if (!H3) S.crates.forEach(([x, z, ry], i) => { add(i % 2 ? PUR : PINK, box, x, 0.5, z, ry, 1.7, 1.0, 1.4); add(LAV, box, x, 1.05, z, ry, 1.76, 0.12, 1.46); add(STAR, starS, x + TG.dm.sin(ry) * 0.72, 0.5, z + TG.dm.cos(ry) * 0.72, ry, 0.3); });

    if (!H3) S.speakers.forEach(([x, z, ry], i) => { add(DARK, cyl, x, 0.05, z, 0, 0.8, 0.1, 0.8); add(GOLD, cyl, x, 1.0, z, 0, 0.09, 2.0, 0.09); add(i % 2 ? PKL : CYL, new T.CylinderGeometry(0.55, 0.22, 0.7, 10), x + TG.dm.sin(ry) * 0.2, 2.25, z + TG.dm.cos(ry) * 0.2, ry, 1, 1, 1, 0.9, 0); add(GOLD, sph, x, 2.05, z, 0, 0.16); });

    if (!H3) S.bars.forEach((b) => { const m = barMid(b); for (let i = -1; i <= 1; i++) { add(GOLD, cyl, m.x + m.dx * 1.2 * i, 0.5, m.z + m.dz * 1.2 * i, 0, 0.07, 1.0, 0.07); add(GOLD, cyl, m.x + m.dx * 1.2 * i, 0.06, m.z + m.dz * 1.2 * i, 0, 0.3, 0.12, 0.3); add(GOLD, sph, m.x + m.dx * 1.2 * i, 1.06, m.z + m.dz * 1.2 * i, 0, 0.12); } add(PINK, cyl, m.x, 0.82, m.z, 0, 0.06, 2.4, 0.06, m.dx ? 0 : PI / 2, m.dx ? PI / 2 : 0); });

    S.planters.forEach(([x, z], i) => { add(DARK, cyl, x, 0.06, z, 0, 0.55, 0.12, 0.55); add(GOLD, cyl, x, 0.9, z, 0, 0.07, 1.7, 0.07); add(i % 2 ? STAR : PKL, star, x, 2.0, z, i * 0.5, 0.42); });

    S.lamps.forEach(([x, z, ry], i) => { add(DARK, box, x, 2.0, z, 0, 0.5, 4.0, 0.5); add(GOLD, box, x, 4.1, z, 0, 0.7, 0.2, 0.7); add(i % 2 ? CYL : PKL, new T.CylinderGeometry(0.5, 0.2, 0.6, 10), x + TG.dm.cos(ry) * 0.4, 3.6, z - TG.dm.sin(ry) * 0.4, ry, 1, 1, 1, 0, 1.0); add(STAR, star, x, 4.6, z, 0, 0.35); });

    S.vents.forEach(([x, z]) => { add(DARK, cyl, x, 0.04, z, 0, 0.9, 0.08, 0.9); add(PKL, cyl, x, 0.08, z, 0, 0.78, 0.04, 0.78); });
    S.vents2.forEach(([x, z], i) => { add(i % 2 ? CYL : STAR, cyl, x, 0.03, z, 0, 0.9, 0.06, 0.9); });
    K.mergeLists(g, null);

    if (H3 && H3.stage) {

      const tp = S.tower, bc = 'vec3(' + (tp.x - 0.06).toFixed(2) + ', 2.74, ' + (tp.z - 0.69).toFixed(2) + ')';
      const sm = R.toon({ map: H3.stage.mat.map, cut: true, gain: 1.04, gamma: 0.96, sat: 0.92, rim: 0.34, spec: 0.3, fFinal: '{ float bk = (1.0 - smoothstep(0.84, 0.92, distance(vCutW, ' + bc + '))) * clamp(emissive.r * 250.0, 0.0, 1.0); if (bk > 0.0) { vec3 q = floor(vCutW * 4.0); float hh = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453); vec3 pc = hh < 0.3 ? vec3(1.0, 0.6, 0.84) : (hh < 0.6 ? vec3(0.5, 0.88, 1.0) : (hh < 0.85 ? vec3(1.0, 0.88, 0.45) : vec3(1.0))); outgoingLight = mix(outgoingLight, pc * 0.72 + outgoingLight * 0.2, bk); } }\n' });
      const m = new T.Mesh(H3.stage.geo, sm); m.position.set(tp.x, 0, tp.z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      const ol = R.addOutline(m, 0.95);
      rec.center = { mats: [m.material, ol.material], objs: [m, ol], fade: 1, hide: true }; rec.beatObj = [m, ol];
      rec.onFloor = (n) => { rec.ballOn = n === 3; sm.emissive.setRGB(n === 3 ? 0.004 : 0, 0, 0); };
    } else { const tp = S.tower;
      add(PUR2, cylBig, tp.x, 0.3, tp.z, 0, 4.2, 0.6, 4.2); add(LAV, new T.TorusGeometry(4.2, 0.12, 5, 40), tp.x, 0.6, tp.z, 0, 1, 1, 1, PI / 2, 0); add(PINK, cylBig, tp.x, 0.62, tp.z, 0, 3.0, 0.06, 3.0);
      add(PUR, box, tp.x, 0.2, tp.z + 4.0, 0, 3.6, 0.4, 0.5); add(PUR, box, tp.x, 0.1, tp.z + 4.4, 0, 4.2, 0.2, 0.5);
      add(SILVER, cyl, tp.x, 3.6, tp.z - 0.6, 0, 0.12, 6.2, 0.12); add(SILVER, ico, tp.x, 6.3, tp.z - 0.6, 0, 1.5); add(GOLD, new T.TorusGeometry(0.3, 0.06, 4, 10), tp.x, 7.9, tp.z - 0.6, 0, 1, 1, 1, 0, 0);
      add(STAR, star, tp.x, 3.6, tp.z - 3.4, 0, 2.6); add(PKL, star, tp.x - 2.8, 2.2, tp.z - 2.6, 0.3, 1.0); add(CYL, star, tp.x + 2.9, 2.4, tp.z - 2.4, -0.3, 1.0);
      center(g, rec);
    }
    {
      const tiles = () => [[-9, -6, PKL], [6, -8, CYL], [-13, 4, STAR], [11, 6, PKL], [-3, 9, CYL], [15, -2, STAR], [-16, -1, CYL], [3, -1, PKL]].forEach(([x, z, col]) => add(col, box, x, 0.03, z, 0, 2.2, 0.05, 2.2));
      tiles(); flMesh(flGroup(g, rec, 'tiles'));
      tiles(); if (!(H3 && H3.stage)) add({ hex: 0xffffff, k: 1.8 }, ico, S.tower.x, 6.3, S.tower.z - 0.6, 0, 1.55); S.lamps.forEach(([x, z, ry], i) => add([CYL, PKL, STAR, { hex: 0xc8ff9c, k: 1.5 }][i % 4], new T.CylinderGeometry(0.2, 1.1, 3.2, 10), x + TG.dm.cos(ry) * 1.4, 2.0, z - TG.dm.sin(ry) * 1.4, ry, 1, 1, 1, 0, 1.0)); flMesh(flGroup(g, rec, 'ball'));
      rec.flShow = [null, [], ['tiles'], ['ball'], []];
      rec.flLook = [null, { hemi: 1.0, sun: 1.0, sunCol: 0xe0d0ff }, { hemi: 1.0, sun: 1.0, sunCol: 0xffc8f0 }, { hemi: 1.02, sun: 1.05, sunCol: 0xfff4c0 }, { hemi: 0.9, sun: 0.8, sunCol: 0xc8c0e0 }];
    }
    rec.ambient = (dt) => { rec.t = (rec.t || 0) + dt; if (rec.t > 0.3) { rec.t = 0; const x = TG.fra(-19, 19), z = TG.fr() < 0.5 ? -13.5 : TG.fra(-13, 13), xx = Math.abs(z) < 13.4 ? (TG.fr() < 0.5 ? -19.8 : 19.8) : x; TG.FX.emit(TG.FX.CELL.sparkle, xx, 3.3 + TG.fra(0, 0.6), z, { vy: 0.3, life: 0.6, size: 0.4, size1: 0, color: [2.6, 2.4, 1.3] });
      if (rec.ballOn) { const a = TG.fra(0, 6.283); TG.FX.emit(TG.FX.CELL.sparkle, S.tower.x - 0.06 + TG.dm.cos(a) * 1.0, 2.74 + TG.fra(-0.6, 0.8), S.tower.z - 0.69 + TG.dm.sin(a) * 1.0, { vy: 0.4, life: 0.55, size: 0.34, size1: 0, color: [[2.4, 1.6, 2.2], [1.5, 2.2, 2.5], [2.5, 2.3, 1.4]][(TG.fr() * 3) | 0] }); } } };
    finish(rec);
  });


  late('berri_orchard', function (scene) {
    const K = AR.kit, R = TG.R, { box, cyl, cylBig, ico, knob } = K.geos, sph = knob, add = K.add, addFar = K.addFar, S = AR.SPOTS;
    const { g, rec } = start(scene, 'berri_orchard');
    const O3 = TG.M && TG.M.orchard;
    const LEAF = 0x7fb864, LEAF2 = 0x62a04e, LEAF3 = 0x95cc74, TRUNK = 0x7a5538, WOOD = 0xb88a58, DIRT = 0x9a7250, PINK = 0xff7fb6, BERRY = 0xff5f93, YEL = 0xf2d26a, WHITE = 0xfff6ee, BASKET = 0xd2a86e;
    const tex = R.canvasTex(512, 512, (c) => {
      const rnd = seeded(14);
      c.fillStyle = '#8fc06b'; c.fillRect(0, 0, 512, 512);
      for (let k = 0; k < 360; k++) { c.fillStyle = rnd() < 0.5 ? 'rgba(85,150,70,0.28)' : 'rgba(170,215,125,0.3)'; c.beginPath(); c.arc(rnd() * 512, rnd() * 512, 4 + rnd() * 12, 0, 6.3); c.fill(); }
      c.strokeStyle = 'rgba(70,130,55,0.35)'; c.lineWidth = 2; for (let k = 0; k < 140; k++) { const x = rnd() * 512, y = rnd() * 512; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 6, y - 6 - rnd() * 6); c.stroke(); }
      for (let k = 0; k < 46; k++) { const x = rnd() * 512, y = rnd() * 512, col = ['#ff9ccb', '#fff6ee', '#f2d26a', '#ffb3d9'][(rnd() * 4) | 0]; c.fillStyle = col; for (let p = 0; p < 5; p++) { const a = (p / 5) * 6.283; c.beginPath(); c.arc(x + TG.dm.cos(a) * 3.2, y + TG.dm.sin(a) * 3.2, 2.4, 0, 6.3); c.fill(); } c.fillStyle = '#f7d35a'; c.beginPath(); c.arc(x, y, 1.6, 0, 6.3); c.fill(); }
    }, { repeat: true });
    rec.floorMat = floor(g, tex, K.W / 8, K.D / 8, 'vec3(0.24, 0.42, 0.16)');
    deco(g, (c, X, Z, u, w, h) => {
      groundShadows(c, X, Z, u, w, h, 0.26, '30,60,20');
      c.strokeStyle = 'rgba(60,110,40,0.22)'; c.lineWidth = 0.14 * u; [-10, -6.5, -3, 0.5, 4, 7.5].forEach((z, i) => { c.beginPath(); c.moveTo(X(-20), Z(z + 0.6)); c.quadraticCurveTo(X(-8), Z(z - 0.8 - i * 0.1), X(0), Z(z)); c.quadraticCurveTo(X(9), Z(z + 0.9), X(20), Z(z - 0.4)); c.stroke(); });
      c.fillStyle = 'rgba(30,70,20,0.16)'; S.lamps.forEach(([x, z]) => { c.beginPath(); c.ellipse(X(x + 0.6), Z(z + 2.2), 1.1 * u, 2.4 * u, 0.2, 0, 6.3); c.fill(); }); S.speakers.forEach(([x, z]) => { c.beginPath(); c.ellipse(X(x + 0.5), Z(z + 1.7), 0.9 * u, 1.8 * u, 0.2, 0, 6.3); c.fill(); });
      [[-12.5, 'rgba(255,255,230,0.16)'], [-6, 'rgba(255,255,230,0.10)'], [0.5, 'rgba(255,255,230,0.05)']].forEach(([z, col]) => { const q = c.createLinearGradient(0, Z(z), 0, Z(z + 5.5)); q.addColorStop(0, col); q.addColorStop(1, 'rgba(255,255,230,0)'); c.fillStyle = q; c.fillRect(0, Z(z), w, 5.5 * u); });
      const q2 = c.createLinearGradient(0, Z(8), 0, Z(14)); q2.addColorStop(0, 'rgba(40,80,30,0)'); q2.addColorStop(1, 'rgba(40,80,30,0.18)'); c.fillStyle = q2; c.fillRect(0, Z(8), w, 6 * u);
      c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(154,114,80,0.9)'; c.lineWidth = 2.4 * u; c.beginPath(); c.moveTo(X(0), Z(14)); c.quadraticCurveTo(X(-3), Z(8), X(0.5), Z(4.5)); c.quadraticCurveTo(X(3), Z(1.5), X(0), Z(-0.9)); c.stroke();
      c.strokeStyle = 'rgba(210,170,120,0.5)'; c.lineWidth = 1.7 * u; c.beginPath(); c.moveTo(X(0), Z(14)); c.quadraticCurveTo(X(-3), Z(8), X(0.5), Z(4.5)); c.quadraticCurveTo(X(3), Z(1.5), X(0), Z(-0.9)); c.stroke();
      const rnd = seeded(8); c.fillStyle = 'rgba(120,90,60,0.5)'; for (let k = 0; k < 26; k++) { const t = rnd(), px = X(-3 * (1 - t) * t * 2 + (rnd() - 0.5) * 1.6), pz = Z(14 - 15 * t); c.beginPath(); c.arc(px, pz, (0.12 + rnd() * 0.14) * u, 0, 6.3); c.fill(); }
      [[-15, -10, 3.2], [15, -10, 3.0], [-15.5, 10, 2.6], [15.5, 10, 2.6]].forEach(([x, z, r]) => { c.fillStyle = 'rgba(255,156,203,0.22)'; c.beginPath(); c.arc(X(x), Z(z), r * u, 0, 6.3); c.fill(); for (let k = 0; k < 18; k++) { const a = rnd() * 6.283, d = rnd() * r * 0.9; c.fillStyle = ['rgba(255,156,203,0.8)', 'rgba(255,246,238,0.8)', 'rgba(242,210,106,0.8)'][(rnd() * 3) | 0]; c.beginPath(); c.arc(X(x) + TG.dm.cos(a) * d * u, Z(z) + TG.dm.sin(a) * d * u, 0.16 * u, 0, 6.3); c.fill(); } });
    });
    ground(g, 0x79b05c);

    walls((side, cx, cz, len, ry, h) => {
      const n = Math.round(len / 2.2);
      for (let i = 0; i <= n; i++) { const t = -len / 2 + (len / n) * i, px = ry === 0 ? cx + t : cx, pz = ry === 0 ? cz : cz + t; add(WOOD, cyl, px, 0.6, pz, 0, 0.13, 1.2, 0.13); add(WOOD, sph, px, 1.22, pz, 0, 0.15, 0.1, 0.15); }
      [0.45, 0.95].forEach((y) => add(WOOD, box, cx, y, cz, ry, len + 0.6, 0.12, 0.08));
    }, 1.2, 1.2);
    { const rnd = seeded(61);
      [[-26, -30, 16, 5, LEAF2], [4, -34, 20, 6.5, LEAF], [30, -28, 14, 4.5, LEAF3], [-38, -6, 12, 4, LEAF], [38, -4, 12, 4, LEAF2], [-34, 16, 10, 3, LEAF3], [34, 16, 10, 3, LEAF], [0, 34.6, 24, 3.5, LEAF2]].forEach(([x, z, r, h, col]) => addFar(col, K.geos.sph, x, -0.4, z, 0, r, h, r * 0.8));
      let treeN = 0;
      const tree = (x, z, s, far) => { const f = far ? addFar : add, kind = treeN++ % 3; f(TRUNK, cyl, x, 0.9 * s, z, 0, 0.2 * s, 1.8 * s, 0.2 * s);
        if (kind === 1) { f(LEAF2, new T.ConeGeometry(1.0, 2.6, 7), x, 2.6 * s, z, rnd() * 3, s); f(LEAF, new T.ConeGeometry(0.75, 1.8, 7), x, 3.4 * s, z, rnd() * 3, s); }
        else if (kind === 2) { f(0xffb3d9, ico, x, 2.2 * s, z, rnd() * 3, 1.15 * s); f(PINK, ico, x + 0.5 * s, 1.8 * s, z + 0.3 * s, rnd() * 3, 0.7 * s); f(WHITE, ico, x - 0.5 * s, 2.5 * s, z - 0.2 * s, rnd() * 3, 0.5 * s); }
        else { f(LEAF, ico, x, 2.2 * s, z, rnd() * 3, 1.1 * s); f(LEAF2, ico, x + 0.5 * s, 1.8 * s, z + 0.3 * s, rnd() * 3, 0.75 * s); }
        for (let k = 0; k < 4; k++) { const a = rnd() * 6.283; f(k % 2 ? PINK : BERRY, sph, x + TG.dm.cos(a) * 0.9 * s, (1.9 + rnd() * 0.8) * s, z + TG.dm.sin(a) * 0.9 * s, 0, 0.17 * s); } };
      [[-30, -18, 1.5], [30, -18, 1.5], [-23, 17, 1.2], [23, 17, 1.2], [-32, 5, 1.6], [32, 5, 1.6], [-13, -19.5, 1.2], [13, -19.5, 1.2], [-4, -20.5, 1.1], [5, -21, 1.1], [-27, -8, 1.3], [27, -8, 1.3], [-18, 18, 1.0], [18, 18, 1.0]].forEach(([x, z, s]) => tree(x, z, s, true));
      for (let k = 0; k < 16; k++) { const x = -30 + rnd() * 60, z = 16 + rnd() * 6; addFar(k % 3 ? PINK : WHITE, cyl, x, 0.05, z, 0, 0.6 + rnd() * 0.6, 0.1, 0.6 + rnd() * 0.6); }
      if (O3) { K.inst(O3.basket, S.crates.map(([x, z, ry]) => [x, z, ry]), { parent: g, map: 'berri_orchard' }); K.inst(O3.tree, S.speakers.map(([x, z], i) => [x, z, i * 1.3]), { parent: g, map: 'berri_orchard' }); K.inst(O3.fence, S.bars.map((b) => { const m = barMid(b); return [m.x, m.z, m.ry]; }), { parent: g, map: 'berri_orchard' }); }

      if (!O3) S.crates.forEach(([x, z, ry], i) => { add(BASKET, new T.CylinderGeometry(0.86, 0.62, 0.82, 10), x, 0.41, z, ry, 1); add(WOOD, new T.TorusGeometry(0.86, 0.08, 5, 14), x, 0.82, z, 0, 1, 1, 1, PI / 2, 0); add(WOOD, new T.TorusGeometry(0.72, 0.06, 4, 12), x, 1.3, z, ry, 1, 1, 1, 0, 0); [[0.3, 0.1], [-0.3, 0.15], [0.05, -0.3], [-0.1, 0.35], [0.35, -0.25]].forEach(([ox, oz], k) => add(k % 2 ? BERRY : PINK, sph, x + ox, 0.95, z + oz, 0, 0.26)); });

      if (!O3) S.speakers.forEach(([x, z]) => tree(x, z, 0.95, false));

      if (!O3) S.bars.forEach((b) => { const m = barMid(b); for (let i = -1; i <= 1; i++) { add(WOOD, cyl, m.x + m.dx * 1.2 * i, 0.55, m.z + m.dz * 1.2 * i, 0, 0.12, 1.1, 0.12); add(WOOD, sph, m.x + m.dx * 1.2 * i, 1.12, m.z + m.dz * 1.2 * i, 0, 0.14, 0.1, 0.14); } [0.42, 0.88].forEach((y) => add(WOOD, box, m.x, y, m.z, m.ry, 2.9, 0.12, 0.08)); });

      S.planters.forEach(([x, z], i) => { add(DIRT, cyl, x, 0.1, z, 0, 0.66, 0.2, 0.66); add(LEAF3, ico, x, 0.3, z, i, 0.5, 0.25, 0.5); [[0.3, 0.2, PINK], [-0.3, 0.1, YEL], [0.05, -0.3, WHITE], [-0.15, 0.35, BERRY]].forEach(([ox, oz, col]) => { add(LEAF2, cyl, x + ox, 0.55, z + oz, 0, 0.03, 0.5, 0.03); add(col, sph, x + ox, 0.82, z + oz, 0, 0.17); }); });

      S.lamps.forEach(([x, z], i) => { add(TRUNK, cyl, x, 1.2, z, 0, 0.22, 2.4, 0.22); add(i % 2 ? LEAF : LEAF2, ico, x, 3.3, z, i, 1.3, 1.1, 1.3); add(LEAF3, ico, x + 0.6, 2.7, z + 0.4, i + 1, 0.8); for (let k = 0; k < 5; k++) { const a = k * 1.3 + i; add(k % 2 ? PINK : BERRY, sph, x + TG.dm.cos(a) * 1.1, 2.9 + (k % 3) * 0.4, z + TG.dm.sin(a) * 1.0, 0, 0.2); } });

      S.vents.forEach(([x, z], i) => { add(i % 2 ? PINK : WHITE, cyl, x, 0.05, z, 0, 0.88, 0.1, 0.88); for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; add(i % 2 ? PINK : WHITE, sph, x + TG.dm.cos(a) * 0.62, 0.1, z + TG.dm.sin(a) * 0.62, 0, 0.3, 0.1, 0.3); } add(YEL, sph, x, 0.14, z, 0, 0.3, 0.14, 0.3); });
      S.vents2.forEach(([x, z], i) => { add(LEAF3, cyl, x, 0.03, z, 0, 0.95, 0.06, 0.95); add(i % 2 ? YEL : PINK, sph, x, 0.08, z, 0, 0.35, 0.1, 0.35); });
      K.mergeLists(g, null);

      if (!(O3 && O3.cart)) { const tp = S.tower;
        add(LEAF2, K.geos.sph, tp.x, -0.3, tp.z, 0, 4.4, 1.3, 4.4); add(DIRT, new T.TorusGeometry(2.4, 0.3, 5, 24), tp.x, 0.65, tp.z, 0, 1, 1, 1, PI / 2, 0);
        add(WOOD, box, tp.x, 1.55, tp.z - 0.4, 0, 3.6, 1.2, 2.2); add(TRUNK, box, tp.x, 1.55, tp.z - 0.4, 0, 3.7, 0.16, 2.3); add(TRUNK, box, tp.x, 1.1, tp.z - 0.4, 0, 3.7, 0.16, 2.3);
        [[-1.9, 0.6], [1.9, 0.6], [-1.9, -1.4], [1.9, -1.4]].forEach(([ox, oz]) => { add(TRUNK, new T.TorusGeometry(0.55, 0.16, 6, 14), tp.x + ox, 1.0, tp.z + oz, 0, 1, 1, 1, 0, PI / 2); add(YEL, cyl, tp.x + ox, 1.0, tp.z + oz, 0, 0.14, 0.4, 0.14, 0, PI / 2); });
        add(TRUNK, cyl, tp.x + 2.6, 1.7, tp.z + 1.3, 0, 0.1, 2.2, 0.1, 0.6, 0); add(TRUNK, cyl, tp.x - 2.6, 1.7, tp.z + 1.3, 0, 0.1, 2.2, 0.1, 0.6, 0);
        for (let k = 0; k < 16; k++) { const a = k * 1.1, rr = 0.5 + (k % 4) * 0.35; add(k % 3 ? PINK : BERRY, sph, tp.x + TG.dm.cos(a) * rr * 1.5, 2.35 + (k % 3) * 0.3 - rr * 0.25, tp.z - 0.4 + TG.dm.sin(a) * rr * 0.8, 0, 0.36); }
        add(LEAF, ico, tp.x + 0.6, 2.9, tp.z - 0.6, 1, 0.5); add(LEAF3, ico, tp.x - 0.8, 2.8, tp.z - 0.2, 2, 0.45);
        add(TRUNK, cyl, tp.x - 3.0, 1.6, tp.z - 2.2, 0, 0.1, 3.2, 0.1); add(WOOD, box, tp.x - 3.0, 2.9, tp.z - 2.2, 0.3, 1.6, 0.8, 0.1); add(BERRY, sph, tp.x - 3.0, 2.9, tp.z - 2.1, 0, 0.22);
        [[2.9, -2.0, PINK], [3.2, 0.4, YEL], [-2.4, 2.4, WHITE], [1.6, 2.9, PINK]].forEach(([ox, oz, col]) => { add(LEAF2, cyl, tp.x + ox, 0.9, tp.z + oz, 0, 0.06, 1.2, 0.06); add(col, K.geos.sph, tp.x + ox, 1.55, tp.z + oz, 0, 0.42, 0.26, 0.42); add(YEL, sph, tp.x + ox, 1.6, tp.z + oz, 0, 0.14); });
      }
    }
    if (O3 && O3.cart) {
      const cg = O3.cart.geo.clone(); cg.scale(0.93, 0.93, 0.93); cg.translate(0, 0, -0.3); cg.computeBoundingBox(); cg.computeBoundingSphere();
      const tp = S.tower, m = new T.Mesh(cg, O3.cart.mat.clone()); m.position.set(tp.x, 0, tp.z); m.castShadow = true; m.receiveShadow = true; g.add(m);
      const ol = R.addOutline(m, 0.95);
      rec.center = { mats: [m.material, ol.material], objs: [m, ol], fade: 1, hide: true }; rec.beatObj = [m, ol];
    } else center(g, rec);
    {
      const ripe = () => { S.lamps.forEach(([x, z], i) => { for (let k = 0; k < 6; k++) { const a = k * 1.05 + i + 0.5; add(k % 2 ? { hex: 0xff7fb6, k: 1.3 } : { hex: 0xff5f93, k: 1.3 }, K.geos.sph, x + TG.dm.cos(a) * 1.25, 2.7 + (k % 3) * 0.45, z + TG.dm.sin(a) * 1.15, 0, 0.24); } }); S.speakers.forEach(([x, z], i) => { for (let k = 0; k < 4; k++) { const a = k * 1.5 + i; add({ hex: 0xff7fb6, k: 1.3 }, K.geos.sph, x + TG.dm.cos(a) * 1.0, 1.9 + (k % 2) * 0.4, z + TG.dm.sin(a) * 0.95, 0, 0.2); } }); };
      ripe(); flMesh(flGroup(g, rec, 'ripe'));
      rec.flShow = [null, [], [], ['ripe'], []];
      rec.flLook = [null, { hemi: 1.0, sun: 1.1, sunCol: 0xfff6d8 }, { hemi: 1.0, sun: 1.0, sunCol: 0xffe8f0 }, { hemi: 1.0, sun: 1.05, sunCol: 0xffd8e8 }, { hemi: 0.92, sun: 0.85, sunCol: 0xe0f0d0 }];
      rec.onFloor = (n) => { rec.petalIv = n === 2 ? 0.18 : 0.5; };
    }
    rec.ambient = (dt) => { rec.t = (rec.t || 0) + dt; if (rec.t > (rec.petalIv || 0.5)) { rec.t = 0; const l = S.lamps[(TG.fr() * S.lamps.length) | 0]; TG.FX.emit(TG.FX.CELL.flower, l[0] + TG.fra(-1, 1), 3.6, l[1] + TG.fra(-1, 1), { vy: -0.5, vx: TG.fra(-0.4, 0.4), life: 2.6, size: 0.34, size1: 0.3, color: TG.fr() < 0.5 ? [2.4, 0.9, 1.5] : [2.5, 2.3, 2.4], vrot: 2, alpha: 0.9 }); } };
    finish(rec);
  });
  AR.mapKit = { start, floor, deco, ground, center, finish, flGroup, flMesh, walls, groundShadows, barMid, seeded, starGeo };
  AR.mapBuilders.push(function () { finish(AR.maps.pipe); });
})();
