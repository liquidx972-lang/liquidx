// Renders the extension icons, static/icons/icon-{16,32,48,128}.png, from
// assets/logo.svg: a rounded sage tile carrying the cream "lx" mark.
// Each size is drawn at 4x and scaled down, which keeps the edges clean.
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

const SOURCE = 'assets/logo.svg';
const SUPERSAMPLE = 4;
// The toolbar sizes enlarge the mark inside the tile so it stays legible;
// 128 follows the Chrome Web Store layout (96px artwork inside 16px of
// transparent padding).
const SIZES = [
  { size: 16, art: 16, mark: 1.3 },
  { size: 32, art: 32, mark: 1.18 },
  { size: 48, art: 48, mark: 1.06 },
  { size: 128, art: 96, mark: 1 },
];

const source = readFileSync(SOURCE, 'utf8');
const canvas = Number(/viewBox="0 0 ([\d.]+) /.exec(source)?.[1]);
const tile = /<rect\b[^>]*\brx="([\d.]+)"[^>]*\bfill="([^"]+)"/.exec(source);
const mark = /<path\b[^>]*\bfill="([^"]+)"[^>]*\bd="([^"]+)"/.exec(source);
if (!canvas || !tile || !mark) throw new Error(`${SOURCE}: expected one rounded <rect> and one <path>`);

/** The logo with its mark scaled about the centre of the tile. */
function logo(markScale) {
  const c = canvas / 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas}" height="${canvas}" viewBox="0 0 ${canvas} ${canvas}">`
    + `<rect width="${canvas}" height="${canvas}" rx="${tile[1]}" fill="${tile[2]}"/>`
    + `<path fill="${mark[1]}" transform="translate(${c} ${c}) scale(${markScale}) translate(${-c} ${-c})" d="${mark[2]}"/>`
    + '</svg>',
  );
}

mkdirSync('static/icons', { recursive: true });
for (const { size, art, mark: markScale } of SIZES) {
  const big = await sharp(logo(markScale)).resize(art * SUPERSAMPLE, art * SUPERSAMPLE).png().toBuffer();
  const pad = (size - art) / 2;
  await sharp(big)
    .resize(art, art, { kernel: 'lanczos3' })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(`static/icons/icon-${size}.png`);
}

console.log('icons written to static/icons/');
