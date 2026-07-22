import { z, defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

const articlesCollection = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    coverImage: z.string().optional(),
    description: z.string().optional(),
  }),
});

const portfolioCollection = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/portfolio' }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    coverImage: z.string().optional(),
    description: z.string().optional(),
  }),
});

export const collections = {
  'articles': articlesCollection,
  'portfolio': portfolioCollection,
};
