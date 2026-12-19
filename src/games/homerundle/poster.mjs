import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
const dir = new URL('../../../public/games/homerundle/', import.meta.url);
async function place(file, x, y, width, height, base = dir) {
  const svg = await readFile(new URL(file + '.svg', base), 'utf8');
  return svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
}
const poster = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 720 560">
 ${await place('park', -120, -20, 960, 600)}
 <path d="M0 0H720V560H0Z" fill="#fff5c7" opacity=".21"/>
 <g fill="none" stroke-linecap="round">
  <path fill="#ff9e1c" d="M338 261Q400 46 764 95Q522 116 455 323Z"/>
  <path fill="#ffe545" d="M343 257Q429 47 788 98Q502 124 440 318Z"/>
  <path fill="#fffde3" d="M354 250Q424 94 688 103Q509 110 396 288Z"/>
  <path stroke="#fffde3" stroke-width="10" d="M305 217Q368 97 545 73M452 253Q518 152 704 127M501 269Q569 190 664 178"/>
  <path stroke="#fd9528" stroke-width="7" d="M472 255Q523 175 644 151"/>
  <path stroke="#fffed9" stroke-width="11" d="M-15 266L85 278M7 335L94 332M28 200L99 221"/>
 </g>
 <g transform="rotate(-9 188 280)">${await place('mascot', 28, 102, 330, 330, import.meta.url)}</g>
 <g transform="translate(340 237) rotate(27) scale(1 1.68)">${await place('bat', 0, -31, 390, 62)}</g>
</svg>`;
await sharp(Buffer.from(poster)).webp({ quality: 90 }).toFile(new URL('poster.webp', dir).pathname);
