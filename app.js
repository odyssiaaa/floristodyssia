/**
 * Gothic Crimson Peony x Weeping Red Spider Lily (Higanbana) 3D — Web Edition
 * Pure HTML5 Canvas + TypedArray O(N) Z-Buffer + Web Audio API Visualizer
 * Zero build step — deploys directly to Vercel as a Static Site.
 */
(() => {
  "use strict";

  // -------------------------------------------------------------------------
  // Constants & Configuration
  // -------------------------------------------------------------------------
  const BG_COLOR = "#07050d";
  const CELL_W = 7;
  const CELL_H = 9;
  const FONT_SPEC = '9px Consolas, "Cascadia Mono", "Courier New", monospace';

  const DEFAULT_CAM_DIST = 6.9;
  const MIN_CAM_DIST = 4.0;
  const MAX_CAM_DIST = 12.0;
  const DEFAULT_PITCH = 0.30; // ~17.2 deg looking down into the heavy drooping bloom
  const MIN_PITCH = -1.25;
  const MAX_PITCH = 1.25;
  const AUTO_YAW_SPEED = 0.48; // rad/s continuous 360° yaw

  const CAM_TARGET_Y = -0.20;
  const POOL_Y = -2.35;
  const STEM_TOP_Y = 0.58;
  const GOLDEN_ANGLE = Math.PI * (3.0 - Math.sqrt(5.0));
  const TAU = Math.PI * 2.0;

  // Moonlight direction (+x right, +y up, -z toward viewer)
  const _ln = Math.hypot(0.62, 0.58, -0.52);
  const LX = 0.62 / _ln;
  const LY = 0.58 / _ln;
  const LZ = -0.52 / _ln;

  const ASCII_RAMP = ".,:;+*#%@";
  const RAMP_LEN = ASCII_RAMP.length;
  const PETAL_WORDS = ["CRIMSON", "BLOOD", "ROSE"];

  // Material IDs
  const MAT_PETAL = 0;
  const MAT_FILAMENT = 1;
  const MAT_TIP = 2;
  const MAT_STEM = 3;
  const MAT_THORN = 4;
  const MAT_LEAF = 5;
  const MAT_BLOOD = 6;

  // Precomputed dark-blood color palettes matching crimson_rose_3d.py
  function buildGradient(stops, levels) {
    const out = new Array(levels);
    for (let i = 0; i < levels; i++) {
      const t = levels > 1 ? i / (levels - 1) : 0;
      let r = stops[stops.length - 1][1][0];
      let g = stops[stops.length - 1][1][1];
      let b = stops[stops.length - 1][1][2];
      for (let s = 0; s < stops.length - 1; s++) {
        const [t0, c0] = stops[s];
        const [t1, c1] = stops[s + 1];
        if (t >= t0 && t <= t1) {
          const u = (t - t0) / Math.max(t1 - t0, 1e-6);
          r = Math.round(c0[0] + (c1[0] - c0[0]) * u);
          g = Math.round(c0[1] + (c1[1] - c0[1]) * u);
          b = Math.round(c0[2] + (c1[2] - c0[2]) * u);
          break;
        }
      }
      out[i] = `rgb(${r},${g},${b})`;
    }
    return out;
  }

  const PALETTES = [
    // MAT_PETAL (24): #220005 -> #850014 -> #C80824 -> #FF1E3C
    buildGradient([[0.0, [34, 0, 5]], [0.45, [133, 0, 20]], [0.78, [200, 8, 36]], [1.0, [255, 30, 60]]], 24),
    // MAT_FILAMENT (10)
    buildGradient([[0.0, [74, 0, 10]], [0.55, [184, 4, 28]], [1.0, [255, 30, 60]]], 10),
    // MAT_TIP (10): sharp crimson blood tips (no yellow flame blobs)
    buildGradient([[0.0, [153, 0, 24]], [0.58, [255, 30, 60]], [1.0, [255, 110, 128]]], 10),
    // MAT_STEM (10)
    buildGradient([[0.0, [10, 24, 16]], [0.60, [32, 82, 46]], [1.0, [88, 148, 98]]], 10),
    // MAT_THORN (8)
    buildGradient([[0.0, [44, 10, 14]], [1.0, [165, 32, 44]]], 8),
    // MAT_LEAF (10)
    buildGradient([[0.0, [12, 28, 18]], [0.58, [36, 94, 52]], [1.0, [98, 162, 108]]], 10),
    // MAT_BLOOD (12)
    buildGradient([[0.0, [58, 0, 8]], [0.55, [198, 10, 26]], [0.86, [255, 30, 60]], [1.0, [255, 142, 158]]], 12),
  ];
  const PAL_MAX = PALETTES.map((p) => p.length - 1);

  // -------------------------------------------------------------------------
  // Seeded RNG & Math Helpers
  // -------------------------------------------------------------------------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function smoothstep(e0, e1, x) {
    if (e1 === e0) return x >= e1 ? 1.0 : 0.0;
    const t = clamp((x - e0) / (e1 - e0), 0.0, 1.0);
    return t * t * (3.0 - 2.0 * t);
  }

  function crossNorm(ax, ay, az, bx, by, bz) {
    const cx = ay * bz - az * by;
    const cy = az * bx - ax * bz;
    const cz = ax * by - ay * bx;
    const l = Math.hypot(cx, cy, cz) || 1e-6;
    return [cx / l, cy / l, cz / l];
  }

  // Rotation matrix matching R = Rz(roll) * Rx(-pitch) * Ry(yaw)
  function buildRotMatrix(pitch, yaw, roll, out) {
    const cx = Math.cos(-pitch), sx = Math.sin(-pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cz = Math.cos(roll), sz = Math.sin(roll);

    // M = Rz * Rx * Ry
    const rx00 = cy, rx01 = 0, rx02 = sy;
    const rx10 = sx * sy, rx11 = cx, rx12 = -sx * cy;
    const rx20 = -cx * sy, rx21 = sx, rx22 = cx * cy;

    out[0] = cz * rx00 - sz * rx10;
    out[1] = cz * rx01 - sz * rx11;
    out[2] = cz * rx02 - sz * rx12;
    out[3] = sz * rx00 + cz * rx10;
    out[4] = sz * rx01 + cz * rx11;
    out[5] = sz * rx02 + cz * rx12;
    out[6] = rx20;
    out[7] = rx21;
    out[8] = rx22;
  }

  function gridNormals(pts, U, V, out) {
    for (let iu = 0; iu < U; iu++) {
      const u0 = iu === 0 ? 0 : iu - 1;
      const u1 = iu === U - 1 ? U - 1 : iu + 1;
      for (let iv = 0; iv < V; iv++) {
        const v0 = iv === 0 ? 0 : iv - 1;
        const v1 = iv === V - 1 ? V - 1 : iv + 1;
        const i0u = (u0 * V + iv) * 3;
        const i1u = (u1 * V + iv) * 3;
        const i0v = (iu * V + v0) * 3;
        const i1v = (iu * V + v1) * 3;
        const dux = pts[i1u] - pts[i0u];
        const duy = pts[i1u + 1] - pts[i0u + 1];
        const duz = pts[i1u + 2] - pts[i0u + 2];
        const dvx = pts[i1v] - pts[i0v];
        const dvy = pts[i1v + 1] - pts[i0v + 1];
        const dvz = pts[i1v + 2] - pts[i0v + 2];
        const nx = duy * dvz - duz * dvy;
        const ny = duz * dvx - dux * dvz;
        const nz = dux * dvy - duy * dvx;
        const nl = Math.hypot(nx, ny, nz) || 1e-6;
        const idx = (iu * V + iv) * 3;
        out[idx] = nx / nl;
        out[idx + 1] = ny / nl;
        out[idx + 2] = nz / nl;
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3D Geometry: Slender Stem, 5 Thorns, 3 Drooping Leaves, Calyx
  // -------------------------------------------------------------------------
  function buildFoliageBuffers() {
    const pts = [], nrm = [], mat = [], rim = [], ao = [], spow = [], piv = [], g0 = [], g1 = [];
    const sSteps = 52;
    const sCirc = 8;
    const center = new Float32Array(sSteps * 3);
    const tang = new Float32Array(sSteps * 3);
    const side = new Float32Array(sSteps * 3);
    const fwd = new Float32Array(sSteps * 3);

    for (let i = 0; i < sSteps; i++) {
      const s = i / (sSteps - 1);
      center[i * 3] = Math.sin(s * Math.PI * 1.08) * 0.22 - 0.08 * s;
      center[i * 3 + 1] = POOL_Y + (STEM_TOP_Y - POOL_Y) * s;
      center[i * 3 + 2] = Math.sin(s * Math.PI * 0.85 + 0.5) * 0.10 - 0.03 * s;
    }
    const stemRestTip = [
      center[(sSteps - 1) * 3],
      center[(sSteps - 1) * 3 + 1],
      center[(sSteps - 1) * 3 + 2],
    ];

    for (let i = 0; i < sSteps; i++) {
      const i0 = i === 0 ? 0 : i - 1;
      const i1 = i === sSteps - 1 ? sSteps - 1 : i + 1;
      let tx = center[i1 * 3] - center[i0 * 3];
      let ty = center[i1 * 3 + 1] - center[i0 * 3 + 1];
      let tz = center[i1 * 3 + 2] - center[i0 * 3 + 2];
      const tl = Math.hypot(tx, ty, tz) || 1e-6;
      tx /= tl; ty /= tl; tz /= tl;
      tang[i * 3] = tx; tang[i * 3 + 1] = ty; tang[i * 3 + 2] = tz;
      const [sx, sy, sz] = crossNorm(tx, ty, tz, 0, 0, 1);
      side[i * 3] = sx; side[i * 3 + 1] = sy; side[i * 3 + 2] = sz;
      const [fx, fy, fz] = crossNorm(sx, sy, sz, tx, ty, tz);
      fwd[i * 3] = fx; fwd[i * 3 + 1] = fy; fwd[i * 3 + 2] = fz;
    }

    const pushVert = (px, py, pz, nx, ny, nz, m, r, a, sNode, pvx, pvy, pvz, t0, t1) => {
      pts.push(px, py, pz);
      nrm.push(nx, ny, nz);
      mat.push(m);
      rim.push(r);
      ao.push(a);
      spow.push(Math.pow(sNode, 1.6));
      piv.push(pvx, pvy, pvz);
      g0.push(t0);
      g1.push(t1);
    };

    // Slender stem cylinder
    for (let i = 0; i < sSteps; i++) {
      const s = i / (sSteps - 1);
      const swell = Math.exp(-Math.pow((s - 0.985) / 0.055, 2)) * 0.10;
      const rad = 0.060 - 0.011 * s + swell;
      const cx = center[i * 3], cy = center[i * 3 + 1], cz = center[i * 3 + 2];
      const sx = side[i * 3], sy = side[i * 3 + 1], sz = side[i * 3 + 2];
      const fx = fwd[i * 3], fy = fwd[i * 3 + 1], fz = fwd[i * 3 + 2];
      for (let j = 0; j < sCirc; j++) {
        const th = (TAU * j) / sCirc;
        const c = Math.cos(th), sn = Math.sin(th);
        const rx = sx * c + fx * sn;
        const ry = sy * c + fy * sn;
        const rz = sz * c + fz * sn;
        pushVert(
          cx + rx * rad, cy + ry * rad, cz + rz * rad,
          rx, ry, rz, MAT_STEM, 0.22, 1.0, s,
          cx, cy, cz, 0.75 + s * 2.2, 0.75 + s * 2.2 + 0.09
        );
      }
    }

    function sampleFrame(sVal) {
      const f = sVal * (sSteps - 1);
      const i0 = Math.min(Math.floor(f), sSteps - 2);
      const a = f - i0;
      const p = [
        center[i0 * 3] * (1 - a) + center[(i0 + 1) * 3] * a,
        center[i0 * 3 + 1] * (1 - a) + center[(i0 + 1) * 3 + 1] * a,
        center[i0 * 3 + 2] * (1 - a) + center[(i0 + 1) * 3 + 2] * a,
      ];
      let tx = center[(i0 + 1) * 3] - center[i0 * 3];
      let ty = center[(i0 + 1) * 3 + 1] - center[i0 * 3 + 1];
      let tz = center[(i0 + 1) * 3 + 2] - center[i0 * 3 + 2];
      const tl = Math.hypot(tx, ty, tz) || 1e-6;
      tx /= tl; ty /= tl; tz /= tl;
      const sd = crossNorm(tx, ty, tz, 0, 0, 1);
      const fw = crossNorm(sd[0], sd[1], sd[2], tx, ty, tz);
      return { pos: p, tan: [tx, ty, tz], sd, fw, rad: 0.060 - 0.011 * sVal };
    }

    // 5 sharp delicate thorns
    const thornNodes = [[0.20, 0.25], [0.35, 2.25], [0.50, 4.15], [0.65, 1.15], [0.80, 3.25]];
    for (const [sNode, ang] of thornNodes) {
      const { pos, tan, sd, fw, rad } = sampleFrame(sNode);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const outD = [sd[0] * ca + fw[0] * sa, sd[1] * ca + fw[1] * sa, sd[2] * ca + fw[2] * sa];
      const ortD = [-sd[0] * sa + fw[0] * ca, -sd[1] * sa + fw[1] * ca, -sd[2] * sa + fw[2] * ca];
      const bx = pos[0] + outD[0] * rad * 0.85;
      const by = pos[1] + outD[1] * rad * 0.85;
      const bz = pos[2] + outD[2] * rad * 0.85;
      const t0 = 0.75 + sNode * 2.2;
      for (let iu = 0; iu < 5; iu++) {
        const u = iu / 4;
        const coneR = 0.036 * Math.pow(1 - u, 1.35);
        const hook = -0.075 * u * u;
        for (let iv = 0; iv < 5; iv++) {
          const tv = (TAU * iv) / 5;
          const ct = Math.cos(tv), st = Math.sin(tv);
          const rix = ortD[0] * ct + tan[0] * st;
          const riy = ortD[1] * ct + tan[1] * st;
          const riz = ortD[2] * ct + tan[2] * st;
          const px = bx + outD[0] * (u * 0.20) + tan[0] * hook + rix * coneR;
          const py = by + outD[1] * (u * 0.20) + tan[1] * hook + riy * coneR;
          const pz = bz + outD[2] * (u * 0.20) + tan[2] * hook + riz * coneR;
          let nx = rix * 0.85 + outD[0] * 0.52;
          let ny = riy * 0.85 + outD[1] * 0.52;
          let nz = riz * 0.85 + outD[2] * 0.52;
          const nl = Math.hypot(nx, ny, nz) || 1e-6;
          nx /= nl; ny /= nl; nz /= nl;
          pushVert(px, py, pz, nx, ny, nz, MAT_THORN, 0.20 + 0.65 * u, 1.0, sNode, pos[0], pos[1], pos[2], t0, t0 + 0.28);
        }
      }
    }

    // 3 sharp drooping lanceolate leaves
    const leafNodes = [[0.24, -0.35, 1.50, 0.24], [0.43, 2.00, 1.44, 0.23], [0.62, 4.05, 1.30, 0.21]];
    const LU = 18, LV = 7;
    const lPts = new Float32Array(LU * LV * 3);
    const lNrm = new Float32Array(LU * LV * 3);
    for (const [sNode, ang, lLen, lWid] of leafNodes) {
      const { pos, tan, sd, fw, rad } = sampleFrame(sNode);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const outD = [sd[0] * ca + fw[0] * sa, sd[1] * ca + fw[1] * sa, sd[2] * ca + fw[2] * sa];
      const sideD = [-sd[0] * sa + fw[0] * ca, -sd[1] * sa + fw[1] * ca, -sd[2] * sa + fw[2] * ca];
      for (let iu = 0; iu < LU; iu++) {
        const u = iu / (LU - 1);
        const env = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.58)), 0), 0.72) * (1 - 0.35 * Math.pow(u, 2.4));
        const br = 0.08 + u * lLen;
        const archY = 0.24 * Math.sin(u * Math.PI * 0.65) - 0.72 * u * u;
        for (let iv = 0; iv < LV; iv++) {
          const v = -1 + (2 * iv) / (LV - 1);
          const vFold = Math.abs(v) * 0.06 * Math.sin(u * Math.PI);
          const wl = v * lWid * env;
          const k = (iu * LV + iv) * 3;
          lPts[k] = pos[0] + outD[0] * (rad * 0.8 + br) + tan[0] * (archY + vFold) + sideD[0] * wl;
          lPts[k + 1] = pos[1] + outD[1] * (rad * 0.8 + br) + tan[1] * (archY + vFold) + sideD[1] * wl;
          lPts[k + 2] = pos[2] + outD[2] * (rad * 0.8 + br) + tan[2] * (archY + vFold) + sideD[2] * wl;
        }
      }
      gridNormals(lPts, LU, LV, lNrm);
      const t0 = 0.75 + sNode * 2.2;
      const t1 = Math.min(3.15, t0 + 0.65);
      for (let iu = 0; iu < LU; iu++) {
        const u = iu / (LU - 1);
        for (let iv = 0; iv < LV; iv++) {
          const v = -1 + (2 * iv) / (LV - 1);
          const k = (iu * LV + iv) * 3;
          let nx = lNrm[k], ny = lNrm[k + 1], nz = lNrm[k + 2];
          if (nx * tan[0] + ny * tan[1] + nz * tan[2] < 0) {
            nx = -nx; ny = -ny; nz = -nz;
          }
          const rVal = clamp(Math.abs(v) * Math.abs(v) * 0.62 + Math.pow(u, 2.2) * 0.35, 0, 0.90);
          pushVert(lPts[k], lPts[k + 1], lPts[k + 2], nx, ny, nz, MAT_LEAF, rVal, clamp(0.45 + 0.55 * u, 0, 1), sNode, pos[0], pos[1], pos[2], t0, t1);
        }
      }
    }

    // Compact 5-sepal calyx beneath flower crown
    const SU = 8, SV = 5;
    const spPts = new Float32Array(SU * SV * 3);
    const spNrm = new Float32Array(SU * SV * 3);
    for (let k = 0; k < 5; k++) {
      const ang = (TAU * k) / 5 + 0.32;
      const od = [Math.cos(ang), 0, Math.sin(ang)];
      const sd = [-Math.sin(ang), 0, Math.cos(ang)];
      for (let iu = 0; iu < SU; iu++) {
        const u = iu / (SU - 1);
        const tilt = 1.72 + Math.pow(u, 1.8) * 0.40;
        const sWid = 0.15 * Math.pow(1 - u, 0.72) * Math.sin(clamp(u, 0.05, 1.0) * Math.PI * 0.78);
        const rl = 0.12 + u * 0.58 * Math.sin(tilt);
        const yl = -0.06 + u * 0.58 * Math.cos(tilt);
        for (let iv = 0; iv < SV; iv++) {
          const v = -1 + (2 * iv) / (SV - 1);
          const idx = (iu * SV + iv) * 3;
          spPts[idx] = stemRestTip[0] + od[0] * rl + sd[0] * (v * sWid);
          spPts[idx + 1] = stemRestTip[1] + yl;
          spPts[idx + 2] = stemRestTip[2] + od[2] * rl + sd[2] * (v * sWid);
        }
      }
      gridNormals(spPts, SU, SV, spNrm);
      for (let i = 0; i < SU * SV; i++) {
        const idx = i * 3;
        pushVert(
          spPts[idx], spPts[idx + 1], spPts[idx + 2],
          spNrm[idx], spNrm[idx + 1], spNrm[idx + 2],
          MAT_LEAF, 0.32, 0.85, 1.0,
          stemRestTip[0], stemRestTip[1], stemRestTip[2], 2.05, 3.05
        );
      }
    }

    const count = mat.length;
    return {
      count,
      pts: new Float32Array(pts),
      nrm: new Float32Array(nrm),
      mat: new Uint8Array(mat),
      rim: new Float32Array(rim),
      ao: new Float32Array(ao),
      spow: new Float32Array(spow),
      piv: new Float32Array(piv),
      g0: new Float32Array(g0),
      g1: new Float32Array(g1),
      stemRestTip,
      // Preallocated dynamic workspace
      dynPts: new Float32Array(count * 3),
    };
  }

  // -------------------------------------------------------------------------
  // 3D Geometry: 36 Drooping Ruffled Peony Petals + 24 Weeping Stamens
  // -------------------------------------------------------------------------
  function buildPeonyAndStamens() {
    const U = 16, V = 11;
    const layerSpecs = [
      [5, 0.38, 0.62, 0.36, 0.08, 0.24, 0.15],
      [6, 0.60, 0.78, 0.46, 0.14, 0.19, 0.58],
      [6, 0.80, 0.96, 0.56, 0.20, 0.13, 1.02],
      [6, 0.98, 1.12, 0.66, 0.26, 0.07, 1.48],
      [6, 1.12, 1.26, 0.74, 0.32, 0.01, 1.94],
      [7, 1.24, 1.38, 0.82, 0.38, -0.05, 2.40],
    ];
    const petals = [];
    const nLayers = layerSpecs.length;
    for (let l = 0; l < nLayers; l++) {
      const [cnt, tilt, plen, pwid, br, by, ph] = layerSpecs[l];
      const lf = l / (nLayers - 1);
      for (let k = 0; k < cnt; k++) {
        petals.push({
          ang: (TAU * k) / cnt + l * GOLDEN_ANGLE * 0.62,
          lf,
          outerOrder: 1.0 - lf,
          minTilt: 0.10 + 0.20 * Math.pow(lf, 1.15),
          maxTilt: tilt + 0.04 * Math.sin(k * 2.1 + l),
          len: plen * (0.96 + 0.08 * Math.cos(k * 1.7)),
          wid: pwid,
          baseR: br,
          baseY: by,
          phase: ph + k * 0.85,
          wordId: l >= 4 ? 0 : l >= 2 ? 1 : 2, // outer CRIMSON, mid BLOOD, inner ROSE
        });
      }
    }

    const numPetals = petals.length; // 36
    const dripPetalI = numPetals - 1;
    const perPetal = U * V;
    const pCount = numPetals * perPetal;
    const pPtsLocal = new Float32Array(pCount * 3);
    const pPts = new Float32Array(pCount * 3);
    const pNrm = new Float32Array(pCount * 3);
    const pRim = new Float32Array(pCount);
    const pAo = new Float32Array(pCount);
    const pWord = new Uint8Array(pCount);
    const pBreathW = new Float32Array(pCount);

    for (let p = 0; p < numPetals; p++) {
      const pf = petals[p];
      for (let iu = 0; iu < U; iu++) {
        const u = iu / (U - 1);
        const tipRim = Math.pow(clamp((u - 0.74) / 0.26, 0, 1), 1.55);
        for (let iv = 0; iv < V; iv++) {
          const v = -1 + (2 * iv) / (V - 1);
          const sideRim = Math.pow(clamp((Math.abs(v) - 0.76) / 0.24, 0, 1), 1.65) * (0.30 + 0.70 * u);
          const idx = p * perPetal + iu * V + iv;
          pRim[idx] = clamp(Math.max(tipRim, sideRim), 0, 1);
          pAo[idx] = 0.22 + 0.78 * Math.pow(u, 1.15) * (0.45 + 0.55 * pf.lf);
          pWord[idx] = pf.wordId;
          pBreathW[idx] = pf.lf * u;
        }
      }
    }

    const onePts = new Float32Array(perPetal * 3);
    const oneNrm = new Float32Array(perPetal * 3);
    const dripLocal = [0, 0, 0];

    function computePetals(t, outPts, outNrm) {
      const budAppear = smoothstep(1.95, 2.55, t);
      for (let p = 0; p < numPetals; p++) {
        const pf = petals[p];
        const bloom = smoothstep(2.25 + pf.outerOrder * 1.15, 3.95 + pf.outerOrder * 1.15, t);
        const openTilt = pf.minTilt + (pf.maxTilt - pf.minTilt) * bloom;
        const lenS = (0.38 + 0.62 * bloom) * (0.28 + 0.72 * budAppear);
        const widS = (0.38 + 0.62 * bloom) * (0.28 + 0.72 * budAppear);
        const curLen = pf.len * lenS;
        const curWid = pf.wid * widS;
        const sinT = Math.sin(openTilt);
        const cosT = Math.cos(openTilt);
        const isDrip = p === dripPetalI;

        for (let iu = 0; iu < U; iu++) {
          const u = iu / (U - 1);
          const sinU = Math.sin(u * Math.PI);
          const wEnv = Math.pow(Math.max(Math.sin(Math.PI * Math.pow(u, 0.62)), 0), 0.56);
          const droopT = clamp((u - 0.45) / 0.55, 0, 1);
          const droopY = -Math.pow(droopT, 1.80) * (0.18 + 0.54 * pf.lf) * bloom;
          const ptT = clamp((u - 0.60) / 0.40, 0, 1);

          for (let iv = 0; iv < V; iv++) {
            const v = -1 + (2 * iv) / (V - 1);
            const scallop = 1.0 + 0.055 * Math.sin(v * 10.0 + pf.phase) * u * u * bloom;
            const wScale = wEnv * (0.90 + 0.10 * Math.cos(v * Math.PI * 0.5)) * scallop;
            const cupR = (-0.18 * v * v * sinU * (0.55 + 0.45 * (1.0 - 0.35 * pf.lf)) + 0.12 * sinU) * (0.48 + 0.52 * bloom);
            const ruffle = (Math.sin(v * 10.0 + pf.phase) * 0.08 + Math.sin(v * 17.0 - pf.phase * 1.3) * 0.03) * Math.pow(u, 1.60) * (0.45 + 0.55 * v * v) * bloom;

            let locR = pf.baseR * (0.45 + 0.55 * bloom) * budAppear + u * curLen * sinT + droopT * 0.26 * bloom + (cupR + ruffle) * 0.55;
            let locY = pf.baseY * budAppear + u * curLen * cosT + ruffle * 0.48 + droopY;
            let locW = v * curWid * wScale;
            if (isDrip) {
              locY -= Math.pow(ptT, 1.7) * (1 - Math.abs(v)) * 0.24 * bloom;
              locW *= 1.0 - 0.40 * Math.pow(ptT, 1.6);
            }
            const wrapAng = (1.0 - 0.50 * bloom) * (0.48 * (1.0 - pf.lf) + 0.16) * v * (0.45 + 0.55 * u);
            const ang = pf.ang + wrapAng;
            const ca = Math.cos(ang), sa = Math.sin(ang);
            const k = (iu * V + iv) * 3;
            onePts[k] = ca * locR - sa * locW;
            onePts[k + 1] = locY;
            onePts[k + 2] = sa * locR + ca * locW;
          }
        }
        gridNormals(onePts, U, V, oneNrm);
        const base = p * perPetal * 3;
        for (let i = 0; i < perPetal; i++) {
          const k = i * 3;
          const px = onePts[k], py = onePts[k + 1], pz = onePts[k + 2];
          let nx = oneNrm[k], ny = oneNrm[k + 1], nz = oneNrm[k + 2];
          if (nx * px + ny * (py - 0.22) + nz * pz < 0) {
            nx = -nx; ny = -ny; nz = -nz;
          }
          outPts[base + k] = px;
          outPts[base + k + 1] = py;
          outPts[base + k + 2] = pz;
          outNrm[base + k] = nx;
          outNrm[base + k + 1] = ny;
          outNrm[base + k + 2] = nz;
        }
        if (isDrip) {
          const dk = ((U - 1) * V + (V >> 1)) * 3;
          dripLocal[0] = onePts[dk];
          dripLocal[1] = onePts[dk + 1];
          dripLocal[2] = onePts[dk + 2];
        }
      }
    }

    // 24 wide-sweeping weeping Red Spider Lily stamens + sharp crimson tips
    const rng = mulberry32(99);
    const numStamens = 24;
    const filSamples = 28;
    const fCount = numStamens * filSamples;
    const tCount = numStamens * 3;
    const fRestPts = new Float32Array(fCount * 3);
    const fRestNrm = new Float32Array(fCount * 3);
    const fRim = new Float32Array(fCount);
    const fS = new Float32Array(fCount);
    const tRestPts = new Float32Array(tCount * 3);
    const tRestNrm = new Float32Array(tCount * 3);

    for (let i = 0; i < numStamens; i++) {
      const ang = (TAU * i) / numStamens + (rng() * 0.16 - 0.08);
      const reach = 1.65 + rng() * 0.70;
      const archUp = 0.48 + rng() * 0.34;
      const droopDown = 0.95 + rng() * 0.60;
      const baseR = 0.08 + (i % 3) * 0.05;
      const baseY = 0.24 - (i % 3) * 0.04;
      const swirl = rng() * 0.48 - 0.24;

      const fBase = i * filSamples;
      for (let j = 0; j < filSamples; j++) {
        const s = j / (filSamples - 1);
        const rC = baseR + reach * Math.pow(s, 0.78);
        const yC = baseY + archUp * Math.sin(s * Math.PI * 0.55) - droopDown * Math.pow(s, 2.15);
        const aC = ang + swirl * Math.pow(s, 1.3);
        const idx = fBase + j;
        fRestPts[idx * 3] = Math.cos(aC) * rC;
        fRestPts[idx * 3 + 1] = yC;
        fRestPts[idx * 3 + 2] = Math.sin(aC) * rC;
        fRim[idx] = 0.20 + 0.80 * Math.pow(s, 1.3);
        fS[idx] = s;
      }
      // 3D tangents for slope-accurate '/', '-', '\', '|' chars
      for (let j = 0; j < filSamples; j++) {
        const j0 = j === 0 ? 0 : j - 1;
        const j1 = j === filSamples - 1 ? filSamples - 1 : j + 1;
        const i0 = (fBase + j0) * 3;
        const i1 = (fBase + j1) * 3;
        let tx = fRestPts[i1] - fRestPts[i0];
        let ty = fRestPts[i1 + 1] - fRestPts[i0 + 1];
        let tz = fRestPts[i1 + 2] - fRestPts[i0 + 2];
        const tl = Math.hypot(tx, ty, tz) || 1e-6;
        tx /= tl; ty /= tl; tz /= tl;
        const idx = (fBase + j) * 3;
        fRestNrm[idx] = tx; fRestNrm[idx + 1] = ty; fRestNrm[idx + 2] = tz;
      }
      const last = (fBase + filSamples - 1) * 3;
      const tipX = fRestPts[last], tipY = fRestPts[last + 1], tipZ = fRestPts[last + 2];
      const tdX = fRestNrm[last], tdY = fRestNrm[last + 1], tdZ = fRestNrm[last + 2];
      for (let k = 0; k < 3; k++) {
        const ti = (i * 3 + k) * 3;
        const d = k * 0.045;
        tRestPts[ti] = tipX + tdX * d;
        tRestPts[ti + 1] = tipY + tdY * d;
        tRestPts[ti + 2] = tipZ + tdZ * d;
        tRestNrm[ti] = tdX; tRestNrm[ti + 1] = tdY; tRestNrm[ti + 2] = tdZ;
      }
    }

    let cachedFull = false;
    const fDynPts = new Float32Array(fCount * 3);
    const tDynPts = new Float32Array(tCount * 3);
    const dripWorld = [0, 0, 0];

    return {
      pCount, pPts, pNrm, pRim, pAo, pWord,
      fCount, fDynPts, fRestNrm, fRim,
      tCount, tDynPts, tRestNrm,
      dripWorld,
      update(t, crown) {
        if (t < 1.95) {
          dripWorld[0] = crown[0]; dripWorld[1] = crown[1]; dripWorld[2] = crown[2];
          return { hasPetals: false, hasFil: false, hasTip: false };
        }
        if (t >= 5.25) {
          if (!cachedFull) {
            computePetals(5.25, pPtsLocal, pNrm);
            cachedFull = true;
          }
          const breath = Math.sin(t * 1.9) * 0.025;
          const cx = crown[0], cy = crown[1], cz = crown[2];
          for (let i = 0; i < pCount; i++) {
            const k = i * 3;
            pPts[k] = pPtsLocal[k] + cx;
            pPts[k + 1] = pPtsLocal[k + 1] + cy + pBreathW[i] * breath;
            pPts[k + 2] = pPtsLocal[k + 2] + cz;
          }
          dripWorld[0] = dripLocal[0] + cx;
          dripWorld[1] = dripLocal[1] + cy + breath;
          dripWorld[2] = dripLocal[2] + cz;
        } else {
          computePetals(t, pPtsLocal, pNrm);
          const cx = crown[0], cy = crown[1], cz = crown[2];
          for (let i = 0; i < pCount; i++) {
            const k = i * 3;
            pPts[k] = pPtsLocal[k] + cx;
            pPts[k + 1] = pPtsLocal[k + 1] + cy;
            pPts[k + 2] = pPtsLocal[k + 2] + cz;
          }
          dripWorld[0] = dripLocal[0] + cx;
          dripWorld[1] = dripLocal[1] + cy;
          dripWorld[2] = dripLocal[2] + cz;
        }

        const stEase = smoothstep(2.8, 5.2, t);
        const hasFil = stEase > 0.02;
        const hasTip = stEase > 0.35;
        if (hasFil) {
          const swayS = Math.sin(t * 1.8) * 0.036 * stEase;
          const cx = crown[0], cy = crown[1], cz = crown[2];
          for (let i = 0; i < fCount; i++) {
            const k = i * 3;
            fDynPts[k] = fRestPts[k] * stEase + cx + swayS * fS[i];
            fDynPts[k + 1] = fRestPts[k + 1] * stEase + cy;
            fDynPts[k + 2] = fRestPts[k + 2] * stEase + cz;
          }
          if (hasTip) {
            for (let i = 0; i < tCount; i++) {
              const k = i * 3;
              tDynPts[k] = tRestPts[k] * stEase + cx + swayS;
              tDynPts[k + 1] = tRestPts[k + 1] * stEase + cy;
              tDynPts[k + 2] = tRestPts[k + 2] * stEase + cz;
            }
          }
        }
        return { hasPetals: true, hasFil, hasTip };
      },
    };
  }

  // -------------------------------------------------------------------------
  // 3D Blood Drips, Splashes, & Expanding Concentric Ripple Rings
  // -------------------------------------------------------------------------
  function createBloodSystem() {
    const rng = mulberry32(17);
    const poolUx = [], poolUz = [], poolRn = [];
    const rings = 16;
    for (let ri = 0; ri < rings; ri++) {
      const rn = (ri + 0.5) / rings;
      const cnt = Math.max(12, Math.round(12 + 54 * rn));
      for (let j = 0; j < cnt; j++) {
        const ang = (TAU * j) / cnt + (rng() * 0.14 - 0.07);
        const rWave = 1.0 + 0.14 * Math.sin(ang * 3.0 + 0.6) + 0.08 * Math.cos(ang * 5.0 - 0.8);
        poolUx.push(Math.cos(ang) * rn * rWave);
        poolUz.push(Math.sin(ang) * rn * rWave);
        poolRn.push(rn);
      }
    }
    const RING_SEGS = 40;
    const ringCos = new Float32Array(RING_SEGS);
    const ringSin = new Float32Array(RING_SEGS);
    for (let k = 0; k < RING_SEGS; k++) {
      const a = (TAU * k) / RING_SEGS;
      ringCos[k] = Math.cos(a);
      ringSin[k] = Math.sin(a);
    }

    let drips = [];
    let ripples = [];
    let cooldown = 0;
    let poolBonus = 0;

    return {
      reset() {
        drips = [];
        ripples = [];
        cooldown = 0;
        poolBonus = 0;
      },
      update(t, dt, anchor) {
        for (let i = ripples.length - 1; i >= 0; i--) {
          ripples[i].age += dt;
          if (ripples[i].age >= 2.4) ripples.splice(i, 1);
        }
        if (t >= 5.0) {
          cooldown -= dt;
          if (cooldown <= 0) {
            drips.push({ x: anchor[0], y: anchor[1], z: anchor[2], state: "forming", charge: 0, vy: 0, parts: [] });
            cooldown = 1.75;
          }
        }
        for (let i = drips.length - 1; i >= 0; i--) {
          const d = drips[i];
          if (d.state === "forming") {
            d.x = anchor[0]; d.y = anchor[1]; d.z = anchor[2];
            d.charge += dt / 1.25;
            if (d.charge >= 1.0) {
              d.charge = 1.0;
              d.state = "falling";
              d.y -= 0.10;
              d.vy = -0.18;
            }
          } else if (d.state === "falling") {
            d.vy -= 5.8 * dt;
            d.y += d.vy * dt;
            if (d.y <= POOL_Y) {
              d.y = POOL_Y;
              d.state = "splash";
              ripples.push({ x: d.x, z: d.z, age: 0 });
              poolBonus = Math.min(0.45, poolBonus + 0.04);
              for (let k = 0; k < 16; k++) {
                const a = Math.random() * TAU;
                const spd = 0.46 + Math.random() * 0.92;
                d.parts.push({
                  x: d.x, y: POOL_Y + 0.02, z: d.z,
                  vx: Math.cos(a) * spd, vy: 1.05 + Math.random() * 1.20, vz: Math.sin(a) * spd,
                  life: 1.0,
                });
              }
            }
          } else if (d.state === "splash") {
            for (let k = d.parts.length - 1; k >= 0; k--) {
              const p = d.parts[k];
              p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
              p.vy -= 6.4 * dt; p.life -= dt * 1.45;
              if (p.y < POOL_Y) {
                p.y = POOL_Y; p.vy *= -0.18; p.vx *= 0.65; p.vz *= 0.65;
              }
              if (p.life <= 0) d.parts.splice(k, 1);
            }
            if (d.parts.length === 0) drips.splice(i, 1);
          }
        }
      },
      collect(t, plotFn) {
        const poolEase = smoothstep(2.6, 4.8, t);
        if (poolEase > 0.01) {
          const baseR = (1.05 + 0.25 * smoothstep(5.0, 12.0, t) + poolBonus) * poolEase;
          for (let i = 0; i < poolUx.length; i++) {
            const px = poolUx[i] * baseR;
            const pz = poolUz[i] * baseR;
            let py = POOL_Y;
            let nx = 0, ny = 1, nz = 0;
            for (let r = 0; r < ripples.length; r++) {
              const rp = ripples[r];
              const dx = px - rp.x;
              const dz = pz - rp.z;
              const dist = Math.hypot(dx, dz) + 1e-4;
              const wr = rp.age * 0.92;
              const fade = Math.max(0, 1 - rp.age / 2.4);
              const env = Math.exp(-Math.pow((dist - wr) / 0.14, 2)) * fade;
              const slope = Math.cos((dist - wr) * 28.0) * env;
              py += Math.sin((dist - wr) * 28.0) * env * 0.055;
              nx -= (dx / dist) * slope * 0.90;
              nz -= (dz / dist) * slope * 0.90;
            }
            const amb = Math.sin(px * 4.2 + t * 1.4) * Math.cos(pz * 3.9 - t * 1.1);
            nx += amb * 0.08;
            nz += Math.cos(px * 3.6 - t * 1.2) * 0.08;
            const nl = Math.hypot(nx, ny, nz) || 1e-6;
            const rBoost = clamp((1 - poolRn[i]) * 0.25 + Math.abs(amb) * 0.35, 0, 0.85);
            plotFn(px, py, pz, nx / nl, ny / nl, nz / nl, MAT_BLOOD, rBoost, 1.0, (i & 1) === 0 ? "~" : "=", false);
          }

          // Expanding bright crimson ripple ring crests
          for (let r = 0; r < ripples.length; r++) {
            const rp = ripples[r];
            const wr = rp.age * 0.92;
            const fade = Math.max(0, 1 - rp.age / 2.4);
            if (wr > 0.04 && fade > 0.08) {
              const ch = fade > 0.45 ? "=" : "~";
              for (let k = 0; k < RING_SEGS; k++) {
                plotFn(rp.x + ringCos[k] * wr, POOL_Y + 0.03 * fade, rp.z + ringSin[k] * wr, 0, 0.92, -0.38, MAT_BLOOD, 0.45 + 0.55 * fade, 1.0, ch, false);
              }
            }
          }
        }

        for (let i = 0; i < drips.length; i++) {
          const d = drips[i];
          if (d.state === "forming") {
            const sag = 0.12 * Math.pow(d.charge, 1.6);
            const ch = d.charge < 0.45 ? "o" : d.charge < 0.82 ? "O" : "!";
            plotFn(d.x, d.y - sag, d.z, 0.2, 0.4, -0.88, MAT_BLOOD, 0.65 + 0.35 * d.charge, 1.0, ch, false);
            if (d.charge > 0.50) {
              plotFn(d.x, d.y - sag + 0.06, d.z, 0.1, 0.2, -0.95, MAT_BLOOD, 0.45, 1.0, "|", false);
            }
          } else if (d.state === "falling") {
            plotFn(d.x, d.y, d.z, 0.25, 0.35, -0.90, MAT_BLOOD, 1.0, 1.0, "V", true);
            for (let k = 1; k <= 4; k++) {
              plotFn(d.x, d.y + 0.075 * k, d.z, 0.15, 0.2, -0.96, MAT_BLOOD, Math.max(0.20, 0.78 - 0.16 * k), 1.0, k === 1 ? "v" : "|", false);
            }
          } else if (d.state === "splash") {
            for (let k = 0; k < d.parts.length; k++) {
              const p = d.parts[k];
              plotFn(p.x, p.y, p.z, 0.3, 0.6, -0.74, MAT_BLOOD, 0.42 + 0.58 * p.life, 1.0, p.life > 0.45 ? "*" : ".", false);
            }
          }
        }
      },
    };
  }

  // -------------------------------------------------------------------------
  // Gothic Atmosphere: Blood Moon, Drifting Mist, DoF Embers, Lightning
  // -------------------------------------------------------------------------
  function createGothicBackdrop() {
    const moonCanvas = document.createElement("canvas");
    const moonR = 56;
    const haloMax = Math.round(moonR * 4.8);
    moonCanvas.width = haloMax * 2;
    moonCanvas.height = haloMax * 2;
    renderBloodMoonTexture(moonCanvas, moonR, haloMax);

    const pulseCanvas = document.createElement("canvas");
    const pulseRad = Math.round(moonR * 3.1);
    pulseCanvas.width = pulseRad * 2;
    pulseCanvas.height = pulseRad * 2;
    {
      const pctx = pulseCanvas.getContext("2d");
      const g = pctx.createRadialGradient(pulseRad, pulseRad, 8, pulseRad, pulseRad, pulseRad);
      g.addColorStop(0.0, "rgba(225, 22, 44, 0.44)");
      g.addColorStop(0.5, "rgba(185, 16, 36, 0.18)");
      g.addColorStop(1.0, "rgba(120, 8, 22, 0.0)");
      pctx.fillStyle = g;
      pctx.fillRect(0, 0, pulseRad * 2, pulseRad * 2);
    }

    const mistMoonCanvas = buildMistCanvas(420, 180, 96, [44, 10, 22], 1.1, true);
    const mistFloorCanvas = buildMistCanvas(1280, 130, 98, [42, 8, 18], 2.7, false);

    // Pre-rendered crisp crimson spark sprite for stamen tips & falling blood droplets
    const sparkCanvas = buildSparkCanvas(18, [255, 30, 60], 0.72);
    const glintCanvas = buildSparkCanvas(22, [255, 52, 82], 0.80);

    const rng = mulberry32(2026);
    const stars = [];
    for (let i = 0; i < 130; i++) {
      const tr = rng();
      const rgb = tr < 0.30 ? [230, 120, 134] : tr < 0.62 ? [196, 198, 228] : [224, 212, 228];
      stars.push({
        nx: rng(),
        ny: rng() * 0.85,
        phase: rng() * TAU,
        speed: 0.9 + rng() * 1.9,
        rgb,
        ch: rng() > 0.88 ? "*" : rng() > 0.62 ? "+" : ".",
      });
    }

    const particles = [];
    for (let i = 0; i < 46; i++) {
      const fg = i >= 28;
      particles.push({
        x: rng(),
        y: rng(),
        vx: fg ? -(0.008 + rng() * 0.012) : -(0.003 + rng() * 0.007),
        vy: fg ? 0.032 + rng() * 0.036 : 0.016 + rng() * 0.018,
        phase: rng() * TAU,
        amp: fg ? 0.018 : 0.008,
        fg,
        isPetal: (i & 1) === 1,
        size: fg ? (i & 1 ? 7 : 3) : (i & 1 ? 4.5 : 2),
      });
    }

    let mistMoonX = 0;
    let mistFloorX = 0;
    let lightTimer = 5.5 + Math.random() * 4.0;
    let lightFlash = 0;
    let lightSub = 0;

    return {
      sparkCanvas,
      glintCanvas,
      update(dt) {
        mistMoonX = (mistMoonX + dt * 20) % 240;
        mistFloorX = (mistFloorX - dt * 16) % 1280;
        if (mistFloorX < 0) mistFloorX += 1280;

        lightTimer -= dt;
        if (lightTimer <= 0) {
          lightFlash = 0.85;
          lightSub = 0.24;
          lightTimer = 6.5 + Math.random() * 5.0;
        }
        if (lightFlash > 0) lightFlash = Math.max(0, lightFlash - dt * 2.4);
        if (lightSub > 0) {
          lightSub -= dt;
          if (lightSub <= 0) lightFlash = Math.max(lightFlash, 0.48);
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.phase += dt * (p.fg ? 1.8 : 1.2);
          p.x += (p.vx + Math.sin(p.phase) * p.amp) * dt;
          p.y += p.vy * dt;
          if (p.y > 1.03) { p.y = -0.03; p.x = Math.random() * 1.06; }
          if (p.x < -0.03) p.x = 1.03;
          else if (p.x > 1.04) p.x = -0.02;
        }
      },
      drawBackdrop(ctx, w, h, t, beatPulse) {
        // Dark gothic sky + subtle bottom crimson gloom
        const bgGrad = ctx.createRadialGradient(w * 0.45, h * 0.48, w * 0.08, w * 0.5, h * 0.5, w * 0.72);
        bgGrad.addColorStop(0.0, "#090611");
        bgGrad.addColorStop(0.75, "#07050d");
        bgGrad.addColorStop(1.0, "#030206");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        const gloom = ctx.createLinearGradient(0, h * 0.62, 0, h);
        gloom.addColorStop(0, "rgba(22,2,7,0)");
        gloom.addColorStop(1, "rgba(28,3,10,0.95)");
        ctx.fillStyle = gloom;
        ctx.fillRect(0, h * 0.62, w, h * 0.38);

        const moonEase = smoothstep(0.0, 2.2, t);
        if (moonEase <= 0.004) return;

        const moonX = w * 0.80;
        const moonY = h * 0.21;
        const mScale = clamp(Math.min(w / 1280, h / 800), 0.55, 1.35);

        ctx.save();
        // Audio-reactive Blood Moon halo pulse
        const pulseA = moonEase * (0.08 + beatPulse * 0.52);
        if (pulseA > 0.02) {
          ctx.globalAlpha = pulseA;
          const ps = pulseCanvas.width * mScale;
          ctx.drawImage(pulseCanvas, moonX - ps * 0.5, moonY - ps * 0.5, ps, ps);
        }

        // Blood Moon disc + crimson halo
        ctx.globalAlpha = moonEase;
        const ms = moonCanvas.width * mScale;
        ctx.drawImage(moonCanvas, moonX - ms * 0.5, moonY - ms * 0.5, ms, ms);

        // Distant blood lightning double-flicker wash
        if (lightFlash > 0.01) {
          ctx.globalAlpha = lightFlash * 0.20;
          ctx.fillStyle = "#a51022";
          ctx.fillRect(0, 0, w, h);
        }
        ctx.restore();

        // Twinkling eerie stars
        ctx.save();
        ctx.font = 'bold 10px Consolas, "Courier New", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (let i = 0; i < stars.length; i++) {
          const st = stars[i];
          const sx = st.nx * w;
          const sy = st.ny * h;
          if (Math.hypot(sx - moonX, sy - moonY) < (moonR + 22) * mScale) continue;
          const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
          const b = moonEase * tw;
          if (b < 0.16) continue;
          ctx.fillStyle = `rgba(${st.rgb[0]},${st.rgb[1]},${st.rgb[2]},${b.toFixed(2)})`;
          ctx.fillText(st.ch, sx, sy);
        }
        ctx.restore();

        // Drifting mist across the Blood Moon face
        const mw = mistMoonCanvas.width * mScale;
        const mh = mistMoonCanvas.height * mScale;
        ctx.drawImage(mistMoonCanvas, moonX - (330 - mistMoonX) * mScale, moonY - mh * 0.5, mw, mh);

        // Background DoF embers / wilted petals
        drawParticles(ctx, particles, w, h, false);
      },
      drawForeground(ctx, w, h) {
        const fx = (mistFloorX / 1280) * w;
        const fh = 130 * clamp(h / 800, 0.7, 1.3);
        ctx.drawImage(mistFloorCanvas, fx - w, h - fh - 4, w, fh);
        ctx.drawImage(mistFloorCanvas, fx, h - fh - 4, w, fh);
        drawParticles(ctx, particles, w, h, true);
      },
    };
  }

  function renderBloodMoonTexture(canvas, moonR, half) {
    const size = half * 2;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const halos = [
      [4.75, [58, 6, 16], 34 / 255],
      [3.60, [108, 12, 26], 46 / 255],
      [2.55, [158, 22, 38], 64 / 255],
      [1.78, [198, 38, 52], 92 / 255],
      [1.28, [226, 62, 70], 128 / 255],
    ];
    for (let y = 0; y < size; y++) {
      const dy = y - half;
      for (let x = 0; x < size; x++) {
        const dx = x - half;
        const dist = Math.hypot(dx, dy);
        const nd = dist / moonR;
        let ar = 0, ag = 0, ab = 0, aa = 0;
        for (let k = 0; k < halos.length; k++) {
          const h = halos[k];
          const f = Math.pow(clamp(1.0 - nd / h[0], 0, 1), 2.3);
          const w = f * h[2];
          ar += h[1][0] * w; ag += h[1][1] * w; ab += h[1][2] * w;
          aa = 1 - (1 - aa) * (1 - w);
        }
        const i = (y * size + x) * 4;
        if (dist <= moonR) {
          const nx = dx / moonR;
          const ny = dy / moonR;
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const maria = 0.58 * Math.sin(nx * 2.8 + 0.3) * Math.cos(ny * 2.4 - 0.6)
            + 0.32 * Math.sin((nx * 1.5 - ny * 1.7) * 3.0 + 1.1)
            + 0.20 * Math.cos(nx * 8.1 + Math.sin(ny * 5.0)) * Math.sin(ny * 6.5);
          const crater = 0.16 * Math.exp(-((nx + 0.26) ** 2 + (ny - 0.16) ** 2) / 0.036)
            + 0.14 * Math.exp(-((nx - 0.22) ** 2 + (ny + 0.24) ** 2) / 0.052)
            + 0.10 * Math.exp(-((nx + 0.06) ** 2 + (ny + 0.30) ** 2) / 0.024);
          const limb = 0.66 + 0.34 * Math.pow(nz, 0.58);
          const shade = clamp((0.88 + 0.12 * maria - crater) * limb, 0.42, 1.0);
          data[i] = clamp(214 * shade + 12, 0, 255);
          data[i + 1] = clamp(56 * Math.pow(shade, 1.25) + 4, 0, 255);
          data[i + 2] = clamp(64 * Math.pow(shade, 1.15) + 6, 0, 255);
          data[i + 3] = Math.round(Math.max(aa, clamp((moonR + 0.9 - dist) / 1.8, 0, 1)) * 255);
        } else {
          const sa = Math.max(aa, 1e-5);
          data[i] = clamp(ar / sa, 0, 255);
          data[i + 1] = clamp(ag / sa, 0, 255);
          data[i + 2] = clamp(ab / sa, 0, 255);
          data[i + 3] = Math.round(clamp(aa, 0, 1) * 255);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  function buildMistCanvas(w, h, alphaMax, tint, seed, fadeX) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const img = ctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y++) {
      const v = y / h;
      const envY = Math.pow(Math.sin(v * Math.PI), 1.35);
      for (let x = 0; x < w; x++) {
        const u = (x / w) * TAU;
        const fog = 0.42 * (0.5 + 0.5 * Math.sin(u * 2 + seed + Math.sin(v * 5) * 1.4))
          + 0.33 * (0.5 + 0.5 * Math.sin(u * 3 - seed * 1.6 + v * 6))
          + 0.25 * (0.5 + 0.5 * Math.cos(u * 5 + seed * 0.7 - Math.cos(v * 4) * 1.8));
        const envX = fadeX ? Math.pow(Math.sin((x / w) * Math.PI), 1.15) : 1.0;
        const a = Math.pow(clamp((fog - 0.28) / 0.72, 0, 1), 1.3) * envY * envX * alphaMax;
        const idx = (y * w + x) * 4;
        data[idx] = tint[0];
        data[idx + 1] = tint[1];
        data[idx + 2] = tint[2];
        data[idx + 3] = Math.round(a);
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  function buildSparkCanvas(size, rgb, peakAlpha) {
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    const ctx = c.getContext("2d");
    const half = size * 0.5;
    const g = ctx.createRadialGradient(half, half, 0, half, half, half);
    g.addColorStop(0.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${peakAlpha})`);
    g.addColorStop(0.45, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(peakAlpha * 0.32).toFixed(2)})`);
    g.addColorStop(1.0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    return c;
  }

  function drawParticles(ctx, list, w, h, wantFg) {
    ctx.save();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.fg !== wantFg) continue;
      const x = p.x * w;
      const y = p.y * h;
      if (p.isPetal) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.phase * 0.6);
        ctx.fillStyle = wantFg ? "rgba(192,14,34,0.82)" : "rgba(112,8,22,0.48)";
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.48, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = wantFg ? "rgba(255,36,62,0.85)" : "rgba(132,16,32,0.52)";
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.5, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // Web Audio API Player & Live Bass-Reactive Visualizer
  // -------------------------------------------------------------------------
  function createAudioPlayer(trackLabelEl, btnMuteEl, toastFn) {
    const audioEl = new Audio();
    audioEl.loop = true;
    audioEl.crossOrigin = "anonymous";

    let audioCtx = null;
    let analyser = null;
    let source = null;
    let freqData = null;
    let objectUrl = null;
    let muted = false;
    let hasTrack = false;
    const numBars = 28;
    const bars = new Float32Array(numBars);
    let beatPulse = 0;

    function ensureGraph() {
      if (audioCtx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      source = audioCtx.createMediaElementSource(audioEl);
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
    }

    return {
      isMuted: () => muted,
      getBeatPulse: () => beatPulse,
      loadFile(file) {
        if (!file) return;
        try {
          ensureGraph();
          if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
          if (objectUrl) URL.revokeObjectURL(objectUrl);
          objectUrl = URL.createObjectURL(file);
          audioEl.src = objectUrl;
          audioEl.muted = muted;
          hasTrack = true;
          const shortName = file.name.length > 26 ? file.name.slice(0, 23) + "..." : file.name;
          trackLabelEl.textContent = `♪ ${shortName}`;
          audioEl.play().then(() => {
            toastFn(`Playing: ${file.name}`);
          }).catch(() => {
            toastFn("Tap play or click canvas to start audio");
          });
        } catch (err) {
          toastFn(`Audio error: ${err.message}`);
        }
      },
      toggleMute() {
        muted = !muted;
        audioEl.muted = muted;
        btnMuteEl.textContent = muted ? "[M] Unmute" : "[M] Mute";
        btnMuteEl.classList.toggle("active", muted);
        toastFn(muted ? "Audio Muted" : "Audio Unmuted");
      },
      update(dt, paused) {
        const active = hasTrack && !muted && !paused && !audioEl.paused && analyser && freqData;
        if (!active) {
          const decay = Math.max(0, 1 - dt * 6.5);
          for (let i = 0; i < numBars; i++) bars[i] *= decay;
          beatPulse *= Math.max(0, 1 - dt * 5.0);
          return;
        }
        analyser.getByteFrequencyData(freqData);
        // Low-frequency bass energy drives the Blood Moon crimson halo pulse
        let bass = 0;
        for (let i = 0; i < 6; i++) bass += freqData[i];
        bass /= 6 * 255;
        beatPulse += (bass - beatPulse) * Math.min(1, dt * 10);

        for (let i = 0; i < numBars; i++) {
          const bin = Math.min(freqData.length - 1, Math.floor((i / numBars) * freqData.length * 0.72));
          const target = freqData[bin] / 255;
          bars[i] += (target - bars[i]) * Math.min(1, dt * 14);
        }
      },
      drawVisualizer(ctx, w, h) {
        const vx0 = w - 18 - numBars * 6;
        const vyBase = h - 34;
        for (let i = 0; i < numBars; i++) {
          const amp = bars[i];
          const bh = Math.round(2 + amp * 28);
          const r = 140 + Math.round(amp * 115);
          const g = 14 + Math.round(amp * 22);
          const b = 30 + Math.round(amp * 32);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(vx0 + i * 6, vyBase - bh, 4, bh);
        }
      },
    };
  }

  // -------------------------------------------------------------------------
  // Main App Initialization & Loop
  // -------------------------------------------------------------------------
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d", { alpha: false });
  const hudStatus = document.getElementById("hudStatus");
  const trackLabel = document.getElementById("trackLabel");
  const toastEl = document.getElementById("toast");
  const btnMute = document.getElementById("btnMute");
  const btnLoad = document.getElementById("btnLoad");
  const btnPause = document.getElementById("btnPause");
  const btnReset = document.getElementById("btnReset");
  const btnSave = document.getElementById("btnSave");
  const audioInput = document.getElementById("audioInput");

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let cols = Math.floor(viewW / CELL_W);
  let rows = Math.floor(viewH / CELL_H);
  let gridOx = Math.floor((viewW - cols * CELL_W) / 2);
  let gridOy = Math.floor((viewH - rows * CELL_H) / 2);
  let numCells = cols * rows;

  // O(N) single-pass Z-buffer arrays (stamped per frame — zero sorting!)
  let cellInvZ = new Float32Array(numCells);
  let cellStamp = new Int32Array(numCells);
  let cellMat = new Uint8Array(numCells);
  let cellRim = new Float32Array(numCells);
  let cellAo = new Float32Array(numCells);
  let cellWord = new Uint8Array(numCells);
  let cellNx = new Float32Array(numCells);
  let cellNy = new Float32Array(numCells);
  let cellNz = new Float32Array(numCells);
  let cellOv = new Array(numCells);
  let cellSpark = new Uint8Array(numCells);
  let occList = new Int32Array(numCells);
  let occCount = 0;
  let frameStamp = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cols = Math.max(40, Math.floor(viewW / CELL_W));
    rows = Math.max(30, Math.floor(viewH / CELL_H));
    gridOx = Math.floor((viewW - cols * CELL_W) / 2);
    gridOy = Math.floor((viewH - rows * CELL_H) / 2);
    const need = cols * rows;
    if (need > numCells) {
      cellInvZ = new Float32Array(need);
      cellStamp = new Int32Array(need);
      cellMat = new Uint8Array(need);
      cellRim = new Float32Array(need);
      cellAo = new Float32Array(need);
      cellWord = new Uint8Array(need);
      cellNx = new Float32Array(need);
      cellNy = new Float32Array(need);
      cellNz = new Float32Array(need);
      cellOv = new Array(need);
      cellSpark = new Uint8Array(need);
      occList = new Int32Array(need);
    }
    numCells = need;
    cellStamp.fill(0);
    frameStamp = 0;
  }
  resize();
  window.addEventListener("resize", resize);

  let toastTimer = 0;
  function showToast(msg, dur = 2.4) {
    toastEl.textContent = msg;
    toastEl.classList.add("visible");
    toastTimer = dur;
  }

  const foliage = buildFoliageBuffers();
  const flower = buildPeonyAndStamens();
  const blood = createBloodSystem();
  const backdrop = createGothicBackdrop();
  const audio = createAudioPlayer(trackLabel, btnMute, showToast);

  // State
  let simTime = 0;
  let autoYaw = 0;
  let userYaw = 0;
  let pitch = DEFAULT_PITCH;
  let camDist = DEFAULT_CAM_DIST;
  let paused = false;
  let dragging = false;
  let lastPtrX = 0;
  let lastPtrY = 0;
  let pinchDist = null;
  let fpsSmooth = 60.0;
  const rotM = new Float32Array(9);
  const crown = [0, POOL_Y, 0];

  function phaseLabel(t) {
    if (t < 0.75) return "Blood Moonrise";
    if (t < 2.25) return "Stem & Leaves Growth";
    if (t < 5.20) return "Weeping Peony Bloom";
    return "360° Rotation & Blood Drips";
  }

  function resetScene() {
    simTime = 0;
    autoYaw = 0;
    userYaw = 0;
    pitch = DEFAULT_PITCH;
    camDist = DEFAULT_CAM_DIST;
    paused = false;
    blood.reset();
    btnPause.classList.remove("active");
    showToast("Replaying intro from 0.0s", 2.0);
  }

  function togglePause() {
    paused = !paused;
    btnPause.classList.toggle("active", paused);
    showToast(paused ? "Paused" : "Resumed", 1.4);
  }

  function savePng() {
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `crimson_peony_lily_${Date.now()}.png`;
    a.click();
    showToast("Saved PNG snapshot", 2.0);
  }

  // Controls: buttons, keyboard, mouse drag/wheel, mobile touch/pinch
  btnMute.addEventListener("click", () => audio.toggleMute());
  btnLoad.addEventListener("click", () => audioInput.click());
  btnPause.addEventListener("click", togglePause);
  btnReset.addEventListener("click", resetScene);
  btnSave.addEventListener("click", savePng);
  audioInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) audio.loadFile(file);
    audioInput.value = "";
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      togglePause();
    } else if (e.key === "r" || e.key === "R") {
      resetScene();
    } else if (e.key === "s" || e.key === "S") {
      savePng();
    } else if (e.key === "m" || e.key === "M") {
      audio.toggleMute();
    } else if (e.key === "o" || e.key === "O") {
      audioInput.click();
    }
  });

  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    dragging = true;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    canvas.classList.add("dragging");
  });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastPtrX;
    const dy = e.clientY - lastPtrY;
    lastPtrX = e.clientX;
    lastPtrY = e.clientY;
    // Natural drag direction: right -> rotate right, left -> rotate left
    userYaw -= dx * 0.008;
    pitch = clamp(pitch + dy * 0.007, MIN_PITCH, MAX_PITCH);
  });
  window.addEventListener("mouseup", () => {
    dragging = false;
    canvas.classList.remove("dragging");
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    camDist = clamp(camDist + (e.deltaY > 0 ? 0.42 : -0.42), MIN_CAM_DIST, MAX_CAM_DIST);
  }, { passive: false });

  // Touch rotate & pinch-to-zoom
  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 1) {
      dragging = true;
      lastPtrX = e.touches[0].clientX;
      lastPtrY = e.touches[0].clientY;
      pinchDist = null;
    } else if (e.touches.length === 2) {
      dragging = false;
      pinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && dragging) {
      const dx = e.touches[0].clientX - lastPtrX;
      const dy = e.touches[0].clientY - lastPtrY;
      lastPtrX = e.touches[0].clientX;
      lastPtrY = e.touches[0].clientY;
      userYaw -= dx * 0.009;
      pitch = clamp(pitch + dy * 0.007, MIN_PITCH, MAX_PITCH);
    } else if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (pinchDist !== null) {
        camDist = clamp(camDist - (d - pinchDist) * 0.015, MIN_CAM_DIST, MAX_CAM_DIST);
      }
      pinchDist = d;
    }
  }, { passive: false });
  canvas.addEventListener("touchend", () => {
    dragging = false;
    pinchDist = null;
  });

  // Projection + O(N) Z-buffer plotter
  let curFov = 860;
  let curCx = 550;
  let curCy = 416;

  function plotPoint(wx, wy, wz, nx, ny, nz, m, r, a, wordId, ovCh, spark) {
    const sx = wx;
    const sy = wy - CAM_TARGET_Y;
    const sz = wz;
    const rx = rotM[0] * sx + rotM[1] * sy + rotM[2] * sz;
    const ry = rotM[3] * sx + rotM[4] * sy + rotM[5] * sz;
    const rz = rotM[6] * sx + rotM[7] * sy + rotM[8] * sz;
    const zCam = camDist + rz;
    if (zCam <= 0.55) return;
    const invZ = 1.0 / zCam;
    const sc = curFov * invZ;
    const gx = Math.round((curCx + rx * sc - gridOx - CELL_W * 0.5) / CELL_W);
    const gy = Math.round((curCy - ry * sc - gridOy - CELL_H * 0.5) / CELL_H);
    if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;
    const idx = gy * cols + gx;
    const prevStamp = cellStamp[idx];
    if (prevStamp === frameStamp) {
      if (invZ <= cellInvZ[idx]) return;
    } else {
      cellStamp[idx] = frameStamp;
      occList[occCount++] = idx;
    }
    cellInvZ[idx] = invZ;
    cellMat[idx] = m;
    cellRim[idx] = r;
    cellAo[idx] = a;
    cellWord[idx] = wordId;
    cellNx[idx] = rotM[0] * nx + rotM[1] * ny + rotM[2] * nz;
    cellNy[idx] = rotM[3] * nx + rotM[4] * ny + rotM[5] * nz;
    cellNz[idx] = rotM[6] * nx + rotM[7] * ny + rotM[8] * nz;
    cellOv[idx] = ovCh;
    cellSpark[idx] = spark ? 1 : 0;
  }

  function plotBlood(wx, wy, wz, nx, ny, nz, m, r, a, ch, spark) {
    plotPoint(wx, wy, wz, nx, ny, nz, m, r, a, 0, ch, spark);
  }

  // Adaptive animation loop (auto-syncs to 60Hz, 90Hz, 120Hz+ monitor refresh)
  let lastNow = performance.now();
  let hudAccum = 0;

  function frame(now) {
    const rawDt = (now - lastNow) / 1000;
    lastNow = now;
    const dt = clamp(rawDt, 0.0, 0.05);
    if (rawDt > 0.0005) {
      const instFps = 1.0 / rawDt;
      fpsSmooth += (instFps - fpsSmooth) * 0.08;
    }

    if (!paused) {
      simTime += dt;
      if (!dragging) autoYaw += AUTO_YAW_SPEED * dt;
      backdrop.update(dt);
    }
    audio.update(dt, paused);

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.remove("visible");
    }

    const t = simTime;
    const stemEase = smoothstep(0.75, 3.05, t);
    const swayX = Math.sin(t * 1.2) * 0.14 * stemEase;
    const swayZ = Math.cos(t * 0.85) * 0.09 * stemEase;

    if (stemEase > 0.005) {
      crown[0] = Math.sin(stemEase * Math.PI * 1.08) * 0.22 - 0.08 * stemEase + swayX * Math.pow(stemEase, 1.6);
      crown[1] = POOL_Y + (STEM_TOP_Y - POOL_Y) * stemEase;
      crown[2] = Math.sin(stemEase * Math.PI * 0.85 + 0.5) * 0.10 - 0.03 * stemEase + swayZ * Math.pow(stemEase, 1.6);
    } else {
      crown[0] = 0; crown[1] = POOL_Y; crown[2] = 0;
    }

    const flowerState = flower.update(t, crown);
    if (!paused) blood.update(t, dt, flower.dripWorld);

    // Responsive camera framing
    const scaleFit = Math.min(viewW / 1280, viewH / 800);
    curFov = 860 * Math.max(0.58, scaleFit * 1.05);
    curCx = viewW < 700 ? viewW * 0.50 : viewW * 0.43;
    curCy = viewH * 0.52;

    const roll = Math.sin(t * 1.1) * 0.036 * smoothstep(1.1, 3.0, t);
    buildRotMatrix(pitch, autoYaw + userYaw, roll, rotM);

    // Begin Z-buffer pass
    frameStamp++;
    if (frameStamp > 0x7ffffff0) {
      cellStamp.fill(0);
      frameStamp = 1;
    }
    occCount = 0;

    // 1. Stem, thorns, drooping leaves, calyx
    if (stemEase > 0.005) {
      const f = foliage;
      const fullGrown = t >= 3.15;
      for (let i = 0; i < f.count; i++) {
        const k = i * 3;
        let px, py, pz;
        if (fullGrown) {
          px = f.pts[k] + swayX * f.spow[i];
          py = f.pts[k + 1];
          pz = f.pts[k + 2] + swayZ * f.spow[i];
        } else {
          const g = smoothstep(f.g0[i], f.g1[i], t);
          if (g <= 0.02) continue;
          const pvx = f.piv[k], pvy = f.piv[k + 1], pvz = f.piv[k + 2];
          px = pvx + (f.pts[k] - pvx) * g + swayX * f.spow[i];
          py = pvy + (f.pts[k + 1] - pvy) * g;
          pz = pvz + (f.pts[k + 2] - pvz) * g + swayZ * f.spow[i];
        }
        plotPoint(px, py, pz, f.nrm[k], f.nrm[k + 1], f.nrm[k + 2], f.mat[i], f.rim[i], f.ao[i], 0, null, false);
      }
    }

    // 2. 36 drooping ruffled peony petals + 24 weeping spider lily stamens + crimson tips
    if (flowerState.hasPetals) {
      for (let i = 0; i < flower.pCount; i++) {
        const k = i * 3;
        plotPoint(
          flower.pPts[k], flower.pPts[k + 1], flower.pPts[k + 2],
          flower.pNrm[k], flower.pNrm[k + 1], flower.pNrm[k + 2],
          MAT_PETAL, flower.pRim[i], flower.pAo[i], flower.pWord[i], null, false
        );
      }
    }
    if (flowerState.hasFil) {
      for (let i = 0; i < flower.fCount; i++) {
        const k = i * 3;
        plotPoint(
          flower.fDynPts[k], flower.fDynPts[k + 1], flower.fDynPts[k + 2],
          flower.fRestNrm[k], flower.fRestNrm[k + 1], flower.fRestNrm[k + 2],
          MAT_FILAMENT, flower.fRim[i], 1.0, 0, null, false
        );
      }
    }
    if (flowerState.hasTip) {
      for (let i = 0; i < flower.tCount; i++) {
        const k = i * 3;
        plotPoint(
          flower.tDynPts[k], flower.tDynPts[k + 1], flower.tDynPts[k + 2],
          flower.tRestNrm[k], flower.tRestNrm[k + 1], flower.tRestNrm[k + 2],
          MAT_TIP, 1.0, 1.0, 0, "'", true
        );
      }
    }

    // 3. 3D blood pool, ripple rings, falling droplets, splashes
    blood.collect(t, plotBlood);

    // Draw backdrop (Blood Moon + mist + stars + bg embers)
    backdrop.drawBackdrop(ctx, viewW, viewH, t, audio.getBeatPulse());

    // Render winning micro-typography cells grouped by color style (minimal state switches)
    ctx.font = FONT_SPEC;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const halfW = CELL_W * 0.5;
    const halfH = CELL_H * 0.5;
    let lastColor = "";
    const sparks = [];

    for (let j = 0; j < occCount; j++) {
      const idx = occList[j];
      const mat = cellMat[idx];
      const rim = cellRim[idx];
      const ao = cellAo[idx];
      const nx = cellNx[idx], ny = cellNy[idx], nz = cellNz[idx];
      const ndotl = nx * LX + ny * LY + nz * LZ;
      const fresnel = Math.pow(clamp(1.0 - Math.abs(nz), 0, 1), 2.3);
      const moonSide = 0.42 + 0.58 * clamp(ndotl * 0.5 + 0.5, 0, 1);
      const moonRim = fresnel * moonSide;
      const isPetal = mat === MAT_PETAL;
      const diff = isPetal ? Math.max(ndotl, -ndotl * 0.28) : Math.max(ndotl, 0.12);
      const depthCue = clamp((cellInvZ[idx] * camDist - 0.65) * 0.52 + 0.88, 0.72, 1.15);

      const lum = isPetal
        ? clamp(((0.18 + 0.54 * diff + 0.24 * moonRim) * ao + 0.78 * rim * (0.65 + 0.35 * moonSide)) * depthCue, 0, 1)
        : clamp((0.18 + 0.56 * diff + 0.26 * moonRim + 0.28 * rim) * ao * depthCue, 0, 1);

      const sIdx = clamp(Math.round(lum * PAL_MAX[mat]), 0, PAL_MAX[mat]);
      const col = PALETTES[mat][sIdx];
      if (col !== lastColor) {
        ctx.fillStyle = col;
        lastColor = col;
      }

      const gx = idx % cols;
      const gy = Math.floor(idx / cols);
      let ch = cellOv[idx];
      if (ch === null) {
        if (mat === MAT_FILAMENT) {
          if (rim > 0.90) ch = ":";
          else if (Math.abs(nx) > 0.85) ch = "-";
          else if (Math.abs(nx) < 0.22) ch = "|";
          else ch = nx * ny > 0 ? "/" : "\\";
        } else if (isPetal && lum >= 0.42) {
          const wStr = PETAL_WORDS[cellWord[idx]];
          const wPos = (gx + gy) % (wStr.length + 2);
          ch = wPos < wStr.length ? wStr[wPos] : ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
        } else {
          ch = ASCII_RAMP[clamp(Math.floor(lum * (RAMP_LEN - 1)), 0, RAMP_LEN - 1)];
        }
      }

      const px = gridOx + gx * CELL_W + halfW;
      const py = gridOy + gy * CELL_H + halfH;
      ctx.fillText(ch, px, py);

      if (cellSpark[idx]) {
        sparks.push(px, py, mat === MAT_BLOOD ? 1 : 0);
      }
    }

    // Crisp crimson tip sparks & blood droplet glints (no yellow blobs)
    for (let s = 0; s < sparks.length; s += 3) {
      const sx = sparks[s], sy = sparks[s + 1];
      if (sparks[s + 2] === 1) {
        ctx.drawImage(backdrop.glintCanvas, sx - 11, sy - 11);
      } else {
        ctx.drawImage(backdrop.sparkCanvas, sx - 9, sy - 9);
      }
    }

    // Foreground floor mist & falling wilted petals/embers
    backdrop.drawForeground(ctx, viewW, viewH);

    // Web Audio API crimson bar visualizer
    audio.drawVisualizer(ctx, viewW, viewH);

    // Update top-left HUD ~10x/sec to keep DOM writes virtually free
    hudAccum += dt;
    if (hudAccum >= 0.1) {
      hudAccum = 0;
      const pText = paused ? "  |  [PAUSED]" : "";
      hudStatus.textContent = `FPS ${fpsSmooth.toFixed(1).padStart(5, " ")}  |  t = ${t.toFixed(2).padStart(5, " ")}s  |  ${phaseLabel(t)}${pText}`;
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
