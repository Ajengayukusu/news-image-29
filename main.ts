// THE WORLD IN ONE PAGE - Sunday 29 November 2026.
// A newspaper front page drawn purely by code: a 5x7 bitmap font defined
// below, a pixel canvas, and a hand-written PNG encoder (node:zlib only).
// No network, no external assets, no external fonts. Deterministic output:
// the same bytes on every run.

import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const WIDTH = 1024;
const HEIGHT = 1024;

// ---- palette ----
const PAPER: [number, number, number] = [245, 240, 230];
const INK: [number, number, number] = [18, 18, 18];
const GREY: [number, number, number] = [90, 86, 78];
const RED: [number, number, number] = [150, 30, 25];

// ---- canvas ----
const canvas = new Uint8Array(WIDTH * HEIGHT * 3);
for (let i = 0; i < WIDTH * HEIGHT; i++) {
  canvas[i * 3] = PAPER[0];
  canvas[i * 3 + 1] = PAPER[1];
  canvas[i * 3 + 2] = PAPER[2];
}

function setPixel(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return;
  const i = (y * WIDTH + x) * 3;
  canvas[i] = c[0];
  canvas[i + 1] = c[1];
  canvas[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setPixel(xx, yy, c);
  }
}

function hRule(x: number, y: number, w: number, thick: number, c: [number, number, number] = INK): void {
  fillRect(x, y, w, thick, c);
}

function vRule(x: number, y: number, h: number, thick: number, c: [number, number, number] = INK): void {
  fillRect(x, y, thick, h, c);
}

