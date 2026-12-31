import { BuildingsIcon, CaretDownIcon, ChartPieSliceIcon, ChatTeardropTextIcon, GithubLogoIcon, HouseIcon, MonitorIcon, MoonIcon, ReceiptIcon, SignInIcon, SignOutIcon, StorefrontIcon, SunIcon, UserCircleIcon } from '@phosphor-icons/react'
import { Suspense, useEffect, useRef } from 'react'
import { Button, Dialog, DialogTrigger, Popover, ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { BarraInferior } from '@/components/BarraInferior'
import { LimiteDeErro } from '@/components/LimiteDeErro'
import { CarregandoLista } from '@/components/ui/Estados'
import { botao, popoverCls } from '@/components/ui/estilos'
import { ID_DO_BOTAO, useAssistente } from '@/hooks/useAssistente'
import { useBotaoVoltar } from '@/hooks/useBotaoVoltar'
import { useSessao } from '@/hooks/useSessao'
import { type PreferenciaTema, useTema } from '@/hooks/useTema'
import { giro } from '@/lib/azulejo'
import { DEMONSTRACAO, ENDERECO_PORTAL } from '@/lib/demonstracao'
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
    <Link to="/" className="flex min-w-0 items-center gap-2 rounded-controle font-display text-base leading-none font-bold min-[23rem]:gap-2.5 min-[23rem]:text-lg">
      <span aria-hidden className="grid shrink-0 grid-cols-2 gap-px">
        {[1, 2, 3, 5].map((id) => <Azulejo key={id} de={{ id }} className="size-3.5 min-[23rem]:size-4" />)}
      </span>
      <span>Portal da<br className="sm:hidden" /> Transparência</span>
    </Link>
  )
}

const OPCOES_TEMA: { id: PreferenciaTema; nome: string; Icone: typeof MonitorIcon }[] = [
  { id: 'sistema', nome: 'Sistema', Icone: MonitorIcon },
  { id: 'claro', nome: 'Claro', Icone: SunIcon },
  { id: 'escuro', nome: 'Escuro', Icone: MoonIcon },
]

