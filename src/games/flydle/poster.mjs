// Rebuild the social image and homepage thumbnail from the same local game art.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
const folder = new URL('../../../public/games/flydle/', import.meta.url);
const svg = async (name) =>
  (
    await readFile(new URL(name + '.svg', name === 'fly' ? import.meta.url : folder), 'utf8')
  ).replace('<svg ', '<svg preserveAspectRatio="none" ');
const kitchen = await svg('kitchen'),
  fly = await svg('fly'),
  sticks = await svg('sticks');
const place = (svg, x, y, w, h) =>
  svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const poster = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 720 560">
<defs>
 <path id="spark" d="M0 -25 Q3 -3 19 0 Q3 4 0 25 Q-3 4 -19 0 Q-3 -4 0 -25" stroke="#33232a" stroke-width="3.4" stroke-linejoin="round" fill="#fff6ab"/>
</defs>
${place(kitchen, -31, 0, 780, 560)}
<path fill="#fff7ce" opacity=".22" d="M0 0H720V560H0Z"/>
<g transform="translate(0 -6)">
<path d="M-30 362C64 327 159 430 181 352C202 277 82 298 134 357C169 397 247 351 275 300" fill="none" stroke="#251d22" stroke-width="6" stroke-dasharray="12 16" stroke-linecap="round"/>
<g transform="rotate(-13 348 243)">
${place(fly, 188, 95, 330, 275)}
<path d="M225 138q-24 6-27 28M213 120q-19 4-29 20M178 228l-21 6M191 246l-14 8" fill="none" stroke="#271f24" stroke-width="6" stroke-linecap="round"/>
</g>
<g transform="translate(514,320) rotate(22) scale(1.45)">${place(sticks, 0, -16, 460, 32)}</g>
<g transform="translate(477,371) rotate(43) scale(1.45)">${place(sticks, 0, -16, 460, 32)}</g>
</g>
<g xmlns:xlink="http://www.w3.org/1999/xlink">
<use xlink:href="#spark" transform="translate(137 178) scale(.83)"/><use xlink:href="#spark" transform="translate(551 127) scale(1.15)"/>
<use xlink:href="#spark" transform="translate(581 105) scale(.49)"/><use xlink:href="#spark" transform="translate(345 415) scale(.8)"/>
</g></svg>`;
await sharp(Buffer.from(poster))
  .webp({ quality: 91 })
  .toFile(new URL('poster.webp', folder).pathname);
