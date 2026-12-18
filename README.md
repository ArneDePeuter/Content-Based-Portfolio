# Portfolio

The source of [arne.depeuter.org](https://arne.depeuter.org): a content-based personal portfolio built with [Astro](https://astro.build). Nothing is hardcoded in the UI — projects, work experience, education, and personal info all come from content files, so updating the site means editing content, not code.

## Content model

- **Projects** — `src/content/posts/*.mdx`. Each post has frontmatter (`title`, `description`, `date`, `type`, `tags`, `thumbnail`, `thumbnailFit`, `links`) plus MDX body. `ongoing: true` lists a post first, marked as ongoing. `type` is `work`, `university` or `personal` (default) and shows as a colored label; `tags` lists the technologies used. `thumbnail`, `thumbnailFit` (`cover` or `contain` for logos) and `links` (a list of `label` and `url`, such as the code on GitHub) are optional.
- **Timeline** — `src/content/timeline/*.json`. One JSON file per entry (education or work), with `start`/`end` dates and `category: "education" | "work"`. Optionally links the organization to its website via `organizationUrl` and the entry to a related post via `relatedPost`.
- **Personal info** — `src/content/hero.json`. Name, tagline, bio, location, languages, contact/social links, and tech stack (each tool has a `group`, shown as one row per group; `icon` is an optional simpleicons.org name or a path to a local icon such as `/icons/sql.svg`).

## Generated artifacts

- **`public/llms.txt`** — a plain-text summary of the site's content (personal info, tech stack, timeline, posts), generated automatically from the content files so an LLM can be pointed at it directly. Built via `npm run llms` ([scripts/generate-llms.mjs](scripts/generate-llms.mjs)), which also runs automatically as part of `npm run build`.
- **`public/cv.pdf`** — a formal CV rendered from `src/content/cv.json` (plus name and contact details from `hero.json`) using Puppeteer. Build it with `npm run cv` ([scripts/export-cv.mjs](scripts/export-cv.mjs)).

- **Share images** — `public/og.png` for the home page (name, intro sentence, photo) and `public/og/<post>.jpg` for every post (type, title, description, thumbnail), rendered with the bundled Schibsted Grotesk font. Built via `npm run og` ([scripts/generate-og.mjs](scripts/generate-og.mjs)), which runs automatically as part of `npm run build`, so they are not committed.

## Hosting

Deployed on [Vercel](https://vercel.com).
