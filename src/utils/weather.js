
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast'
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

// Menentukan satuan suhu berdasarkan negara
export function getTemperatureUnit(place) {
  const countryCode = (
    place?.countryCode ||
    place?.country_code ||
    ''
  ).toUpperCase()

  return countryCode === 'US' ? 'fahrenheit' : 'celsius'
}

// Simbol suhu otomatis
export function getTemperatureSymbol(place) {
  return getTemperatureUnit(place) === 'fahrenheit'
    ? '°F'
    : '°C'
}

// Mengambil data cuaca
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
      'surface_pressure',
      'uv_index'
    ].join(','),

    hourly: [
      'temperature_2m',
      'precipitation_probability',
      'weather_code',
      'uv_index'
    ].join(','),

    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max'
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

// Mencari kota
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

// Mengenali lokasi GPS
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

// Kondisi cuaca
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

// Ikon cuaca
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

// Format jam
export function formatHour(value) {
  return new Date(value).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Format hari
export function formatDay(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('id-ID', {
    weekday: 'long'
  })
}
