// Builds public/cv.pdf from src/content/cv.json (plus name, email and location from hero.json).
// The layout is kept simple on purpose, so applicant tracking systems can read it:
// one column, standard section headings, real text, and dates on the same line as each role.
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

const role = (r) => `
  <div class="item">
    <div class="row"><h3>${esc(r.title)}, <span class="org">${esc(r.organization)}</span></h3><span class="date">${period(r)}</span></div>
    ${r.bullets?.length ? `<ul>${r.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
  </div>`;

const project = (p) => `
  <div class="item">
    <div class="row"><h3>${esc(p.title)} <span class="tech">| ${esc(p.tech)}</span></h3><span class="date">${esc(p.year)}</span></div>
    <p>${esc(p.text)}</p>
  </div>`;

function html(hero, cv, fontData) {
  const contact = [
    esc(hero.location),
    `<a href="mailto:${esc(hero.email)}">${esc(hero.email)}</a>`,
    esc(cv.citizenship),
  ].join(' | ');
  const links = cv.links.map((l) => `<a href="${esc(l.url)}">${esc(l.label)}</a>`).join(' | ');

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(hero.firstName)} ${esc(hero.lastName)} CV</title>
<style>
  @font-face { font-family: 'Schibsted Grotesk'; src: url(data:font/ttf;base64,${fontData}) format('truetype'); font-weight: 400 900; }
  @page { size: A4; margin: 10mm 14mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Schibsted Grotesk', Arial, sans-serif; font-size: 9.4pt; line-height: 1.28; color: #14171c; }
  a { color: inherit; text-decoration: none; }
  header { margin-bottom: 6pt; }
  h1 { font-size: 21pt; font-weight: 700; letter-spacing: -0.01em; line-height: 1.1; }
  .headline { font-size: 11pt; color: #1f47d1; font-weight: 500; margin-top: 2pt; }
  .contact { margin-top: 5pt; font-size: 8.9pt; color: #3c4350; }
  section { margin-top: 7pt; }
  h2 { font-size: 10.5pt; font-weight: 700; color: #1f47d1; border-bottom: 0.8pt solid #c9d0dc; padding-bottom: 1.5pt; margin-bottom: 5pt; }
  .item { margin-bottom: 5pt; }
  .item:last-child { margin-bottom: 0; }
  .row { display: flex; justify-content: space-between; align-items: baseline; gap: 12pt; }
  h3 { font-size: 9.8pt; font-weight: 700; }
  .org { font-weight: 500; }
  .tech { font-weight: 400; color: #4a5160; }
  .date { white-space: nowrap; font-size: 9pt; color: #4a5160; }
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
    const page = await browser.newPage();
    await page.setContent(html(hero, cv, font.toString('base64')), { waitUntil: 'load' });
    await page.evaluateHandle('document.fonts.ready');
    await page.pdf({ path: OUTPUT, format: 'A4', preferCSSPageSize: true, printBackground: true, tagged: true });
    const pages = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight / (1122 - 2 * 49)));
    console.log(`CV saved to ${path.relative(ROOT, OUTPUT)} (about ${pages} page${pages > 1 ? 's' : ''})`);
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
