
import { useEffect, useRef, useState } from 'react'
import './App.css'

const WEATHER_API = 'https://api.open-meteo.com/v1/forecast'
const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search'
const REVERSE_API = 'https://nominatim.openstreetmap.org/reverse'

const DEFAULT_LOCATION = {
  name: 'Mencari lokasi...',
  village: '',
  district: '',
  admin1: '',
  country: 'Indonesia',
  latitude: 1.44,
  longitude: 124.98
}

// KONDISI CUACA
function getWeather(code) {
  const weather = {
    0: 'Cerah',
    1: 'Cerah Berawan',
    2: 'Berawan Sebagian',
    3: 'Mendung',
    45: 'Berkabut',
    48: 'Kabut Tebal',
    51: 'Gerimis Ringan',
    53: 'Gerimis',
    55: 'Gerimis Lebat',
    56: 'Gerimis Beku Ringan',
    57: 'Gerimis Beku Lebat',
    61: 'Hujan Ringan',
    63: 'Hujan Sedang',
    65: 'Hujan Lebat',
    66: 'Hujan Beku Ringan',
    67: 'Hujan Beku Lebat',
    71: 'Salju Ringan',
    73: 'Salju Sedang',
    75: 'Salju Lebat',
    77: 'Butiran Salju',
    80: 'Hujan Lokal Ringan',
    81: 'Hujan Lokal Sedang',
    82: 'Hujan Lokal Lebat',
    85: 'Hujan Salju Ringan',
    86: 'Hujan Salju Lebat',
    95: 'Badai Petir',
    96: 'Badai Petir dan Hujan Es',
    99: 'Badai Petir dan Hujan Es Lebat'
  }

  return weather[code] || 'Kondisi Tidak Diketahui'
}

// IKON CUACA
function getIcon(code) {
  if (code === 0) return '☀️'
  if ([1, 2].includes(code)) return '🌤️'
  if (code === 3) return '☁️'
  if ([45, 48].includes(code)) return '🌫️'
  if ([51, 53, 55, 56, 57].includes(code)) return '🌦️'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '🌧️'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️'
  if ([95, 96, 99].includes(code)) return '⛈️'
  return '🌡️'
}

// FORMAT JAM
function formatHour(time) {
  return new Date(time).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

// FORMAT HARI
function formatDay(time) {
  return new Date(time + 'T12:00:00').toLocaleDateString('id-ID', {
    weekday: 'long'
  })
}

// MENGHITUNG JARAK GPS
function getDistance(lat1, lon1, lat2, lon2) {
  const toRad = value => (value * Math.PI) / 180
  const earthRadius = 6371000

  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2

  return earthRadius * 2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// MENGUBAH KOORDINAT GPS MENJADI NAMA DAERAH
async function getLocationName(latitude, longitude) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: latitude,
    lon: longitude,
    zoom: '10',
    'accept-language': 'id'
  })

  const response = await fetch(`${REVERSE_API}?${params}`)

  if (!response.ok) {
    throw new Error('Tidak berhasil mendapatkan nama lokasi.')
  }

  const data = await response.json()
  const address = data.address || {}

  return {
    name:
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county ||
      address.state ||
      'Lokasi Saya',
    village: address.village || address.hamlet || '',
    district:
      address.city_district ||
      address.district ||
      address.suburb ||
      address.district_name ||
      '',
    admin1:
      address.state ||
      address.province ||
      address.region ||
      '',
    country: address.country || '',
    latitude,
    longitude
  }
}

// MENCARI KOTA SECARA MANUAL
async function searchLocation(city) {
  const params = new URLSearchParams({
    name: city,
    count: '5',
    language: 'id',
    format: 'json'
  })

  const response = await fetch(`${GEOCODING_API}?${params}`)

  if (!response.ok) {
    throw new Error('Pencarian lokasi gagal.')
  }

  const data = await response.json()

  if (!data.results?.length) {
    throw new Error('Kota atau pulau tidak ditemukan.')
  }

  const result = data.results[0]

  return {
    name: result.name,
    village: '',
    district: '',
    admin1: result.admin1 || '',
    country: result.country || '',
    latitude: result.latitude,
    longitude: result.longitude
  }
}

