import NumberFlow from '@number-flow/react'
import { ArrowRightIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useMemo, useState, type FormEvent } from 'react'
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import { Link, useNavigate } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { Divisao } from '@/components/Divisao'
import { ListaDespesas } from '@/components/ListaDespesas'
import { Meses } from '@/components/Meses'
import { Painel, PainelCarregando } from '@/components/Painel'
import { Botao } from '@/components/ui/Botao'
import { Aviso, Falha, Vulto } from '@/components/ui/Estados'
import { caixaCampo, elo } from '@/components/ui/estilos'
import { useDespesas } from '@/hooks/dados'
import { useTitulo } from '@/hooks/useTitulo'
import { agrupar, limitar, porMes, repartir, somar } from '@/lib/analise'
import { ENTIDADES } from '@/lib/entidades'
import { moeda, plural } from '@/lib/formato'
import { cn } from '@/lib/utils'
import type { Despesa, TipoEntidade } from '@/types/api.types'

const heroi = 'grid lg:grid-cols-[minmax(0,1fr)_min(50vw,calc(100svh-4rem),46rem)]'
const heroiTexto = 'px-5 py-8 md:px-8 lg:py-10 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-12'

export function Inicio() {
  useTitulo()
  const { data: despesas, error, refetch } = useDespesas()
  if (error && !despesas) return <Falha erro={error} tentar={refetch} />
  if (!despesas) return <Carregando />
  if (despesas.length === 0) {
    return (
      <div className="faixa">
        <h1 className="sr-only">Portal da Transparência</h1>
        <Aviso titulo="Ainda não há despesas registradas">Assim que a primeira for cadastrada, o painel começa a se formar aqui.</Aviso>
      </div>
    )
  }
  return (
    <>
      <Abertura despesas={despesas} />
      <Detalhes despesas={despesas} />
    </>
  )
}

