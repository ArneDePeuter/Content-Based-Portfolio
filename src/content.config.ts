import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { postTypes } from './lib/postTypes';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    // What kind of project this is: shown as a colored label on cards.
    type: z.enum(postTypes).default('personal'),
    // Technologies used, shown on the post page.
    // Still being worked on: listed first and marked as ongoing.
    ongoing: z.boolean().default(false),
    thumbnail: z.string().optional(),
    // "contain" shows the whole image on a light panel (for logos); "cover" crops to fill.
    thumbnailFit: z.enum(['cover', 'contain']).default('cover'),
    // Links shown next to the post, e.g. the code or a package page.
    links: z.array(z.object({ label: z.string(), url: z.string().url() })).default([]),
  }),
});

const timeline = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/timeline' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    organization: z.string().optional(),
    organizationUrl: z.string().url().optional(),
    start: z.string(),
    end: z.union([z.string(), z.literal('present')]),
    category: z.enum(['education', 'work']),
    relatedPost: z.string().optional(),
    relatedPostLabel: z.string().optional(),
  }),
});

export const collections = { posts, timeline };