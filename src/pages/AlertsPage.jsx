import WeatherIcon from '../components/WeatherIcon'
import { getWeather } from '../utils/weather'

export default function AlertsPage({
  current,
  hourlyForecast = [],
  degree = '°C',
  loading = false
}) {
  const nextHours = hourlyForecast.slice(0, 8)

  const rainValues = nextHours
    .map((item) => Number(item.rain))
    .filter((value) => Number.isFinite(value))

  const highestRain = rainValues.length
    ? Math.max(...rainValues)
    : 0

  const currentTemperature = Number(current?.temperature_2m)
  const currentCode = Number(current?.weather_code)

  const hasCurrentCode = Number.isFinite(currentCode)
  const hasTemperature = Number.isFinite(currentTemperature)

  const isThunderstorm = [95, 96, 99].includes(currentCode)
  const isHeavyRain = [65, 67, 82].includes(currentCode)

  let status = 'Cuaca relatif aman'
  let message =
    'Belum ada indikasi hujan dengan probabilitas tinggi pada prakiraan beberapa jam ke depan.'
  let statusColor = 'safe'
  let statusIcon = '☀️'

  if (isThunderstorm) {
    status = 'Waspada badai petir'
    message =
      'Kondisi saat ini menunjukkan badai petir. Hindari area terbuka dan tetap pantau perubahan cuaca.'
    statusColor = 'danger'
    statusIcon = '⛈️'
  } else if (isHeavyRain || highestRain > 60) {
    status = 'Potensi hujan tinggi'
    message =
      'Kondisi atau prakiraan menunjukkan potensi hujan tinggi. Siapkan perlindungan dari hujan dan berhati-hati saat bepergian.'
    statusColor = 'danger'
    statusIcon = '🌧️'
  } else if (highestRain > 30) {
    status = 'Perlu waspada'
    message =
      'Ada kemungkinan hujan dalam beberapa jam ke depan. Perhatikan perubahan kondisi cuaca.'
    statusColor = 'warning'
    statusIcon = '🌦️'
  }

  const getRainLevel = (value) => {
    if (value > 60) return 'high'
    if (value > 30) return 'medium'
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
      {/* STATUS UTAMA */}
      <section className={`alert-status-card ${statusColor}`}>
        <div className="alert-status-top">
          <div className="alert-status-icon">
            {statusIcon}
          </div>

          <span className="alert-status-label">
            STATUS CUACA SAAT INI
          </span>
        </div>

        <h2>{status}</h2>
        <p>{message}</p>

        <div className="alert-probability">
          <strong>{highestRain}%</strong>
          <span>Probabilitas hujan tertinggi</span>
          <small>Dalam 8 jam ke depan</small>
        </div>
      </section>

      {/* INFORMASI CUACA */}
      <section className="alert-summary-grid">
        <div className="alert-summary-card">
          <div className="alert-summary-icon">
            <WeatherIcon code={hasCurrentCode ? currentCode : 0} size={40} />
          </div>

          <div>
            <span>Kondisi saat ini</span>
            <h3>
              {hasCurrentCode
                ? getWeather(currentCode)
                : 'Tidak tersedia'}
            </h3>
            <small>Informasi cuaca</small>
          </div>
        </div>

        <div className="alert-summary-card">
          <div className="alert-summary-icon rain-icon">
            💧
          </div>

          <div>
            <span>Probabilitas hujan tertinggi</span>
            <h3>{highestRain}%</h3>
            <small>Dalam 8 jam ke depan</small>
          </div>
        </div>

        <div className="alert-summary-card">
          <div className="alert-summary-icon temperature-icon">
            🌡️
          </div>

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

      {/* PELUANG HUJAN PER JAM */}
      <section className="rain-forecast-card">
        <div className="rain-forecast-heading">
          <div>
            <h2>💧 Peluang Hujan Per Jam</h2>
            <p>8 jam berikutnya</p>
          </div>

          <span className="rain-heading-badge">
            {highestRain}% Maks.
          </span>
        </div>

        {nextHours.length > 0 ? (
          <div className="rain-hour-list">
            {nextHours.map((item, index) => {
              const rawRain = Number(item.rain)
              const rain = Number.isFinite(rawRain)
                ? Math.max(0, Math.min(100, rawRain))
                : 0

              const temperature = Number(item.temperature)
              const hasHourTemperature = Number.isFinite(temperature)
              const level = getRainLevel(rain)

              return (
                <div
                  className="rain-hour-item"
                  key={`${item.time || 'hour'}-${index}`}
                >
                  <div className="rain-hour-top">
                    <span className="rain-hour-time">
                      {formatTime(item.time)}
                    </span>

                    <strong>{rain}%</strong>
                  </div>

                  <div className="rain-progress-track">
                    <div
                      className={`rain-progress-fill ${level}`}
                      style={{ width: `${rain}%` }}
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
          <span><i className="legend-dot low" /> Rendah (0–30%)</span>
          <span><i className="legend-dot medium" /> Sedang (31–60%)</span>
          <span><i className="legend-dot high" /> Tinggi (61–100%)</span>
        </div>
      </section>
    </div>
  )
}
