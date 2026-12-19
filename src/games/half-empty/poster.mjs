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
<use href="#spark" transform="translate(53 244) scale(1.5)"/>
<use href="#spark" transform="translate(646 137) scale(1.3)"/>
<use href="#spark" transform="translate(131 146)"/>
<g stroke="#233047" stroke-width="9" stroke-linejoin="round">
 <path d="M399 152H634L602 435H434Z" fill="url(#glass-shine)"/>
 <path d="M414 273H620L601 428H435Z" fill="url(#lemonade)" stroke="none"/>
 <ellipse cx="517" cy="273" rx="103" ry="13" fill="#fff887" stroke="#ec9413" stroke-width="5"/>
 <path d="M399 152H634L602 435H434Z" fill="none"/>
 <path d="M436 194L454 344M457 369L459 389" stroke="#fff" stroke-width="14" stroke-linecap="round"/>
 <ellipse cx="516" cy="152" rx="123" ry="14" fill="#e8ffff"/>
 <rect x="433" y="425" width="170" height="14" rx="6" fill="#cff5ff" stroke-width="7"/>
</g>
<use href="#slice" transform="translate(612 401) rotate(-10) scale(1.06)"/>
<use href="#sunny" transform="translate(238 307) rotate(-10) scale(1.97)"/>
</svg>`;
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(new URL('../../../public/games/half-empty/poster.webp', import.meta.url).pathname);
