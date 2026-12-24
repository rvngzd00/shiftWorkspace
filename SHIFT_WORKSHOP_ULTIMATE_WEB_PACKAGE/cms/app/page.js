'use client'
import { useEffect, useState } from 'react'
import Fields from './Fields'
import { copy, groups, templates } from './labels'
const langs = ['lv', 'en', 'ru']
export default function Editor() {
  const [language, choose] = useState(0),
    [list, show] = useState(null),
    [group, category] = useState('services'),
    [item, edit] = useState(null),
    [msg, say] = useState(''),
    [busy, wait] = useState(false)
  const t = (k) => copy[k]?.[language] || k
  async function api(url, method = 'GET', body) {
    const res = await fetch('/api/' + url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) {
      if (res.status === 401) {
        show(null)
        edit(null)
      }
      throw Error(
        (res.status === 401
          ? t('credentials')
          : res.status === 409
            ? t('version')
            : t('error')) +
          ' ' +
          res.status +
          ' ' +
          (data.fieldErrors || []).join(', '),
      )
    }
    return data
  }
  async function run(action) {
    wait(true)
    say('')
    try {
      await action()
    } catch (e) {
      say(e instanceof SyntaxError ? t('error') : e.message)
    } finally {
      wait(false)
    }
  }
  async function load(g) {
    const rows = await api(g === 'quotes' ? 'admin/quotes' : 'admin/content')
    category(g)
    show(rows)
    edit(null)
  }
  useEffect(() => {
    const l = langs.indexOf(localStorage.getItem('editor-language'))
    if (l >= 0) choose(l)
    api('session')
      .then((r) => r.authorized && api('admin/content').then(show))
      .catch(() => say(t('error')))
  }, [])
  useEffect(() => {
    document.documentElement.lang = langs[language]
  }, [language])
  const records =
    list?.filter((r) => group === 'quotes' || r.category === group) || []
  function select(row) {
    say('')
    if (group === 'quotes')
      return run(async () => edit(await api('admin/quotes/' + row.id)))
    const data = row?.data || templates[group] || records[0]?.data || {}
    edit({
      id:
        row?.id || (['hours', 'seo', 'contact'].includes(group) ? 'main' : ''),
      version: row?.version || 0,
      approved: row?.approved || false,
      ownerApproved: row?.ownerApproved || false,
      json: JSON.stringify(data, null, 2),
    })
  }
  const patch = (v) => edit({ ...item, ...v })
  function save(remove = false) {
    if (remove && !confirm(t('confirm'))) return
    run(async () => {
      if (group === 'quotes')
        await api('admin/quotes/' + item.id, 'PATCH', { status: item.status })
      else {
        const { id, json, version, approved, ownerApproved } = item
        await api(
          'admin/content/' + group + '/' + encodeURIComponent(id),
          remove ? 'DELETE' : 'PUT',
          remove
            ? { version }
            : { version, approved, ownerApproved, data: JSON.parse(json) },
        )
      }
      await load(group)
      say(t('saved'))
    })
  }
  return (
    <>
      <header>
        <b>SHIFT WORKSHOP</b>
        <span>{t('editor')}</span>
        <select
          aria-label={t('language')}
          value={language}
          onChange={(e) => {
            choose(+e.target.value)
            say('')
            localStorage.setItem('editor-language', langs[e.target.value])
          }}
        >
          <option value="0">Latviešu</option>
          <option value="1">English</option>
          <option value="2">Русский</option>
        </select>
        {list && (
          <button
            onClick={() =>
              run(async () => {
                await api('logout', 'POST', {})
                edit(null)
                show(null)
                category('services')
              })
            }
          >
            {t('logout')}
          </button>
        )}
      </header>
      <main>
        <p>{t('note')}</p>
        <output role="status">{busy ? t('loading') : msg}</output>
        {!list ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const password = e.currentTarget.password.value
              run(async () => {
                await api('login', 'POST', { password })
                await load('services')
              })
            }}
          >
            <label>
              {t('password')}
              <input
                type="password"
                autoComplete="current-password"
                name="password"
                required
              />
            </label>
            <button className="primary" disabled={busy}>
              {t('login')}
            </button>
          </form>
        ) : (
          <fieldset disabled={busy}>
            <nav>
              {groups.map((g) => (
                <button
                  key={g}
                  aria-pressed={g === group}
                  onClick={() => run(() => load(g))}
                >
                  {t(g)}
                </button>
              ))}
            </nav>
            <div className="layout">
              <aside>
                <button
                  onClick={() =>
                    group === 'quotes' ? run(() => load(group)) : select(null)
                  }
                >
                  {group === 'quotes' ? t('refresh') : '+ ' + t('add')}
                </button>
                {!records.length && <p>{t('empty')}</p>}
                {records.map((row) => (
                  <button
                    key={row.id}
                    aria-pressed={row.id === item?.id}
                    onClick={() => select(row)}
                  >
                    {row.data?.title?.[langs[language]] || row.id}
                    <small>
                      {t(row.status || (row.approved ? 'approved' : 'draft'))}
                    </small>
                  </button>
                ))}
              </aside>
              {item && (
                <section>
                  {group === 'quotes' ? (
                    <>
                      <pre>{JSON.stringify(item.payload, null, 2)}</pre>
                      <select
                        value={item.status}
                        aria-label={t('quotes')}
                        onChange={(e) => patch({ status: e.target.value })}
                      >
                        {['received', 'contacted', 'closed'].map((k) => (
                          <option key={k} value={k}>
                            {t(k)}
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      <label>
                        ID
                        <input
                          disabled={!!item.version}
                          value={item.id}
                          onChange={(e) => patch({ id: e.target.value })}
                        />
                      </label>
                      <Fields
                        key={group + item.version}
                        item={item}
                        patch={patch}
                        language={language}
                        t={t}
                      />
                      {group === 'services' && <p>{t('price')}</p>}
                      <label>
                        <input
                          type="checkbox"
                          checked={item.ownerApproved}
                          onChange={(e) =>
                            patch({
                              ownerApproved: e.target.checked,
                              approved: false,
                            })
                          }
                        />
                        {t('owner')}
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          disabled={!item.ownerApproved}
                          checked={item.approved}
                          onChange={(e) =>
                            patch({ approved: e.target.checked })
                          }
                        />
                        {t('publish')}
                      </label>
                    </>
                  )}
                  <button className="primary" onClick={() => save()}>
                    {t('save')}
                  </button>
                  {!!item.version && (
                    <button onClick={() => save(true)}>{t('remove')}</button>
                  )}
                </section>
              )}
            </div>
          </fieldset>
        )}
      </main>
    </>
  )
}
