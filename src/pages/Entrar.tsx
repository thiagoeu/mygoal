import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { useSessao } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { cx, Erro, Rotulo } from '../ui'

function Formulario({ cadastro }: { cadastro: boolean }) {
  const { sessao } = useSessao()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  if (sessao) return <Navigate to="/" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (cadastro && senha.length < 8) return setErro('A senha deve ter pelo menos 8 caracteres.')
    setEnviando(true)
    const { data, error } = cadastro
      ? await supabase.auth.signUp({ email, password: senha })
      : await supabase.auth.signInWithPassword({ email, password: senha })
    setEnviando(false)
    if (error) {
      // login: mensagem única, sem revelar se o e-mail existe
      return setErro(cadastro ? (/registered|exists/i.test(error.message) ? 'Este e-mail já está cadastrado.' : error.message) : 'E-mail ou senha incorretos.')
    }
    if (cadastro && !data.session) return setAviso('Conta criada. Confirme o e-mail para entrar.')
    nav('/', { replace: true })
  }

  return (
    <div className="mx-auto mt-16 max-w-sm rounded-lg border bg-white p-6 shadow-sm">
      <h1 className="mb-1 text-2xl font-bold text-indigo-700">mygoal</h1>
      <p className="mb-5 text-sm text-slate-600">{cadastro ? 'Crie sua conta para acompanhar seus estudos.' : 'Entre para continuar seus estudos.'}</p>
      <form onSubmit={enviar} className="space-y-3">
        <Rotulo texto="E-mail"><input className={cx.campo} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Rotulo>
        <Rotulo texto="Senha"><input className={cx.campo} type="password" required value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete={cadastro ? 'new-password' : 'current-password'} /></Rotulo>
        <Erro msg={erro} />
        {aviso && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">{aviso}</p>}
        <button className={cx.botao + ' w-full'} disabled={enviando}>{cadastro ? 'Criar conta' : 'Entrar'}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        {cadastro ? <>Já tem conta? <Link className="text-indigo-700 underline" to="/login">Entrar</Link></> : <>Não tem conta? <Link className="text-indigo-700 underline" to="/cadastro">Cadastre-se</Link></>}
      </p>
    </div>
  )
}

export const Login = () => <Formulario cadastro={false} />
export const Cadastro = () => <Formulario cadastro />
