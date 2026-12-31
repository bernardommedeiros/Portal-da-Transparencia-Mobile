import type { Orgao } from '@/types/api.types'

/** Contrato de `POST /assistente/perguntas`. Os números vêm prontos das consultas; o texto só os explica. */

export type Quem = { tipo: 'orgao' | 'fornecedor'; id: number; nome: string } & Pick<Orgao, 'cor' | 'motivo'>

/** O recorte da última resposta. Volta na pergunta seguinte, para "e em maio?" fazer sentido. */
export interface Contexto {
  assunto: Quadro['tipo']
  por?: 'orgao' | 'fornecedor'
  orgao_id?: number
  fornecedor_id?: number
  /** Meses no formato "2026-03". */
  de?: string
  ate?: string
  busca?: string
  min?: number
  comprovante?: 'sim' | 'nao'
}

export interface ItemDeRanking {
  quem: Quem
  posicao: number
  total: number
  /** Parte do total, de 0 a 1. */
  fracao: number
  rota: string
}

export interface DespesaCitada {
  id: number
  descricao: string
  valor: number
  data: string
  orgao: Quem
  fornecedor: string
  rota: string
}

export interface LadoDaComparacao {
  nome: string
  quem?: Quem
  total: number
  quantidade: number
  rota: string
}

export type Quadro =
  | { tipo: 'total'; total: number; quantidade: number; media: number }
  | { tipo: 'ranking'; itens: ItemDeRanking[] }
  | { tipo: 'despesas'; quantidade: number; soma: number; itens: DespesaCitada[] }
  | { tipo: 'comparacao'; lados: [LadoDaComparacao, LadoDaComparacao] }
  | { tipo: 'meses'; meses: { mes: string; total: number; rota: string }[] }

export interface Resposta {
  texto: string
  /** O que foi consultado, em palavras: "Secretaria de Saúde", "abril de 2026". */
  recorte: string[]
  quadro?: Quadro
  /** Tela do portal que mostra exatamente os mesmos números. */
  conferir?: { rotulo: string; rota: string }
  sugestoes: string[]
  contexto?: Contexto
}

export interface Pergunta {
  pergunta: string
  contexto?: Contexto
}
