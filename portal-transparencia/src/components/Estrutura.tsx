import { BuildingsIcon, ChartPieSliceIcon, GithubLogoIcon, HouseIcon, MoonIcon, ReceiptIcon, SignInIcon, SignOutIcon, StorefrontIcon, SunIcon } from '@phosphor-icons/react'
import { Suspense, useEffect, useRef } from 'react'
import { Button } from 'react-aria-components'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { BarraInferior } from '@/components/BarraInferior'
import { LimiteDeErro } from '@/components/LimiteDeErro'
import { CarregandoLista } from '@/components/ui/Estados'
import { useBotaoVoltar } from '@/hooks/useBotaoVoltar'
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

function Rodape() {
  return (
    <footer className="mt-16">
      <div aria-hidden className="flex h-6 overflow-hidden sm:h-8">
        {Array.from({ length: 128 }, (_, i) => <Azulejo key={i} de={{ id: ((i * 5) % 8) + 1 }} rotacao={giro(i)} className="size-6 sm:size-8" />)}
      </div>
      <div className="bg-noite text-[#f6f9f8]">
        <div className="faixa flex flex-col gap-2 py-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-sm md:flex-row md:items-center md:justify-between lg:py-3.5 lg:pb-3.5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[#b9c8c3]">
            <span>
              Desenvolvido por{' '}
              <a
                href="https://github.com/bernardommedeiros"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#f6f9f8] underline decoration-[#b9c8c3]/60 underline-offset-4 transition-colors hover:decoration-[#f6f9f8] focus-visible:outline-current"
              >
                Bernardo Medeiros
              </a>
            </span>
            <span aria-hidden className="hidden text-[#b9c8c3]/50 md:inline">·</span>
            <span>Dados fictícios para demonstração.</span>
          </p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {[['Repositório do app', 'Mobile'], ['Repositório da API', 'API']].map(([nome, repo]) => (
              <li key={repo}>
                <a
                  href={`https://github.com/bernardommedeiros/Portal-da-Transparencia-${repo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-1.5 font-medium text-[#f6f9f8]/90 transition-colors hover:text-[#f6f9f8] hover:underline hover:underline-offset-4 focus-visible:outline-current md:min-h-0 md:py-1"
                >
                  <GithubLogoIcon aria-hidden className="size-4 shrink-0 text-[#b9c8c3]" />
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
  const { pathname, search } = useLocation()
  useBotaoVoltar()
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#conteudo" className="sr-only z-50 bg-tinta px-4 py-3 font-semibold text-louca focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Ir para o conteúdo
      </a>
      <Cabecalho />
      <main id="conteudo" ref={principal} tabIndex={-1} className="flex-1 focus-visible:outline-none">
        <LimiteDeErro endereco={pathname + search}>
          <Suspense fallback={<div className="faixa py-10"><CarregandoLista /></div>}><Outlet /></Suspense>
        </LimiteDeErro>
      </main>
      <Rodape />
      <BarraInferior itens={NAVEGACAO} />
    </div>
  )
}
