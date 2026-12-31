import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY
if (!url || !chave) throw new Error('Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY em .env.local (veja .env.example)')

// Só a chave anon vai para o navegador; quem protege os dados é a RLS do banco.
export const supabase = createClient(url, chave)
