// Recolor plane sprites: replace red tones with faction ink colors
// Preserves shading (lightness) and alpha of each pixel.

const fs = require('fs');
const path = require('path');

const PLANE_DIR = path.join(__dirname, 'assets', 'planes');
const FACTION_COLORS = [
  { ink: [0x2d, 0x6a, 0x4f], inkDark: [0x1b, 0x43, 0x32] }, // 綠洲
  { ink: [0x9b, 0x22, 0x26], inkDark: [0x6a, 0x14, 0x18] }, // 赤沙
  { ink: [0x1d, 0x4e, 0x89], inkDark: [0x12, 0x30, 0x55] }, // 蒼岩
  { ink: [0xb4, 0x53, 0x09], inkDark: [0x7c, 0x3a, 0x06] }, // 琥珀
];

// --- Minimal PNG parser/writer ---

function readPNG(filePath) {
  const buf = fs.readFileSync(filePath);
  const sig = buf.subarray(0, 8);
  // Verify PNG signature
  if (sig[0] !== 0x89 || sig[1] !== 0x50 || sig[2] !== 0x4e || sig[3] !== 0x47) {
    throw new Error('Not a PNG file');
  }

  let offset = 8;
  let width, height, bitDepth, colorType, interlace;
  const chunks = [];

  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + len);
    const crc = buf.readUInt32BE(offset + 8 + len);
    offset += 12 + len;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[11];
    }
    chunks.push({ type, data, crc });
  }

  // Find IDAT chunks and decode
  const idatData = Buffer.concat(chunks.filter(c => c.type === 'IDAT').map(c => c.data));

  const zlib = require('zlib');
  const raw = zlib.inflateSync(idatData);

  // Parse raw image data into pixels
  // colorType 6 = RGBA, bitDepth 8
  if (colorType !== 6 || bitDepth !== 8) {
    throw new Error(`Unsupported PNG: colorType=${colorType}, bitDepth=${bitDepth}`);
  }

  const pixels = new Uint8ClampedArray(width * height * 4);
  let srcOff = 0;
  let dstOff = 0;

  for (let y = 0; y < height; y++) {
    const filter = raw[srcOff++];
    // Only handle filter type 0 (None) and type 1 (Sub) for simplicity
    if (filter === 0) {
      for (let x = 0; x < width * 4; x++) {
        pixels[dstOff++] = raw[srcOff++];
      }
    } else if (filter === 1) {
      for (let i = 0; i < width * 4; i++) {
        const left = i >= 4 ? pixels[dstOff - 4] : 0;
        pixels[dstOff] = (raw[srcOff] + left) & 0xff;
        srcOff++;
        dstOff++;
      }
    } else if (filter === 2) {
      for (let i = 0; i < width * 4; i++) {
        const up = y > 0 ? pixels[dstOff - width * 4] : 0;
        pixels[dstOff] = (raw[srcOff] + up) & 0xff;
        srcOff++;
        dstOff++;
      }
    } else if (filter === 3) {
      for (let i = 0; i < width * 4; i++) {
        const left = i >= 4 ? pixels[dstOff - 4] : 0;
        const up = y > 0 ? pixels[dstOff - width * 4] : 0;
        pixels[dstOff] = (raw[srcOff] + ((left + up) >> 1)) & 0xff;
        srcOff++;
        dstOff++;
      }
    } else if (filter === 4) {
      for (let i = 0; i < width * 4; i++) {
        const left = i >= 4 ? pixels[dstOff - 4] : 0;
        const up = y > 0 ? pixels[dstOff - width * 4] : 0;
        const upLeft = (i >= 4 && y > 0) ? pixels[dstOff - width * 4 - 4] : 0;
        pixels[dstOff] = (raw[srcOff] + left + up - upLeft) & 0xff;
        srcOff++;
        dstOff++;
      }
    }
  }

  return { width, height, pixels, chunks, origBuf: buf };
}

function writePNG(width, height, pixels, chunks) {
  const zlib = require('zlib');

  // Re-encode with filter type 0 (None)
  const raw = Buffer.alloc(height * (1 + width * 4));
  let srcOff = 0;
  let dstOff = 0;
  for (let y = 0; y < height; y++) {
    raw[dstOff++] = 0; // No filter
    for (let x = 0; x < width * 4; x++) {
      raw[dstOff++] = pixels[srcOff++];
    }
  }

  const compressed = zlib.deflateSync(raw);

  // CRC32
  function crc32(data) {
    const table = [];
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      table[i] = c >>> 0;
    }
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
      crc = table[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function writeChunk(type, data) {
    const out = Buffer.alloc(12 + data.length);
    out.writeUInt32BE(data.length, 0);
    type.split('').forEach((ch, i) => out[i + 4] = ch.charCodeAt(0));
    data.copy(out, 8);
    out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type), data])), 8 + data.length);
    return out;
  }

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = chunks.find(c => c.type === 'IHDR');
  const iend = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

  const idatChunk = writeChunk('IDAT', compressed);
  const ihdrChunk = writeChunk('IHDR', ihdr.data);

  // Keep other chunks (like tEXt for metadata) except IDAT
  const otherChunks = chunks
    .filter(c => c.type !== 'IDAT' && c.type !== 'IHDR')
    .map(c => writeChunk(c.type, c.data));

  return Buffer.concat([sig, ihdrChunk, idatChunk, ...otherChunks, iend]);
}

// --- Color conversion ---

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return [h, s, l];
}

function hslToRgb(h, s, l) {
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1/6) return p + (q - p) * 6 * t;
      if (t < 1/2) return q;
      if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1/3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1/3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function isRedDominated(r, g, b) {
  // Red is dominant: R > G and R > B by a margin, and R is significant
  return r > g + 25 && r > b + 25 && r > 80;
}

function recolorPixel(r, g, b, targetHue, height, y) {
  const [h, s, l] = rgbToHsl(r, g, b);

  // Apply vertical gradient: top uses lighter tone, bottom uses darker tone
  // Blend factor: 0 at top, 1 at bottom
  const vPos = height > 1 ? y / (height - 1) : 0.5;
  const darkenedL = l * (1 - vPos * 0.35); // Darken up to 35% toward bottom

  const [nr, ng, nb] = hslToRgb(targetHue, s, Math.max(0, Math.min(1, darkenedL)));
  return [nr, ng, nb];
}

// --- Main ---

async function main() {
  for (let side = 0; side < 4; side++) {
    const srcPath = path.join(PLANE_DIR, `p${side}.png`);
    const faction = FACTION_COLORS[side];

    console.log(`Processing p${side}.png → faction ${side}`);

    const { width, height, pixels, chunks } = readPNG(srcPath);

    // Get target hue from faction ink color
    const [targetHue] = rgbToHsl(...faction.ink);

    // Process pixels
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2], a = pixels[i + 3];
      if (a < 10) continue; // Skip transparent pixels

      if (isRedDominated(r, g, b)) {
        const y = Math.floor((i / 4) / width);
        const [nr, ng, nb] = recolorPixel(r, g, b, targetHue, height, y);
        pixels[i] = nr;
        pixels[i + 1] = ng;
        pixels[i + 2] = nb;
      }
    }

    const outBuf = writePNG(width, height, pixels, chunks);
    fs.writeFileSync(srcPath, outBuf);
    console.log(`  Written ${srcPath}`);
  }
  console.log('Done!');
}

main().catch(err => { console.error(err); process.exit(1); });
