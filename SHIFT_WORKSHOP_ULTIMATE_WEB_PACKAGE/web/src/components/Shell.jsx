import { useRef, useState } from 'react'
import { useNavigate, NavLink } from 'react-router-dom'
import { useApp, dateText } from '../lib/common'
import { demo, languages, navigation } from '../content/data'
import { Local, Icon, QuoteLink, SelectService } from './Shared'
function Brand() {
  return (
    <Local className="brand">
      <strong>SHIFT</strong> <span>WORKSHOP</span>
    </Local>
  )
}
function LocaleSwitcher() {
  const { lang, path, t } = useApp(),
    go = useNavigate()
  return (
    <label className="locale">
      <Icon id="globe" size={17} />
      {lang.toUpperCase()}
      <Icon id="down" size={14} />
      <select
        value={lang}
        aria-label={t('nav.language')}
        onChange={(e) => go('/' + e.target.value + path)}
      >
        {Object.entries(languages).map(([v, name]) => (
          <option key={v} lang={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
function Nav({ close }) {
  const { lang, t, projects } = useApp()
  return (
    <nav>
      {navigation
        .filter((n) => projects.length || n.route !== '/projects')
        .map((n) => (
          <NavLink
            end
            key={n.key}
            onClick={close}
            to={'/' + lang + (n.route === '/' ? '' : n.route)}
          >
            {t(n.key)}
          </NavLink>
        ))}
    </nav>
  )
}
function MobileNav() {
  const dialog = useRef(),
    { t } = useApp()
  const close = () => dialog.current.close()
  return (
    <>
      <button
        className="burger"
        aria-label={t('nav.menu')}
        onClick={() => dialog.current.showModal()}
      >
        <Icon id="menu" size={26} />
      </button>
      <dialog ref={dialog} aria-label={t('nav.menu')}>
        <button aria-label={t('nav.close')} onClick={close}>
          <Icon id="close" />
        </button>
        <Nav close={close} />
        <Instagram />
      </dialog>
    </>
  )
}
function Instagram({ compact = false }) {
  const { contact, t } = useApp()
  return (
    <a
      className="instagram"
      href={contact.instagram}
      rel="noreferrer"
      target="_blank"
      aria-label={t('contact.instagram')}
    >
      <Icon id="instagram" size={21} />
      {!compact && t('contact.instagram')}
    </a>
  )
}
function Call() {
  const { contact, t } = useApp()
  const phone = contact.phone.replace(
    /^(\+371)(\d{2})(\d{3})(\d{3})$/,
    '$1 $2 $3 $4',
  )
  return (
    <a
      className="call"
      href={'tel:' + contact.phone}
      aria-label={t('contact.call') + ' ' + phone}
    >
      <Icon id="phone" size={18} />
      <span>{phone}</span>
    </a>
  )
}
export function Header() {
  const { t } = useApp()
  return (
    <header>
      <a className="skip" href="#main">
        {t('common.skip')}
      </a>
      <div className="wrap bar">
        <Brand />
        <Nav />
        <div className="utils">
          <Instagram compact />
          <LocaleSwitcher />
          <Call />
          <MobileNav />
        </div>
      </div>
    </header>
  )
}
export function ContactBlock() {
  const { contact, t } = useApp()
  return (
    <aside className="contact">
      <h2>{t('contact.title')}</h2>
      <Call />
      <Instagram />
      <p>
        {contact.address} <span className="zip">· {contact.postcode}</span>
        <br />
        {contact.hours}
      </p>
    </aside>
  )
}
function WorkPhoto({ asset }) {
  const { t } = useApp(),
    [failed, hide] = useState(false)
  if (failed) return null
  return (
    <figure className="workPhoto">
      <img
        loading="lazy"
        src={asset.path}
        alt={asset.alt}
        onError={() => hide(true)}
      />
      {asset.kind !== 'actual' && <figcaption>{t('caption')}</figcaption>}
    </figure>
  )
}
export function CaseProof({ page = false }) {
  const { projects, lang, t, services } = useApp(),
    interior = services.find((s) => s.id === 'interior'),
    H = page ? 'h1' : 'h2'
  if (!projects.length) return null
  return (
    <section className="paper">
      <div className="wrap block">
        {projects.map((p) => (
          <article className="case grid" key={p.id}>
            <div>
              <div className="kicker">{t('label.work')}</div>
              <time dateTime={p.date}>{dateText(p.date, lang)}</time>
            </div>
            <div>
              <H>{p.title}</H>
              <p>{p.description}</p>
              {page &&
                p.gallery?.map((asset) => (
                  <WorkPhoto key={asset.path} asset={asset} />
                ))}
              <a
                className="textlink"
                href={p.source}
                target="_blank"
                rel="noreferrer"
              >
                {t('case.source')} <Icon id="external" size={17} />
              </a>
              {page && p.id === 'interior-2025' && (
                <>
                  <p>{t('case.tip')}</p>
                  <div className="actions">
                    {interior && <SelectService service={interior} />}
                    <QuoteLink />
                  </div>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
export function Footer() {
  const { t, path } = useApp()
  return (
    <footer>
      <div className="wrap">
        {path !== '/contact' && (
          <div className="outro grid">
            <div>
              <h2>{t('outro')}</h2>
              <QuoteLink full />
            </div>
            <ContactBlock />
          </div>
        )}
        <div className="foot">
          <Brand />
          {demo && <small>{t('demo.notice')}</small>}
          <LocaleSwitcher />
        </div>
      </div>
    </footer>
  )
}
