import { useState } from 'react'
import {
  Picture,
  QuoteLink,
  Vehicle,
  SelectService,
  Icon,
} from '../components/Shared'
import { useApp } from '../lib/common'
export { PaintLab } from './PaintLab'

const areas = [
  ['exterior', ['wash'], 'car'],
  ['paint', ['polish', 'ceramic'], 'cloth'],
  ['interior', ['interior'], 'interior'],
  ['wheels', ['tires'], 'rim'],
  ['care', ['inspection', 'maintenance'], 'inspection'],
]
export function VehicleExplorer({ page = false }) {
  const { t, services, draft } = useApp()
  const [area, set] = useState('exterior')
  const H = page ? 'h1' : 'h2'
  const bike = draft.vehicleType === 'motorcycle'
  const eligible = services.filter((s) =>
    s.vehicleTypes.includes(draft.vehicleType),
  )
  const sections = areas.filter(([, ids]) =>
    eligible.some((s) => ids.includes(s.id)),
  )
  const selected = sections.find(([key]) => key === area) || sections[0]
  if (!selected) return null
  const choices = eligible.filter((s) => selected[1].includes(s.id))
  const photo = bike ? 'bike' : selected[2]
  return (
    <section className="wrap block explorer">
      <div className="kicker">{t('label.studio')}</div>
      <div className="split">
        <H>{t('explorer.title')}</H>
        <Vehicle />
      </div>
      {!bike && (
        <div className="tabs" role="group" aria-label={t('explorer.body')}>
          {sections.map(([key, ids]) => (
            <button
              key={key}
              aria-pressed={key === selected[0]}
              aria-controls="details"
              onClick={() => set(key)}
            >
              {t('explorer.' + key)}
              {ids.some((id) => draft.serviceIds.includes(id)) && (
                <Icon id="check" size={16} />
              )}
            </button>
          ))}
        </div>
      )}
      <div className="grid">
        <figure className={'car view-' + photo}>
          <Picture key={photo} name={photo} />
          <figcaption>{t('caption')}</figcaption>
        </figure>
        <div className="panel" id="details" aria-live="polite">
          {choices.map((s) => (
            <article key={s.id}>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
              <SelectService service={s} />
            </article>
          ))}
          <QuoteLink full />
        </div>
      </div>
    </section>
  )
}
