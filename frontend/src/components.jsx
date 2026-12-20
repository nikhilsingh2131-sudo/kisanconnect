import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Mail, MapPin, MessageCircle, Phone, Sprout } from 'lucide-react'
import { api } from './api'

export const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
export function timeAgo(iso) {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'just now'
  if (s < 3600) return Math.floor(s / 60) + ' min ago'
  if (s < 86400) return Math.floor(s / 3600) + ' h ago'
  return Math.floor(s / 86400) + ' d ago'
}
export function useAsync(fn, deps = []) {
  const [data, setData] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState(null)
  const run = useCallback(() => { setLoading(true); setError(null); return fn().then(setData).catch((e) => setError(e.message)).finally(() => setLoading(false)) }, deps) // eslint-disable-line
  useEffect(() => { run() }, [run])
  return { data, loading, error, reload: run }
}
export function CropImg({ src, name = '', className = '' }) {
  const [bad, setBad] = useState(false)
  if (!src || bad) return <div className={'flex items-center justify-center bg-gradient-to-br from-forest-100 to-forest-500/40 ' + className}><Sprout className="text-forest" size={32} aria-label={name} /></div>
  return <img src={src} alt={name} loading="lazy" onError={() => setBad(true)} className={'object-cover ' + className} />
}
export const Spinner = () => <div className="flex justify-center p-10 text-forest"><Loader2 className="animate-spin" /></div>
export const ErrorBox = ({ message }) => message ? <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{message}</div> : null
export const Badge = ({ tone = 'green', children }) => {
  const t = { green: 'bg-forest-100 text-forest', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', slate: 'bg-slate-100 text-slate-600' }[tone]
  return <span className={'inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ' + t}>{children}</span>
}
export const statusTone = (s) => ({ PENDING: 'amber', ACCEPTED: 'green', REJECTED: 'red', ACTIVE: 'green' }[s] || 'slate')
export function PageHeader({ title, subtitle, action }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3 animate-rise"><div><h1 className="text-2xl font-extrabold text-forest sm:text-3xl">{title}</h1>{subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}</div>{action}</div>
}
export function Stat({ icon: Icon, label, value, hint, tone = 'bg-forest-100 text-forest' }) {
  return <div className="card flex items-center gap-4 p-5 animate-rise"><div className={'rounded-xl p-3 ' + tone}><Icon size={22} /></div><div><div className="text-2xl font-extrabold text-slate-900">{value}</div><div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>{hint && <div className="text-xs text-slate-400">{hint}</div>}</div></div>
}
export const Empty = ({ children }) => <div className="card p-10 text-center text-sm text-slate-500">{children}</div>
export const CHART_COLORS = ['#14532D', '#22c55e', '#B45309', '#0ea5e9', '#a855f7', '#ef4444']
export const placeText = (p) => [p.village, p.district, p.state].filter(Boolean).join(', ')

/** Asks the server for phone/email. The other person gets a notification. */
export function ContactReveal({ userId }) {
  const [c, setC] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const reveal = async () => { setBusy(true); setErr(''); try { setC(await api.contact(userId)) } catch (e) { setErr(e.message) } finally { setBusy(false) } }
  if (c) return (
    <div className="space-y-2 rounded-xl bg-forest-50 p-3 text-sm">
      <div className="font-bold">{c.name}</div>
      <div className="flex flex-wrap gap-2">
        {c.email && <a className="btn btn-primary" href={'mailto:' + c.email}><Mail size={14} />Email {c.email}</a>}
        {c.phone && <a className="btn btn-ghost" href={'tel:+91' + c.phone}><Phone size={14} />Call +91 {c.phone}</a>}
        {c.phone && <a className="btn btn-ghost" target="_blank" rel="noreferrer" href={'https://wa.me/91' + c.phone}><MessageCircle size={14} />WhatsApp</a>}
      </div>
      {!c.phone && <div className="text-xs text-slate-500">No phone number shared. Contact by email.</div>}
    </div>)
  return (
    <div className="space-y-2">
      <button className="btn btn-primary" onClick={reveal} disabled={busy}><Phone size={14} />{busy ? 'Please wait…' : 'Show contact details'}</button>
      <ErrorBox message={err} />
      <p className="text-[11px] text-slate-400">The other person is notified that you viewed their contact details.</p>
    </div>)
}

export function PersonCard({ p, children }) {
  const isFarmer = p.role === 'FARMER'
  return (
    <div className="card p-5 animate-rise">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-forest text-lg font-extrabold text-white">{p.name?.[0]?.toUpperCase()}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h3 className="truncate font-extrabold">{p.name}</h3><Badge tone={isFarmer ? 'green' : 'amber'}>{isFarmer ? 'Farmer' : 'Buyer'}</Badge></div>
          <p className="mt-1 flex items-center gap-1 text-sm text-slate-500"><MapPin size={14} />{placeText(p) || 'Location not set'}{p.distanceKm != null && ' · ' + p.distanceKm + ' km away'}</p>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {isFarmer ? <>
          <div className="rounded-lg bg-cream p-2"><dt className="text-[11px] font-bold uppercase text-slate-400">Land</dt><dd className="font-semibold">{p.landAcres ? p.landAcres + ' acres' : 'Not shared'}</dd></div>
          <div className="rounded-lg bg-cream p-2"><dt className="text-[11px] font-bold uppercase text-slate-400">Grows</dt><dd className="font-semibold">{p.primaryCrops || 'Not shared'}</dd></div>
        </> : <>
          <div className="rounded-lg bg-cream p-2"><dt className="text-[11px] font-bold uppercase text-slate-400">Business</dt><dd className="font-semibold">{p.businessName || 'Not shared'}</dd></div>
          <div className="rounded-lg bg-cream p-2"><dt className="text-[11px] font-bold uppercase text-slate-400">Buyer type</dt><dd className="font-semibold">{p.buyerType || 'Not shared'}</dd></div>
        </>}
      </dl>
      <p className="mt-2 text-xs text-slate-400">Member since {p.memberSince}</p>
      <div className="mt-3 flex flex-wrap gap-2"><Link to={'/app/people/' + p.id} className="btn btn-ghost">Full profile</Link>{children}</div>
    </div>)
}
