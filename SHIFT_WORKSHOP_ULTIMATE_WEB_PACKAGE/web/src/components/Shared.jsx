import { Link } from 'react-router-dom'
import { useState } from 'react'
import { useApp } from '../lib/common'
const paths = {
  instagram:
    'M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17.5 6.5h.02',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  external: 'M14 4h6v6m0-6-9 9M9 5H4v15h15v-5',
  copy: 'M8 8h12v13H8zM15 5V3H4v13h1',

  down: 'm6 9 6 6 6-6',
  menu: 'M2 8h20M2 16h20',
  close: 'M4 4l16 16M20 4 4 20',
  plus: 'M4 12h16M12 4v16',
  check: 'm4 12 5 5L20 6',
  phone: 'M5 3h4l2 5-3 2q2 5 6 6l2-3 5 2v4q0 3-5 2C10 20 4 14 3 8q-1-5 2-5Z',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
}
export function Icon({ id, size = 20 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[id]} />
    </svg>
  )
}
export function Local({ to = '', ...props }) {
  const { lang } = useApp()
  return <Link to={'/' + lang + to} {...props} />
}
export function QuoteLink({ full = false }) {
  const { t, draft } = useApp()
  return (
    <Local className="btn primary" to="/contact">
      {t(full ? 'hero.primary' : 'short.quote')}
      {draft.serviceIds.length > 0 && ' (' + draft.serviceIds.length + ')'}
    </Local>
  )
}
export function Picture({
  name,
  hero = false,
  sizes = '(max-width: 860px) 100vw, 55vw',
  onFail,
}) {
  const { t } = useApp(),
    [failed, set] = useState(false)
  if (failed) return <span role="status">{t('common.fallback')}</span>
  return (
    <picture>
      <img
        width="960"
        height="640"
        alt={t('alt.' + name)}
        src={'/photos/' + name + (hero ? '-1080' : '-960') + '.webp'}
        srcSet={(hero ? [640, 1080, 1600, 2160] : [240, 480, 960, 1536])
          .map((w) => '/photos/' + name + '-' + w + '.webp ' + w + 'w')
          .join(',')}
        sizes={sizes}
        loading={hero ? 'eager' : 'lazy'}
        fetchPriority={hero ? 'high' : 'auto'}
        onError={() => {
          set(true)
          onFail?.()
        }}
      />
    </picture>
  )
}
export function SelectService({ service: s }) {
  const { t, draft, patch, toggle } = useApp(),
    active = draft.serviceIds.includes(s.id)
  if (!s.vehicleTypes.includes(draft.vehicleType))
    return (
      <button
        className="btn"
        onClick={() => patch({ vehicleType: 'car', makeModel: '' })}
      >
        {t('go.car')}
      </button>
    )
  return (
    <button
      className="btn add"
      aria-pressed={active}
      onClick={() => toggle(s.id)}
    >
      <Icon id={active ? 'check' : 'plus'} />
      {t(active ? 'services.remove' : 'services.add')}
    </button>
  )
}
export function Vehicle({ photos = false }) {
  const { t, draft, patch, services } = useApp()
  return (
    <div
      className="vehicle"
      data-caption={photos ? t('caption.plural') : undefined}
    >
      <div role="group" aria-label={t('quote.vehicle')} className="choices">
        {['car', 'motorcycle'].map((v) => (
          <button
            type="button"
            key={v}
            aria-label={t('quote.' + v)}
            aria-pressed={v === draft.vehicleType}
            onClick={() => {
              if (v !== draft.vehicleType)
                patch({
                  vehicleType: v,
                  makeModel: '',
                  serviceIds: draft.serviceIds.filter((id) =>
                    services.some(
                      (s) => s.id === id && s.vehicleTypes.includes(v),
                    ),
                  ),
                })
            }}
          >
            {photos && (
              <Picture name={v === 'car' ? 'bay' : 'bike'} sizes="180px" />
            )}
            <span>
              {t('quote.' + v)}
              {photos && v === draft.vehicleType && (
                <Icon id="check" size={18} />
              )}
            </span>
          </button>
        ))}
      </div>
      {(!photos ||
        draft.vehicleType === 'motorcycle' ||
        draft.serviceIds.some((id) => id !== 'wash')) && (
        <small>{t('bike.notice')}</small>
      )}
    </div>
  )
}
