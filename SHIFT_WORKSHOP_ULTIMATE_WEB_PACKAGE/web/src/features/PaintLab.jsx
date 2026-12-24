import { useState, useRef, useLayoutEffect } from 'react'
import { Picture, Icon } from '../components/Shared'
import { useApp, pointer } from '../lib/common'
import clean from '../../../assets/textures/finish-clean.webp'
import marked from '../../../assets/textures/finish-marked.webp'
import beam from '../../../assets/textures/inspection-light-mask.webp'
import swirl from '../../../assets/textures/swirl-mask.webp'

const samples = { marked, clean }
function Material({ mode, pos }) {
  // The highlight moves over a stationary texture at the current panel scale.
  const sample = useRef()
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      entry.target.style.setProperty('--width', entry.contentRect.width + 'px'),
    )
    observer.observe(sample.current)
    return () => observer.disconnect()
  }, [])
  return (
    <div
      ref={sample}
      className="material"
      style={{
        '--offset': 'calc(var(--width) * ' + (pos - 50) * 0.0086 + ')',
        '--map': 'url(' + samples[mode] + ')',
        '--mask': 'url(' + beam + ')',
        '--swirls': 'url(' + swirl + ')',
      }}
    >
      {mode === 'marked' && <div />}
    </div>
  )
}
export function PaintLab() {
  const { t } = useApp()
  const [pos, set] = useState(50)
  const [simulation, switchView] = useState(false)
  const [wide, toggle] = useState(false)
  const [mode, choose] = useState('marked')
  const [failed, fail] = useState(false)
  const supported = CSS.supports('mask-mode', 'luminance')
  const photo = supported && !simulation && !failed
  const options = photo ? ['narrow', 'wide'] : Object.keys(samples)
  const active = photo ? (wide ? 'wide' : 'narrow') : mode
  function move(e) {
    set(pointer(e))
  }
  return (
    <section className="lab block wrap grid">
      <div>
        <div className="kicker">{t('label.lab')}</div>
        <h2>{t('paint.title')}</h2>
        <p>{t(photo ? 'paint.body' : 'paint.simulation')}</p>
        {supported && (
          <div className="choices">
            {options.map((k) => (
              <button
                key={k}
                aria-pressed={k === active}
                onClick={() => (photo ? toggle(k === 'wide') : choose(k))}
              >
                {t('paint.' + k)}
              </button>
            ))}
          </div>
        )}
        {!failed && supported && (
          <button className="textlink" onClick={() => switchView(!simulation)}>
            {t(photo ? 'paint.material' : 'paint.photo')}
          </button>
        )}
      </div>
      <div>
        {supported ? (
          <>
            <div
              className={'sample ' + active}
              role="img"
              aria-label={
                t(photo ? 'alt.surface' : 'demo.material') +
                ' · ' +
                t('paint.' + active)
              }
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                move(e)
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) move(e)
              }}
              style={{ '--pos': pos + '%' }}
            >
              {photo ? (
                <Picture name="surface" onFail={() => fail(true)} />
              ) : (
                <Material pos={pos} mode={mode} />
              )}
              {photo && (
                <span className="handle" aria-hidden="true">
                  <svg
                    width="26"
                    height="14"
                    viewBox="0 0 26 14"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    fill="none"
                  >
                    <path d="M8 2 3 7l5 5M18 2l5 5-5 5" />
                  </svg>
                </span>
              )}
            </div>
            <div className="controls">
              <Icon id="sun" />
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                aria-label={t('paint.position')}
                value={pos}
                onKeyDown={(e) => {
                  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
                    e.preventDefault()
                    set(
                      Math.min(
                        100,
                        Math.max(0, pos + (e.key === 'ArrowLeft' ? -5 : 5)),
                      ),
                    )
                  }
                }}
                onChange={(e) => set(+e.target.value)}
              />
              <button
                onClick={() => {
                  set(50)
                  choose('marked')
                  toggle(false)
                }}
              >
                <Icon id="reset" size={16} />
                {t('paint.reset')}
              </button>
            </div>
          </>
        ) : (
          <div className="comparison">
            {Object.entries(samples).map(([k, src]) => (
              <figure key={k}>
                <img
                  src={src}
                  width="1024"
                  height="1024"
                  alt={t('paint.' + k)}
                />
                <figcaption>{t('paint.' + k)}</figcaption>
              </figure>
            ))}
          </div>
        )}
        <small>{t(photo ? 'caption' : 'demo.material')}</small>
      </div>
    </section>
  )
}
