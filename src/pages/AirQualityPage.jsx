import { useMemo } from 'react'

function formatValue(value, digits = 1) {
  if (value == null || !Number.isFinite(Number(value))) return '--'
  return Number(value).toFixed(digits)
}

function getAqiLevel(aqi) {
  if (aqi == null || !Number.isFinite(Number(aqi))) {
    return {
      label: 'Belum tersedia',
      description: 'Data indeks kualitas udara belum tersedia untuk lokasi ini.',
      advice: 'Coba muat ulang beberapa saat lagi.',
      className: 'unknown',
      color: '#94a8c1'
    }
  }

  const value = Number(aqi)
  if (value <= 50) return {
    label: 'Baik',
    description: 'Kualitas udara tergolong baik dan polusi udara sedikit atau tidak berisiko.',
    advice: 'Aktivitas di luar ruangan umumnya dapat dilakukan seperti biasa.',
    className: 'good', color: '#35c98a'
  }
  if (value <= 100) return {
    label: 'Sedang',
    description: 'Kualitas udara dapat diterima, tetapi sebagian kecil orang yang sensitif mungkin terdampak.',
    advice: 'Kelompok sensitif sebaiknya memperhatikan gejala saat beraktivitas di luar.',
    className: 'moderate', color: '#e7c34e'
  }
  if (value <= 150) return {
    label: 'Tidak Sehat bagi Kelompok Sensitif',
    description: 'Kelompok sensitif dapat mulai mengalami dampak kesehatan.',
    advice: 'Anak-anak, lansia, dan orang dengan gangguan pernapasan sebaiknya mengurangi aktivitas berat di luar.',
    className: 'sensitive', color: '#f29a42'
  }
  if (value <= 200) return {
    label: 'Tidak Sehat',
    description: 'Sebagian masyarakat dapat mengalami dampak kesehatan.',
    advice: 'Kurangi aktivitas luar ruangan yang berat dan pertimbangkan memakai masker yang sesuai.',
    className: 'unhealthy', color: '#ef6b65'
  }
  if (value <= 300) return {
    label: 'Sangat Tidak Sehat',
    description: 'Risiko dampak kesehatan meningkat bagi seluruh masyarakat.',
    advice: 'Hindari aktivitas berat di luar ruangan dan tetap berada di dalam ruangan bila memungkinkan.',
    className: 'very-unhealthy', color: '#bd78d8'
  }
  return {
    label: 'Berbahaya',
    description: 'Kondisi kualitas udara berisiko tinggi bagi kesehatan.',
    advice: 'Hindari kegiatan di luar ruangan dan ikuti arahan otoritas kesehatan setempat.',
    className: 'hazardous', color: '#a85b76'
  }
}

export default function AirQualityPage({
  location,
  airQuality,
  airQualityLoading,
  airQualityError
}) {
  const current = airQuality?.current || {}
  const aqi = current.us_aqi
  const level = useMemo(() => getAqiLevel(aqi), [aqi])

  const hourly = useMemo(() => {
    const data = airQuality?.hourly
    if (!data?.time?.length) return []
    const now = Date.now()
    const start = data.time.findIndex((time) => new Date(time).getTime() >= now)
    const index = start < 0 ? 0 : start
    return data.time.slice(index, index + 8).map((time, offset) => ({
      time,
      aqi: data.us_aqi?.[index + offset],
      pm25: data.pm2_5?.[index + offset],
      pm10: data.pm10?.[index + offset]
    }))
  }, [airQuality])

  return (
    <section className="air-quality-page">
      <div className="air-quality-heading">
        <div>
          <span className="air-quality-eyebrow">AIR QUALITY MONITOR</span>
          <h2>Kualitas Udara</h2>
          <p>Pantau tingkat polusi udara di {location?.name || 'lokasi Anda'}.</p>
        </div>
        <span className="air-quality-source">◉ Open-Meteo</span>
      </div>

      {airQualityLoading && !airQuality && (
        <div className="air-quality-loading glass">
          <span className="air-quality-spinner" />
          <p>Mengambil data kualitas udara...</p>
        </div>
      )}

      {airQualityError && !airQuality && (
        <div className="air-quality-error glass">
          <span>⚠</span>
          <div><strong>Data kualitas udara belum dapat dimuat</strong><p>{airQualityError}</p></div>
        </div>
      )}

      <div className={`air-quality-main-card ${level.className}`}>
        <div className="air-quality-main-copy">
          <span className="air-quality-label">INDEKS KUALITAS UDARA (US AQI)</span>
          <div className="air-quality-score">{formatValue(aqi, 0)}</div>
          <span className="air-quality-level">{level.label}</span>
          <p>{level.description}</p>
        </div>
        <div className="air-quality-gauge" style={{ '--aqi-color': level.color }}>
          <div className="air-quality-gauge-inner">
            <strong>{formatValue(aqi, 0)}</strong>
            <small>US AQI</small>
          </div>
        </div>
      </div>

      <div className="air-quality-metrics">
        <article className="air-quality-metric glass">
          <div className="air-quality-metric-icon">◌</div>
          <div><span>PM2.5</span><strong>{formatValue(current.pm2_5)} <small>µg/m³</small></strong><p>Partikel halus</p></div>
        </article>
        <article className="air-quality-metric glass">
          <div className="air-quality-metric-icon">◍</div>
          <div><span>PM10</span><strong>{formatValue(current.pm10)} <small>µg/m³</small></strong><p>Partikel inhalabel</p></div>
        </article>
      </div>

      <article className="air-quality-advice glass">
        <div className="air-quality-advice-icon">✦</div>
        <div><span>REKOMENDASI KESEHATAN</span><h3>{level.label}</h3><p>{level.advice}</p></div>
      </article>

      <article className="air-quality-forecast glass">
        <div className="air-quality-section-title"><div><h3>Perkiraan Kualitas Udara</h3><p>Perkiraan beberapa jam ke depan</p></div><span>8 JAM</span></div>
        {hourly.length ? (
          <div className="air-quality-hourly-list">
            {hourly.map((item) => {
              const hourLevel = getAqiLevel(item.aqi)
              return <div className="air-quality-hour" key={item.time}>
                <small>{new Date(item.time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</small>
                <span className="air-quality-hour-dot" style={{ background: hourLevel.color }} />
                <strong>{formatValue(item.aqi, 0)}</strong>
                <em>AQI</em>
              </div>
            })}
          </div>
        ) : (
          <div className="air-quality-no-forecast">Data perkiraan kualitas udara belum tersedia.</div>
        )}
      </article>

      <p className="air-quality-footnote">Data kualitas udara merupakan estimasi model dan dapat berbeda dari pengukuran langsung di lapangan.</p>
    </section>
  )
}
