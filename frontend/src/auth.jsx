import { createContext, useContext, useEffect, useState } from 'react'
import { api } from './api'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('kc_user')) } catch { return null } })
  const setMe = (u) => { localStorage.setItem('kc_user', JSON.stringify(u)); setUser(u); return u }
  const finish = (r) => { localStorage.setItem('kc_token', r.token); return setMe(r.user) }
  const login = async (b) => finish(await api.login(b))
  const register = async (b) => finish(await api.register(b))
  const logout = () => { localStorage.removeItem('kc_token'); localStorage.removeItem('kc_user'); setUser(null) }
  const refresh = async () => setMe(await api.me())
  const update = async (b) => setMe(await api.updateMe(b))
  useEffect(() => { if (localStorage.getItem('kc_token')) api.me().then(setMe).catch(() => {}) }, []) // eslint-disable-line
  return <Ctx.Provider value={{ user, login, register, logout, update, refresh, setMe }}>{children}</Ctx.Provider>
}
