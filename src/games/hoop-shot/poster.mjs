import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const court = await readFile(new URL('court.svg', import.meta.url), 'utf8');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 800 622" fill="none" stroke-linecap="round" stroke-linejoin="round">
<g transform="scale(1 1.3)">${court}</g>
<path d="M-20 326Q262-44 580 282" stroke="#fffdda" stroke-width="17" stroke-dasharray="16 43"/>
<rect x="724" y="85" width="44" height="365" rx="10" fill="#f8f7ed" stroke="#231a37" stroke-width="14"/>
<path d="M430 329L486 552H618L690 329" fill="#fff" opacity=".27"/>
<path d="M430 329L486 552H618L690 329M481 329L453 416L553 552M539 329L472 495L514 552M596 329L492 552M661 329L550 552M635 329L660 414L554 552M575 329L636 495L601 552M519 329L614 552M445 329L560 552" stroke="#fff7e3" stroke-width="10"/>
<rect x="398" y="304" width="330" height="40" rx="15" stroke="#231a37" stroke-width="13" fill="#ff5024"/>
<use href="#orange" transform="translate(267 293) rotate(24) scale(10.6)"/>
</svg>`;
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(new URL('../../../public/games/hoop-shot/poster.webp', import.meta.url).pathname);
