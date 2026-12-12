// One Image: The Fridge at 3 A.M. — "The Leftovers' Strike".
// Procedural PNG, Node stdlib only (zlib), deterministic, no network.
// The food nobody ate has unionised: pizza, rice tub, yogurt, half a
// lemon and a sausage picket the middle shelf, signs held high:
// "EAT US OR LOSE US" and "DAY 9". One frame, one two-second joke.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const W = 1024, H = 757;
const px = new Uint8Array(W * H * 3);
type RGB = [number, number, number];
const C = {
  wall: [16, 28, 58] as RGB, wallHi: [28, 46, 88] as RGB,
  shelf: [150, 175, 205] as RGB, shelfEdge: [210, 228, 245] as RGB,
  glow: [255, 214, 130] as RGB, cream: [252, 244, 220] as RGB,
  crust: [222, 158, 74] as RGB, cheese: [250, 199, 84] as RGB,
  pep: [178, 52, 44] as RGB, rice: [246, 242, 230] as RGB,
  tub: [90, 160, 200] as RGB, yogurt: [245, 120, 160] as RGB,
  lemon: [250, 220, 70] as RGB, lemonIn: [252, 240, 150] as RGB,
  sausage: [165, 70, 55] as RGB, sign: [252, 250, 240] as RGB,
  ink: [30, 30, 40] as RGB, stick: [150, 105, 60] as RGB,
  milk: [240, 246, 252] as RGB, cap: [70, 120, 210] as RGB,
  jar: [120, 190, 120] as RGB, egg: [250, 248, 240] as RGB,
  dark: [10, 16, 36] as RGB, blush: [250, 150, 150] as RGB,
};
function set(x: number, y: number, c: RGB, a = 1) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = px[i] * (1 - a) + c[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + c[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + c[2] * a;
}
function rect(x: number, y: number, w: number, h: number, c: RGB, a = 1) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c, a);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB, a = 1) {
  for (let y = cy - ry; y <= cy + ry; y++)
    for (let x = cx - rx; x <= cx + rx; x++) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (d <= 1) set(x, y, c, a);
    }
}
function circle(cx: number, cy: number, r: number, c: RGB, a = 1) {
  ellipse(cx, cy, r, r, c, a);
}
function tri(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, c: RGB) {
  const minX = Math.min(x1, x2, x3), maxX = Math.max(x1, x2, x3);
  const minY = Math.min(y1, y2, y3), maxY = Math.max(y1, y2, y3);
  const area = (x2 - x1) * (y3 - y1) - (x3 - x1) * (y2 - y1);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const w1 = ((x2 - x) * (y3 - y) - (x3 - x) * (y2 - y)) / area;
      const w2 = ((x3 - x) * (y1 - y) - (x1 - x) * (y3 - y)) / area;
      const w3 = 1 - w1 - w2;
      if (w1 >= 0 && w2 >= 0 && w3 >= 0) set(x, y, c);
    }
}
function line(x1: number, y1: number, x2: number, y2: number, c: RGB, t = 5) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let s = 0; s <= steps; s++)
    circle(x1 + (x2 - x1) * s / steps, y1 + (y2 - y1) * s / steps, t / 2, c);
}
// Tiny 5x7 bitmap font, scaled up for the picket signs.
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
function text(s: string, cx: number, y: number, scale: number, c: RGB) {
  const w = s.length * 6 * scale - scale;
  let x = cx - w / 2;
  for (const ch of s) {
    const g = FONT[ch] ?? FONT[' '];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === '1') rect(x + col * scale, y + r * scale, scale, scale, c);
    x += 6 * scale;
  }
}
function eyes(cx: number, cy: number, gap: number, r = 7) {
  circle(cx - gap, cy, r, C.ink); circle(cx + gap, cy, r, C.ink);
  circle(cx - gap + 2, cy - 2, 2, C.cream); circle(cx + gap + 2, cy - 2, 2, C.cream);
}
function mouth(cx: number, cy: number, w = 26) {
  ellipse(cx, cy, w / 2, w / 3, [90, 30, 35]);
  ellipse(cx, cy + w / 6, w / 3, w / 6, C.blush);
}
function sign(cx: number, top: number, w: number, h: number, lines: string[], scale: number) {
  rect(cx - 4, top + h, 8, 120, C.stick);
  rect(cx - w / 2 - 4, top - 4, w + 8, h + 8, C.stick);
  rect(cx - w / 2, top, w, h, C.sign);
  lines.forEach((ln, i) =>
    text(ln, cx, top + 14 + i * (7 * scale + 12), scale, C.ink));
}

