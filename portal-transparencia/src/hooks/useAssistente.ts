import { createContext, use } from 'react'
import type { CodigoDeErro, Resposta } from '@/types/assistente.types'

export interface Troca {
  id: number
  pergunta: string
  /** O que foi trocado antes do envio: "CPF", "e-mail". */
  retirados: string[]
  resposta?: Resposta
  erro?: string
  codigo?: CodigoDeErro
  /** Falso quando perguntar de novo daria no mesmo. */
  tentarDeNovo?: boolean
}

export interface Assistente {
  aberto: boolean
  trocas: Troca[]
  esperando: boolean
  /** A pessoa saiu da conversa por um link e pode querer voltar. */
  saiuPorLink: boolean
  abrir: () => void
  fechar: (porLink?: boolean) => void
  dispensarVolta: () => void
  perguntar: (texto: string) => void
  recomecar: () => void
}

/** Botão do cabeçalho: recebe o foco de volta quando quem abriu a conversa já saiu da tela. */
export const ID_DO_BOTAO = 'abrir-assistente'

export const AssistenteContext = createContext<Assistente | null>(null)

/** `null` onde o assistente não existe: quem usa deve esconder a entrada dele. */
export const useAssistente = () => use(AssistenteContext)
