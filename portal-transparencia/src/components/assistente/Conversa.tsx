import { ArrowRightIcon, ArrowUpIcon, ChatTeardropTextIcon, FunnelSimpleIcon, NotePencilIcon, ShieldCheckIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { Link } from 'react-router-dom'
import { QuadroDaResposta } from '@/components/assistente/Quadros'
import { botao, caixaCampo } from '@/components/ui/estilos'
import { type Assistente, type Troca, useAssistente } from '@/hooks/useAssistente'
import { PERGUNTAS_FIXAS } from '@/lib/assistente'
import { MOTIVOS } from '@/lib/azulejo'
import { DEMONSTRACAO } from '@/lib/demonstracao'
import { cn } from '@/lib/utils'

const LIMITE = 500

/** Limites que só voltam amanhã: perguntar de novo daria no mesmo. */
const SO_AMANHA = ['cota_dia', 'limite_visitante_dia']

const icone = 'flex size-11 shrink-0 items-center justify-center rounded-controle hover:bg-lavado pressed:bg-rejunte'

function Sugestoes({ textos, aoEscolher }: { textos: string[]; aoEscolher: (t: string) => void }) {
  return (
    <ul aria-label="Sugestões de pergunta" className="flex flex-col items-start gap-2">
      {textos.map((t) => (
        <li key={t}>
          <Button onPress={() => aoEscolher(t)} className="min-h-11 rounded-controle border border-rejunte-forte bg-esmalte px-3.5 py-2 text-left leading-snug font-semibold transition-colors hover:border-tinta hover:bg-lavado pressed:bg-rejunte">{t}</Button>
        </li>
      ))}
    </ul>
  )
}

/** Quatro peças sem cor, girando: o azulejo ainda não tem dono. */
function Consultando() {
  return (
    <div role="status" className="flex items-center gap-3 text-tinta-media">
      <span aria-hidden className="flex gap-px">
        {[0, 3, 1, 4].map((m, i) => (
          <svg key={m} viewBox="0 0 24 24" className="size-6 animate-[spin_1.6s_cubic-bezier(0.16,1,0.3,1)_infinite]" style={{ animationDelay: `${i * 140}ms` }}>
            <rect width="24" height="24" fill="var(--az-0)" /><path d={MOTIVOS[m]} fill="var(--az-0-m)" />
          </svg>
        ))}
      </span>
      Consultando os dados do portal…
    </div>
  )
}

function Resposta({ troca, ultima, assistente }: { troca: Troca; ultima: boolean; assistente: Assistente }) {
  const { resposta, erro, codigo, retirados, pergunta } = troca
  const { fechar, perguntar, esperando } = assistente
  const sair = () => fechar(true)

  return (
    <li className="scroll-mt-4 space-y-4" data-troca={troca.id}>
      <div className="flex flex-col items-end gap-1.5">
        <p className="max-w-[85%] rounded-painel rounded-br-none bg-tinta px-4 py-2.5 leading-snug wrap-anywhere text-louca"><span className="sr-only">Você perguntou: </span>{pergunta}</p>
        {retirados.length > 0 && (
          <p className="flex items-center gap-1.5 text-sm text-tinta-media"><ShieldCheckIcon aria-hidden className="size-4 shrink-0" />Retiramos {retirados.map((r) => `o ${r}`).join(' e ')} antes de enviar.</p>
        )}
      </div>

      {!resposta && !erro && <Consultando />}

      {erro && (
        <div role="alert" className="rounded-painel bg-perigo-lavado p-4">
          <p className="font-semibold">{erro}</p>
          <p className="mt-1 text-tinta-media">As telas do portal continuam funcionando.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {ultima && !SO_AMANHA.includes(codigo ?? '') && <Button onPress={() => perguntar(pergunta)} className={botao('principal')}>Perguntar de novo</Button>}
            <Link to="/despesas" onClick={sair} className={botao('contorno')}>Buscar em Despesas</Link>
          </div>
        </div>
      )}

      {/* Estas a API responde sem IA. */}
      {codigo === 'cota_dia' && ultima && <Sugestoes textos={PERGUNTAS_FIXAS} aoEscolher={perguntar} />}

      {resposta && (
        <article className="overflow-hidden rounded-painel border bg-esmalte">
          <div className="space-y-4 p-4">
            <p className="text-[1.0625rem] leading-normal wrap-anywhere">{resposta.texto}</p>
            {resposta.quadro && <QuadroDaResposta quadro={resposta.quadro} aoSair={sair} />}
          </div>
          {(resposta.recorte.length > 0 || resposta.conferir) && (
            <footer className="border-t bg-louca px-4 py-2.5">
              {resposta.recorte.length > 0 && (
                <p className="flex items-start gap-2 text-sm text-tinta-media">
                  <FunnelSimpleIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span><span className="font-semibold text-tinta">Consultado:</span> {resposta.recorte.join(' · ')}</span>
                </p>
              )}
              {resposta.conferir && (
                <Link to={resposta.conferir.rota} onClick={sair} className="mt-0.5 inline-flex min-h-11 items-center gap-1.5 font-semibold underline decoration-rejunte-forte underline-offset-4 hover:decoration-tinta">
                  {resposta.conferir.rotulo}<ArrowRightIcon aria-hidden weight="bold" className="size-4" />
                </Link>
              )}
            </footer>
          )}
        </article>
      )}

      {resposta && ultima && !esperando && resposta.sugestoes.length > 0 && <Sugestoes textos={resposta.sugestoes} aoEscolher={perguntar} />}
    </li>
  )
}

function Campo({ assistente: { perguntar, esperando } }: { assistente: Assistente }) {
  const [texto, setTexto] = useState('')
  const enviar = (e?: FormEvent) => {
    e?.preventDefault()
    if (!texto.trim() || esperando) return
    perguntar(texto)
    setTexto('')
  }
  return (
    <form onSubmit={enviar} className="border-t bg-esmalte px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-5">
      <div className="flex items-end gap-2">
        <textarea
          aria-label="Sua pergunta"
          aria-describedby="assistente-aviso"
          rows={1}
          maxLength={LIMITE}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) enviar(e) }}
          placeholder="Ex.: quanto foi gasto com merenda?"
          className={cn(caixaCampo, 'field-sizing-content max-h-32 min-h-12 resize-none py-2.5 leading-normal')}
        />
        <Button type="submit" aria-label="Enviar pergunta" isDisabled={!texto.trim() || esperando} className={botao('principal', 'size-12 shrink-0 px-0')}>
          <ArrowUpIcon aria-hidden weight="bold" className="size-5" />
        </Button>
      </div>
      {texto.length > LIMITE - 100 && <p role="status" className="mt-1 text-right text-sm text-tinta-media">{texto.length} de {LIMITE} letras</p>}
      <p id="assistente-aviso" className="mt-2 text-sm leading-snug text-tinta-media">
        {DEMONSTRACAO
          ? 'Demonstração: respostas preparadas, sem IA, com dados fictícios.'
          : 'Não escreva dados pessoais: a pergunta vai para o Google (Gemini), que pode usá-la e revisá-la. A IA pode errar; confira os números.'}
      </p>
    </form>
  )
}

