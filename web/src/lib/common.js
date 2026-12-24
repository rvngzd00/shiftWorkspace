import { createContext, useContext } from 'react'
export const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)
export const today = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Riga' }).format(
    new Date(),
  )
export const dateText = (date, lang) =>
  new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  )
export const fresh = () => ({
  vehicleType: 'car',
  makeModel: '',
  condition: '',
  serviceIds: [],
  notes: '',
  preferredDate: '',
  name: '',
  method: 'phone',
  phone: '',
  email: '',
  consent: false,
  step: 1,
})
export function pointer(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  return Math.max(
    0,
    Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)),
  )
}
