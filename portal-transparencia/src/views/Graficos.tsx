import { useMemo, useState } from 'react'
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import { Link, useSearchParams } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { Acumulado } from '@/components/graficos/Acumulado'
import { Quadro } from '@/components/graficos/Base'
import { Calor } from '@/components/graficos/Calor'
import { Caminho } from '@/components/graficos/Caminho'
import { Faixas } from '@/components/graficos/Faixas'
import { Pizza } from '@/components/graficos/Pizza'
import { Botao } from '@/components/ui/Botao'
import { Escolha } from '@/components/ui/Campos'
import { Aviso, Falha, Vulto } from '@/components/ui/Estados'
import { useDespesas, useOrgaos } from '@/hooks/dados'
import { useTitulo } from '@/hooks/useTitulo'
import { acumular, agrupar, fluxos, limitar, porFaixa, porMes, somar, ultimosMeses } from '@/lib/analise'
import { chaveMes, moeda, nomeMes, plural, porcento } from '@/lib/formato'
import type { Despesa, TipoEntidade } from '@/types/api.types'

const TODOS = 'todos'
const PERIODOS = [
  { id: '12', nome: 'Últimos 12 meses' },
  { id: '6', nome: 'Últimos 6 meses' },
  { id: '3', nome: 'Últimos 3 meses' },
]

export default function Graficos() {
  useTitulo('Gráficos')
  const { data: despesas, error, refetch } = useDespesas()
  const { data: orgaos = [] } = useOrgaos()
  const [params, setParams] = useSearchParams()
  const quantosMeses = Number(PERIODOS.find((p) => p.id === params.get('meses'))?.id ?? 12)
  const orgao = params.get('orgao')

  const mudar = (chave: string, valor: string | null) => setParams((atual) => {
    const p = new URLSearchParams(atual)
    if (valor) p.set(chave, valor)
    else p.delete(chave)
    return p
  }, { replace: true })

  const recorte = useMemo(() => {
    const janela = ultimosMeses(quantosMeses)
    const inicio = janela[0]
    const fim = janela.at(-1)!
    return (despesas ?? []).filter((d) => {
      const mes = chaveMes(d.data_despesa)
      return mes >= inicio && mes <= fim && (!orgao || String(d.orgao_id) === orgao)
    })
  }, [despesas, quantosMeses, orgao])

  if (error && !despesas) return <Falha erro={error} tentar={refetch} />

  return (
    <div className="faixa py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="text-4xl sm:text-5xl">Gráficos</h1>
        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto lg:grid-cols-[minmax(0,14rem)_minmax(0,18rem)]">
          <Escolha rotulo="Período" opcoes={PERIODOS} valor={String(quantosMeses)} aoMudar={(v) => mudar('meses', v === '12' ? null : String(v))} />
          <Escolha
            rotulo="Órgão"
            placeholder="Carregando…"
            opcoes={[{ id: TODOS, nome: 'Todos os órgãos' }, ...orgaos.map((o) => ({ id: String(o.id), nome: o.name, marca: <Azulejo de={o} className="size-7" /> }))]}
            valor={orgao ?? TODOS}
            aoMudar={(v) => mudar('orgao', v === TODOS ? null : String(v))}
          />
        </div>
      </div>
      {!despesas ? <Carregando /> : recorte.length === 0 ? (
        <Aviso titulo="Nenhuma despesa neste recorte" acao={<Botao variante="contorno" onPress={() => setParams({}, { replace: true })}>Ver todos os órgãos em 12 meses</Botao>}>
          Escolha um período maior ou outro órgão.
        </Aviso>
      ) : <Quadros despesas={recorte} quantosMeses={quantosMeses} orgao={orgao} />}
    </div>
  )
}

