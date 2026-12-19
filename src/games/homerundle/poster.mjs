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
 <path d="M236 223L-40 200L86 244L-100 275L100 299L22 325L217 327L79 405L291 366Z" fill="#ff6a32" stroke="#322032" stroke-width="6" stroke-linejoin="round"/>
 <path d="M250 245L88 225L164 264L-4 270L162 299L96 313H239L173 354L263 335Z" fill="#ffde42"/>
 <g transform="rotate(-12 342 265)">${await place('mascot', 158, 68, 364, 364, import.meta.url)}</g>
 <path d="M743 155Q567 122 486 240Q513 284 590 302Q558 204 743 155Z" fill="#fff4a4" opacity=".92"/>
 <path d="M744 123Q564 102 484 221M730 182Q596 192 548 247" fill="none" stroke="#fffdf1" stroke-width="10" stroke-linecap="round"/>
 <path d="M707 151Q560 140 512 225" stroke="#f89522" stroke-width="7" fill="none" stroke-linecap="round"/>
 <g transform="translate(488 245) rotate(37)">${await place('bat', 0, -41, 528, 84)}</g>
 <g fill="#ffe447" stroke="#2e2026" stroke-width="4" stroke-linejoin="round"><path d="M501 228L476 167L506 188L523 139L535 184L581 174L547 209L573 232L526 222Z"/><path d="M135 118L141 142L163 149L141 156L135 180L128 156L107 149L128 142ZM463 367L469 388L488 394L469 400L463 422L457 400L440 394L457 388Z"/></g>
</svg>`;
await sharp(Buffer.from(poster)).webp({ quality: 90 }).toFile(new URL('poster.webp', dir).pathname);
