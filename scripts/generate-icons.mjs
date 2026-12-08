import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BUILD_DIR = path.resolve(process.cwd(), 'build');
fs.mkdirSync(BUILD_DIR, { recursive: true });

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const sr = r / 255;
  const sg = g / 255;
  const sb = b / 255;
  const sa = clamp(a, 0, 1);

  const dr = buf[idx] / 255;
  const dg = buf[idx + 1] / 255;
  const db = buf[idx + 2] / 255;
  const da = buf[idx + 3] / 255;

  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;

  const outR = (sr * sa + dr * da * (1 - sa)) / outA;
  const outG = (sg * sa + dg * da * (1 - sa)) / outA;
  const outB = (sb * sa + db * da * (1 - sa)) / outA;

  buf[idx] = Math.round(clamp(outR * 255, 0, 255));
  buf[idx + 1] = Math.round(clamp(outG * 255, 0, 255));
  buf[idx + 2] = Math.round(clamp(outB * 255, 0, 255));
  buf[idx + 3] = Math.round(clamp(outA * 255, 0, 255));
}

// Signed distance to a rounded box
function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

// Signed distance to a line segment
function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = clamp((pax * bax + pay * bay) / (bax * bax + bay * bay), 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

/**
 * Renders a sleek dark frosted-glass Pomodoro icon with a coral progress arc and minute hand.
 */
function renderIcon(size, isTray = false) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 1.5 / size;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Normalized coords in [-1, 1]
      const nx = ((x + 0.5) / size) * 2 - 1;
      const ny = ((y + 0.5) / size) * 2 - 1;
      const idx = (y * size + x) * 4;

      if (!isTray) {
        // Dark squircle background
        const dBox = sdRoundedBox(nx, ny, 0.86, 0.86, 0.42);
        const bgAlpha = 1 - smoothstep(-aa, aa, dBox);
        if (bgAlpha > 0) {
          // Subtle top-to-bottom charcoal gradient
          const grad = clamp((ny + 1) * 0.5, 0, 1);
          const bgR = 30 - grad * 12;
          const bgG = 32 - grad * 13;
          const bgB = 40 - grad * 14;
          blendPixel(rgba, idx, bgR, bgG, bgB, bgAlpha);

          // Subtle inner rim highlight
          const rimDist = Math.abs(dBox + 0.025);
          const rimAlpha = (1 - smoothstep(0, 0.025 + aa, rimDist)) * bgAlpha * 0.22;
          blendPixel(rgba, idx, 255, 255, 255, rimAlpha);
        }
      } else {
        // Tray icon: dark circular disc for crisp contrast on both light & dark taskbars
        const dDisc = Math.hypot(nx, ny) - 0.92;
        const discAlpha = 1 - smoothstep(-aa * 1.4, aa * 1.4, dDisc);
        blendPixel(rgba, idx, 24, 26, 33, discAlpha);
      }

      // Ring geometry
      const r = Math.hypot(nx, ny);
      const ringRadius = isTray ? 0.62 : 0.54;
      const ringHalfWidth = isTray ? 0.14 : 0.095;
      const dRing = Math.abs(r - ringRadius) - ringHalfWidth;

      // Subtle track ring
      const trackAlpha = (1 - smoothstep(-aa, aa, dRing)) * 0.22;
      blendPixel(rgba, idx, 255, 255, 255, trackAlpha);

      // Active coral arc (270 degrees starting at 12 o'clock clockwise)
      // Angle: 0 at 12 o'clock, increasing clockwise in [0, 2*PI)
      let angle = Math.atan2(nx, -ny);
      if (angle < 0) angle += Math.PI * 2;
      const arcEnd = Math.PI * 1.5; // 75% filled

      let dArc = dRing;
      if (angle > arcEnd) {
        // Distance to rounded caps at 0 and arcEnd
        const cap0 = Math.hypot(nx - 0, ny - (-ringRadius)) - ringHalfWidth;
        const cap1 = Math.hypot(
          nx - Math.sin(arcEnd) * ringRadius,
          ny - (-Math.cos(arcEnd) * ringRadius)
        ) - ringHalfWidth;
        dArc = Math.min(cap0, cap1);
      }

      const arcAlpha = 1 - smoothstep(-aa, aa, dArc);
      if (arcAlpha > 0) {
        const t = clamp(angle / arcEnd, 0, 1);
        // Coral to warm amber gradient
        const cr = 255;
        const cg = 92 + t * 48;
        const cb = 84 + t * 18;
        blendPixel(rgba, idx, cr, cg, cb, arcAlpha);
      }

      // Center dot & clock hand (12 o'clock to ~2 o'clock)
      const handWidth = isTray ? 0.1 : 0.068;
      const dHand = sdSegment(nx, ny, 0, 0, 0.22, -0.22) - handWidth;
      const handAlpha = 1 - smoothstep(-aa, aa, dHand);
      blendPixel(rgba, idx, 248, 250, 252, handAlpha);

      const dCenter = r - (isTray ? 0.13 : 0.095);
      const centerAlpha = 1 - smoothstep(-aa, aa, dCenter);
      blendPixel(rgba, idx, 255, 114, 98, centerAlpha);
    }
  }

  return encodePNG(size, size, rgba);
}

/**
 * Wraps PNG buffers of various sizes into a valid Windows .ico container.
 */
function encodeICO(pngEntries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: 1 = ICO
  header.writeUInt16LE(pngEntries.length, 4);

  const dirEntries = [];
  let offset = 6 + pngEntries.length * 16;

  for (const { size, data } of pngEntries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0; // color palette
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngEntries.map((e) => e.data)]);
}

const icon256 = renderIcon(256, false);
const icon64 = renderIcon(64, false);
const icon48 = renderIcon(48, false);
const icon32 = renderIcon(32, false);
const icon16 = renderIcon(16, false);
const tray32 = renderIcon(32, true);

fs.writeFileSync(path.join(BUILD_DIR, 'icon.png'), icon256);
fs.writeFileSync(path.join(BUILD_DIR, 'tray-icon.png'), tray32);
fs.writeFileSync(
  path.join(BUILD_DIR, 'icon.ico'),
  encodeICO([
    { size: 16, data: icon16 },
    { size: 32, data: icon32 },
    { size: 48, data: icon48 },
    { size: 64, data: icon64 },
    { size: 256, data: icon256 },
  ])
);

console.log('Generated build/icon.png, build/tray-icon.png, and build/icon.ico');
