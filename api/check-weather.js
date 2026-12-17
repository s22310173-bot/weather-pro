
import * as webpushModule from 'web-push'

const webpush = webpushModule.default || webpushModule

const ALERT_COOLDOWN_HOURS = 2

function getSupabaseUrl(baseUrl, table) {
  const cleanBaseUrl = baseUrl.replace(/\/+$/, '')
  return new URL(`${cleanBaseUrl}/rest/v1/${table}`)
}

function getSupabaseHeaders(serviceRoleKey, extra = {}) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    ...extra
  }
}

async function getSubscriptions(supabaseUrl, serviceRoleKey) {
  const url = getSupabaseUrl(supabaseUrl, 'push_subscriptions')

  url.searchParams.set(
    'select',
    [
      'endpoint',
      'p256dh',
      'auth',
      'latitude',
      'longitude',
      'location_name',
      'last_alert_key',
      'last_alert_at'
    ].join(',')
  )

  const response = await fetch(url, {
    method: 'GET',
    headers: getSupabaseHeaders(serviceRoleKey)
  })

  if (!response.ok) {
    throw new Error(
      `Supabase gagal mengambil subscription: ${response.status} ${await response.text()}`
    )
  }

  return response.json()
}

async function updateSubscription(
  supabaseUrl,
  serviceRoleKey,
  endpoint,
  data
) {
  const url = getSupabaseUrl(supabaseUrl, 'push_subscriptions')
  url.searchParams.set('endpoint', `eq.${endpoint}`)

  const response = await fetch(url, {
    method: 'PATCH',
    headers: getSupabaseHeaders(serviceRoleKey, {
      'Content-Type': 'application/json',
      Prefer: 'return=minimal'
    }),
    body: JSON.stringify(data)
  })

  if (!response.ok) {
    throw new Error(
      `Supabase update gagal: ${response.status} ${await response.text()}`
    )
  }
}

async function deleteSubscription(
  supabaseUrl,
  serviceRoleKey,
  endpoint
) {
  const url = getSupabaseUrl(supabaseUrl, 'push_subscriptions')
  url.searchParams.set('endpoint', `eq.${endpoint}`)

  const response = await fetch(url, {
    method: 'DELETE',
    headers: getSupabaseHeaders(serviceRoleKey)
  })

  if (!response.ok) {
    throw new Error(
      `Supabase delete gagal: ${response.status} ${await response.text()}`
    )
  }
}

