
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import './App.css'

import {
  DEFAULT_LOCATION,
  fetchWeather,
  getLocationName,
  searchLocation,
  getTemperatureSymbol,
  getTemperatureUnit
} from './utils/weather'

import HomePage from './pages/HomePage'
import MapPage from './pages/MapPage'
import AlertsPage from './pages/AlertsPage'
import HistoryPage from './pages/HistoryPage'
import SettingsPage from './pages/SettingsPage'

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/')

  const rawData = window.atob(base64)
  const output = new Uint8Array(rawData.length)

  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i)
  }

  return output
}

const NAV_ITEMS = [
  { id: 'home', label: 'Beranda', icon: '⌂' },
  { id: 'map', label: 'Peta Cuaca', icon: '◈' },
  { id: 'alerts', label: 'Peringatan', icon: '⚠' },
  { id: 'history', label: 'Riwayat', icon: '▥' },
  { id: 'settings', label: 'Pengaturan', icon: '⚙' }
]

// Background disamakan dengan HomePage.jsx agar foto halaman dan kartu cuaca identik
function getWeatherBackground(code, isDay) {
  code = Number(code)

  // Pada malam hari gunakan foto malam untuk cerah, berawan, berkabut, dan hujan.
  // Efek cuaca tetap mengikuti kode cuaca aktual.
  if (!isDay && ![71, 73, 75, 77, 85, 86, 95, 96, 99].includes(code)) {
    return 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
  }

  // Cerah dan sedikit berawan
  if ([0, 1, 2].includes(code)) {
    return isDay
      ? 'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2000&q=90'
      : 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2000&q=90'
  }

  // Berawan dan berkabut
  if ([3, 45, 48].includes(code)) {
    return 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=2000&q=90'
  }

  // Hujan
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

function getWeatherSceneEffect(code) {
  const value = Number(code)

  if ([95, 96, 99].includes(value)) return 'thunder'
  if ([51, 53, 55, 56, 57].includes(value)) return 'drizzle'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(value)) return 'rain'
  if ([71, 73, 75, 77, 85, 86].includes(value)) return 'snow'
  if ([45, 48].includes(value)) return 'fog'
  if ([1, 2, 3].includes(value)) return 'cloudy'
  return 'clear'
}

function getTimeIcon(hour) {
  if (hour >= 5 && hour < 11) return '🌅'
  if (hour >= 11 && hour < 17) return '☀️'
  if (hour >= 17 && hour < 19) return '🌇'
  return '🌙'
}

