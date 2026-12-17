import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  {
    db: { schema: 'lavanderia' },
    auth: { persistSession: true, autoRefreshToken: true },
  },
)

export interface Saldo {
  id: string
  nome: string
  total: number
  identificadas: number
  na_lavanderia: number
  disponiveis: number
  comuns_disponiveis: number
}

export interface Peca {
  id: string
  item_id: string
  identificador: string
  na_lavanderia: boolean
}

export const msgErro = (e: { message?: string } | null) =>
  e?.message ?? 'Erro inesperado'
