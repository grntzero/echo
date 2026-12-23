







(function () {
  'use strict';
  const TG = window.TG, T = THREE;
  const L = (TG.LOOT = { PIECE_MAX: 24, PET_MAX: 6, BIG: 5, HUGE: 25, DUR: 4, REAL: 5, VAC: 0.6, MAG: 4.2, POSE: 1.5, list: [], mesh: null, got: 0, total: 0, gotV: {}, petGot: 0, petTotal: 0, petCol: null });

  L.pieces = function (obj, max) {
    const MAXP = max || L.PIECE_MAX;
    const small = {}, big = {}, huge = {}; let n = 0;
    for (let g = 1; g <= 6; g++) { small[g] = Math.max(0, (obj && obj[g]) | 0); big[g] = 0; huge[g] = 0; n += small[g]; }
    let guard = 0;
    while (n > MAXP && guard++ < 999) {
      let best = 0; for (let g = 1; g <= 6; g++) if (small[g] >= L.BIG && (!best || small[g] > small[best])) best = g;
      if (best) { small[best] -= L.BIG; big[best] += 1; n -= L.BIG - 1; continue; }
      for (let g = 1; g <= 6; g++) if (big[g] >= 5 && (!best || big[g] > big[best])) best = g;
      if (best) { big[best] -= 5; huge[best] += 1; n -= 4; continue; }
      break;
    }
    const out = [];
    for (let g = 6; g >= 1; g--) { for (let i = 0; i < huge[g]; i++) out.push({ g, v: L.HUGE }); for (let i = 0; i < big[g]; i++) out.push({ g, v: L.BIG }); }
    for (let g = 6; g >= 1; g--) for (let i = 0; i < small[g]; i++) out.push({ g, v: 1 });
    return out;
  };
  L.sum = function (obj) { let n = 0; for (let g = 1; g <= 6; g++) n += Math.max(0, (obj && obj[g]) | 0); return n; };

  L.fromPayout = function (r) {
    const o = {}; if (!r) return o;
    const add = (x) => { if (x) for (const k of Object.keys(x)) { const g = k | 0; if (g >= 1 && g <= 6) o[g] = (o[g] || 0) + (x[k] | 0); } };
    add(r.run); add(r.box); add(r.first); if (r.crumb) o[1] = (o[1] || 0) + r.crumb;
    return o;
  };
  L.magR = function () { let k = 1; try { if (TG.PET && TG.PET.magnet) k = +TG.PET.magnet() || 1; } catch (e) { k = 1; } return L.MAG * k; };


  function gearShape(teeth, R, r, hole) {
    const s = new T.Shape(), n = teeth * 4, step = (Math.PI * 2) / n;
    for (let i = 0; i <= n; i++) { const k = i % 4, rad = k === 0 || k === 3 ? r : R, a = (i + (k === 1 ? 0.15 : k === 2 ? -0.15 : 0)) * step; const x = TG.dm.cos(a) * rad, y = TG.dm.sin(a) * rad; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
    const h = new T.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h); return s;
  }
  function ensure() {
    if (L.mesh || !TG.R || !TG.R.scene) return !!L.mesh;
    const g = new T.ExtrudeGeometry(gearShape(8, 0.36, 0.27, 0.1), { depth: 0.12, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -0.06); g.rotateX(-Math.PI / 2); g.computeVertexNormals();
    const m = TG.R.toon({ color: 0xffffff, sat: 1.25, rim: 0.9, spec: 0.9, emissive: 0x3a2a00, ei: 0.25 });
    L.mesh = new T.InstancedMesh(g, m, 30); L.mesh.count = 0; L.mesh.frustumCulled = false; L.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    L.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(30 * 3), 3); L.mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    TG.R.scene.add(L.mesh); try { TG.R.addOutline(L.mesh, 0.9); } catch (e) {   }
    return true;
  }
  const col = new T.Color(), tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpP = new T.Vector3(), tmpS = new T.Vector3();

  L.spawn = function (obj, bx, bz, pet) {
    L.clear(); ensure();
    const pps = pet && pet.obj ? L.pieces(pet.obj, L.PET_MAX) : [];
    const ps = L.pieces(obj, L.PIECE_MAX - pps.length), bxm = (TG.AR && TG.AR.bx) || 17, bzm = (TG.AR && TG.AR.bz) || 11;
    L.petTotal = pps.length ? L.sum(pet.obj) : 0; L.petGot = 0; L.petCol = pps.length ? (pet.col || '#5ff2c8') : null;
    L.total = L.sum(obj) + L.petTotal; L.got = 0; L.gotV = {};
    ps.forEach((q, i) => {
      const a = (i / Math.max(1, ps.length)) * 6.283 + Math.random() * 0.5, sp = 3.2 + Math.random() * 4.2;
      L.list.push({ g: q.g, v: q.v, x: TG.clamp(bx, -bxm, bxm), z: TG.clamp(bz, -bzm, bzm), y: 1.6, px: bx, pz: bz, py: 1.6, vx: TG.dm.cos(a) * sp, vz: TG.dm.sin(a) * sp, vy: 6 + Math.random() * 4, t: -i * 0.012, mag: false, ph: Math.random() * 6.28 });
    });
    pps.forEach((q, i) => {
      const a = (i / pps.length) * 6.283 + Math.random() * 0.4, sp = 1.6 + Math.random() * 1.6, x = TG.clamp(pet.x, -bxm, bxm), z = TG.clamp(pet.z, -bzm, bzm), y = pet.y || 2.4;
      L.list.push({ g: q.g, v: q.v, pet: 1, x, z, y, px: x, pz: z, py: y, vx: TG.dm.cos(a) * sp, vz: TG.dm.sin(a) * sp, vy: 3 + Math.random() * 2, t: -0.35 - i * 0.05, mag: false, ph: Math.random() * 6.28 });
    });
    return ps.length + pps.length;
  };
  L.clear = function () { L.list.length = 0; L.got = 0; L.total = 0; L.gotV = {}; L.petGot = 0; L.petTotal = 0; L.petCol = null; if (L.mesh) { L.mesh.count = 0; if (L.mesh.userData.outline) L.mesh.userData.outline.count = 0; } };
  L.left = function () { return L.list.length; };

  L.sim = function (dt, px, pz, vac) {
    const got = [], magR = L.magR(), bxm = (TG.AR && TG.AR.bx) || 17, bzm = (TG.AR && TG.AR.bz) || 11;
    for (let i = 0; i < L.list.length; i++) {
      const n = L.list[i]; n.px = n.x; n.pz = n.z; n.py = n.y; n.t += dt;
      if (n.t < 0) continue;
      const dx = px - n.x, dz = pz - n.z, d = TG.dm.hypot(dx, dz);
      if (!n.mag && ((n.t > 0.45 && d < magR) || (vac && n.t > 0.05))) { n.mag = true; n.magT = 0; n.vac = !!vac; }
      if (n.mag) {
        n.magT += dt; const acc = (n.vac ? 70 : 40) + n.magT * 30;
        n.vx += (dx / (d || 1)) * acc * dt; n.vz += (dz / (d || 1)) * acc * dt; n.vy += (1.1 - n.y) * 20 * dt;
        n.vx *= TG.dm.exp(-3 * dt); n.vz *= TG.dm.exp(-3 * dt); n.vy *= TG.dm.exp(-4 * dt);
        if (d < 0.8 || n.magT > (n.vac ? L.VAC : 2.5)) { got.push(n); L.got += n.v; if (n.pet) L.petGot += n.v; L.gotV[n.g] = (L.gotV[n.g] || 0) + n.v; L.list.splice(i, 1); i--; continue; }
      } else {
        n.vy -= 18 * dt; n.vx *= TG.dm.exp(-1.6 * dt); n.vz *= TG.dm.exp(-1.6 * dt);
        if (n.y < 0.25 && n.vy < 0) { n.y = 0.25; n.vy = -n.vy * 0.4; if (Math.abs(n.vy) < 0.8) n.vy = 0; n.vx *= 0.6; n.vz *= 0.6; }
      }
      n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt;
      if (Math.abs(n.x) > bxm) { n.x = TG.clamp(n.x, -bxm, bxm); n.vx = -n.vx * 0.4; } if (Math.abs(n.z) > bzm) { n.z = TG.clamp(n.z, -bzm, bzm); n.vz = -n.vz * 0.4; }
    }
    return got;
  };
  L.draw = function (t, al) {
    if (!L.mesh) return; let k = 0;
    const lerp = (a, b) => a + (b - a) * al, GR = TG.W ? TG.W.GRADES : null;
    for (const n of L.list) {
      if (n.t < 0 || k >= 30) continue;
      const s = (n.v >= L.HUGE ? 2.3 : n.v >= L.BIG ? 1.7 : 1) * Math.min(1, n.t * 6 + 0.2);
      tmpQ.setFromEuler(tmpE.set(0.55 + TG.dm.sin(t * 3 + n.ph) * 0.2, t * 4 + n.ph, 0, 'YXZ'));
      tmpM.compose(tmpP.set(lerp(n.px, n.x), lerp(n.py, n.y) + (n.v > 1 ? 0.15 : 0) + TG.dm.sin(t * 5 + n.ph) * 0.06, lerp(n.pz, n.z)), tmpQ, tmpS.set(s, s, s));
      L.mesh.setMatrixAt(k, tmpM);
      col.set(GR && GR[n.g] ? GR[n.g].c2 : '#c9a23a'); if (n.v > 1) col.offsetHSL(0, 0.1, 0.06); if (n.g === 1) col.set(n.v > 1 ? '#ffd23f' : '#e9b949');
      if (n.pet && L.petCol) col.set(L.petCol);
      L.mesh.setColorAt(k, col); k++;
    }
    L.mesh.count = k; if (L.mesh.userData.outline) L.mesh.userData.outline.count = k;
    L.mesh.instanceMatrix.needsUpdate = true; if (L.mesh.instanceColor) L.mesh.instanceColor.needsUpdate = true;
  };
})();
