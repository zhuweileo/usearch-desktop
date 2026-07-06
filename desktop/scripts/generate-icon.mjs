import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const iconDir = new URL("../src-tauri/icons/", import.meta.url);
const iconPath = new URL("icon.png", iconDir);
const icoPath = new URL("icon.ico", iconDir);
const baseSize = 512;

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function scale(value, size) {
  return Math.round((value / baseSize) * size);
}

function setPixel(buffer, x, red, green, blue, alpha = 255) {
  const i = 1 + x * 4;
  buffer[i] = red;
  buffer[i + 1] = green;
  buffer[i + 2] = blue;
  buffer[i + 3] = alpha;
}

function buildRows(size) {
  const rows = [];

  for (let y = 0; y < size; y += 1) {
    const row = Buffer.alloc(1 + size * 4);
    row[0] = 0;
    for (let x = 0; x < size; x += 1) {
      const dx = x - size / 2;
      const dy = y - size / 2;
      const distance = Math.sqrt(dx * dx + dy * dy) / (size / 2);
      const t = Math.min(1, (x + y) / (size * 2));
      let red = lerp(15, 20, t);
      let green = lerp(42, 160, t);
      let blue = lerp(58, 145, t);
      if (distance > 0.92) {
        red = 18;
        green = 22;
        blue = 28;
      }
      setPixel(row, x, red, green, blue);
    }
    rows.push(row);
  }

  return rows;
}

function drawRect(rows, size, x0, y0, x1, y1, color) {
  for (let y = Math.max(0, y0); y < Math.min(size, y1); y += 1) {
    const row = rows[y];
    for (let x = Math.max(0, x0); x < Math.min(size, x1); x += 1) {
      setPixel(row, x, ...color);
    }
  }
}

function crc32(buffer) {
  let crc = -1;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, "ascii");
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function generatePng(size) {
  const rows = buildRows(size);
  const white = [238, 250, 246, 255];
  const accent = [66, 220, 190, 255];

  drawRect(rows, size, scale(144, size), scale(128, size), scale(194, size), scale(322, size), white);
  drawRect(rows, size, scale(318, size), scale(128, size), scale(368, size), scale(322, size), white);
  drawRect(rows, size, scale(194, size), scale(296, size), scale(318, size), scale(346, size), white);
  drawRect(rows, size, scale(206, size), scale(346, size), scale(306, size), scale(386, size), accent);
  drawRect(rows, size, scale(238, size), scale(178, size), scale(274, size), scale(260, size), accent);

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.concat(rows))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function generateIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  const entries = [];
  let offset = header.length + images.length * 16;

  for (const image of images) {
    const entry = Buffer.alloc(16);
    entry[0] = image.size >= 256 ? 0 : image.size;
    entry[1] = image.size >= 256 ? 0 : image.size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(image.png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += image.png.length;
  }

  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

const png = generatePng(baseSize);
const ico = generateIco(
  [16, 32, 48, 64, 128, 256].map((size) => ({
    size,
    png: generatePng(size),
  })),
);

mkdirSync(iconDir, { recursive: true });
writeFileSync(iconPath, png);
writeFileSync(icoPath, ico);
console.log(`generated ${iconPath.pathname} (${png.length} bytes)`);
console.log(`generated ${icoPath.pathname} (${ico.length} bytes)`);
