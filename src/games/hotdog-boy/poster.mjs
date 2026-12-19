import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const source = await readFile(new URL('sky.svg', import.meta.url), 'utf8');
const dog = source.slice(source.indexOf('<g id="sausage"'), source.indexOf('<g id="front"'));
const svg =
  source
    .slice(0, source.indexOf('<g id="grip"'))
    .replace(
      'viewBox="0 0 800 500"',
      'width="1440" height="1120" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice"',
    ) +
  `
<path d="M218 470L252 237L300 485M337 480L392 212L454 492M488 474L554 165L593 476" fill="#fffdeb" opacity=".64"/>
<g transform="translate(400 234) rotate(-13) scale(1.63) translate(-400 -350)">${dog}</g>
<g fill="#ffdc30" stroke="#40202a" stroke-width="6" stroke-linejoin="round">
<path d="M141 106l12 35 36 9-36 10-12 34-11-34-34-10 34-9Z M615 255l13 41 39 12-39 11-13 37-12-37-38-11 38-12Z"/>
</g>
<g transform="translate(400 394) scale(1.32) translate(-400 -353)">${source.slice(source.indexOf('<g id="grip"'), source.indexOf('<g id="sausage"'))}${source.slice(source.indexOf('<g id="front"'), source.indexOf('</svg>'))}</g></svg>`;
await sharp(Buffer.from(svg))
  .webp({ quality: 90 })
  .toFile(new URL('../../../public/games/hotdog-boy/poster.webp', import.meta.url).pathname);
