// Renders the images shown when the site is shared (1200x630):
//   public/og.png             the home page: name, intro sentence and photo
//   public/og/<post id>.jpg   one per post: type, title, description and thumbnail
// Uses the bundled Schibsted Grotesk font through fontconfig, so set that up before sharp loads.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as yaml from 'js-yaml';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
process.env.FONTCONFIG_FILE = path.join(ROOT, 'scripts/og/fonts.conf');
const { default: sharp } = await import('sharp');

const W = 1200;
const H = 630;
const PAD = 80;
const FONT = `font-family="Schibsted Grotesk"`;
const C = { bg: '#f6f7f9', ink: '#15171c', muted: '#5a606b', rule: '#dce0e6' };
const TYPES = {
  work: { label: 'Work', color: '#c9560e' },
  university: { label: 'University', color: '#0f8a6a' },
  personal: { label: 'Personal', color: '#2b55e0' },
};

const hero = JSON.parse(await fs.readFile(path.join(ROOT, 'src/content/hero.json'), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function wrap(text, maxChars, maxLines = Infinity) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && (line + ' ' + word).length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/[\s,.;:]*\S*$/, '') + '…';
    return kept;
  }
  return lines;
}

/** The three timeline bars and the site address, bottom left. */
const footer = `
  <g transform="translate(${PAD} ${H - PAD - 30})">
    <rect x="0" y="0" width="34" height="8" rx="4" fill="#0f8a6a"/>
    <rect x="13" y="12" width="39" height="8" rx="4" fill="#c9560e"/>
    <rect x="8" y="24" width="29" height="8" rx="4" fill="#2b55e0"/>
  </g>
  <text x="${PAD + 72}" y="${H - PAD - 4}" ${FONT} font-size="28" font-weight="500" fill="${C.muted}">arne.depeuter.org</text>`;

function roundedMask(w, h, r = 8) {
  return Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`);
}

async function rounded(input, w, h, fit = 'cover') {
  let img = sharp(input);
  if (fit === 'contain') {
    // Logos: centered on a white panel with breathing room.
    const logo = await sharp(input).resize(Math.round(w * 0.7), Math.round(h * 0.6), { fit: 'inside' }).png().toBuffer();
    img = sharp({ create: { width: w, height: h, channels: 4, background: '#ffffff' } }).composite([{ input: logo, gravity: 'centre' }]);
    img = sharp(await img.png().toBuffer());
  } else {
    img = img.resize(w, h, { fit: 'cover' });
  }
  return img.composite([{ input: roundedMask(w, h), blend: 'dest-in' }]).png().toBuffer();
}

// Home page
async function home() {
  const PHOTO = 280;
  const name = `${hero.firstName} ${hero.lastName}`;
  // Each sentence starts on its own line.
  const intro = [...wrap(hero.headline, 44), ...wrap(hero.headlineAccent, 44)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="${C.bg}"/>
  <text x="${PAD}" y="210" ${FONT} font-size="96" font-weight="600" letter-spacing="-3.5" fill="${C.ink}">${esc(name)}</text>
  ${intro.map((l, i) => `<text x="${PAD}" y="${300 + i * 48}" ${FONT} font-size="38" letter-spacing="-0.4" fill="${C.ink}">${esc(l)}</text>`).join('\n  ')}
  ${footer}
</svg>`;
  const photo = await rounded(path.join(ROOT, 'public', hero.profileImage), PHOTO, PHOTO);
  await sharp(Buffer.from(svg))
    .composite([{ input: photo, left: W - PAD - PHOTO, top: PAD }])
    .png()
    .toFile(path.join(ROOT, 'public/og.png'));
}

// One per post
async function post(id, data) {
  const type = TYPES[data.type ?? 'personal'];
  const year = data.ongoing ? 'Ongoing' : new Date(data.date).getFullYear();
  const hasThumb = typeof data.thumbnail === 'string' && data.thumbnail.startsWith('/');
  const TW = 460;
  const TH = Math.round(TW / 1.6);
  const textWidth = hasThumb ? 16 : 30; // characters per title line

  // Long titles get a third line in slightly smaller type; the description fills what is left.
  let title = wrap(data.title, textWidth);
  let titleSize = hasThumb ? 64 : 76;
  if (title.length > 2) {
    titleSize = hasThumb ? 54 : 64;
    title = wrap(data.title, Math.round(textWidth * 1.18), 3);
  }
  const titleTop = 230;
  const descTop = titleTop + (title.length - 1) * (titleSize + 6) + 64;
  const descLines = Math.max(1, Math.floor((H - PAD - 90 - descTop) / 40) + 1);
  const desc = wrap(data.description, hasThumb ? 32 : 56, Math.min(3, descLines));

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="${C.bg}"/>
  <rect x="${PAD}" y="${PAD + 8}" width="14" height="14" rx="3" fill="${type.color}"/>
  <text x="${PAD + 26}" y="${PAD + 22}" ${FONT} font-size="26"><tspan font-weight="500" fill="${C.ink}">${type.label}</tspan><tspan dx="16" fill="${C.muted}">${esc(year)}</tspan></text>
  ${title.map((l, i) => `<text x="${PAD}" y="${titleTop + i * (titleSize + 6)}" ${FONT} font-size="${titleSize}" font-weight="600" letter-spacing="-2" fill="${C.ink}">${esc(l)}</text>`).join('\n  ')}
  ${desc.map((l, i) => `<text x="${PAD}" y="${descTop + i * 40}" ${FONT} font-size="30" fill="${C.muted}">${esc(l)}</text>`).join('\n  ')}
  ${footer}
  <text x="${W - PAD}" y="${H - PAD - 4}" text-anchor="end" ${FONT} font-size="28" font-weight="500" fill="${C.ink}">${esc(`${hero.firstName} ${hero.lastName}`)}</text>
</svg>`;

  const layers = [];
  if (hasThumb) {
    const thumb = await rounded(path.join(ROOT, 'public', data.thumbnail), TW, TH, data.thumbnailFit ?? 'cover');
    layers.push({ input: thumb, left: W - PAD - TW, top: PAD + 60 });
  }

  await sharp(Buffer.from(svg))
    .composite(layers)
    .flatten({ background: C.bg })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(ROOT, 'public/og', `${id}.jpg`));
}

await home();
console.log('Generated public/og.png');

await fs.rm(path.join(ROOT, 'public/og'), { recursive: true, force: true });
await fs.mkdir(path.join(ROOT, 'public/og'), { recursive: true });
const dir = path.join(ROOT, 'src/content/posts');
for (const file of (await fs.readdir(dir)).filter((f) => /\.mdx?$/.test(f))) {
  const source = await fs.readFile(path.join(dir, file), 'utf8');
  const data = yaml.load(source.match(/^---\n([\s\S]*?)\n---/)[1]);
  const id = file.replace(/\.mdx?$/, '');
  await post(id, data);
  console.log(`Generated public/og/${id}.jpg`);
}
