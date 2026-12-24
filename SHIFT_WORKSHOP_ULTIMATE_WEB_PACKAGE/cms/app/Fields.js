import { useState } from 'react'
const labels = {
  title: ['Nosaukums', 'Title', 'Название'],
  description: ['Apraksts', 'Description', 'Описание'],
  vehicleTypes: ['Transports', 'Vehicle types', 'Транспорт'],
  car: ['Auto', 'Car', 'Автомобиль'],
  motorcycle: ['Motocikls', 'Motorcycle', 'Мотоцикл'],
  sources: ['Avotu ID', 'Source IDs', 'Идентификаторы источников'],
  source: ['Avots', 'Source', 'Источник'],
  date: ['Datums', 'Date', 'Дата'],
  assetIds: ['Attēlu ID', 'Image IDs', 'Идентификаторы фото'],
  localPath: ['Attēla ceļš', 'Image path', 'Путь к изображению'],
  kind: ['Veids', 'Type', 'Тип'],
  rights: ['Tiesības', 'Rights', 'Права'],
  alt: ['Attēla apraksts', 'Image description', 'Описание изображения'],
  cleared: ['Tiesības pārbaudītas', 'Rights cleared', 'Права проверены'],
  phone: ['Tālrunis', 'Phone', 'Телефон'],
  instagram: ['Instagram', 'Instagram', 'Instagram'],
  postcode: ['Pasta indekss', 'Postal code', 'Почтовый индекс'],
  address: ['Adrese', 'Address', 'Адрес'],
  price: ['Apstiprināta cena', 'Verified price', 'Цена подтверждена'],
  proof: ['Cenas avots', 'Price verification', 'Основание цены'],
  cents: ['Eiro centi', 'Euro cents', 'Евроценты'],
  actual: ['Oriģināls', 'Actual', 'Оригинал'],
  concept: ['Koncepts', 'Concept', 'Концепт'],
  illustration: ['Ilustrācija', 'Illustration', 'Иллюстрация'],
  lines: ['Viens katrā rindā', 'One per line', 'По одному в строке'],
  form: ['Lauki', 'Fields', 'Поля'],
}
export default function Fields({ item, patch, language, t }) {
  const [raw, toggle] = useState(false)
  const label = (k) => labels[k]?.[language] || k
  let data
  try {
    data = JSON.parse(item.json)
  } catch {}
  const update = (k, v) =>
    patch({
      json: JSON.stringify({ ...data, [k]: v }, null, 2),
      approved: false,
      ownerApproved: false,
    })
  function control(k, v) {
    if (k === 'price')
      return (
        <div className="pair">
          <label>
            <input
              type="checkbox"
              checked={!!v}
              onChange={(e) =>
                update(
                  k,
                  e.target.checked
                    ? { currency: 'EUR', cents: 0, proof: '', verified: true }
                    : null,
                )
              }
            />
            {label('price')}
          </label>
          {v && (
            <>
              <label>
                {label('cents')}
                <input
                  type="number"
                  min="1"
                  value={v.cents ?? 0}
                  onChange={(e) =>
                    update(k, { ...v, cents: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                {label('proof')}
                <input
                  value={v.proof || ''}
                  onChange={(e) => update(k, { ...v, proof: e.target.value })}
                />
              </label>
            </>
          )}
        </div>
      )
    if (k === 'vehicleTypes' && Array.isArray(v))
      return (
        <div className="pair">
          {['car', 'motorcycle'].map((id) => (
            <label key={id}>
              <input
                type="checkbox"
                disabled={id === 'motorcycle' && item.id !== 'wash'}
                checked={v.includes(id)}
                onChange={(e) =>
                  update(
                    k,
                    e.target.checked ? [...v, id] : v.filter((x) => x !== id),
                  )
                }
              />
              {label(id)}
            </label>
          ))}
        </div>
      )
    if (k === 'kind')
      return (
        <label>
          {label(k)}
          <select value={v} onChange={(e) => update(k, e.target.value)}>
            {['actual', 'concept', 'illustration'].map((id) => (
              <option key={id} value={id}>
                {label(id)}
              </option>
            ))}
          </select>
        </label>
      )
    if (typeof v === 'boolean')
      return (
        <label>
          <input
            type="checkbox"
            checked={v}
            onChange={(e) => update(k, e.target.checked)}
          />
          {label(k)}
        </label>
      )
    if (Array.isArray(v))
      return (
        <label>
          {label(k)} · {label('lines')}
          <textarea
            value={v.join('\n')}
            onChange={(e) =>
              update(k, e.target.value ? e.target.value.split('\n') : [])
            }
          />
        </label>
      )
    if (v && typeof v === 'object')
      return (
        <div className="localized">
          {['lv', 'en', 'ru'].map((lang) => (
            <label key={lang}>
              {label(k)} · {lang.toUpperCase()}
              <textarea
                lang={lang}
                value={v[lang] || ''}
                onChange={(e) => update(k, { ...v, [lang]: e.target.value })}
              />
            </label>
          ))}
        </div>
      )
    return (
      <label>
        {label(k)}
        {k.includes('.') ? (
          <textarea value={v} onChange={(e) => update(k, e.target.value)} />
        ) : (
          <input
            type={k === 'date' ? 'date' : 'text'}
            value={v || ''}
            onChange={(e) => update(k, e.target.value)}
          />
        )}
      </label>
    )
  }
  return (
    <>
      <button
        type="button"
        className="switch"
        disabled={!data}
        onClick={() => toggle(!raw)}
      >
        {raw ? label('form') : t('fields')}
      </button>
      {raw || !data ? (
        <label>
          {t('fields')}
          <textarea
            spellCheck={false}
            value={item.json}
            onChange={(e) =>
              patch({
                json: e.target.value,
                approved: false,
                ownerApproved: false,
              })
            }
          />
        </label>
      ) : (
        <div className="fields">
          {Object.entries(data).map(([k, v]) => (
            <div key={k}>{control(k, v)}</div>
          ))}
        </div>
      )}
    </>
  )
}
