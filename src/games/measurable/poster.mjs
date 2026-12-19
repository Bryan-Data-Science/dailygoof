import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const scene = await readFile(new URL('stand.svg', import.meta.url), 'utf8');
const defs = scene.slice(scene.indexOf('<defs>'), scene.indexOf('</defs>') + 7);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 720 560">
${defs}
<rect width="720" height="560" fill="url(#sky)"/>
<path d="M0 171Q50 105 99 162Q157 133 204 208H0M720 227Q685 193 651 226Q597 176 549 253H720" fill="#fffdf1"/>
<path d="M0 372Q69 276 140 343Q205 307 277 402Q478 402 568 347Q670 293 720 366V560H0" fill="#7bcf88"/>
<path d="M0 430H720V560H0Z" fill="url(#cloth)"/>
<use href="#spark" transform="translate(100 268) scale(1.8)"/>
<use href="#spark" transform="translate(593 175) scale(1.4)"/>
<use href="#spark" transform="translate(172 154)"/>
<use href="#slice" transform="translate(569 380) rotate(-10) scale(1.36)"/>
<use href="#sunny" transform="translate(338 302) rotate(-10) scale(2.16)"/>
</svg>`;
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(new URL('../../../public/games/measurable/poster.webp', import.meta.url).pathname);
