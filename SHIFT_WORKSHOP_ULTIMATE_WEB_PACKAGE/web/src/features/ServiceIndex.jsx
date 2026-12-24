import { useState } from 'react'
import {
  Local,
  Icon,
  Picture,
  SelectService,
  QuoteLink,
} from '../components/Shared'
import { useApp } from '../lib/common'
import { art } from '../content/data'
export function ServiceIndex({ page = false }) {
  const { t, services, draft, lang } = useApp()
  const [open, set] = useState(null)
  const [preview, show] = useState(null)
  const H = page ? 'h1' : 'h2'
  const list = page ? services : services.slice(0, 4)
  const image = art[open || preview || list[0]?.id] || 'cloth'
  return (
    <section className="paper" id="services">
      <div className="wrap block services">
        <div className="split">
          <H>{t('nav.services')}</H>
          {page ? (
            <QuoteLink />
          ) : (
            <Local className="textlink" to="/services">
              {t('nav.all')}
            </Local>
          )}
        </div>
        <div className="catalog">
          <figure>
            <Picture
              key={image}
              name={image}
              sizes="(max-width:760px) 96vw, 40vw"
            />
            <figcaption>{t('caption')}</figcaption>
          </figure>
          <div>
            {list.map((s, i) => {
              const active = open === s.id
              return (
                <article key={s.id}>
                  <h3>
                    <button
                      className="row"
                      aria-expanded={active}
                      onMouseEnter={() => show(s.id)}
                      onFocus={() => show(s.id)}
                      onClick={() => {
                        show(s.id)
                        set(active ? null : s.id)
                      }}
                    >
                      <small>{String(i + 1).padStart(2, '0')}</small>
                      <span>
                        {s.title}{' '}
                        {draft.serviceIds.includes(s.id) && <Icon id="check" />}
                      </span>
                      <Icon id={active ? 'close' : 'plus'} size={22} />
                    </button>
                  </h3>
                  {active && (
                    <div className="detail">
                      <p>
                        {s.description}
                        {s.price &&
                          ' · ' +
                            new Intl.NumberFormat(lang, {
                              style: 'currency',
                              currency: 'EUR',
                            }).format(s.price.cents / 100)}
                      </p>
                      <div className="actions">
                        <SelectService service={s} />
                        <QuoteLink />
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