function Voltar({ assistente: { abrir, dispensarVolta } }: { assistente: Assistente }) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-20 flex justify-center lg:bottom-6">
      <div className="flex rounded-controle bg-tinta text-louca shadow-[0_8px_24px_-6px_rgb(5_25_22/0.5)]">
        <Button onPress={abrir} className="flex min-h-11 items-center gap-2 rounded-controle py-2 pr-2 pl-4 font-semibold focus-visible:-outline-offset-4 focus-visible:outline-louca">
          <ChatTeardropTextIcon aria-hidden weight="fill" className="size-5" />Voltar à conversa
        </Button>
        <Button aria-label="Dispensar" onPress={dispensarVolta} className="flex size-11 items-center justify-center rounded-controle focus-visible:-outline-offset-4 focus-visible:outline-louca"><XIcon aria-hidden weight="bold" className="size-4" /></Button>
      </div>
    </div>
  )
}

/** No celular ocupa quase a tela toda; em telas maiores entra pela direita. */
export default function Conversa() {
  const assistente = useAssistente()!
  const { aberto, trocas, saiuPorLink, fechar, perguntar, recomecar } = assistente
  const rolagem = useRef<HTMLDivElement>(null)
  const ultima = trocas.at(-1)
  const pronta = !!(ultima?.resposta ?? ultima?.erro)

  // A pergunta nova sobe para o topo, e a resposta cresce abaixo dela sem empurrar a leitura.
  useEffect(() => {
    if (!aberto || ultima === undefined) return
    const quadro = requestAnimationFrame(() => {
      const alvo = rolagem.current?.querySelector<HTMLElement>(`[data-troca="${ultima.id}"]`)
      if (alvo) rolagem.current!.scrollTop = alvo.offsetTop - 16
    })
    return () => cancelAnimationFrame(quadro)
  }, [aberto, ultima?.id, pronta]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {saiuPorLink && !aberto && <Voltar assistente={assistente} />}
      <ModalOverlay
        isOpen={aberto}
        onOpenChange={(v) => { if (!v) fechar() }}
        isDismissable
        className="fixed inset-0 z-50 flex h-(--visual-viewport-height) items-end justify-end bg-[rgb(5_18_16/0.6)] transition-opacity duration-200 entering:opacity-0 exiting:opacity-0"
      >
        <Modal className="h-[94%] w-full overflow-hidden rounded-t-2xl bg-louca transition duration-300 ease-saida entering:translate-y-full exiting:translate-y-full sm:h-full sm:max-w-md sm:rounded-none sm:entering:translate-x-full sm:entering:translate-y-0 sm:exiting:translate-x-full sm:exiting:translate-y-0">
          <Dialog className="flex h-full flex-col outline-none">
            <header className="flex items-center gap-1 border-b py-2 pr-2 pl-5">
              <Heading slot="title" className="flex-1 text-xl">Pergunte ao portal</Heading>
              {trocas.length > 0 && <Button aria-label="Começar outra conversa" onPress={recomecar} className={icone}><NotePencilIcon aria-hidden className="size-5" /></Button>}
              <Button aria-label="Fechar" onPress={() => fechar()} className={icone}><XIcon aria-hidden weight="bold" className="size-5" /></Button>
            </header>

            <div ref={rolagem} className="relative flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5">
              {trocas.length === 0 ? (
                <div className="flex min-h-full flex-col justify-end">
                  <h3 className="text-[1.75rem]">O que você quer saber sobre os gastos?</h3>
                  <p className="mt-3 mb-6 text-tinta-media">Pergunte com suas palavras. A resposta traz os números registrados no portal e o caminho para você conferir.</p>
                  <Sugestoes textos={PERGUNTAS_FIXAS.slice(0, 4)} aoEscolher={perguntar} />
                </div>
              ) : (
                <ol role="log" aria-label="Conversa" className="space-y-8 pb-4">
                  {trocas.map((t) => <Resposta key={t.id} troca={t} ultima={t === ultima} assistente={assistente} />)}
                </ol>
              )}
            </div>
            <Campo assistente={assistente} />
          </Dialog>
        </Modal>
      </ModalOverlay>
    </>
  )
}
