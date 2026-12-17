
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast'
const AIR_QUALITY_API = 'https://air-quality-api.open-meteo.com/v1/air-quality'
const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search'
const REVERSE_API = 'https://nominatim.openstreetmap.org/reverse'

export const DEFAULT_LOCATION = {
  name: 'Timika',
  admin2: 'Mimika',
  admin1: 'Papua Tengah',
  country: 'Indonesia',
  countryCode: 'ID',
  latitude: -4.5467,
  longitude: 136.8837
}

// ========================================
// SATUAN SUHU
// ========================================

export function getTemperatureUnit(place) {
  const countryCode = (
    place?.countryCode ||
    place?.country_code ||
    ''
  ).toUpperCase()

  return countryCode === 'US' ? 'fahrenheit' : 'celsius'
}

export function getTemperatureSymbol(place) {
  return getTemperatureUnit(place) === 'fahrenheit'
    ? '°F'
    : '°C'
}

// ========================================
// DATA CUACA
// ========================================

export async function fetchWeather(place) {
  const unit = getTemperatureUnit(place)

  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,

    current: [
      'temperature_2m',
      'relative_humidity_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m',
      'surface_pressure',
      'uv_index'
    ].join(','),

    hourly: [
      'temperature_2m',
      'precipitation_probability',
      'weather_code',
      'uv_index',
      'wind_speed_10m',
      'wind_direction_10m',
      'wind_gusts_10m'
    ].join(','),

    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max',
      'sunrise',
      'sunset',
      'daylight_duration'
    ].join(','),

    forecast_days: '7',
    timezone: 'auto',
    temperature_unit: unit,
    wind_speed_unit: 'kmh'
  })

  const response = await fetch(`${WEATHER_API}?${params}`)

  if (!response.ok) {
    throw new Error('Gagal mengambil data cuaca.')
  }

  return response.json()
}

// ========================================
// INFORMASI MATAHARI
// ========================================

export function formatSunTime(value) {
  if (!value) return '--:--'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '--:--'
  }

  return date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

