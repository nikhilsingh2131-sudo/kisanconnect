import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BarChart3, Bell, GitCompare, Handshake, LayoutDashboard, Landmark, LogOut, MapPin, Menu, PlusCircle, ShieldCheck, Sprout, Store, User, Users, X, Package } from 'lucide-react'
import { useAuth } from './auth.jsx'
import { api } from './api'
import { timeAgo } from './components.jsx'
import LocationGate from './LocationGate.jsx'

function NotificationBell() {
  const nav = useNavigate()
  const [list, setList] = useState([]), [open, setOpen] = useState(false)
  const lastId = useRef(null)
  const [perm, setPerm] = useState(typeof Notification === 'undefined' ? 'unsupported' : Notification.permission)
  const poll = useCallback(async () => {
    try {
      const l = await api.notifications()
      if (lastId.current !== null && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        l.filter((n) => !n.read && n.id > lastId.current).forEach((n) => new Notification('KisanConnect', { body: n.message }))
      }
      lastId.current = l.reduce((m, n) => Math.max(m, n.id), 0)
      setList(l)
    } catch { /* offline: try again on next tick */ }
  }, [])
  useEffect(() => { poll(); const t = setInterval(poll, 20000); return () => clearInterval(t) }, [poll])
  const unread = list.filter((n) => !n.read).length
  const go = async (n) => { setOpen(false); if (!n.read) { await api.readNotification(n.id).catch(() => {}); poll() } if (n.link) nav(n.link) }
  const readAll = async () => { await api.readAllNotifications(); poll() }
  const enable = async () => setPerm(await Notification.requestPermission())
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative rounded-full bg-white p-2 shadow-sm" aria-label="Notifications"><Bell size={18} className="text-forest" />
        {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}</button>
      {open && <>
        <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-black/5">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><span className="font-extrabold text-forest">Notifications</span>{unread > 0 && <button className="text-xs font-bold text-forest" onClick={readAll}>Mark all read</button>}</div>
          <div className="max-h-96 overflow-y-auto">{list.length === 0 ? <p className="p-5 text-center text-sm text-slate-500">You are all caught up.</p> : list.map((n) => (
            <button key={n.id} onClick={() => go(n)} className={'flex w-full items-start gap-2 border-b border-slate-50 px-4 py-3 text-left text-sm hover:bg-cream ' + (n.read ? 'text-slate-400' : 'font-semibold text-slate-800')}>
              {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-forest-500" />}<span className="flex-1">{n.message}<span className="block text-xs font-normal text-slate-400">{timeAgo(n.createdAt)}</span></span></button>))}</div>
          {perm === 'default' && <button onClick={enable} className="w-full bg-forest-50 px-4 py-2.5 text-xs font-bold text-forest">Turn on browser alerts</button>}
        </div></>}
    </div>)
}

export default function Layout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const farmer = user.role === 'FARMER'
  const items = [
    { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/app/marketplace', label: 'Marketplace', icon: Store },
    farmer && { to: '/app/my-listings', label: 'My Listings', icon: Package },
    farmer && { to: '/app/listings/new', label: 'Add Listing', icon: PlusCircle },
    { to: '/app/offers', label: 'Offers', icon: Handshake },
    user.role !== 'ADMIN' && { to: '/app/people', label: farmer ? 'Find Buyers' : 'Find Farmers', icon: Users },
    { to: '/app/mandi', label: 'Mandi Prices', icon: BarChart3 },
    { to: '/app/compare', label: 'Compare Mandis', icon: GitCompare },
    { to: '/app/schemes', label: 'Govt Schemes', icon: Landmark },
    { to: '/app/profile', label: 'Profile', icon: User },
    user.role === 'ADMIN' && { to: '/app/admin', label: 'Admin', icon: ShieldCheck }
  ].filter(Boolean)
  const link = ({ isActive }) => 'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ' + (isActive ? 'bg-white text-forest shadow-sm' : 'text-green-100 hover:bg-white/10')
  const Side = (
    <div className="flex h-full flex-col bg-forest p-4">
      <div className="mb-6 flex items-center gap-2 px-2 text-white"><div className="rounded-xl bg-forest-500 p-2"><Sprout size={20} /></div><span className="font-display text-xl font-extrabold">KisanConnect</span></div>
      <nav className="flex-1 space-y-1 overflow-y-auto">{items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={link} onClick={() => setOpen(false)}><i.icon size={18} />{i.label}</NavLink>)}</nav>
      <div className="mt-4 rounded-xl bg-white/10 p-3 text-white"><div className="truncate text-sm font-bold">{user.name}</div><div className="text-xs text-green-200">{user.role}</div>
        <button onClick={() => { logout(); nav('/') }} className="mt-2 flex items-center gap-2 text-xs font-semibold text-green-100 hover:text-white"><LogOut size={14} />Logout</button></div>
    </div>)
  return (
    <div className="min-h-screen lg:pl-64">
      {!user.lat && user.role !== 'ADMIN' && <LocationGate />}
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{Side}</aside>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-64">{Side}</aside></div>}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-forest/10 bg-cream/90 px-4 py-3 backdrop-blur lg:px-8">
        <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        <div className="hidden items-center gap-1.5 text-sm text-slate-500 lg:flex">{user.district && <><MapPin size={14} className="text-forest" />{[user.village, user.district, user.state].filter(Boolean).join(', ')}</>}</div>
        <NotificationBell />
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>)
}
