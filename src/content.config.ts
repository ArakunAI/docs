import { defineCollection } from 'astro:content'
import { metaLoader, pageLoader } from '@fumadocs/astro/loaders'
import { z } from 'astro/zod'
import { pageSchema } from 'fumadocs-core/source/schema'

export const collections = {
  docs: defineCollection({
    loader: pageLoader(),
    schema: pageSchema.extend({
      title: z.string(),
      description: z.string(),
      /** A shorter name for the sidebar. */
      sidebarTitle: z.string().optional(),
    }),
  }),
  meta: defineCollection({ loader: metaLoader() }),
}
