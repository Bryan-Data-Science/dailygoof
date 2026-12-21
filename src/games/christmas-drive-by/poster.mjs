import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const asset = (file) => readFile(new URL(file, import.meta.url), 'utf8');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 800 622" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <g transform="scale(1 1.2)">${await asset('sky.svg')}</g>
 ${await asset('sleigh.svg')}
 <use href="#ridge" transform="translate(0 190)"/>
 <use href="#pine" transform="translate(70 661) scale(1.35)"/>
 <use href="#pine" transform="translate(760 650) scale(1.8)"/>
 <g transform="translate(270 389) rotate(-6)">
  <path d="M115-108Q265 5 372-61" stroke="#ffce63" stroke-width="7"/>
  <use href="#sled" transform="scale(2.18)"/>
  <g transform="translate(346 -30) scale(1.65)" color="#fc3947">
   <use href="#hoof" transform="translate(-23 -6) rotate(66)"/>
   <use href="#hoof" transform="translate(12 -5) rotate(-42)"/>
   <use href="#stag"/>
   <use href="#hoof" transform="translate(-24 -7) rotate(32)"/>
   <use href="#hoof" transform="translate(14 -6) rotate(-73)"/>
  </g>
 </g>
 <use href="#parcel" transform="translate(329 527) rotate(10) scale(2.5)"/>
 <use href="#starlet" transform="translate(196 442) scale(2)"/>
 <use href="#starlet" transform="translate(480 410) scale(1.65)"/>
</svg>`;
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(
    new URL('../../../public/games/christmas-drive-by/poster.webp', import.meta.url).pathname,
  );