export function formatDuration(seconds) {
  const value = Number(seconds)

  if (!Number.isFinite(value) || value < 0) {
    return '--'
  }

  const totalMinutes = Math.floor(value / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  return `${hours} jam ${minutes} menit`
}

export function getSunInfo(daily, index = 0) {
  if (!daily) return null

  const sunrise = daily.sunrise?.[index]
  const sunset = daily.sunset?.[index]
  const daylightSeconds = Number(
    daily.daylight_duration?.[index]
  )

  if (
    !sunrise ||
    !sunset ||
    !Number.isFinite(daylightSeconds)
  ) {
    return null
  }

  const nightSeconds = Math.max(
    0,
    86400 - daylightSeconds
  )

  return {
    sunrise,
    sunset,
    sunriseFormatted: formatSunTime(sunrise),
    sunsetFormatted: formatSunTime(sunset),
    daylightSeconds,
    nightSeconds,
    daylightDuration: formatDuration(daylightSeconds),
    nightDuration: formatDuration(nightSeconds)
  }
}

// ========================================
// ANALISIS ANGIN
// ========================================

// Mengubah derajat menjadi arah kompas
export function getWindDirection(degrees) {
  const value = Number(degrees)

  if (!Number.isFinite(value)) {
    return {
      degrees: null,
      direction: '--',
      description: 'Arah tidak tersedia'
    }
  }

  const directions = [
    'U',
    'TL',
    'T',
    'TG',
    'S',
    'BD',
    'B',
    'BL'
  ]

  const index = Math.round(
    ((value % 360) + 360) % 360 / 45
  ) % 8

  const descriptions = {
    U: 'Utara',
    TL: 'Timur Laut',
    T: 'Timur',
    TG: 'Tenggara',
    S: 'Selatan',
    BD: 'Barat Daya',
    B: 'Barat',
    BL: 'Barat Laut'
  }

  return {
    degrees: Math.round(value),
    direction: directions[index],
    description: descriptions[directions[index]]
  }
}

// Kategori kecepatan angin
export function getWindInfo(speed) {
  const value = Number(speed)

  if (!Number.isFinite(value) || value < 0) {
    return {
      level: 'Tidak tersedia',
      description: 'Data angin belum tersedia.',
      color: '#94a3b8',
      advice: 'Coba perbarui data cuaca.'
    }
  }

  if (value < 6) {
    return {
      level: 'Tenang',
      description: 'Angin sangat lemah.',
      color: '#22c55e',
      advice: 'Kondisi umumnya nyaman untuk aktivitas luar ruangan.'
    }
  }

  if (value < 20) {
    return {
      level: 'Angin Ringan',
      description: 'Angin bertiup ringan.',
      color: '#84cc16',
      advice: 'Aktivitas luar ruangan umumnya masih nyaman.'
    }
  }

  if (value < 39) {
    return {
      level: 'Angin Sedang',
      description: 'Angin mulai terasa cukup kuat.',
      color: '#eab308',
      advice: 'Perhatikan benda ringan dan kondisi lingkungan.'
    }
  }

  if (value < 62) {
    return {
      level: 'Angin Kencang',
      description: 'Kecepatan angin cukup tinggi.',
      color: '#f97316',
      advice: 'Amankan benda ringan dan berhati-hati saat berada di luar.'
    }
  }

  return {
    level: 'Sangat Kencang',
    description: 'Angin sangat kuat.',
    color: '#ef4444',
    advice: 'Hindari aktivitas luar ruangan yang tidak diperlukan dan ikuti arahan otoritas setempat.'
  }
}

// Menggabungkan data angin saat ini
export function getCurrentWindInfo(current) {
  if (!current) return null

  const speed = Number(current.wind_speed_10m)
  const gusts = Number(current.wind_gusts_10m)
  const direction = getWindDirection(
    current.wind_direction_10m
  )

  return {
    speed: Number.isFinite(speed) ? speed : null,
    gusts: Number.isFinite(gusts) ? gusts : null,
    direction,
    ...getWindInfo(speed)
  }
}

// ========================================
// KUALITAS UDARA
// ========================================

export async function fetchAirQuality(place) {
  if (
    !place ||
    !Number.isFinite(Number(place.latitude)) ||
    !Number.isFinite(Number(place.longitude))
  ) {
    throw new Error('Koordinat lokasi tidak valid.')
  }

  const params = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,

    current: [
      'us_aqi',
      'pm2_5',
      'pm10'
    ].join(','),

    hourly: [
      'us_aqi',
      'pm2_5',
      'pm10'
    ].join(','),

    forecast_days: '2',
    timezone: 'auto'
  })

  const response = await fetch(`${AIR_QUALITY_API}?${params}`)

  if (!response.ok) {
    throw new Error('Gagal mengambil data kualitas udara.')
  }

  return response.json()
}

// Kategori kualitas udara berdasarkan US AQI
export function getAirQualityInfo(aqi) {
  const value = Number(aqi)

  if (!Number.isFinite(value)) {
    return {
      level: 'Tidak tersedia',
      description: 'Data kualitas udara belum tersedia.',
      advice: 'Silakan coba beberapa saat lagi.',
      color: '#94a3b8'
    }
  }

  if (value <= 50) {
    return {
      level: 'Baik',
      description: 'Kualitas udara sangat baik.',
      advice: 'Aktivitas luar ruangan dapat dilakukan seperti biasa.',
      color: '#22c55e'
    }
  }

  if (value <= 100) {
    return {
      level: 'Sedang',
      description: 'Kualitas udara masih dapat diterima.',
      advice: 'Kelompok sensitif sebaiknya memperhatikan gejala saat beraktivitas di luar.',
      color: '#eab308'
    }
  }

  if (value <= 150) {
    return {
      level: 'Tidak Sehat bagi Kelompok Sensitif',
      description: 'Kelompok sensitif dapat mulai merasakan dampak polusi.',
      advice: 'Anak-anak, lansia, dan orang dengan gangguan pernapasan sebaiknya membatasi aktivitas berat di luar.',
      color: '#f97316'
    }
  }

  if (value <= 200) {
    return {
      level: 'Tidak Sehat',
      description: 'Polusi udara dapat berdampak pada kesehatan.',
      advice: 'Kurangi aktivitas berat di luar ruangan dan pertimbangkan menggunakan masker yang sesuai.',
      color: '#ef4444'
    }
  }

  if (value <= 300) {
    return {
      level: 'Sangat Tidak Sehat',
      description: 'Risiko gangguan kesehatan meningkat.',
      advice: 'Hindari aktivitas luar ruangan yang tidak diperlukan.',
      color: '#a855f7'
    }
  }

  return {
    level: 'Berbahaya',
    description: 'Kualitas udara berada pada tingkat berbahaya.',
    advice: 'Hindari aktivitas di luar ruangan dan ikuti informasi dari otoritas kesehatan setempat.',
    color: '#991b1b'
  }
}

