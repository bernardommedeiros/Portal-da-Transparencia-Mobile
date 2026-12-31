import NumberFlow from '@number-flow/react'
import { ArrowRightIcon, CaretDownIcon, CheckIcon, MagnifyingGlassIcon } from '@phosphor-icons/react'
import { useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Button, Label, ListBox, ListBoxItem, Popover, Select, SelectValue, ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import { Link, useNavigate } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { Divisao } from '@/components/Divisao'
import { ListaDespesas } from '@/components/ListaDespesas'
import { Meses } from '@/components/Meses'
import { Painel, PainelCarregando } from '@/components/Painel'
import { Botao } from '@/components/ui/Botao'
import { Aviso, Falha, Vulto } from '@/components/ui/Estados'
import { caixaCampo, elo, popoverCls } from '@/components/ui/estilos'
import { useAssistente } from '@/hooks/useAssistente'
import { useDespesas } from '@/hooks/dados'
import { useTitulo } from '@/hooks/useTitulo'
import { agrupar, limitar, porMes, repartir, somar, type Grupo } from '@/lib/analise'
import { ENTIDADES } from '@/lib/entidades'
import { moeda, plural } from '@/lib/formato'
import { cn } from '@/lib/utils'
import type { Despesa, TipoEntidade } from '@/types/api.types'

const INTERVALO_DESTAQUE = 7_000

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

function SeletorDeGrupo({
  grupos,
  partes,
  indice,
  tipo,
  aoEscolher,
  aoAbrirMudar,
  aoInteragir,
}: {
  grupos: Grupo[]
  partes: number[]
  indice: number
  tipo: TipoEntidade
  aoEscolher: (indice: number) => void
  aoAbrirMudar?: (aberto: boolean) => void
  aoInteragir?: (ativo: boolean) => void
}) {
  const atual = grupos[indice]
  if (grupos.length <= 1) {
    return (
      <div className="mt-3 flex min-h-[2.4em] items-center gap-3 font-display text-[clamp(1.375rem,0.87rem+2vw,2.325rem)] leading-[1.15] font-bold">
        <Azulejo de={atual} className="size-[1.1em] shrink-0" />
        <span>{atual.nome}</span>
      </div>
    )
  }

  return (
    <div className="mt-3 min-h-[2.4em] text-[clamp(1.375rem,0.87rem+2vw,2.325rem)] leading-[1.15]">
      <Select
        selectedKey={String(indice)}
        onOpenChange={aoAbrirMudar}
        onSelectionChange={(k) => { if (k !== null) aoEscolher(Number(k)) }}
      >
        <Label className="sr-only">{tipo === 'orgao' ? 'Escolher órgão' : 'Escolher fornecedor'}</Label>
        <Button
          onHoverChange={aoInteragir}
          onFocusChange={aoInteragir}
          className="group -mx-2 inline-flex min-h-11 max-w-[calc(100%+1rem)] items-center gap-2.5 rounded-controle px-2 py-1 text-left font-display font-bold text-tinta transition-colors hover:bg-lavado pressed:bg-lavado"
        >
          <SelectValue className="flex min-w-0 items-center gap-3">
            {() => (
              <>
                <Azulejo de={atual} className="size-[1.1em] shrink-0" />
                <span className="min-w-0">{atual.nome}</span>
              </>
            )}
          </SelectValue>
          <CaretDownIcon aria-hidden weight="bold" className="size-[0.58em] shrink-0 text-tinta-media transition-transform duration-150 group-aria-expanded:rotate-180" />
        </Button>
        <Popover
          placement="bottom start"
          className={cn(popoverCls, 'min-w-[min(22rem,calc(100vw-2rem))]')}
        >
          <ListBox
            items={grupos.map((g, i) => ({ ...g, chave: String(i), parte: partes[i] }))}
            className="max-h-80 overflow-auto p-1.5 outline-none"
          >
            {(item) => (
              <ListBoxItem
                id={item.chave}
                textValue={item.nome}
                className="group flex min-h-11 items-center gap-3 rounded-md px-2.5 py-1.5 font-sans text-base font-normal text-tinta outline-none focus:bg-lavado selected:font-semibold"
              >
                <Azulejo de={item} className="size-7 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block leading-tight">{item.nome}</span>
                  <span className="numeros block text-sm font-normal text-tinta-media">R$ {item.parte} de cada R$ 100</span>
                </span>
                <CheckIcon aria-hidden weight="bold" className="invisible size-4 shrink-0 group-selected:visible" />
              </ListBoxItem>
            )}
          </ListBox>
        </Popover>
      </Select>
    </div>
  )
}

function Abertura({ despesas }: { despesas: Despesa[] }) {
  const [tipo, setTipo] = useState<TipoEntidade>('orgao')
  const [destaque, setDestaque] = useState(0)
  const [fixado, setFixado] = useState(false)
  const [apontado, setApontado] = useState<number>()
  const [aberto, setAberto] = useState(false)
  const [sobreSeletor, setSobreSeletor] = useState(false)
  const aguardarInteracao = useRef(false)
  const [visivel, setVisivel] = useState(() => (typeof document === 'undefined' ? true : !document.hidden))
  const reduzido = useReducedMotion()
  const navegar = useNavigate()
  const grupos = useMemo(() => limitar(agrupar(despesas, tipo)), [despesas, tipo])
  const partes = useMemo(() => repartir(grupos), [grupos])
  const indiceDestaque = destaque < grupos.length ? destaque : 0
  const ativo = apontado ?? (fixado ? indiceDestaque : undefined)
  const indiceSeguro = apontado !== undefined && apontado < grupos.length ? apontado : indiceDestaque
  const atual = grupos[indiceSeguro]
  const { rota } = ENTIDADES[tipo]

  const aoApontarSeguro = (i: number | undefined) => {
    if (i !== undefined && (aberto || aguardarInteracao.current)) return
    setApontado(i)
  }

  const bloquearHoverAteInteragir = () => {
    aguardarInteracao.current = true
  }

  const aoAbrirMudar = (proximo: boolean) => {
    if (!proximo) bloquearHoverAteInteragir()
    setAberto(proximo)
  }

  useEffect(() => {
    if (aberto) return
    const liberar = () => { aguardarInteracao.current = false }
    window.addEventListener('pointermove', liberar, { passive: true })
    window.addEventListener('keydown', liberar)
    return () => {
      window.removeEventListener('pointermove', liberar)
      window.removeEventListener('keydown', liberar)
    }
  }, [aberto])

  useEffect(() => {
    const aoMudar = () => setVisivel(!document.hidden)
    document.addEventListener('visibilitychange', aoMudar)
    return () => document.removeEventListener('visibilitychange', aoMudar)
  }, [])

  // Para a rotação quando a pessoa escolhe manualmente, abre o menu, foca/aponta ou reduz movimento.
  useEffect(() => {
    if (grupos.length <= 1 || reduzido || fixado || aberto || sobreSeletor || apontado !== undefined || !visivel) return
    const id = window.setTimeout(() => {
      setDestaque((d) => (d + 1) % grupos.length)
    }, INTERVALO_DESTAQUE)
    return () => window.clearTimeout(id)
  }, [grupos.length, reduzido, fixado, aberto, sobreSeletor, apontado, visivel, indiceDestaque, tipo])

  return (
    <section className={heroi}>
      <div className={heroiTexto}>
        <h1 className="text-[clamp(2.25rem,1.4rem+3.2vw,3.75rem)] leading-[1.02]">
          De cada R$ 100 gastos,{' '}
          <NumberFlow value={partes[indiceSeguro]} locales="pt-BR" prefix="R$ " className="[--number-flow-mask-height:0.05em]" /> foram para
          <span className="sr-only"> {atual.nome}</span>
        </h1>
        <SeletorDeGrupo
          grupos={grupos}
          partes={partes}
          indice={indiceSeguro}
          tipo={tipo}
          aoEscolher={(i) => { bloquearHoverAteInteragir(); setDestaque(i); setFixado(true); setApontado(undefined) }}
          aoAbrirMudar={aoAbrirMudar}
          aoInteragir={setSobreSeletor}
        />
        <Painel
          grupos={grupos}
          divisao={tipo}
          ativo={ativo}
          aoApontar={aoApontarSeguro}
          aoAbrir={(g) => navegar(g.id === null ? rota : `${rota}/${g.id}`)}
          className="-mx-5 mt-4 md:-mx-8 lg:hidden"
        />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 lg:mt-4">
          <ToggleButtonGroup
            aria-label="Dividir o painel por"
            selectionMode="single"
            disallowEmptySelection
            selectedKeys={[tipo]}
            onSelectionChange={([k]) => { setTipo(k as TipoEntidade); setDestaque(0); setFixado(false); setApontado(undefined) }}
            className="flex rounded-controle border border-rejunte-forte p-1"
          >
            {([['orgao', 'Quem gastou'], ['fornecedor', 'Quem recebeu']] as const).map(([id, nome]) => (
              <ToggleButton key={id} id={id} className="min-h-11 rounded-[0.3rem] px-3 font-semibold transition-colors hover:bg-lavado selected:bg-tinta selected:text-louca">
                {nome}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <p className="text-tinta-media">Total: <strong className="numeros text-tinta">{moeda(somar(despesas))}</strong></p>
        </div>
        <div className="mt-3"><Divisao grupos={grupos} tipo={tipo} ativo={ativo} aoApontar={aoApontarSeguro} /></div>
      </div>
      <Painel
        grupos={grupos}
        divisao={tipo}
        ativo={ativo}
        aoApontar={aoApontarSeguro}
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
            Cada despesa mostra <strong>quem gastou</strong> (o órgão), <strong>quem recebeu</strong> (o fornecedor), o valor e a data em que o gasto aconteceu. Quando há comprovante, a nota ou o recibo abre na mesma página.
          </p>
          <p>
            Hoje, {despesas.length === 1
              ? (comComprovante === 1 ? 'a única despesa tem comprovante anexado.' : 'a única despesa ainda não tem comprovante anexado.')
              : `${comComprovante === 0 ? 'nenhuma' : comComprovante.toLocaleString('pt-BR')} das ${plural(despesas.length, 'despesa', 'despesas')} ${comComprovante <= 1 ? 'tem' : 'têm'} comprovante anexado.`}{' '}
            <Link to="/despesas?comprovante=nao" className={elo}>Ver as que estão sem comprovante</Link>
          </p>
        </div>
      </section>
    </>
  )
}

function Procurar() {
  const assistente = useAssistente()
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
      {assistente && (
        <div className="faixa -mt-3 flex flex-col gap-x-4 gap-y-1 pb-6 sm:flex-row sm:flex-wrap sm:items-center">
          <span className="text-[#b9c8c3]">Ou pergunte com suas palavras:</span>
          {['Qual órgão mais gastou nos últimos 12 meses?', 'Quanto foi gasto com merenda?'].map((p) => (
            <Button key={p} onPress={() => assistente.perguntar(p)} className="min-h-11 self-start rounded-controle text-left font-semibold underline underline-offset-4 hover:decoration-2 focus-visible:outline-(--az-2)">{p}</Button>
          ))}
        </div>
      )}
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
