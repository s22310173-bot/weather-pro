export default function HistoryPage({
  history = [],
  onOpenHistory,
  onClearHistory
}) {
  const safeHistory = Array.isArray(history) ? history : []

  const formatDate = (value) => {
    if (!value) return 'Tanggal tidak tersedia'

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) {
      return 'Tanggal tidak tersedia'
    }

    return date.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).replace(/\./g, ':')
  }

  const formatTemperature = (item) => {
    const value =
      item.temperature ??
      item.temperature_2m ??
      item.currentTemperature

    if (
      value === null ||
      value === undefined ||
      value === '' ||
      !Number.isFinite(Number(value))
    ) {
      return '--'
    }

    const unit = item.unit || '°C'
    return `${Math.round(Number(value))}${unit}`
  }

  const getLocationLabel = (item) => {
    const region = item.admin1 || item.country || 'Wilayah tidak tersedia'
    return region
  }

  return (
    <div className="history-page">
      <section className="history-heading">
        <div>
          <div className="history-eyebrow">WEATHER ACTIVITY</div>
          <h2>🕘 Riwayat Pencarian Cuaca</h2>
          <p>Daftar lokasi cuaca yang pernah kamu cari.</p>
          {safeHistory.length > 0 && (
            <span className="history-count">
              {safeHistory.length} lokasi tersimpan
            </span>
          )}
        </div>

        {safeHistory.length > 0 && (
          <button
            type="button"
            className="history-clear-button"
            onClick={() => onClearHistory?.()}
            disabled={!onClearHistory}
          >
            <span aria-hidden="true">🗑</span> Hapus semua
          </button>
        )}
      </section>

      {safeHistory.length > 0 ? (
        <section className="history-list">
          {safeHistory.map((item, index) => {
            const dateValue = item.time || item.date || item.timestamp
            const locationName = item.name || 'Lokasi tidak diketahui'
            const key = [
              item.latitude ?? 'lat',
              item.longitude ?? 'lon',
              dateValue ?? index
            ].join('-')

            return (
              <article className="history-card" key={key}>
                <div className="history-weather-icon" aria-hidden="true">
                  🌡️
                </div>

                <div className="history-details">
                  <h3>{locationName}</h3>

                  <p>
                    {getLocationLabel(item)}
                    {' · '}
                    {formatDate(dateValue)}
                  </p>

                  <span className="history-temperature">
                    {formatTemperature(item)}
                  </span>
                </div>

                <button
                  type="button"
                  className="history-open-button"
                  onClick={() => onOpenHistory?.(item)}
                  disabled={!onOpenHistory}
                  aria-label={`Buka cuaca untuk ${locationName}`}
                >
                  Buka <span aria-hidden="true">→</span>
                </button>
              </article>
            )
          })}
        </section>
      ) : (
        <section className="history-empty">
          <div className="history-empty-icon" aria-hidden="true">🕘</div>
          <h3>Belum ada riwayat cuaca</h3>
          <p>
            Kota yang kamu cari akan muncul di halaman ini.
          </p>
        </section>
      )}
    </div>
  )
}
