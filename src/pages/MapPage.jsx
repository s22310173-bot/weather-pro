import { useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  LayersControl,
  WMSTileLayer,
  useMap
} from 'react-leaflet'
import L from 'leaflet'

import 'leaflet/dist/leaflet.css'

const { BaseLayer } = LayersControl

const locationIcon = L.divIcon({
  className: 'weather-map-marker',
  html: `
    <div class="map-marker-pin">
      <span></span>
    </div>
  `,
  iconSize: [36, 42],
  iconAnchor: [18, 42],
  popupAnchor: [0, -38]
})

function MapViewUpdater({ center, recenterKey }) {
  const map = useMap()

  useEffect(() => {
    map.flyTo(center, Math.max(map.getZoom(), 12), {
      animate: true,
      duration: 0.8
    })
  }, [map, center, recenterKey])

  return null
}

function WeatherOverlays() {
  const [radarTileUrl, setRadarTileUrl] = useState('')
  const openWeatherKey = import.meta.env.VITE_OPENWEATHER_API_KEY || ''

  useEffect(() => {
    let cancelled = false

    const loadRadar = async () => {
      try {
        const response = await fetch(
          'https://api.rainviewer.com/public/weather-maps.json'
        )
        if (!response.ok) throw new Error('Radar tidak tersedia')

        const data = await response.json()
        const frames = data?.radar?.past || []
        const latestFrame = frames[frames.length - 1]

        if (!latestFrame || !data?.host) {
          throw new Error('Frame radar belum tersedia')
        }

        const tileUrl =
          `${data.host}${latestFrame.path}/256/{z}/{x}/{y}/2/1_0.png`

        if (!cancelled) setRadarTileUrl(tileUrl)
      } catch {
        if (!cancelled) setRadarTileUrl('')
      }
    }

    loadRadar()
    const refresh = window.setInterval(loadRadar, 10 * 60 * 1000)

    return () => {
      cancelled = true
      window.clearInterval(refresh)
    }
  }, [])

  return (
    <>
      {radarTileUrl && (
        <LayersControl.Overlay name="Radar hujan">
          <TileLayer
            key={radarTileUrl}
            url={radarTileUrl}
            opacity={0.72}
            maxNativeZoom={7}
            maxZoom={19}
            attribution='Weather radar &copy; <a href="https://www.rainviewer.com/">RainViewer</a>'
          />
        </LayersControl.Overlay>
      )}

      <LayersControl.Overlay name="Citra awan satelit (Himawari)">
        <WMSTileLayer
          url="https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi"
          layers="EUMETSAT_RING_Natural_Color_RGB"
          format="image/png"
          transparent
          version="1.1.1"
          opacity={0.88}
          zIndex={650}
          attribution='Imagery &copy; <a href="https://www.earthdata.nasa.gov/eosdis/science-system-description/eosdis-components/gibs">NASA GIBS / EUMETSAT</a>'
        />
      </LayersControl.Overlay>

      {openWeatherKey && (
        <LayersControl.Overlay name="Tutupan awan (OpenWeather)">
          <TileLayer
            url={`https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=${openWeatherKey}`}
            opacity={0.75}
            maxZoom={19}
            zIndex={640}
            attribution='Weather data &copy; <a href="https://openweathermap.org/">OpenWeather</a>'
          />
        </LayersControl.Overlay>
      )}
    </>
  )
}

