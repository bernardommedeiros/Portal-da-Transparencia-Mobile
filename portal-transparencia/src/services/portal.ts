import { api } from '@/services/api'
import type {
  Despesa, DespesaPayload, Fornecedor, FornecedorPayload, Orgao, OrgaoPayload, Usuario,
} from '@/types/api.types'

function recurso<T, P>(caminho: string) {
  return {
    listar: async () => (await api.get<T[]>(caminho)).data,
    criar: async (dados: P) => (await api.post<T>(caminho, dados)).data,
    editar: async (id: number, dados: P) => (await api.put<T>(`${caminho}/${id}`, dados)).data,
    excluir: async (id: number) => { await api.delete(`${caminho}/${id}`) },
  }
}

export const orgaosService = recurso<Orgao, OrgaoPayload>('/orgaos')
export const fornecedoresService = recurso<Fornecedor, FornecedorPayload>('/fornecedores')
export const despesasService = recurso<Despesa, DespesaPayload>('/despesas')

export const comprovanteService = {
  baixar: async (id: number) => (await api.get<Blob>(`/despesas/${id}/comprovante`, { responseType: 'blob' })).data,
  enviar: async (id: number, arquivo: File) => {
    const corpo = new FormData()
    corpo.append('file', arquivo)
    await api.post(`/despesas/${id}/comprovante`, corpo)
  },
  excluir: async (id: number) => { await api.delete(`/despesas/${id}/comprovante`) },
}

export const sessaoService = {
  entrar: async (email: string, password: string) =>
    (await api.post<{ token: string; user: Usuario }>('/login', { email, password })).data,
  eu: async () => (await api.get<Usuario>('/me')).data,
  sair: async () => { await api.post('/logout') },
}
