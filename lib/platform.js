var os = require("os");
var DEBUG = process.env.WEBDECK_DEBUG === "1";
function envPort(name, fallback) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value >= 1 && value <= 65535 ? value : fallback;
}
function stamp() {
  return (new Date()).toISOString();
}
function log(...parts) {
  console.log(`[${stamp()}] [webdeck]`, ...parts);
}
function vlog(...parts) {
  if (DEBUG) log(...parts);
}
function errorMessage(err) {
  return err && err.message ? err.message : String(err);
}
var QR = (() => {
  const SIZE = 29;
  const DATA_CODEWORDS = 44;
  const EC_CODEWORDS = 26;
  const MAX_BYTES = 42;
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGalois() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 256) x ^= 285;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }
  const GENERATOR = (function buildGenerator() {
    let g = [1];
    for (let i = 0; i < EC_CODEWORDS; i++) {
      const next = new Array(g.length + 1).fill(0);
      for (let j = 0; j < g.length; j++) {
        next[j] ^= g[j];
        next[j + 1] ^= gfMul(g[j], EXP[i]);
      }
      g = next;
    }
    return g;
  })();
  function encodeData(bytes) {
    if (bytes.length > MAX_BYTES) throw new Error(`QR payload too long (${bytes.length} > ${MAX_BYTES})`);
    const bits = [];
    const pushBits = (value, length) => {
      for (let i = length - 1; i >= 0; i--) bits.push(value >>> i & 1);
    };
    pushBits(4, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const capacityBits = DATA_CODEWORDS * 8;
    for (let i = 0; i < 4 && bits.length < capacityBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let value = 0;
      for (let j = 0; j < 8; j++) value = value << 1 | bits[i + j];
      data.push(value);
    }
    let padIndex = 0;
    while (data.length < DATA_CODEWORDS) data.push(padIndex++ % 2 === 0 ? 236 : 17);
    return data;
  }
  function reedSolomon(data) {
    const remainder = new Uint8Array(EC_CODEWORDS);
    for (const byte of data) {
      const factor = byte ^ remainder[0];
      remainder.copyWithin(0, 1);
      remainder[EC_CODEWORDS - 1] = 0;
      if (factor !== 0) {
        for (let i = 0; i < EC_CODEWORDS; i++) remainder[i] ^= gfMul(GENERATOR[i + 1], factor);
      }
    }
    return Array.from(remainder);
  }
  function formatBits(mask) {
    const data = 0 << 3 | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = rem << 1 ^ (rem >>> 9) * 1335;
    return (data << 10 | rem) ^ 21522;
  }
  const ALIGN_CENTERS = [6, 22];
  function createBaseMatrix() {
    const m = Array.from({ length: SIZE }, () => new Uint8Array(SIZE));
    const fixed = Array.from({ length: SIZE }, () => new Uint8Array(SIZE));
    const setFixed = (r, c, dark) => {
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return;
      m[r][c] = dark ? 1 : 0;
      fixed[r][c] = 1;
    };
    for (const [fr, fc] of [[0, 0], [0, SIZE - 7], [SIZE - 7, 0]]) {
      for (let r = fr - 1; r <= fr + 7; r++) {
        for (let c = fc - 1; c <= fc + 7; c++) {
          const dr = r - fr;
          const dc = c - fc;
          const inside = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          let dark = false;
          if (inside) {
            const ring = dr === 0 || dr === 6 || dc === 0 || dc === 6;
            const core = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
            dark = ring || core;
          }
          setFixed(r, c, dark);
        }
      }
    }
    for (let i = 8; i <= SIZE - 9; i++) {
      setFixed(6, i, i % 2 === 0);
      setFixed(i, 6, i % 2 === 0);
    }
    for (const r of ALIGN_CENTERS) {
      for (const c of ALIGN_CENTERS) {
        if (r === 6 && c === 6 || r === 6 && c === SIZE - 7 || r === SIZE - 7 && c === 6) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFixed(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }
    return { m, fixed, setFixed };
  }
  function drawFormat(m, mask) {
    const bits = formatBits(mask);
    for (let i = 0; i < 15; i++) {
      const bit = bits >>> i & 1;
      if (i < 6) m[i][8] = bit;
      else if (i < 8) m[i + 1][8] = bit;
      else m[SIZE - 15 + i][8] = bit;
      if (i < 8) m[8][SIZE - i - 1] = bit;
      else if (i < 9) m[8][15 - i] = bit;
      else m[8][15 - i - 1] = bit;
    }
    m[SIZE - 8][8] = 1;
  }
  function maskBit(mask, r, c) {
    switch (mask) {
      case 0:
        return (r + c) % 2 === 0;
      case 1:
        return r % 2 === 0;
      case 2:
        return c % 3 === 0;
      case 3:
        return (r + c) % 3 === 0;
      case 4:
        return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5:
        return r * c % 2 + r * c % 3 === 0;
      case 6:
        return (r * c % 2 + r * c % 3) % 2 === 0;
      case 7:
        return ((r + c) % 2 + r * c % 3) % 2 === 0;
      default:
        return false;
    }
  }
  function buildMatrix(codewords, mask) {
    const { m, fixed } = createBaseMatrix();
    drawFormat(m, 0);
    for (let i = 0; i < 15; i++) {
      if (i < 6) fixed[i][8] = 1;
      else if (i < 8) fixed[i + 1][8] = 1;
      else fixed[SIZE - 15 + i][8] = 1;
      if (i < 8) fixed[8][SIZE - i - 1] = 1;
      else if (i < 9) fixed[8][15 - i] = 1;
      else fixed[8][15 - i - 1] = 1;
    }
    fixed[SIZE - 8][8] = 1;
    const totalBits = codewords.length * 8;
    let bitIndex = 0;
    let row = SIZE - 1;
    let direction = -1;
    for (let col = SIZE - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (; ; ) {
        for (let k = 0; k < 2; k++) {
          const c = col - k;
          if (!fixed[row][c]) {
            let bit = 0;
            if (bitIndex < totalBits) bit = codewords[bitIndex >> 3] >>> 7 - (bitIndex & 7) & 1;
            bitIndex++;
            if (maskBit(mask, row, c)) bit ^= 1;
            m[row][c] = bit;
          }
        }
        row += direction;
        if (row < 0 || row >= SIZE) {
          row -= direction;
          direction = -direction;
          break;
        }
      }
    }
    drawFormat(m, mask);
    return m;
  }
  function penalty(m) {
    let score = 0;
    for (let r = 0; r < SIZE; r++) {
      let run = 1;
      for (let c = 1; c <= SIZE; c++) {
        if (c < SIZE && m[r][c] === m[r][c - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
    }
    for (let c = 0; c < SIZE; c++) {
      let run = 1;
      for (let r = 1; r <= SIZE; r++) {
        if (r < SIZE && m[r][c] === m[r - 1][c]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
    }
    for (let r = 0; r < SIZE - 1; r++) {
      for (let c = 0; c < SIZE - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }
    const P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const P = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    const checkLine = (get) => {
      for (let i = 0; i + 11 <= SIZE; i++) {
        let m1 = true;
        let m = true;
        for (let k = 0; k < 11; k++) {
          const v = get(i + k);
          if (v !== P1[k]) m1 = false;
          if (v !== P[k]) m = false;
        }
        if (m1) score += 40;
        if (m) score += 40;
      }
    };
    for (let r = 0; r < SIZE; r++) checkLine((c) => m[r][c]);
    for (let c = 0; c < SIZE; c++) checkLine((r) => m[r][c]);
    let dark = 0;
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) dark += m[r][c];
    const percent = dark * 100 / (SIZE * SIZE);
    score += Math.floor(Math.abs(percent - 50) / 5) * 10;
    return score;
  }
  function matrixFor(text) {
    const bytes = Array.from(Buffer.from(String(text), "utf8"));
    const data = encodeData(bytes);
    const ec = reedSolomon(data);
    const codewords = data.concat(ec);
    let best = null;
    let bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const m = buildMatrix(codewords, mask);
      const score = penalty(m);
      if (score < bestScore) {
        bestScore = score;
        best = m;
      }
    }
    return best;
  }
  function svg(text) {
    const m = matrixFor(text);
    const quiet = 4;
    const view = SIZE + quiet * 2;
    let pathData = "";
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (m[r][c]) pathData += `M${c + quiet} ${r + quiet}h1v1h-1z`;
      }
    }
    return `<svg xmlns="http://www.w.org/2000/svg" viewBox="0 0 ${view} ${view}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect width="${view}" height="${view}" fill="#ffffff"/><path d="${pathData}" fill="#0b0d12"/></svg>`;
  }
  return { matrixFor, svg };
})();
function generateQrSvg(text) {
  return QR.svg(text);
}
function getLocalIPv4s() {
  const candidates = [];
  let interfaces = {};
  try {
    interfaces = os.networkInterfaces();
  } catch {
    return [];
  }
  for (const [name, addresses] of Object.entries(interfaces)) {
    const lower = String(name).toLowerCase();
    for (const addr of addresses || []) {
      const family = typeof addr.family === "string" ? addr.family : addr.family === 4 ? "IPv4" : "IPv6";
      if (family !== "IPv4" || addr.internal) continue;
      if (!addr.address || addr.address.startsWith("169.254.")) continue;
      let score = 0;
      if (/wi-?fi|wlan|wireless|무선/.test(lower)) score += 50;
      else if (/ethernet|이더넷|^en|^eth/.test(lower)) score += 40;
      if (/vethernet|wsl|hyper-v|virtualbox|vbox|vmware|vmnet|docker|tailscale|zerotier|tun|tap|loopback|bluetooth|hamachi|radmin|npcap|teredo/.test(lower)) {
        score -= 100;
      }
      if (/^192\.168\./.test(addr.address)) score += 30;
      else if (/^10\./.test(addr.address)) score += 20;
      else if (/^172\.(1[6-9]|2\d|3[01])\./.test(addr.address)) score += 15;
      else score -= 10;
      candidates.push({ address: addr.address, score });
    }
  }
  candidates.sort((a, b) => b.score - a.score || a.address.localeCompare(b.address));
  const result = [];
  for (const candidate of candidates) {
    if (!result.includes(candidate.address)) result.push(candidate.address);
  }
  return result;
}
module.exports = {
  DEBUG,
  envPort: envPort,
  stamp,
  log: log,
  vlog: vlog,
  errorMessage: errorMessage,
  generateQrSvg: generateQrSvg,
  getLocalIPv4s: getLocalIPv4s
};
