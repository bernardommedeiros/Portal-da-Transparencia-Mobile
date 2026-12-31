import { DownloadSimpleIcon, FadersHorizontalIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Button } from 'react-aria-components'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Azulejo } from '@/components/Azulejo'
import { CampoBusca } from '@/components/CampoBusca'
import { ListaDespesas } from '@/components/ListaDespesas'
import { Paginas } from '@/components/Paginas'
import { Botao } from '@/components/ui/Botao'
import { CampoMoeda, Escolha, type Opcao } from '@/components/ui/Campos'
import { Aviso, CarregandoLista, Falha } from '@/components/ui/Estados'
import { botao } from '@/components/ui/estilos'
import { Janela } from '@/components/ui/Janela'
import { useDespesas, useFornecedores, useOrgaos } from '@/hooks/dados'
import { useSessao } from '@/hooks/useSessao'
import { useTitulo } from '@/hooks/useTitulo'
import { somar } from '@/lib/analise'
import { desistiu, enderecoDe, salvarArquivo } from '@/lib/aparelho'
import { filtrarDespesas, filtrosValidos, ordenarDespesas, ORDENS, type Ordem } from '@/lib/filtros'
import { chaveDia, chaveMes, moeda, nomeMes, plural } from '@/lib/formato'
import { planilhaDeDespesas } from '@/lib/planilha'

const POR_PAGINA = 20
const TODOS = 'todos'

