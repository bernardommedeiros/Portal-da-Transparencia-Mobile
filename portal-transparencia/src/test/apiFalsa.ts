import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { chaveDia } from '@/lib/formato'
import { api } from '@/services/api'
import type { Despesa } from '@/types/api.types'

export const SENHA = 'senha-de-teste'
const usuario = { id: 1, name: 'Gestora', email: 'gestora@example.com' }

const orgaos = ['Secretaria de Saúde', 'Secretaria de Educação', 'Secretaria de Obras'].map((name, i) => ({ id: i + 1, name, cor: i + 1, motivo: i }))
const fornecedores = [
  { id: 1, name: 'MedVida Ltda', document: '99.999.001/0001-59' },
  { id: 2, name: 'Vigilância Forte ME', document: '99.999.003/0001-48' },
]

export function novaDespesa(id: number, dados: Partial<Despesa> = {}): Despesa {
  const orgao = orgaos.find((o) => o.id === (dados.orgao_id ?? 1))!
  const fornecedor = fornecedores.find((f) => f.id === (dados.fornecedor_id ?? 1))!
  return {
    id, orgao_id: orgao.id, fornecedor_id: fornecedor.id, descricao: 'Medicamentos', valor: '100.00',
    data_despesa: chaveDia(new Date()), created_at: new Date().toISOString(), comprovante_path: null, comprovante_mime: null, orgao, fornecedor, ...dados,
  }
}

/** Responde como a API Laravel, com um banco em memória novo a cada chamada. */
export function usarApiFalsa(despesasIniciais: Despesa[]) {
  const db: Record<string, { id: number }[]> = {
    despesas: [...despesasIniciais], orgaos: structuredClone(orgaos), fornecedores: structuredClone(fornecedores),
  }

  const responder = (config: InternalAxiosRequestConfig, status: number, data: unknown = null) => {
    const resposta = { data, status, statusText: '', headers: {}, config }
    if (status >= 400) throw new AxiosError('erro', undefined, config, null, resposta)
    return resposta
  }

  api.defaults.adapter = async (config) => {
    const [, recurso, idTexto] = config.url!.split('/')
    const id = Number(idTexto)
    const corpo = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
    const logado = config.headers.Authorization === 'Bearer valido'

    if (recurso === 'login') {
      return corpo.password === SENHA
        ? responder(config, 200, { token: 'valido', user: usuario })
        : responder(config, 401, { message: 'Credenciais incorretas.' })
    }
    if ((recurso === 'me' || config.method !== 'get') && !logado) return responder(config, 401, { message: 'Faça login para realizar esta ação.' })
    if (recurso === 'me') return responder(config, 200, usuario)
    if (recurso === 'logout') return responder(config, 204)

    const lista = db[recurso]
    if (config.method === 'get') return responder(config, 200, structuredClone(lista))
    if (config.method === 'delete') {
      db[recurso] = lista.filter((x) => x.id !== id)
      return responder(config, 204)
    }
    const salvo = recurso === 'despesas'
      ? novaDespesa(id || 1000, corpo)
      : { motivo: recurso === 'orgaos' ? 7 : undefined, ...lista.find((x) => x.id === id), ...corpo, id: id || 1000 }
    db[recurso] = [salvo, ...lista.filter((x) => x.id !== salvo.id)]
    return responder(config, id ? 200 : 201, salvo)
  }
}
