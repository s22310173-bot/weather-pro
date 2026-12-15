import { useId } from 'react'
import './WeatherIcon.css'

export default function WeatherIcon({ code, size = 100 }) {
  const value = Number(code)
  const id = useId().replace(/:/g, '').replace(/[^a-zA-Z0-9_-]/g, '')

  let type = 'cloud'

  if (value === 0) type = 'sun'
  else if ([1, 2].includes(value)) type = 'partly'
  else if ([45, 48].includes(value)) type = 'fog'
  else if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(value)) type = 'rain'
  else if ([71, 73, 75, 77, 85, 86].includes(value)) type = 'snow'
  else if ([95, 96, 99].includes(value)) type = 'storm'

  const cloudGradient = `cloud-gradient-${id}`
  const cloudShade = `cloud-shade-${id}`
  const rainGradient = `rain-gradient-${id}`
  const sunGradient = `sun-gradient-${id}`
  const cloudClip = `cloud-clip-${id}`

  const cloudPath = `
    M 28 105
    C 13 105 7 94 12 80
    C 16 67 28 59 43 63
    C 46 42 64 28 85 30
    C 104 31 117 44 121 61
    C 137 52 155 60 161 76
    C 173 81 175 95 166 105
    C 160 113 151 117 137 117
    L 28 117 Z
  `

  const hasCloud = type !== 'sun'

  return (
    <svg
      className={`weather-icon weather-icon-${type}`}
      width={size}
      height={size}
      viewBox="0 0 180 155"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`Ikon cuaca ${type}`}
    >
      <defs>
        <linearGradient
          id={cloudGradient}
          x1="42"
          y1="22"
          x2="112"
          y2="123"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="28%" stopColor="#F4F9FF" />
          <stop offset="58%" stopColor="#D0DDE9" />
          <stop offset="83%" stopColor="#A0B2C5" />
          <stop offset="100%" stopColor="#71869D" />
        </linearGradient>

        <linearGradient
          id={cloudShade}
          x1="86"
          y1="65"
          x2="86"
          y2="122"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#30465D" stopOpacity=".72" />
        </linearGradient>

        <linearGradient id={rainGradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E1FAFF" />
          <stop offset="45%" stopColor="#78D9FF" />
          <stop offset="100%" stopColor="#2699E5" />
        </linearGradient>

        <radialGradient id={sunGradient}>
          <stop offset="0%" stopColor="#FFFCE7" />
          <stop offset="75%" stopColor="#FFD76A" />
          <stop offset="100%" stopColor="#F4A936" />
        </radialGradient>

        <clipPath id={cloudClip}>
          <path d={cloudPath} />
        </clipPath>
      </defs>

      {/* Matahari */}
      {(type === 'sun' || type === 'partly') && (
        <g className="sun-visual">
          <circle
            cx={type === 'sun' ? 90 : 132}
            cy="43"
            r="31"
            fill="#FFD45C"
            opacity=".2"
            className="sun-glow"
          />
          <circle
            cx={type === 'sun' ? 90 : 132}
            cy="43"
            r="22"
            fill={`url(#${sunGradient})`}
          />
          {type === 'sun' && (
            <g
              stroke="#FFD45C"
              strokeWidth="5"
              strokeLinecap="round"
            >
              <path d="M90 5V17 M90 119V131 M40 68H53 M127 68H140" />
              <path d="M54 32L64 42 M116 94L126 104 M126 32L116 42 M64 94L54 104" />
            </g>
          )}
        </g>
      )}

      {/* Bayangan awan */}
      {hasCloud && (
        <ellipse
          cx="88"
          cy="123"
          rx="62"
          ry="8"
          fill="#061625"
          opacity=".3"
          className="cloud-shadow"
        />
      )}

      {/* Awan bergerak */}
      {hasCloud && (
        <g className="cloud-motion">
          <path d={cloudPath} fill={`url(#${cloudGradient})`} />

          <g clipPath={`url(#${cloudClip})`}>
            {/* Lapisan putih untuk memberi volume */}
            <ellipse cx="48" cy="64" rx="28" ry="27" fill="#FFFFFF" opacity=".24" />
            <ellipse cx="83" cy="45" rx="32" ry="30" fill="#FFFFFF" opacity=".34" />
            <ellipse cx="120" cy="67" rx="30" ry="27" fill="#EAF5FF" opacity=".3" />
            <ellipse cx="151" cy="86" rx="22" ry="21" fill="#EAF5FF" opacity=".28" />

            <path
              d="M8 85 C35 66 49 90 71 78 C97 65 120 91 176 76 L178 130 L5 130Z"
              fill={`url(#${cloudShade})`}
            />

            <path
              d="M48 59 C57 39 73 34 88 37"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              opacity=".65"
            />
            <path
              d="M92 34 C108 35 119 47 121 60"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinecap="round"
              opacity=".48"
            />
            <path
              d="M128 67 C140 63 151 70 155 80"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity=".35"
            />
          </g>
        </g>
      )}

      {/* Gerimis / hujan bergerak turun */}
      {type === 'rain' && (
        <g
          className="rain-motion"
          stroke={`url(#${rainGradient})`}
          strokeWidth="4.5"
          strokeLinecap="round"
        >
          <path d="M39 125L32 143" />
          <path d="M63 126L57 147" />
          <path d="M88 126L82 144" />
          <path d="M113 125L107 145" />
          <path d="M139 123L133 141" />
        </g>
      )}

      {/* Badai */}
      {type === 'storm' && (
        <>
          <g
            className="rain-motion"
            stroke="#75D9FF"
            strokeWidth="4"
            strokeLinecap="round"
          >
            <path d="M40 125L34 141" />
            <path d="M139 124L133 140" />
          </g>
          <path
            className="lightning-motion"
            d="M96 104L72 132H91L81 153L119 116H98L108 104Z"
            fill="#FFD45C"
            stroke="#FFF1B7"
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Salju */}
      {type === 'snow' && (
        <g className="snow-motion" stroke="#B8EDFF" strokeWidth="3" strokeLinecap="round">
          <path d="M39 127V146 M30 136H48 M32 129L46 143 M46 129L32 143" />
          <path d="M88 127V146 M79 136H97 M81 129L95 143 M95 129L81 143" />
          <path d="M137 127V146 M128 136H146 M130 129L144 143 M144 129L130 143" />
        </g>
      )}

      {/* Kabut */}
      {type === 'fog' && (
        <g className="fog-motion" stroke="#D2E4F2" strokeWidth="4.5" strokeLinecap="round">
          <path d="M20 128H160" opacity=".9" />
          <path d="M35 141H145" opacity=".65" />
        </g>
      )}
    </svg>
  )
}
