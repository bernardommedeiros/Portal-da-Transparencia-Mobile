import { ArrowLeftIcon, PencilSimpleIcon, TrashIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { Divisao } from '@/components/Divisao'
import { EntidadeForm } from '@/components/EntidadeForm'
import { ListaDespesas } from '@/components/ListaDespesas'
import { Meses } from '@/components/Meses'
import { Painel } from '@/components/Painel'
import { Botao } from '@/components/ui/Botao'
import { Aviso, CarregandoLista, Falha } from '@/components/ui/Estados'
import { elo } from '@/components/ui/estilos'
import { Confirmar } from '@/components/ui/Janela'
import { useDespesas, useExcluir, useFornecedores, useOrgaos } from '@/hooks/dados'
import { useSessao } from '@/hooks/useSessao'
import { useTitulo } from '@/hooks/useTitulo'
import { agrupar, limitar, porMes, somar } from '@/lib/analise'
import { vestir } from '@/lib/azulejo'
import { ENTIDADES } from '@/lib/entidades'
import { ordenarDespesas } from '@/lib/filtros'
import { moeda, plural, porcento } from '@/lib/formato'
import { cn } from '@/lib/utils'
import { fornecedoresService, orgaosService } from '@/services/portal'
import type { Despesa, Fornecedor, Orgao, TipoEntidade } from '@/types/api.types'
import NaoEncontrada from '@/views/NaoEncontrada'

export default function Entidade({ tipo }: { tipo: TipoEntidade }) {
  const id = Number(useParams().id)
  const { titulo, rota, verbo } = ENTIDADES[tipo]
  const orgaos = useOrgaos()
  const fornecedores = useFornecedores()
  const cadastro = tipo === 'orgao' ? orgaos : fornecedores
  const despesas = useDespesas()
  const atual = cadastro.data?.find((e) => e.id === id)
  const [saindo, setSaindo] = useState(false)
  useTitulo(atual?.name)

  const falhou = [cadastro, despesas].find((q) => q.error && !q.data)
  if (falhou) return <Falha erro={falhou.error} tentar={() => { void cadastro.refetch(); void despesas.refetch() }} />
  if (!cadastro.data || !despesas.data || (saindo && !atual)) return <div className="faixa py-10"><CarregandoLista linhas={5} /></div>
  if (!atual) return <NaoEncontrada />

  const minhas = despesas.data.filter((d) => d[tipo].id === id)
  const total = somar(minhas)
  const geral = somar(despesas.data)
  const posicao = agrupar(despesas.data, tipo).findIndex((g) => g.id === id) + 1

  return (
    <article style={vestir(atual)}>
      <header className="overflow-hidden bg-(--cor) text-(--cor-t)">
        <div className="faixa flex items-stretch justify-between gap-8">
          <div className="py-6 lg:py-10">
            <Link to={rota} className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-controle px-1 font-semibold underline-offset-4 hover:underline focus-visible:outline-current">
              <ArrowLeftIcon aria-hidden weight="bold" className="size-4" />{titulo}
            </Link>
            <h1 className="mt-2 max-w-3xl text-4xl sm:text-5xl">{atual.name}</h1>
            {'document' in atual && <p className="numeros mt-2 text-lg">{String(atual.document)}</p>}
            {'document' in atual && String(atual.document).includes('*') && <p className="mt-1">O CPF aparece incompleto para proteger a pessoa.</p>}
            <p className="mt-5 max-w-xl text-lg">
              {minhas.length === 0 ? 'Ainda não tem despesas registradas.' : (
                <>
                  {verbo === 'gastou' ? 'Gastou' : 'Recebeu'} <strong className="numeros">{moeda(total)}</strong> em {plural(minhas.length, 'despesa', 'despesas')}, {porcento(geral ? total / geral : 0)} de tudo o que foi registrado. É o {posicao === 1 ? '' : `${posicao}º `}{ENTIDADES[tipo].um} que mais {verbo}.
                </>
              )}
            </p>
          </div>
          <Azulejo de={atual} className="-mr-8 hidden h-auto w-72 self-end md:block" />
        </div>
      </header>

      <Gestao tipo={tipo} atual={atual} vinculos={minhas.length} aoSair={() => setSaindo(true)} />
      {minhas.length === 0
        ? <div className="faixa"><Aviso titulo="Nada por aqui ainda">As despesas ligadas a este {ENTIDADES[tipo].um} vão aparecer nesta página.</Aviso></div>
        : <Analise key={id} tipo={tipo} id={id} despesas={minhas} />}
    </article>
  )
}

function Gestao({ tipo, atual, vinculos, aoSair }: { tipo: TipoEntidade; atual: Orgao | Fornecedor; vinculos: number; aoSair: () => void }) {
  const { usuario } = useSessao()
  const navegar = useNavigate()
  const [aberta, setAberta] = useState<'editar' | 'excluir'>()
  const { um, rota } = ENTIDADES[tipo]
  const excluir = useExcluir(
    tipo === 'orgao' ? 'orgaos' : 'fornecedores',
    tipo === 'orgao' ? orgaosService.excluir : fornecedoresService.excluir,
    `${tipo === 'orgao' ? 'Órgão' : 'Fornecedor'} excluído.`,
    () => { aoSair(); navegar(rota, { replace: true }) },
  )
  if (!usuario) return null

  return (
    <div className="border-b">
      <div className="faixa flex flex-wrap items-center gap-3 py-3">
        <Botao variante="contorno" onPress={() => setAberta('editar')}><PencilSimpleIcon aria-hidden className="size-5" />Editar</Botao>
        {vinculos === 0
          ? <Botao variante="texto" className="text-perigo" onPress={() => setAberta('excluir')}><TrashIcon aria-hidden className="size-5" />Excluir</Botao>
          : <p className="text-sm text-tinta-media">Só dá para excluir um {um} sem despesas.</p>}
      </div>
      <EntidadeForm tipo={tipo} atual={atual} aberta={aberta === 'editar'} aoFechar={() => setAberta(undefined)} />
      <Confirmar
        aberta={aberta === 'excluir'}
        aoFechar={() => setAberta(undefined)}
        titulo={`Excluir este ${um}?`}
        texto={`“${atual.name}” será apagado. Não dá para desfazer.`}
        acao={`Excluir ${um}`}
        pendente={excluir.isPending}
        aoConfirmar={() => excluir.mutate(atual.id, { onError: () => setAberta(undefined) })}
      />
    </div>
  )
}

function Analise({ tipo, id, despesas }: { tipo: TipoEntidade; id: number; despesas: Despesa[] }) {
  const { outro, dividido } = ENTIDADES[tipo]
  const [apontado, setApontado] = useState<number>()
  const navegar = useNavigate()
  const grupos = useMemo(() => limitar(agrupar(despesas, outro)), [despesas, outro])
  const meses = useMemo(() => porMes(despesas), [despesas])
  const recentes = useMemo(() => ordenarDespesas(despesas, 'recente').slice(0, 6), [despesas])
  const filtro = `${tipo}=${id}`

  return (
    <div className="faixa mt-12 space-y-20">
      <section aria-labelledby="t-divisao" className="grid items-center gap-x-16 gap-y-6 lg:grid-cols-[26rem_minmax(0,1fr)]">
        <div className="lg:order-2">
          <h2 id="t-divisao" className="text-3xl">{dividido}</h2>
          <p className="mt-2 mb-4 text-tinta-media">Cada azulejo é 1% do total.</p>
          <Divisao grupos={grupos} tipo={outro} ativo={apontado} aoApontar={setApontado} />
        </div>
        <Painel
          grupos={grupos}
          divisao={filtro}
          ativo={apontado}
          aoApontar={setApontado}
          aoAbrir={(g) => navegar(g.id === null ? ENTIDADES[outro].rota : `${ENTIDADES[outro].rota}/${g.id}`)}
          className="w-full max-w-md"
        />
      </section>
      <div className="grid gap-x-16 gap-y-16 lg:grid-cols-[6fr_7fr]">
        <section aria-labelledby="t-meses">
          <h2 id="t-meses" className="mb-2 text-3xl">Mês a mês</h2>
          <Meses meses={meses} filtro={filtro} />
        </section>
        <section aria-labelledby="t-recentes">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="t-recentes" className="text-3xl">Mais recentes</h2>
            <Link to={`/despesas?${filtro}`} className={cn(elo, 'shrink-0')}>Ver todas</Link>
          </div>
          <ListaDespesas despesas={recentes} sem={tipo} />
        </section>
      </div>
    </div>
  )
}
