// Builds public/cv.pdf from src/content/cv.json (plus name, email and location from hero.json).
// The layout is kept simple on purpose, so applicant tracking systems can read it:
// one column, standard section headings, real text, and dates on the same line as each role.
// If cv.private.json ({ "phone": "..." }, not in git) exists, a version with the phone number is saved in private/.
import puppeteer from 'puppeteer';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUTPUT = path.join(ROOT, 'public', 'cv.pdf');
const FONT = path.join(ROOT, 'scripts', 'og', 'SchibstedGrotesk.ttf');

const readJson = async (p) => JSON.parse(await fs.readFile(path.join(ROOT, p), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const month = (d) => (d === 'present' ? 'Present' : `${MONTHS[Number(d.split('-')[1]) - 1]} ${d.split('-')[0]}`);
const period = ({ start, end, expected }) => `${month(start)} – ${month(end)}${expected ? ' (expected)' : ''}`;

const section = (title, body) => `<section><h2>${title}</h2>${body}</section>`;

// A bullet is plain text, or { link, url, text } when it starts with a link.
const bullet = (b) => (typeof b === 'string' ? esc(b) : `<a href="${esc(b.url)}">${esc(b.link)}</a>${esc(b.text)}`);

const role = (r) => `
  <div class="item">
    <div class="row"><h3>${esc(r.title)}, <span class="org">${r.url ? `<a href="${esc(r.url)}">${esc(r.organization)}</a>` : esc(r.organization)}</span></h3><span class="date">${period(r)}</span></div>
    ${r.tech ? `<p class="tech">${esc(r.tech)}</p>` : ''}
    ${r.bullets?.length ? `<ul>${r.bullets.map((b) => `<li>${bullet(b)}</li>`).join('')}</ul>` : ''}
  </div>`;

const project = (p) => `
  <div class="item">
    <div class="row"><h3><a href="${esc(p.url)}">${esc(p.title)}</a> <span class="tech">| ${esc(p.tech)}</span></h3><span class="date">${esc(p.year)}</span></div>
    <p>${esc(p.text)}</p>
  </div>`;

function html(hero, cv, fontData, phone) {
  const contact = [
    esc(hero.location),
    ...(phone ? [esc(phone)] : []),
    `<a href="mailto:${esc(hero.email)}">${esc(hero.email)}</a>`,
    esc(cv.citizenship),
  ].join(' | ');
  const links = cv.links.map((l) => `${l.prefix ? `${esc(l.prefix)}: ` : ''}<a href="${esc(l.url)}">${esc(l.label)}</a>`).join(' | ');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(hero.firstName)} ${esc(hero.lastName)} CV</title>
<style>
  @font-face { font-family: 'Schibsted Grotesk'; src: url(data:font/ttf;base64,${fontData}) format('truetype'); font-weight: 400 900; }
  @page { size: A4; margin: 11mm 15mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Schibsted Grotesk', Arial, sans-serif; font-size: 10pt; line-height: 1.33; color: #14171c; }
  a { color: inherit; text-decoration: none; }
  header { margin-bottom: 6pt; }
  h1 { font-size: 23pt; font-weight: 700; word-spacing: 0.06em; line-height: 1.1; }
  .headline { font-size: 11pt; color: #1f47d1; font-weight: 500; margin-top: 2pt; }
  .contact { margin-top: 4pt; font-size: 9.4pt; color: #3c4350; }
  .contact a, h3 a, li a { text-decoration: underline; text-decoration-color: #8a94a6; text-underline-offset: 2pt; }
  section { margin-top: 9pt; }
  h2 { font-size: 11pt; font-weight: 700; color: #1f47d1; border-bottom: 0.8pt solid #c9d0dc; padding-bottom: 1.5pt; margin-bottom: 5pt; }
  .item { margin-bottom: 5.5pt; }
  .item:last-child { margin-bottom: 0; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 12pt; }
  h3 { font-size: 10.2pt; font-weight: 700; }
  .org { font-weight: 500; }
  .tech { font-weight: 400; color: #4a5160; }
  .date { white-space: nowrap; font-size: 9.4pt; color: #4a5160; }
  ul { margin: 2pt 0 0 12pt; }
  li { margin-bottom: 1.5pt; padding-left: 1pt; }
  p { margin-top: 1.5pt; }
  .skills div { margin-bottom: 1.5pt; }
  .skills b, .plain b { font-weight: 700; }
</style></head>
<body>
  <header>
    <h1>${esc(hero.firstName)} ${esc(hero.lastName)}</h1>
    <div class="headline">${esc(cv.headline)}</div>
    <div class="contact">${contact}</div>
    <div class="contact">${links}</div>
  </header>
  ${section('Summary', `<p>${esc(cv.summary)}</p>`)}
  ${section('Experience', cv.experience.map(role).join(''))}
  ${section('Education', cv.education.map(role).join(''))}
  ${section('Projects', cv.projects.map(project).join(''))}
  ${section('Skills', `<div class="skills">${cv.skills.map((s) => `<div><b>${esc(s.group)}:</b> ${s.items.map(esc).join(', ')}</div>`).join('')}</div>`)}
  ${cv.activities?.length ? section('Activities', cv.activities.map((a) => `<p>${esc(a)}</p>`).join('')) : ''}
</body></html>`;
}

async function main() {
  const [hero, cv, font] = await Promise.all([
    readJson('src/content/hero.json'),
    readJson('src/content/cv.json'),
    fs.readFile(FONT),
  ]);
  const browser = await puppeteer.launch({ headless: 'shell' });
  try {
    const save = async (output, phone) => {
      const page = await browser.newPage();
      await page.setContent(html(hero, cv, font.toString('base64'), phone), { waitUntil: 'load' });
      await page.evaluateHandle('document.fonts.ready');
      const pdf = await page.pdf({ path: output, format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true });
      const pages = Buffer.from(pdf).toString('latin1').match(/\/Type\s*\/Page\b/g).length;
      console.log(`CV saved to ${path.relative(ROOT, output)} (${pages} page${pages > 1 ? 's' : ''})`);
    };
    await save(OUTPUT);
    const { phone } = await readJson('cv.private.json').catch(() => ({}));
    if (phone) {
      await fs.mkdir(path.join(ROOT, 'private'), { recursive: true });
      await save(path.join(ROOT, 'private', 'cv-arne-de-peuter.pdf'), phone);
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
