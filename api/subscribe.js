
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      success: false,
      message: 'Method not allowed'
    })
  }

  try {
    const { subscription, location } = req.body || {}

    // Validasi subscription
    if (
      !subscription ||
      !subscription.endpoint ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      return res.status(400).json({
        success: false,
        message: 'Data subscription tidak lengkap'
      })
    }

    // Validasi lokasi
    const latitude = Number(location?.latitude)
    const longitude = Number(location?.longitude)

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Koordinat lokasi tidak valid'
      })
    }

    const locationName =
      typeof location?.name === 'string'
        ? location.name.trim().slice(0, 150)
        : ''

    if (!locationName) {
      return res.status(400).json({
        success: false,
        message: 'Nama lokasi belum tersedia'
      })
    }

    // Konfigurasi Supabase
    const supabaseUrl = process.env.SUPABASE_URL
    const serviceRoleKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY

    if (!supabaseUrl || !serviceRoleKey) {
      return res.status(500).json({
        success: false,
        message: 'Konfigurasi Supabase belum tersedia'
      })
    }

    // Simpan subscription dan lokasi
    const response = await fetch(
      `${supabaseUrl}/rest/v1/push_subscriptions?on_conflict=endpoint`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
          Prefer: 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify({
          endpoint: subscription.endpoint,
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
          user_agent: req.headers['user-agent'] || null,
          latitude,
          longitude,
          location_name: locationName
        })
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Supabase error:', errorText)

      return res.status(500).json({
        success: false,
        message: 'Gagal menyimpan subscription dan lokasi'
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Subscription dan lokasi berhasil disimpan'
    })
  } catch (error) {
    console.error('Subscribe error:', error)

    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server'
    })
  }
}
