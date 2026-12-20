import axios from 'axios'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 40000
})
http.interceptors.request.use((c) => {
  const t = localStorage.getItem('kc_token')
  if (t) c.headers.Authorization = 'Bearer ' + t
  return c
})
http.interceptors.response.use((r) => r.data, (e) => {
  if (e.response?.status === 401 && localStorage.getItem('kc_token')) {
    localStorage.removeItem('kc_token'); localStorage.removeItem('kc_user')
    if (!location.pathname.startsWith('/login')) location.href = '/login'
  }
  const msg = e.response ? (e.response.data?.message || 'Request failed (' + e.response.status + ')') : 'Cannot reach the server. Please check your internet connection.'
  return Promise.reject(new Error(msg))
})
const clean = (p = {}) => Object.fromEntries(Object.entries(p).filter(([, v]) => v !== '' && v !== null && v !== undefined))

export const api = {
  login: (b) => http.post('/auth/login', b),
  register: (b) => http.post('/auth/register', b),
  me: () => http.get('/me'),
  updateMe: (b) => http.put('/me', b),
  saveLocation: (b) => http.put('/me/location', b),
  reverseGeo: (lat, lng) => http.get('/geo/reverse', { params: { lat, lng } }),
  searchPlace: (state, district) => http.get('/geo/search', { params: { state, district } }),
  crops: () => http.get('/crops'),
  listings: (params) => http.get('/listings', { params: clean(params) }),
  myListings: () => http.get('/listings/mine'),
  listing: (id) => http.get('/listings/' + id),
  saveListing: (b, id) => (id ? http.put('/listings/' + id, b) : http.post('/listings', b)),
  deleteListing: (id) => http.delete('/listings/' + id),
  offers: () => http.get('/offers/mine'),
  sendOffer: (b) => http.post('/offers', b),
  setOfferStatus: (id, status) => http.put('/offers/' + id + '/status', { status }),
  people: (params) => http.get('/people', { params: clean(params) }),
  person: (id) => http.get('/people/' + id),
  contact: (id) => http.post('/people/' + id + '/contact'),
  prices: (params) => http.get('/mandi/prices', { params: clean(params) }),
  history: (params) => http.get('/mandi/history', { params: clean({ variety: '', ...params }) }),
  schemes: () => http.get('/schemes'),
  notifications: () => http.get('/notifications'),
  readNotification: (id) => http.post('/notifications/' + id + '/read'),
  readAllNotifications: () => http.post('/notifications/read'),
  adminStats: () => http.get('/admin/stats'),
  adminUsers: () => http.get('/admin/users')
}
