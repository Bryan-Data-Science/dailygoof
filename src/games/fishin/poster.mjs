import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const sea = await readFile(new URL('sea.svg', import.meta.url), 'utf8');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 800 622" fill="none" stroke-linecap="round">
<g transform="translate(0 -146) scale(1 1.52)">${sea}</g>
<use href="#gold" transform="translate(380 370) rotate(-12) scale(5.6)"/>
<path d="M668 0V268C668 344 745 310 731 255L709 277" stroke="#181937" stroke-width="32" stroke-linejoin="round"/>
<path d="M668 0V268C668 344 745 310 731 255L709 277" stroke="#fff" stroke-width="16" stroke-linejoin="round"/>
<circle cx="668" cy="176" r="29" fill="#ff6350" stroke="#181937" stroke-width="11"/>
</svg>`;
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(new URL('../../../public/games/fishin/poster.webp', import.meta.url).pathname);
