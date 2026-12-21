/**
 * MiniQR — Zero-Dependency Byte-Mode QR Code Generator (ISO/IEC 18004, Level L, V1–V40)
 * Styled renderer for Florist Odyssia — Maison de Sang (Velvet Maroon & Ivory Luxury).
 */
(() => {
  "use strict";

  // Level L Reed-Solomon specs: [eccPerBlock, ...pairsOf(numBlocks, dataCodewordsPerBlock)]
  const RS_SPECS = [
    null,
    [7, 1, 19],          // V1
    [10, 1, 34],         // V2
    [15, 1, 55],         // V3
    [20, 1, 80],         // V4
    [26, 1, 108],        // V5
    [18, 2, 68],         // V6
    [20, 2, 78],         // V7
    [24, 2, 97],         // V8
    [30, 2, 116],        // V9
    [18, 2, 68, 2, 69],  // V10
    [20, 4, 81],         // V11
    [24, 2, 92, 2, 93],  // V12
    [26, 4, 107],        // V13
    [30, 3, 115, 1, 116],// V14
    [22, 5, 87, 1, 88],  // V15
    [24, 5, 98, 1, 99],  // V16
    [28, 1, 107, 5, 108],// V17
    [30, 5, 120, 1, 121],// V18
    [28, 3, 113, 4, 114],// V19
    [28, 3, 107, 5, 108],// V20
    [28, 4, 116, 4, 117],// V21
    [28, 2, 111, 7, 112],// V22
    [30, 4, 121, 5, 122],// V23
    [30, 6, 117, 4, 118],// V24
    [26, 8, 106, 4, 107],// V25
    [28, 10, 114, 2, 115],// V26
    [30, 8, 122, 4, 123],// V27
    [30, 3, 117, 10, 118],// V28
    [30, 7, 116, 7, 117],// V29
    [30, 5, 115, 10, 116],// V30
    [30, 13, 115, 3, 116],// V31
    [30, 17, 115],        // V32
    [30, 17, 115, 1, 116],// V33
    [30, 13, 115, 6, 116],// V34
    [30, 12, 121, 7, 122],// V35
    [30, 6, 121, 14, 122],// V36
    [30, 17, 122, 4, 123],// V37
    [30, 4, 122, 18, 123],// V38
    [30, 20, 117, 4, 118],// V39
    [30, 19, 118, 6, 119],// V40
  ];

  const ALIGN_POS = [
    null,
    [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54],
    [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70],
    [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90],
    [6, 28, 50, 72, 94], [6, 26, 50, 74, 98], [6, 30, 54, 78, 102],
    [6, 28, 54, 80, 106], [6, 32, 58, 84, 110], [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118], [6, 26, 50, 74, 98, 122], [6, 30, 54, 78, 102, 126],
    [6, 26, 52, 78, 104, 130], [6, 30, 56, 82, 108, 134], [6, 34, 60, 86, 112, 138],
    [6, 30, 58, 86, 114, 142], [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150], [6, 24, 50, 76, 102, 128, 154],
    [6, 28, 54, 80, 106, 132, 158], [6, 32, 58, 84, 110, 136, 162],
    [6, 26, 54, 82, 110, 138, 166], [6, 30, 58, 86, 114, 142, 170],
  ];

  // GF(256) tables with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  }

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, eccLen) {
    const gen = rsGenerator(eccLen);
    const rem = new Uint8Array(eccLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < eccLen - 1; j++) rem[j] = rem[j + 1];
      rem[eccLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < eccLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  function bchFormat(mask) {
    let data = ((0b01 << 3) | mask) << 10;
    let d = data;
    for (let i = 4; i >= 0; i--) {
      if (d & (1 << (i + 10))) d ^= 0x537 << i;
    }
    return (data | d) ^ 0x5412;
  }

  function bchVersion(ver) {
    let d = ver << 12;
    let r = d;
    for (let i = 5; i >= 0; i--) {
      if (r & (1 << (i + 12))) r ^= 0x1f25 << i;
    }
    return d | r;
  }

  function totalDataBytes(ver) {
    const spec = RS_SPECS[ver];
    let sum = 0;
    for (let i = 1; i < spec.length; i += 2) sum += spec[i] * spec[i + 1];
    return sum;
  }

  function encodeBytes(str) {
    if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function buildDataCodewords(bytes, ver) {
    const maxBytes = totalDataBytes(ver);
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, ver <= 9 ? 8 : 16);
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);
    // Terminator (up to 4 zeros)
    const term = Math.min(4, maxBytes * 8 - bits.length);
    pushBits(0, term);
    while (bits.length % 8 !== 0) bits.push(0);

    const codewords = new Uint8Array(maxBytes);
    let idx = 0;
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
      codewords[idx++] = b;
    }
    let pad = 0xec;
    while (idx < maxBytes) {
      codewords[idx++] = pad;
      pad = pad === 0xec ? 0x11 : 0xec;
    }
    return codewords;
  }

  function interleaveBlocks(data, ver) {
    const spec = RS_SPECS[ver];
    const eccLen = spec[0];
    const dataBlocks = [];
    const eccBlocks = [];
    let offset = 0;
    for (let i = 1; i < spec.length; i += 2) {
      const nBlocks = spec[i];
      const len = spec[i + 1];
      for (let b = 0; b < nBlocks; b++) {
        const blk = data.slice(offset, offset + len);
        offset += len;
        dataBlocks.push(blk);
        eccBlocks.push(rsRemainder(blk, eccLen));
      }
    }
    const maxLen = Math.max(...dataBlocks.map((b) => b.length));
    const out = [];
    for (let c = 0; c < maxLen; c++) {
      for (let b = 0; b < dataBlocks.length; b++) {
        if (c < dataBlocks[b].length) out.push(dataBlocks[b][c]);
      }
    }
    for (let c = 0; c < eccLen; c++) {
      for (let b = 0; b < eccBlocks.length; b++) out.push(eccBlocks[b][c]);
    }
    return new Uint8Array(out);
  }

  function maskBit(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function createMatrix(ver) {
    const size = ver * 4 + 17;
    const mod = new Uint8Array(size * size);
    const fn = new Uint8Array(size * size); // 1 = reserved function module
    const set = (r, c, v, isFn = true) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mod[r * size + c] = v ? 1 : 0;
      if (isFn) fn[r * size + c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark = inBox && (
            dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
          );
          set(r0 + dr, c0 + dc, dark, true);
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment patterns
    const pos = ALIGN_POS[ver];
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < pos.length; j++) {
        const r0 = pos[i], c0 = pos[j];
        if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            set(r0 + dr, c0 + dc, dark, true);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      const dark = i % 2 === 0;
      set(6, i, dark, true);
      set(i, 6, dark, true);
    }

    // Reserve format info + dark module
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        set(8, i, 0, true);
        set(i, 8, 0, true);
      }
    }
    for (let i = 0; i < 8; i++) {
      set(8, size - 1 - i, 0, true);
      set(size - 1 - i, 8, 0, true);
    }
    set(size - 8, 8, 1, true);

    // Version info for V7+
    if (ver >= 7) {
      const vBits = bchVersion(ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >>> i) & 1;
        const r = Math.floor(i / 3);
        const c = size - 11 + (i % 3);
        set(r, c, bit, true);
        set(c, r, bit, true);
      }
    }
    return { size, mod, fn, set };
  }

  function applyFormat(m, size, mask) {
    const bits = bchFormat(mask);
    // Copy 1: around top-left finder (bit 14 MSB at (8,0) -> bit 0 LSB at (0,8))
    for (let i = 0; i <= 5; i++) m.set(8, i, (bits >>> (14 - i)) & 1, true);
    m.set(8, 7, (bits >>> 8) & 1, true);
    m.set(8, 8, (bits >>> 7) & 1, true);
    m.set(7, 8, (bits >>> 6) & 1, true);
    for (let i = 0; i <= 5; i++) m.set(5 - i, 8, (bits >>> (5 - i)) & 1, true);
    // Copy 2: bottom-left vertical (bits 14..8; never overwrite dark module at (size-8, 8))
    for (let i = 0; i < 7; i++) m.set(size - 1 - i, 8, (bits >>> (14 - i)) & 1, true);
    // Copy 2: top-right horizontal (bits 7..0)
    for (let i = 0; i < 8; i++) m.set(8, size - 8 + i, (bits >>> (7 - i)) & 1, true);
  }

  function penaltyScore(mod, size) {
    let score = 0;
    // Rule 1: runs of 5+ same color
    for (let r = 0; r < size; r++) {
      let run = 1, last = mod[r * size];
      for (let c = 1; c < size; c++) {
        const v = mod[r * size + c];
        if (v === last) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; last = v; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1, last = mod[c];
      for (let r = 1; r < size; r++) {
        const v = mod[r * size + c];
        if (v === last) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; last = v; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = mod[r * size + c];
        if (v === mod[r * size + c + 1] && v === mod[(r + 1) * size + c] && v === mod[(r + 1) * size + c + 1]) score += 3;
      }
    }
    // Rule 4: dark ratio balance
    let dark = 0;
    for (let i = 0; i < mod.length; i++) if (mod[i]) dark++;
    const pct = (dark * 100) / mod.length;
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function generate(text) {
    const bytes = encodeBytes(String(text));
    let ver = 1;
    while (ver <= 40) {
      const cap = totalDataBytes(ver) - (ver <= 9 ? 2 : 3);
      if (bytes.length <= cap) break;
      ver++;
    }
    if (ver > 40) throw new Error(`QR payload too long (${bytes.length} bytes, max 2953)`);

    const data = buildDataCodewords(bytes, ver);
    const full = interleaveBlocks(data, ver);
    const totalBits = full.length * 8;
    const base = createMatrix(ver);
    const size = base.size;

    // Place data bits in zig-zag order
    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < size; step++) {
        const r = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (base.fn[r * size + c]) continue;
          const bit = bitIdx < totalBits ? (full[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1 : 0;
          base.mod[r * size + c] = bit;
          bitIdx++;
        }
      }
      upward = !upward;
    }

    // Choose lowest-penalty mask
    let bestMask = 0;
    let bestScore = Infinity;
    let bestMod = null;
    for (let mask = 0; mask < 8; mask++) {
      const m = {
        size,
        mod: new Uint8Array(base.mod),
        fn: base.fn,
        set(r, c, v) { this.mod[r * size + c] = v ? 1 : 0; },
      };
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!base.fn[r * size + c] && maskBit(mask, r, c)) {
            m.mod[r * size + c] ^= 1;
          }
        }
      }
      applyFormat(m, size, mask);
      const sc = penaltyScore(m.mod, size);
      if (sc < bestScore) {
        bestScore = sc;
        bestMask = mask;
        bestMod = m.mod;
      }
    }

    return { version: ver, size, mask: bestMask, modules: bestMod };
  }

  function drawToContext(ctx, text, x, y, pxSize, opts = {}) {
    const fg = opts.fg || "#3B0612";
    const bg = opts.bg || "#F8ECEE";
    const accent = opts.accent || "#6A0E24";
    const quiet = opts.quiet !== undefined ? opts.quiet : 4;
    const qr = opts.qr || generate(text);
    const totalMods = qr.size + quiet * 2;
    const modPx = Math.max(1, Math.floor(pxSize / totalMods));
    const drawSize = modPx * totalMods;
    const ox = Math.floor(x + (pxSize - drawSize) * 0.5);
    const oy = Math.floor(y + (pxSize - drawSize) * 0.5);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = bg;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(pxSize), Math.ceil(pxSize));

    const inFinder = (r, c) =>
      (r < 7 && c < 7) ||
      (r < 7 && c >= qr.size - 7) ||
      (r >= qr.size - 7 && c < 7);

    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (!qr.modules[r * qr.size + c]) continue;
        ctx.fillStyle = inFinder(r, c) ? accent : fg;
        ctx.fillRect(ox + (c + quiet) * modPx, oy + (r + quiet) * modPx, modPx, modPx);
      }
    }
    ctx.restore();
    return { qr, modPx, drawSize, ox, oy };
  }

  function renderToCanvas(canvas, text, opts = {}) {
    const qr = generate(text);
    const quiet = opts.quiet !== undefined ? opts.quiet : 4;
    const totalMods = qr.size + quiet * 2;
    const targetPx = opts.size || canvas.width || 256;
    const modPx = Math.max(2, Math.ceil(targetPx / totalMods));
    const exactSize = modPx * totalMods;
    canvas.width = exactSize;
    canvas.height = exactSize;
    const ctx = canvas.getContext("2d");
    drawToContext(ctx, text, 0, 0, exactSize, { ...opts, quiet, qr });
    return qr;
  }

  window.MiniQR = { generate, renderToCanvas, drawToContext };
})();
