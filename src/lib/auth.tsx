import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Navigate, Outlet } from 'react-router'
import { supabase } from './supabase'

const Ctx = createContext<{ sessao: Session | null; carregando: boolean }>({ sessao: null, carregando: true })
export const useSessao = () => useContext(Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null)
  const [carregando, setCarregando] = useState(true)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
      setCarregando(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return <Ctx.Provider value={{ sessao, carregando }}>{children}</Ctx.Provider>
}

/** Rota protegida: sem login, vai para /login. */
export function RotaProtegida() {
  const { sessao, carregando } = useSessao()
  if (carregando) return <p className="p-8 text-slate-500">Carregando…</p>
  return sessao ? <Outlet /> : <Navigate to="/login" replace />
}
