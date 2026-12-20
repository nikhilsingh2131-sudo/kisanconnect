import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowDownRight, ArrowUpRight, Info } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { api } from '../api'
import { STATES } from '../geo'
import { Empty, ErrorBox, PageHeader, Spinner, money, useAsync } from '../components.jsx'

const Source = ({ data }) => data ? <p className="mb-4 flex items-center gap-2 text-xs text-slate-500"><Info size={14} className="text-forest" />Source: {data.source}. Updated {new Date(data.fetchedAt).toLocaleString()}. Prices are ₹ per quintal and indicative; confirm with the mandi before you trade.</p> : null
const Change = ({ v }) => v == null ? <span className="text-slate-300">–</span> : <span className={'font-semibold ' + (v >= 0 ? 'text-forest-600' : 'text-red-600')}>{v >= 0 ? <ArrowUpRight size={14} className="inline" /> : <ArrowDownRight size={14} className="inline" />}{Math.abs(v)}</span>

export function Mandi() {
  const { user } = useAuth()
  const [state, setState] = useState(user.state || 'Rajasthan'), [district, setDistrict] = useState(user.district || ''), [dInput, setDInput] = useState(user.district || '')
  const [commodity, setCommodity] = useState(''), [q, setQ] = useState(''), [sel, setSel] = useState(null)
  const res = useAsync(() => api.prices({ state, district }), [state, district])
  const hist = useAsync(() => (sel ? api.history({ state, market: sel.market, commodity: sel.commodity, variety: sel.variety }) : Promise.resolve([])), [sel])
  const all = res.data?.rows || []
  const commodities = [...new Set(all.map((r) => r.commodity))].sort()
  const rows = all.filter((r) => (!commodity || r.commodity === commodity) && (!q || (r.market + r.district).toLowerCase().includes(q.toLowerCase())))
  const h = hist.data || []
  const p = h.map((x) => x.modalPrice), last = p[p.length - 1], first = p[0]
  return (
    <div>
      <PageHeader title="Live Mandi Prices" subtitle="Today’s prices reported by mandis. Click a row for its price history." />
      <form className="card mb-5 grid gap-3 p-4 sm:grid-cols-5" onSubmit={(e) => { e.preventDefault(); setDistrict(dInput.trim()); setSel(null) }}>
        <select className="input" value={state} onChange={(e) => { setState(e.target.value); setSel(null) }}>{STATES.map((s) => <option key={s}>{s}</option>)}</select>
        <input className="input" placeholder="District (empty = whole state)" value={dInput} onChange={(e) => setDInput(e.target.value)} />
        <select className="input" value={commodity} onChange={(e) => setCommodity(e.target.value)}><option value="">All commodities</option>{commodities.map((c) => <option key={c}>{c}</option>)}</select>
        <input className="input" placeholder="Search mandi…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-primary">Show prices</button>
      </form>
      <ErrorBox message={res.error} />
      {res.data && res.data.scope === 'state' && district && <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">No mandi in “{district}” has reported prices today, so the whole state of {state} is shown.</p>}
      <Source data={res.data} />
      {sel && <div className="card mb-5 p-5"><div className="mb-2 flex justify-between"><h3 className="font-extrabold text-forest">{sel.commodity}{sel.variety ? ` (${sel.variety})` : ''} · {sel.market}</h3><button className="text-xs font-bold text-slate-400" onClick={() => setSel(null)}>Close</button></div>
        {hist.loading ? <Spinner /> : h.length < 2 ? <p className="text-sm text-slate-600">KisanConnect saves each day’s price the first time it sees it, so the chart grows daily. {h.length} day recorded so far; the chart appears from the second day.</p> : <>
          <div className="mb-3 grid grid-cols-3 gap-3 text-center text-sm">{[['Latest', money(last)], ['Since ' + String(h[0].date).slice(5), (((last - first) / first) * 100).toFixed(1) + '%'], ['Range', money(Math.min(...p)) + ' – ' + money(Math.max(...p))]].map(([a, b]) => <div key={a} className="rounded-xl bg-cream p-3"><div className="text-xs font-bold uppercase text-slate-400">{a}</div><div className="font-extrabold">{b}</div></div>)}</div>
          <div className="h-64"><ResponsiveContainer><LineChart data={h}><CartesianGrid strokeDasharray="3 3" stroke="#eee" /><XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} fontSize={11} /><YAxis domain={['auto', 'auto']} fontSize={11} width={52} /><Tooltip formatter={(v) => money(v)} /><Legend /><Line dataKey="maxPrice" name="Max" stroke="#B45309" dot={false} /><Line dataKey="modalPrice" name="Modal" stroke="#14532D" strokeWidth={2.5} dot={false} /><Line dataKey="minPrice" name="Min" stroke="#22c55e" dot={false} /></LineChart></ResponsiveContainer></div>
          <p className="mt-2 text-xs text-slate-400">This shows past prices only. It is not a forecast.</p></>}
      </div>}
      {res.loading ? <Spinner /> : rows.length === 0 ? <Empty>No prices found for these filters.</Empty> :
        <div className="card overflow-x-auto"><table className="w-full text-sm"><thead className="bg-forest-50 text-left text-xs uppercase text-slate-500"><tr>{['Commodity', 'Variety', 'Mandi', 'District', 'Min', 'Modal', 'Max', 'Change', 'Date'].map((x) => <th key={x} className="px-4 py-3">{x}</th>)}</tr></thead>
          <tbody>{rows.slice(0, 400).map((r, i) => <tr key={i} onClick={() => setSel(r)} className="cursor-pointer border-t border-slate-100 hover:bg-cream"><td className="px-4 py-3 font-bold">{r.commodity}</td><td className="px-4 py-3 text-slate-500">{r.variety || '–'}</td><td className="px-4 py-3">{r.market}</td><td className="px-4 py-3 text-slate-500">{r.district}</td><td className="px-4 py-3">{money(r.minPrice)}</td><td className="px-4 py-3 font-bold text-forest">{money(r.modalPrice)}</td><td className="px-4 py-3">{money(r.maxPrice)}</td><td className="px-4 py-3"><Change v={r.change} /></td><td className="px-4 py-3 text-slate-400">{String(r.date).slice(0, 10)}</td></tr>)}</tbody></table>
          {rows.length > 400 && <p className="p-3 text-center text-xs text-slate-400">Showing the first 400 rows. Use the filters to narrow down.</p>}</div>}
    </div>)
}
export function Compare() {
  const { user } = useAuth()
  const res = useAsync(() => api.prices({ state: user.state }), [user.state])
  const [crop, setCrop] = useState('')
  const all = res.data?.rows || []
  const counts = all.reduce((m, r) => ({ ...m, [r.commodity]: (m[r.commodity] || 0) + 1 }), {})
  const names = Object.keys(counts).sort()
  const active = crop || (names.length ? names.reduce((a, b) => (counts[b] > counts[a] ? b : a)) : '')
  const byMarket = {}
  all.filter((r) => r.commodity === active).forEach((r) => { (byMarket[r.market] ||= []).push(r) })
  const rows = Object.entries(byMarket).map(([name, v]) => ({ name, district: v[0].district, Modal: Math.round(v.reduce((s, x) => s + x.modalPrice, 0) / v.length), Min: Math.min(...v.map((x) => x.minPrice ?? x.modalPrice)), Max: Math.max(...v.map((x) => x.maxPrice ?? x.modalPrice)) })).sort((a, b) => b.Modal - a.Modal)
  const chart = rows.slice(0, 15)
  return (
    <div>
      <PageHeader title="Compare Mandis" subtitle={`Today’s price of one commodity across mandis in ${user.state || 'your state'}.`} />
      <ErrorBox message={res.error} />
      <Source data={res.data} />
      {res.loading ? <Spinner /> : names.length === 0 ? <Empty>No mandi has reported prices in your state today.</Empty> : <>
        <div className="card mb-5 p-4"><select className="input max-w-xs" value={active} onChange={(e) => setCrop(e.target.value)}>{names.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div className="card mb-5 p-5"><div className="h-80"><ResponsiveContainer><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" stroke="#eee" /><XAxis dataKey="name" fontSize={10} interval={0} angle={-30} textAnchor="end" height={70} /><YAxis domain={['auto', 'auto']} fontSize={11} width={52} /><Tooltip formatter={(v) => money(v)} /><Legend verticalAlign="top" /><Bar dataKey="Min" fill="#bbf7d0" radius={[6, 6, 0, 0]} /><Bar dataKey="Modal" fill="#14532D" radius={[6, 6, 0, 0]} /><Bar dataKey="Max" fill="#B45309" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div></div>
        {rows[0] && <div className="card p-4 text-sm">Highest modal price for <b>{active}</b> today: <b className="text-forest">{rows[0].name} ({rows[0].district})</b> at {money(rows[0].Modal)}/qtl. Transport cost, quality and fees change what you actually earn.</div>}</>}
    </div>)
}