export default function App() {
  const [activePage, setActivePage] = useState('home')
  const [location, setLocation] = useState({
    name: 'Mencari lokasi...',
    admin2: '',
    admin1: '',
    country: 'Indonesia',
    countryCode: 'ID',
    latitude: null,
    longitude: null
  })
  const [weather, setWeather] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchText, setSearchText] = useState('')
  const [searchLoading, setSearchLoading] = useState(false)

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('weather-theme') !== 'light'
  })

  const [autoRefresh, setAutoRefresh] = useState(() => {
    return localStorage.getItem('weather-auto-refresh') !== 'false'
  })

  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    return localStorage.getItem('weather-notifications') === 'true'
  })

  const [notificationPermission, setNotificationPermission] = useState(() => {
    return 'Notification' in window ? Notification.permission : 'unsupported'
  })

  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false)
  const [weatherNotifications, setWeatherNotifications] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('weather-notification-center') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const [lastUpdated, setLastUpdated] = useState(null)
  const [currentTime, setCurrentTime] = useState(() => new Date())

  const lastGPSCoordsRef = useRef(null)
  const gpsWatchIdRef = useRef(null)

  const temperatureUnit = getTemperatureUnit(location)
  const degree = getTemperatureSymbol(location)

  // Background gambar berdasarkan cuaca saat ini
  const backgroundImage = getWeatherBackground(
    weather?.current?.weather_code,
    weather?.current?.is_day === 1
  )

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 60000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    localStorage.setItem('weather-theme', darkMode ? 'dark' : 'light')
  }, [darkMode])

  useEffect(() => {
    localStorage.setItem('weather-auto-refresh', String(autoRefresh))
  }, [autoRefresh])

  useEffect(() => {
    localStorage.setItem('weather-notifications', String(notificationsEnabled))
  }, [notificationsEnabled])

  const [history, setHistory] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('weather-history') || '[]'
      )

      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })

  const loadWeather = useCallback(async (place) => {
    if (!place) return

    setLoading(true)
    setError('')

    try {
      const result = await fetchWeather(place)

      setWeather(result)
      setLocation(place)
      setLastUpdated(new Date())

      const unit = getTemperatureUnit(place)

      setHistory((previous) => {
        const entry = {
          name: place.name || 'Lokasi tidak diketahui',
          admin1: place.admin1 || '',
          country: place.country || '',
          countryCode: place.countryCode || '',
          latitude: place.latitude,
          longitude: place.longitude,
          temperature: result?.current?.temperature_2m ?? null,
          unit,
          time: new Date().toISOString()
        }

        const updated = [
          entry,
          ...previous.filter(
            (item) =>
              item.latitude !== place.latitude ||
              item.longitude !== place.longitude
          )
        ].slice(0, 20)

        localStorage.setItem(
          'weather-history',
          JSON.stringify(updated)
        )

        return updated
      })
    } catch (err) {
      console.error('Weather error:', err)
      setError('Gagal mengambil data cuaca. Periksa koneksi internet.')
    } finally {
      setLoading(false)
    }
  }, [])

  // Mengambil nama lokasi berdasarkan koordinat GPS terbaru.
  const processGPS = useCallback(async (latitude, longitude) => {
    try {
      const result = await getLocationName(latitude, longitude)

      const place = {
        name: result?.name || 'Lokasi Anda',
        admin2: result?.admin2 || '',
        admin1: result?.admin1 || '',
        country: result?.country || 'Indonesia',
        countryCode: result?.countryCode || 'ID',
        latitude,
        longitude
      }

      await loadWeather(place)
    } catch (err) {
      console.error('GPS reverse geocoding error:', err)

      await loadWeather({
        name: 'Lokasi Anda',
        admin2: '',
        admin1: '',
        country: 'Indonesia',
        countryCode: 'ID',
        latitude,
        longitude
      })
    }
  }, [loadWeather])

  // Memantau perpindahan lokasi secara otomatis selama aplikasi terbuka.
  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Browser tidak mendukung GPS. Silakan cari kota secara manual.')
      setLoading(false)
      return
    }

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const latitude = position.coords.latitude
        const longitude = position.coords.longitude
        const previous = lastGPSCoordsRef.current

        const toRadians = (degrees) => degrees * Math.PI / 180
        let distance = Infinity

        if (previous) {
          const earthRadius = 6371000
          const lat1 = toRadians(previous.latitude)
          const lat2 = toRadians(latitude)
          const deltaLat = toRadians(latitude - previous.latitude)
          const deltaLon = toRadians(longitude - previous.longitude)

          const a =
            Math.sin(deltaLat / 2) ** 2 +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(deltaLon / 2) ** 2

          distance = 2 * earthRadius *
            Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
        }

        // Abaikan perubahan GPS kecil agar tidak terlalu sering meminta API.
        if (previous && distance < 1000) return

        lastGPSCoordsRef.current = { latitude, longitude }
        console.log('Lokasi GPS diperbarui:', latitude, longitude)
        await processGPS(latitude, longitude)
      },
      (err) => {
        console.warn('GPS tidak tersedia:', err.message)

        if (!lastGPSCoordsRef.current) {
          setError('Lokasi GPS belum tersedia. Izinkan akses lokasi pada browser atau cari kota secara manual.')
          setLoading(false)
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 10000
      }
    )

    gpsWatchIdRef.current = watchId

    return () => {
      navigator.geolocation.clearWatch(watchId)
      gpsWatchIdRef.current = null
    }
  }, [processGPS])

  useEffect(() => {
    if (!autoRefresh || !location) return

    const interval = setInterval(() => {
      loadWeather(location)
    }, 10 * 60 * 1000)

    return () => clearInterval(interval)
  }, [autoRefresh, location, loadWeather])

  const onSearchCity = useCallback(async (event) => {
    event.preventDefault()

    const query = searchText.trim()

    if (!query) {
      setError('Masukkan nama kota terlebih dahulu.')
      return
    }

    setSearchLoading(true)
    setError('')

    try {
      const place = await searchLocation(query)

      await loadWeather(place)

      setSearchText('')
      setActivePage('home')
    } catch (err) {
      console.error('Search error:', err)
      setError(err.message || 'Pencarian gagal. Silakan coba kembali.')
    } finally {
      setSearchLoading(false)
    }
  }, [searchText, loadWeather])

  const onOpenHistory = useCallback(async (item) => {
    await loadWeather(item)
    setActivePage('home')
  }, [loadWeather])

  const onClearHistory = useCallback(() => {
    setHistory([])
    localStorage.removeItem('weather-history')
  }, [])

  const hourlyForecast = useMemo(() => {
    if (!weather?.hourly?.time) return []

    const hourly = weather.hourly
    const now = new Date()

    let startIndex = hourly.time.findIndex(
      (time) => new Date(time) >= now
    )

    if (startIndex < 0) startIndex = 0

    return hourly.time
      .slice(startIndex, startIndex + 8)
      .map((time, index) => {
        const i = startIndex + index

        return {
          time,
          temperature: hourly.temperature_2m?.[i],
          code: hourly.weather_code?.[i],
          rain: hourly.precipitation_probability?.[i] ?? 0
        }
      })
  }, [weather])

  const current = weather?.current
  const daily = weather?.daily

  // Mendaftarkan subscription ke server untuk lokasi yang sedang dipilih.
  const registerWeatherSubscription = useCallback(async (showMessage = false) => {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') {
        return false
      }

      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error('Browser tidak mendukung Web Push.')
      }

      const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY
      if (!publicKey) {
        throw new Error('VAPID Public Key belum tersedia. Periksa konfigurasi Vercel.')
      }

      const latitude = Number(location?.latitude)
      const longitude = Number(location?.longitude)
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        return false
      }

      const registration = await navigator.serviceWorker.ready
      let subscription = await registration.pushManager.getSubscription()

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
        })
      }

      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription,
          location: {
            latitude,
            longitude,
            name: location.name || 'Lokasi Anda'
          }
        })
      })

      const result = await response.json().catch(() => ({}))
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Gagal menyimpan subscription ke server.')
      }

      setNotificationsEnabled(true)
      localStorage.setItem('weather-notifications', 'true')
      return true
    } catch (err) {
      console.error('Web Push registration error:', err)
      setNotificationsEnabled(false)
      localStorage.setItem('weather-notifications', 'false')
      if (showMessage) alert(err.message || 'Gagal mengaktifkan notifikasi.')
      return false
    }
  }, [location])

  // Tombol ini meminta izin hanya setelah tindakan langsung dari pengguna.
  const enableWeatherNotifications = useCallback(async () => {
    try {
      if (!('Notification' in window)) {
        setNotificationPermission('unsupported')
        throw new Error('Browser ini tidak mendukung notifikasi.')
      }

      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error('Browser tidak mendukung Web Push.')
      }

      const permission = await Notification.requestPermission()
      setNotificationPermission(permission)

      if (permission !== 'granted') {
        setNotificationsEnabled(false)
        localStorage.setItem('weather-notifications', 'false')
        if (permission === 'denied') {
          throw new Error('Izin notifikasi diblokir. Ubah izin situs melalui pengaturan browser.')
        }
        return
      }

      // Pengguna menekan tombol secara sadar; hapus penanda nonaktif manual.
      localStorage.removeItem('weather-notifications-disabled')
      const registered = await registerWeatherSubscription(true)
      if (registered) alert('Notifikasi WeatherPro berhasil diaktifkan.')
    } catch (err) {
      console.error('Web Push error:', err)
      alert(err.message || 'Gagal mengaktifkan notifikasi.')
    }
  }, [registerWeatherSubscription])

  // Jika izin sudah pernah diberikan, daftarkan/perbarui subscription otomatis.
  // Berjalan lagi saat lokasi berubah agar koordinat terbaru tersimpan di server.
  useEffect(() => {
    if (!('Notification' in window)) return

    const permission = Notification.permission
    setNotificationPermission(permission)

    const userDisabledNotifications = localStorage.getItem('weather-notifications-disabled') === 'true'

    if (
      permission === 'granted' &&
      !userDisabledNotifications &&
      location?.latitude != null &&
      location?.longitude != null
    ) {
      registerWeatherSubscription(false)
    }
  }, [location, registerWeatherSubscription])

  const disableWeatherNotifications = useCallback(async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready
        const subscription = await registration.pushManager.getSubscription()
        if (subscription) await subscription.unsubscribe()
      }
    } catch (err) {
      console.error('Gagal menonaktifkan subscription:', err)
    } finally {
      setNotificationsEnabled(false)
      localStorage.setItem('weather-notifications', 'false')
      localStorage.setItem('weather-notifications-disabled', 'true')
    }
  }, [])

  useEffect(() => {
    if (!weather?.current || !location) return

    const weatherCode = Number(weather.current.weather_code)
    const rainChance = hourlyForecast.length
      ? Math.max(...hourlyForecast.map((item) => Number(item.rain) || 0))
      : 0

    let alertType = ''
    let title = ''
    let message = ''

    if ([95, 96, 99].includes(weatherCode)) {
      alertType = 'thunderstorm'
      title = 'Peringatan Badai Petir'
      message = `Data cuaca menunjukkan badai petir di ${location.name}. Hindari area terbuka dan cari tempat berlindung.`
    } else if ([65, 67, 82].includes(weatherCode) || rainChance >= 80) {
      alertType = 'heavy-rain'
      title = 'Potensi Hujan Tinggi'
      message = `Peluang hujan tertinggi mencapai ${rainChance}% di ${location.name} dalam 8 jam ke depan.`
    }

    const storageKey = 'weather-last-notification-event'

    if (!alertType) {
      localStorage.removeItem(storageKey)
      return
    }

    const eventKey = `${location.latitude}-${location.longitude}-${alertType}`
    if (localStorage.getItem(storageKey) === eventKey) return

    const entry = {
      id: `${eventKey}-${Date.now()}`,
      eventKey,
      type: alertType,
      title,
      message,
      location: location.name || 'Lokasi Anda',
      time: new Date().toISOString(),
      read: false
    }

    setWeatherNotifications((previous) => {
      const updated = [entry, ...previous.filter((item) => item.eventKey !== eventKey)].slice(0, 30)
      localStorage.setItem('weather-notification-center', JSON.stringify(updated))
      return updated
    })
    localStorage.setItem(storageKey, eventKey)

    if (notificationsEnabled && notificationPermission === 'granted') {
      navigator.serviceWorker.ready
        .then((registration) => registration.showNotification(title, {
          body: message,
          tag: eventKey,
          icon: '/weather-icon-192.png',
          badge: '/weather-icon-192.png',
          data: { url: '/?page=alerts' }
        }))
        .catch((err) => {
          console.error('Failed to show system notification:', err)
        })
    }
  }, [weather, hourlyForecast, location, notificationsEnabled, notificationPermission])

  useEffect(() => {
    localStorage.setItem('weather-notification-center', JSON.stringify(weatherNotifications))
  }, [weatherNotifications])

  const unreadNotificationCount = weatherNotifications.filter((item) => !item.read).length

  const markAllNotificationsRead = () => {
    setWeatherNotifications((previous) => previous.map((item) => ({ ...item, read: true })))
  }

  const clearWeatherNotifications = () => {
    setWeatherNotifications([])
    localStorage.removeItem('weather-notification-center')
  }

  const openWeatherNotification = (item) => {
    setWeatherNotifications((previous) => previous.map((notice) => notice.id === item.id ? { ...notice, read: true } : notice))
    setNotificationPanelOpen(false)
    setActivePage('alerts')
  }

  const pageProps = {
    location,
    current,
    hourlyForecast,
    daily,
    weather,
    loading,
    error,
    lastUpdated,
    degree,
    history,
    darkMode,
    setDarkMode,
    temperatureUnit,
    autoRefresh,
    setAutoRefresh,
    notificationsEnabled,
    notificationPermission,
    onEnableNotifications: enableWeatherNotifications,
    onDisableNotifications: disableWeatherNotifications,
    onOpenHistory,
    onClearHistory,
    onSearchCity
  }

  const pageTitles = {
    home: 'Ringkasan Cuaca',
    map: 'Peta Cuaca',
    alerts: 'Peringatan Cuaca',
    history: 'Riwayat Cuaca',
    settings: 'Pengaturan'
  }

  const timeIcon = getTimeIcon(currentTime.getHours())

  return (
    <div
      className={`weather-app ${darkMode ? 'theme-dark' : 'theme-light'} ${weather?.current?.is_day === 0 ? 'weather-time-night' : 'weather-time-day'} weather-condition-${getWeatherSceneEffect(weather?.current?.weather_code)}`}
      style={{
        '--weather-background': `url("${backgroundImage}")`
      }}
    >
      <div
        className={`weather-scene-overlay weather-scene-${getWeatherSceneEffect(weather?.current?.weather_code)}`}
        aria-hidden="true"
      />
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">☀</div>
          <div>
            <h1>WeatherPro</h1>
            <p>Live Weather · Real Time</p>
          </div>
        </div>

        <p className="sidebar-label">MENU UTAMA</p>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-location">
            <small>◎ Lokasi Anda</small>
            <h3>{location.name}</h3>
            <p>{location.admin1 || location.country}</p>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>WeatherPro</h2>
            <p>Data cuaca · Open-Meteo</p>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className={`notification-bell ${notificationPanelOpen ? 'active' : ''}`}
              onClick={() => setNotificationPanelOpen((open) => !open)}
              aria-label={`Notifikasi${unreadNotificationCount ? `, ${unreadNotificationCount} belum dibaca` : ''}`}
              aria-expanded={notificationPanelOpen}
              title="Notifikasi WeatherPro"
            >
              <span aria-hidden="true">🔔</span>
              {unreadNotificationCount > 0 && <span className="notification-badge">{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</span>}
            </button>

            <span className="time-of-day-icon" title="Kondisi waktu lokal">
              {timeIcon}
            </span>

            <span className="date-display">
              {currentTime.toLocaleDateString('id-ID', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              })}
            </span>

            <span className="clock-display">
              {currentTime.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>

            <button
              type="button"
              className="icon-button"
              onClick={() => setDarkMode((value) => !value)}
              title={darkMode ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              aria-label="Ganti tema"
            >
              {darkMode ? '☀️' : '🌙'}
            </button>
          </div>
        </header>

        {notificationPanelOpen && (
          <section className="notification-center" aria-label="Pusat notifikasi">
            <div className="notification-center-header">
              <div>
                <h3>Notifikasi</h3>
                <p>{unreadNotificationCount ? `${unreadNotificationCount} belum dibaca` : 'Semua sudah dibaca'}</p>
              </div>
              <button type="button" className="notification-close" onClick={() => setNotificationPanelOpen(false)} aria-label="Tutup">×</button>
            </div>
            {weatherNotifications.length > 0 ? (
              <>
                <div className="notification-actions">
                  <button type="button" onClick={markAllNotificationsRead}>Tandai semua dibaca</button>
                  <button type="button" onClick={clearWeatherNotifications}>Hapus semua</button>
                </div>
                <div className="notification-list">
                  {weatherNotifications.map((item) => (
                    <button type="button" key={item.id} className={`notification-item ${item.read ? 'is-read' : 'is-unread'}`} onClick={() => openWeatherNotification(item)}>
                      <span className={`notification-item-icon ${item.type === 'thunderstorm' ? 'storm' : 'rain'}`}>{item.type === 'thunderstorm' ? '⚡' : '🌧️'}</span>
                      <span className="notification-item-content">
                        <strong>{item.title}</strong>
                        <span>{item.message}</span>
                        <small>{item.location} · {new Date(item.time).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}</small>
                      </span>
                      {!item.read && <span className="notification-unread-dot" />}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="notification-empty">
                <span aria-hidden="true">🔔</span>
                <strong>Belum ada notifikasi</strong>
                <p>WeatherPro akan menampilkan peringatan saat terdeteksi potensi hujan lebat atau badai petir.</p>
              </div>
            )}
          </section>
        )}

        <form className="search-form top-search" onSubmit={onSearchCity}>
          <span className="search-icon">⌕</span>

          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Cari kota... (Contoh: Manado, Jakarta)"
            aria-label="Cari nama kota"
          />

          <button type="submit" disabled={searchLoading}>
            {searchLoading ? 'Mencari...' : 'Cari'}
          </button>
        </form>

        <section className="page-heading">
          <h1>{pageTitles[activePage]}</h1>
          <p>Informasi cuaca terkini dan prakiraan cuaca.</p>
        </section>

        {error && (
          <div className="glass error-message">
            {error}
          </div>
        )}

        {activePage === 'home' && <HomePage {...pageProps} />}
        {activePage === 'map' && <MapPage {...pageProps} />}
        {activePage === 'alerts' && <AlertsPage {...pageProps} />}
        {activePage === 'history' && <HistoryPage {...pageProps} />}
        {activePage === 'settings' && <SettingsPage {...pageProps} />}

        <footer className="app-footer">
          WeatherPro · Data prakiraan Open-Meteo
        </footer>
      </main>
    </div>
  )
}
