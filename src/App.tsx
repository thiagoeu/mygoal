import { BrowserRouter, Link, NavLink, Navigate, Outlet, Route, Routes } from 'react-router'
import { AuthProvider, RotaProtegida, useSessao } from './lib/auth'
import { supabase } from './lib/supabase'
import Aula from './pages/Aula'
import Aulas from './pages/Aulas'
import Dashboard from './pages/Dashboard'
import Historico from './pages/Historico'
import { Cadastro, Login } from './pages/Entrar'
import Materias from './pages/Materias'
import Metas from './pages/Metas'
import Metodo from './pages/Metodo'
import NovaQuestao from './pages/NovaQuestao'
import Questoes from './pages/Questoes'
import Playlist from './pages/Playlist'
import Registrar from './pages/Registrar'
import Revisao from './pages/Revisao'
import Resolver from './pages/Resolver'
import Trilhas from './pages/Trilhas'

const itens: [string, string][] = [['/', 'Painel'], ['/aulas', 'Aulas'], ['/trilhas', 'Trilhas'], ['/revisao', 'Revisão do dia'], ['/resolver', 'Resolver'], ['/questoes', 'Questões'], ['/registrar', 'Registrar estudo'], ['/historico', 'Histórico'], ['/materias', 'Matérias'], ['/metas', 'Metas'], ['/metodo', 'Método']]

function Layout() {
  const { sessao } = useSessao()
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3">
          <Link to="/" className="text-lg font-bold text-indigo-700">mygoal</Link>
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {itens.map(([to, nome]) => (
              <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'font-semibold text-indigo-700' : 'text-slate-600 hover:text-slate-900')}>{nome}</NavLink>
            ))}
          </nav>
          <span className="ml-auto text-xs text-slate-500">{sessao?.user.email}</span>
          <button className="text-sm text-slate-600 underline" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6"><Outlet /></main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/cadastro" element={<Cadastro />} />
          <Route element={<RotaProtegida />}>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="registrar" element={<Registrar />} />
              <Route path="historico" element={<Historico />} />
              <Route path="materias" element={<Materias />} />
              <Route path="metas" element={<Metas />} />
              <Route path="questoes" element={<Questoes />} />
              <Route path="questoes/nova" element={<NovaQuestao />} />
              <Route path="resolver" element={<Resolver />} />
              <Route path="revisao" element={<Revisao />} />
              <Route path="metodo" element={<Metodo />} />
              <Route path="aulas" element={<Aulas />} />
              <Route path="aulas/:playlistId" element={<Playlist />} />
              <Route path="aulas/:playlistId/:aulaId" element={<Aula />} />
              <Route path="trilhas" element={<Trilhas />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
