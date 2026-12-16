
export default function SettingsPage({
  darkMode,
  setDarkMode,
  temperatureUnit,
  autoRefresh,
  setAutoRefresh,
  notificationsEnabled = false,
  notificationPermission = 'default',
  onEnableNotifications,
  onDisableNotifications
}) {
  const changeTheme = (value) => {
    setDarkMode?.(value)
    localStorage.setItem('weather-theme', value ? 'dark' : 'light')
  }

  const changeAutoRefresh = (value) => {
    setAutoRefresh?.(value)
    localStorage.setItem('weather-auto-refresh', String(value))
  }

  const isDark = Boolean(darkMode)
  const isAutoRefresh = Boolean(autoRefresh)

  const temperatureLabel =
    temperatureUnit === 'fahrenheit'
      ? 'Fahrenheit (°F)'
      : 'Celsius (°C)'

  const notificationGranted = notificationPermission === 'granted'

  const notificationStatus =
    notificationPermission === 'unsupported'
      ? 'Browser tidak mendukung notifikasi'
      : notificationPermission === 'denied'
        ? 'Izin notifikasi diblokir di browser'
        : notificationsEnabled && notificationGranted
          ? 'Notifikasi aktif dan perangkat terdaftar'
          : notificationGranted
            ? 'Izin diberikan, menunggu pendaftaran perangkat'
            : 'Menunggu izin dari pengguna'

  return (
    <div className="settings-page">
      <section className="settings-heading">
        <div className="settings-heading-icon" aria-hidden="true">⚙️</div>
        <div>
          <div className="settings-eyebrow">PREFERENCES</div>
          <h2>Pengaturan Aplikasi</h2>
          <p>Atur tampilan dan preferensi WeatherPro.</p>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div>
            <h3>WeatherPro</h3>
            <p>Personalisasi aplikasi cuaca kamu.</p>
          </div>
          <span className="settings-app-icon" aria-hidden="true">☀</span>
        </div>

        <div className="setting-item">
          <div className="setting-description">
            <div className="setting-icon" aria-hidden="true">🎨</div>
            <div>
              <h4>Tampilan aplikasi</h4>
              <p>Pilih tema gelap atau terang.</p>
            </div>
          </div>

          <div className="setting-theme-options" aria-label="Pilihan tema">
            <button
              type="button"
              className={`theme-option ${isDark ? 'selected' : ''}`}
              onClick={() => changeTheme(true)}
              aria-pressed={isDark}
            >
              <span aria-hidden="true">🌙</span>
              Gelap
              {isDark && <span className="setting-check">✓</span>}
            </button>

            <button
              type="button"
              className={`theme-option ${!isDark ? 'selected' : ''}`}
              onClick={() => changeTheme(false)}
              aria-pressed={!isDark}
            >
              <span aria-hidden="true">☀️</span>
              Terang
              {!isDark && <span className="setting-check">✓</span>}
            </button>
          </div>
        </div>

        <div className="settings-divider" />

        <div className="setting-item">
          <div className="setting-description">
            <div className="setting-icon" aria-hidden="true">🌡️</div>
            <div>
              <h4>Satuan suhu otomatis</h4>
              <p>Satuan suhu mengikuti negara lokasi yang dipilih.</p>
            </div>
          </div>

          <div className="source-status">
            <span className="source-dot" />
            {temperatureLabel}
          </div>
        </div>

        <div className="settings-divider" />

        <div className="setting-item">
          <div className="setting-description">
            <div className="setting-icon" aria-hidden="true">🔄</div>
            <div>
              <h4>Pembaruan otomatis</h4>
              <p>Perbarui data cuaca setiap 10 menit.</p>
            </div>
          </div>

          <button
            type="button"
            className={`setting-toggle ${isAutoRefresh ? 'enabled' : ''}`}
            onClick={() => changeAutoRefresh(!isAutoRefresh)}
            role="switch"
            aria-checked={isAutoRefresh}
            aria-label="Pembaruan otomatis"
          >
            <span className="toggle-circle" />
          </button>
        </div>

        <div className="settings-divider" />

        <div className="setting-item notification-setting">
          <div className="setting-description">
            <div className="setting-icon" aria-hidden="true">🔔</div>
            <div>
              <h4>Notifikasi cuaca otomatis</h4>
              <p>{notificationStatus}.</p>
              <p>
                WeatherPro dapat mengirim peringatan cuaca melalui
                sistem notifikasi perangkat, termasuk saat aplikasi
                tidak sedang dibuka, setelah layanan server aktif.
              </p>
            </div>
          </div>

          {notificationsEnabled && notificationGranted ? (
            <button
              type="button"
              className="setting-control"
              onClick={onDisableNotifications}
            >
              Nonaktifkan
            </button>
          ) : (
            <button
              type="button"
              className="setting-control"
              onClick={onEnableNotifications}
              disabled={
                notificationPermission === 'unsupported' ||
                notificationPermission === 'denied'
              }
            >
              {notificationPermission === 'denied'
                ? 'Izin Diblokir'
                : notificationGranted
                  ? 'Daftarkan Perangkat'
                  : 'Izinkan Notifikasi'}
            </button>
          )}
        </div>

        {notificationPermission === 'denied' && (
          <p className="settings-notice">
            Izin notifikasi diblokir. Ubah izin situs WeatherPro
            melalui pengaturan situs di browser.
          </p>
        )}

        <div className="settings-divider" />

        <div className="setting-item source-setting">
          <div className="setting-description">
            <div className="setting-icon" aria-hidden="true">🌐</div>
            <div>
              <h4>Sumber data</h4>
              <p>Informasi prakiraan cuaca.</p>
            </div>
          </div>

          <div className="source-status">
            <span className="source-dot" />
            Open-Meteo
          </div>
        </div>
      </section>

      <section className="settings-information">
        <div className="information-icon" aria-hidden="true">ℹ️</div>
        <div>
          <h3>Tentang WeatherPro</h3>
          <p>
            WeatherPro menggunakan data prakiraan dari Open-Meteo.
            Notifikasi merupakan informasi otomatis berdasarkan
            prakiraan, bukan peringatan resmi BMKG.
          </p>
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Kunjungi Open-Meteo ↗
          </a>
        </div>
      </section>

      <div className="settings-version">
        <span>WeatherPro</span>
        <span>Data prakiraan Open-Meteo</span>
      </div>
    </div>
  )
}
