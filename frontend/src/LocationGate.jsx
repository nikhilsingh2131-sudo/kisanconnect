import { useState } from 'react'
import { MapPin, Sprout } from 'lucide-react'
import { useAuth } from './auth.jsx'
import { api } from './api'
import { detectLocation, STATES } from './geo'
import { ErrorBox } from './components.jsx'

/** Full-screen step shown until the user has shared a location. Everything else in the app depends on it. */
export default function LocationGate() {
  const { setMe, logout } = useAuth()
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [manual, setManual] = useState(false)
  const [f, setF] = useState({ state: 'Rajasthan', district: '' })
  const detect = async () => { setBusy(true); setErr(''); try { setMe(await detectLocation()) } catch (e) { setErr(e.message); setManual(true) } finally { setBusy(false) } }
  const saveManual = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    try {
      const g = await api.searchPlace(f.state, f.district.trim())
      setMe(await api.saveLocation({ lat: g.lat, lng: g.lng, state: f.state, district: f.district.trim(), village: '' }))
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-cream p-4">
      <div className="card w-full max-w-md p-7 animate-rise">
        <div className="mb-4 flex items-center gap-2 text-forest"><Sprout /><span className="font-display text-xl font-extrabold">KisanConnect</span></div>
        <div className="mb-3 inline-flex rounded-2xl bg-forest-100 p-3 text-forest"><MapPin size={28} /></div>
        <h1 className="text-2xl font-extrabold text-forest">Where are you?</h1>
        <p className="mt-1 text-sm text-slate-600">We use your location to show mandi prices, weather, crops and buyers near you. You can change it later in Profile.</p>
        <button className="btn btn-primary mt-5 w-full py-3" onClick={detect} disabled={busy}><MapPin size={16} />{busy && !manual ? 'Detecting…' : 'Allow location access'}</button>
        <div className="mt-3"><ErrorBox message={err} /></div>
        {!manual ? <button className="mt-4 w-full text-center text-sm font-semibold text-forest underline" onClick={() => setManual(true)}>Enter my place manually</button> : (
          <form onSubmit={saveManual} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
            <div><label className="label">State</label><select className="input" value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
            <div><label className="label">District</label><input className="input" required value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} placeholder="e.g. Jaipur" /></div>
            <button className="btn btn-ghost w-full" disabled={busy}>{busy ? 'Finding…' : 'Use this place'}</button>
          </form>)}
        <button className="mt-5 text-xs text-slate-400 underline" onClick={logout}>Log out</button>
      </div>
    </div>)
}