// MENGAMBIL DATA CUACA
async function fetchWeather(place) {
  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
    hourly:
      'temperature_2m,precipitation_probability,weather_code',
    daily:
      'temperature_2m_max,temperature_2m_min,weather_code,uv_index_max',
    forecast_days: '7',
    timezone: 'auto'
  })

  const response = await fetch(`${WEATHER_API}?${params}`)

  if (!response.ok) {
    throw new Error('Gagal mengambil data cuaca.')
  }

  return response.json()
}

function App() {
  const [location, setLocation] = useState(DEFAULT_LOCATION)
  const [weather, setWeather] = useState(null)
  const [city, setCity] = useState('')
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState('')
  const [gpsStatus, setGpsStatus] = useState('Mendeteksi lokasi otomatis...')
  const [lastUpdated, setLastUpdated] = useState(null)

  const watchId = useRef(null)
  const lastPosition = useRef(null)
  const lastWeatherPosition = useRef(null)
  const currentPlace = useRef(null)
  const lastFetchTime = useRef(0)
  const requestId = useRef(0)
  const locationRequest = useRef(false)
  const gpsActive = useRef(false)

  // MENGAMBIL CUACA
  async function loadWeather(place) {
    const id = ++requestId.current

    currentPlace.current = place
    setLoading(true)
    setError('')

    try {
      const data = await fetchWeather(place)

      if (id !== requestId.current) return

      if (!data.current || !data.hourly || !data.daily) {
        throw new Error('Data cuaca tidak lengkap.')
      }

      setWeather(data)
      setLocation(place)
      setLastUpdated(new Date())

      lastFetchTime.current = Date.now()
      lastWeatherPosition.current = {
        latitude: place.latitude,
        longitude: place.longitude
      }
    } catch (err) {
      if (id === requestId.current) {
        setError(err.message || 'Gagal memuat cuaca.')
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false)
      }
    }
  }

  // MEMPROSES LOKASI GPS
  async function processGPS(latitude, longitude) {
    if (locationRequest.current) return

    locationRequest.current = true
    setGpsStatus('Mengenali nama lokasi...')

    try {
      const place = await getLocationName(latitude, longitude)

      if (!gpsActive.current) return

      // Memastikan koordinat belum berubah lagi
      if (
        lastPosition.current?.latitude !== latitude ||
        lastPosition.current?.longitude !== longitude
      ) {
        return
      }

      setLocation(place)
      setGpsStatus(
        `Lokasi otomatis aktif • ${place.name}`
      )

      await loadWeather(place)
    } catch (err) {
      console.error(err)
      setGpsStatus('Lokasi ditemukan, nama daerah belum tersedia.')

      // Cuaca tetap bisa diambil berdasarkan koordinat GPS
      if (gpsActive.current) {
        const fallbackPlace = {
          name: 'Lokasi Saya',
          village: '',
          district: '',
          admin1: '',
          country: 'Indonesia',
          latitude,
          longitude
        }

        await loadWeather(fallbackPlace)
      }
    } finally {
      locationRequest.current = false
    }
  }

  // GPS BERJALAN OTOMATIS
  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsStatus('Browser tidak mendukung GPS.')
      setError('Gunakan browser yang mendukung lokasi GPS.')
      setLoading(false)
      return
    }

    gpsActive.current = true

    watchId.current = navigator.geolocation.watchPosition(
      position => {
        if (!gpsActive.current) return

        const latitude = position.coords.latitude
        const longitude = position.coords.longitude

        const previous = lastWeatherPosition.current

        const distance = previous
          ? getDistance(
              previous.latitude,
              previous.longitude,
              latitude,
              longitude
            )
          : Infinity

        const firstPosition = !previous
        const movedEnough = distance >= 1000
        const timeToRefresh =
          Date.now() - lastFetchTime.current >= 10 * 60 * 1000

        lastPosition.current = { latitude, longitude }

        if (firstPosition || movedEnough || timeToRefresh) {
          processGPS(latitude, longitude)
        }
      },
      err => {
        if (!gpsActive.current) return

        let message = 'Gagal mendapatkan lokasi perangkat.'

        if (err.code === 1) {
          message =
            'Akses lokasi ditolak. Izinkan lokasi melalui pengaturan browser.'
        } else if (err.code === 2) {
          message =
            'Lokasi tidak tersedia. Periksa GPS dan koneksi internet.'
        } else if (err.code === 3) {
          message =
            'Waktu mendapatkan lokasi habis. Coba muat ulang halaman.'
        }

        setGpsStatus('Lokasi GPS tidak tersedia')
        setError(message)
        setLoading(false)
      },
      {
        enableHighAccuracy: true,
        maximumAge: 30000,
        timeout: 20000
      }
    )

    return () => {
      gpsActive.current = false

      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current)
      }
    }
  }, [])

  // PEMBARUAN CUACA SETIAP 10 MENIT
  useEffect(() => {
    const interval = setInterval(() => {
      if (
        gpsActive.current &&
        lastPosition.current &&
        !locationRequest.current
      ) {
        processGPS(
          lastPosition.current.latitude,
          lastPosition.current.longitude
        )
      }
    }, 10 * 60 * 1000)

    return () => clearInterval(interval)
  }, [])

  // PENCARIAN LOKASI MANUAL
  async function handleSearch(event) {
    event.preventDefault()

    if (!city.trim()) return

    setSearching(true)
    setError('')

    try {
      const place = await searchLocation(city.trim())

      await loadWeather(place)
      setGpsStatus(
        `Menampilkan hasil pencarian: ${place.name}. GPS tetap aktif.`
      )
      setCity('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSearching(false)
    }
  }

  // DATA CUACA
  const current = weather?.current
  const hourly = weather?.hourly
  const daily = weather?.daily

  const startHour = hourly && current
    ? Math.max(
        0,
        hourly.time.findIndex(time => time >= current.time)
      )
    : 0

  const hourlyForecast = hourly
    ? hourly.time.slice(startHour, startHour + 8).map((time, index) => {
        const i = startHour + index

        return {
          time,
          temperature: hourly.temperature_2m[i],
          rain: hourly.precipitation_probability[i],
          code: hourly.weather_code[i]
        }
      })
    : []

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">☀️</span>
          <div>
            <h2>WeatherPro</h2>
            <p>Weather Forecast</p>
          </div>
        </div>

        <div className="sidebar-menu">
          <p className="menu-title">MENU UTAMA</p>
          <div className="menu-item active">🌤️ Cuaca Saat Ini</div>
          <div className="menu-item">🕒 Prakiraan Per Jam</div>
          <div className="menu-item">📅 Prakiraan 7 Hari</div>
        </div>

        <div className="sidebar-bottom">
          <p>Data cuaca oleh</p>
          <strong>Open-Meteo</strong>
        </div>
      </aside>

      {/* KONTEN UTAMA */}
      <main className="main">

        {/* HEADER */}
        <header className="topbar">
          <div>
            <h1>Informasi Cuaca</h1>
            <p>Cuaca otomatis berdasarkan lokasi kamu.</p>
          </div>

          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Cari kota atau pulau..."
              value={city}
              onChange={event => setCity(event.target.value)}
            />

            <button type="submit" disabled={searching}>
              {searching ? 'Mencari...' : 'Cari'}
            </button>
          </form>
        </header>

        {/* INFORMASI LOKASI */}
        <section className="location-bar">
          <div>
            <span>📍</span>

            <div>
              <strong>{location.name}</strong>

              <p>
                {[
                  location.village,
                  location.district,
                  location.admin1,
                  location.country
                ].filter(Boolean).join(', ')}
              </p>

              <small>
                {Number(location.latitude).toFixed(4)},
                {' '}
                {Number(location.longitude).toFixed(4)}
              </small>
            </div>
          </div>

          <div className="gps-control">
            <span className="gps-dot on" />
            <span>{gpsStatus}</span>
          </div>
        </section>

        {/* PESAN ERROR */}
        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        {/* CUACA */}
        {loading && !weather ? (
          <div className="loading">
            <div className="loader" />
            <p>Mendeteksi lokasi dan mengambil cuaca...</p>
          </div>
        ) : weather && current ? (
          <>
            {/* CUACA SAAT INI */}
            <section className="weather-hero">
              <div className="hero-left">
                <p className="today-label">CUACA SAAT INI</p>

                <h2>{location.name}</h2>

                <div className="temperature">
                  {Math.round(current.temperature_2m)}°
                </div>

                <h3>{getWeather(current.weather_code)}</h3>

                <p>
                  Terasa seperti{' '}
                  {Math.round(current.apparent_temperature)}°C
                </p>

                <p className="hero-updated">
                  Terakhir diperbarui:{' '}
                  {lastUpdated
                    ? lastUpdated.toLocaleTimeString('id-ID')
                    : '-'}
                </p>
              </div>

              <div className="hero-icon">
                {getIcon(current.weather_code)}
              </div>

              <div className="hero-footer">
                <span>
                  🌡️ Suhu {Math.round(current.temperature_2m)}°C
                </span>

                <span>
                  💧 Kelembapan {current.relative_humidity_2m}%
                </span>

                <span>
                  💨 Angin {current.wind_speed_10m} km/jam
                </span>
              </div>
            </section>

            {/* INFORMASI CUACA */}
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Informasi Cuaca</h2>
                  <p>Kondisi lingkungan di lokasi kamu</p>
                </div>
              </div>

              <div className="highlights">
                <div className="highlight-card">
                  <span>💧</span>
                  <p>Kelembapan</p>
                  <h3>{current.relative_humidity_2m}%</h3>
                </div>

                <div className="highlight-card">
                  <span>💨</span>
                  <p>Kecepatan Angin</p>
                  <h3>{current.wind_speed_10m} km/jam</h3>
                </div>

                <div className="highlight-card">
                  <span>🌧️</span>
                  <p>Curah Hujan</p>
                  <h3>{current.precipitation} mm</h3>
                </div>

                <div className="highlight-card">
                  <span>☀️</span>
                  <p>Indeks UV Maks.</p>
                  <h3>{daily?.uv_index_max?.[0] ?? '-'}</h3>
                </div>
              </div>
            </section>

            {/* PRAKIRAAN PER JAM */}
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Prakiraan Per Jam</h2>
                  <p>Perkiraan kondisi cuaca beberapa jam ke depan</p>
                </div>
              </div>

              <div className="hourly-list">
                {hourlyForecast.map((item, index) => (
                  <div className="hour-card" key={item.time}>
                    <p>
                      {index === 0 ? 'Sekarang' : formatHour(item.time)}
                    </p>

                    <span>{getIcon(item.code)}</span>

                    <h3>{Math.round(item.temperature)}°</h3>

                    <small>💧 {item.rain ?? 0}%</small>
                  </div>
                ))}
              </div>
            </section>

            {/* PRAKIRAAN TUJUH HARI */}
            <section className="section">
              <div className="section-heading">
                <div>
                  <h2>Prakiraan 7 Hari</h2>
                  <p>Perkiraan cuaca selama satu minggu</p>
                </div>
              </div>

              <div className="daily-list">
                {daily.time.map((day, index) => (
                  <div className="day-row" key={day}>
                    <strong>
                      {index === 0 ? 'Hari Ini' : formatDay(day)}
                    </strong>

                    <span>
                      {getIcon(daily.weather_code[index])}
                    </span>

                    <span className="day-description">
                      {getWeather(daily.weather_code[index])}
                    </span>

                    <span className="day-temp">
                      {Math.round(daily.temperature_2m_max[index])}°
                      <small>
                        {' '}/ {Math.round(daily.temperature_2m_min[index])}°
                      </small>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <div className="error-message">
            Data cuaca belum tersedia. Periksa izin lokasi dan koneksi internet.
          </div>
        )}

        {/* FOOTER */}
        <footer className="footer">
          <p>
            Data prakiraan cuaca dari Open-Meteo.
            Nama lokasi dari OpenStreetMap.
            Cuaca merupakan prakiraan model, bukan pengukuran langsung
            dari stasiun cuaca di setiap titik GPS.
          </p>
        </footer>

      </main>
    </div>
  )
}

export default App
