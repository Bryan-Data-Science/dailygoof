import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

for (const [slug,box,hero] of [
  ['cat-burglar','0 0 800 580','<use href="#sack" transform="translate(510 428) rotate(14) scale(2.55)"/><use href="#kitten" color="#ff9e38" transform="translate(343 470) rotate(-9) scale(5)"/>'],
  ['wave-jumper','0 40 745 493','<use href="#breaker" transform="translate(472 355) scale(1.68)"/><use href="#jumper" transform="translate(290 353) rotate(12) scale(2.2)"/>'],
  ['hypnotize','0 0 800 580','<path d="M260-15L383 246" stroke="#ffda3d" stroke-width="18"/><use href="#clockwork" transform="translate(415 298) rotate(-23) scale(2.43)"/>'],
]){
  let scene=await readFile('src/games/'+slug+'/scene.svg','utf8');
  if(slug==='hypnotize')scene=scene.split('<g id="spiral"')[0]+'<g transform="translate(400 280)" opacity=".13">'+Array.from({length:20},(_,i)=>'<use href="#ray" transform="rotate('+18*i+')"/>').join('')+'</g>';
  if(slug==='wave-jumper')scene=scene.replace(/<use id="surfer"[^>]+>/,'');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="${box}" preserveAspectRatio="xMidYMid slice" stroke-linecap="round" stroke-linejoin="round" fill="none">${scene}${hero}</svg>`;
  await sharp(Buffer.from(svg)).webp({quality:91}).toFile('public/games/'+slug+'/poster.webp');
}
