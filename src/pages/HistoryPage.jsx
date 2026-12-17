import { useMemo } from 'react'

function formatDate(value) {
  if (!value) return 'Tanggal tidak tersedia'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia'

  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).replace(/\./g, ':')
}

function formatTemperature(item) {
  const value = item.temperature ?? item.temperature_2m ?? item.currentTemperature
  if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) {
    return '--'
  }
  // Normalisasi unit agar nilai seperti "celsius" tidak tampil
  // sebagai "29celsius", tetapi menjadi "29°C".
  const rawUnit = String(item.unit || '°C').trim().toLowerCase()
  let unit = '°C'

  if (rawUnit.includes('fahrenheit') || rawUnit === 'f' || rawUnit === '°f') {
    unit = '°F'
  } else if (rawUnit.includes('celsius') || rawUnit === 'c' || rawUnit === '°c') {
    unit = '°C'
  } else if (item.unit) {
    unit = String(item.unit).startsWith('°') ? item.unit : `°${item.unit}`
  }

  return `${Math.round(Number(value))}${unit}`
}

function getLocationLabel(item) {
  return item.admin1 || item.country || 'Wilayah tidak tersedia'
}

function getNumericValue(item, key) {
  const value = Number(item?.[key])
  return Number.isFinite(value) ? value : null
}

function LineChart({ title, subtitle, observations, dataKey, unit, precision = 0 }) {
  const values = observations.map((item) => getNumericValue(item, dataKey))
  const validValues = values.filter((value) => value !== null)

  if (!validValues.length) {
    return (
      <section className="history-analytics-card">
        <div className="history-analytics-card-heading">
          <div>
            <h3>{title}</h3>
            <p>{subtitle}</p>
          </div>
        </div>
        <div className="history-chart-empty">Belum ada data {title.toLowerCase()}.</div>
      </section>
    )
  }

  const min = Math.min(...validValues)
  const max = Math.max(...validValues)
  const range = Math.max(max - min, 1)
  const width = 600
  const height = 190
  const left = 34
  const right = 14
  const top = 16
  const bottom = 28
  const chartWidth = width - left - right
  const chartHeight = height - top - bottom
  const points = values.map((value, index) => {
    if (value === null) return null
    const x = left + (values.length <= 1 ? chartWidth / 2 : (index / (values.length - 1)) * chartWidth)
    const y = top + ((max - value) / range) * chartHeight
    return `${x},${y}`
  }).filter(Boolean).join(' ')

  return (
    <section className="history-analytics-card">
      <div className="history-analytics-card-heading">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <strong>{validValues[validValues.length - 1].toFixed(precision)}{unit}</strong>
      </div>

      <div className="history-chart-wrap">
        <svg className="history-line-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Grafik ${title}`}>
          {[0, 1, 2, 3].map((line) => {
            const y = top + (line / 3) * chartHeight
            return <line key={line} x1={left} y1={y} x2={width - right} y2={y} className="history-chart-gridline" />
          })}
          <polyline points={points} className="history-chart-line" />
          {values.map((value, index) => {
            if (value === null) return null
            const x = left + (values.length <= 1 ? chartWidth / 2 : (index / (values.length - 1)) * chartWidth)
            const y = top + ((max - value) / range) * chartHeight
            return <circle key={`${index}-${value}`} cx={x} cy={y} r="4" className="history-chart-point" />
          })}
          <text x={left} y={height - 5} className="history-chart-label">Awal</text>
          <text x={width - right} y={height - 5} textAnchor="end" className="history-chart-label">Terbaru</text>
        </svg>
      </div>
      <div className="history-chart-range">
        <span>Terendah: {Math.min(...validValues).toFixed(precision)}{unit}</span>
        <span>Tertinggi: {Math.max(...validValues).toFixed(precision)}{unit}</span>
      </div>
    </section>
  )
}

function RainChart({ observations }) {
  const values = observations.map((item) => getNumericValue(item, 'precipitation'))
  const validValues = values.filter((value) => value !== null)
  const max = Math.max(...validValues, 0)

  return (
    <section className="history-analytics-card">
      <div className="history-analytics-card-heading">
        <div>
          <h3>Curah hujan tercatat</h3>
          <p>Presipitasi saat pengamatan (mm)</p>
        </div>
        <strong>{validValues.length ? `${validValues[validValues.length - 1].toFixed(1)} mm` : '--'}</strong>
      </div>

      {validValues.length ? (
        <div className="history-rain-chart" role="img" aria-label="Grafik presipitasi saat pengamatan">
          {values.map((value, index) => (
            <div className="history-rain-column" key={`${index}-${value}`}>
              <div className="history-rain-track">
                <span style={{ height: `${max > 0 && value !== null ? Math.max((value / max) * 100, value > 0 ? 4 : 0) : 0}%` }} />
              </div>
              <small>{value === null ? '—' : value.toFixed(1)}</small>
            </div>
          ))}
        </div>
      ) : (
        <div className="history-chart-empty">Belum ada data curah hujan.</div>
      )}
      <div className="history-chart-range">
        <span>{validValues.length} pengamatan</span>
        <span>Maksimum: {validValues.length ? `${max.toFixed(1)} mm` : '--'}</span>
      </div>
    </section>
  )
}