export default function Despesas() {
  useTitulo('Despesas')
  const { usuario } = useSessao()
  const { data: despesas, error, refetch } = useDespesas()
  const { data: orgaos = [] } = useOrgaos()
  const { data: fornecedores = [] } = useFornecedores()
  const [endereco, setParams] = useSearchParams()
  const params = useMemo(() => filtrosValidos(endereco), [endereco])
  const [filtrosAbertos, setFiltrosAbertos] = useState(false)

  /** Os filtros vivem na URL: dá para voltar, recarregar e mandar o link para alguém. */
  const mudar = (novos: Record<string, string | null>) => {
    setParams((atual) => {
      const p = new URLSearchParams(atual)
      p.delete('pagina')
      for (const [k, v] of Object.entries(novos)) {
        if (v) p.set(k, v)
        else p.delete(k)
      }
      return p
    }, { replace: true })
  }

  const ordem = (ORDENS.find((o) => o.id === params.get('ordem'))?.id ?? 'recente') satisfies Ordem
  const lista = useMemo(
    () => ordenarDespesas(filtrarDespesas(despesas ?? [], params, !!usuario), ordem),
    [despesas, params, ordem, usuario],
  )

  if (error && !despesas) return <Falha erro={error} tentar={refetch} />

  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA))
  // Excluir o último item de uma página não pode deixar a tela vazia.
  const pagina = Math.min(paginas, Math.max(1, Number(params.get('pagina')) || 1))
  const visiveis = lista.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA)

  const meses = [...new Set((despesas ?? []).map((d) => chaveMes(d.data_despesa)))].sort().reverse()
  const nomeDe = (itens: { id: number; name: string }[], id: string | null) => itens.find((x) => String(x.id) === id)?.name
  const valor = (k: string) => (params.get(k) ? Number(params.get(k)) : null)

  const etiquetas = [
    ['orgao', nomeDe(orgaos, params.get('orgao'))],
    ['fornecedor', nomeDe(fornecedores, params.get('fornecedor'))],
    ['mes', params.get('mes') && nomeMes(params.get('mes')!)],
    ['de', params.get('de') && `Desde ${nomeMes(params.get('de')!).toLowerCase()}`],
    ['ate', params.get('ate') && `Até ${nomeMes(params.get('ate')!).toLowerCase()}`],
    ['min', valor('min') !== null && `A partir de ${moeda(valor('min')!)}`],
    ['max', valor('max') !== null && `Até ${moeda(valor('max')!)}`],
    ['comprovante', { sim: 'Com comprovante', nao: 'Sem comprovante' }[params.get('comprovante') ?? '']],
  ].filter((e): e is [string, string] => !!e[1])

  const todos = (nome: string): Opcao => ({ id: TODOS, nome })
  // `de` e `ate` vêm dos links do assistente: escolher um mês aqui troca o período, em vez de cruzar os dois.
  const escolha = (chave: string, rotulo: string, opcoes: Opcao[]) => (
    <Escolha
      rotulo={rotulo}
      opcoes={opcoes}
      valor={params.get(chave) ?? TODOS}
      aoMudar={(v) => mudar({ ...(chave === 'mes' && { de: null, ate: null }), [chave]: v === TODOS ? null : String(v) })}
    />
  )

  const filtros = (
    <>
      {escolha('orgao', 'Órgão', [todos('Todos os órgãos'), ...orgaos.map((o) => ({ id: String(o.id), nome: o.name, marca: <Azulejo de={o} className="size-7" /> }))])}
      {escolha('fornecedor', 'Fornecedor', [todos('Todos os fornecedores'), ...fornecedores.map((f) => ({ id: String(f.id), nome: f.name, detalhe: f.document }))])}
      {escolha('mes', 'Mês da despesa', [todos('Qualquer mês'), ...meses.map((m) => ({ id: m, nome: nomeMes(m) }))])}
      {escolha('comprovante', 'Comprovante', [todos('Com ou sem'), { id: 'sim', nome: 'Com comprovante' }, { id: 'nao', nome: 'Sem comprovante' }])}
      <div className="grid grid-cols-2 gap-3">
        <CampoMoeda rotulo="Valor mínimo" valor={valor('min')} aoMudar={(v) => mudar({ min: v ? String(v) : null })} placeholder="R$ 0" />
        <CampoMoeda rotulo="Valor máximo" valor={valor('max')} aoMudar={(v) => mudar({ max: v ? String(v) : null })} placeholder="Sem limite" />
      </div>
    </>
  )

  /** Leva tudo o que os filtros acharam, na ordem da tela, e não só a página aberta. */
  const baixar = async () => {
    try {
      const csv = planilhaDeDespesas(lista, (id) => enderecoDe(`/despesas/${id}`))
      await salvarArquivo(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `despesas-${chaveDia(new Date())}.csv`)
    } catch (e) {
      if (!desistiu(e)) toast.error('Não foi possível gerar a planilha. Tente de novo.')
    }
  }

  const limpar = () => setParams(ordem === 'recente' ? {} : { ordem }, { replace: true })

  return (
    <div className="faixa py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-4xl sm:text-5xl">Despesas</h1>
        {usuario && <Link to="/despesas/nova" className={botao()}><PlusIcon aria-hidden weight="bold" className="size-5" />Registrar despesa</Link>}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside aria-label="Filtros" className="hidden lg:block">
          <div className="sticky top-24 flex flex-col gap-5">{filtros}</div>
        </aside>

        <div className="min-w-0">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3 sm:flex sm:flex-wrap">
            <CampoBusca
              rotulo="Buscar despesas"
              placeholder="Descrição, órgão ou fornecedor"
              valor={params.get('busca') ?? ''}
              aoMudar={(v) => mudar({ busca: v })}
              className="col-span-2 w-full min-w-0 sm:min-w-64 sm:flex-1"
            />
            <Botao variante="contorno" onPress={() => setFiltrosAbertos(true)} className="shrink-0 px-3 sm:px-4 lg:hidden">
              <FadersHorizontalIcon aria-hidden className="size-5" />Filtros{etiquetas.length > 0 && ` (${etiquetas.length})`}
            </Botao>
            <Escolha
              rotulo="Ordenar por"
              opcoes={ORDENS}
              valor={ordem}
              aoMudar={(v) => mudar({ ordem: v === 'recente' ? null : String(v) })}
              className="min-w-0 sm:w-48 sm:flex-none"
            />
          </div>

          {etiquetas.length > 0 && (
            <ul aria-label="Filtros aplicados" className="mt-4 flex flex-wrap gap-2">
              {etiquetas.map(([chave, texto]) => (
                <li key={chave}>
                  <Button aria-label={`Remover filtro: ${texto}`} onPress={() => mudar({ [chave]: null })} className="flex min-h-10 items-center gap-2 rounded-full bg-lavado py-1 pr-2.5 pl-3.5 text-left text-sm font-semibold hover:bg-rejunte sm:min-h-9">
                    {texto}<XIcon aria-hidden weight="bold" className="size-3.5 shrink-0" />
                  </Button>
                </li>
              ))}
              <li><Button onPress={limpar} className="min-h-10 rounded-full px-3 text-sm font-semibold underline underline-offset-4 hover:bg-lavado sm:min-h-9">Limpar filtros</Button></li>
            </ul>
          )}

          {!despesas ? <div className="mt-6"><CarregandoLista /></div> : (
            <>
              <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <p role="status" className="text-lg">
                  <strong>{plural(lista.length, 'despesa', 'despesas')}</strong>
                  {lista.length > 0 && <>, somando <strong className="numeros">{moeda(somar(lista))}</strong></>}
                </p>
                {lista.length > 0 && (
                  <Botao variante="contorno" onPress={baixar}><DownloadSimpleIcon aria-hidden className="size-5" />Baixar planilha</Botao>
                )}
              </div>
              {lista.length === 0 ? (
                <Aviso titulo="Nenhuma despesa com esses critérios" acao={<Botao variante="contorno" onPress={limpar}>Limpar busca e filtros</Botao>}>
                  Tente uma palavra mais curta ou retire um dos filtros.
                </Aviso>
              ) : (
                <>
                  <ListaDespesas despesas={visiveis} />
                  <Paginas atual={pagina} total={paginas} aoMudar={(n) => {
                    setParams((p) => { const q = new URLSearchParams(p); q.set('pagina', String(n)); return q })
                    window.scrollTo({ top: 0 })
                  }} />
                </>
              )}
            </>
          )}
        </div>
      </div>

      <Janela aberta={filtrosAbertos} aoFechar={() => setFiltrosAbertos(false)} titulo="Filtrar despesas">
        <div className="flex flex-col gap-5">{filtros}</div>
        <Botao onPress={() => setFiltrosAbertos(false)} className="mt-6 w-full">Mostrar {plural(lista.length, 'despesa', 'despesas')}</Botao>
      </Janela>
    </div>
  )
}