function Abertura({ despesas }: { despesas: Despesa[] }) {
  const [tipo, setTipo] = useState<TipoEntidade>('orgao')
  const [apontado, setApontado] = useState<number>()
  const navegar = useNavigate()
  const grupos = useMemo(() => limitar(agrupar(despesas, tipo)), [despesas, tipo])
  const partes = useMemo(() => repartir(grupos), [grupos])
  const foco = apontado ?? 0
  const { rota } = ENTIDADES[tipo]

  return (
    <section className={heroi}>
      <div className={heroiTexto}>
        <h1 className="text-[clamp(2.25rem,1.4rem+3.2vw,3.75rem)] leading-[1.02]">
          De cada R$ 100 gastos,{' '}
          <NumberFlow value={partes[foco]} locales="pt-BR" prefix="R$ " className="[--number-flow-mask-height:0.05em]" /> foram para
          <span className="mt-3 flex min-h-[2.4em] items-start gap-3 text-[0.62em] leading-[1.15] lg:min-h-[1.3em]">
            <Azulejo id={grupos[foco].id} className="mt-[0.05em] size-[1.1em]" />
            {grupos[foco].nome}
          </span>
        </h1>
        <Painel
          grupos={grupos}
          divisao={tipo}
          ativo={apontado}
          aoApontar={setApontado}
          aoAbrir={(g) => navegar(g.id === null ? rota : `${rota}/${g.id}`)}
          className="-mx-5 mt-4 md:-mx-8 lg:hidden"
        />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 lg:mt-4">
          <ToggleButtonGroup
            aria-label="Dividir o painel por"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[tipo]}
            onSelectionChange={([k]) => { setTipo(k as TipoEntidade); setApontado(undefined) }}
            className="flex rounded-controle border border-rejunte-forte p-1"
          >
            {([['orgao', 'Quem gastou'], ['fornecedor', 'Quem recebeu']] as const).map(([id, nome]) => (
              <ToggleButton key={id} id={id} className="min-h-10 rounded-[0.3rem] px-3 font-semibold transition-colors hover:bg-lavado selected:bg-tinta selected:text-louca">
                {nome}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <p className="text-tinta-media">Total: <strong className="numeros text-tinta">{moeda(somar(despesas))}</strong></p>
        </div>
        <div className="mt-3"><Divisao grupos={grupos} tipo={tipo} ativo={apontado} aoApontar={setApontado} /></div>
      </div>
      <Painel
        grupos={grupos}
        divisao={tipo}
        ativo={apontado}
        aoApontar={setApontado}
        aoAbrir={(g) => navegar(g.id === null ? rota : `${rota}/${g.id}`)}
        className="hidden self-start lg:grid"
      />
    </section>
  )
}

function Detalhes({ despesas }: { despesas: Despesa[] }) {
  const maiores = useMemo(() => [...despesas].sort((a, b) => Number(b.valor) - Number(a.valor)).slice(0, 5), [despesas])
  const meses = useMemo(() => porMes(despesas), [despesas])
  const comComprovante = despesas.filter((d) => d.comprovante_path).length

  return (
    <>
      <Procurar />
      <div className="faixa mt-16 grid gap-x-16 gap-y-16 lg:grid-cols-[7fr_6fr]">
        <section aria-labelledby="t-meses">
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <h2 id="t-meses" className="text-3xl">Mês a mês</h2>
            <Link to="/graficos" className={cn(elo, 'shrink-0')}>Ver mais gráficos</Link>
          </div>
          <Meses meses={meses} />
        </section>
        <section aria-labelledby="t-maiores">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="t-maiores" className="text-3xl">Maiores despesas</h2>
            <Link to="/despesas?ordem=maior" className={cn(elo, 'shrink-0')}>Ver todas</Link>
          </div>
          <ListaDespesas despesas={maiores} />
        </section>
      </div>
      <section aria-labelledby="t-fiscalizar" className="faixa mt-20 grid gap-x-16 gap-y-6 lg:grid-cols-[6fr_7fr]">
        <h2 id="t-fiscalizar" className="text-3xl">Como conferir um gasto</h2>
        <div className="space-y-4 text-lg">
          <p>
            Cada despesa mostra <strong>quem gastou</strong> (o órgão), <strong>quem recebeu</strong> (o fornecedor), o valor e a data em que foi registrada. Quando há comprovante, a nota ou o recibo abre na mesma página.
          </p>
          <p>
            Hoje, {comComprovante === 0 ? 'nenhuma' : comComprovante.toLocaleString('pt-BR')} das {plural(despesas.length, 'despesa', 'despesas')} tem comprovante anexado.{' '}
            <Link to="/despesas?comprovante=nao" className={elo}>Ver as que estão sem comprovante</Link>
          </p>
        </div>
      </section>
    </>
  )
}

function Procurar() {
  const navegar = useNavigate()
  const buscar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const termo = String(new FormData(e.currentTarget).get('busca')).trim()
    navegar(termo ? `/despesas?busca=${encodeURIComponent(termo)}` : '/despesas')
  }
  return (
    <section className="mt-12 bg-noite text-[#f6f9f8] lg:mt-0">
      <form role="search" onSubmit={buscar} className="faixa flex flex-col gap-4 py-8 lg:flex-row lg:items-center lg:gap-10">
        <label htmlFor="busca" className="font-display text-2xl leading-tight font-bold">O que você quer conferir?</label>
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <MagnifyingGlassIcon aria-hidden className="absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-[#47605a]" />
            <input id="busca" name="busca" type="search" placeholder="Merenda, medicamentos, transporte…" className={cn(caixaCampo, 'min-h-13 border-transparent bg-white pl-11 text-[#0c211e] placeholder:text-[#47605a] focus-visible:outline-(--az-2)')} />
          </div>
          <Botao type="submit" variante="contorno" className="min-h-13 border-transparent bg-white text-[#0c211e] hover:bg-[#e8efec] focus-visible:outline-(--az-2)">
            <span className="hidden sm:inline">Buscar</span><ArrowRightIcon role="img" aria-label="Buscar" weight="bold" className="size-5 sm:hidden" />
          </Botao>
        </div>
      </form>
    </section>
  )
}

function Carregando() {
  return (
    <div role="status" aria-label="Carregando o painel" className={heroi}>
      <div className={heroiTexto}>
        <Vulto className="h-12 w-4/5" /><Vulto className="mt-3 h-12 w-3/5" /><Vulto className="mt-5 h-8 w-2/3" />
        <PainelCarregando className="-mx-5 mt-8 md:-mx-8 lg:hidden" />
        <div className="mt-10 space-y-4">{Array.from({ length: 8 }, (_, i) => <Vulto key={i} className="h-7" />)}</div>
      </div>
      <PainelCarregando className="hidden self-start lg:grid" />
    </div>
  )
}
