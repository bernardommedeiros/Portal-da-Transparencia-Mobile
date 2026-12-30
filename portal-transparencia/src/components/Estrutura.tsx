import { BuildingsIcon, ChartPieSliceIcon, HouseIcon, MoonIcon, ReceiptIcon, SignInIcon, SignOutIcon, StorefrontIcon, SunIcon } from '@phosphor-icons/react'
import { Suspense, useEffect, useRef } from 'react'
import { Button } from 'react-aria-components'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { CarregandoLista } from '@/components/ui/Estados'
import { useSessao } from '@/hooks/useSessao'
import { useTema } from '@/hooks/useTema'
import { giro } from '@/lib/azulejo'
import { cn } from '@/lib/utils'

const NAVEGACAO = [
  { para: '/', nome: 'Início', Icone: HouseIcon },
  { para: '/graficos', nome: 'Gráficos', Icone: ChartPieSliceIcon },
  { para: '/despesas', nome: 'Despesas', Icone: ReceiptIcon },
  { para: '/orgaos', nome: 'Órgãos', Icone: BuildingsIcon },
  { para: '/fornecedores', nome: 'Fornecedores', Icone: StorefrontIcon },
]

function Marca() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-controle font-display text-lg leading-none font-bold">
      <span aria-hidden className="grid shrink-0 grid-cols-2 gap-px">
        {[1, 2, 3, 5].map((id) => <Azulejo key={id} de={{ id }} className="size-4" />)}
      </span>
      <span>Portal da<br className="sm:hidden" /> Transparência</span>
    </Link>
  )
}

function Cabecalho() {
  const { usuario, sair } = useSessao()
  const { escuro, alternar } = useTema()
  const { pathname, search } = useLocation()
  const acao = 'flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-controle px-1.5 sm:px-2.5 font-semibold hover:bg-lavado'

  return (
    <header className="sticky top-0 z-30 border-b bg-louca pt-[env(safe-area-inset-top)]">
      <div className="faixa flex h-16 items-center gap-1 sm:gap-6">
        <Marca />
        <nav aria-label="Principal" className="ml-4 hidden h-full gap-1 lg:flex">
          {NAVEGACAO.map(({ para, nome }) => (
            <NavLink
              key={para}
              to={para}
              end={para === '/'}
              className={({ isActive }) => cn(
                'flex items-center border-y-[3px] border-transparent px-3 font-semibold transition-colors',
                isActive ? 'border-b-tinta' : 'text-tinta-media hover:text-tinta',
              )}
            >
              {nome}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Button onPress={alternar} aria-label={escuro ? 'Usar tema claro' : 'Usar tema escuro'} className={acao}>
            {escuro ? <SunIcon aria-hidden className="size-5" /> : <MoonIcon aria-hidden className="size-5" />}
          </Button>
          {usuario ? (
            <Button onPress={sair} className={acao}>
              <SignOutIcon aria-hidden className="size-5" /> Sair
            </Button>
          ) : (
            <Link to="/entrar" state={{ voltar: pathname + search }} className={acao}>
              <SignInIcon aria-hidden className="size-5" /> Entrar
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}

function BarraInferior() {
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 border-t bg-louca pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-lg justify-between px-1">
        {NAVEGACAO.map(({ para, nome, Icone }) => (
          <li key={para}>
            <NavLink to={para} end={para === '/'} className="flex min-h-15 flex-col items-center justify-center gap-0.5 text-xs font-semibold">
              {({ isActive }) => (
                <>
                  <span className={cn('flex h-7 w-14 items-center justify-center rounded-full transition-colors', isActive && 'bg-tinta text-louca')}>
                    <Icone aria-hidden weight={isActive ? 'fill' : 'regular'} className="size-5" />
                  </span>
                  <span className={cn(!isActive && 'text-tinta-media')}>{nome}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Rodape() {
  return (
    <footer className="mt-20">
      <div aria-hidden className="flex h-10 overflow-hidden sm:h-14">
        {Array.from({ length: 64 }, (_, i) => <Azulejo key={i} de={{ id: ((i * 5) % 8) + 1 }} rotacao={giro(i)} className="size-10 sm:size-14" />)}
      </div>
      <div className="bg-noite text-[#f6f9f8]">
        <div className="faixa flex flex-col gap-4 py-8 pb-28 sm:flex-row sm:justify-between lg:pb-8">
          <p className="max-w-prose">
            Projeto de portfólio de Bernardo Medeiros. Os órgãos, fornecedores e valores são fictícios.
          </p>
          <ul className="flex gap-6 font-semibold">
            {[['Código do app', 'Mobile'], ['Código da API', 'API']].map(([nome, repo]) => (
              <li key={repo}>
                <a
                  href={`https://github.com/bernardommedeiros/Portal-da-Transparencia-${repo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block py-1 underline underline-offset-4 hover:decoration-2 focus-visible:outline-current"
                >
                  {nome}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  )
}

/** Página nova começa no topo e leva o foco junto; voltar no histórico não mexe na rolagem. */
function useTrocaDePagina() {
  const { pathname } = useLocation()
  const tipo = useNavigationType()
  const principal = useRef<HTMLElement>(null)
  const anterior = useRef(pathname)

  useEffect(() => {
    if (anterior.current === pathname) return
    anterior.current = pathname
    if (tipo !== 'POP') window.scrollTo(0, 0)
    principal.current?.focus({ preventScroll: true })
  }, [pathname, tipo])

  return principal
}

export function Estrutura() {
  const principal = useTrocaDePagina()
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#conteudo" className="sr-only z-50 bg-tinta px-4 py-3 font-semibold text-louca focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Ir para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo" ref={principal} tabIndex={-1} className="flex-1 focus-visible:outline-none">
        <Suspense fallback={<div className="faixa py-10"><CarregandoLista /></div>}><Outlet /></Suspense>
      </main>
      <Rodape />
      <BarraInferior />
    </div>
  )
}
