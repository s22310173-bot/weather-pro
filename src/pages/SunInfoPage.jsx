import { useMemo } from 'react'
import { formatDay, getSunInfo } from '../utils/weather'

function toMinutes(value) {
  if (!value) return null
  const match = String(value).match(/T(\d{2}):(\d{2})/)
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

function formatClock(value) {
  if (!value) return '--:--'
  const match = String(value).match(/T(\d{2}):(\d{2})/)
  return match ? `${match[1]}:${match[2]}` : '--:--'
}

function formatDate(value) {
  if (!value) return 'Hari ini'
  return formatDay(value)
}

function SunPath({ progress, isDay }) {
  const safeProgress = Math.max(0, Math.min(1, progress ?? 0))
  const angle = Math.PI - safeProgress * Math.PI
  const x = 50 + 41 * Math.cos(angle)
  const y = 82 - 62 * Math.sin(angle)

  return (
    <div className="sun-path-visual">
      <svg viewBox="0 0 100 88" role="img" aria-label="Visualisasi lintasan matahari dari terbit hingga terbenam">
        <defs>
          <linearGradient id="sunPathGradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="55%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <path d="M 9 82 A 41 62 0 0 1 91 82" fill="none" stroke="rgba(255,255,255,.24)" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
        <path d="M 9 82 A 41 62 0 0 1 91 82" fill="none" stroke="url(#sunPathGradient)" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M 5 82 H 95" stroke="rgba(255,255,255,.35)" strokeWidth="1" />
        <circle cx="9" cy="82" r="2" fill="#fbbf24" />
        <circle cx="91" cy="82" r="2" fill="#fb923c" />
        {isDay && <g transform={`translate(${x} ${y})`}>
          <circle r="5.2" fill="#fbbf24" stroke="#fff7d6" strokeWidth="1.2" />
          <circle r="8" fill="#fbbf24" opacity=".18" />
        </g>}
        {!isDay && <g transform="translate(50 28)"><path d="M5 -7 A8 8 0 1 0 8 7 A6.5 6.5 0 0 1 5 -7Z" fill="#e2e8f0" /></g>}
      </svg>
      <div className="sun-path-labels"><span>Terbit</span><span>Lintasan matahari</span><span>Terbenam</span></div>
    </div>
  )
}

export default function SunInfoPage({ daily, weather, current, location, loading, lastUpdated }) {
  const sun = useMemo(() => getSunInfo?.(daily, 0) ?? null, [daily, getSunInfo])

  const offset = Number(weather?.utc_offset_seconds) || 0
  const localDate = new Date(Date.now() + offset * 1000)
  const localClock = localDate.getUTCHours() * 60 + localDate.getUTCMinutes()

  const sunriseMinutes = toMinutes(sun?.sunrise)
  const sunsetMinutes = toMinutes(sun?.sunset)
  const isDay = sunriseMinutes != null && sunsetMinutes != null && localClock >= sunriseMinutes && localClock < sunsetMinutes
  const progress = sunriseMinutes != null && sunsetMinutes != null && sunsetMinutes > sunriseMinutes
    ? (localClock - sunriseMinutes) / (sunsetMinutes - sunriseMinutes)
    : 0

  const dateLabel = formatDate(daily?.time?.[0])
  const daylight = sun?.daylightDuration || '--'
  const night = sun?.nightDuration || '--'

  return (
    <section className="sun-info-page">
      <style>{`
        .sun-info-page{display:grid;gap:18px;color:inherit}
        .sun-info-hero,.sun-info-card{background:rgba(13,31,54,.42);border:1px solid rgba(255,255,255,.17);border-radius:22px;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 12px 36px rgba(0,0,0,.12)}
        .sun-info-hero{padding:clamp(18px,3vw,30px);overflow:hidden;position:relative}
        .sun-info-eyebrow{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#fcd58a;font-weight:700}
        .sun-info-title{font-size:clamp(23px,3vw,32px);margin:8px 0 4px;font-weight:800}
        .sun-info-subtitle{margin:0;color:rgba(235,244,255,.75);font-size:14px}
        .sun-info-layout{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(220px,.85fr);gap:20px;align-items:center;margin-top:18px}
        .sun-path-visual{width:100%;max-width:460px;margin:0 auto}
        .sun-path-visual svg{display:block;width:100%;height:auto;overflow:visible}
        .sun-path-labels{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:rgba(235,244,255,.7);margin-top:-2px}
        .sun-now{text-align:center;padding:18px;border-radius:18px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}
        .sun-now-icon{font-size:42px;line-height:1.2}.sun-now-state{font-size:20px;font-weight:800;margin:8px 0 4px}.sun-now-time{font-size:13px;color:rgba(235,244,255,.72)}
        .sun-info-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        .sun-info-card{padding:19px;min-width:0}.sun-card-top{display:flex;align-items:center;gap:10px;color:rgba(235,244,255,.75);font-size:13px}.sun-card-icon{width:38px;height:38px;display:grid;place-items:center;border-radius:13px;background:rgba(255,255,255,.1);font-size:21px}.sun-card-value{font-size:clamp(22px,3vw,29px);font-weight:800;margin:14px 0 4px}.sun-card-note{font-size:12px;color:rgba(235,244,255,.62)}
        .sun-info-footer{font-size:12px;color:rgba(235,244,255,.65);text-align:right}
        .sun-info-empty{padding:24px;text-align:center;color:rgba(235,244,255,.78)}
        @media(max-width:680px){.sun-info-layout{grid-template-columns:1fr}.sun-now{max-width:none}.sun-info-grid{gap:10px}.sun-info-card{padding:14px}.sun-info-footer{text-align:left}}
      `}</style>

      <div className="sun-info-hero">
        <div className="sun-info-eyebrow">☀ Siklus matahari</div>
        <h2 className="sun-info-title">Informasi Matahari</h2>
        <p className="sun-info-subtitle">{location?.name || 'Lokasi Anda'} · {dateLabel}</p>

        {loading && !sun ? (
          <div className="sun-info-empty">Sedang mengambil informasi matahari...</div>
        ) : !sun ? (
          <div className="sun-info-empty">Data matahari belum tersedia. Periksa koneksi dan coba perbarui cuaca.</div>
        ) : (
          <div className="sun-info-layout">
            <SunPath progress={progress} isDay={isDay} />
            <div className="sun-now">
              <div className="sun-now-icon">{isDay ? '☀️' : '🌙'}</div>
              <div className="sun-now-state">{isDay ? 'Matahari sedang di atas horizon' : 'Waktu malam'}</div>
              <div className="sun-now-time">{isDay ? 'Perjalanan siang hari sedang berlangsung' : 'Matahari berada di bawah horizon'}</div>
            </div>
          </div>
        )}
      </div>

      <div className="sun-info-grid">
        <article className="sun-info-card">
          <div className="sun-card-top"><span className="sun-card-icon">🌅</span><span>Matahari terbit</span></div>
          <div className="sun-card-value">{sun?.sunriseFormatted || '--:--'}</div>
          <div className="sun-card-note">Waktu lokal lokasi</div>
        </article>
        <article className="sun-info-card">
          <div className="sun-card-top"><span className="sun-card-icon">🌇</span><span>Matahari terbenam</span></div>
          <div className="sun-card-value">{sun?.sunsetFormatted || '--:--'}</div>
          <div className="sun-card-note">Waktu lokal lokasi</div>
        </article>
        <article className="sun-info-card">
          <div className="sun-card-top"><span className="sun-card-icon">☀️</span><span>Durasi siang</span></div>
          <div className="sun-card-value">{daylight}</div>
          <div className="sun-card-note">Perkiraan lama cahaya matahari</div>
        </article>
        <article className="sun-info-card">
          <div className="sun-card-top"><span className="sun-card-icon">🌙</span><span>Durasi malam</span></div>
          <div className="sun-card-value">{night}</div>
          <div className="sun-card-note">Perkiraan waktu di luar durasi siang</div>
        </article>
      </div>

      <div className="sun-info-footer">
        Data astronomi prakiraan dari Open-Meteo{lastUpdated ? ` · Cuaca diperbarui ${new Date(lastUpdated).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}` : ''}.
      </div>
    </section>
  )
}
