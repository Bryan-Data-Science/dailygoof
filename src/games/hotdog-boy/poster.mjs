import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('sky.svg', import.meta.url), 'utf8');
const sky = source
  .slice(0, source.indexOf('<g id="catcher"'))
  .replace('viewBox="0 -130 800 630"', 'width="1440" height="1120" viewBox="80 0 640 500"');
const svg =
  sky.replace('<g id="face"', '<g id="face" transform="rotate(-38 400 293)"') +
  '<use href="#frank" transform="translate(400 250) rotate(57) scale(1.59) translate(-400 -350)"/></svg>';
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(new URL('../../../public/games/hotdog-boy/poster.webp', import.meta.url).pathname);
