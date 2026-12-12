import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const opus = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/opus' }),
  schema: z.object({
    title: z.string(),
    category: z.enum(['dev', 'music', 'photo']),
    description: z.string(),
    link: z.string().url().optional(),
    linkLabel: z.string().optional(),
    image: z.string(),
    date: z.coerce.date(),
    priority: z.number().int().default(1),
    featured: z.boolean().default(false),
    customPage: z.boolean().default(false),
    org: z.enum(['nattsu', 'kzgrm']).default('nattsu'),
    /** The card goes straight to `link` instead of the work's page. */
    direct: z.boolean().default(false),
  }),
});

export const collections = { opus };
