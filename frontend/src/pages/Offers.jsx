import { Link } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../auth.jsx'
import { api } from '../api'
import { Badge, ContactReveal, CropImg, Empty, ErrorBox, PageHeader, Spinner, money, placeText, statusTone, timeAgo, useAsync } from '../components.jsx'

export default function Offers() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useAsync(() => api.offers(), [])
  const [err, setErr] = useState('')
  const act = async (id, s) => { setErr(''); try { await api.setOfferStatus(id, s); reload() } catch (e) { setErr(e.message) } }
  const farmer = user.role === 'FARMER'
  return (
    <div>
      <PageHeader title={farmer ? 'Offers received' : 'My offers'} subtitle={farmer ? 'Accept or reject offers on your listings. After a deal is accepted you can contact the buyer.' : 'Offer history and status.'} />
      <ErrorBox message={error || err} />
      {loading ? <Spinner /> : (data || []).length === 0 ? <Empty>No offers yet.</Empty> : <div className="space-y-3">{data.map((o) => {
        const ask = o.listing.expectedPrice, diff = Math.round(((o.price - ask) / ask) * 100)
        const other = farmer ? o.buyer : o.listing.farmer
        return (
          <div key={o.id} className="card space-y-3 p-4 animate-rise">
            <div className="flex flex-wrap items-center gap-4">
              <Link to={'/app/listings/' + o.listing.id}><CropImg src={o.listing.imageUrl} name={o.listing.crop.name} className="h-16 w-16 rounded-xl" /></Link>
              <div className="min-w-48 flex-1"><div className="font-extrabold">{o.listing.crop.name} <span className="text-sm font-medium text-slate-400">· {o.quantity} qtl · {timeAgo(o.createdAt)}</span></div>
                <div className="text-sm text-slate-500">{farmer ? 'Buyer' : 'Farmer'}: <Link className="font-bold text-forest underline" to={'/app/people/' + other.id}>{other.name}</Link></div>
                <div className="text-xs text-slate-400">{placeText(other)}{other.businessName ? ' · ' + other.businessName : ''}</div>
                {o.message && <div className="text-xs italic text-slate-400">“{o.message}”</div>}</div>
              <div className="text-right"><div className="text-lg font-extrabold text-forest">{money(o.price)}</div><div className="text-xs text-slate-400">Ask {money(ask)} ({diff >= 0 ? '+' : ''}{diff}%)</div></div>
              <Badge tone={statusTone(o.status)}>{o.status}</Badge>
              {farmer && o.status === 'PENDING' && <div className="flex gap-2"><button className="btn btn-primary" onClick={() => act(o.id, 'ACCEPTED')}><Check size={14} />Accept</button><button className="btn btn-danger" onClick={() => act(o.id, 'REJECTED')}><X size={14} />Reject</button></div>}
            </div>
            {o.status === 'ACCEPTED' && user.role !== 'ADMIN' && <div className="border-t border-slate-100 pt-3"><p className="mb-2 text-sm font-semibold text-forest">Deal accepted. Contact {other.name} to arrange pickup and payment.</p><ContactReveal userId={other.id} /></div>}
          </div>)
      })}</div>}
    </div>)
}
