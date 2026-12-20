import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { api } from '../api'
import { ContactReveal, CropImg, Empty, ErrorBox, PageHeader, PersonCard, Spinner, money, useAsync } from '../components.jsx'

export function People() {
  const { user } = useAuth()
  const role = user.role === 'FARMER' ? 'BUYER' : 'FARMER'
  const [q, setQ] = useState(''), [radius, setRadius] = useState('')
  const { data, loading, error } = useAsync(() => api.people({ role, search: q, radiusKm: radius }), [role, q, radius])
  return (
    <div>
      <PageHeader title={role === 'BUYER' ? 'Find Buyers' : 'Find Farmers'} subtitle="People nearest first. Open a profile to see full details and contact them." />
      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2"><Search size={16} className="absolute left-3 top-3.5 text-slate-400" /><input className="input pl-9" placeholder={role === 'BUYER' ? 'Search name, business, district…' : 'Search name, crop, district…'} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input" value={radius} onChange={(e) => setRadius(e.target.value)}>{[['', 'Anywhere in India'], ['25', 'Within 25 km'], ['50', 'Within 50 km'], ['100', 'Within 100 km'], ['250', 'Within 250 km']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      </div>
      <ErrorBox message={error} />
      {loading ? <Spinner /> : (data || []).length === 0 ? <Empty>No {role === 'BUYER' ? 'buyers' : 'farmers'} found yet. Try a larger distance.</Empty> : <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.map((p) => <PersonCard key={p.id} p={p} />)}</div>}
    </div>)
}
export function PersonDetail() {
  const { id } = useParams(), { user } = useAuth()
  const person = useAsync(() => api.person(id), [id])
  const listings = useAsync(() => (person.data?.role === 'FARMER' ? api.listings({ farmerId: id }) : Promise.resolve([])), [person.data?.role, id])
  if (person.loading) return <Spinner />
  if (person.error || !person.data) return <ErrorBox message={person.error || 'Person not found'} />
  const p = person.data, me = p.id === user.id
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-1">
        <PersonCard p={p} />
        {!me && <div className="card p-5"><h3 className="mb-2 font-extrabold text-forest">Contact {p.name.split(' ')[0]}</h3><ContactReveal userId={p.id} /></div>}
      </div>
      <div className="lg:col-span-2">
        {p.role === 'FARMER' ? <><h2 className="mb-3 text-lg font-extrabold text-forest">Active listings</h2>
          {listings.loading ? <Spinner /> : (listings.data || []).length === 0 ? <Empty>No active listings.</Empty> : <div className="grid gap-3 sm:grid-cols-2">{listings.data.map((l) => <Link key={l.id} to={'/app/listings/' + l.id} className="card flex gap-3 p-3 transition hover:-translate-y-0.5"><CropImg src={l.imageUrl} name={l.crop.name} className="h-20 w-20 rounded-lg" /><div className="text-sm"><div className="font-bold">{l.crop.name}</div><div className="text-slate-500">{l.quantity} qtl</div><div className="font-bold text-forest">{money(l.expectedPrice)}/qtl</div></div></Link>)}</div>}</>
          : <div className="card p-6 text-sm text-slate-600">Buyers send offers on farmers’ listings. After an offer is accepted, both sides can contact each other.</div>}
      </div>
    </div>)
}
