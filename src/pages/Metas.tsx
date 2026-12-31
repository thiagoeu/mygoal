import { useEffect, useState, type FormEvent } from 'react'
import { useSessao } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { cx, Erro, Rotulo, Titulo } from '../ui'

type Linha = { meta_minutos: number | null; meta_questoes: number | null; meta_acerto: number | null }

export default function Metas() {
  const { sessao } = useSessao()
  const [horas, setHoras] = useState('')
  const [questoes, setQuestoes] = useState('')
  const [acerto, setAcerto] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState(false)
  const [tem, setTem] = useState<boolean | null>(null)

  useEffect(() => {
    supabase.from('metas').select('*').maybeSingle().then(({ data }) => {
      const m = data as Linha | null
      setHoras(m?.meta_minutos ? String(m.meta_minutos / 60) : '')
      setQuestoes(m?.meta_questoes ? String(m.meta_questoes) : '')
      setAcerto(m?.meta_acerto ? String(m.meta_acerto) : '')
      setTem(!!m && (m.meta_minutos !== null || m.meta_questoes !== null || m.meta_acerto !== null))
    })
  }, [])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    setOk(false)
    const h = horas === '' ? null : Number(horas), q = questoes === '' ? null : Number(questoes), a = acerto === '' ? null : Number(acerto)
    if (h !== null && !(h >= 0.5 && h <= 168 && Number.isInteger(h * 2))) return setErro('A meta de horas vai de 0,5 a 168 horas por semana, em passos de meia hora.')
    if (q !== null && !(Number.isInteger(q) && q >= 1 && q <= 5000)) return setErro('A meta de questões vai de 1 a 5000 por semana.')
    if (a !== null && !(Number.isInteger(a) && a >= 1 && a <= 100)) return setErro('A meta de acerto vai de 1% a 100%.')
    const { error } = await supabase.from('metas').upsert({ user_id: sessao!.user.id, meta_minutos: h === null ? null : h * 60, meta_questoes: q, meta_acerto: a })
    setErro(error?.message ?? null)
    setOk(!error)
    setTem(h !== null || q !== null || a !== null)
  }

  return (
    <div className="max-w-xl">
      <Titulo>Metas semanais</Titulo>
      <p className="mb-4 text-sm text-slate-600">Todas são opcionais; deixe em branco para não ter meta. A semana vai de segunda a domingo.</p>
      {tem === false && <p className="mb-3 rounded-md bg-indigo-50 px-3 py-2 text-sm text-indigo-900">Você ainda não definiu metas. Defina uma abaixo para acompanhar o progresso no painel.</p>}
      <form onSubmit={salvar} className="space-y-3">
        <Rotulo texto="Horas de estudo por semana"><input type="number" step={0.5} min={0.5} max={168} className={cx.campo} value={horas} onChange={(e) => setHoras(e.target.value)} /></Rotulo>
        <Rotulo texto="Questões por semana"><input type="number" min={1} max={5000} className={cx.campo} value={questoes} onChange={(e) => setQuestoes(e.target.value)} /></Rotulo>
        <Rotulo texto="Taxa de acerto desejada (%)"><input type="number" min={1} max={100} className={cx.campo} value={acerto} onChange={(e) => setAcerto(e.target.value)} /></Rotulo>
        <Erro msg={erro} />
        {ok && <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-700">Metas salvas.</p>}
        <div className="flex gap-2">
          <button className={cx.botao}>Salvar</button>
          <button type="button" className={cx.botao2} onClick={() => { setHoras(''); setQuestoes(''); setAcerto('') }}>Limpar campos</button>
        </div>
      </form>
    </div>
  )
}