export default function HistoryPage({
  history = [],
  weatherObservations = [],
  location,
  onOpenHistory,
  onClearHistory
}) {
  const safeHistory = Array.isArray(history) ? history : []

  const chartObservations = useMemo(() => {
    if (!Array.isArray(weatherObservations)) return []

    let filtered = weatherObservations
    const latitude = Number(location?.latitude)
    const longitude = Number(location?.longitude)

    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      filtered = filtered.filter((item) =>
        Math.abs(Number(item.latitude) - latitude) < 0.01 &&
        Math.abs(Number(item.longitude) - longitude) < 0.01
      )
    }

    return [...filtered]
      .filter((item) => item && item.time)
      .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime())
      .slice(-12)
  }, [weatherObservations, location?.latitude, location?.longitude])

  return (
    <div className="history-page">
      <section className="history-heading">
        <div>
          <div className="history-eyebrow">WEATHER ACTIVITY</div>
          <h2>🕘 Riwayat Pencarian Cuaca</h2>
          <p>Daftar lokasi cuaca yang pernah kamu cari.</p>
          {safeHistory.length > 0 && (
            <span className="history-count">{safeHistory.length} lokasi tersimpan</span>
          )}
        </div>

        {safeHistory.length > 0 && (
          <button
            type="button"
            className="history-clear-button"
            onClick={() => onClearHistory?.()}
            disabled={!onClearHistory}
          >
            <span aria-hidden="true">🗑</span> Hapus semua
          </button>
        )}
      </section>

      <section className="history-analytics">
        <div className="history-analytics-heading">
          <div>
            <div className="history-eyebrow">WEATHER INSIGHTS</div>
            <h2>Analisis Riwayat Cuaca</h2>
            <p>Grafik dibuat dari pengamatan cuaca yang tersimpan di perangkat ini.</p>
          </div>
          <span className="history-analytics-count">{chartObservations.length} pengamatan</span>
        </div>

        {chartObservations.length ? (
          <div className="history-analytics-grid">
            <LineChart
              title="Perubahan suhu"
              subtitle="Suhu udara saat pengamatan"
              observations={chartObservations}
              dataKey="temperature"
              unit="°C"
            />
            <RainChart observations={chartObservations} />
            <LineChart
              title="Kelembapan udara"
              subtitle="Kelembapan relatif saat pengamatan"
              observations={chartObservations}
              dataKey="humidity"
              unit="%"
            />
          </div>
        ) : (
          <div className="history-analytics-empty">
            <div aria-hidden="true">📊</div>
            <h3>Data analisis sedang dikumpulkan</h3>
            <p>Grafik akan muncul setelah WeatherPro menyimpan beberapa pengamatan cuaca untuk lokasi yang sedang dipilih.</p>
          </div>
        )}
      </section>

      {safeHistory.length > 0 ? (
        <section className="history-list">
          {safeHistory.map((item, index) => {
            const dateValue = item.time || item.date || item.timestamp
            const locationName = item.name || 'Lokasi tidak diketahui'
            const key = [item.latitude ?? 'lat', item.longitude ?? 'lon', dateValue ?? index].join('-')

            return (
              <article className="history-card" key={key}>
                <div className="history-weather-icon" aria-hidden="true">🌡️</div>
                <div className="history-details">
                  <h3>{locationName}</h3>
                  <p>{getLocationLabel(item)}{' · '}{formatDate(dateValue)}</p>
                  <span className="history-temperature">{formatTemperature(item)}</span>
                </div>
                <button
                  type="button"
                  className="history-open-button"
                  onClick={() => onOpenHistory?.(item)}
                  disabled={!onOpenHistory}
                  aria-label={`Buka cuaca untuk ${locationName}`}
                >
                  Buka <span aria-hidden="true">→</span>
                </button>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="history-empty">
          <div className="history-empty-icon" aria-hidden="true">🕘</div>
          <h3>Belum ada riwayat cuaca</h3>
          <p>Kota yang kamu cari akan muncul di halaman ini.</p>
        </section>
      )}
    </div>
  )
}
