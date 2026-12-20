import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Sprout } from 'lucide-react'
import { useAuth } from '../auth.jsx'
import { ErrorBox } from '../components.jsx'

function Shell({ title, sub, children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden bg-forest bg-cover bg-center lg:block" style={{ backgroundImage: "linear-gradient(rgba(10,50,28,.75),rgba(10,50,28,.75)),url(https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1200&q=70)" }}>
        <div className="absolute bottom-12 left-12 max-w-md text-white"><h2 className="text-4xl font-extrabold">Grow Smart. Sell Better. Earn More.</h2><p className="mt-3 text-green-100">Direct access to buyers, live mandi prices and schemes.</p></div>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-rise">
          <Link to="/" className="mb-6 flex items-center gap-2 text-forest"><Sprout /><span className="font-display text-xl font-extrabold">KisanConnect</span></Link>
          <h1 className="text-3xl font-extrabold text-forest">{title}</h1><p className="mb-6 text-sm text-slate-500">{sub}</p>{children}
        </div>
      </div>
    </div>)
}
export function Login() {
  const { login } = useAuth(), nav = useNavigate()
  const [f, setF] = useState({ email: '', password: '' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await login(f); nav('/app') } catch (x) { setErr(x.message) } finally { setBusy(false) } }
  return (
    <Shell title="Welcome back" sub="Log in to your account">
      <form onSubmit={submit} className="space-y-4">
        <div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><label className="label">Password</label><input className="input" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <ErrorBox message={err} />
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      </form>
      <p className="mt-5 text-sm text-slate-600">New here? <Link to="/register" className="font-bold text-forest">Create account</Link></p>
    </Shell>)
}
export function Register() {
  const { register } = useAuth(), nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', password: '', phone: '', role: 'FARMER' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await register(f); nav('/app') } catch (x) { setErr(x.message) } finally { setBusy(false) } }
  return (
    <Shell title="Create your account" sub="Join as a farmer or a buyer.">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">{['FARMER', 'BUYER'].map((r) => <button type="button" key={r} onClick={() => setF({ ...f, role: r })} className={'rounded-xl border px-3 py-3 text-sm font-bold ' + (f.role === r ? 'border-forest bg-forest text-white' : 'border-slate-200 bg-white')}>{r === 'FARMER' ? '🌾 Farmer' : '🛒 Buyer'}</button>)}</div>
        <div><label className="label">Full name</label><input className="input" required value={f.name} onChange={set('name')} /></div>
        <div><label className="label">Mobile number (optional, shown to people you connect with)</label><div className="flex gap-2"><span className="input w-16 text-center text-slate-500">+91</span><input className="input" inputMode="numeric" maxLength={10} pattern="([6-9][0-9]{9})?" title="10 digit Indian mobile number" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} /></div></div>
        <div className="grid grid-cols-2 gap-3"><div><label className="label">Email</label><input className="input" type="email" required value={f.email} onChange={set('email')} /></div><div><label className="label">Password (min 8)</label><input className="input" type="password" minLength={8} required value={f.password} onChange={set('password')} /></div></div>
        <ErrorBox message={err} />
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
      </form>
      <p className="mt-5 text-sm text-slate-600">Already registered? <Link to="/login" className="font-bold text-forest">Login</Link></p>
    </Shell>)
}
