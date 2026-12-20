import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import Layout from './Layout.jsx'
import Landing from './pages/Landing.jsx'
import { Login, Register } from './pages/Auth.jsx'
import Dashboard from './pages/Dashboard.jsx'
import { Marketplace, ListingForm, ListingDetails, MyListings } from './pages/Marketplace.jsx'
import { Mandi, Compare } from './pages/Mandi.jsx'
import Offers from './pages/Offers.jsx'
import { People, PersonDetail } from './pages/People.jsx'
import { Schemes, Profile, Admin } from './pages/Misc.jsx'

function Protected({ children, roles }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />
  return children
}
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/app" element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="marketplace" element={<Marketplace />} />
        <Route path="listings/new" element={<Protected roles={['FARMER']}><ListingForm /></Protected>} />
        <Route path="listings/:id/edit" element={<Protected roles={['FARMER']}><ListingForm /></Protected>} />
        <Route path="listings/:id" element={<ListingDetails />} />
        <Route path="my-listings" element={<Protected roles={['FARMER']}><MyListings /></Protected>} />
        <Route path="people" element={<Protected roles={['FARMER', 'BUYER']}><People /></Protected>} />
        <Route path="people/:id" element={<PersonDetail />} />
        <Route path="mandi" element={<Mandi />} />
        <Route path="compare" element={<Compare />} />
        <Route path="offers" element={<Offers />} />
        <Route path="schemes" element={<Schemes />} />
        <Route path="profile" element={<Profile />} />
        <Route path="admin" element={<Protected roles={['ADMIN']}><Admin /></Protected>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
