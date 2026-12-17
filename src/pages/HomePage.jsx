
import { formatHour, formatDay, getWeather } from '../utils/weather'
import WeatherIcon from '../components/WeatherIcon'

// Foto latar berdasarkan kondisi cuaca
function getWeatherBackground(code, isDay) {
  code = Number(code)

  if (!isDay && ![71, 73, 75, 77, 85, 86, 95, 96, 99].includes(code)) {
    return 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
  }

  if ([0, 1, 2].includes(code)) {
    return isDay
      ? 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2000&q=90'
      : 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
  }

  if ([3, 45, 48].includes(code)) {
    return 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2000&q=90'
  }

  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=2000&q=90'
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return 'https://images.unsplash.com/photo-1418985991508-e47386d96a71?auto=format&fit=crop&w=2000&q=90'
  }

  if ([95, 96, 99].includes(code)) {
    return 'https://images.unsplash.com/photo-1433863448220-78aaa064ff47?auto=format&fit=crop&w=2000&q=90'
  }

  return isDay
    ? 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2000&q=90'
    : 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
}

function getWeatherEffect(code) {
  code = Number(code)

  if ([51, 53, 55, 56, 57].includes(code)) return 'drizzle'

  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'rain'
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow'
  if ([95, 96, 99].includes(code)) return 'thunder'
  if ([45, 48].includes(code)) return 'fog'
  if ([1, 2, 3].includes(code)) return 'cloudy'

  return 'clear'
}

// Informasi indeks UV
function getUVInfo(value) {
  const uv = Number(value)

  if (!Number.isFinite(uv)) {
    return {
      level: 'Belum tersedia',
      advice: 'Data indeks UV belum tersedia.',
      color: '#94a3b8'
    }
  }

  if (uv < 3) {
    return {
      level: 'Rendah',
      advice: 'Risiko rendah. Perlindungan khusus umumnya tidak diperlukan.',
      color: '#22c55e'
    }
  }

  if (uv < 6) {
    return {
      level: 'Sedang',
      advice: 'Gunakan kacamata hitam dan perlindungan kulit saat berada di luar.',
      color: '#eab308'
    }
  }

  if (uv < 8) {
    return {
      level: 'Tinggi',
      advice: 'Gunakan tabir surya, topi, dan cari tempat teduh.',
      color: '#f97316'
    }
  }

  if (uv < 11) {
    return {
      level: 'Sangat Tinggi',
      advice: 'Kurangi paparan matahari langsung dan gunakan perlindungan ekstra.',
      color: '#ef4444'
    }
  }

  return {
    level: 'Ekstrem',
    advice: 'Hindari paparan matahari langsung sebisa mungkin.',
    color: '#a855f7'
  }
}

// Komponen awan realistis
function RealisticCloud() {
  return (
    <svg
      className="realistic-cloud"
      viewBox="0 0 260 170"
      role="img"
      aria-label="Awan tebal berlapis"
    >
      <defs>
        <linearGradient id="cloudMain" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="42%" stopColor="#e8f0f8" stopOpacity="0.91" />
          <stop offset="100%" stopColor="#a9bacb" stopOpacity="0.82" />
        </linearGradient>

        <linearGradient id="cloudLower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#dce7f1" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#647b91" stopOpacity="0.48" />
        </linearGradient>

        <radialGradient id="cloudHighlight" cx="38%" cy="20%" r="72%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
          <stop offset="58%" stopColor="#f4f8fc" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>

        <filter id="cloudSoftEdge" x="-20%" y="-25%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="3.2" />
        </filter>

        <filter id="cloudDepth" x="-25%" y="-30%" width="150%" height="170%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>

      <ellipse
        cx="132"
        cy="132"
        rx="91"
        ry="17"
        fill="#07182a"
        opacity="0.25"
        filter="url(#cloudDepth)"
      />

      <path
        d="M35 112 C20 108 18 91 27 79 C34 69 47 65 61 69 C65 48 83 34 104 36 C124 37 138 49 143 66 C157 53 178 55 190 69 C208 69 222 83 222 99 C222 113 211 122 194 123 L54 123 C45 122 39 118 35 112Z"
        fill="#b9c9d8"
        opacity="0.52"
        filter="url(#cloudSoftEdge)"
      />

      <path
        d="M31 111 C19 106 18 91 25 80 C32 69 45 64 59 68 C62 48 80 32 102 33 C124 33 140 47 145 66 C154 57 166 54 178 59 C190 63 197 73 199 84 C214 84 226 95 225 108 C224 121 212 128 194 129 L54 129 C43 128 35 122 31 111Z"
        fill="url(#cloudMain)"
      />

      <path
        d="M38 101 C39 83 50 76 65 79 C70 55 87 43 105 44 C124 44 137 57 141 76 C153 64 170 64 181 75 C188 80 191 88 191 96 C170 88 151 91 137 99 C111 111 75 109 38 101Z"
        fill="url(#cloudHighlight)"
        opacity="0.82"
      />

      <path
        d="M29 105 C51 112 69 109 88 105 C111 100 130 105 148 111 C171 118 199 114 222 103 C222 119 210 128 192 129 L54 129 C41 128 32 120 29 105Z"
        fill="url(#cloudLower)"
        opacity="0.72"
      />

      <path
        d="M44 83 C50 69 59 68 68 71 M83 48 C96 37 119 40 131 56 M151 75 C163 64 179 68 187 81"
        fill="none"
        stroke="#ffffff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.18"
        filter="url(#cloudSoftEdge)"
      />
    </svg>
  )
}

