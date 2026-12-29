import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const linkSchema = z.object({
  label: z.string(),
  href: z.url(),
})

const profile = defineCollection({
  loader: glob({ base: './src/content/profile', pattern: '**/*.md' }),
  schema: z.object({
    seoTitle: z.string(),
    seoDescription: z.string(),
    greeting: z.string(),
    contactPrefix: z.string(),
    email: z.email(),
    socialLinks: z.array(linkSchema),
  }),
})

const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    order: z.number().int().positive(),
    status: z.enum(['open', 'soon']),
    statusNote: z.string().optional(),
    links: z.array(linkSchema).default([]),
    secondaryLinksLabel: z.string().optional(),
    secondaryLinks: z.array(linkSchema).default([]),
  }),
})

const experience = defineCollection({
  loader: glob({ base: './src/content/experience', pattern: '**/*.md' }),
  schema: z.object({
    period: z.string(),
    order: z.number().int().positive(),
  }),
})

export const collections = {
  profile,
  projects,
  experience,
}
