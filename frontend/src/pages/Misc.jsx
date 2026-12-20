import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, MapPin, Save, ShieldAlert } from 'lucide-react'
import { Package, Handshake, Users } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { api } from '../api'
import { detectLocation } from '../geo'
import { Badge, ErrorBox, PageHeader, Spinner, Stat, placeText, useAsync } from '../components.jsx'

export function Schemes() {
  const { data, loading, error } = useAsync(() => api.schemes(), [])
  return (
    <div>
      <PageHeader title="Government Schemes" subtitle="Useful central schemes for farmers." />
      <div className="mb-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><ShieldAlert size={18} className="mt-0.5 shrink-0" />Summaries are short and may change. Always confirm eligibility and amounts on the official website before applying.</div>
      <ErrorBox message={error} />
      {loading ? <Spinner /> : <div className="grid gap-5 md:grid-cols-2">{(data || []).map((s) => (
        <div key={s.id} className="card p-6 animate-rise"><h3 className="mb-2 text-lg font-extrabold text-forest">{s.name}</h3>
          <p className="text-sm text-slate-600">{s.description}</p>
          <p className="mt-3 text-sm"><b>Eligibility:</b> {s.eligibility}</p><p className="mt-1 text-sm"><b>Benefits:</b> {s.benefits}</p>
          <a href={s.officialUrl} target="_blank" rel="noreferrer" className="btn btn-ghost mt-4">Official website <ExternalLink size={14} /></a></div>))}</div>}
    </div>)
}
export function Profile() {
  const { user, update, setMe } = useAuth()
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', village: user.village || '', landAcres: user.landAcres ?? '', primaryCrops: user.primaryCrops || '', businessName: user.businessName || '', buyerType: user.buyerType || '' })
  const [msg, setMsg] = useState(''), [err, setErr] = useState(''), [locBusy, setLocBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault(); setMsg(''); setErr('')
    try { await update({ ...f, landAcres: f.landAcres === '' ? null : +f.landAcres }); setMsg('Profile updated.') } catch (x) { setErr(x.message) }
  }
  const relocate = async () => { setLocBusy(true); setErr(''); setMsg(''); try { setMe(await detectLocation()); setMsg('Location updated.') } catch (x) { setErr(x.message) } finally { setLocBusy(false) } }
  return (
    <div><PageHeader title="My Profile" subtitle={user.email + ' · ' + user.role} />
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={submit} className="card space-y-4 p-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Name</label><input className="input" value={f.name} onChange={set('name')} required /></div>
            <div><label className="label">Mobile (optional)</label><input className="input" inputMode="numeric" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} /></div>
            <div><label className="label">Email</label><div className="input bg-slate-50 text-slate-600">{user.email}</div></div>
            <div><label className="label">Village / area</label><input className="input" value={f.village} onChange={set('village')} /></div>
            {user.role === 'FARMER' && <><div><label className="label">Land (acres)</label><input className="input" type="number" min="0" step="0.1" value={f.landAcres} onChange={set('landAcres')} /></div>
              <div className="sm:col-span-2"><label className="label">Crops you grow</label><input className="input" value={f.primaryCrops} onChange={set('primaryCrops')} placeholder="e.g. Wheat, Mustard, Bajra" /></div></>}
            {user.role === 'BUYER' && <><div><label className="label">Business name</label><input className="input" value={f.businessName} onChange={set('businessName')} /></div>
              <div><label className="label">Buyer type</label><select className="input" value={f.buyerType} onChange={set('buyerType')}><option value="">Select</option>{['Trader', 'Mill / Processor', 'Exporter', 'Retailer', 'Individual'].map((t) => <option key={t}>{t}</option>)}</select></div></>}
          </div>
          <ErrorBox message={err} />{msg && <div className="rounded-xl bg-forest-50 p-3 text-sm text-forest">{msg}</div>}
          <button className="btn btn-primary"><Save size={16} />Save</button>
        </form>
        <div className="card h-fit space-y-3 p-6"><h3 className="flex items-center gap-2 font-extrabold text-forest"><MapPin size={16} />My location</h3>
          <p className="text-sm text-slate-600">{placeText(user) || 'Not set'}</p>
          <button className="btn btn-ghost w-full" onClick={relocate} disabled={locBusy}>{locBusy ? 'Detecting…' : 'Update from my current location'}</button></div>
      </div>
    </div>)
}
export function Admin() {
  const stats = useAsync(() => api.adminStats(), []), users = useAsync(() => api.adminUsers(), [])
  return (
    <div><PageHeader title="Admin Dashboard" subtitle="Platform overview." />
      {stats.loading ? <Spinner /> : <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[[Users, 'Users', stats.data.users], [Package, 'Listings', stats.data.listings], [Handshake, 'Pending offers', stats.data.pendingOffers]].map(([I, l, v]) => <Stat key={l} icon={I} label={l} value={v} />)}</div>}
      <div className="card overflow-x-auto"><table className="w-full text-sm"><thead className="bg-forest-50 text-left text-xs uppercase text-slate-500"><tr>{['Name', 'Email', 'Phone', 'Role', 'Place'].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
        <tbody>{(users.data || []).map((u) => <tr key={u.id} className="border-t border-slate-100"><td className="px-4 py-3 font-bold">{u.name}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3">{u.phone || '–'}</td><td className="px-4 py-3"><Badge tone={u.role === 'ADMIN' ? 'red' : u.role === 'FARMER' ? 'green' : 'amber'}>{u.role}</Badge></td><td className="px-4 py-3">{[u.district, u.state].filter(Boolean).join(', ')}</td></tr>)}</tbody></table></div></div>)
}
