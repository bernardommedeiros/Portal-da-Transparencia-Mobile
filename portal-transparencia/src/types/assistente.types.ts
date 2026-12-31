import type { Orgao } from '@/types/api.types'

/** Contrato de `POST /assistente/perguntas`. Os números vêm prontos das consultas; o texto só os explica.
 * Nos quadros, `rota` sempre vem da API, mas `lerResposta` retira a que o app não pode abrir. */

export type Quem = { tipo: 'orgao' | 'fornecedor'; id: number; nome: string } & Pick<Orgao, 'cor' | 'motivo'>

/** Os filtros de uma consulta. Tem os mesmos campos da tela Despesas. */
export interface Recorte {
  orgao_id?: number
  fornecedor_id?: number
  /** Meses no formato "2026-03". */
  de?: string
  ate?: string
  busca?: string
  min?: number
  max?: number
  comprovante?: 'sim' | 'nao'
}

/** O que a última resposta consultou. Volta na pergunta seguinte, para "e em maio?" fazer sentido. */
export interface Contexto {
  assunto: Quadro['tipo']
  por?: 'orgao' | 'fornecedor'
  /** Um recorte ou, na comparação, os dois lados. */
  recortes: Recorte[]
}

export interface ItemDeRanking {
  quem: Quem
  posicao: number
  total: number
  /** Parte do total, de 0 a 1. */
  fracao: number
  rota?: string
}

export interface DespesaCitada {
  id: number
  descricao: string
  valor: number
  data: string
  orgao: Quem
  fornecedor: string
  rota?: string
}

export interface LadoDaComparacao {
  nome: string
  quem?: Quem
  total: number
  quantidade: number
  rota?: string
}

export type Quadro =
  | { tipo: 'total'; total: number; quantidade: number; media: number }
  | { tipo: 'ranking'; itens: ItemDeRanking[] }
  | { tipo: 'despesas'; quantidade: number; soma: number; itens: DespesaCitada[] }
  | { tipo: 'comparacao'; lados: [LadoDaComparacao, LadoDaComparacao] }
  | { tipo: 'meses'; meses: { mes: string; total: number; rota?: string }[] }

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

export type CodigoDeErro = 'limite_visitante' | 'limite_visitante_dia' | 'cota_minuto' | 'cota_dia' | 'ocupado' | 'indisponivel'

export interface Pergunta {
  pergunta: string
  contexto?: Contexto
}