function MenuConta() {
  const { usuario, sair } = useSessao()
  const { preferencia, escolher } = useTema()
  const { pathname, search } = useLocation()

  return (
    <DialogTrigger>
      <Button
        aria-label={usuario ? `Conta e aparência (${usuario.name})` : 'Conta e aparência'}
        className="group relative flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-controle px-2 font-semibold transition-colors hover:bg-lavado pressed:bg-lavado"
      >
        <span className="relative inline-flex">
          <UserCircleIcon aria-hidden weight={usuario ? 'fill' : 'regular'} className="size-6" />
          {usuario && (
            <span aria-hidden className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-tinta ring-2 ring-louca" />
          )}
        </span>
        <CaretDownIcon aria-hidden weight="bold" className="size-3.5 text-tinta-media transition-transform duration-150 group-aria-expanded:rotate-180" />
      </Button>
      <Popover placement="bottom end" offset={6} className={cn(popoverCls, 'w-72 min-w-0 overflow-hidden border border-rejunte p-0')}>
        <Dialog aria-label="Conta e aparência" className="outline-none">
          {({ close }) => (
            <>
              <div aria-hidden className="flex h-3 overflow-hidden">
                {Array.from({ length: 24 }, (_, i) => (
                  <Azulejo key={i} de={{ id: ((i * 5) % 8) + 1 }} rotacao={giro(i)} className="size-3 shrink-0" />
                ))}
              </div>
              <div className="divide-y divide-rejunte">
                <div className="p-4">
                  <p id="tema-rotulo" className="font-display text-sm font-bold text-tinta">
                    Aparência
                  </p>
                  <ToggleButtonGroup
                    aria-labelledby="tema-rotulo"
                    selectionMode="single"
                    disallowEmptySelection
                    selectedKeys={[preferencia]}
                    onSelectionChange={(chaves) => {
                      const proxima = [...chaves][0] as PreferenciaTema | undefined
                      if (proxima) escolher(proxima)
                    }}
                    className="mt-2.5 grid grid-cols-3 gap-1 rounded-controle border border-rejunte-forte bg-louca p-1"
                  >
                    {OPCOES_TEMA.map(({ id, nome, Icone }) => (
                      <ToggleButton
                        key={id}
                        id={id}
                        className="flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[0.3rem] px-1 text-xs font-semibold text-tinta-media transition-colors hover:bg-lavado hover:text-tinta selected:bg-tinta selected:text-louca selected:hover:bg-tinta selected:hover:text-louca"
                      >
                        <Icone aria-hidden className="size-4" />
                        <span>{nome}</span>
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </div>
                <div className="bg-louca/60 p-4">
                  {usuario ? (
                    <>
                      <p className="truncate font-display text-sm font-bold text-tinta">{usuario.name}</p>
                      <p className="mt-0.5 truncate text-xs text-tinta-media">{usuario.email}</p>
                      <Button
                        onPress={() => {
                          close()
                          void sair()
                        }}
                        className={botao('contorno', 'mt-3 w-full')}
                      >
                        <SignOutIcon aria-hidden className="size-5 shrink-0" /> Sair
                      </Button>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-sm font-bold text-tinta">Área de gestão</p>
                      <p className="mt-0.5 text-xs leading-snug text-tinta-media">Para cadastrar e editar despesas.</p>
                      <Link
                        to="/entrar"
                        state={{ voltar: pathname + search }}
                        onClick={close}
                        className={botao('principal', 'mt-3 w-full')}
                      >
                        <SignInIcon aria-hidden className="size-5 shrink-0" /> Entrar
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}

function AbrirAssistente() {
  const assistente = useAssistente()
  if (!assistente) return null
  return (
    <Button
      id={ID_DO_BOTAO}
      aria-label="Perguntar ao portal"
      onPress={assistente.abrir}
      className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-controle px-2.5 font-semibold transition-colors hover:bg-lavado pressed:bg-lavado sm:border sm:border-rejunte-forte sm:px-3.5"
    >
      <ChatTeardropTextIcon aria-hidden className="size-6 sm:size-5" /><span className="hidden sm:inline">Perguntar</span>
    </Button>
  )
}

function AvisoDeDemonstracao() {
  return (
    <aside aria-label="Demonstração" className="bg-noite text-[#f6f9f8]">
      <p className="faixa flex items-center justify-between gap-x-4 text-sm sm:justify-start">
        <span className="py-2"><strong>Demonstração</strong> com dados fictícios<span className="hidden sm:inline">. Recarregar desfaz as mudanças.</span></span>
        <a href={ENDERECO_PORTAL} className="inline-flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4 focus-visible:outline-current">Ir para o portal</a>
      </p>
    </aside>
  )
}

function Cabecalho() {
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
          <AbrirAssistente />
          <MenuConta />
        </div>
      </div>
    </header>
  )
}

function Rodape() {
  return (
    <footer className="mt-16">
      <div aria-hidden className="flex h-5 overflow-hidden sm:h-7">
        {Array.from({ length: 144 }, (_, i) => <Azulejo key={i} de={{ id: ((i * 5) % 8) + 1 }} rotacao={giro(i)} className="size-5 sm:size-7" />)}
      </div>
      <div className="bg-noite text-[#f6f9f8]">
        <div className="faixa flex flex-col gap-1.5 py-3 pb-[calc(5rem+env(safe-area-inset-bottom))] text-xs sm:text-sm lg:flex-row lg:items-center lg:justify-between lg:py-3.5 lg:pb-3.5">
          <p className="leading-snug text-[#b9c8c3]">
            Desenvolvido por{' '}
            <a
              href="https://github.com/bernardommedeiros"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#f6f9f8] underline decoration-[#b9c8c3]/60 underline-offset-4 transition-colors hover:decoration-[#f6f9f8] focus-visible:outline-current"
            >
              Bernardo Medeiros
            </a>
          </p>
          <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1 sm:gap-x-5">
            {[['Repositório do app', 'Mobile'], ['Repositório da API', 'API']].map(([nome, repo]) => (
              <li key={repo}>
                <a
                  href={`https://github.com/bernardommedeiros/Portal-da-Transparencia-${repo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 py-1.5 font-medium whitespace-nowrap text-[#f6f9f8]/90 transition-colors hover:text-[#f6f9f8] hover:underline hover:underline-offset-4 focus-visible:outline-current sm:gap-1.5 sm:py-1"
                >
                  <GithubLogoIcon aria-hidden className="size-3.5 shrink-0 text-[#b9c8c3] sm:size-4" />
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
      {DEMONSTRACAO && <AvisoDeDemonstracao />}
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
