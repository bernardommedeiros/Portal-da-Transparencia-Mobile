import { useQuery } from '@tanstack/react-query'
import { lazy, Suspense, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { LimiteDeErro } from '@/components/LimiteDeErro'
import { AssistenteContext, ID_DO_BOTAO, type Troca } from '@/hooks/useAssistente'
import { esconderDadosPessoais } from '@/lib/dadosPessoais'
import { DEMONSTRACAO } from '@/lib/demonstracao'
import { assistenteService, erroDoAssistente } from '@/services/assistente'

const Conversa = lazy(() => import('@/components/assistente/Conversa'))

/** A conversa vive só na memória: recarregar a página a apaga. */
export function AssistenteProvider({ children }: { children: ReactNode }) {
  // Pergunta uma vez por visita, em paralelo com a tela. Até a resposta, e sem ela, não há entrada para o assistente.
  const { data: ativo = DEMONSTRACAO } = useQuery({
    queryKey: ['assistente'], queryFn: assistenteService.estaAtivo, enabled: !DEMONSTRACAO, staleTime: Infinity, gcTime: Infinity,
  })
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
      .then((resposta) => concluir({ resposta }), (falha: unknown) => {
        const { mensagem: erro, ...resto } = erroDoAssistente(falha)
        concluir({ erro, ...resto })
      })
  }, [trocas, esperando])

  const valor = useMemo(() => ({
    aberto, trocas, esperando, saiuPorLink, perguntar,
    abrir: () => { setAberto(true); setSaiuPorLink(false) },
    fechar: (porLink = false) => {
      setAberto(false)
      setSaiuPorLink(porLink)
      // De Despesas para Despesas só os filtros mudam: sem isto, a pessoa cairia no meio da lista nova.
      if (porLink) window.scrollTo(0, 0)
      // Pelo link, o foco vai para a página nova. Sem ele, só falta cobrir o "Voltar à conversa", que já não existe.
      if (!porLink) setTimeout(() => { if (document.activeElement === document.body) document.getElementById(ID_DO_BOTAO)?.focus() }, 350)
    },
    dispensarVolta: () => setSaiuPorLink(false),
    recomecar: () => { pedido.current?.abort(); setTrocas([]) },
  }), [aberto, trocas, esperando, saiuPorLink, perguntar])

  const naoAbriu = () => {
    valor.recomecar()
    setAberto(false)
    toast.error('Não conseguimos abrir a conversa. Recarregue a página e tente de novo.', { id: 'conversa' })
  }

  return (
    <AssistenteContext value={ativo ? valor : null}>
      {children}
      {ativo && (
        <LimiteDeErro endereco={String(aberto)} aoFalhar={naoAbriu}>
          <Suspense>{(aberto || trocas.length > 0) && <Conversa />}</Suspense>
        </LimiteDeErro>
      )}
    </AssistenteContext>
  )
}
