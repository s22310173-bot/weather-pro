
import WeatherIcon from '../components/WeatherIcon'
import { getWeather } from '../utils/weather'

export default function AlertsPage({
  current,
  hourlyForecast = [],
  degree = '°C',
  loading = false,
  location,
  lastUpdated
}) {
  const nextHours = hourlyForecast.slice(0, 8)

  const rainValues = nextHours
    .map((item) => Number(item.rain))
    .filter((value) => Number.isFinite(value))

  const hasRainData = rainValues.length > 0
  const highestRain = hasRainData ? Math.max(...rainValues) : null

  const currentTemperature = Number(current?.temperature_2m)
  const currentCode = Number(current?.weather_code)

  const hasCurrentCode = Number.isFinite(currentCode)
  const hasTemperature = Number.isFinite(currentTemperature)

  const isThunderstorm = [95, 96, 99].includes(currentCode)
  const isHeavyRain = [65, 67, 82].includes(currentCode)

  let status = 'Cuaca relatif aman'
  let message = 'Belum terdeteksi indikasi risiko cuaca tinggi berdasarkan data prakiraan yang tersedia.'
  let statusColor = 'safe'
  let statusIcon = '☀️'
  let riskLevel = 'Risiko rendah'
  let recommendation = 'Tetap pantau perubahan cuaca sebelum melakukan aktivitas di luar ruangan.'

  if (isThunderstorm) {
    status = 'Waspada badai petir'
    message = 'Data cuaca menunjukkan kondisi badai petir. Hindari area terbuka dan segera cari tempat berlindung.'
    statusColor = 'danger'
    statusIcon = '⛈️'
    riskLevel = 'Risiko tinggi'
    recommendation = 'Hindari lapangan terbuka, pohon tinggi, dan aktivitas luar ruangan selama badai petir.'
  } else if (isHeavyRain || (highestRain !== null && highestRain >= 80)) {
    status = 'Potensi hujan tinggi'
    message = 'Data cuaca menunjukkan potensi hujan tinggi. Perhatikan kondisi lingkungan dan perubahan cuaca.'
    statusColor = 'danger'
    statusIcon = '🌧️'
    riskLevel = 'Risiko tinggi'
    recommendation = 'Siapkan perlindungan dari hujan. Berhati-hati saat bepergian dan hindari aliran air yang deras.'
  } else if (highestRain !== null && highestRain >= 60) {
    status = 'Perlu waspada hujan'
    message = 'Terdapat peluang hujan yang cukup tinggi dalam beberapa jam ke depan.'
    statusColor = 'warning'
    statusIcon = '🌦️'
    riskLevel = 'Risiko sedang'
    recommendation = 'Bawa perlengkapan hujan dan periksa kembali prakiraan sebelum bepergian.'
  } else if (highestRain !== null && highestRain >= 30) {
    status = 'Potensi hujan ringan'
    message = 'Ada kemungkinan hujan dalam beberapa jam ke depan. Tetap perhatikan perubahan cuaca.'
    statusColor = 'warning'
    statusIcon = '🌤️'
    riskLevel = 'Risiko rendah'
    recommendation = 'Pantau prakiraan cuaca secara berkala.'
  }

  const getRainLevel = (value) => {
    if (value >= 60) return 'high'
    if (value >= 30) return 'medium'
    return 'low'
  }

  const formatTime = (time) => {
    if (!time) return '--:--'

    const date = new Date(time)
    if (Number.isNaN(date.getTime())) return '--:--'

    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).replace('.', ':')
  }

  const formatUpdated = (time) => {
    if (!time) return 'Belum tersedia'

    const date = new Date(time)
    if (Number.isNaN(date.getTime())) return 'Belum tersedia'

    return date.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="alerts-loading">
        <div className="loading-spinner" />
        <p>Memuat informasi peringatan cuaca...</p>
      </div>
    )
  }

  return (
    <div className="alerts-page">

      {/* KARTU PERINGATAN UTAMA */}
      <section className={`alert-status-card ${statusColor} alert-status-compact`}>
        <div className="alert-compact-header">
          <div className="alert-status-top">
            <div className="alert-status-icon">{statusIcon}</div>
            <div>
              <span className="alert-status-label">WEATHERPRO PAPUA ALERT</span>
              <h2>{status}</h2>
            </div>
          </div>

          <span className={`alert-risk-pill ${statusColor}`}>
            {riskLevel}
          </span>
        </div>

        <p className="alert-compact-message">{message}</p>

        <div className="alert-compact-bottom">
          <div className="alert-probability-compact">
            <strong>
              {highestRain !== null ? `${highestRain}%` : '--'}
            </strong>
            <div>
              <span>Probabilitas hujan tertinggi</span>
              <small>Dalam 8 jam ke depan</small>
            </div>
          </div>

          <div className="alert-compact-meter">
            <div className="alert-compact-meter-track">
              <div
                className="alert-compact-meter-fill"
                style={{
                  width: `${highestRain !== null ? Math.min(100, Math.max(0, highestRain)) : 0}%`
                }}
              />
            </div>
            <span>
              {highestRain !== null ? 'Peluang hujan' : 'Data belum tersedia'}
            </span>
          </div>
        </div>
      </section>

      {/* INFORMASI CUACA */}
      <section className="alert-summary-grid">
        <div className="alert-summary-card">
          <div className="alert-summary-icon">📍</div>
          <div>
            <span>Lokasi dipantau</span>
            <h3>{location?.name || 'Lokasi Anda'}</h3>
            <small>{location?.admin1 || location?.country || 'Indonesia'}</small>
          </div>
        </div>

        <div className="alert-summary-card">
          <div className="alert-summary-icon">
            <WeatherIcon
              code={hasCurrentCode ? currentCode : 0}
              size={40}
            />
          </div>
          <div>
            <span>Kondisi saat ini</span>
            <h3>
              {hasCurrentCode ? getWeather(currentCode) : 'Tidak tersedia'}
            </h3>
            <small>Informasi cuaca</small>
          </div>
        </div>

        <div className="alert-summary-card">
          <div className="alert-summary-icon temperature-icon">🌡️</div>
          <div>
            <span>Suhu sekarang</span>
            <h3>
              {hasTemperature
                ? `${Math.round(currentTemperature)}${degree}`
                : '--'}
            </h3>
            <small>Suhu udara</small>
          </div>
        </div>
      </section>

      {/* REKOMENDASI */}
      <section className="rain-forecast-card">
        <div className="rain-forecast-heading">
          <div>
            <h2>🛡️ Rekomendasi Keselamatan</h2>
            <p>Berdasarkan kondisi dan prakiraan cuaca</p>
          </div>
        </div>

        <p className="alert-recommendation">{recommendation}</p>
      </section>

      {/* PRAKIRAAN HUJAN */}
      <section className="rain-forecast-card">
        <div className="rain-forecast-heading">
          <div>
            <h2>💧 Peluang Hujan Per Jam</h2>
            <p>8 jam berikutnya</p>
          </div>

          <span className="rain-heading-badge">
            {highestRain !== null ? `${highestRain}% Maks.` : 'Tidak tersedia'}
          </span>
        </div>

        {nextHours.length > 0 ? (
          <div className="rain-hour-list">
            {nextHours.map((item, index) => {
              const rawRain = Number(item.rain)
              const rain = Number.isFinite(rawRain)
                ? Math.max(0, Math.min(100, rawRain))
                : null

              const temperature = Number(item.temperature)
              const hasHourTemperature = Number.isFinite(temperature)
              const level = rain === null ? 'low' : getRainLevel(rain)

              return (
                <div
                  className="rain-hour-item"
                  key={`${item.time || 'hour'}-${index}`}
                >
                  <div className="rain-hour-top">
                    <span className="rain-hour-time">{formatTime(item.time)}</span>
                    <strong>{rain !== null ? `${rain}%` : '--'}</strong>
                  </div>

                  <div className="rain-progress-track">
                    <div
                      className={`rain-progress-fill ${level}`}
                      style={{ width: `${rain ?? 0}%` }}
                    />
                  </div>

                  <span className="rain-hour-temperature">
                    {hasHourTemperature
                      ? `${Math.round(temperature)}${degree}`
                      : '--'}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="rain-empty">
            <span>🌤️</span>
            <p>Data prakiraan per jam belum tersedia.</p>
          </div>
        )}

        <div className="rain-legend">
          <span><i className="legend-dot low" /> Rendah (0–29%)</span>
          <span><i className="legend-dot medium" /> Sedang (30–59%)</span>
          <span><i className="legend-dot high" /> Tinggi (60–100%)</span>
        </div>
      </section>

      {/* INFORMASI SUMBER */}
      <section className="rain-forecast-card">
        <div className="rain-forecast-heading">
          <div>
            <h2>ℹ️ Informasi Data</h2>
            <p>Transparansi sumber informasi cuaca</p>
          </div>
        </div>

        <p><strong>Sumber:</strong> Open-Meteo</p>
        <p><strong>Pembaruan terakhir:</strong> {formatUpdated(lastUpdated)}</p>
        <p>
          Informasi ini merupakan estimasi berdasarkan model prakiraan cuaca,
          bukan peringatan resmi BMKG. Kondisi aktual dapat berbeda,
          terutama di wilayah pegunungan dan daerah terpencil Papua.
          Untuk keadaan darurat, ikuti informasi resmi BMKG dan pemerintah setempat.
        </p>
      </section>
    </div>
  )
}