export default function HomePage({
  location,
  current,
  hourlyForecast = [],
  daily,
  loading,
  lastUpdated,
  degree = '°C'
}) {
  if (loading && !current) {
    return (
      <div className="glass loading-panel">
        <div className="loader" />
        <p>Mengambil informasi cuaca...</p>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="glass loading-panel">
        Data cuaca belum tersedia. Silakan cari kota atau gunakan GPS.
      </div>
    )
  }

  const temperature = Math.round(current.temperature_2m)
  const feelsLike = Math.round(current.apparent_temperature)

  const isDay = current.is_day !== undefined
    ? current.is_day === 1
    : new Date().getHours() >= 6 && new Date().getHours() < 18

  const weatherCode = Number(current.weather_code)

  const backgroundImage = getWeatherBackground(weatherCode, isDay)
  const weatherEffect = getWeatherEffect(weatherCode)

  const uvValue = current.uv_index
  const uvInfo = getUVInfo(uvValue)

  const locationDetails = [
    location?.admin2,
    location?.admin1,
    location?.country
  ]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)

  return (
    <div
      className="page-content"
      style={{
        '--weather-background': `url("${backgroundImage}")`
      }}
    >
      {/* LOKASI */}
      <section className="location-heading">
        <span>📍</span>

        <div>
          <h2>{location?.name || 'Lokasi Anda'}</h2>

          <p className="location-address">
            {locationDetails.join(', ')}
          </p>

          <p>● Data cuaca terbaru</p>
        </div>
      </section>

      {/* CUACA SEKARANG */}
      <section
        className={`current-weather weather-photo-background weather-effect weather-effect-${weatherEffect} ${isDay ? 'is-day' : 'is-night'}`}
        style={{
          backgroundImage: `
            linear-gradient(
              90deg,
              rgba(5, 15, 30, 0.34),
              rgba(5, 15, 30, 0.16),
              rgba(5, 15, 30, 0.08)
            ),
            url("${backgroundImage}")
          `
        }}
      >
        {!isDay && ['clear', 'cloudy'].includes(weatherEffect) && (
          <div
            className={`night-sky-overlay ${
              weatherEffect === 'cloudy' ? 'night-sky-cloudy' : 'night-sky-clear'
            }`}
            aria-hidden="true"
          >
            {weatherEffect === 'cloudy' && (
              <span className="night-cloud-cover" />
            )}
          </div>
        )}

        <div className="weather-animation" aria-hidden="true" />

        <div className="current-copy">
          <div className="eyebrow">
            KONDISI CUACA SEKARANG
          </div>

          <div className="temperature">
            {temperature}<span>{degree}</span>
          </div>

          <h2>{getWeather(weatherCode)}</h2>

          <p>Terasa seperti {feelsLike}{degree}</p>

          <div className="weather-location-tag">
            📍 {location?.name}
          </div>
        </div>

        <div className="weather-symbol">
          {[2, 3].includes(weatherCode)
            ? <RealisticCloud />
            : (
              <WeatherIcon
                code={weatherCode}
                size={150}
              />
            )}
        </div>
      </section>

      {/* INFORMASI CUACA */}
      <section className="metric-row">
        <article className="glass metric-card">
          <span className="metric-icon">💧</span>
          <div>
            <small>Kelembapan</small>
            <strong>
              {current.relative_humidity_2m ?? '--'}%
            </strong>
            <em>Kelembapan udara</em>
          </div>
        </article>

        <article className="glass metric-card">
          <span className="metric-icon">🌬️</span>
          <div>
            <small>Kecepatan Angin</small>
            <strong>
              {current.wind_speed_10m ?? '--'} km/jam
            </strong>
            <em>Kecepatan angin saat ini</em>
          </div>
        </article>

        <article className="glass metric-card">
          <span className="metric-icon">◉</span>
          <div>
            <small>Tekanan Udara</small>
            <strong>
              {current.surface_pressure != null
                ? `${Math.round(current.surface_pressure)} hPa`
                : '--'}
            </strong>
            <em>Tekanan permukaan</em>
          </div>
        </article>
      </section>

      {/* INDEKS UV */}
      <section className="glass uv-panel">
        <div className="uv-header">
          <div>
            <small>INDEKS ULTRAVIOLET</small>
            <h3>☀️ Indeks UV Saat Ini</h3>
          </div>

          <span
            className="uv-level"
            style={{ color: uvInfo.color }}
          >
            {uvInfo.level}
          </span>
        </div>

        <div className="uv-content">
          <strong className="uv-number">
            {uvValue != null && Number.isFinite(Number(uvValue))
              ? Number(uvValue).toFixed(1)
              : '--'}
          </strong>

          <div className="uv-description">
            <strong>Tingkat paparan sinar matahari</strong>
            <p>{uvInfo.advice}</p>
          </div>
        </div>

        <div className="uv-scale">
          <div
            className="uv-scale-fill"
            style={{
              width: `${
                uvValue != null && Number.isFinite(Number(uvValue))
                  ? Math.min(100, Math.max(0, (Number(uvValue) / 11) * 100))
                  : 0
              }%`,
              background: uvInfo.color
            }}
          />
        </div>

        <small className="uv-scale-label">
          Skala UV: 0–2 Rendah · 3–5 Sedang · 6–7 Tinggi · 8–10 Sangat Tinggi · 11+ Ekstrem
        </small>
      </section>

      {/* PREDIKSI CUACA 24 JAM */}
      <section className="glass forecast-panel">
        <div className="panel-title">
          <h3>◷ Prediksi Cuaca 24 Jam</h3>
          <span>{hourlyForecast.length} jam ke depan</span>
        </div>

        {hourlyForecast.length > 0 ? (
          <>
            {/* GRAFIK SUHU */}
            <div style={{ marginBottom: '22px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '14px'
              }}>
                <strong>🌡️ Grafik Suhu Per Jam</strong>
                <small style={{ opacity: 0.7 }}>Suhu {degree}</small>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(24, minmax(34px, 1fr))',
                gap: '7px',
                overflowX: 'auto',
                paddingBottom: '10px'
              }}>
                {hourlyForecast.map((item) => {
                  const values = hourlyForecast
                    .map(hour => Number(hour.temperature))
                    .filter(Number.isFinite)
                  const minTemp = values.length ? Math.min(...values) : 0
                  const maxTemp = values.length ? Math.max(...values) : 1
                  const range = maxTemp - minTemp || 1
                  const temp = Number(item.temperature)
                  const height = Number.isFinite(temp)
                    ? 24 + ((temp - minTemp) / range) * 65
                    : 24

                  return (
                    <div key={item.time} style={{ minWidth: '34px', textAlign: 'center' }}>
                      <strong style={{ display: 'block', fontSize: '11px', marginBottom: '7px' }}>
                        {Number.isFinite(temp) ? `${Math.round(temp)}°` : '--'}
                      </strong>
                      <div style={{ height: '95px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                        <div style={{
                          width: '15px',
                          height: `${height}px`,
                          borderRadius: '8px 8px 3px 3px',
                          background: 'linear-gradient(180deg, #38bdf8, #2563eb)',
                          opacity: 0.9
                        }} />
                      </div>
                      <small style={{ display: 'block', marginTop: '7px', fontSize: '10px', opacity: 0.7 }}>
                        {formatHour(item.time)}
                      </small>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* PELUANG HUJAN */}
            <div style={{ marginBottom: '18px' }}>
              <strong>🌧️ Peluang Hujan Per Jam</strong>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(24, minmax(34px, 1fr))',
                gap: '7px',
                overflowX: 'auto',
                paddingTop: '12px',
                paddingBottom: '8px'
              }}>
                {hourlyForecast.map((item) => {
                  const rain = Math.max(0, Math.min(100, Number(item.rain) || 0))
                  return (
                    <div key={item.time} style={{ minWidth: '34px', textAlign: 'center' }}>
                      <div style={{ height: '7px', background: 'rgba(148,163,184,0.2)', borderRadius: '10px', overflow: 'hidden', marginBottom: '6px' }}>
                        <div style={{ width: `${rain}%`, height: '100%', background: '#38bdf8', borderRadius: '10px' }} />
                      </div>
                      <small style={{ fontSize: '10px' }}>{rain}%</small>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* DETAIL PRAKIRAAN PER JAM */}
            <div className="panel-title">
              <h3>☁️ Detail Setiap Jam</h3>
              <span>Geser untuk melihat</span>
            </div>
            <div className="hourly-list" style={{
              overflowX: 'auto',
              display: 'flex',
              gap: '12px',
              paddingBottom: '12px'
            }}>
              {hourlyForecast.map((item, index) => (
                <div className="hour-item" key={item.time} style={{ minWidth: '85px', flexShrink: 0 }}>
                  <small>{index === 0 ? 'Sekarang' : formatHour(item.time)}</small>
                  <WeatherIcon code={item.code} size={38} />
                  <strong>
                    {Number.isFinite(Number(item.temperature)) ? `${Math.round(item.temperature)}°` : '--'}
                  </strong>
                  <em>💧 {item.rain ?? 0}%</em>
                </div>
              ))}
            </div>

            {/* REKOMENDASI AKTIVITAS */}
            {(() => {
              const rainyCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]
              const bestHour = hourlyForecast.find((item) =>
                (Number(item.rain) || 0) <= 30 && !rainyCodes.includes(Number(item.code))
              )

              return (
                <div style={{
                  marginTop: '18px',
                  padding: '16px',
                  borderRadius: '15px',
                  background: 'rgba(56, 189, 248, 0.10)',
                  border: '1px solid rgba(56, 189, 248, 0.22)'
                }}>
                  <strong>✨ Rekomendasi Aktivitas</strong>
                  {bestHour ? (
                    <>
                      <p style={{ margin: '9px 0 5px' }}>
                        Waktu yang lebih mendukung aktivitas luar ruangan:
                      </p>
                      <strong style={{ fontSize: '20px' }}>{formatHour(bestHour.time)}</strong>
                      <p style={{ marginTop: '7px' }}>
                        Suhu sekitar {Math.round(bestHour.temperature)}{degree} dengan peluang hujan {bestHour.rain ?? 0}%.
                      </p>
                    </>
                  ) : (
                    <p style={{ marginTop: '9px' }}>
                      Belum ditemukan waktu dengan peluang hujan rendah. Periksa prakiraan sebelum beraktivitas di luar.
                    </p>
                  )}
                  <small style={{ opacity: 0.7 }}>
                    Rekomendasi berdasarkan peluang hujan dan kode cuaca, bukan jaminan kondisi aktual.
                  </small>
                </div>
              )
            })()}
          </>
        ) : (
          <p className="muted-copy">Data prakiraan 24 jam belum tersedia.</p>
        )}
      </section>

      {/* PRAKIRAAN 7 HARI */}
      <section className="glass forecast-panel">
        <div className="panel-title">
          <h3>▦ Prakiraan 7 Hari</h3>
          <span>Mingguan</span>
        </div>

        {daily?.time?.length ? (
          <div className="daily-list">
            {daily.time.map((day, index) => (
              <div className="day-item" key={day}>
                <div>
                  <strong>
                    {index === 0 ? 'Hari ini' : formatDay(day)}
                  </strong>

                  <small>
                    {new Date(`${day}T12:00:00`).toLocaleDateString(
                      'id-ID',
                      {
                        day: '2-digit',
                        month: 'short'
                      }
                    )}
                  </small>
                </div>

                <WeatherIcon
                  code={daily.weather_code[index]}
                  size={36}
                />

                <small className="day-condition">
                  {getWeather(daily.weather_code[index])}
                </small>

                <strong>
                  {Math.round(daily.temperature_2m_max[index])}°
                  <i>
                    {' / '}
                    {Math.round(daily.temperature_2m_min[index])}°
                  </i>
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted-copy">
            Prakiraan mingguan belum tersedia.
          </p>
        )}
      </section>

      {/* WAKTU PEMBARUAN */}
      <p className="updated-note">
        {lastUpdated
          ? `Terakhir diperbarui ${lastUpdated.toLocaleTimeString('id-ID')}`
          : 'Menunggu data terbaru'}
      </p>
    </div>
  )
}