function Quadros({ despesas, quantosMeses, orgao }: { despesas: Despesa[]; quantosMeses: number; orgao: string | null }) {
  const [divisao, setDivisao] = useState<TipoEntidade>('orgao')
  // Com um órgão só, dividir por órgão daria uma fatia única.
  const tipo = orgao ? 'fornecedor' : divisao
  const total = somar(despesas)
  const fatias = useMemo(() => limitar(agrupar(despesas, tipo), 5), [despesas, tipo])
  const caminhos = useMemo(() => fluxos(despesas), [despesas])
  const faixas = useMemo(() => porFaixa(despesas), [despesas])
  const meses = useMemo(() => acumular(porMes(despesas, quantosMeses)), [despesas, quantosMeses])

  const maior = despesas.reduce((a, b) => (Number(b.valor) > Number(a.valor) ? b : a))
  const metade = meses.find((m) => m.acumulado >= total / 2) ?? meses.at(-1)!
  const comum = faixas.reduce((a, b) => (b.quantidade > a.quantidade ? b : a))
  const maiorCaminho = caminhos.find((f) => f.de.id !== null && f.para.id !== null)
  const [lider] = fatias

  return (
    <>
      <dl className="mt-10 grid grid-cols-1 gap-x-4 gap-y-5 border-y py-6 min-[23rem]:grid-cols-2 sm:gap-x-6 sm:gap-y-6 lg:grid-cols-4 [&_dd]:font-display [&_dd]:text-lg [&_dd]:font-bold min-[23rem]:[&_dd]:text-xl sm:[&_dd]:text-2xl [&_dt]:text-sm [&_dt]:text-tinta-media">
        <div><dt>Total no período</dt><dd className="numeros">{moeda(total)}</dd></div>
        <div><dt>Despesas</dt><dd className="numeros">{despesas.length.toLocaleString('pt-BR')}</dd></div>
        <div><dt>Valor médio</dt><dd className="numeros">{moeda(total / despesas.length)}</dd></div>
        <div>
          <dt>Maior despesa</dt>
          <dd className="numeros"><Link to={`/despesas/${maior.id}`} className="underline decoration-rejunte-forte decoration-2 underline-offset-4 hover:decoration-tinta">{moeda(Number(maior.valor))}</Link></dd>
        </div>
      </dl>

      <div className="mt-14 grid gap-x-16 gap-y-20 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Quadro
          id="g-pizza"
          titulo="Divisão do gasto"
          achado={<><strong>{lider.nome}</strong> {tipo === 'orgao' ? 'gastou' : 'recebeu'} {porcento(total ? lider.total / total : 0)} do total.</>}
        >
          {!orgao && (
            <ToggleButtonGroup
              aria-label="Dividir a pizza por"
              selectionMode="single"
              disallowEmptySelection
              selectedKeys={[divisao]}
              onSelectionChange={([k]) => setDivisao(k as TipoEntidade)}
              className="mb-4 flex w-max max-w-full rounded-controle border border-rejunte-forte p-1"
            >
              {([['orgao', 'Quem gastou'], ['fornecedor', 'Quem recebeu']] as const).map(([id, nome]) => (
                <ToggleButton key={id} id={id} className="min-h-11 rounded-[0.3rem] px-3 font-semibold transition-colors hover:bg-lavado selected:bg-tinta selected:text-louca">{nome}</ToggleButton>
              ))}
            </ToggleButtonGroup>
          )}
          <Pizza key={tipo} grupos={fatias} tipo={tipo} />
        </Quadro>

        <Quadro id="g-acumulado" titulo="Gasto acumulado" achado={<>Metade do valor do período já tinha sido gasta até <strong>{nomeMes(metade.mes).toLowerCase()}</strong>.</>}>
          <Acumulado meses={meses} />
        </Quadro>

        {/* Com um órgão só, o diagrama repetiria a pizza. */}
        {!orgao && (
          <Quadro
            id="g-caminho"
            titulo="O caminho do dinheiro"
            className="lg:col-span-2"
            achado={maiorCaminho && <>O maior volume saiu de <strong>{maiorCaminho.de.nome}</strong> para <strong>{maiorCaminho.para.nome}</strong>: <span className="numeros">{moeda(maiorCaminho.total)}</span>.</>}
          >
            <Caminho fluxos={caminhos} />
          </Quadro>
        )}

        <Quadro id="g-calor" titulo={orgao ? 'Quem recebeu em cada mês' : 'Quem gastou em cada mês'} className="lg:col-span-2" achado="Quanto mais forte a cor, maior o valor gasto no mês.">
          <Calor despesas={despesas} tipo={orgao ? 'fornecedor' : 'orgao'} quantosMeses={quantosMeses} filtro={orgao ? `orgao=${orgao}` : undefined} />
        </Quadro>

        <Quadro
          id="g-faixas"
          titulo="Tamanho das despesas"
          className="lg:col-span-2"
          achado={<>A faixa mais comum é <strong>{comum.faixa.toLowerCase()}</strong> reais, com {plural(comum.quantidade, 'despesa', 'despesas')}.</>}
        >
          <div className="max-w-3xl"><Faixas faixas={faixas} /></div>
        </Quadro>
      </div>
    </>
  )
}

function Carregando() {
  return (
    <div role="status" aria-label="Carregando os gráficos" className="mt-10 grid gap-12 lg:grid-cols-2">
      <Vulto className="h-20 lg:col-span-2" /><Vulto className="h-80" /><Vulto className="h-80" /><Vulto className="h-96 lg:col-span-2" />
    </div>
  )
}
