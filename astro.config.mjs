// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://arne.depeuter.org',

  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [mdx(), sitemap({ filter: (page) => !page.includes('/404') })]
});