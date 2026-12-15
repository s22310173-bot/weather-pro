import { formatHour, formatDay, getWeather } from '../utils/weather'
import WeatherIcon from '../components/WeatherIcon'

// Foto latar bernuansa alam yang tenang, disesuaikan dengan kondisi cuaca
function getWeatherBackground(code, isDay) {
  code = Number(code)

  // Pada malam hari gunakan foto malam untuk cerah, berawan, berkabut, dan hujan.
  // Efek hujan/kabut tetap ditentukan terpisah oleh kode cuaca.
  if (!isDay && ![71, 73, 75, 77, 85, 86, 95, 96, 99].includes(code)) {
    return 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
  }

  // Cerah dan sedikit berawan: danau pegunungan yang tenang
  if ([0, 1, 2].includes(code)) {
    return isDay
      ? 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2000&q=90'
      : 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
  }

  // Berawan dan berkabut: suasana hutan yang sejuk
  if ([3, 45, 48].includes(code)) {
    return 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2000&q=90'
  }

  // Hujan: suasana alam yang teduh
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'https://images.unsplash.com/photo-1519692933481-e162a57d6721?auto=format&fit=crop&w=2000&q=90'
  }

  // Salju
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return 'https://images.unsplash.com/photo-1418985991508-e47386d96a71?auto=format&fit=crop&w=2000&q=90'
  }

  // Badai
  if ([95, 96, 99].includes(code)) {
    return 'https://images.unsplash.com/photo-1433863448220-78aaa064ff47?auto=format&fit=crop&w=2000&q=90'
  }

  return isDay
    ? 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2000&q=90'
    : 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
}

function getWeatherEffect(code) {
  code = Number(code)

  // Kode 51–57: gerimis / drizzle (efek hujan ringan)
  if ([51, 53, 55, 56, 57].includes(code)) {
    return 'drizzle'
  }

  // Kode 61–82: hujan dan shower
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return 'rain'
  }

  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return 'snow'
  }

  if ([95, 96, 99].includes(code)) {
    return 'thunder'
  }

  if ([45, 48].includes(code)) {
    return 'fog'
  }

  if ([1, 2, 3].includes(code)) {
    return 'cloudy'
  }

  return 'clear'
}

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

      {/* Bayangan awan yang menyatu dengan latar */}
      <ellipse
        cx="132"
        cy="132"
        rx="91"
        ry="17"
        fill="#07182a"
        opacity="0.25"
        filter="url(#cloudDepth)"
      />

      {/* Lapisan belakang untuk memberi volume */}
      <path
        d="M35 112
           C20 108 18 91 27 79
           C34 69 47 65 61 69
           C65 48 83 34 104 36
           C124 37 138 49 143 66
           C157 53 178 55 190 69
           C208 69 222 83 222 99
           C222 113 211 122 194 123
           L54 123 C45 122 39 118 35 112Z"
        fill="#b9c9d8"
        opacity="0.52"
        filter="url(#cloudSoftEdge)"
      />

      {/* Bentuk utama dengan tepi lembut dan tidak simetris */}
      <path
        d="M31 111
           C19 106 18 91 25 80
           C32 69 45 64 59 68
           C62 48 80 32 102 33
           C124 33 140 47 145 66
           C154 57 166 54 178 59
           C190 63 197 73 199 84
           C214 84 226 95 225 108
           C224 121 212 128 194 129
           L54 129 C43 128 35 122 31 111Z"
        fill="url(#cloudMain)"
      />

      {/* Cahaya lembut pada sisi atas awan */}
      <path
        d="M38 101
           C39 83 50 76 65 79
           C70 55 87 43 105 44
           C124 44 137 57 141 76
           C153 64 170 64 181 75
           C188 80 191 88 191 96
           C170 88 151 91 137 99
           C111 111 75 109 38 101Z"
        fill="url(#cloudHighlight)"
        opacity="0.82"
      />

      {/* Bayangan bawah yang halus */}
      <path
        d="M29 105
           C51 112 69 109 88 105
           C111 100 130 105 148 111
           C171 118 199 114 222 103
           C222 119 210 128 192 129
           L54 129 C41 128 32 120 29 105Z"
        fill="url(#cloudLower)"
        opacity="0.72"
      />

      {/* Kabut tipis di tepian agar tidak tampak seperti ikon datar */}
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

  const backgroundImage = getWeatherBackground(
    weatherCode,
    isDay
  )

  const weatherEffect = getWeatherEffect(weatherCode)

  // Menyusun nama lokasi lengkap
  const locationDetails = [
    location?.admin2,
    location?.admin1,
    location?.country
  ]
    .filter(Boolean)
    .filter((value, index, array) =>
      array.indexOf(value) === index
    )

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

      {/* CUACA SEKARANG DENGAN ANIMASI */}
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
        {/* LAPISAN LANGIT MALAM: BINTANG DAN BULAN */}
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

        {/* LAPISAN ANIMASI CUACA */}
        <div
          className="weather-animation"
          aria-hidden="true"
        />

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

      {/* PRAKIRAAN PER JAM */}
      <section className="glass forecast-panel">
        <div className="panel-title">
          <h3>◷ Prakiraan per Jam</h3>
          <span>8 jam ke depan</span>
        </div>

        <div className="hourly-list">
          {hourlyForecast.map((item, index) => (
            <div className="hour-item" key={item.time}>
              <small>
                {index === 0
                  ? 'Sekarang'
                  : formatHour(item.time)}
              </small>

              <WeatherIcon code={item.code} size={38} />

              <strong>
                {Math.round(item.temperature)}°
              </strong>

              <em>💧 {item.rain ?? 0}%</em>
            </div>
          ))}
        </div>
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
                    {index === 0
                      ? 'Hari ini'
                      : formatDay(day)}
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