// ---- Scene: night-blue fridge, one warm pool of light, picket line ----
rect(0, 0, W, H, C.wall);
for (let y = 0; y < H; y++) rect(0, y, W, 1, C.wallHi, 0.35 * (1 - y / H));
// Fridge frame + door seal shadow
rect(0, 0, 26, H, C.dark); rect(W - 26, 0, 26, H, C.dark);
rect(0, 0, W, 22, C.dark); rect(0, H - 26, W, 26, C.dark);
// Warm light cone from the top bulb
for (let y = 22; y < 640; y++) {
  const half = 90 + (y - 22) * 0.62;
  rect(512 - half, y, half * 2, 1, C.glow, 0.10 * (1 - y / 760));
}
circle(512, 44, 26, C.glow); circle(512, 44, 15, C.cream);
text('3 A.M.', 512, 84, 4, C.cream);
// Back-shelf silhouettes: milk bottle, jar, eggs — the audience
rect(96, 300, 64, 150, C.milk, 0.85); rect(112, 272, 32, 30, C.cap, 0.9);
rect(96, 352, 64, 44, C.cap, 0.55); eyes(128, 330, 14, 5);
rect(862, 330, 74, 120, C.jar, 0.8); rect(862, 314, 74, 18, C.crust, 0.9);
eyes(899, 378, 15, 5);
for (let i = 0; i < 4; i++) ellipse(196 + i * 46, 428, 20, 25, C.egg, 0.9);
rect(172, 442, 196, 16, C.tub, 0.8);
// Shelves
rect(26, 452, W - 52, 14, C.shelf); rect(26, 452, W - 52, 4, C.shelfEdge);
rect(26, 656, W - 52, 14, C.shelf); rect(26, 656, W - 52, 4, C.shelfEdge);
ellipse(512, 660, 430, 16, C.dark, 0.35); // shadow under picketers

// Signs first (poles behind the characters)
sign(300, 120, 320, 118, ['EAT US OR', 'LOSE US'], 5);
sign(742, 150, 220, 92, ['DAY 9'], 6);

// Pizza slice, front and centre, chanting loudest
tri(512, 640, 420, 452, 604, 452, C.cheese);
ellipse(512, 452, 96, 26, C.crust);
circle(478, 510, 20, C.pep); circle(548, 540, 20, C.pep); circle(505, 580, 17, C.pep);
line(438, 520, 392, 452, C.cheese, 13); // arm up to the sign pole
line(586, 520, 640, 462, C.cheese, 13);
eyes(512, 500, 24, 8); mouth(512, 538, 34);
ellipse(468, 528, 13, 8, C.blush, 0.7); ellipse(556, 528, 13, 8, C.blush, 0.7);

// Rice tub, left, lid ajar like a hard hat
rect(196, 540, 150, 116, C.tub);
rect(186, 524, 170, 22, C.shelfEdge);
ellipse(271, 524, 78, 20, C.rice);
circle(238, 514, 17, C.rice); circle(282, 508, 20, C.rice); circle(312, 516, 15, C.rice);
line(206, 580, 158, 512, C.tub, 13); line(336, 580, 378, 520, C.tub, 13);
eyes(271, 584, 24, 8); mouth(271, 618, 30);

// Yogurt cup, right of pizza, spoon raised like a flag
tri(668, 656, 644, 540, 756, 540, C.yogurt);
ellipse(700, 540, 58, 15, C.cream);
rect(652, 556, 96, 18, C.cream, 0.85);
line(742, 540, 786, 462, C.shelfEdge, 9); ellipse(792, 452, 14, 20, C.shelfEdge);
line(652, 590, 612, 540, C.yogurt, 12);
eyes(700, 600, 20, 7); mouth(700, 630, 26);

// Half a lemon, far right, sour about everything
ellipse(862, 606, 62, 52, C.lemon);
ellipse(862, 606, 48, 39, C.lemonIn);
for (let k = 0; k < 6; k++) {
  const a = k * Math.PI / 3 + 0.4;
  line(862, 606, 862 + 44 * Math.cos(a), 606 + 35 * Math.sin(a), C.lemon, 5);
}
line(812, 610, 772, 556, C.lemon, 12);
eyes(862, 592, 18, 6); mouth(862, 622, 22);

// Sausage, far left, marching in place
ellipse(112, 596, 34, 62, C.sausage);
ellipse(112, 540, 30, 18, [190, 92, 72]);
line(84, 600, 48, 548, C.sausage, 12); line(140, 600, 176, 552, C.sausage, 12);
eyes(112, 578, 15, 6); mouth(112, 606, 24);
line(96, 654, 84, 676, C.sausage, 11); line(128, 654, 144, 672, C.sausage, 11);

// Feet / marching motion ticks along the shelf
for (const fx of [240, 316, 470, 552, 676, 726, 836, 888])
  ellipse(fx, 662, 20, 6, C.dark, 0.45);
// Cold breath puffs — it is a fridge, after all
for (const [bx, by] of [[352, 470], [640, 452], [800, 520]] as const) {
  circle(bx, by, 13, C.cream, 0.35); circle(bx + 16, by - 8, 10, C.cream, 0.3);
  circle(bx - 15, by - 6, 9, C.cream, 0.3);
}

// ---- PNG encoder (filter 0 rows, zlib deflate, CRC32) ----
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`entry.png ${W}x${H} ${png.length} bytes -> ${outDir}`);
