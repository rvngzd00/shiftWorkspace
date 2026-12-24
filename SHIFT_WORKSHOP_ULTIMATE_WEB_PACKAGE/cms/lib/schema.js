import { z } from 'zod'
import lv from '../../content/lv.json'
import en from '../../content/en.json'
import ru from '../../content/ru.json'
import services from '../../content/services.json'
import projects from '../../content/projects.json'
import contact from '../../content/contact.json'
export const languages = { lv, en, ru }
export const slug = z.string().regex(/^[a-z][a-z0-9-]{0,59}$/)
const text = z.string().trim().min(1).max(1500)
const local = z.strictObject({ lv: text, en: text, ru: text })
const locale = z.enum(['lv', 'en', 'ru'])
const vehicle = z.enum(['car', 'motorcycle'])
const https = z.url({ protocol: /^https$/ })
const price = z.strictObject({
  cents: z.int().positive(),
  currency: z.literal('EUR'),
  verified: z.literal(true),
  proof: text,
})
const unique = (s) =>
  z
    .array(s)
    .max(40)
    .refine((a) => a.length === new Set(a).size)
export const schemas = {
  services: z.strictObject({
    title: local,
    description: local,
    vehicleTypes: unique(vehicle).refine((a) => a.length > 0),
    sources: z.array(text).min(1).max(12),
    price: price.nullable(),
  }),
  gallery: z.strictObject({
    localPath: z.string().regex(/^\/media\/[a-z0-9-]+\.(webp|avif)$/),
    source: text,
    kind: z.enum(['actual', 'concept', 'illustration']),
    rights: text,
    alt: local,
    cleared: z.boolean(),
  }),
  projects: z.strictObject({
    title: local,
    description: local,
    date: z.iso.date(),
    source: https,
    assetIds: unique(slug),
  }),
  translations: z.strictObject(
    Object.fromEntries(Object.keys(lv).map((k) => [k, text])),
  ),
  contact: z.strictObject({
    phone: z.string().regex(/^\+[1-9]\d{6,14}$/),
    instagram: z.url({
      protocol: /^https$/,
      hostname: /^(www\.)?instagram\.com$/,
    }),
    address: local,
    postcode: text,
  }),
  hours: z.strictObject({ description: local }),
  seo: z.strictObject({ title: local, description: local }),
}
export const mutation = z.strictObject({
  data: z.unknown(),
  version: z.int().nonnegative(),
  approved: z.boolean(),
  ownerApproved: z.boolean(),
})
export const quote = z.strictObject({
  vehicleType: vehicle,
  condition: z.enum(['normal', 'heavy', 'unsure']),
  makeModel: z.string().trim().min(1).max(100),
  serviceIds: unique(slug).refine((a) => a.length > 0),
  notes: z.string().max(1000).optional(),
  preferredDate: z.iso
    .date()
    .refine(
      (d) =>
        d >=
        new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Riga' }).format(
          new Date(),
        ),
    )
    .nullish(),
  contact: z.discriminatedUnion('method', [
    z.strictObject({
      name: z.string().trim().min(1).max(100),
      method: z.literal('phone'),
      phone: z
        .string()
        .max(32)
        .refine((s) => /^\+?\d{7,15}$/.test(s.replaceAll(' ', ''))),
    }),
    z.strictObject({
      name: z.string().trim().min(1).max(100),
      method: z.literal('email'),
      email: z.email().max(254),
    }),
  ]),
  locale,
  consent: z.literal(true),
})
export function validId(group, id) {
  if (!Object.hasOwn(schemas, group) || !slug.safeParse(id).success)
    return false
  if (group === 'translations') return locale.safeParse(id).success
  if (['contact', 'hours', 'seo'].includes(group)) return id === 'main'
  return true
}
function translated(key) {
  return Object.fromEntries(
    Object.entries(languages).map(([lang, strings]) => [lang, strings[key]]),
  )
}
export function seed(insert) {
  for (const {
    id,
    title,
    description,
    vehicleTypes,
    sources,
    price,
    enabledInDemo,
  } of services)
    if (enabledInDemo)
      insert('services', id, {
        title,
        description,
        vehicleTypes,
        sources,
        price,
      })
  for (const { id, titleKey, descriptionKey, date, source } of projects)
    if (titleKey)
      insert('projects', id, {
        title: translated(titleKey),
        description: translated(descriptionKey),
        date,
        source,
        assetIds: [],
      })
  for (const [lang, strings] of Object.entries(languages))
    insert('translations', lang, strings)
  insert('contact', 'main', {
    phone: contact.phone,
    instagram: contact.instagram,
    address: translated('contact.address'),
    postcode: contact.postcode,
  })
  insert('hours', 'main', { description: translated('contact.hours') })
  insert('seo', 'main', {
    title: translated('seo.title'),
    description: translated('seo.description'),
  })
}
