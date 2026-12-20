import { api } from './api'

export const getPosition = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) return reject(new Error('Your browser does not support location.'))
  navigator.geolocation.getCurrentPosition(
    (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
    (e) => reject(new Error(e.code === 1 ? 'Location permission was denied. Allow location in your browser settings, or enter your place manually.' : 'Could not get your location. Please try again or enter your place manually.')),
    { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 })
})

/** GPS -> place name -> saved on the server. Returns the updated user. */
export async function detectLocation() {
  const p = await getPosition()
  const place = await api.reverseGeo(p.lat, p.lng)
  return api.saveLocation({ lat: p.lat, lng: p.lng, state: place.state, district: place.district, village: place.village })
}

// Live weather: Open-Meteo (free, no API key)
export async function fetchWeather(lat, lng) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`
  const r = await fetch(u)
  if (!r.ok) throw new Error('Weather service is not responding right now.')
  return r.json()
}
export function weatherLabel(code) {
  if (code === 0) return 'Clear sky'
  if (code <= 2) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if (code === 45 || code === 48) return 'Fog'
  if (code >= 51 && code <= 57) return 'Drizzle'
  if (code >= 61 && code <= 67) return 'Rain'
  if (code >= 71 && code <= 77) return 'Snow'
  if (code >= 80 && code <= 82) return 'Rain showers'
  if (code >= 95) return 'Thunderstorm'
  return 'Cloudy'
}

export const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir', 'Chandigarh', 'Puducherry']
