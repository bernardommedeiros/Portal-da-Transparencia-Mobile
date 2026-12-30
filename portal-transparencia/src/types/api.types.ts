interface Entidade {
  id: number
  name: string
}

export interface Orgao extends Entidade {
  /** De 1 a 8, escolhida no cadastro. Falta em versões antigas da API. */
  cor?: number
  /** De 0 a 7, sorteado pela API para não repetir forma na mesma cor. */
  motivo?: number
}

export interface Fornecedor extends Entidade {
  document: string
}

export interface Despesa {
  id: number
  orgao_id: number
  fornecedor_id: number
  descricao: string
  /** Decimal em texto, como o PostgreSQL devolve: "6538.18". */
  valor: string
  /** Dia em que o gasto aconteceu, sem hora: "2026-03-01". É a data de listas, meses e gráficos. */
  data_despesa: string
  /** Momento em que a despesa entrou no portal. Só aparece na página dela. */
  created_at: string
  comprovante_path: string | null
  comprovante_mime: string | null
  orgao: Orgao
  fornecedor: Fornecedor
}

export type OrgaoPayload = Pick<Orgao, 'name' | 'cor'>
export type FornecedorPayload = Pick<Fornecedor, 'name' | 'document'>

export interface DespesaPayload {
  orgao_id: number
  fornecedor_id: number
  descricao: string
  valor: string
  data_despesa: string
}

export interface Usuario {
  id: number
  name: string
  email: string
}

export type TipoEntidade = 'orgao' | 'fornecedor'
