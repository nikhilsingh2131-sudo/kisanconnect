import { Link } from 'react-router-dom'
import { CloudSun, Droplets, Handshake, IndianRupee, Package, PlusCircle, Store, TrendingUp, Users, Wind, ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { api } from '../api'
import { fetchWeather, weatherLabel } from '../geo'
import { Badge, CropImg, Empty, ErrorBox, Spinner, Stat, money, statusTone, useAsync } from '../components.jsx'

function LivePrices({ user }) {
  const { data, loading, error } = useAsync(() => api.prices({ state: user.state, district: user.district }), [user.state, user.district])
  const rows = (data?.rows || []).slice(0, 8)
  return (
    <div className="card p-5 lg:col-span-2">
      <div className="mb-3 flex items-center justify-between"><h3 className="font-extrabold text-forest">Live mandi prices {data && `· ${data.scope === 'district' ? user.district : user.state}`}</h3><Link to="/app/mandi" className="text-sm font-bold text-forest">All prices</Link></div>
      {loading ? <Spinner /> : error ? <ErrorBox message={error} /> : rows.length === 0 ? <p className="text-sm text-slate-500">No mandi has reported prices for your area today.</p> : (
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-xs uppercase text-slate-400"><tr><th className="py-2">Commodity</th><th>Mandi</th><th>Modal ₹/qtl</th><th>Change</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-slate-100"><td className="py-2 font-bold">{r.commodity}</td><td className="text-slate-500">{r.market}</td><td className="font-bold text-forest">{money(r.modalPrice)}</td>
            <td className={r.change == null ? 'text-slate-300' : r.change >= 0 ? 'text-forest-600' : 'text-red-600'}>{r.change == null ? '–' : <>{r.change >= 0 ? <ArrowUpRight size={14} className="inline" /> : <ArrowDownRight size={14} className="inline" />}{Math.abs(r.change)}</>}</td></tr>)}</tbody></table></div>)}
      {data && <p className="mt-3 text-xs text-slate-400">Source: {data.source}. Updated {new Date(data.fetchedAt).toLocaleTimeString()}.</p>}
    </div>)
}
function Weather({ user }) {
  const { data, loading, error } = useAsync(() => fetchWeather(user.lat, user.lng), [user.lat, user.lng])
  return (
    <div className="card bg-gradient-to-br from-sky-50 to-white p-5">
      <h3 className="mb-3 font-extrabold text-forest">Weather · {user.district || 'your location'}</h3>
      {loading ? <Spinner /> : error || !data ? <ErrorBox message={error || 'Weather unavailable'} /> : <>
        <div className="flex items-center gap-4"><CloudSun size={52} className="text-amber-500" /><div><div className="text-4xl font-extrabold">{Math.round(data.current.temperature_2m)}°C</div><div className="text-sm text-slate-500">{weatherLabel(data.current.weather_code)}</div></div></div>
        <div className="mt-4 flex gap-5 text-sm text-slate-600"><span className="flex items-center gap-1"><Droplets size={14} />{data.current.relative_humidity_2m}%</span><span className="flex items-center gap-1"><Wind size={14} />{Math.round(data.current.wind_speed_10m)} km/h</span></div>
        <div className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">{data.daily.time.map((d, i) => <div key={d} className="flex justify-between"><span>{new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</span><span>{Math.round(data.daily.temperature_2m_min[i])}° / {Math.round(data.daily.temperature_2m_max[i])}°</span><span>Rain {data.daily.precipitation_probability_max[i] ?? 0}%</span></div>)}</div></>}
      <p className="mt-3 text-[11px] text-slate-400">Weather data: Open-Meteo</p>
    </div>)
}

export default function Dashboard() {
  const { user } = useAuth()
  const farmer = user.role === 'FARMER', admin = user.role === 'ADMIN'
  const listings = useAsync(() => (admin ? Promise.resolve([]) : farmer ? api.myListings() : api.listings({ radiusKm: 100 })), [user.role])
  const offers = useAsync(() => api.offers(), [])
  const stats = useAsync(() => (admin ? api.adminStats() : Promise.resolve(null)), [user.role])
  if (listings.loading || offers.loading) return <Spinner />
  const L = listings.data || [], O = offers.data || [], pending = O.filter((o) => o.status === 'PENDING')
  const cards = admin && stats.data
    ? [[Users, 'Users', stats.data.users], [Package, 'Listings', stats.data.listings], [Handshake, 'Offers', stats.data.offers], [TrendingUp, 'Pending offers', stats.data.pendingOffers]]
    : farmer ? [[Package, 'My listings', L.length], [Handshake, 'Offers received', O.length], [TrendingUp, 'Pending', pending.length], [IndianRupee, 'Accepted', O.filter((o) => o.status === 'ACCEPTED').length]]
      : [[Store, 'Listings within 100 km', L.length], [Handshake, 'Offers sent', O.length], [TrendingUp, 'Pending', pending.length], [IndianRupee, 'Accepted', O.filter((o) => o.status === 'ACCEPTED').length]]
  const actions = farmer ? [['/app/listings/new', PlusCircle, 'Add listing'], ['/app/people', Users, 'Find buyers'], ['/app/mandi', TrendingUp, 'Mandi prices']] : [['/app/marketplace', Store, 'Browse crops'], ['/app/people', Users, 'Find farmers'], ['/app/offers', Handshake, 'My offers']]
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-forest to-forest-700 p-6 text-white animate-rise">
        <div><h1 className="text-2xl font-extrabold sm:text-3xl">Namaste, {user.name.split(' ')[0]} 🙏</h1><p className="text-sm text-green-100">Here is what is happening around you today.</p></div>
        {!admin && <div className="flex flex-wrap gap-2">{actions.map(([to, I, t]) => <Link key={t} to={to} className="btn bg-white/15 text-white hover:bg-white/25"><I size={16} />{t}</Link>)}</div>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([I, l, v]) => <Stat key={l} icon={I} label={l} value={v} />)}</div>
      {!admin && <div className="grid gap-6 lg:grid-cols-3"><LivePrices user={user} /><Weather user={user} /></div>}
      {!admin && <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2"><div className="mb-3 flex justify-between"><h3 className="font-extrabold text-forest">{farmer ? 'My recent listings' : 'Crops near you'}</h3><Link to="/app/marketplace" className="text-sm font-bold text-forest">View all</Link></div>
          {L.length === 0 ? <Empty>{farmer ? 'You have not listed any crop yet.' : 'No crops listed within 100 km yet.'}</Empty> : <div className="grid gap-3 sm:grid-cols-2">{L.slice(0, 4).map((l) => <Link key={l.id} to={'/app/listings/' + l.id} className="flex gap-3 rounded-xl bg-cream p-2 transition hover:shadow-card"><CropImg src={l.imageUrl} name={l.crop.name} className="h-16 w-16 rounded-lg" /><div className="text-sm"><div className="font-bold">{l.crop.name}</div><div className="text-slate-500">{l.quantity} qtl · {l.distanceKm != null ? l.distanceKm + ' km' : l.district}</div><div className="font-bold text-forest">{money(l.expectedPrice)}</div></div></Link>)}</div>}</div>
        <div className="card p-5"><h3 className="mb-3 font-extrabold text-forest">Pending offers</h3>
          {pending.length === 0 ? <p className="text-sm text-slate-500">Nothing pending.</p> : pending.slice(0, 4).map((o) => <div key={o.id} className="mb-2 flex items-center justify-between rounded-xl bg-cream p-3 text-sm"><div><div className="font-bold">{o.listing.crop.name}</div><div className="text-xs text-slate-500">{money(o.price)}/qtl · {o.quantity} qtl</div></div><Badge tone={statusTone(o.status)}>{o.status}</Badge></div>)}
          <Link to="/app/offers" className="text-sm font-bold text-forest">Manage offers →</Link></div>
      </div>}
    </div>)
}
