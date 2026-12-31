import { lazy, Suspense, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { AssistenteContext, ID_DO_BOTAO, type Troca } from '@/hooks/useAssistente'
import { esconderDadosPessoais } from '@/lib/dadosPessoais'
import { DEMONSTRACAO } from '@/lib/demonstracao'
import { assistenteService, mensagemDoAssistente, semCota } from '@/services/assistente'

const Conversa = lazy(() => import('@/components/assistente/Conversa'))

/** A conversa vive só na memória: recarregar a página a apaga. */
function Provider({ children }: { children: ReactNode }) {
  const [aberto, setAberto] = useState(false)
  const [saiuPorLink, setSaiuPorLink] = useState(false)
  const [trocas, setTrocas] = useState<Troca[]>([])
  const pedido = useRef<AbortController>(null)
  const proximo = useRef(0)
  const esperando = trocas.some((t) => !t.resposta && !t.erro)

  const perguntar = useCallback((texto: string) => {
    const { texto: pergunta, retirados } = esconderDadosPessoais(texto.trim())
    if (!pergunta || esperando) return
    const id = proximo.current++
    const contexto = trocas.findLast((t) => t.resposta?.contexto)?.resposta?.contexto
    const controle = new AbortController()
    pedido.current = controle
    setAberto(true)
    setSaiuPorLink(false)
    setTrocas((atuais) => [...atuais, { id, pergunta, retirados }])
    const concluir = (fim: Partial<Troca>) => {
      if (!controle.signal.aborted) setTrocas((atuais) => atuais.map((t) => (t.id === id ? { ...t, ...fim } : t)))
    }
    assistenteService.perguntar({ pergunta, contexto }, controle.signal)
      .then((resposta) => concluir({ resposta }), (erro: unknown) => concluir({ erro: mensagemDoAssistente(erro), tentarDeNovo: !semCota(erro) }))
  }, [trocas, esperando])

  const valor = useMemo(() => ({
    aberto, trocas, esperando, saiuPorLink, perguntar,
    abrir: () => { setAberto(true); setSaiuPorLink(false) },
    fechar: (porLink = false) => {
      setAberto(false)
      setSaiuPorLink(porLink)
      // Pelo link, o foco vai para a página nova. Sem ele, só falta cobrir o "Voltar à conversa", que já não existe.
      if (!porLink) setTimeout(() => { if (document.activeElement === document.body) document.getElementById(ID_DO_BOTAO)?.focus() }, 350)
    },
    dispensarVolta: () => setSaiuPorLink(false),
    recomecar: () => { pedido.current?.abort(); setTrocas([]) },
  }), [aberto, trocas, esperando, saiuPorLink, perguntar])

  return (
    <AssistenteContext value={valor}>
      {children}
      <Suspense>{(aberto || trocas.length > 0) && <Conversa />}</Suspense>
    </AssistenteContext>
  )
}

/** Protótipo: por enquanto só a demonstração tem quem responda. */
export function AssistenteProvider({ children }: { children: ReactNode }) {
  return DEMONSTRACAO ? <Provider>{children}</Provider> : children
}
