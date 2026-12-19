import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const art = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 800 622" fill="none">
<g transform="translate(-445 -4) scale(2.32)">${await art('forest.svg')}</g>
${await art('targets.svg')}
<use href="#wolf" transform="translate(287 92) rotate(-9) scale(3.29)"/>
<use href="#bush" transform="translate(362 515) scale(3.6)"/>
<g transform="translate(579 297) rotate(9)" stroke-linecap="round">
 <defs><path id="aim" d="M0-95a95 95 0 1 1-.01 0M0-132v70M0 62v70M-132 0h70M62 0h70M0 0h.1"/></defs>
 <use href="#aim" stroke="#21182f" stroke-width="29"/>
 <use href="#aim" stroke="#fff5cf" stroke-width="14"/>
</g></svg>`;
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(new URL('../../../public/games/high-moon/poster.webp', import.meta.url).pathname);
