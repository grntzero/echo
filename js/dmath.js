







(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const TG = (root.TG = root.TG || {});
  const F64 = new Float64Array(1), U32 = new Uint32Array(F64.buffer);

  F64[0] = 1; const HI = U32[1] === 0x3ff00000 ? 1 : 0, LO = 1 - HI;
  function hiw(x) { F64[0] = x; return U32[HI] | 0; }
  function setHi(x, hi) { F64[0] = x; U32[HI] = hi >>> 0; return F64[0]; }

  const invpio2 = 6.36619772367581382433e-01, pio2_1 = 1.57079632673412561417e+00, pio2_1t = 6.07710050650619224932e-11,
    pio2_2 = 6.07710050630396597660e-11, pio2_2t = 2.02226624879595063154e-21, pio2_3 = 2.02226624871116645580e-21, pio2_3t = 8.47842766036889956997e-32;
  const TWO_PI = 6.283185307179586, PIO2 = 1.5707963267948966, PI = 3.141592653589793, PI_LO = 1.2246467991473532e-16;

  function ksin(x, y, iy) {
    const S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04, S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
    if ((hiw(x) & 0x7fffffff) < 0x3e400000) return x;
    const z = x * x, v = z * x, r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
    return iy === 0 ? x + v * (S1 + z * r) : x - ((z * (0.5 * y - v * r) - y) - v * S1);
  }
  function kcos(x, y) {
    const C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05, C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;
    const ix = hiw(x) & 0x7fffffff;
    if (ix < 0x3e400000) return 1;
    const z = x * x, r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
    if (ix < 0x3FD33333) return 1 - (0.5 * z - (z * r - x * y));
    const qx = ix > 0x3fe90000 ? 0.28125 : setHi(0, ix - 0x00200000);
    return (1 - qx) - ((0.5 * z - qx) - (z * r - x * y));
  }

  let RN = 0, RY0 = 0, RY1 = 0;
  function reduce(x) {
    const ax = x < 0 ? -x : x;
    if (ax <= 0.7853981633974483) { RN = 0; RY0 = x; RY1 = 0; return; }
    let xx = x;
    if (ax > 1.0e5) { xx = x % TWO_PI; }
    const n = Math.round(xx * invpio2);
    let r = xx - n * pio2_1, w = n * pio2_1t, t = r;
    w = n * pio2_2; r = t - w; w = n * pio2_2t - ((t - r) - w); t = r;
    w = n * pio2_3; r = t - w; w = n * pio2_3t - ((t - r) - w);
    const y0 = r - w; RN = n; RY0 = y0; RY1 = (r - y0) - w;
  }
  function sin(x) {
    if (x !== x || x === Infinity || x === -Infinity) return NaN;
    reduce(x); const n = RN & 3, y0 = RY0, y1 = RY1;
    switch (n) { case 0: return ksin(y0, y1, 1); case 1: return kcos(y0, y1); case 2: return -ksin(y0, y1, 1); default: return -kcos(y0, y1); }
  }
  function cos(x) {
    if (x !== x || x === Infinity || x === -Infinity) return NaN;
    reduce(x); const n = RN & 3, y0 = RY0, y1 = RY1;
    switch (n) { case 0: return kcos(y0, y1); case 1: return -ksin(y0, y1, 1); case 2: return -kcos(y0, y1); default: return ksin(y0, y1, 1); }
  }

  const atanhi = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00];
  const atanlo = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
  const aT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01, 9.09088713343650656196e-02, -7.69187620504482999495e-02,
    6.66107313738753120669e-02, -5.83357013379057348645e-02, 4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
  function atan(x) {
    if (x !== x) return NaN;
    const neg = x < 0, ax = neg ? -x : x;
    let id, v = ax;
    if (ax >= 7.378697629483821e19) {   const r = atanhi[3] + atanlo[3]; return neg ? -r : r; }
    if (ax < 0.4375) { if (ax < 7.450580596923828e-9) return x; id = -1; v = x; }
    else if (ax < 1.1875) {
      if (ax < 0.6875) { id = 0; v = (2.0 * ax - 1.0) / (2.0 + ax); } else { id = 1; v = (ax - 1.0) / (ax + 1.0); }
    } else if (ax < 2.4375) { id = 2; v = (ax - 1.5) / (1.0 + 1.5 * ax); } else { id = 3; v = -1.0 / ax; }
    const z = v * v, w = z * z;
    const s1 = z * (aT[0] + w * (aT[2] + w * (aT[4] + w * (aT[6] + w * (aT[8] + w * aT[10])))));
    const s2 = w * (aT[1] + w * (aT[3] + w * (aT[5] + w * (aT[7] + w * aT[9]))));
    if (id < 0) return v - v * (s1 + s2);
    const r = atanhi[id] - ((v * (s1 + s2) - atanlo[id]) - v);
    return neg ? -r : r;
  }
  function atan2(y, x) {
    if (x !== x || y !== y) return NaN;
    if (!isFinite(x) || !isFinite(y)) return Math.atan2(y, x);
    const negY = y < 0 || (y === 0 && 1 / y < 0), negX = x < 0 || (x === 0 && 1 / x < 0);
    if (y === 0) return negX ? (negY ? -PI : PI) : y;
    if (x === 0) return negY ? -PIO2 : PIO2;
    const ay = negY ? -y : y, ax = negX ? -x : x, q = ay / ax;
    let z;
    if (q > 1.152921504606847e18) z = PIO2 + 0.5 * PI_LO;
    else if (negX && q < 8.673617379884035e-19) z = 0;
    else z = atan(q);
    if (!negX) return negY ? -z : z;
    return negY ? (z - PI_LO) - PI : PI - (z - PI_LO);
  }

  function pow2k(k) {
    if (k > 1023) return Infinity;
    if (k >= -1022) return setHi(0, (k + 1023) << 20);
    return setHi(0, (k + 1023 + 1000) << 20) * 9.332636185032189e-302;
  }
  function exp(x) {
    if (x !== x) return NaN;
    if (x > 7.09782712893383973096e+02) return Infinity;
    if (x < -7.45133219101941108420e+02) return 0;
    const ax = x < 0 ? -x : x;
    let hi = 0, lo = 0, k = 0;
    if (ax > 0.34657359027997264) {
      if (ax < 1.0397207708399179) {
        if (x > 0) { hi = x - 6.93147180369123816490e-01; lo = 1.90821492927058770002e-10; k = 1; } else { hi = x + 6.93147180369123816490e-01; lo = -1.90821492927058770002e-10; k = -1; }
      } else {
        k = Math.trunc(1.44269504088896338700e+00 * x + (x < 0 ? -0.5 : 0.5));
        const t = k; hi = x - t * 6.93147180369123816490e-01; lo = t * 1.90821492927058770002e-10;
      }
      x = hi - lo;
    } else if (ax < 3.725290298461914e-9) return 1 + x;
    const t = x * x, c = x - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
    if (k === 0) return 1 - ((x * c) / (c - 2.0) - x);
    const y = 1 - ((lo - (x * c) / (2.0 - c)) - hi);
    return y * pow2k(k);
  }

  function hypot(a, b) {
    if (arguments.length === 2) return Math.sqrt(a * a + b * b);
    let s = 0; for (let i = 0; i < arguments.length; i++) s += arguments[i] * arguments[i];
    return Math.sqrt(s);
  }

  function ipow(x, n) { let r = 1; for (let i = 0; i < n; i++) r *= x; return r; }

  TG.dm = { sin, cos, atan, atan2, exp, hypot, ipow, pow2k };
})();
