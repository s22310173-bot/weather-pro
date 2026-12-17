
import { useMemo, useState } from 'react'
import {
  getWeather,
  getWindInfo,
  getWindDirection,
  formatHour
} from '../utils/weather'

export default function WeatherAssistantPage({
  location,
  current,
  hourlyForecast = [],
  daily,
  degree = '°C'
}) {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Halo! Saya Asisten Cuaca WeatherPro. Saya siap membantu menganalisis kondisi cuaca di ${location?.name || 'lokasi Anda'}. Apa yang ingin Anda ketahui?`
    }
  ])

  const weatherSummary = useMemo(() => {
    if (!current) return null

    const temperature = Number(current.temperature_2m)
    const feelsLike = Number(current.apparent_temperature)
    const humidity = Number(current.relative_humidity_2m)
    const rain = Number(current.precipitation)
    const wind = Number(current.wind_speed_10m)
    const gusts = Number(current.wind_gusts_10m)
    const code = Number(current.weather_code)
    const uv = Number(current.uv_index)

    const rainHours = hourlyForecast.filter(
      (item) => Number(item.rain) >= 50
    )

    const maxRain = hourlyForecast.length
      ? Math.max(...hourlyForecast.map((item) => Number(item.rain) || 0))
      : 0

    const maxWind = hourlyForecast.length
      ? Math.max(
          ...hourlyForecast.map((item) => Number(item.windSpeed) || 0)
        )
      : 0

    const nextRain = hourlyForecast.find(
      (item) => Number(item.rain) >= 50
    )

    const warmestHour = hourlyForecast.length
      ? hourlyForecast.reduce((best, item) =>
          Number(item.temperature) > Number(best.temperature)
            ? item
            : best
        )
      : null

    const coolestHour = hourlyForecast.length
      ? hourlyForecast.reduce((best, item) =>
          Number(item.temperature) < Number(best.temperature)
            ? item
            : best
        )
      : null

    return {
      temperature,
      feelsLike,
      humidity,
      rain,
      wind,
      gusts,
      code,
      uv,
      weather: getWeather(code),
      rainHours,
      maxRain,
      maxWind,
      nextRain,
      warmestHour,
      coolestHour,
      direction: getWindDirection(current.wind_direction_10m),
      windInfo: getWindInfo(wind)
    }
  }, [current, hourlyForecast])

  const answerQuestion = (text) => {
    if (!weatherSummary) {
      return 'Data cuaca belum tersedia. Silakan tunggu sampai WeatherPro selesai mengambil data.'
    }

    const q = text.toLowerCase()
    const data = weatherSummary
    const city = location?.name || 'lokasi Anda'

    const rainQuestion =
      /hujan|hujan|gerimis|payung|basah/.test(q)

    const temperatureQuestion =
      /suhu|panas|dingin|temperatur|terasa/.test(q)

    const windQuestion =
      /angin|hembusan|hembus|arah angin/.test(q)

    const outdoorQuestion =
      /olahraga|lari|jalan|keluar|aktivitas|bersepeda/.test(q)

    const uvQuestion =
      /uv|matahari|sinar|terbakar/.test(q)

    const humidityQuestion =
      /kelembapan|lembap|humidity/.test(q)

    const forecastQuestion =
      /besok|prakiraan|prediksi|24 jam|nanti|jam berapa/.test(q)

    if (rainQuestion) {
      if (data.maxRain >= 80) {
        return `Perlu waspada hujan di ${city}. Peluang hujan tertinggi dalam 24 jam mencapai ${data.maxRain}%. ${
          data.nextRain
            ? `Salah satu waktu dengan peluang hujan tinggi adalah sekitar ${formatHour(data.nextRain.time)}.`
            : ''
        } Sebaiknya siapkan payung atau jas hujan.`
      }

      if (data.maxRain >= 50) {
        return `Ada kemungkinan hujan di ${city}. Peluang hujan tertinggi dalam 24 jam mencapai ${data.maxRain}%. ${
          data.nextRain
            ? `Perhatikan kondisi sekitar ${formatHour(data.nextRain.time)}.`
            : ''
        } Sebaiknya siapkan payung jika akan bepergian.`
      }

      return `Peluang hujan tertinggi dalam 24 jam di ${city} sekitar ${data.maxRain}%. Berdasarkan prakiraan saat ini, kemungkinan hujan relatif rendah. Namun, kondisi cuaca tetap dapat berubah.`
    }

    if (temperatureQuestion) {
      return `Suhu saat ini di ${city} adalah ${data.temperature}${degree}, dengan suhu terasa seperti ${data.feelsLike}${degree}. Kondisi cuaca: ${data.weather}. ${
        data.warmestHour
          ? `Prakiraan suhu tertinggi dalam 24 jam sekitar ${data.warmestHour.temperature}${degree} pada ${formatHour(data.warmestHour.time)}.`
          : ''
      }`
    }

    if (windQuestion) {
      return `Kecepatan angin saat ini ${data.wind} km/jam dari arah ${data.direction.description} (${data.direction.degrees}°). Hembusan maksimum saat ini ${
        Number.isFinite(data.gusts) ? `${data.gusts} km/jam` : 'belum tersedia'
      }. Kondisi angin: ${data.windInfo.level}. ${data.windInfo.advice}`
    }

    if (uvQuestion) {
      return `Indeks UV saat ini di ${city} adalah ${
        Number.isFinite(data.uv) ? data.uv : 'tidak tersedia'
      }. ${
        data.uv >= 8
          ? 'Indeks UV sangat tinggi. Gunakan tabir surya, topi, dan cari tempat teduh.'
          : data.uv >= 6
            ? 'Paparan UV cukup tinggi. Gunakan pelindung matahari ketika beraktivitas di luar.'
            : 'Tetap gunakan perlindungan matahari sesuai kebutuhan.'
      }`
    }

    if (humidityQuestion) {
      return `Kelembapan udara saat ini di ${city} adalah ${data.humidity}%. ${
        data.humidity >= 80
          ? 'Udara terasa cukup lembap.'
          : data.humidity >= 60
            ? 'Kelembapan berada pada tingkat sedang hingga tinggi.'
            : 'Kelembapan relatif lebih rendah.'
      }`
    }

    if (outdoorQuestion) {
      const safeRain = data.maxRain < 50
      const safeWind = data.wind < 30
      const safeHeat = data.temperature < 35

      if (safeRain && safeWind && safeHeat) {
        return `Berdasarkan data saat ini, aktivitas luar ruangan di ${city} relatif memungkinkan. Suhu ${data.temperature}${degree}, kecepatan angin ${data.wind} km/jam, dan peluang hujan tertinggi ${data.maxRain}%. Tetap bawa air minum dan periksa cuaca sebelum berangkat.`
      }

      return `Perhatikan kondisi sebelum beraktivitas di luar ${city}. Suhu saat ini ${data.temperature}${degree}, kecepatan angin ${data.wind} km/jam, dan peluang hujan tertinggi ${data.maxRain}%. ${
        !safeRain ? 'Ada potensi hujan, siapkan perlindungan hujan. ' : ''
      }${
        !safeWind ? 'Angin cukup kuat, berhati-hatilah. ' : ''
      }${
        !safeHeat ? 'Suhu cukup panas, batasi aktivitas berat dan minum air yang cukup.' : ''
      }`
    }

    if (forecastQuestion) {
      const forecastText = hourlyForecast.slice(0, 8).map((item) =>
        `${formatHour(item.time)}: ${item.temperature}${degree}, peluang hujan ${item.rain}%`
      )

      return `Berikut gambaran beberapa jam ke depan di ${city}:\n${forecastText.join('\n')}\n\nPeluang hujan tertinggi dalam 24 jam mencapai ${data.maxRain}%.`
    }

    if (/ringkasan|kondisi sekarang|cuaca sekarang|cuaca hari ini/.test(q)) {
      return `Ringkasan cuaca ${city}:\n• Kondisi: ${data.weather}\n• Suhu: ${data.temperature}${degree}\n• Terasa seperti: ${data.feelsLike}${degree}\n• Kelembapan: ${data.humidity}%\n• Peluang hujan tertinggi 24 jam: ${data.maxRain}%\n• Angin: ${data.wind} km/jam\n• Indeks UV: ${data.uv}`
    }

    return `Saya belum memahami pertanyaan tersebut. Saya dapat membantu menganalisis suhu, hujan, angin, kelembapan, indeks UV, prakiraan 24 jam, dan rekomendasi aktivitas luar ruangan.`
  }

  const sendMessage = (text = question) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const answer = answerQuestion(trimmed)

    setMessages((previous) => [
      ...previous,
      { role: 'user', text: trimmed },
      { role: 'assistant', text: answer }
    ])

    setQuestion('')
  }

  const suggestions = [
    'Apakah hari ini akan hujan?',
    'Apakah aman untuk olahraga?',
    'Bagaimana kondisi angin sekarang?',
    'Berapa suhu saat ini?',
    'Bagaimana indeks UV sekarang?',
    'Berikan ringkasan cuaca'
  ]

  return (
    <div className="weather-assistant-page">
      <style>{`
        .weather-assistant-page {
          display: flex;
          flex-direction: column;
          gap: 18px;
          color: inherit;
        }

        .assistant-intro {
          padding: 24px;
          border-radius: 22px;
          border: 1px solid rgba(255,255,255,.15);
          background: linear-gradient(135deg,rgba(14,165,233,.22),rgba(99,102,241,.12));
          backdrop-filter: blur(16px);
        }

        .assistant-intro-icon {
          font-size: 34px;
          margin-bottom: 10px;
        }

        .assistant-intro h2 {
          margin: 0 0 8px;
          font-size: 22px;
        }

        .assistant-intro p {
          margin: 0;
          opacity: .78;
          line-height: 1.6;
          font-size: 13px;
        }

        .assistant-chat {
          display: flex;
          flex-direction: column;
          gap: 15px;
          min-height: 300px;
          max-height: 480px;
          overflow-y: auto;
          padding: 18px;
          border-radius: 20px;
          border: 1px solid rgba(255,255,255,.13);
          background: rgba(255,255,255,.055);
          backdrop-filter: blur(15px);
        }

        .assistant-message {
          max-width: 88%;
          padding: 13px 16px;
          border-radius: 17px;
          font-size: 13px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .assistant-message.assistant {
          align-self: flex-start;
          background: rgba(255,255,255,.11);
          border: 1px solid rgba(255,255,255,.1);
          border-bottom-left-radius: 5px;
        }

        .assistant-message.user {
          align-self: flex-end;
          background: rgba(14,165,233,.28);
          border: 1px solid rgba(56,189,248,.25);
          border-bottom-right-radius: 5px;
        }

        .assistant-message-label {
          display: block;
          font-size: 10px;
          opacity: .65;
          margin-bottom: 5px;
          font-weight: 700;
        }

        .assistant-suggestions {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
        }

        .assistant-suggestions button {
          border: 1px solid rgba(255,255,255,.17);
          background: rgba(255,255,255,.07);
          color: inherit;
          border-radius: 30px;
          padding: 9px 13px;
          cursor: pointer;
          font-size: 12px;
          transition: .2s;
        }

        .assistant-suggestions button:hover {
          background: rgba(14,165,233,.2);
          border-color: rgba(56,189,248,.5);
        }

        .assistant-input-area {
          display: flex;
          gap: 10px;
          padding: 10px;
          border-radius: 17px;
          border: 1px solid rgba(255,255,255,.17);
          background: rgba(255,255,255,.08);
          backdrop-filter: blur(15px);
        }

        .assistant-input-area input {
          flex: 1;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: inherit;
          padding: 10px;
          font-size: 13px;
        }

        .assistant-input-area input::placeholder {
          color: inherit;
          opacity: .5;
        }

        .assistant-input-area button {
          border: none;
          border-radius: 12px;
          padding: 0 19px;
          background: #0284c7;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .assistant-input-area button:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .assistant-disclaimer {
          font-size: 11px;
          line-height: 1.6;
          opacity: .6;
          text-align: center;
        }

        @media(max-width:500px) {
          .assistant-intro { padding: 18px; }
          .assistant-message { max-width: 96%; }
          .assistant-chat { padding: 12px; }
          .assistant-input-area button { padding: 0 13px; }
        }
      `}</style>

      <section className="assistant-intro">
        <div className="assistant-intro-icon">🤖🌤️</div>
        <h2>AI Weather Assistant</h2>
        <p>
          Asisten cuaca WeatherPro membantu memahami kondisi cuaca
          berdasarkan data aktual di {location?.name || 'lokasi Anda'}.
        </p>
      </section>

      <section className="assistant-chat" aria-live="polite">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`assistant-message ${message.role}`}
          >
            <span className="assistant-message-label">
              {message.role === 'assistant' ? 'WEATHER ASSISTANT' : 'ANDA'}
            </span>
            {message.text}
          </div>
        ))}
      </section>

      <section>
        <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>
          Coba tanyakan:
        </p>

        <div className="assistant-suggestions">
          {suggestions.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => sendMessage(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <form
        className="assistant-input-area"
        onSubmit={(event) => {
          event.preventDefault()
          sendMessage()
        }}
      >
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Tanyakan sesuatu tentang cuaca..."
          aria-label="Pertanyaan tentang cuaca"
        />

        <button type="submit" disabled={!question.trim()}>
          Kirim ➤
        </button>
      </form>

      <p className="assistant-disclaimer">
        Jawaban dihasilkan dari aturan analisis data prakiraan Open-Meteo.
        Informasi ini bukan peringatan resmi BMKG dan bukan pengganti
        informasi keselamatan dari otoritas setempat.
      </p>
    </div>
  )
}
