
import * as webpushModule from 'web-push'

const webpush = webpushModule.default || webpushModule

const ALERT_COOLDOWN_HOURS = 6

// ==========================================
// SUPABASE HELPERS
// ==========================================

function getSupabaseUrl(baseUrl, path) {
  const cleanBaseUrl = baseUrl.replace(/\/+$/, '')
  return new URL(`${cleanBaseUrl}/rest/v1/${path}`)
}

function getSupabaseHeaders(serviceRoleKey, extra = {}) {
  return {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    ...extra
  }
}

async function updateSubscription(
  supabaseUrl,
  serviceRoleKey,
  endpoint,
  data
) {
  const url = getSupabaseUrl(
    supabaseUrl,
    'push_subscriptions'
  )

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
    const details = await response.text()

    throw new Error(
      `Supabase update gagal: HTTP ${response.status} - ${details}`
    )
  }
}

async function deleteSubscription(
  supabaseUrl,
  serviceRoleKey,
  endpoint
) {
  const url = getSupabaseUrl(
    supabaseUrl,
    'push_subscriptions'
  )

  url.searchParams.set('endpoint', `eq.${endpoint}`)

  const response = await fetch(url, {
    method: 'DELETE',
    headers: getSupabaseHeaders(serviceRoleKey)
  })

  if (!response.ok) {
    const details = await response.text()

    throw new Error(
      `Supabase delete gagal: HTTP ${response.status} - ${details}`
    )
  }
}

async function getSubscriptions(
  supabaseUrl,
  serviceRoleKey
) {
  const url = getSupabaseUrl(
    supabaseUrl,
    'push_subscriptions'
  )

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
    const details = await response.text()

    console.error(
      'Supabase subscription error:',
      response.status,
      details
    )

    throw new Error(
      `Gagal mengambil subscription dari Supabase: HTTP ${response.status}`
    )
  }

  return response.json()
}

// ==========================================
// WEATHER API
// ==========================================

async function checkWeather(latitude, longitude) {
  const url = new URL(
    'https://api.open-meteo.com/v1/forecast'
  )

  url.search = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'weather_code',
    hourly: 'precipitation_probability',
    forecast_days: '1',
    timezone: 'auto'
  }).toString()

  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(
      `Open-Meteo gagal: HTTP ${response.status}`
    )
  }

  return response.json()
}

// ==========================================
// ALERT DETECTION
// ==========================================

function detectAlert(weather, locationName) {
  const weatherCode = Number(
    weather?.current?.weather_code
  )

  const hourly = weather?.hourly || {}
  const times = hourly.time || []
  const probabilities =
    hourly.precipitation_probability || []

  const currentHour = weather?.current?.time
    ? new Date(weather.current.time).getTime()
    : Date.now()

  const nextEightHours = probabilities.filter(
    (value, index) => {
      const forecastTime = new Date(
        times[index]
      ).getTime()

      return (
        Number.isFinite(forecastTime) &&
        forecastTime >= currentHour &&
        forecastTime <=
          currentHour + 8 * 60 * 60 * 1000
      )
    }
  )

  const rainChance = Math.max(
    0,
    ...nextEightHours
      .map(Number)
      .filter(Number.isFinite)
  )

  if ([95, 96, 99].includes(weatherCode)) {
    return {
      key: 'thunderstorm',
      title: 'Peringatan Badai Petir',
      body: `Badai petir terdeteksi di ${locationName}. Hindari area terbuka dan cari tempat berlindung.`
    }
  }

  if (
    [65, 67, 82].includes(weatherCode) ||
    rainChance >= 80
  ) {
    return {
      key: 'heavy-rain',
      title: 'Potensi Hujan Lebat',
      body: `Peluang hujan mencapai ${rainChance}% di ${locationName}. Siapkan perlindungan dari hujan.`
    }
  }

  return null
}

// ==========================================
// MAIN API HANDLER
// ==========================================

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

    // Periksa konfigurasi server
    const missingVariables = []

    if (!SUPABASE_URL) missingVariables.push('SUPABASE_URL')
    if (!SUPABASE_SERVICE_ROLE_KEY) {
      missingVariables.push('SUPABASE_SERVICE_ROLE_KEY')
    }
    if (!VAPID_PUBLIC_KEY) {
      missingVariables.push('VAPID_PUBLIC_KEY')
    }
    if (!VAPID_PRIVATE_KEY) {
      missingVariables.push('VAPID_PRIVATE_KEY')
    }
    if (!VAPID_SUBJECT) {
      missingVariables.push('VAPID_SUBJECT')
    }
    if (!CRON_SECRET) {
      missingVariables.push('CRON_SECRET')
    }

    if (missingVariables.length > 0) {
      console.error(
        'Environment variables belum lengkap:',
        missingVariables.join(', ')
      )

      return res.status(500).json({
        success: false,
        message: 'Konfigurasi server belum lengkap',
        missing: missingVariables
      })
    }

    // Verifikasi scheduler
    if (
      req.headers.authorization !==
      `Bearer ${CRON_SECRET}`
    ) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      })
    }

    // Validasi format VAPID Subject
    if (
      !VAPID_SUBJECT.startsWith('mailto:') &&
      !VAPID_SUBJECT.startsWith('https://')
    ) {
      throw new Error(
        'VAPID_SUBJECT harus menggunakan mailto:email atau URL HTTPS'
      )
    }

    // Konfigurasi Web Push
    webpush.setVapidDetails(
      VAPID_SUBJECT,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY
    )

    // Ambil perangkat dari Supabase
    const subscriptions = await getSubscriptions(
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY
    )

    let checked = 0
    let sent = 0
    let skipped = 0
    let failed = 0

    // Periksa setiap perangkat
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

        const weather = await checkWeather(
          latitude,
          longitude
        )

        const alert = detectAlert(
          weather,
          item.location_name || 'lokasi Anda'
        )

        // Tidak ada peringatan cuaca
        if (!alert) {
          if (item.last_alert_key) {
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

        // Periksa cooldown 6 jam
        const lastAlertTime = item.last_alert_at
          ? new Date(item.last_alert_at).getTime()
          : 0

        const cooldown =
          ALERT_COOLDOWN_HOURS *
          60 *
          60 *
          1000

        const isSameAlert =
          item.last_alert_key === alert.key

        const isInCooldown =
          Date.now() - lastAlertTime < cooldown

        if (isSameAlert && isInCooldown) {
          skipped++
          continue
        }

        // Siapkan subscription Web Push
        const subscription = {
          endpoint: item.endpoint,
          keys: {
            p256dh: item.p256dh,
            auth: item.auth
          }
        }

        // Kirim notifikasi
        await webpush.sendNotification(
          subscription,
          JSON.stringify({
            title: alert.title,
            body: alert.body,
            url: '/?page=alerts'
          })
        )

        // Simpan status peringatan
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

        // Hapus subscription yang sudah tidak valid
        if (
          error.statusCode === 404 ||
          error.statusCode === 410
        ) {
          try {
            await deleteSubscription(
              SUPABASE_URL,
              SUPABASE_SERVICE_ROLE_KEY,
              item.endpoint
            )
          } catch (deleteError) {
            console.error(
              'Subscription cleanup error:',
              deleteError.message
            )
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
      total: subscriptions.length,
      checked,
      sent,
      skipped,
      failed
    })
  } catch (error) {
    console.error(
      'Check weather error:',
      error.message
    )

    return res.status(500).json({
      success: false,
      message: error.message || 'Gagal memeriksa cuaca'
    })
  }
}
