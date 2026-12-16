import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const opus = defineCollection({
  loader: glob({
    pattern: process.env.OPUS_INCLUDE_DRAFTS === 'true' ? '**/*.md' : ['**/*.md', '!drafts/**'],
    base: './src/content/opus',
  }),
  schema: ({ image }) => z.object({
    title: z.string(),
    category: z.enum(['dev', 'music', 'photo']),
    description: z.string(),
    link: z.string().url().optional(),
    linkLabel: z.string().optional(),
    image: z.union([z.string().startsWith('/'), image()]),
    cardImage: image().optional(),
    imageAlt: z.string().optional(),
    /** The page opens with the image across the whole screen, the title over it. */
    fullBleed: z.boolean().default(false),
    /** Optional silent looping background video for a full-bleed page (path under public/). */
    bleedVideo: z.string().startsWith('/').optional(),
    bleedPoster: z.string().startsWith('/').optional(),
    date: z.coerce.date(),
    priority: z.number().int().default(1),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
    customPage: z.boolean().default(false),
    org: z.enum(['nattsu', 'kzgrm']).default('nattsu'),
    /** The card goes straight to `link` instead of the work's page. */
    direct: z.boolean().default(false),
  }),
});

export const collections = { opus };
