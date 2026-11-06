// Deterministic math for the sim: ports of fdlibm sin/cos/atan2 plus hypot and pow built from
// + - * / and sqrt, which every JS engine rounds identically (the built-in transcendentals may differ
// by an ulp between V8 and JavaScriptCore, which would break server replay of recorded runs).
// Ranges: sin/cos expect |x| < ~1e5 (medium Cody-Waite reduction); finite inputs only; pow wants b > 0
// unless the exponent is an integer.
const dv = new DataView(new ArrayBuffer(8));
const hi = x => (dv.setFloat64(0, x), dv.getInt32(0));
const fromHi = h => (dv.setInt32(0, h), dv.setInt32(4, 0), dv.getFloat64(0));

const S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04,
  S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
const C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05,
  C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;

function ksin(x, y, iy) {
  if (Math.abs(x) < 7.450580596923828e-9) return x;
  const z = x * x, v = z * x, r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
  return iy === 0 ? x + v * (S1 + z * r) : x - ((z * (0.5 * y - v * r) - y) - v * S1);
}
function kcos(x, y) {
  const ix = hi(x) & 0x7fffffff;
  if (ix < 0x3e400000) return 1;
  const z = x * x, r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
  if (ix < 0x3fd33333) return 1 - (0.5 * z - (z * r - x * y));
  const qx = ix > 0x3fe90000 ? 0.28125 : fromHi(ix - 0x00200000);
  return (1 - qx) - ((0.5 * z - qx) - (z * r - x * y));
}

const invpio2 = 6.36619772367581382433e-01, pio2_1 = 1.57079632673412561417e+00, pio2_1t = 6.07710050650619224932e-11,
  pio2_2 = 6.07710050630396597660e-11, pio2_2t = 2.02226624879595063154e-21,
  pio2_3 = 2.02226624871116645580e-21, pio2_3t = 8.47842766036889956997e-32;
const rem = new Float64Array(2); // reduced angle (hi, lo) of the last remPio2 call
function remPio2(x) { // returns n, with x = n*pi/2 + rem[0] + rem[1]
  const t = Math.abs(x), n = Math.floor(t * invpio2 + 0.5), j = (hi(t) >> 20) & 0x7ff;
  let r = t - n * pio2_1, w = n * pio2_1t, y0 = r - w;
  if (j - ((hi(y0) >> 20) & 0x7ff) > 16) {
    const t2 = r; w = n * pio2_2; r = t2 - w; w = n * pio2_2t - ((t2 - r) - w); y0 = r - w;
    if (j - ((hi(y0) >> 20) & 0x7ff) > 49) {
      const t3 = r; w = n * pio2_3; r = t3 - w; w = n * pio2_3t - ((t3 - r) - w); y0 = r - w;
    }
  }
  const y1 = (r - y0) - w;
  if (x < 0) { rem[0] = -y0; rem[1] = -y1; return -n; }
  rem[0] = y0; rem[1] = y1; return n;
}

export function sin(x) {
  if (Math.abs(x) <= 0.7853981633974483) return ksin(x, 0, 0);
  const n = remPio2(x), a = rem[0], b = rem[1];
  switch (n & 3) { case 0: return ksin(a, b, 1); case 1: return kcos(a, b); case 2: return -ksin(a, b, 1); default: return -kcos(a, b); }
}
export function cos(x) {
  if (Math.abs(x) <= 0.7853981633974483) return kcos(x, 0);
  const n = remPio2(x), a = rem[0], b = rem[1];
  switch (n & 3) { case 0: return kcos(a, b); case 1: return -ksin(a, b, 1); case 2: return -kcos(a, b); default: return ksin(a, b, 1); }
}

const atanhi = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00];
const atanlo = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
const aT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01,
  9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02,
  4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
