import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { supabase, msgErro, type Peca, type Saldo } from '../supabase'

interface Props {
  item: Saldo
  onFechar: () => void
  onMudou: () => void
}

export default function ItemModal({ item, onFechar, onMudou }: Props) {
  const [pecas, setPecas] = useState<Peca[]>([])
  const [erro, setErro] = useState('')
  const [nome, setNome] = useState(item.nome)
  const [total, setTotal] = useState(item.total)
  const [qtdMover, setQtdMover] = useState(1)
  const [novaPeca, setNovaPeca] = useState('')

  const carregarPecas = useCallback(async () => {
    const { data, error } = await supabase
      .from('pecas')
      .select('*')
      .eq('item_id', item.id)
      .order('identificador')
    if (error) setErro(msgErro(error))
    else setPecas(data as Peca[])
  }, [item.id])

  useEffect(() => {
    carregarPecas()
  }, [carregarPecas])

  // Executa uma ação e atualiza painel e lista de peças
  async function executar(acao: () => PromiseLike<{ error: { message?: string } | null }>) {
    setErro('')
    const { error } = await acao()
    if (error) {
      setErro(msgErro(error))
      return
    }
    await carregarPecas()
    onMudou()
  }

  const salvar = (e: FormEvent) => {
    e.preventDefault()
    executar(() =>
      supabase.from('itens').update({ nome: nome.trim(), quantidade: total }).eq('id', item.id),
    )
  }

  const moverComuns = (sentido: 'enviar' | 'retornar') =>
    executar(() =>
      supabase.rpc('mover_itens', {
        p_item_id: item.id,
        p_quantidade: qtdMover,
        p_sentido: sentido,
      }),
    )

  const moverPeca = (p: Peca) =>
    executar(() =>
      supabase.rpc('mover_peca', {
        p_peca_id: p.id,
        p_sentido: p.na_lavanderia ? 'retornar' : 'enviar',
      }),
    )

  const adicionarPeca = (e: FormEvent) => {
    e.preventDefault()
    executar(() =>
      supabase.from('pecas').insert({ item_id: item.id, identificador: novaPeca.trim() }),
    ).then(() => setNovaPeca(''))
  }

  const removerPeca = (p: Peca) => {
    if (confirm(`Remover "${p.identificador}"? Ela deixa de ser identificada, mas continua no total.`))
      executar(() => supabase.from('pecas').delete().eq('id', p.id))
  }

  async function excluir() {
    if (!confirm(`Excluir "${item.nome}" e todo o histórico dele?`)) return
    const { error } = await supabase.from('itens').delete().eq('id', item.id)
    if (error) return setErro(msgErro(error))
    onMudou()
    onFechar()
  }

  const comunsNaLavanderia = item.na_lavanderia - pecas.filter((p) => p.na_lavanderia).length

  return (
    <div className="fundo" onClick={onFechar}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-topo">
          <h2>{item.nome}</h2>
          <button className="btn" onClick={onFechar}>Fechar</button>
        </header>

        <div className="resumo pequeno">
          <div><strong>{item.disponiveis}</strong><span>disponíveis</span></div>
          <div><strong>{item.na_lavanderia}</strong><span>lavando</span></div>
          <div><strong>{item.total}</strong><span>total</span></div>
        </div>

        {erro && <p className="erro">{erro}</p>}

        <h3>Enviar / retornar (peças comuns)</h3>
        <p className="mudo">
          Podem ser enviadas até {item.comuns_disponiveis}. Na lavanderia: {comunsNaLavanderia}.
        </p>
        <div className="linha">
          <input
            type="number"
            min={1}
            value={qtdMover}
            onChange={(e) => setQtdMover(Number(e.target.value))}
            aria-label="Quantidade a mover"
          />
          <button className="btn primario" onClick={() => moverComuns('enviar')}>
            Enviar para lavanderia
          </button>
          <button className="btn" onClick={() => moverComuns('retornar')}>
            Retornou
          </button>
        </div>

        <h3>Peças identificadas</h3>
        <ul className="pecas">
          {pecas.map((p) => (
            <li key={p.id}>
              <span>
                {p.identificador}
                <em className={p.na_lavanderia ? 'lav' : 'ok'}>
                  {p.na_lavanderia ? ' · lavando' : ' · disponível'}
                </em>
              </span>
              <span className="acoes">
                <button className="btn" onClick={() => moverPeca(p)}>
                  {p.na_lavanderia ? 'Retornou' : 'Enviar'}
                </button>
                <button className="btn perigo" onClick={() => removerPeca(p)}>×</button>
              </span>
            </li>
          ))}
          {pecas.length === 0 && <li className="mudo">Nenhuma peça identificada.</li>}
        </ul>
        <form className="linha" onSubmit={adicionarPeca}>
          <input
            placeholder='Ex.: "Lençol de cortesia 1"'
            value={novaPeca}
            onChange={(e) => setNovaPeca(e.target.value)}
            required
          />
          <button className="btn">Identificar peça</button>
        </form>

        <h3>Editar item</h3>
        <form className="linha" onSubmit={salvar}>
          <input value={nome} onChange={(e) => setNome(e.target.value)} required />
          <input
            type="number"
            min={0}
            value={total}
            onChange={(e) => setTotal(Number(e.target.value))}
            aria-label="Quantidade total"
          />
          <button className="btn">Salvar</button>
        </form>

        <button className="btn perigo largo" onClick={excluir}>
          Excluir item
        </button>
      </div>
    </div>
  )
}
