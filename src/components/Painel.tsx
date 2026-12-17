import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase, msgErro, type Saldo } from '../supabase'
import ItemModal from './ItemModal'

export default function Painel() {
  const [itens, setItens] = useState<Saldo[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  const [novoNome, setNovoNome] = useState('')
  const [novaQtd, setNovaQtd] = useState(0)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase
      .from('saldo_itens')
      .select('*')
      .order('nome')
    if (error) setErro(msgErro(error))
    else setItens(data as Saldo[])
    setCarregando(false)
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function criar(e: FormEvent) {
    e.preventDefault()
    setErro('')
    const { error } = await supabase
      .from('itens')
      .insert({ nome: novoNome.trim(), quantidade: novaQtd })
    if (error) {
      setErro(
        error.code === '23505' ? 'Já existe um item com esse nome.' : msgErro(error),
      )
      return
    }
    setNovoNome('')
    setNovaQtd(0)
    carregar()
  }

  const totais = itens.reduce(
    (a, i) => ({
      disp: a.disp + i.disponiveis,
      lav: a.lav + i.na_lavanderia,
    }),
    { disp: 0, lav: 0 },
  )

  return (
    <div className="app">
      <header className="topo">
        <h1>Lavanderia</h1>
        <button className="btn" onClick={() => supabase.auth.signOut()}>
          Sair
        </button>
      </header>

      <section className="resumo">
        <div>
          <strong>{totais.disp}</strong>
          <span>disponíveis</span>
        </div>
        <div>
          <strong>{totais.lav}</strong>
          <span>na lavanderia</span>
        </div>
      </section>

      <form className="novo" onSubmit={criar}>
        <input
          placeholder="Novo item (ex.: Toalha de banho)"
          value={novoNome}
          onChange={(e) => setNovoNome(e.target.value)}
          required
        />
        <input
          type="number"
          min={0}
          value={novaQtd}
          onChange={(e) => setNovaQtd(Number(e.target.value))}
          aria-label="Quantidade"
        />
        <button className="btn primario">Adicionar</button>
      </form>

      {erro && <p className="erro">{erro}</p>}
      {carregando && <p className="mudo">Carregando…</p>}
      {!carregando && itens.length === 0 && (
        <p className="mudo">Nenhum item cadastrado ainda.</p>
      )}

      <ul className="lista">
        {itens.map((i) => (
          <li key={i.id}>
            <button className="card" onClick={() => setAberto(i.id)}>
              <span className="nome">{i.nome}</span>
              <span className="numeros">
                <span className="ok">{i.disponiveis} disp.</span>
                <span className="lav">{i.na_lavanderia} lavando</span>
                <span className="mudo">de {i.total}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {aberto && (
        <ItemModal
          item={itens.find((i) => i.id === aberto)!}
          onFechar={() => setAberto(null)}
          onMudou={carregar}
        />
      )}
    </div>
  )
}
