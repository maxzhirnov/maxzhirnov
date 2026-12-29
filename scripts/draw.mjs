// Nearest-neighbor RGB PNG encoder for Node 24, without native dependencies.
import { crc32, deflateSync } from 'node:zlib';

function uint(value) {
  const buf = Buffer.alloc(4);
  buf.writeUInt32BE(value);
  return buf;
}

function chunk(tag, data) {
  const payload = Buffer.concat([Buffer.from(tag), data]);
  return Buffer.concat([uint(data.length), payload, uint(crc32(payload))]);
}

function png() {
  const width = W * 3,
    height = H * 3;
  const stride = 1 + width * 3;
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (Math.floor(y / 3) * W + Math.floor(x / 3)) * 3;
      img.copy(pixels, y * stride + 1 + x * 3, offset, offset + 3);
    }
  }
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([uint(width), uint(height), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

let W, H, img, seed;
const start = (w, h) => {
  W = w;
  H = h;
  img = Buffer.alloc(w * h * 3);
  seed = 671;
};
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const r = (n) => Math.floor(rand() * n);
const rgb = (c) => [c >> 16, (c >> 8) & 255, c & 255];
const mix = (a, b, t) => {
  t = Math.min(1, Math.max(0, t));
  let [x, y, z] = rgb(b);
  return rgb(a).reduce((s, c, i) => s * 256 + Math.round(c * (1 - t) + [x, y, z][i] * t), 0);
};
const grad = (a, t) => {
  t = Math.min(a.length - 1, Math.max(0, t * (a.length - 1)));
  let i = t | 0;
  return mix(a[i], a[i + 1] ?? a[i], t - i);
};
const dot = (x, y, c) => {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  let k = 3 * (y * W + x);
  img[k] = c >> 16;
  img[k + 1] = c >> 8;
  img[k + 2] = c;
};
const get = (x, y) => img.readUIntBE(3 * (y * W + x), 3);
function box(x, y, w, h, c) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c);
}
function disk(x, y, a, c) {
  for (let i = -a; i <= a; i++) {
    let b = Math.round(Math.sqrt(a * a - i * i));
    box(x - b, y + i, b * 2 + 1, 1, c);
  }
}
function star(x, y, c, size = 1) {
  box(x - size, y, size * 2 + 1, 1, c);
  box(x, y - size, 1, size * 2 + 1, c);
}
const night = 0x101632,
  snow = 0xfff4db;
const font = {
  ' ': '00',
  ',': '00 00 00 00 00 01 01 10',
  '-': '000 000 000 111',
  0: '01110 10001 10011 10101 11001 10001 01110',
  1: '010 110 010 010 010 010 111',
  2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11110 00001 00001 01110 00001 00001 11110',
  4: '00010 00110 01010 10010 11111 00010 00010',
  5: '11111 10000 10000 11110 00001 00001 11110',
  6: '01111 10000 10000 11110 10001 10001 01110',
  7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00001 11110',
  A: '01110 10001 10001 11111 10001 10001 10001',
  B: '11110 10001 10001 11110 10001 10001 11110',
  C: '01111 10000 10000 10000 10000 10000 01111',
  D: '11110 10001 10001 10001 10001 10001 11110',
  E: '11111 10000 10000 11110 10000 10000 11111',
  F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01111 10000 10000 10111 10001 10001 01111',
  I: '111 010 010 010 010 010 111',
  J: '00111 00010 00010 00010 00010 10010 01100',
  L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001',
  N: '10001 11001 11001 10101 10011 10011 10001',
  O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000',
  R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110',
  T: '11111 00100 00100 00100 00100 00100 00100',
  U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100',
  Y: '10001 10001 01010 00100 00100 00100 00100',
};
function label(t, x, y, size, c) {
  for (let ch of t) {
    let rows = font[ch].split(' ');
    rows.forEach((s, j) =>
      [...s].forEach((v, i) => {
        if (v === '1') box(x + size * i, y + size * j, size, size, c);
      }),
    );
    x += (rows[0].length + 1) * size;
  }
}

