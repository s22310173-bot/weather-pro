import { useCallback, useEffect, useState } from 'react'
import { fetchWeather, searchLocation } from '../utils/weather'

const STORAGE_KEY = 'weather-multi-city-dashboard'

function readSavedCities() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved : []
  } catch {
    return []
  }
}

function weatherLabel(code) {
  const value = Number(code)
  if (value === 0) return 'Cerah'
  if ([1, 2].includes(value)) return 'Cerah berawan'
  if (value === 3) return 'Berawan'
  if ([45, 48].includes(value)) return 'Berkabut'
  if ([51, 53, 55, 56, 57].includes(value)) return 'Gerimis'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(value)) return 'Hujan'
  if ([71, 73, 75, 77, 85, 86].includes(value)) return 'Salju'
  if ([95, 96, 99].includes(value)) return 'Badai petir'
  return 'Kondisi tidak diketahui'
}

export default function MultiCityPage({ degree = '°C', location }) {
  const [cities, setCities] = useState(readSavedCities)
  const [weatherByCity, setWeatherByCity] = useState({})
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cities))
  }, [cities])

  // Jika dashboard masih kosong, masukkan lokasi GPS/kota aktif sebagai kota pertama.
  useEffect(() => {
    if (cities.length || !location?.name || !Number.isFinite(Number(location.latitude)) || !Number.isFinite(Number(location.longitude))) return
    setCities([{ ...location, cityId: `${location.latitude},${location.longitude}` }])
  }, [cities.length, location])

  const refreshCities = useCallback(async () => {
    if (!cities.length) return
    setRefreshing(true)
    const results = await Promise.all(cities.map(async (city) => {
      const key = city.cityId || `${city.latitude},${city.longitude}`
      try {
        const data = await fetchWeather(city)
        return [key, { data, updatedAt: new Date().toISOString(), error: '' }]
      } catch (err) {
        return [key, { error: 'Data cuaca gagal dimuat', message: err.message }]
      }
    }))
    setWeatherByCity((previous) => ({ ...previous, ...Object.fromEntries(results) }))
    setRefreshing(false)
  }, [cities])

  useEffect(() => {
    refreshCities()
  }, [refreshCities])

  const addCity = async (event) => {
    event.preventDefault()
    const value = query.trim()
    if (!value) return
    setSearching(true)
    setError('')
    try {
      const place = await searchLocation(value)
      const cityId = `${Number(place.latitude).toFixed(4)},${Number(place.longitude).toFixed(4)}`
      if (cities.some((city) => `${Number(city.latitude).toFixed(4)},${Number(city.longitude).toFixed(4)}` === cityId)) {
        setError('Kota tersebut sudah ada di dashboard.')
        return
      }
      setCities((previous) => [...previous, { ...place, cityId }])
      setQuery('')
    } catch (err) {
      setError(err.message || 'Kota tidak ditemukan. Coba nama kota lain.')
    } finally {
      setSearching(false)
    }
  }

  const removeCity = (cityId) => {
    setCities((previous) => previous.filter((city) => (city.cityId || `${city.latitude},${city.longitude}`) !== cityId))
    setWeatherByCity((previous) => {
      const next = { ...previous }
      delete next[cityId]
      return next
    })
  }

  return (
    <section className="multi-city-page">
      <div className="multi-city-intro glass" style={{ padding: 20, borderRadius: 20, marginBottom: 18 }}>
        <div>
          <h2 style={{ margin: '0 0 6px' }}>Pantau beberapa kota</h2>
          <p style={{ margin: 0, opacity: 0.78 }}>Tambahkan kota untuk membandingkan kondisi cuaca terkini.</p>
        </div>
        <form onSubmit={addCity} style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari kota, misalnya Jakarta atau Manado"
            aria-label="Nama kota yang ingin ditambahkan"
            style={{ flex: '1 1 230px', minWidth: 0, padding: '12px 14px', borderRadius: 12, border: '1px solid rgba(255,255,255,.24)', background: 'rgba(255,255,255,.10)', color: 'inherit' }}
          />
          <button type="submit" disabled={searching || !query.trim()}>{searching ? 'Mencari...' : '+ Tambah kota'}</button>
          <button type="button" onClick={refreshCities} disabled={refreshing || !cities.length}>{refreshing ? 'Memperbarui...' : '↻ Perbarui'}</button>
        </form>
        {error && <p role="alert" style={{ color: '#ffb4a9', marginBottom: 0 }}>{error}</p>}
      </div>

      {cities.length === 0 ? (
        <div className="glass" style={{ padding: 28, borderRadius: 18, textAlign: 'center' }}>
          <div style={{ fontSize: 36 }}>🌍</div>
          <h3>Belum ada kota</h3>
          <p>Gunakan pencarian di atas untuk menambahkan kota pertama.</p>
        </div>
      ) : (
        <div className="multi-city-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: 16 }}>
          {cities.map((city) => {
            const cityId = city.cityId || `${city.latitude},${city.longitude}`
            const record = weatherByCity[cityId]
            const current = record?.data?.current
            const units = record?.data?.current_units
            return (
              <article className="glass multi-city-card" key={cityId} style={{ padding: 20, borderRadius: 20, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 19 }}>{city.name}</h3>
                    <p style={{ margin: '4px 0 0', opacity: 0.72, fontSize: 13 }}>{[city.admin1, city.country].filter(Boolean).join(', ')}</p>
                  </div>
                  <button type="button" onClick={() => removeCity(cityId)} aria-label={`Hapus ${city.name}`} title="Hapus kota" style={{ border: 0, background: 'rgba(255,255,255,.12)', color: 'inherit', borderRadius: 10, width: 34, height: 34, cursor: 'pointer' }}>×</button>
                </div>
                {record?.error ? (
                  <p role="alert" style={{ marginTop: 22, color: '#ffb4a9' }}>{record.error}</p>
                ) : current ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '22px 0 16px' }}>
                      <span style={{ fontSize: 42 }}>{current.is_day === 0 ? '🌙' : '🌤️'}</span>
                      <div>
                        <strong style={{ fontSize: 36, lineHeight: 1 }}>{Math.round(current.temperature_2m)}{units?.temperature_2m || degree}</strong>
                        <div style={{ opacity: 0.78, marginTop: 5 }}>{weatherLabel(current.weather_code)}</div>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div style={{ background: 'rgba(255,255,255,.09)', padding: 12, borderRadius: 12 }}>
                        <small style={{ opacity: 0.7 }}>Kelembapan</small>
                        <div style={{ fontWeight: 700, marginTop: 4 }}>💧 {current.relative_humidity_2m ?? '—'}%</div>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,.09)', padding: 12, borderRadius: 12 }}>
                        <small style={{ opacity: 0.7 }}>Kecepatan angin</small>
                        <div style={{ fontWeight: 700, marginTop: 4 }}>💨 {current.wind_speed_10m ?? '—'} {units?.wind_speed_10m || 'km/jam'}</div>
                      </div>
                    </div>
                    <small style={{ display: 'block', marginTop: 14, opacity: 0.6 }}>Diperbarui: {record.updatedAt ? new Date(record.updatedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—'}</small>
                  </>
                ) : (
                  <p style={{ marginTop: 24, opacity: 0.72 }}>Memuat data cuaca...</p>
                )}
              </article>
            )
          })}
        </div>
      )}
      <p style={{ opacity: 0.62, fontSize: 12, marginTop: 18 }}>Data cuaca berasal dari Open-Meteo. Daftar kota disimpan di browser ini.</p>
    </section>
  )
}
