import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { MapPin, Pencil, PlusCircle, Search, Trash2, Send } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { api } from '../api'
import { Badge, ContactReveal, CropImg, Empty, ErrorBox, PageHeader, PersonCard, Spinner, money, placeText, statusTone, useAsync } from '../components.jsx'

function ListingCard({ l, actions }) {
  return (
    <div className="card group overflow-hidden transition hover:-translate-y-1 animate-rise">
      <Link to={'/app/listings/' + l.id}><div className="relative"><CropImg src={l.imageUrl} name={l.crop.name} className="h-44 w-full" /><span className="absolute left-3 top-3"><Badge tone="green">{l.crop.category}</Badge></span>{l.distanceKm != null && <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-forest">{l.distanceKm} km</span>}</div></Link>
      <div className="p-4"><div className="flex items-start justify-between"><h3 className="text-lg font-extrabold">{l.crop.name}</h3><div className="text-right font-extrabold text-forest">{money(l.expectedPrice)}<div className="text-[10px] font-semibold text-slate-400">PER QUINTAL</div></div></div>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin size={14} />{l.location} · {l.quantity} qtl</p>
        <p className="mt-1 text-xs text-slate-400">by {l.farmer?.name}</p>{actions}</div>
    </div>)
}
export function Marketplace() {
  const [q, setQ] = useState(''), [crop, setCrop] = useState(''), [radius, setRadius] = useState('100')
  const crops = useAsync(() => api.crops(), [])
  const { data, loading, error } = useAsync(() => api.listings({ search: q, crop, radiusKm: radius }), [q, crop, radius])
  return (
    <div>
      <PageHeader title="Crop Marketplace" subtitle="Crops listed by farmers, nearest first." />
      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2"><Search size={16} className="absolute left-3 top-3.5 text-slate-400" /><input className="input pl-9" placeholder="Search crop, place, farmer…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={crop} onChange={(e) => setCrop(e.target.value)}><option value="">All crops</option>{(crops.data || []).map((c) => <option key={c.id}>{c.name}</option>)}</select>
        <select className="input" value={radius} onChange={(e) => setRadius(e.target.value)}>{[['25', 'Within 25 km'], ['50', 'Within 50 km'], ['100', 'Within 100 km'], ['250', 'Within 250 km'], ['', 'Anywhere in India']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      </div>
      <ErrorBox message={error} />
      {loading ? <Spinner /> : (data || []).length === 0 ? <Empty>No crops found. Try a larger distance.</Empty> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.map((l) => <ListingCard key={l.id} l={l} />)}</div>}
    </div>)
}
export function MyListings() {
  const { data, loading, reload } = useAsync(() => api.myListings(), [])
  const del = async (id) => { if (confirm('Delete this listing?')) { await api.deleteListing(id); reload() } }
  return (
    <div>
      <PageHeader title="My Listings" subtitle="Edit or remove your crop listings." action={<Link to="/app/listings/new" className="btn btn-primary"><PlusCircle size={16} />Add listing</Link>} />
      {loading ? <Spinner /> : (data || []).length === 0 ? <Empty>You have no listings yet.</Empty> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.map((l) => <ListingCard key={l.id} l={l} actions={<div className="mt-3 flex gap-2"><Link to={`/app/listings/${l.id}/edit`} className="btn btn-ghost flex-1"><Pencil size={14} />Edit</Link><button onClick={() => del(l.id)} className="btn btn-danger flex-1"><Trash2 size={14} />Delete</button></div>} />)}</div>}
    </div>)
}
export function ListingForm() {
  const { id } = useParams(), nav = useNavigate(), { user } = useAuth()
  const crops = useAsync(() => api.crops(), [])
  const existing = useAsync(() => (id ? api.listing(id) : Promise.resolve(null)), [id])
  const prices = useAsync(() => api.prices({ state: user.state, district: user.district }).catch(() => null), [])
  const [f, setF] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  if (crops.loading || existing.loading) return <Spinner />
  const form = f || (existing.data ? { cropId: existing.data.crop.id, quantity: existing.data.quantity, expectedPrice: existing.data.expectedPrice, description: existing.data.description || '' } : { cropId: crops.data[0].id, quantity: '', expectedPrice: '', description: '' })
  const set = (k) => (e) => setF({ ...form, [k]: e.target.value })
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await api.saveListing({ ...form, cropId: +form.cropId, quantity: +form.quantity, expectedPrice: +form.expectedPrice }, id); nav('/app/my-listings') } catch (x) { setErr(x.message) } finally { setBusy(false) } }
  const sel = crops.data.find((c) => c.id === +form.cropId)
  let hint = null
  if (sel?.keyword && prices.data?.rows) {
    const re = new RegExp(sel.keyword, 'i')
    const m = prices.data.rows.filter((r) => re.test(r.commodity)).map((r) => r.modalPrice).sort((a, b) => a - b)
    if (m.length) hint = { median: m[Math.floor(m.length / 2)], n: m.length, scope: prices.data.scope === 'district' ? user.district : user.state }
  }
  return (
    <div>
      <PageHeader title={id ? 'Edit listing' : 'Add crop listing'} subtitle="Describe your crop honestly. Buyers will send offers." />
      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-3">
        <div className="card space-y-4 p-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Crop</label><select className="input" value={form.cropId} onChange={set('cropId')}>{crops.data.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
            <div><label className="label">Listing location</label><div className="input bg-slate-50 text-slate-600">{placeText(user) || 'Set in Profile'}</div></div>
            <div><label className="label">Quantity (quintal)</label><input className="input" type="number" min="1" required value={form.quantity} onChange={set('quantity')} /></div>
            <div><label className="label">Expected price (₹/quintal)</label><input className="input" type="number" min="1" required value={form.expectedPrice} onChange={set('expectedPrice')} />
              {hint && <p className="mt-1 text-xs text-forest">Today’s mandi modal price in {hint.scope}: <b>{money(hint.median)}/qtl</b> ({hint.n} mandi report{hint.n > 1 ? 's' : ''})</p>}</div>
          </div>
          <div><label className="label">Description</label><textarea className="input min-h-28" value={form.description} onChange={set('description')} placeholder="Variety, quality, moisture, pickup details…" /></div>
          <ErrorBox message={err} />
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : id ? 'Save changes' : 'Publish listing'}</button>
        </div>
        <div className="card overflow-hidden"><CropImg src={sel?.imageUrl} name={sel?.name} className="h-48 w-full" /><div className="p-4 text-sm text-slate-500">Buyers within your district are notified when you publish.</div></div>
      </form>
    </div>)
}
export function ListingDetails() {
  const { id } = useParams(), { user } = useAuth()
  const { data: l, loading, error } = useAsync(() => api.listing(id), [id])
  const [o, setO] = useState({ price: '', quantity: '', message: '' }), [msg, setMsg] = useState(''), [err, setErr] = useState('')
  if (loading) return <Spinner />
  if (error || !l) return <ErrorBox message={error || 'Listing not found'} />
  const mine = user.role === 'FARMER' && l.farmer.id === user.id
  const send = async (e) => { e.preventDefault(); setErr(''); setMsg(''); try { await api.sendOffer({ price: +o.price, quantity: +o.quantity, message: o.message, listingId: l.id }); setMsg('Offer sent! Track it under Offers.'); setO({ price: '', quantity: '', message: '' }) } catch (x) { setErr(x.message) } }
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        <div className="card overflow-hidden"><CropImg src={l.imageUrl} name={l.crop.name} className="h-72 w-full" />
          <div className="p-6"><div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-3xl font-extrabold text-forest">{l.crop.name}</h1><Badge tone={statusTone(l.status)}>{l.status}</Badge></div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">{[['Price', money(l.expectedPrice) + '/qtl'], ['Quantity', l.quantity + ' qtl'], ['Distance', l.distanceKm != null ? l.distanceKm + ' km' : l.district]].map(([a, b]) => <div key={a} className="rounded-xl bg-cream p-3"><div className="text-xs font-bold uppercase text-slate-400">{a}</div><div className="font-extrabold">{b}</div></div>)}</div>
            <p className="mt-4 flex items-center gap-1 text-sm text-slate-500"><MapPin size={14} />{l.location}{l.lat != null && <a className="ml-2 font-bold text-forest underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${l.lat},${l.lng}`}>Open area in Maps</a>}</p>
            <p className="mt-3 text-slate-600">{l.description || 'No description provided.'}</p><p className="mt-3 text-sm text-slate-400">Listed on {String(l.createdAt).slice(0, 10)}</p></div></div>
        <div><h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-500">About the farmer</h2><PersonCard p={l.farmer}>{!mine && <div className="w-full"><ContactReveal userId={l.farmer.id} /></div>}</PersonCard></div>
      </div>
      <div className="card h-fit p-6 lg:col-span-2">
        {user.role === 'BUYER' ? (<form onSubmit={send} className="space-y-3"><h3 className="text-lg font-extrabold text-forest">Make an offer</h3>
          <div><label className="label">Your price (₹/quintal)</label><input className="input" type="number" required min="1" value={o.price} onChange={(e) => setO({ ...o, price: e.target.value })} /></div>
          <div><label className="label">Quantity (quintal)</label><input className="input" type="number" required min="1" max={l.quantity} value={o.quantity} onChange={(e) => setO({ ...o, quantity: e.target.value })} /></div>
          <div><label className="label">Message</label><textarea className="input" value={o.message} onChange={(e) => setO({ ...o, message: e.target.value })} /></div>
          <ErrorBox message={err} />{msg && <div className="rounded-xl bg-forest-50 p-3 text-sm text-forest">{msg}</div>}
          <button className="btn btn-primary w-full"><Send size={16} />Send offer</button></form>)
          : <div><h3 className="text-lg font-extrabold text-forest">Listing info</h3><p className="mt-2 text-sm text-slate-500">Only buyers can send offers.{mine && ' This is your listing.'}</p>{mine && <Link to={`/app/listings/${l.id}/edit`} className="btn btn-ghost mt-3"><Pencil size={14} />Edit</Link>}</div>}
      </div>
    </div>)
}
