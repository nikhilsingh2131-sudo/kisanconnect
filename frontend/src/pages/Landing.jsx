import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, BarChart3, Bell, CheckCircle2, Handshake, Landmark, MapPin, Search, Sprout, Store, UserPlus } from 'lucide-react'

const features = [
  [BarChart3, 'Live Mandi Prices', 'Today’s AGMARKNET prices for mandis near you, with price history that builds every day.'],
  [MapPin, 'Near You', 'Share your location once and see crops, buyers, weather and prices around you.'],
  [Store, 'Direct Marketplace', 'List crops and reach buyers directly without layers of middlemen.'],
  [Handshake, 'Offers & Contacts', 'Receive offers, accept or reject them, and connect directly after an accepted deal.'],
  [BadgeCheck, 'Real People', 'Farmers and buyers connect directly, with no middlemen in between.'],
  [Bell, 'Instant Alerts', 'Get notified about new offers, nearby listings and profile views.']
]
export default function Landing() {
  return (
    <div>
      <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 text-white">
        <div className="flex items-center gap-2"><div className="rounded-xl bg-forest-500 p-2"><Sprout size={20} /></div><span className="font-display text-xl font-extrabold">KisanConnect</span></div>
        <div className="flex items-center gap-2"><Link to="/login" className="btn text-white hover:bg-white/10">Login</Link><Link to="/register" className="btn bg-white text-forest hover:bg-forest-50">Get started</Link></div>
      </header>
      <section className="relative overflow-hidden bg-forest bg-cover bg-center text-white" style={{ backgroundImage: 'linear-gradient(90deg,rgba(10,50,28,.92),rgba(20,83,45,.55)),url(https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=70)' }}>
        <div className="mx-auto max-w-7xl px-5 pb-28 pt-40 animate-rise">
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest">AgriTech marketplace for India</span>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">Grow Smart. Sell Better. <span className="text-forest-500">Earn More.</span></h1>
          <p className="mt-5 max-w-xl text-lg text-green-100">Sell crops directly to buyers, track live mandi prices and discover government schemes, all in one place.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link to="/register" className="btn btn-primary bg-forest-500 !text-forest-50 px-6 py-3 text-base">Start selling <ArrowRight size={18} /></Link><Link to="/login" className="btn border border-white/30 px-6 py-3 text-base text-white hover:bg-white/10">Login</Link></div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-20">
        <h2 className="mb-10 text-center text-3xl font-extrabold text-forest">Everything a farmer and buyer needs</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{features.map(([I, t, d]) => <div key={t} className="rounded-2xl border border-forest/10 bg-white p-6 transition hover:shadow-card"><div className="mb-3 inline-block rounded-xl bg-forest p-3 text-white"><I size={22} /></div><h3 className="font-extrabold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>)}</div>
      </section>
      <section className="bg-white py-20"><div className="mx-auto max-w-7xl px-5">
        <h2 className="mb-10 text-center text-3xl font-extrabold text-forest">How it works</h2>
        <div className="grid gap-6 md:grid-cols-3">{[[UserPlus, '1. Register', 'Join as a farmer or a buyer with your email and password.'], [Search, '2. List or browse', 'Farmers list crops; buyers find the nearest ones and compare with mandi prices.'], [CheckCircle2, '3. Negotiate & connect', 'Send offers, accept or reject, then call or WhatsApp each other.']].map(([I, t, d]) => <div key={t} className="card p-6 text-center"><I className="mx-auto mb-3 text-forest" size={32} /><h3 className="font-extrabold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>)}</div>
      </div></section>
      <section className="bg-forest py-16 text-white"><div className="mx-auto max-w-7xl px-5">
        <div className="mb-4 flex items-center gap-3"><Landmark /><h2 className="text-3xl font-extrabold">Government schemes</h2></div>
        <p className="mb-6 max-w-2xl text-green-100">PM-KISAN, PM Fasal Bima Yojana, Kisan Credit Card and more, with eligibility, benefits and official links.</p>
        <Link to="/register" className="btn bg-white text-forest">Explore schemes <ArrowRight size={16} /></Link>
      </div></section>
      <footer className="bg-cream-200 py-10 text-center text-sm text-slate-600"><div className="font-display text-lg font-extrabold text-forest">KisanConnect</div><p>Grow Smart. Sell Better. Earn More.</p><p className="mt-2 text-xs">Mandi prices: AGMARKNET, Government of India (data.gov.in). Prices are indicative; confirm with the mandi before you trade.</p></footer>
    </div>)
}