function atan(x) {
  const neg = x < 0 || Object.is(x, -0);
  let a = Math.abs(x), id = -1;
  if (a >= 7.378697629483821e19) return neg ? -(atanhi[3] + atanlo[3]) : atanhi[3] + atanlo[3];
  if (a < 0.4375) { if (a < 1.862645149230957e-9) return x; }
  else if (a < 1.1875) {
    if (a < 0.6875) { id = 0; a = (2 * a - 1) / (2 + a); } else { id = 1; a = (a - 1) / (a + 1); }
  } else if (a < 2.4375) { id = 2; a = (a - 1.5) / (1 + 1.5 * a); } else { id = 3; a = -1 / a; }
  const z = a * a, w = z * z;
  const s1 = z * (aT[0] + w * (aT[2] + w * (aT[4] + w * (aT[6] + w * (aT[8] + w * aT[10])))));
  const s2 = w * (aT[1] + w * (aT[3] + w * (aT[5] + w * (aT[7] + w * aT[9]))));
  if (id < 0) return neg ? -(a - a * (s1 + s2)) : a - a * (s1 + s2);
  const r = atanhi[id] - ((a * (s1 + s2) - atanlo[id]) - a);
  return neg ? -r : r;
}

const PI_O_2 = 1.5707963267948965580e+00, PI = 3.1415926535897931160e+00, PI_LO = 1.2246467991473531772e-16;
export function atan2(y, x) {
  if (x === 1) return atan(y);
  const sy = y < 0 || Object.is(y, -0), sx = x < 0 || Object.is(x, -0), m = (sy ? 1 : 0) | (sx ? 2 : 0);
  if (y === 0) return m < 2 ? y : m === 2 ? PI + 1e-300 : -PI - 1e-300;
  if (x === 0) return sy ? -PI_O_2 : PI_O_2;
  const k = ((hi(y) & 0x7fffffff) - (hi(x) & 0x7fffffff)) >> 20;
  let z, mm = m;
  if (k > 60) { z = PI_O_2 + 0.5 * PI_LO; mm &= 1; } else if (sx && k < -60) z = 0; else z = atan(Math.abs(y / x));
  switch (mm) { case 0: return z; case 1: return -z; case 2: return PI - (z - PI_LO); default: return (z - PI_LO) - PI; }
}

export function hypot(x, y) { return Math.sqrt(x * x + y * y); }

const Lg1 = 6.666666666666735130e-01, Lg2 = 3.999999999940941908e-01, Lg3 = 2.857142874366239149e-01, Lg4 = 2.222219843214978396e-01,
  Lg5 = 1.818357216161805012e-01, Lg6 = 1.531383769920937332e-01, Lg7 = 1.479819860511658591e-01, INVLN2 = 1.44269504088896338700e+00;
function log2(x) { // x = m*2^k with m in [sqrt(.5), sqrt2); log2 x = k + log(m)/ln2, log from fdlibm's kernel
  const h = hi(x);
  let k = ((h >> 20) & 0x7ff) - 1023;
  dv.setInt32(0, (h & 0x000fffff) | 0x3ff00000); // hi() left x in dv, so this keeps the low word
  let m = dv.getFloat64(0);
  if (m > 1.4142135623730951) { m *= 0.5; k++; }
  const f = m - 1, s = f / (2 + f), z = s * s, w = z * z;
  const R = z * (Lg1 + w * (Lg3 + w * (Lg5 + w * Lg7))) + w * (Lg2 + w * (Lg4 + w * Lg6)), hfsq = 0.5 * f * f;
  return k + (f - (hfsq - s * (hfsq + R))) * INVLN2;
}
const P1 = 1.66666666666666019037e-01, P2 = -2.77777777770155933842e-03, P3 = 6.61375632143793436117e-05,
  P4 = -1.65339022054652515390e-06, P5 = 4.13813679705723846039e-08, LN2 = 6.93147180559945286227e-01;
function exp2(y) { // 2^k * exp(r ln2) with fdlibm's exp kernel on |r ln2| <= ln2/2
  if (y > 1000) return Infinity;
  if (y < -1000) return 0;
  const k = Math.floor(y + 0.5), t = (y - k) * LN2, tt = t * t;
  const c = t - tt * (P1 + tt * (P2 + tt * (P3 + tt * (P4 + tt * P5))));
  return (1 - (-(t * c) / (2 - c) - t)) * fromHi((k + 1023) << 20);
}

export function pow(b, e) {
  if (Number.isInteger(e) && e >= -64 && e <= 64) {
    let r = b;
    for (let i = 1; i < (e < 0 ? -e : e); i++) r *= b;
    return e === 0 ? 1 : e < 0 ? 1 / r : r;
  }
  if (b === 0) return e > 0 ? 0 : Infinity;
  return b < 0 ? NaN : exp2(e * log2(b));
}
