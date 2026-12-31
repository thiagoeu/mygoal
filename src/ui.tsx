import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from './lib/supabase'

export const cx = {
  botao: 'rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50',
  botao2: 'rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50',
  perigo: 'rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm text-red-700 hover:bg-red-50',
  campo: 'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm',
  cartao: 'rounded-lg border border-slate-200 bg-white p-4 shadow-sm',
}

export const Erro = ({ msg }: { msg: string | null }) =>
  msg ? <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{msg}</p> : null

export const Rotulo = ({ texto, children }: { texto: string; children: ReactNode }) => (
  <label className="block text-sm"><span className="mb-1 block font-medium text-slate-700">{texto}</span>{children}</label>
)

export const Titulo = ({ children }: { children: ReactNode }) => <h1 className="mb-4 text-2xl font-semibold text-slate-900">{children}</h1>

/** Imagens privadas do Storage, abertas por URL assinada de curta duração. */
export function Imagens({ caminhos }: { caminhos: string[] }) {
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    if (!caminhos.length) return
    supabase.storage.from('questoes-img').createSignedUrls(caminhos, 3600).then(({ data }) =>
      setUrls((data ?? []).flatMap((d) => (d.signedUrl ? [d.signedUrl] : []))),
    )
  }, [caminhos])
  return <>{urls.map((u) => <img key={u} src={u} alt="Figura da questão" className="my-2 max-w-full rounded border" />)}</>
}

export const hojeLocal = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const formatarData = (iso: string) => iso.split('-').reverse().join('/')
