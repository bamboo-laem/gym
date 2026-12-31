// Draws the app icon and writes each size that iOS and the manifest need. Run with: npm run icons
// Phones remember an icon by its file name, so a new design needs new names.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const back = '#151a1f';
// Four workouts, each a little higher, and the last one is today's.
const bars = [[96, 120, '#2a343e'], [180, 164, '#2a343e'], [264, 216, '#4b5d6e'], [348, 280, '#7aa5c1']]
  .map(([x, height, color]) => `<rect x="${x}" y="${396 - height}" width="68" height="${height}" rx="12" fill="${color}"/>`);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path fill="${back}" d="M0 0h512v512H0z"/>${bars.join('')}</svg>`;

writeFileSync('public/gym-icon.svg', svg);
for (const size of [180, 192, 512])
  await sharp(Buffer.from(svg)).resize(size).flatten({ background: back }).png().toFile(`public/gym-icon-${size}.png`);
