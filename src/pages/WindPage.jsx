
import { useMemo } from 'react'
import {
  getCurrentWindInfo,
  getWindDirection,
  getWindInfo,
  formatHour
} from '../utils/weather'

export default function WindPage({ current, hourlyForecast = [] }) {
  const wind = getCurrentWindInfo(current)

  const windForecast = useMemo(() => {
    return hourlyForecast.slice(0, 24).filter((item) =>
      Number.isFinite(Number(item.windSpeed))
    )
  }, [hourlyForecast])

  const maxWind = Math.max(
    1,
    ...windForecast.map((item) => Number(item.windSpeed))
  )

  const averageWind = windForecast.length
    ? windForecast.reduce(
        (total, item) => total + Number(item.windSpeed), 0
      ) / windForecast.length
    : null

  const strongestWind = windForecast.length
    ? Math.max(...windForecast.map((item) => Number(item.windSpeed)))
    : null

  if (!current) {
    return (
      <div className="page-container">
        <p>Data angin belum tersedia. Silakan tunggu data cuaca dimuat.</p>
      </div>
    )
  }

  const direction = getWindDirection(current.wind_direction_10m)
  const windInfo = wind || getWindInfo(current.wind_speed_10m)

  return (
    <div className="page-container wind-page">
      <div className="page-header">
        <div>
          <h1>Analisis Angin</h1>
          <p>Informasi kecepatan, arah, dan perkiraan angin selama 24 jam.</p>
        </div>
      </div>

      <div className="wind-main-card">
        <div className="wind-main-info">
          <span className="wind-eyebrow">KECEPATAN ANGIN SEKARANG</span>
          <div className="wind-speed">
            {wind?.speed != null ? wind.speed.toFixed(1) : '--'}
            <span> km/jam</span>
          </div>
          <div className="wind-condition" style={{ color: windInfo.color }}>
            {windInfo.level}
          </div>
          <p>{windInfo.description}</p>
        </div>

        <div className="wind-compass">
          <div className="compass-label north">U</div>
          <div className="compass-label east">T</div>
          <div className="compass-label south">S</div>
          <div className="compass-label west">B</div>
          <div
            className="compass-arrow"
            style={{
              transform: `rotate(${Number(current.wind_direction_10m) || 0}deg)`
            }}
          >
            <span>▲</span>
            <span className="compass-arrow-tail">●</span>
          </div>
          <div className="compass-center">N</div>
        </div>
      </div>

      <div className="wind-stats-grid">
        <div className="wind-stat-card">
          <span className="wind-stat-icon">🧭</span>
          <span className="wind-stat-label">Arah Angin</span>
          <strong>{direction.direction}</strong>
          <small>{direction.description}</small>
          <small>{direction.degrees ?? '--'}°</small>
        </div>

        <div className="wind-stat-card">
          <span className="wind-stat-icon">💨</span>
          <span className="wind-stat-label">Hembusan Maksimum</span>
          <strong>
            {wind?.gusts != null ? wind.gusts.toFixed(1) : '--'}
          </strong>
          <small>km/jam</small>
        </div>

        <div className="wind-stat-card">
          <span className="wind-stat-icon">📊</span>
          <span className="wind-stat-label">Rata-rata 24 Jam</span>
          <strong>
            {averageWind != null ? averageWind.toFixed(1) : '--'}
          </strong>
          <small>km/jam</small>
        </div>

        <div className="wind-stat-card">
          <span className="wind-stat-icon">🌬️</span>
          <span className="wind-stat-label">Angin Terkuat 24 Jam</span>
          <strong>
            {strongestWind != null ? strongestWind.toFixed(1) : '--'}
          </strong>
          <small>km/jam</small>
        </div>
      </div>

      <section className="wind-section-card">
        <div className="wind-section-heading">
          <div>
            <h2>Kecepatan Angin 24 Jam</h2>
            <p>Perkiraan kecepatan angin setiap jam.</p>
          </div>
          <span className="wind-unit">km/jam</span>
        </div>

        {windForecast.length > 0 ? (
          <div className="wind-chart">
            {windForecast.map((item, index) => {
              const speed = Number(item.windSpeed)
              const height = Math.max(5, (speed / maxWind) * 100)

              return (
                <div className="wind-chart-column" key={`${item.time}-${index}`}>
                  <span className="wind-chart-value">
                    {speed.toFixed(0)}
                  </span>
                  <div className="wind-chart-track">
                    <div
                      className="wind-chart-bar"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="wind-chart-time">
                    {formatHour(item.time)}
                  </span>
                </div>
              )
            })}
          </div>
        ) : (
          <p>Data perkiraan angin belum tersedia.</p>
        )}
      </section>

      <section className="wind-advice-card">
        <div className="wind-advice-heading">
          <span>💡</span>
          <div>
            <h2>Kondisi dan Rekomendasi</h2>
            <p style={{ color: windInfo.color }}>{windInfo.level}</p>
          </div>
        </div>
        <p>{windInfo.advice}</p>
        <small>
          Informasi berdasarkan data kecepatan angin dari Open-Meteo.
          Kondisi sebenarnya dapat berbeda di lapangan.
        </small>
      </section>

      <style>{`
        .wind-page {
          display: flex;
          flex-direction: column;
          gap: 20px;
          color: inherit;
        }

        .wind-main-card,
        .wind-stat-card,
        .wind-section-card,
        .wind-advice-card {
          background: rgba(255,255,255,0.07);
          border: 1px solid rgba(255,255,255,0.13);
          border-radius: 20px;
          padding: 22px;
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
        }

        .wind-main-card {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          min-height: 190px;
        }

        .wind-eyebrow,
        .wind-stat-label {
          font-size: 12px;
          opacity: .7;
          letter-spacing: .7px;
        }

        .wind-speed {
          font-size: clamp(38px, 7vw, 58px);
          font-weight: 800;
          margin: 10px 0 4px;
        }

        .wind-speed span {
          font-size: 16px;
          font-weight: 500;
        }

        .wind-condition {
          font-size: 17px;
          font-weight: 700;
        }

        .wind-main-info p,
        .wind-section-heading p {
          opacity: .7;
          margin: 7px 0 0;
          font-size: 13px;
        }

        .wind-compass {
          width: 145px;
          height: 145px;
          border: 2px solid rgba(255,255,255,.25);
          border-radius: 50%;
          position: relative;
          flex-shrink: 0;
          background: rgba(255,255,255,.035);
        }

        .compass-label {
          position: absolute;
          font-size: 12px;
          font-weight: 700;
          opacity: .8;
        }

        .compass-label.north { top: 7px; left: 50%; transform: translateX(-50%); }
        .compass-label.east { right: 9px; top: 50%; transform: translateY(-50%); }
        .compass-label.south { bottom: 7px; left: 50%; transform: translateX(-50%); }
        .compass-label.west { left: 9px; top: 50%; transform: translateY(-50%); }

        .compass-arrow {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 4px;
          height: 75px;
          transform-origin: center;
          background: linear-gradient(to bottom, #38bdf8 0 50%, #94a3b8 50%);
          border-radius: 5px;
          margin-left: -2px;
          margin-top: -37px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          font-size: 17px;
          color: #38bdf8;
        }

        .compass-arrow-tail {
          color: #94a3b8;
          font-size: 10px;
        }

        .compass-center {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%,-50%);
          font-size: 9px;
          font-weight: 800;
          background: rgba(15,23,42,.8);
          border-radius: 50%;
          padding: 4px;
        }

        .wind-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }

        .wind-stat-card {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        .wind-stat-icon { font-size: 22px; }
        .wind-stat-card strong { font-size: 25px; }
        .wind-stat-card small { opacity: .7; font-size: 12px; }

        .wind-section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 20px;
        }

        .wind-section-heading h2,
        .wind-advice-heading h2 {
          font-size: 17px;
          margin: 0;
        }

        .wind-unit {
          font-size: 12px;
          opacity: .7;
        }

        .wind-chart {
          display: flex;
          align-items: flex-end;
          gap: 8px;
          height: 190px;
          overflow-x: auto;
          padding: 8px 2px 0;
        }

        .wind-chart-column {
          flex: 1 0 35px;
          min-width: 35px;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-end;
          gap: 7px;
        }

        .wind-chart-value,
        .wind-chart-time {
          font-size: 10px;
          opacity: .7;
          white-space: nowrap;
        }

        .wind-chart-track {
          height: 125px;
          width: 13px;
          display: flex;
          align-items: flex-end;
          border-radius: 10px;
          background: rgba(255,255,255,.08);
          overflow: hidden;
        }

        .wind-chart-bar {
          width: 100%;
          min-height: 4px;
          border-radius: 10px;
          background: linear-gradient(to top, #0ea5e9, #7dd3fc);
        }

        .wind-advice-heading {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 12px;
        }

        .wind-advice-heading > span { font-size: 25px; }
        .wind-advice-card > p { line-height: 1.6; }
        .wind-advice-card > small { opacity: .65; line-height: 1.5; }

        @media (max-width: 800px) {
          .wind-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }

        @media (max-width: 480px) {
          .wind-main-card { padding: 17px; }
          .wind-compass { width: 110px; height: 110px; }
          .compass-arrow { height: 55px; margin-top: -27px; }
          .wind-stat-card { padding: 16px; }
          .wind-stat-card strong { font-size: 21px; }
        }
      `}</style>
    </div>
  )
}
