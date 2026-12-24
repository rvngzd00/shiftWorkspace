import { useState } from 'react'
import { Local, Icon, Picture, QuoteLink } from '../components/Shared'
import { useApp, pointer } from '../lib/common'

const scenes = ['silver', 'machine', 'tail']
export function HeroInspection() {
  const { t, lang } = useApp()
  const [scene, show] = useState(scenes[0])
  const [failed, fail] = useState(false)
  const [light, set] = useState(50)
  const words = t('hero.title').replace(/\.$/, '').split(' ')
  const first = words.splice(0, lang === 'en' ? 2 : 1).join(' ')
  function move(e) {
    if (e.buttons === 1) set(pointer(e))
  }
  return (
    <section className="hero">
      <div
        className="scene"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          set(pointer(e))
        }}
        onPointerMove={move}
      >
        <div
          key={scene}
          className={'camera ' + scene}
          style={{ '--beam': light + '%' }}
        >
          <Picture
            name={scene}
            hero
            sizes="(max-width:760px) 100vw, 73vw"
            onFail={() => fail(true)}
          />
        </div>
      </div>
      <div className="wrap heroInner">
        <div className="copy">
          <div className="kicker">{t('hero.eyebrow')}</div>
          <h1>
            {first}
            <br />
            {words.join(' ')}
            <em>.</em>
          </h1>
          <p>{t('hero.body')}</p>
        </div>
        <div className="actions">
          <QuoteLink full />
          <Local to="/experience" className="btn">
            <Icon id="grid" size={17} />
            {t('short.explore')}
          </Local>
        </div>
        <div className="instruments">
          {!failed && (
            <label className="light">
              <Icon id="sun" size={21} />
              <span>{t('short.light')}</span>
              <input
                aria-label={t('hero.light')}
                type="range"
                value={light}
                onChange={(e) => set(+e.target.value)}
              />
            </label>
          )}
          <div className="frames" role="group" aria-label={t('hero.scenes')}>
            <small>{t('caption.plural')}</small>
            {scenes.map((name) => (
              <button
                key={name}
                aria-label={t('alt.' + name)}
                aria-pressed={scene === name}
                onClick={() => {
                  if (scene !== name) {
                    show(name)
                    fail(false)
                    set(50)
                  }
                }}
              >
                <img
                  width="80"
                  height="48"
                  src={'/photos/' + name + '-160.webp'}
                  alt={t('alt.' + name)}
                  onError={(e) => (e.currentTarget.hidden = true)}
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