async function checkWeather(latitude, longitude) {
  const url = new URL('https://api.open-meteo.com/v1/forecast')

  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'weather_code,temperature_2m,wind_speed_10m,wind_gusts_10m',
    hourly: 'precipitation_probability',
    daily: 'uv_index_max',
    forecast_days: '1',
    timezone: 'auto'
  }).toString()

  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Open-Meteo gagal: HTTP ${response.status}`)
  }

  return response.json()
}

function detectAlert(weather, locationName) {
  const current = weather?.current || {}
  const code = Number(current.weather_code)
  const temperature = Number(current.temperature_2m)
  const windSpeed = Number(current.wind_speed_10m)
  const windGusts = Number(current.wind_gusts_10m)
  const uv = Number(weather?.daily?.uv_index_max?.[0])

  const times = weather?.hourly?.time || []
  const probabilities =
    weather?.hourly?.precipitation_probability || []

  const currentTime = current.time
    ? new Date(current.time).getTime()
    : Date.now()

  const nextEightHours = probabilities.filter((value, index) => {
    const forecastTime = new Date(times[index]).getTime()

    return (
      Number.isFinite(forecastTime) &&
      forecastTime >= currentTime &&
      forecastTime <= currentTime + 8 * 60 * 60 * 1000
    )
  })

  const rainChance = Math.max(
    0,
    ...nextEightHours.map(Number).filter(Number.isFinite)
  )

  if ([95, 96, 99].includes(code)) {
    return {
      key: 'thunderstorm',
      title: 'Peringatan Badai Petir',
      body: `Badai petir terdeteksi di ${locationName}. Hindari area terbuka dan cari tempat berlindung.`
    }
  }

  if ([65, 67, 82].includes(code) || rainChance >= 80) {
    return {
      key: 'heavy-rain',
      title: 'Potensi Hujan Lebat',
      body: `Peluang hujan mencapai ${rainChance}% di ${locationName}. Siapkan perlindungan dari hujan.`
    }
  }

  if (rainChance >= 60) {
    return {
      key: 'rain',
      title: 'Waspada Potensi Hujan',
      body: `Peluang hujan mencapai ${rainChance}% di ${locationName}. Siapkan perlengkapan hujan.`
    }
  }

  if (
    (Number.isFinite(windSpeed) && windSpeed >= 50) ||
    (Number.isFinite(windGusts) && windGusts >= 60)
  ) {
    return {
      key: 'strong-wind',
      title: 'Peringatan Angin Kencang',
      body: `Angin kencang terdeteksi di ${locationName}. Amankan benda ringan dan hindari pohon atau bangunan rapuh.`
    }
  }

  if (Number.isFinite(temperature) && temperature >= 35) {
    return {
      key: 'extreme-heat',
      title: 'Peringatan Suhu Panas',
      body: `Suhu mencapai ${Math.round(temperature)}°C di ${locationName}. Minum air yang cukup dan batasi aktivitas berat.`
    }
  }

  if (Number.isFinite(uv) && uv >= 8) {
    return {
      key: 'high-uv',
      title: 'Indeks UV Sangat Tinggi',
      body: `Indeks UV maksimum hari ini ${uv} di ${locationName}. Gunakan pelindung matahari.`
    }
  }

  return null
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    })
  }

  try {
    const {
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY,
      VAPID_SUBJECT,
      CRON_SECRET
    } = process.env

    const requiredVariables = {
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY,
      VAPID_SUBJECT,
      CRON_SECRET
    }

    const missingVariables = Object.entries(requiredVariables)
      .filter(([, value]) => !value)
      .map(([name]) => name)

    if (missingVariables.length > 0) {
      return res.status(500).json({
        success: false,
        message: 'Konfigurasi server belum lengkap',
        missing: missingVariables
      })
    }

    let parsedUrl

    try {
      parsedUrl = new URL(SUPABASE_URL)
    } catch {
      throw new Error('SUPABASE_URL tidak valid.')
    }

    if (
      parsedUrl.protocol !== 'https:' ||
      parsedUrl.pathname !== '/'
    ) {
      throw new Error(
        'SUPABASE_URL harus berupa URL dasar HTTPS.'
      )
    }

    if (req.headers.authorization !== `Bearer ${CRON_SECRET}`) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      })
    }

    if (
      !VAPID_SUBJECT.startsWith('mailto:') &&
      !VAPID_SUBJECT.startsWith('https://')
    ) {
      throw new Error('VAPID_SUBJECT harus berupa mailto: atau HTTPS URL.')
    }

    webpush.setVapidDetails(
      VAPID_SUBJECT,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY
    )

    const subscriptions = await getSubscriptions(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY
    )

    let checked = 0
    let sent = 0
    let skipped = 0
    let failed = 0

    for (const item of subscriptions) {
      try {
        const latitude = Number(item.latitude)
        const longitude = Number(item.longitude)

        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          skipped++
          continue
        }

        checked++

        const weather = await checkWeather(latitude, longitude)

        const alert = detectAlert(
          weather,
          item.location_name || 'lokasi Anda'
        )

        if (!alert) {
          if (item.last_alert_key || item.last_alert_at) {
            await updateSubscription(
              SUPABASE_URL,
              SUPABASE_SERVICE_ROLE_KEY,
              item.endpoint,
              {
                last_alert_key: null,
                last_alert_at: null
              }
            )
          }

          continue
        }

        const lastAlertTime = item.last_alert_at
          ? new Date(item.last_alert_at).getTime()
          : 0

        const cooldown =
          ALERT_COOLDOWN_HOURS * 60 * 60 * 1000

        const sameAlert = item.last_alert_key === alert.key
        const inCooldown = Date.now() - lastAlertTime < cooldown

        if (sameAlert && inCooldown) {
          skipped++
          continue
        }

        await webpush.sendNotification(
          {
            endpoint: item.endpoint,
            keys: {
              p256dh: item.p256dh,
              auth: item.auth
            }
          },
          JSON.stringify({
            title: alert.title,
            body: alert.body,
            url: '/?page=alerts'
          })
        )

        await updateSubscription(
          SUPABASE_URL,
          SUPABASE_SERVICE_ROLE_KEY,
          item.endpoint,
          {
            last_alert_key: alert.key,
            last_alert_at: new Date().toISOString()
          }
        )

        sent++

      } catch (error) {
        failed++

        if (error.statusCode === 404 || error.statusCode === 410) {
          try {
            await deleteSubscription(
              SUPABASE_URL,
              SUPABASE_SERVICE_ROLE_KEY,
              item.endpoint
            )
          } catch (deleteError) {
            console.error('Subscription cleanup:', deleteError.message)
          }
        }

        console.error(
          'Weather check error:',
          item.location_name,
          error.message
        )
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Pemeriksaan cuaca selesai',
      total: subscriptions.length,
      checked,
      sent,
      skipped,
      failed
    })

  } catch (error) {
    console.error('Check weather error:', error.message)

    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal memeriksa cuaca'
    })
  }
}
