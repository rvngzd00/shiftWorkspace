import lv from '../../../content/lv.json'
import en from '../../../content/en.json'
import ru from '../../../content/ru.json'
import catalog from '../../../content/services.json'
import contact from '../../../content/contact.json'
import projects from '../../../content/projects.json'
export { default as navigation } from '../../../content/navigation.json'
export const languages = { lv: 'Latviešu', en: 'English', ru: 'Русский' }
export const demo = import.meta.env.VITE_PUBLIC_DEMO_MODE !== 'false'
export const cms = import.meta.env.VITE_CMS_URL || ''
export const dictionaries = { lv, en, ru }
export function local(lang) {
  const strings = dictionaries[lang]
  return {
    strings,
    services: catalog
      .filter((s) => s.enabledInDemo)
      .map((s) => ({
        ...s,
        title: s.title[lang],
        description: s.description[lang],
      })),
    contact: {
      ...contact,
      address: strings['contact.address'],
      hours: strings['contact.hours'],
    },
    projects: projects
      .filter((p) => p.titleKey)
      .map((p) => ({
        ...p,
        title: strings[p.titleKey],
        description: strings[p.descriptionKey],
      })),
  }
}
export async function published(lang, signal) {
  const r = await fetch(cms + '/api/public/content?locale=' + lang, { signal })
  if (!r.ok) throw Error()
  const data = await r.json()
  if (
    !data.contact ||
    !data.services.length ||
    Object.keys(dictionaries[lang]).some((k) => !data.strings?.[k])
  )
    throw Error()
  return data
}

export const art = {
  wash: 'wash',
  polish: 'polish',
  interior: 'interior',
  ceramic: 'ceramic',
  tires: 'wheel',
  inspection: 'inspection',
  maintenance: 'maintenance',
}