// ========================================
// PENCARIAN KOTA
// ========================================

export async function searchLocation(query) {
  const params = new URLSearchParams({
    name: query,
    count: '1',
    language: 'id',
    format: 'json'
  })

  const response = await fetch(`${GEOCODING_API}?${params}`)

  if (!response.ok) {
    throw new Error('Gagal mencari lokasi.')
  }

  const data = await response.json()

  if (!data.results?.length) {
    throw new Error('Kota tidak ditemukan.')
  }

  const result = data.results[0]

  return {
    name: result.name,
    admin2: result.admin2 || '',
    admin1: result.admin1 || '',
    country: result.country || '',
    countryCode: (result.country_code || '').toUpperCase(),
    latitude: result.latitude,
    longitude: result.longitude
  }
}

// ========================================
// LOKASI GPS
// ========================================

export async function getLocationName(latitude, longitude) {
  const params = new URLSearchParams({
    lat: latitude,
    lon: longitude,
    format: 'json',
    'accept-language': 'id'
  })

  const response = await fetch(`${REVERSE_API}?${params}`)

  if (!response.ok) {
    throw new Error('Gagal mengenali lokasi GPS.')
  }

  const data = await response.json()
  const address = data.address || {}

  const locationName =
    address.village ||
    address.suburb ||
    address.neighbourhood ||
    address.town ||
    address.city ||
    address.county ||
    'Lokasi Saya'

  const cityName =
    address.city ||
    address.town ||
    address.municipality ||
    address.county ||
    ''

  return {
    name: locationName,
    admin2: cityName,
    admin1: address.state || address.province || '',
    country: address.country || 'Indonesia',
    countryCode: (address.country_code || 'id').toUpperCase(),
    latitude,
    longitude
  }
}

// ========================================
// KONDISI CUACA
// ========================================

export function getWeather(code) {
  const value = Number(code)

  if (value === 0) return 'Cerah'
  if ([1, 2].includes(value)) return 'Cerah Berawan'
  if (value === 3) return 'Berawan'
  if ([45, 48].includes(value)) return 'Berkabut'
  if ([51, 53, 55].includes(value)) return 'Gerimis'
  if ([56, 57].includes(value)) return 'Gerimis Membeku'
  if ([61, 63, 65].includes(value)) return 'Hujan'
  if ([66, 67].includes(value)) return 'Hujan Membeku'
  if ([71, 73, 75, 77].includes(value)) return 'Salju'
  if ([80, 81, 82].includes(value)) return 'Hujan Lebat'
  if ([85, 86].includes(value)) return 'Hujan Salju'
  if ([95, 96, 99].includes(value)) return 'Badai Petir'

  return 'Kondisi Tidak Diketahui'
}

// ========================================
// IKON CUACA
// ========================================

export function getIcon(code) {
  const value = Number(code)

  if (value === 0) return '☀️'
  if ([1, 2].includes(value)) return '🌤️'
  if (value === 3) return '☁️'
  if ([45, 48].includes(value)) return '🌫️'

  if (
    [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]
      .includes(value)
  ) return '🌧️'

  if ([71, 73, 75, 77, 85, 86].includes(value)) return '❄️'
  if ([95, 96, 99].includes(value)) return '⛈️'

  return '🌡️'
}

// ========================================
// FORMAT JAM DAN HARI
// ========================================

export function formatHour(value) {
  return new Date(value).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function formatDay(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('id-ID', {
    weekday: 'long'
  })
}
