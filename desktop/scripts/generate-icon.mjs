import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const iconDir = new URL("../src-tauri/icons/", import.meta.url);
const iconPath = new URL("icon.png", iconDir);
const size = 512;
const rows = [];

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function setPixel(buffer, x, red, green, blue, alpha = 255) {
  const i = 1 + x * 4;
  buffer[i] = red;
  buffer[i + 1] = green;
  buffer[i + 2] = blue;
  buffer[i + 3] = alpha;
}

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

function drawRect(x0, y0, x1, y1, color) {
  for (let y = Math.max(0, y0); y < Math.min(size, y1); y += 1) {
    const row = rows[y];
    for (let x = Math.max(0, x0); x < Math.min(size, x1); x += 1) {
      setPixel(row, x, ...color);
    }
  }
}

const white = [238, 250, 246, 255];
const accent = [66, 220, 190, 255];

drawRect(144, 128, 194, 322, white);
drawRect(318, 128, 368, 322, white);
drawRect(194, 296, 318, 346, white);
drawRect(206, 346, 306, 386, accent);
drawRect(238, 178, 274, 260, accent);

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

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0);
ihdr.writeUInt32BE(size, 4);
ihdr[8] = 8;
ihdr[9] = 6;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const idat = deflateSync(Buffer.concat(rows));
const png = Buffer.concat([
  signature,
  chunk("IHDR", ihdr),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);

mkdirSync(iconDir, { recursive: true });
writeFileSync(iconPath, png);
console.log(`generated ${iconPath.pathname} (${png.length} bytes)`);
