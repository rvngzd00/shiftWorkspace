import { useState, useRef, useEffect } from 'react'
import { demo, cms, art } from '../content/data'
import { useApp, today, dateText, fresh } from '../lib/common'
import { Vehicle, Icon, Picture } from '../components/Shared'
import { ContactBlock } from '../components/Shell'

function Preview({ selected }) {
  const { draft: d, lang, t } = useApp()
  const [feedback, update] = useState(null)
  const summary = [
    'SHIFT WORKSHOP',
    t('quote.' + d.vehicleType) + ' · ' + d.makeModel,
    t('quote.condition.' + d.condition),
    ...selected.map((s) => s.title),
    d.preferredDate &&
      t('quote.date') + ' · ' + dateText(d.preferredDate, lang),
    d.notes,
    t('quote.method') + ' · ' + t('quote.' + d.method),
  ]
    .filter(Boolean)
    .join('\n')
  async function copy() {
    try {
      await navigator.clipboard.writeText(summary)
      update('quote.copied')
    } catch {
      update('quote.manual')
    }
  }
  return (
    <div className="preview">
      <button className="btn primary" type="button" onClick={copy}>
        <Icon id="copy" />
        {t('quote.copy')}
      </button>
      {feedback && <p aria-live="polite">{t(feedback)}</p>}
      {feedback === 'quote.manual' && (
        <textarea
          readOnly
          aria-label={t('quote.summary')}
          value={summary}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  )
}
export function QuoteWizard() {
  const { t, draft: d, patch, toggle, lang, services } = useApp()
  const [error, setError] = useState(null),
    [busy, pending] = useState(false),
    form = useRef(),
    attempt = useRef(null)
  const eligible = services.filter((s) =>
      s.vehicleTypes.includes(d.vehicleType),
    ),
    selected = eligible.filter((s) => d.serviceIds.includes(s.id))
  const { step, method } = d
  useEffect(() => {
    if (error)
      form.current?.querySelector('[aria-invalid=true], [role=alert]')?.focus()
  }, [error])
  function problem(field, key = 'quote.required') {
    setError({ field, key })
  }
  function field(k, type = 'text', extra = {}) {
    const invalid = error?.field === k
    const props = {
      ...extra,
      value: d[k],
      onChange: (e) => patch({ [k]: e.target.value }),
      name: k,
      'aria-invalid': invalid,
      'aria-describedby': invalid ? 'issue' : undefined,
    }
    return (
      <label className="field">
        {t('quote.' + k)}
        {k === 'notes' || k === 'date' ? ' (' + t('optional') + ')' : ''}
        {type === 'select' ? (
          <select {...props}>
            <option value="">{t('condition')}</option>
            {['normal', 'heavy', 'unsure'].map((c) => (
              <option key={c} value={c}>
                {t('quote.condition.' + c)}
              </option>
            ))}
          </select>
        ) : type === 'textarea' ? (
          <textarea {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </label>
    )
  }
  function go(step, values = {}) {
    setError(null)
    patch({ step, ...values })
    form.current?.focus()
    form.current?.scrollIntoView({ block: 'start' })
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (step === 1) {
      if (!d.makeModel.trim()) return problem('makeModel')
      if (!d.condition) return problem('condition')
      return go(2)
    }
    if (!selected.length || selected.length !== d.serviceIds.length) {
      if (step === 3) go(2)
      return problem('services', 'quote.selectService')
    }
    if (
      (d.preferredDate &&
        (d.preferredDate < today() ||
          !/^\d{4}-\d{2}-\d{2}$/.test(d.preferredDate))) ||
      form.current.elements.preferredDate?.validity.badInput
    ) {
      if (step === 3) go(2)
      return problem('preferredDate', 'quote.invalidDate')
    }
    if (step === 2) return go(3)
    if (demo) return go(3, { receipt: 'preview' })
    if (!d.name.trim()) return problem('name')
    if (method === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
      return problem('email', 'quote.invalidEmail')
    if (
      method === 'phone' &&
      !/^\+?[0-9]{7,15}$/.test(d.phone.replaceAll(' ', ''))
    )
      return problem('phone', 'quote.invalidPhone')
    if (!d.consent) return problem('consent', 'confirm')
    const {
      vehicleType,
      serviceIds,
      makeModel,
      condition,
      notes,
      preferredDate,
      name,
      consent,
    } = d
    const body = JSON.stringify({
      vehicleType,
      serviceIds,
      makeModel,
      condition,
      notes,
      preferredDate: preferredDate || null,
      contact: { name, method, [method]: d[method] },
      consent,
      locale: lang,
    })
    if (attempt.current?.body !== body)
      attempt.current = { key: crypto.randomUUID(), body }
    setError(null)
    pending(true)
    try {
      const r = await fetch(cms + '/api/quotes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': attempt.current.key,
        },
        body,
        signal: AbortSignal.timeout(12000),
      })
      if (r.status !== 201)
        return problem(
          'server',
          r.status === 400
            ? 'invalid'
            : r.status === 429
              ? 'busy'
              : 'quote.error',
        )
      const result = await r.json()
      if (result.status !== 'received' || !result.id) throw Error()
      attempt.current = null
      go(3, { ...fresh(), step: 3, receipt: result.id })
    } catch {
      problem('server', 'quote.error')
    } finally {
      pending(false)
    }
  }
  return (
    <div className="wrap block grid quote">
      <form
        ref={form}
        tabIndex="-1"
        autoComplete="off"
        noValidate
        onSubmit={submit}
        onChange={() => setError(null)}
      >
        <div className="kicker">
          {t('nav.quote')} / 0{step} — 03
        </div>
        <ol className="steps" aria-label={t('quote.progress')}>
          {['quote.' + d.vehicleType, 'nav.services', 'review'].map(
            (key, i) => (
              <li
                key={key}
                aria-current={i + 1 === step ? 'step' : undefined}
                className={i + 1 <= step ? 'done' : ''}
              >
                {i + 1 < step && !d.receipt ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => go(i + 1)}
                  >
                    {t(key)}
                  </button>
                ) : (
                  t(key)
                )}
              </li>
            ),
          )}
        </ol>
        <h1>
          {t(
            step === 1
              ? d.vehicleType === 'car'
                ? 'quote.title'
                : 'quote.titleBike'
              : step === 2
                ? 'quote.services'
                : 'quote.summary',
          )}
        </h1>
        <p>{t('quote.body')}</p>
        {demo && (
          <small className="notice">
            {t('demo.notice')} {t('quote.demoPrivacy')}
          </small>
        )}
        <fieldset disabled={busy} key={step}>
          {step === 1 && (
            <>
              <Vehicle photos />
              <label className="field">
                {t('quote.model')}
                <input
                  name="makeModel"
                  aria-describedby={
                    error?.field === 'makeModel' ? 'issue' : undefined
                  }
                  maxLength="100"
                  aria-invalid={error?.field === 'makeModel'}
                  value={d.makeModel}
                  onChange={(e) => patch({ makeModel: e.target.value })}
                />
              </label>
              {field('condition', 'select')}
            </>
          )}
          {step === 2 && (
            <>
              <div className="checks">
                <small aria-live="polite">
                  {t('explorer.selected')} ({selected.length}) ·{' '}
                  {t('caption.plural')}
                </small>
                {eligible.map((s, i) => (
                  <label key={s.id}>
                    <input
                      type="checkbox"
                      checked={d.serviceIds.includes(s.id)}
                      aria-invalid={!i && error?.field === 'services'}
                      onChange={() => toggle(s.id)}
                    />
                    {art[s.id] && <Picture name={art[s.id]} sizes="68px" />}
                    <span>
                      {s.title}
                      <small>{s.description}</small>
                    </span>
                  </label>
                ))}
              </div>
              <label className="field">
                {t('quote.date')} ({t('optional')})
                <input
                  type="date"
                  min={today()}
                  name="preferredDate"
                  aria-describedby={
                    error?.field === 'preferredDate' ? 'issue' : undefined
                  }
                  aria-invalid={error?.field === 'preferredDate'}
                  value={d.preferredDate}
                  onChange={(e) => patch({ preferredDate: e.target.value })}
                />
              </label>
              {field('notes', 'textarea', {
                maxLength: 1000,
                spellCheck: false,
              })}
            </>
          )}
          {step === 3 && (!d.receipt || demo) && (
            <>
              <div className="summary">
                <p>
                  {t('quote.' + d.vehicleType)} · {d.makeModel}
                  <br />
                  {t('quote.condition.' + d.condition)}
                </p>
                <button
                  type="button"
                  aria-label={t('change') + ' · ' + t('quote.vehicle')}
                  onClick={() => go(1)}
                >
                  {t('change')}
                </button>
              </div>
              <div className="summary">
                <p>
                  {selected.map((s) => s.title).join(', ')}
                  {d.preferredDate && (
                    <>
                      <br />
                      {dateText(d.preferredDate, lang)}
                    </>
                  )}
                  <br />
                  {d.notes}
                </p>
                <button
                  type="button"
                  aria-label={t('change') + ' · ' + t('nav.services')}
                  onClick={() => go(2)}
                >
                  {t('change')}
                </button>
              </div>
              <label className="field">
                {t('quote.method')}
                <select
                  value={method}
                  onChange={(e) => patch({ method: e.target.value })}
                >
                  {['phone', 'email'].map((m) => (
                    <option key={m} value={m}>
                      {t('quote.' + m)}
                    </option>
                  ))}
                </select>
              </label>
              {!demo && (
                <>
                  {field('name', 'text', { maxLength: 100 })}
                  {field(method, method === 'phone' ? 'tel' : 'email', {
                    maxLength: method === 'phone' ? 32 : 254,
                  })}
                  <label className="consent">
                    <input
                      type="checkbox"
                      aria-invalid={error?.field === 'consent'}
                      checked={d.consent}
                      onChange={(e) => patch({ consent: e.target.checked })}
                    />
                    {t('quote.privacy')}
                  </label>
                </>
              )}
            </>
          )}
          {error && (
            <p id="issue" role="alert" tabIndex="-1">
              {t(error.key)}
            </p>
          )}
          {d.receipt ? (
            <>
              <p role="status">
                {t(demo ? 'quote.demoSuccess' : 'quote.success')}{' '}
                {!demo && d.receipt}
              </p>
              {demo && <Preview key={lang} selected={selected} />}
              <button
                type="button"
                className="btn restart"
                onClick={() => go(1, fresh())}
              >
                {t('restart')}
              </button>
            </>
          ) : (
            <div className="actions">
              {step > 1 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => go(step - 1)}
                >
                  {t('quote.back')}
                </button>
              )}
              <button type="submit" className="btn primary">
                {t(
                  busy
                    ? 'common.loading'
                    : step < 3
                      ? 'quote.next'
                      : demo
                        ? 'quote.preview'
                        : 'quote.submit',
                )}
              </button>
            </div>
          )}
        </fieldset>
      </form>
      <div className="quoteSide">
        <figure>
          <Picture
            key={d.vehicleType}
            name={d.vehicleType === 'motorcycle' ? 'bike' : 'bay'}
            sizes="(max-width:760px) 90vw, 36vw"
          />
          <figcaption>{t('caption')}</figcaption>
        </figure>
        {step !== 3 && selected.length > 0 && (
          <div className="selected">
            <strong>
              {t('explorer.selected')} ({selected.length})
            </strong>
            <ul>
              {selected.map((s) => (
                <li key={s.id}>
                  <Icon id="check" size={16} />
                  {s.title}
                </li>
              ))}
            </ul>
          </div>
        )}
        <ContactBlock />
      </div>
    </div>
  )
}
