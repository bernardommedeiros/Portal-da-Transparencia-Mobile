export interface Orgao {
  id: number
  name: string
}

export interface Fornecedor extends Orgao {
  document: string
}

export interface Despesa {
  id: number
  orgao_id: number
  fornecedor_id: number
  descricao: string
  /** Decimal em texto, como o PostgreSQL devolve: "6538.18". */
  valor: string
  created_at: string
  comprovante_path: string | null
  comprovante_mime: string | null
  orgao: Orgao
  fornecedor: Fornecedor
}

export type OrgaoPayload = Pick<Orgao, 'name'>
export type FornecedorPayload = Pick<Fornecedor, 'name' | 'document'>

export interface DespesaPayload {
  orgao_id: number
  fornecedor_id: number
  descricao: string
  valor: string
}

export interface Usuario {
  id: number
  name: string
  email: string
}

export type TipoEntidade = 'orgao' | 'fornecedor'
