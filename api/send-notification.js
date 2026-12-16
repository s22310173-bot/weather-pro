
import webpush from 'web-push'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    })
  }

  try {
    // Lindungi endpoint dengan secret
    const secret = process.env.CRON_SECRET

    if (
      !secret ||
      req.headers.authorization !== `Bearer ${secret}`
    ) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      })
    }

    const {
      title = 'WeatherPro',
      body = 'Ada informasi cuaca terbaru.',
      url = '/'
    } = req.body || {}

    const {
      SUPABASE_URL,
      SUPABASE_SERVICE_ROLE_KEY,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY,
      VAPID_SUBJECT
    } = process.env

    if (
      !SUPABASE_URL ||
      !SUPABASE_SERVICE_ROLE_KEY ||
      !VAPID_PUBLIC_KEY ||
      !VAPID_PRIVATE_KEY ||
      !VAPID_SUBJECT
    ) {
      return res.status(500).json({
        success: false,
        message: 'Konfigurasi server belum lengkap'
      })
    }

    webpush.setVapidDetails(
      VAPID_SUBJECT,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY
    )

    // Ambil semua perangkat yang berlangganan
    const response = await fetch(
      `${SUPABASE_URL}/rest/v1/push_subscriptions?select=endpoint,p256dh,auth`,
      {
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
        }
      }
    )

    if (!response.ok) {
      throw new Error('Gagal mengambil subscription dari Supabase')
    }

    const subscriptions = await response.json()

    let sent = 0
    let failed = 0

    // Kirim notifikasi ke setiap perangkat
    for (const item of subscriptions) {
      const subscription = {
        endpoint: item.endpoint,
        keys: {
          p256dh: item.p256dh,
          auth: item.auth
        }
      }

      try {
        await webpush.sendNotification(
          subscription,
          JSON.stringify({
            title,
            body,
            url
          })
        )

        sent++
      } catch (error) {
        failed++

        // Hapus subscription yang sudah tidak berlaku
        if (error.statusCode === 404 || error.statusCode === 410) {
          const deleteUrl = new URL(
            '/rest/v1/push_subscriptions',
            SUPABASE_URL
          )

          deleteUrl.searchParams.set(
            'endpoint',
            `eq.${item.endpoint}`
          )

          await fetch(deleteUrl, {
            method: 'DELETE',
            headers: {
              apikey: SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
            }
          })
        }

        console.error('Push notification error:', error.message)
      }
    }

    return res.status(200).json({
      success: true,
      total: subscriptions.length,
      sent,
      failed
    })
  } catch (error) {
    console.error('Send notification error:', error)

    return res.status(500).json({
      success: false,
      message: 'Gagal mengirim notifikasi'
    })
  }
}
