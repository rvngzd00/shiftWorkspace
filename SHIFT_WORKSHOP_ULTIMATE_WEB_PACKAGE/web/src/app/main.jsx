import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useState, useRef } from 'react'
import {
  BrowserRouter,
  Navigate,
  useLocation,
  useNavigationType,
} from 'react-router-dom'
import {
  demo,
  languages,
  navigation,
  dictionaries,
  local,
  published,
} from '../content/data'
import { AppContext, fresh } from '../lib/common'
import { Pages } from '../routes/Pages'
import { Header, Footer } from '../components/Shell'
import '../styles/fonts.css'
import '../styles/main.css'
import '../styles/sections.css'
import '../styles/mobile.css'
function preference() {
  try {
    return localStorage.getItem('language')
  } catch {
    return null
  }
}
const valid = (v) => Object.hasOwn(languages, v)
function App() {
  const { pathname, key } = useLocation(),
    nav = useNavigationType(),
    prefix = pathname.split('/')[1],
    lang = valid(prefix) ? prefix : valid(preference()) ? preference() : 'lv',
    path = pathname.slice(3).replace(/\/$/, '')
  const [draft, set] = useState(fresh),
    [response, update] = useState(null),
    history = useRef(new Map()),
    last = useRef()
  useEffect(() => {
    if (demo) return
    const c = new AbortController()
    published(lang, c.signal)
      .then((data) => update({ lang, data }))
      .catch(() => {
        if (!c.signal.aborted) update({ lang, error: true })
      })
    return () => c.abort()
  }, [lang])
  const data = demo
    ? local(lang)
    : response?.lang === lang
      ? response.data
      : null
  const t = (k) =>
    data?.strings[k] ||
    dictionaries[lang][k] ||
    dictionaries[lang]['unavailable']
  function patch(values) {
    set((d) => ({
      ...d,
      receipt: null,
      ...(values.vehicleType && values.vehicleType !== d.vehicleType
        ? { step: 1 }
        : {}),
      ...values,
    }))
  }
  function toggle(id) {
    patch({
      serviceIds: draft.serviceIds.includes(id)
        ? draft.serviceIds.filter((x) => x !== id)
        : [...draft.serviceIds, id],
    })
  }
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem('language', lang)
    } catch {}
    const label = navigation.find((n) => n.route === (path || '/'))?.key
    document.title = path
      ? t(label || 'missing') + ' | SHIFT WORKSHOP'
      : data?.seo?.title || t('seo.title')
    document.querySelector('meta[name=description]').content =
      data?.seo?.description || t('seo.description')
    if (!data) return
    if (last.current !== path) {
      document.querySelector('main')?.focus({ preventScroll: true })
      window.scrollTo(0, nav === 'POP' ? history.current.get(key) || 0 : 0)
    }
    last.current = path
    return () => {
      history.current.set(key, scrollY)
    }
  }, [lang, path, key, !!data])
  if (valid(prefix) && pathname.endsWith('/'))
    return <Navigate replace to={pathname.slice(0, -1)} />
  if (!valid(prefix))
    return (
      <Navigate replace to={'/' + lang + (pathname === '/' ? '' : pathname)} />
    )
  if (!data)
    return (
      <div className="wrap block" role="status">
        {response?.lang === lang && response.error ? (
          <>
            {t('unavailable')}{' '}
            <button onClick={() => location.reload()}>{t('retry')}</button>
          </>
        ) : (
          t('common.loading')
        )}
      </div>
    )
  return (
    <AppContext.Provider
      value={{ ...data, lang, path, t, draft, patch, toggle }}
    >
      <Header />
      <main id="main" tabIndex="-1">
        <Pages />
      </main>
      <Footer />
    </AppContext.Provider>
  )
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