// ---- 5x7 bitmap font (each row is a 5-bit value, bit 4 = leftmost pixel) ----
type Glyph = [number, number, number, number, number, number, number];
const FONT: Record<string, Glyph> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  a: [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
  b: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
  c: [0x00, 0x00, 0x0e, 0x10, 0x10, 0x10, 0x0e],
  d: [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
  e: [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e],
  f: [0x06, 0x08, 0x1e, 0x08, 0x08, 0x08, 0x08],
  g: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  h: [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
  i: [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
  j: [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  k: [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
  l: [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  m: [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x15],
  n: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
  o: [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
  p: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10],
  q: [0x00, 0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01],
  r: [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  s: [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
  t: [0x08, 0x08, 0x1e, 0x08, 0x08, 0x09, 0x06],
  u: [0x00, 0x00, 0x11, 0x11, 0x11, 0x13, 0x0d],
  v: [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  w: [0x00, 0x00, 0x11, 0x11, 0x15, 0x15, 0x0a],
  x: [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  y: [0x00, 0x00, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  z: [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x0c, 0x0c],
  ',': [0x00, 0x00, 0x00, 0x00, 0x0c, 0x04, 0x08],
  ':': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x0c, 0x00],
  ';': [0x00, 0x0c, 0x0c, 0x00, 0x0c, 0x04, 0x08],
  '-': [0x00, 0x00, 0x00, 0x0e, 0x00, 0x00, 0x00],
  "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
  '"': [0x0a, 0x0a, 0x00, 0x00, 0x00, 0x00, 0x00],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '+': [0x00, 0x04, 0x04, 0x0e, 0x04, 0x04, 0x00],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  '=': [0x00, 0x00, 0x1f, 0x00, 0x1f, 0x00, 0x00],
  '*': [0x00, 0x04, 0x15, 0x0e, 0x15, 0x04, 0x00],
  '#': [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
};

function drawChar(x: number, y: number, scale: number, c: [number, number, number], ch: string): void {
  const g = FONT[ch] ?? FONT['?']!;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) {
      if ((g[row]! >> (4 - col)) & 1) {
        fillRect(x + col * scale, y + row * scale, scale, scale, c);
      }
    }
  }
}

function textWidth(text: string, scale: number, tracking: number = scale): number {
  return text.length * (5 * scale + tracking) - tracking;
}

function drawText(x: number, y: number, scale: number, c: [number, number, number], text: string, tracking: number = scale): void {
  for (let i = 0; i < text.length; i++) {
    drawChar(x + i * (5 * scale + tracking), y, scale, c, text[i]!);
  }
}

function drawTextCentered(cx: number, y: number, scale: number, c: [number, number, number], text: string): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, scale, c, text);
}

// Greedy word wrap; returns the lines.
function wrapText(text: string, maxWidth: number, scale: number, tracking: number = scale): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const trial = line === '' ? word : line + ' ' + word;
    if (textWidth(trial, scale, tracking) <= maxWidth) {
      line = trial;
    } else {
      if (line !== '') lines.push(line);
      line = word;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

// Draw wrapped text; returns the y just below the last line.
function drawParagraph(x: number, y: number, scale: number, lineGap: number, maxWidth: number, c: [number, number, number], text: string, tracking: number = scale): number {
  const lines = wrapText(text, maxWidth, scale, tracking);
  const lineHeight = 7 * scale + lineGap;
  for (let i = 0; i < lines.length; i++) {
    drawText(x, y + i * lineHeight, scale, c, lines[i]!, tracking);
  }
  return y + lines.length * lineHeight;
}

// ---- PNG encoder (RGB, filter 0, zlib level 9) ----
const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, payload: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + payload.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, payload.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(payload, 8);
  const crcInput = new Uint8Array(4 + payload.length);
  crcInput.set(out.subarray(4, 8 + payload.length));
  view.setUint32(8 + payload.length, crc32(crcInput));
  return out;
}

function encodePng(): Uint8Array {
  const signature = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = new Uint8Array(13);
  const iv = new DataView(ihdr.buffer);
  iv.setUint32(0, WIDTH);
  iv.setUint32(4, HEIGHT);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  const raw = new Uint8Array(HEIGHT * (1 + WIDTH * 3));
  for (let y = 0; y < HEIGHT; y++) {
    raw[y * (1 + WIDTH * 3)] = 0;
    raw.set(canvas.subarray(y * WIDTH * 3, (y + 1) * WIDTH * 3), y * (1 + WIDTH * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const parts = [signature, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', new Uint8Array(0))];
  const total = parts.reduce((n, p) => n + p.length, 0);
  const png = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    png.set(p, at);
    at += p.length;
  }
  return png;
}

// ---- layout ----
const MARGIN = 36;
const PAGE_W = WIDTH - MARGIN * 2; // 952

// Masthead.
drawTextCentered(WIDTH / 2, 36, 6, INK, 'THE WORLD IN ONE PAGE');
hRule(MARGIN, 88, PAGE_W, 5);
drawTextCentered(WIDTH / 2, 102, 3, RED, 'SUNDAY 29 NOVEMBER 2026');
drawText(MARGIN, 104, 2, GREY, 'No. 29');
hRule(MARGIN, 132, PAGE_W, 2);

// Lead story: Spain votes.
drawTextCentered(WIDTH / 2, 146, 4, INK, 'SPAIN VOTES IN SNAP ELECTION');
hRule(MARGIN, 182, PAGE_W, 1, GREY);
drawParagraph(
  MARGIN, 190, 2, 5, PAGE_W, INK,
  'Polls open 09:00 to 20:00 CET for 38.7 million voters. All 350 seats in Congress are contested, with 176 needed for a majority.',
);
hRule(MARGIN, 236, PAGE_W, 3);

// Three-column story grid.
const COL_W = 300;
const COL_X = [MARGIN, MARGIN + 326, MARGIN + 652];
const ROW_Y = [248, 472, 696];
const ROW_H = 224;

interface Story {
  kicker: string;
  headline: string;
  body: string;
}

const STORIES: Story[] = [
  {
    kicker: 'TAIWAN',
    headline: 'KMT WINS LOCAL ELECTIONS',
    body: 'KMT takes 11 of 22 mayor and county posts; DPP 10, one independent. The nuclear referendum passes 62%: 7,434,677 yes to 4,557,768 no, ending the phase-out. Beijing: no change across the strait.',
  },
  {
    kicker: 'LOS ANGELES',
    headline: 'M5.0 QUAKE RATTLES COAST',
    body: 'A magnitude 5.0 earthquake strikes off Manhattan Beach on Saturday morning, followed by at least 40 aftershocks, including M4.5 and M4.6. A ceiling falls at LAX. No major damage or casualties are reported.',
  },
  {
    kicker: 'IRAN - HORMUZ',
    headline: 'TWO MORE TANKERS HIT MINES',
    body: 'Two more tankers explode and catch fire after striking mines near the port of Khasab, as tensions in the Strait of Hormuz keep rising.',
  },
  {
    kicker: 'KUWAIT',
    headline: 'TWO ITALIAN ENGINEERS KILLED',
    body: 'Two Italian Rheinmetall technicians are killed by falling debris from an intercepted drone at a military site on Thursday. One Kuwaiti and one Pakistani are injured.',
  },
  {
    kicker: 'DAVIS CUP',
    headline: 'SPAIN REACH THE FINAL',
    body: 'Spain beat Britain 2-0 in Bologna on Saturday. Jodar defeats Norrie 6-2, 7-5 and Alcaraz beats Fery 6-2, 6-1.',
  },
  {
    kicker: 'BLACK FRIDAY',
    headline: 'ONLINE SALES HIT $13.1BN',
    body: 'US online spending rises 11% to a record $13.1 billion, Adobe Analytics reports.',
  },
  {
    kicker: 'CRYPTO',
    headline: 'TRUMP-BACKED TOKEN HALVES',
    body: 'The World Liberty token backed by the Trump family falls about 50% overnight.',
  },
  {
    kicker: 'CLOUD ONE',
    headline: 'HACKERS BREACH US AIR FORCE CLOUD',
    body: 'Hackers break into Cloud One, the US Air Force main cloud platform run by Microsoft, Amazon, Oracle and Alphabet, Reuters reports.',
  },
  {
    kicker: 'ISRAEL',
    headline: 'NETANYAHU OFFERS ROTATION DEAL',
    body: 'Netanyahu is ready to let rival Gadi Eisenkot serve as prime minister first in a unity government rotation deal. The two meet for coalition talks this week.',
  },
];

function drawStory(x: number, y: number, story: Story): void {
  // Kicker: white text on a black bar.
  const barH = 24;
  fillRect(x, y, COL_W, barH, INK);
  drawText(x + 8, y + 5, 2, PAPER, story.kicker);
  let yy = y + barH + 8;
  // Headline, up to two lines.
  yy = drawParagraph(x, yy, 2, 4, COL_W, INK, story.headline);
  yy += 4;
  // Body, drawn with tighter tracking so long words wrap less wastefully.
  drawParagraph(x, yy, 2, 4, COL_W, INK, story.body, 1);
}

for (let row = 0; row < 3; row++) {
  for (let col = 0; col < 3; col++) {
    drawStory(COL_X[col]!, ROW_Y[row]!, STORIES[row * 3 + col]!);
  }
  if (row < 2) hRule(MARGIN, ROW_Y[row]! + ROW_H, PAGE_W, 1, GREY);
}
// Column rules.
vRule(COL_X[1]! - 13, ROW_Y[0]!, ROW_Y[2]! + ROW_H - ROW_Y[0]!, 1, GREY);
vRule(COL_X[2]! - 13, ROW_Y[0]!, ROW_Y[2]! + ROW_H - ROW_Y[0]!, 1, GREY);

// Footer briefs.
const FOOTER_Y = ROW_Y[2]! + ROW_H + 4;
hRule(MARGIN, FOOTER_Y, PAGE_W, 3);
drawText(MARGIN, FOOTER_Y + 12, 2, RED, 'ALSO TODAY');
drawParagraph(
  MARGIN, FOOTER_Y + 34, 2, 4, PAGE_W, INK,
  "Macy's 100th Thanksgiving parade marches after a storm delay. New Zealand vote ends in deadlock. F1 Qatar: every driver must pit twice. WHO warns of measles gaps in South-East Asia.",
);

// ---- main: write entry.png deterministically ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? './out';
mkdirSync(outDir, { recursive: true });
// Clean only the contents of the output directory, never the directory itself.
for (const entry of readdirSync(outDir, { withFileTypes: true })) {
  if (entry.isFile()) unlinkSync(join(outDir, entry.name));
}
writeFileSync(join(outDir, 'entry.png'), encodePng());
