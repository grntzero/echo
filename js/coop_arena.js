



(function () {
  'use strict';
  const TG = window.TG, T = THREE, C = (TG.COOPA = {}), PI = Math.PI;
  const R = () => TG.R;
  const HX = 22, HZ = 13;
  const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  C.LIST = ['plaza', 'dome', 'orchard', 'camp'];
  C.NAME = { plaza: '톱니 광장', dome: '체조 돔', orchard: '베리 과수원', camp: '햇살 연병장' };
  const DUN = { dome: 'sefo_dome', orchard: 'berri_orchard', camp: 'gunner_camp' };
  C.pick = (seed, want) => (C.LIST.indexOf(want) >= 0 ? want : C.LIST[(((seed >>> 0) * 7 + 3) >>> 0) % 4]);

  C.need = (id) => (DUN[id] && TG.M.dun ? TG.M.dun(DUN[id], 9000).then(() => (ready(id) ? id : 'plaza')).catch(() => 'plaza') : Promise.resolve('plaza'));
  const ready = (id) => (id === 'dome' ? !!(TG.M.dome && TG.M.dome2 && TG.M.dome2.stand) : id === 'orchard' ? !!TG.M.orchard : id === 'camp' ? !!TG.M.camp : true);


  const FE = {};
  function fest(file, h) {
    if (FE[file]) return FE[file];
    return (FE[file] = new Promise((ok) => new T.GLTFLoader().load('models/fest/' + file + '.glb', (g) => {
      g.scene.updateMatrixWorld(true); let ms = null; g.scene.traverse((o) => { if (o.isMesh && !ms) ms = o; }); if (!ms) return ok(null);
      const geo = ms.geometry.clone(); geo.applyMatrix4(ms.matrixWorld);
      for (const k of Object.keys(geo.attributes)) if (['position', 'normal', 'uv'].indexOf(k) < 0) geo.deleteAttribute(k);
      geo.computeBoundingBox(); const b = geo.boundingBox, k = h / (b.max.y - b.min.y); geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); geo.scale(k, k, k);
      geo.computeBoundingBox(); geo.computeBoundingSphere(); const map = ms.material.map || null; if (map) { map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; }
      ok({ geo, mat: R().toon({ map, gain: 1.04, sat: 1.05, rim: 0.3 }) });
    }, undefined, () => { delete FE[file]; ok(null); })));
  }


  let cur = null;
  const fru = new T.Frustum(), pm = new T.Matrix4(), sph = new T.Sphere(), tP = new T.Vector3(), tQ = new T.Quaternion(), tE = new T.Euler(), tS = new T.Vector3(), tM = new T.Matrix4();
  function inst(src, list, o) {
    list = list.filter((p) => !(Math.abs(p[0]) > 24 && p[1] > -13 && p[1] < -6.5));
    if (!src || !src.geo || !list.length) return; o = o || {};
    const im = new T.InstancedMesh(src.geo, src.mat, list.length); im.castShadow = o.shadow !== false; im.receiveShadow = true; im.frustumCulled = false; cur.g.add(im); if (o.line !== 0) R().addOutline(im, o.line || 0.85);
    if (!src.geo.boundingSphere) src.geo.computeBoundingSphere(); const bs = src.geo.boundingSphere;
    cur.L.push({ im, key: '-', bob: o.bob || 0, all: list.map((p, i) => ({ x: p[0], z: p[1], ry: p[2] || 0, s: p[3] || 1, y: p[4] || 0, r: bs.radius * (p[3] || 1) + 1.5, cy: (p[4] || 0) + bs.center.y * (p[3] || 1), ph: i * 1.7, off: false })) });
  }
  C.tick = (cam, now, quiet) => {
    if (!cur) return; cam.updateMatrixWorld(); fru.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const e of cur.L) { let n = 0, key = '';
      for (let i = 0; i < e.all.length; i++) { const p = e.all[i]; if (p.off) continue; sph.center.set(p.x, p.cy, p.z); sph.radius = p.r; if (!fru.intersectsSphere(sph)) continue; key += i + ','; }
      if (key === e.key && (!e.bob || quiet)) continue;
      for (const s of key.split(',')) { if (!s) continue; const p = e.all[+s], j = e.bob && !quiet ? Math.abs(Math.sin(now * 5.2 + p.ph)) * e.bob : 0; tM.compose(tP.set(p.x, p.y + j, p.z), tQ.setFromEuler(tE.set(0, p.ry + (e.bob && !quiet ? Math.sin(now * 2.6 + p.ph) * 0.12 : 0), 0)), tS.setScalar(p.s)); e.im.setMatrixAt(n++, tM); }
      e.key = key; e.im.count = n; e.im.visible = n > 0; e.im.instanceMatrix.needsUpdate = true; const ol = e.im.userData.outline; if (ol) { ol.count = n; ol.visible = n > 0; } }
  };
  C.clearNear = (x, z, r) => { if (cur) for (const e of cur.L) { for (const p of e.all) if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r) p.off = true; e.key = '-'; } };
  C.dispose = () => { if (!cur) return; cur.g.traverse((o) => { if (o.isInstancedMesh && !o.userData.isOutline) o.dispose(); }); cur.own.forEach((d) => d.dispose()); cur = null; };


  let parts = []; const cc = new T.Color();
  function paint(g, hex, dark) {
    const n = g.attributes.position.count, a = new Float32Array(n * 3), P = g.attributes.position; cc.set(hex); if (!g.boundingBox) g.computeBoundingBox(); const y0 = g.boundingBox.min.y, hh = Math.max(0.001, g.boundingBox.max.y - y0);
    for (let i = 0; i < n; i++) { const k = dark ? 1 - dark * (1 - (P.getY(i) - y0) / hh) : 1; a[i * 3] = cc.r * k; a[i * 3 + 1] = cc.g * k; a[i * 3 + 2] = cc.b * k; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  }
  function add(hex, geo, x, y, z, ry, sx, sy, sz, rx, rz) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(tM.compose(tP.set(x, y, z), tQ.setFromEuler(tE.set(rx || 0, ry || 0, rz || 0, 'YXZ')), tS.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz))); tE.order = 'XYZ'; parts.push(paint(g, hex, 0.12));
  }
  function flush(line, shadow) { if (!parts.length) return; const geo = T.BufferGeometryUtils.mergeGeometries(parts, false); parts.forEach((g) => g.dispose()); parts = []; geo.computeBoundingSphere();
    const mat = R().toon({ color: 0xffffff, rim: 0.3 }); mat.vertexColors = true; const m = new T.Mesh(geo, mat); m.castShadow = shadow !== false; m.receiveShadow = true; cur.g.add(m); if (line) R().addOutline(m, line); cur.own.push(geo, mat); return m; }
  const G = {}; const geos = () => { if (!G.box) { G.box = new T.BoxGeometry(1, 1, 1); G.cyl = new T.CylinderGeometry(1, 1, 1, 10); G.sph = new T.SphereGeometry(1, 12, 8); G.ico = new T.IcosahedronGeometry(1, 1); G.oct = new T.OctahedronGeometry(1, 0); G.cone = new T.ConeGeometry(1, 1, 8); G.tri = new T.ConeGeometry(1, 1, 3); G.tire = new T.TorusGeometry(0.62, 0.24, 6, 14); } return G; };


  const FIT = {};
  function fit(key, src, w, h, d, turn, matO) {
    if (FIT[key]) return FIT[key]; const g = src.geo.clone(); g.deleteAttribute('outlineNormal'); if (turn) g.rotateY(turn); g.computeBoundingBox(); const b = g.boundingBox;
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(w / (b.max.x - b.min.x), h / (b.max.y - b.min.y), d / (b.max.z - b.min.z)); g.computeBoundingBox(); g.computeBoundingSphere(); R().addOutlineNormals(g);
    return (FIT[key] = { geo: g, mat: matO ? matO() : src.mat });
  }


  const shade = (hex, k) => { cc.set(hex); const f = (v) => Math.max(0, Math.min(255, Math.round(v * 255 * k))); const o = {}; cc.getRGB(o, T.SRGBColorSpace); return 'rgb(' + f(o.r) + ',' + f(o.g) + ',' + f(o.b) + ')'; };
  function tiles(a, b, ga, gb, seed) {
    return R().canvasTex(512, 512, (c) => { const rnd = seeded(seed); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const dk = (i + j) % 2 === 0, v = rnd(), x = i * 64, y = j * 64;
      c.fillStyle = dk ? ga : gb; c.fillRect(x, y, 64, 64); c.fillStyle = shade(dk ? a : b, 0.965 + v * 0.06); c.beginPath(); if (c.roundRect) c.roundRect(x + 1.5, y + 1.5, 61, 61, 6); else c.rect(x + 1.5, y + 1.5, 61, 61); c.fill();
      c.fillStyle = 'rgba(255,255,245,0.34)'; c.fillRect(x + 5, y + 3, 54, 3); c.fillRect(x + 3, y + 5, 3, 52); c.fillStyle = 'rgba(80,45,25,0.13)'; c.fillRect(x + 5, y + 58, 54, 3); c.fillRect(x + 58, y + 5, 3, 53);
      if (v > 0.8) { c.fillStyle = 'rgba(110,70,40,0.07)'; c.beginPath(); c.arc(x + 32, y + 32, 9 + rnd() * 9, 0, 6.3); c.fill(); } } }, { repeat: true });
  }
  function cobble(base, cols, seed) { return R().canvasTex(512, 512, (c) => { const rnd = seeded(seed); c.fillStyle = base; c.fillRect(0, 0, 512, 512); for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const x = i * 64 + (j % 2) * 32, y = j * 64, col = cols[(rnd() * cols.length) | 0]; for (const ox of [0, i < 0 ? 512 : 0]) { c.fillStyle = col; c.beginPath(); if (c.roundRect) c.roundRect(x + ox + 3, y + 3, 58, 58, 16); else c.rect(x + ox + 3, y + 3, 58, 58); c.fill(); c.fillStyle = 'rgba(255,255,240,0.3)'; c.fillRect(x + ox + 14, y + 6, 36, 4); c.fillStyle = 'rgba(70,45,30,0.10)'; c.fillRect(x + ox + 14, y + 54, 36, 4); } } }, { repeat: true }); }
  function grass(a, light, dark, stripes, flowers, seed) { return R().canvasTex(512, 512, (c) => { const rnd = seeded(seed); c.fillStyle = a; c.fillRect(0, 0, 512, 512); if (stripes) { c.fillStyle = stripes; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if ((i + j) % 2) c.fillRect(i * 256, j * 256, 256, 256); }
      const wrap = (x, y, r, f) => { for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) if (x + ox > -r && x + ox < 512 + r && y + oy > -r && y + oy < 512 + r) f(x + ox, y + oy); };
      for (let k = 0; k < 170; k++) { const r = 5 + rnd() * 13; c.fillStyle = rnd() < 0.5 ? dark : light; wrap(rnd() * 512, rnd() * 512, r, (x, y) => { c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); }); }
      c.lineCap = 'round'; c.lineWidth = 3; for (let k = 0; k < 130; k++) { const x = rnd() * 512, y = 14 + rnd() * 494; c.strokeStyle = rnd() < 0.5 ? dark : light; for (const d of [-5, 0, 5]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + d, y - 9 - rnd() * 4); c.stroke(); } }
      for (let k = 0; k < flowers; k++) { const x = 10 + rnd() * 492, y = 10 + rnd() * 492; c.fillStyle = ['#ffffff', '#ffd9ea', '#fff0a8'][k % 3]; for (let p = 0; p < 5; p++) { const an = p * 1.257; c.beginPath(); c.arc(x + Math.cos(an) * 4.5, y + Math.sin(an) * 4.5, 3.6, 0, 6.3); c.fill(); } c.fillStyle = '#f2b632'; c.beginPath(); c.arc(x, y, 2.6, 0, 6.3); c.fill(); } }, { repeat: true }); }
  const plane = (w, d, tex, rx, rz, y, o) => { tex.repeat.set(rx, rz); const mat = R().toon(Object.assign({ map: tex, rim: 0, sat: 1.22, gain: 0.97, gamma: 1.08 }, o || {})), geo = new T.PlaneGeometry(w, d); if (o && o.clear) { mat.transparent = true; mat.depthWrite = false; mat.polygonOffset = true; mat.polygonOffsetFactor = mat.polygonOffsetUnits = -1; } const m = new T.Mesh(geo, mat); m.rotation.x = -PI / 2; m.position.y = y; m.receiveShadow = true; if (o && o.clear) m.renderOrder = 1; cur.g.add(m); cur.own.push(tex, mat, geo); return m; };
  function gear(c, x, y, r, n, rot, a, b, line) {
    c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.2832, w = 6.2832 / n; for (const [k, q] of [[0, 0.86], [0.1, 1], [0.42, 1], [0.52, 0.86]]) c.lineTo(Math.cos(a0 + w * k) * r * q, Math.sin(a0 + w * k) * r * q); } c.closePath(); c.fillStyle = a; c.fill(); c.lineWidth = r * 0.035; c.strokeStyle = line; c.stroke();
    c.lineWidth = r * 0.07; c.strokeStyle = b; c.beginPath(); c.arc(0, 0, r * 0.7, 0, 6.3); c.stroke(); for (let i = 0; i < 6; i++) { const q = (i / 6) * 6.2832; c.fillStyle = b; c.beginPath(); c.arc(Math.cos(q) * r * 0.44, Math.sin(q) * r * 0.44, r * 0.12, 0, 6.3); c.fill(); } c.fillStyle = b; c.beginPath(); c.arc(0, 0, r * 0.19, 0, 6.3); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(0, 0, r * 0.1, 0, 6.3); c.fill(); c.restore();
  }
  function starP(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * 0.47 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }


  const TH = {
    plaza: { curb: 0xe6d3a6, curb2: 0x3f9db0, rail: 0xdcab3e, bunt: [0xe5352b, 0xffd23f, 0x46a8f0, 0xfff6e0], bush: { g: [0x2c8a3c, 0x3fa64a, 0x74c85a], f: [0xff7fb6, 0xffffff, 0xffd23f] },
      base: () => tiles('#fae6b4', '#f3c083', '#c08f58', '#c08f58', 7), out: () => cobble('#9c6f52', ['#dba982', '#cf9a74', '#e3b892', '#d6a37a'], 3) },
    dome: { curb: 0xf6f1e6, curb2: 0x3f8fe0, rail: 0xffb52e, bunt: [0xe5352b, 0xffffff, 0x3f8fe0, 0xffd23f], pit: true,
      base: () => tiles('#a9daf0', '#94cdea', '#6fa9cc', '#6fa9cc', 11), out: () => tiles('#f4d9a6', '#eecb90', '#c79f63', '#c79f63', 5) },
    orchard: { curb: 0xb98a55, curb2: 0x9a6f42, rail: 0xc99a62, bunt: [0xff7fb6, 0xffffff, 0xffe27a, 0x8fd66a], bush: { g: [0x2b7f35, 0x3a9a3c, 0x62b944], f: [0xff4f7f, 0xff7fb6, 0xffffff] },
      base: () => grass('#a6d676', 'rgba(205,240,150,0.30)', 'rgba(110,175,75,0.28)', 'rgba(255,255,190,0.16)', 26, 14), out: () => grass('#86c25e', 'rgba(170,220,120,0.32)', 'rgba(80,145,60,0.30)', null, 40, 21) },
    camp: { curb: 0xfff4dc, curb2: 0x4f9e48, rail: 0xb9743c, bunt: [0xff6a4a, 0x3fa9e0, 0xffffff, 0xffc93a], bush: { g: [0x2f8f3a, 0x4fb046, 0x8fd650], f: [0xffe27a, 0xffffff, 0xe9d28a], reed: true },
      base: () => grass('#efb47e', 'rgba(255,222,176,0.42)', 'rgba(205,132,82,0.24)', 'rgba(255,235,200,0.20)', 0, 33), out: () => grass('#86cc58', 'rgba(180,236,120,0.36)', 'rgba(70,150,62,0.30)', null, 34, 9) },
  };

  function deco(id, cells, grid) {
    const DW = 46.4, DD = 28.4, P = 42, w = Math.round(DW * P), h = Math.round(DD * P), th = TH[id];
    const tex = R().canvasTex(w, h, (c) => {
      const X = (x) => (x + DW / 2) * P, Z = (z) => (z + DD / 2) * P, u = P, ring = (r, lw, col) => { c.lineWidth = lw * u; c.strokeStyle = col; c.beginPath(); c.arc(X(0), Z(0), r * u, 0, 6.2832); c.stroke(); };
      const band = (r0, r1, n, cols, line, seed) => { const rnd = seeded(seed); ring((r0 + r1) / 2, r1 - r0 + 0.16, line); for (let k = 0; k < n; k++) { const a0 = (k / n) * 6.2832 + 0.008, a1 = ((k + 1) / n) * 6.2832 - 0.008; c.fillStyle = cols[(rnd() * cols.length) | 0]; c.beginPath(); c.arc(X(0), Z(0), (r1 - 0.04) * u, a0, a1); c.arc(X(0), Z(0), (r0 + 0.04) * u, a1, a0, true); c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,240,0.45)'; c.beginPath(); c.arc(X(0), Z(0), (r1 - 0.12) * u, a0, a1); c.stroke(); } };
      const x0 = X(-HX), x1 = X(HX), z0 = Z(-HZ), z1 = Z(HZ), frame = (o, lw, col, dash) => { c.lineWidth = lw * u; c.strokeStyle = col; if (dash) c.setLineDash(dash.map((v) => v * u)); c.strokeRect(x0 + o * u, z0 + o * u, x1 - x0 - 2 * o * u, z1 - z0 - 2 * o * u); c.setLineDash([]); };
      if (id === 'plaza') {
        const s = 0.6875; for (let j = 0; j * s < 26; j++) for (let i = 0; i * s < 44; i++) { const px = i * s, pz = j * s; if (px > 2.7 && px < 41 && pz > 2.7 && pz < 22.6) continue; if ((i + j) % 2) continue; c.fillStyle = '#8cc3cf'; c.fillRect(x0 + px * u + 1, z0 + pz * u + 1, s * u - 2, s * u - 2); c.fillStyle = 'rgba(235,255,255,0.35)'; c.fillRect(x0 + px * u + 2, z0 + pz * u + 2, s * u - 4, 2.5); }
        frame(2.75, 0.34, '#6e4614'); frame(2.75, 0.22, '#dcae45'); frame(2.69, 0.05, 'rgba(255,244,190,0.9)');
        band(7.6, 9.2, 40, ['#efe6d2', '#e6dac2', '#f5eddc'], '#a98a55', 4); band(3.9, 4.3, 24, ['#e3b24a', '#d9a63c'], '#8a6320', 6);
        gear(c, X(0), Z(0), 3.5 * u, 14, 0.2, '#ecc061', '#c98f33', '#8a6320'); for (const [gx, gz, r, n, a] of [[-16.8, -9.3, 1.9, 12, 0.2], [-14.3, -7.4, 1.05, 8, 0.5], [16.8, 9.3, 1.9, 12, 0.2], [14.3, 7.4, 1.05, 8, 0.5], [-16.6, 9.2, 1.5, 10, 0.3], [16.6, -9.2, 1.5, 10, 0.7]]) gear(c, X(gx), Z(gz), r * u, n, a, '#e2b352', '#b98232', '#7a5418');
      } else if (id === 'dome') {
        c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(X(-HX), Z(-HZ), 5 * u, 26 * u); c.fillRect(X(HX - 5), Z(-HZ), 5 * u, 26 * u);
        frame(1.3, 0.3, '#ffffff'); frame(1.75, 0.12, '#ffd23f'); c.fillStyle = '#ffffff'; c.fillRect(X(-0.12), z0 + 1.3 * u, 0.24 * u, (4 - 1.3 + 0) * u); c.fillRect(X(-0.12), z1 - 4 * u, 0.24 * u, 2.7 * u);
        ring(8.4, 0.34, '#ffffff'); ring(7.95, 0.12, '#ffd23f'); c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(X(0), Z(0), 5 * u, 0, 6.3); c.fill(); ring(5, 0.26, '#3f8fe0'); starP(c, X(0), Z(0), 3.9 * u); c.fillStyle = '#ffd95e'; c.fill(); c.lineWidth = 0.18 * u; c.lineJoin = 'round'; c.strokeStyle = '#ffffff'; c.stroke();
        for (const sx of [-1, 1]) { c.lineWidth = 0.24 * u; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(X(sx * (HX - 1.3)), Z(0), 5 * u, sx > 0 ? PI / 2 : -PI / 2, sx > 0 ? PI * 1.5 : PI / 2); c.stroke(); }
        for (const [px, pz] of [[-15, -9], [15, 9], [-15, 9], [15, -9]]) { starP(c, X(px), Z(pz), 1.0 * u); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fill(); }
      } else if (id === 'orchard') {
        const dirt = (path, lw) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = '#b98a58'; c.lineWidth = (lw + 0.3) * u; path(); c.stroke(); c.strokeStyle = '#dcb67e'; c.lineWidth = lw * u; path(); c.stroke(); c.strokeStyle = 'rgba(255,240,200,0.35)'; c.lineWidth = lw * 0.45 * u; path(); c.stroke(); };
        dirt(() => { c.beginPath(); c.arc(X(0), Z(0), 8.3 * u, 0, 6.2832); }, 1.5); for (const sx of [-1, 1]) dirt(() => { c.beginPath(); c.moveTo(X(sx * 9), Z(0)); c.quadraticCurveTo(X(sx * 14), Z(-sx * 1.6), X(sx * 21.6), Z(0)); }, 1.5);
        const rnd = seeded(8); c.fillStyle = 'rgba(140,100,60,0.45)'; for (let k = 0; k < 70; k++) { const a = rnd() * 6.283, r = 7.7 + rnd() * 1.2; c.beginPath(); c.arc(X(Math.cos(a) * r), Z(Math.sin(a) * r), (0.05 + rnd() * 0.09) * u, 0, 6.3); c.fill(); }
        c.fillStyle = 'rgba(255,255,230,0.30)'; c.beginPath(); c.arc(X(0), Z(0), 4.4 * u, 0, 6.3); c.fill(); for (let k = 0; k < 30; k++) { const a = (k / 30) * 6.283; c.fillStyle = ['#ff8fbf', '#ffffff', '#ffe27a'][k % 3]; for (let p = 0; p < 5; p++) { const b = p * 1.257; c.beginPath(); c.arc(X(Math.cos(a) * 4.4) + Math.cos(b) * 0.13 * u, Z(Math.sin(a) * 4.4) + Math.sin(b) * 0.13 * u, 0.12 * u, 0, 6.3); c.fill(); } }
        c.save(); c.translate(X(0), Z(0.2)); c.scale(u, u); c.beginPath(); c.moveTo(0, 2.6); c.bezierCurveTo(-3.6, 0.4, -2.6, -2.2, 0, -1.5); c.bezierCurveTo(2.6, -2.2, 3.6, 0.4, 0, 2.6); c.fillStyle = 'rgba(255,120,150,0.55)'; c.fill(); c.lineWidth = 0.14; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.stroke(); c.fillStyle = 'rgba(255,244,190,0.95)'; for (const [a, b] of [[-1.2, -0.5], [0, -0.7], [1.2, -0.5], [-0.7, 0.4], [0.7, 0.4], [0, 1.3]]) { c.beginPath(); c.ellipse(a, b, 0.11, 0.18, 0, 0, 6.3); c.fill(); } c.fillStyle = 'rgba(90,170,70,0.85)'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.ellipse(k * 0.5, -1.75 + Math.abs(k) * 0.1, 0.22, 0.6, k * 0.5, 0, 6.3); c.fill(); } c.restore();
      } else {
        frame(1.3, 0.22, 'rgba(255,255,255,0.92)'); frame(1.9, 0.14, '#ffffff', [1.1, 0.7]); { const rnd = seeded(19); for (let k = 0; k < 26; k++) { const a = rnd() * 6.283, x = Math.cos(a) * (12 + rnd() * 8), z = Math.sin(a) * (10 + rnd() * 3); for (let p = 0; p < 5; p++) { c.fillStyle = p % 2 ? 'rgba(122,196,84,0.9)' : 'rgba(98,176,72,0.9)'; c.beginPath(); c.arc(X(x + (rnd() - 0.5) * 1.5), Z(z + (rnd() - 0.5) * 1.0), (0.35 + rnd() * 0.5) * u, 0, 6.3); c.fill(); } } } band(7.8, 8.8, 36, ['#ffffff', '#59b04f'], '#3b7a38', 12);
        c.fillStyle = '#8ed3ea'; c.beginPath(); c.arc(X(0), Z(0), 4.6 * u, 0, 6.3); c.fill(); ring(4.6, 0.26, '#ffffff'); starP(c, X(0), Z(0), 3.5 * u); c.fillStyle = '#ffd95e'; c.fill(); c.lineWidth = 0.16 * u; c.lineJoin = 'round'; c.strokeStyle = '#8a7a2c'; c.stroke();
        c.fillStyle = 'rgba(150,115,65,0.35)'; for (const z of [-10.6, 10.6]) for (let x = -19; x < 19; x += 1.5) [-0.3, 0.3].forEach((o, i) => { c.beginPath(); c.ellipse(X(x + i * 0.7), Z(z + o), 0.32 * u, 0.17 * u, 0, 0, 6.3); c.fill(); });
        c.fillStyle = '#ffffff'; for (const [x, s] of [[-12, 1], [12, -1]]) for (let k = 0; k < 3; k++) { const q = x + s * k * 0.9; c.beginPath(); c.moveTo(X(q), Z(-0.9)); c.lineTo(X(q + s * 0.8), Z(0)); c.lineTo(X(q), Z(0.9)); c.lineTo(X(q + s * 0.4), Z(0.9)); c.lineTo(X(q + s * 1.2), Z(0)); c.lineTo(X(q + s * 0.4), Z(-0.9)); c.closePath(); c.fill(); }
      }

      for (const [x, z, k] of cells) { const r = (k === 2 ? 0.95 : 0.85) * u, g = c.createRadialGradient(X(x), Z(z), r * 0.35, X(x), Z(z), r); g.addColorStop(0, k === 2 && th.bush ? 'rgba(40,85,35,0.5)' : 'rgba(60,35,25,0.45)'); g.addColorStop(1, 'rgba(60,35,25,0)'); c.fillStyle = g; c.fillRect(X(x) - r, Z(z) - r, 2 * r, 2 * r); }

      for (const [ax, az, bx, bz, rx, rz, rw, rh] of [[0, z0, 0, z0 + 1.3 * u, x0, z0, x1 - x0, 1.3 * u], [x0, 0, x0 + 0.9 * u, 0, x0, z0, 0.9 * u, z1 - z0], [x1, 0, x1 - 0.9 * u, 0, x1 - 0.9 * u, z0, 0.9 * u, z1 - z0]]) { const g = c.createLinearGradient(ax, az, bx, bz); g.addColorStop(0, 'rgba(70,40,35,0.28)'); g.addColorStop(1, 'rgba(70,40,35,0)'); c.fillStyle = g; c.fillRect(rx, rz, rw, rh); }
    });
    plane(DW, DD, tex, 1, 1, 0.006, { clear: true });
  }


  function bushes(id, B) {
    if (!B.length) return null; const g0 = geos(), th = TH[id], L = [], put = (g, hex, dark) => { for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); L.push(paint(g.index ? g.toNonIndexed() : g, hex, dark)); }, rnd = seeded(77);
    const at = (g, x, y, z, sx, sy, sz, ry) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(tM.compose(tP.set(x, y, z), tQ.setFromEuler(tE.set(0, ry || 0, 0)), tS.set(sx, sy == null ? sx : sy, sz == null ? sx : sz))); return q; };
    if (th.pit) { const ball = new T.SphereGeometry(1, 8, 6), COL = [0xff5a5a, 0xffd23f, 0x4fb3ff, 0x7ddc6a, 0xff8fc6, 0xffffff];
      for (const [x, z] of B) { for (let k = 0; k < 12; k++) { const r = 0.27 + rnd() * 0.06, hi = k > 8; put(at(ball, x + (rnd() - 0.5) * 0.72, hi ? 0.78 + rnd() * 0.22 : 0.26 + rnd() * 0.4, z + (rnd() - 0.5) * 0.72, r), COL[(rnd() * 6) | 0], 0.25); } }
      for (const [x, z] of B) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!B.some((b) => b[0] === x + dx && b[1] === z + dz)) put(at(g0.box, x + dx * 0.5, 0.16, z + dz * 0.5, dx ? 0.16 : 1.12, 0.32, dz ? 0.16 : 1.12), (Math.round(x) + Math.round(z)) & 1 ? 0xff6a5e : 0xfff6e6, 0.15);
    } else {
      const leaf = new T.BufferGeometry(); leaf.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 0.5, 0.5, 0.12, 0, 1, 0, 0, 0, 0, 0, 1, 0, -0.5, 0.5, 0.12]), 3)); leaf.computeVertexNormals();
      const V = new T.Vector3(), UP = new T.Vector3(0, 1, 0), D = new T.Vector3();
      const tuft = (x, y, z, r, hexes, n) => { put(at(g0.ico, x, y, z, r, r * 0.92, r, rnd() * 6), hexes[0], 0.35); for (let k = 0; k < n; k++) { const a = rnd() * 6.283, e = 0.05 + rnd() * 1.45, ce = Math.cos(e); D.set(Math.cos(a) * ce, Math.sin(e), Math.sin(a) * ce); const q = leaf.clone(), s = 0.24 + rnd() * 0.14; V.copy(D).addScaledVector(UP, 0.55).normalize(); q.applyMatrix4(tM.compose(tP.set(x + D.x * r * 0.93, y + D.y * r * 0.86, z + D.z * r * 0.93), tQ.setFromUnitVectors(UP, V), tS.set(s, s * 1.25, s))); const N = q.attributes.normal; for (let i = 0; i < 6; i++) N.setXYZ(i, D.x, D.y, D.z); put(q, hexes[1 + (rnd() < 0.35 + D.y * 0.4 ? 1 : 0)], 0.1); } };
      B.forEach(([x, z], i) => {
        if (th.bush.reed) { put(at(g0.ico, x, 0.18, z, 0.52, 0.3, 0.52), th.bush.g[0], 0.3); for (let k = 0; k < 18; k++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 0.5, hgt = 1.0 + rnd() * 0.65, q = new T.ConeGeometry(0.1, hgt, 3); q.translate(0, hgt / 2, 0); q.rotateX((rnd() - 0.3) * 0.3); q.rotateY(a); put(at(q, x + Math.cos(a) * d, 0.05, z + Math.sin(a) * d, 1), th.bush.g[(rnd() * 3) | 0], 0.45); if (k % 5 === 0) put(at(g0.oct, x + Math.cos(a) * d * 1.1, hgt + 0.02, z + Math.sin(a) * d * 1.1, 0.085, 0.2), 0xd6a04e, 0.1); } }
        else { tuft(x, 0.5, z, 0.62, th.bush.g, 24); tuft(x + (rnd() - 0.5) * 0.25, 0.95, z + (rnd() - 0.5) * 0.25, 0.42, th.bush.g, 16); }
        if (!th.bush.reed) for (let k = 0; k < 4; k++) { const a = rnd() * 6.283, y = 0.7 + rnd() * 0.6, r = y > 1.05 ? 0.38 : 0.62; put(at(g0.oct, x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.14), th.bush.f[(i + k) % 3], 0.1); }
      });
    }
    const geo = T.BufferGeometryUtils.mergeGeometries(L, false); L.forEach((g) => g.dispose()); geo.computeBoundingSphere(); const mat = R().toon({ color: 0xffffff, rim: th.pit ? 0.3 : 0.06, sat: 1.2, spec: th.pit ? 0.4 : 0, side: th.pit ? T.FrontSide : T.DoubleSide }); mat.vertexColors = true; mat.transparent = true;
    const m = new T.Mesh(geo, mat); m.castShadow = true; m.renderOrder = 2; cur.g.add(m); cur.own.push(geo, mat); return mat;
  }


  function blocks(id, X3) {
    const M = TG.M, two = [], one = [], used = new Set(), key = (a) => a[0] + ',' + a[1]; const has = new Set(X3.map(key));
    for (const p of X3) { if (used.has(key(p))) continue; const q = [p[0], p[1] + 1]; if (has.has(key(q)) && !used.has(key(q))) { used.add(key(q)); two.push([p[0], p[1] + 0.5]); } else one.push(p); used.add(key(p)); }
    const face = (l) => l.map(([x, z]) => [x, z, x > 0 ? PI : 0]);
    const A = one.filter(([x, z]) => Math.abs(Math.round(x * 3 + z * 5)) % 2 === 0), Bq = one.filter((p) => A.indexOf(p) < 0), sp = (l) => l.map(([x, z], i) => [x, z, i * 1.3]), q4 = (l) => l.map(([x, z], i) => [x, z, (i % 4) * PI / 2]);

    if (id === 'dome') { inst(fit('d2', M.dome.vault, 1.2, 1.95, 2.2, PI / 2), face(two)); inst(fit('d1', M.dome.ball, 1.34, 1.5, 1.34, 0), sp(A)); inst(fit('d3', M.dome2.cone || M.dome.ball, 1.26, 1.9, 1.26, 0), q4(Bq)); }
    else if (id === 'orchard') { inst(fit('o1', M.orchard.basket, 1.28, 1.6, 1.28, 0), sp(A).concat(two.map(([x, z], i) => [x, z + 0.5, i]))); inst(fit('o3', M.orchard.tree, 1.4, 2.35, 1.4, 0), sp(Bq).concat(two.map(([x, z], i) => [x, z - 0.5, i + 1]))); }
    else if (id === 'camp') { inst(fit('c2', M.camp.sand, 1.24, 1.6, 2.2, PI / 2, () => R().toon({ map: M.camp.sand.mat.map || null, color: 0xfff2d0, sat: 1.1 })), face(two)); inst(fit('c1', M.camp.tire, 1.22, 1.9, 1.22, 0), sp(A));
      const g = geos(); Bq.forEach(([x, z], i) => { const c1 = [0xff7a3c, 0x3fa9e0][i % 2]; add(c1, g.cyl, x, 0.8, z, 0, 0.6, 1.6, 0.6); for (const y of [0.12, 0.8, 1.48]) add(0xffffff, g.cyl, x, y, z, 0, 0.64, 0.17, 0.64); add(0xffe27a, g.cyl, x, 1.62, z, 0, 0.42, 0.06, 0.42); }); }
    else { inst(fit('p2', M.speaker, 1.24, 2.2, 2.2, PI / 2), face(two)); inst(fit('p1', M.crate, 1.18, 1.3, 1.18, 0), q4(A)); inst(fit('p3', M.crate, 0.84, 0.9, 0.84, 0), A.map(([x, z], i) => [x, z, 0.5 + i, 1, 1.28])); inst(M.planter ? fit('p4', M.planter, 1.26, 2.1, 1.26, 0) : fit('p1', M.crate, 1.18, 1.3, 1.18, 0), q4(Bq)); }
  }


  function inner(id, cells) {
    const g = geos(), rnd = seeded(41), P = []; for (let k = 0; k < 190 && P.length < 46; k++) { const side = rnd() < 0.62, u = rnd() * 1.5 + 0.45, x = side ? (rnd() * 2 - 1) * (HX - 1) : (rnd() < 0.5 ? -1 : 1) * (HX - u), z = side ? (rnd() < 0.5 ? -1 : 1) * (HZ - u) : (rnd() * 2 - 1) * (HZ - 1); if (cells.some((c) => Math.hypot(c[0] - x, c[1] - z) < 1.7) || P.some((c) => Math.hypot(c[0] - x, c[1] - z) < 1.5)) continue; P.push([x, z]); }
    const flower = (x, z, col, h) => { add(0x4c9c3e, g.tri, x, h / 2, z, 0, 0.05, h, 0.05); for (let p = 0; p < 5; p++) add(col, g.oct, x + Math.cos(p * 1.257) * 0.13, h, z + Math.sin(p * 1.257) * 0.13, 0, 0.1, 0.06, 0.1); add(0xf2b632, g.oct, x, h + 0.04, z, 0, 0.07); };
    const tuft = (x, z, c) => { for (let p = 0; p < 6; p++) { const a = p * 1.05 + x; add(c[p % 2], g.tri, x + Math.cos(a) * 0.17, 0.2, z + Math.sin(a) * 0.17, a, 0.08, 0.4 + (p % 3) * 0.08, 0.08, Math.sin(a) * 0.3, -Math.cos(a) * 0.3); } };
    P.forEach(([x, z], i) => { const k = i % 3;
      if (id === 'plaza') { if (k) { for (let p = 0; p < 3; p++) flower(x + Math.cos(p * 2.1 + i) * 0.34, z + Math.sin(p * 2.1 + i) * 0.34, [0xff7fb6, 0xffffff, 0xffd23f][(p + i) % 3], 0.3 + p * 0.06); tuft(x, z, [0x3fa64a, 0x74c85a]); } else { add(0xd99b34, g.cyl, x, 0.06, z, 0, 0.5, 0.12, 0.5); add(0xffdc7a, g.cyl, x, 0.12, z, 0, 0.36, 0.08, 0.36); add(0x8a5a1c, g.cyl, x, 0.16, z, 0, 0.12, 0.06, 0.12); } }
      else if (id === 'dome') { if (k === 0) { add(0xff8a3c, g.cone, x, 0.24, z, 0, 0.2, 0.46, 0.2); add(0xffffff, g.box, x, 0.03, z, 0.4, 0.5, 0.06, 0.5); } else if (k === 1) { add([0xff6a8e, 0xffd23f, 0x7ddc6a][(i / 3 | 0) % 3], g.cyl, x, 0.05, z, 0, 0.62, 0.1, 0.62); add(0xffffff, g.cyl, x, 0.09, z, 0, 0.4, 0.06, 0.4); } else add([0xff5a5a, 0xffd23f, 0x8a6cff][(i / 3 | 0) % 3], g.ico, x, 0.24, z, 0, 0.24); }
      else if (id === 'orchard') { tuft(x, z, [0x2f8c36, 0x74c848]); if (k) flower(x + 0.3, z + 0.1, [0xff6fa8, 0xffffff, 0xffe27a][i % 3], 0.34); else { add(0xf23c55, g.cone, x + 0.32, 0.17, z, 0, 0.16, 0.32, 0.16, PI, 0); add(0x3f9a3a, g.cone, x + 0.32, 0.35, z, 0, 0.17, 0.08, 0.17); } }
      else { if (k === 0) { add(0xffffff, g.cyl, x, 0.3, z, 0, 0.035, 0.6, 0.035); add([0xff5f4a, 0x3fa9e0, 0xffc93a][(i / 3 | 0) % 3], g.box, x + 0.19, 0.48, z, 0, 0.36, 0.22, 0.03); } else tuft(x, z, [0x3f9a3a, 0x86c94a]); if (k === 1) add(0xd9d2c4, g.ico, x + 0.4, 0.1, z, 0, 0.22, 0.15, 0.18); } });
  }


  function border(id) {
    const g = geos(), th = TH[id], e = 0.42; let i = 0;
    for (let x = -HX - 0.4; x < HX + 0.4; x += 1.6) for (const s of [-1, 1]) add(i++ % 4 < 2 ? th.curb : th.curb2, g.box, Math.min(x + 0.8, HX), 0.17, s * (HZ + e), 0, 1.56, 0.34, 0.72);
    for (let z = -HZ - 0.4; z < HZ + 0.4; z += 1.6) for (const s of [-1, 1]) add(i++ % 4 < 2 ? th.curb : th.curb2, g.box, s * (HX + e), 0.17, Math.min(z + 0.8, HZ), 0, 0.72, 0.34, 1.56);
    const F = 1.25, post = (x, z, h) => { add(th.rail, g.cyl, x, h / 2, z, 0, 0.15, h, 0.15); add(id === 'dome' ? 0xffffff : th.rail, g.sph, x, h + 0.08, z, 0, 0.2); };
    for (let x = -HX - F; x <= HX + F + 0.01; x += (2 * HX + 2 * F) / 15) post(x, -HZ - F, 1.05); for (let z = -HZ - F; z <= HZ + F + 0.01; z += (2 * HZ + 2 * F) / 9) for (const s of [-1, 1]) post(s * (HX + F), z, 0.95);
    for (const y of [0.42, 0.82]) { add(th.rail, g.box, 0, y, -HZ - F, 0, 2 * HX + 2 * F, 0.13, 0.12); for (const s of [-1, 1]) add(th.rail, g.box, s * (HX + F), y, 0, 0, 0.12, 0.13, 2 * HZ + 2 * F); }

    const Z0 = -HZ - 3.7, N = 4, W = 13; for (let k = 0; k <= N; k++) { const x = -26 + k * W; add(th.rail, g.cyl, x, 2.3, Z0, 0, 0.13, 4.6, 0.13); add(th.bunt[k % 4], g.sph, x, 4.7, Z0, 0, 0.3); if (k === N) break;
      for (let j = 0; j < 11; j++) { const t = (j + 0.5) / 11, y = 4.45 - Math.sin(t * PI) * 1.15; add(th.bunt[(j + k) % 4], g.tri, x + t * W, y - 0.36, Z0, 0, 0.42, 0.72, 0.08, PI, 0); add(0xffffff, g.box, x + t * W, y, Z0, 0, W / 11 + 0.05, 0.05, 0.05, 0, -Math.cos(t * PI) * 0.27); } }
  }

  function around(id) {
    const g = geos(), M = TG.M, rnd = seeded(61), far = (src, list, o) => inst(src, list, Object.assign({ shadow: false }, o));
    if (id === 'plaza') {
      far(M.house, [[-29, -22.5, 0.25, 0.82], [-11, -23, 0.1, 0.8], [11.5, -23, -0.1, 0.8], [29, -22.5, -0.25, 0.82]], { line: 0, shadow: false }); far(M.shop, [[-20, -23, 0.12, 0.86], [20, -23, -0.12, 0.86]], { line: 0, shadow: false }); far(M.tower, [[0, -23, 0, 0.95]], { line: 0, shadow: false });
      far(M.lamp, [[-24.6, -15.4, 0, 0.66], [-8.6, -18.3, 0, 0.7], [8.6, -18.3, 0, 0.7], [24.6, -15.4, 0, 0.66], [-25, 9, 0.7, 0.62], [25, 9, -0.7, 0.62], [-25, -9.4, 0.7, 0.62], [25, -9.4, -0.7, 0.62]]); far(M.crate, [[-15.6, -18.4, 0.3], [-14.2, -18.2, 1.0, 0.8], [15.4, -18.4, 0.6], [25.2, 5.6, 0.4, 0.9], [-25.2, 5.6, 0.9, 0.9]]); far(M.speaker, [[-4.6, -18.2, 0.2, 1.05], [4.6, -18.2, -0.2, 1.05]]);
      if (M.planter) far(M.planter, [[-18.6, -18.2, 0], [18.6, -18.2, 1], [-25, -4.6, 2, 0.8], [25, -4.6, 0, 0.8], [-25, 1, 1, 0.8], [25, 1, 2, 0.8], [-18, 14.9, 0, 0.5], [-6, 14.9, 1, 0.5], [6, 14.9, 2, 0.5], [18, 14.9, 0, 0.5]]);
    } else if (id === 'dome') {
      const D = M.dome2; far(D.stand, [[-24.5, -20, 0.12], [-12.4, -20.4, 0], [12.4, -20.4, 0], [24.5, -20, -0.12]], { line: 0 }); far(D.board, [[0, -18.6, 0, 1.15]]); far(D.podium, [[0, -26, 0, 0.7]], { shadow: false });
      far(D.flag, [[-6.2, -17.8, 0], [6.2, -17.8, 0], [-18.6, -17.6, 0], [18.6, -17.6, 0], [-25, 8.6, 0, 0.8], [24.6, 8.6, 0, 0.8]]); far(D.tramp, [[-25.2, -9.6, 0], [25.2, -9.6, 0], [-25.4, 4.4, 0], [25.4, 4.4, 0]]);
      far(D.cone, [[-24.6, -6.4, 0.2, 0.75], [24.6, -6.4, 0.5, 0.75], [-24.6, 1.6, 0.8, 0.75], [24.6, 1.6, 0.3, 0.75], [-12, 14.8, 0.3, 0.65], [0, 14.8, 0.9, 0.65], [12, 14.8, 0.5, 0.65]]); far(M.dome.ball, [[-25.4, 11, 0, 0.75], [25.4, 11, 1, 0.75], [-3.8, -17.9, 0.4, 0.8], [3.8, -17.9, 2, 0.8]]);
      const pc = [0xff6a5e, 0xffffff, 0x5ab2f2, 0xffd95e]; for (let k = 0; k < 24; k++) add(pc[k % 4], g.box, -34.5 + k * 3, 2.1, -29.6, 0, 2.96, 4.2, 0.5);
    } else if (id === 'orchard') {
      const O = M.orchard; far(O.tree, [[-27, -18.6, 0, 1.45], [-20.4, -20.8, 1, 1.55], [-13.2, -19, 2, 1.3], [-6.8, -21.6, 3, 1.5], [7.4, -21.4, 1.4, 1.5], [13.6, -19, 2.4, 1.3], [20.6, -20.8, 0.6, 1.55], [27, -18.6, 3.1, 1.45], [-26, 9.4, 1, 0.95], [26, 9.4, 2, 0.95]], { line: 0 }); far(O.cart, [[0, -19.8, 0, 0.72]]); far(O.basket, [[-4.4, -17.7, 0], [4.4, -17.7, 1], [-17, -17.6, 2], [17, -17.6, 0], [-25, -9.4, 1, 0.9], [25, -9.4, 2, 0.9], [-25, 5.4, 0, 0.8], [25, 5.4, 0, 0.8]], { line: 0 });
      for (const [x, z, r, h, col] of [[-30, -33, 15, 6, 0x6fae52], [-8, -36, 17, 7, 0x86c25e], [14, -35, 16, 6.4, 0x7ab857], [36, -32, 14, 5.6, 0x6fae52]]) add(col, g.sph, x, -0.6, z, 0, r, h, r * 0.6);
      for (let k = 0; k < 34; k++) { const s = k % 2 ? 1 : -1, x = k < 14 ? s * (23.9 + rnd() * 2.4) : -21 + ((k - 14) / 20) * 43, z = k < 14 ? -11.5 + rnd() * 23 : 14.6 + rnd() * 1.4, col = [0xff7fb6, 0xffffff, 0xffe27a, 0xff5f86][k % 4]; add(0x5aa24a, g.cyl, x, 0.25, z, 0, 0.04, 0.5, 0.04); for (let p = 0; p < 5; p++) add(col, g.oct, x + Math.cos(p * 1.257) * 0.16, 0.55, z + Math.sin(p * 1.257) * 0.16, 0, 0.12, 0.08, 0.12); add(0xf2b632, g.oct, x, 0.6, z, 0, 0.09); }
    } else {
      const K = M.camp; far(K.tower, [[0, -21, 0, 0.8]]); far(K.sand, [[-5.6, -17.8, 0], [5.6, -17.8, 2], [-25.2, 5.4, 0], [25.2, 5.4, 2]], { line: 0, shadow: false }); far(K.tire, [[-17.4, -18, 0], [17.4, -18, 1], [-25.4, 10, 0, 0.8], [25.4, 10, 0, 0.8]], { line: 0, shadow: false }); far(K.hurdle, [[-10.5, -17.9, 0], [10.5, -17.9, 0], [-14.2, -18, 0.1], [14.2, -18, -0.1]], { line: 0, shadow: false });
      const tent = (x, z, col, c2) => { const s = 3.1; add(col, new T.CylinderGeometry(s, s, 5, 3, 1), x, s / 2, z, 0, 0.86, 1, 1, PI / 2, 0); add(c2, new T.CylinderGeometry(s, s, 0.24, 3, 1), x, s / 2, z + 2.5, 0, 0.92, 1, 1.06, PI / 2, 0); add(0x5a4a34, new T.CylinderGeometry(s, s, 0.1, 3, 1), x, s * 0.36, z + 2.64, 0, 0.42, 1, 0.72, PI / 2, 0); };
      tent(-23.5, -22, 0x3fa9e0, 0xffffff); tent(-13, -23, 0xffc93a, 0xffffff); tent(13, -23, 0xff6a4a, 0xffffff); tent(23.5, -22, 0x4fb046, 0xffffff);
      for (const [x, z, c1] of [[-20.6, -17.8, 0x3fa9e0], [20.6, -17.8, 0xff7a3c], [-25, -5.6, 0xffc93a], [25, -5.6, 0x4fb046], [-25, 1.6, 0xff7a3c], [25, 1.6, 0x3fa9e0]]) { add(c1, g.cyl, x, 0.62, z, 0, 0.56, 1.24, 0.56); for (const y of [0.3, 0.95]) add(0xffffff, g.cyl, x, y, z, 0, 0.585, 0.12, 0.585); }
      for (let x = -20; x <= 20; x += 4) add(0x55555f, g.tire, x, 0.16, 14.7, 0, 1, 1, 1, PI / 2, 0);
    }
  }
  function crowd(id, C0) {
    const N = ['10_fan1', '11_fan2', '12_fan3', '13_fan4', '17_fan8'], rows = N.map(() => []); let k = 0;
    for (let x = -20.5; x <= 20.6; x += 2.9, k++) rows[k % 5].push([x + ((k * 37) % 7) * 0.06, -15.45 - ((k * 13) % 3) * 0.28, ((k * 7) % 5 - 2) * 0.08, 0.95 + ((k * 5) % 4) * 0.05]);
    N.forEach((f, i) => fest(f, 1.95).then((s) => { if (s && cur === C0) inst(s, rows[i], { bob: 0.2, line: 0, shadow: false }); }));
  }


  C.build = function (parent, id, map, grid) {
    C.dispose(); if (!TH[id] || !ready(id)) id = 'plaza'; const g = new T.Group(); parent.add(g); cur = { g, L: [], own: [], id }; const c0 = cur;
    const X3 = [], B = [], all = []; for (let r = 0; r < map.H; r++) for (let c = 0; c < map.W; c++) { const k = grid[r * map.W + c]; if (!k || k === 4) continue; const p = [c - map.HX + 0.5, r - map.HZ + 0.5]; if (k === 3) X3.push(p); else if (k === 2) B.push(p); all.push([p[0], p[1], k]); }
    const th = TH[id]; plane(150, 110, th.out(), 150 / 7, 110 / 7, -0.02); plane(2 * HX, 2 * HZ, th.base(), 2 * HX / 11, 2 * HZ / 11, 0); deco(id, all, grid);
    blocks(id, X3); inner(id, all); border(id); around(id); flush(0.8); const bushMat = bushes(id, B); crowd(id, c0);
    return { id, group: g, bushMat };
  };
})();
