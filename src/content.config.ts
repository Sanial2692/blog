import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * sections — the folders on the fake screen.
 * The `command` is what the terminal types when you click one.
 */
const sections = defineCollection({
  loader: glob({ base: './src/content/sections', pattern: '**/*.md' }),
  schema: z.object({
    label: z.string(),        // shown under the folder icon: ABOUT
    command: z.string(),      // typed by the terminal: about.sys
    meta: z.string(),         // the dim line under the title
    order: z.number(),        // left-to-right position in the grid
    list: z.enum(['posts']).optional(), // append the post index to this section
  }),
});

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    minutes: z.number(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { sections, posts };