export default function MapPage({
  location,
  current,
  degree = '°C'
}) {
  const [recenterKey, setRecenterKey] = useState(0)

  const latitude = Number(location?.latitude)
  const longitude = Number(location?.longitude)

  const validCoordinates =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180

  const center = useMemo(() => (
    validCoordinates ? [latitude, longitude] : [-4.5467, 136.8837]
  ), [latitude, longitude, validCoordinates])

  const temperature = current?.temperature_2m
  const feelsLike = current?.apparent_temperature
  const windSpeed = current?.wind_speed_10m
  const humidity = current?.relative_humidity_2m

  const formatValue = (value, suffix = '') => {
    if (value === null || value === undefined || value === '') return '--'
    const number = Number(value)
    return Number.isFinite(number) ? `${Math.round(number)}${suffix}` : '--'
  }

  const placeName = location?.name || 'Lokasi Anda'
  const placeAddress = [
    location?.admin1,
    location?.country
  ].filter(Boolean).join(', ') || 'Wilayah tidak tersedia'

  const googleMapsUrl = validCoordinates
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : 'https://www.google.com/maps'

  if (!validCoordinates) {
    return (
      <div className="map-page map-page-real">
        <section className="map-heading">
          <div>
            <div className="map-eyebrow">LIVE WEATHER LOCATION</div>
            <h2>🗺️ Peta Cuaca</h2>
            <p>Jelajahi lokasi dan informasi cuaca di sekitarmu.</p>
          </div>
        </section>

        <div className="map-empty glass">
          <span>📍</span>
          <h3>Koordinat tidak ditemukan</h3>
          <p>
            Aktifkan GPS atau cari nama kota di halaman Beranda
            untuk menampilkan peta lokasi cuaca.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="map-page map-page-real">
      <section className="map-heading">
        <div>
          <div className="map-eyebrow">LIVE WEATHER LOCATION</div>
          <h2>🗺️ Peta Cuaca</h2>
          <p>Jelajahi lokasi aktif dan lihat kondisi cuaca saat ini.</p>
        </div>

        <div className="map-source">
          <span className="map-live-dot" />
          Lokasi aktif
        </div>
      </section>

      <div className="real-map-layout">
        <section className="real-map-container">
          <div className="map-live-label">
            <span className="map-live-dot" />
            PETA LOKASI
          </div>

          <div className="map-coordinate-label">
            {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </div>

          <div className="map-weather-layer-hint">
            <span>☁️ Awan</span>
            <span>🌧️ Radar hujan</span>
          </div>

          <button
            type="button"
            className="map-recenter-button"
            onClick={() => setRecenterKey(value => value + 1)}
            aria-label="Kembali ke lokasi aktif"
            title="Kembali ke lokasi aktif"
          >
            <span aria-hidden="true">◎</span>
            <span className="map-recenter-text">Lokasi saya</span>
          </button>

          <MapContainer
            key="weather-map"
            center={center}
            zoom={12}
            scrollWheelZoom
            zoomControl
            className="weather-leaflet-map"
          >
            <MapViewUpdater center={center} recenterKey={recenterKey} />

            <LayersControl position="topright">
              <BaseLayer checked name="Peta Jalan">
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  maxZoom={19}
                />
              </BaseLayer>

              <BaseLayer name="Satelit">
                <TileLayer
                  attribution='Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics'
                  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                  maxZoom={19}
                />
              </BaseLayer>

              <BaseLayer name="Terrain">
                <TileLayer
                  attribution='Map data: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> contributors'
                  url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
                  maxZoom={17}
                />
              </BaseLayer>

              <WeatherOverlays />
            </LayersControl>

            <Marker position={center} icon={locationIcon}>
              <Popup>
                <div className="map-popup">
                  <strong>{placeName}</strong>
                  <p>{placeAddress}</p>
                  <small>{latitude.toFixed(5)}, {longitude.toFixed(5)}</small>
                  <p>Suhu: {formatValue(temperature, degree)}</p>
                </div>
              </Popup>
            </Marker>
          </MapContainer>
        </section>

        <aside className="map-weather-panel">
          <div className="map-panel-heading">
            <span>📍</span>
            <div>
              <h3>Detail Lokasi</h3>
              <p>Informasi titik cuaca aktif</p>
            </div>
          </div>

          <div className="map-place-info">
            <span>LOKASI TERPILIH</span>
            <h2>{placeName}</h2>
            <p>{placeAddress}</p>
          </div>

          <div className="map-weather-stat">
            <span><i>🌡️</i> Suhu sekarang</span>
            <strong>{formatValue(temperature, degree)}</strong>
          </div>

          <div className="map-weather-stat">
            <span><i>🌡️</i> Terasa seperti</span>
            <strong>{formatValue(feelsLike, degree)}</strong>
          </div>

          <div className="map-weather-stat">
            <span><i>💧</i> Kelembapan</span>
            <strong>{formatValue(humidity, '%')}</strong>
          </div>

          <div className="map-weather-stat">
            <span><i>💨</i> Kecepatan angin</span>
            <strong>{formatValue(windSpeed, ' km/j')}</strong>
          </div>

          <div className="map-weather-stat">
            <span><i>🌐</i> Latitude</span>
            <strong>{latitude.toFixed(5)}</strong>
          </div>

          <div className="map-weather-stat">
            <span><i>🌐</i> Longitude</span>
            <strong>{longitude.toFixed(5)}</strong>
          </div>

          <div className="map-panel-footer">
            <span>●</span>
            Titik peta mengikuti lokasi cuaca yang sedang dipilih.
          </div>

          <a
            className="map-open-link"
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Buka di Google Maps ↗
          </a>
        </aside>
      </div>
    </div>
  )
}