export function draw({ months: dates, label: caption }, months) {
  const initials = dates.map((d) => d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })[0]);
  const height = (v) => (v === 0 ? 0 : Math.max(2, Math.round((62 * v) / Math.max(...months))));
  if (Math.max(...months) > 9999) throw Error('Month exceeds the four-digit label width');
  const num = months.reduce((a, b) => a + b).toLocaleString('en-US');
  // Twilight, stars and distant buildings.
  start(512, 104);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let v = Math.max(0, 1 - Math.abs(x - 340) / 240);
      dot(
        x,
        y,
        mix(0x17193e, grad([0x171d50, 0x413882, 0x8e5897, 0xf39484], (Math.floor(y / 3) * 3) / 82), v),
      );
    }
  for (let i = 0; i < 176; i++) {
    let x = r(W),
      y = r(65);
    if (x < 151 && y > 9) continue;
    dot(x, y, mix(get(x, y), snow, rand() * 0.84));
  }
  for (let [x, y] of [
    [15, 14],
    [134, 28],
    [171, 34],
    [295, 15],
    [325, 36],
    [377, 11],
    [487, 18],
  ])
    star(x, y, 0xffddb5);
  disk(249, 29, 12, 0xffe6ba);
  disk(254, 25, 11, get(265, 25));
  for (let i = 0; i < 2; i++)
    for (let x = 0; x < 512; ) {
      let w = 4 + r(11),
        h = 3 + r(i ? 15 : 31),
        c = mix(0x1b1b42, i ? 0x28275c : 0x564081, Math.max(0, 1 - Math.abs(x - 340) / 230));
      box(x, 81 - h, w, h, c);
      if (!r(4)) box(x + 2, 74 - h, 1, 7, c);
      for (let j = 2; j < h; j += 3)
        for (let k = 1; k < w - 1; k += 3) if (r(4) === 1) dot(x + k, 81 - j, mix(c, 0xec99a1, 0.38));
      x += w + 1;
    }
  box(0, 81, 512, 23, night);
  label(num, 25, 17, 3, snow);
  label('CONTRIBUTIONS', 25, 49, 1, 0xffaa8b);
  label(caption, 13, 89, 1, 0xcac9ec);
  months.forEach((v, i) => {
    let x = 154 + i * 29,
      h = height(v),
      a = 81 - h;
    let color = grad([0xb6b8ff, 0x86c8f7, 0xffb3a5, 0xffdf8d], h / 62);
    box(x - 1, a - 1, 22, h + 1, night);
    box(x, a, 20, h, 0x353461);
    if (h) box(x, a, 20, 2, color);
    for (let j = a + 4; j < 81; j += 3)
      for (let k = 2; k < 19; k += 3) box(x + k, j, 2, 1, mix(0x34336b, color, 0.3 + rand() * 0.7));
    let s = String(v);
    label(s, x + 11 - s.length * 3, a - 11, 1, 0x282052);
    label(s, x + 10 - s.length * 3, a - 12, 1, snow);
    label(initials[i], x + 8, 89, 1, 0xd4d8ff);
  });
  const desktop = png();
  // Keep the windows identical on narrow screens by sampling each tower.
  const src = img;
  start(284, 146);
  for (let y = 0; y < 42; y++)
    for (let x = 0; x < W; x++) {
      dot(x, y, grad([0x121739, 0x171d50], y / 42));
    }
  label(num, num.length > 5 ? 21 : 10, num.length > 5 ? 19 : 15, num.length > 5 ? 1 : 2, snow);
  label('CONTRIBUTIONS', 72, 19, 1, 0xffaa8b);
  label(caption, 156, 19, 1, 0xcac9ec);
  for (let y = 42; y < H; y++)
    for (let x = 0; x < W; x++) {
      let sx = x + 100,
        sy = y - 42;
      let base = mix(
        0x17193e,
        grad([0x171d50, 0x413882, 0x8e5897, 0xf39484], (Math.floor(sy / 3) * 3) / 82),
        Math.max(0, 1 - Math.abs(sx - 270) / 245),
      );
      if (sy < 81) dot(x, y, !r(220) ? 0xaba7d6 : base);
      else dot(x, y, night);
    }
  disk(76, 68, 11, 0xffe6ba);
  disk(81, 65, 10, 0x3c3374);
  months.forEach((v, i) => {
    let x = 9 + i * 23,
      h = height(v),
      a = 81 - h;
    for (let j = a - 1; j < 81; j++)
      for (let k = 0; k < 14; k++)
        dot(x + k, j + 42, src.readUIntBE(3 * (j * 512 + 154 + i * 29 + k), 3));
    label(String(v), x + 9 - String(v).length * 3, a + 30, 1, snow);
    label(initials[i], x + 5, 131, 1, 0xd4d8ff);
  });
  return [desktop, png()];
}
