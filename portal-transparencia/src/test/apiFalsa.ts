import { AxiosError, type InternalAxiosRequestConfig } from 'axios'
import { chaveDia } from '@/lib/formato'
import { api, apiPublica } from '@/services/api'
import exemplos from '@/test/assistente.json'
import type { Despesa } from '@/types/api.types'
import type { Pergunta } from '@/types/assistente.types'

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

export type RespostaFalsa = { status: number; corpo: unknown }

/** Os exemplos do contrato, pela pergunta. O arquivo é idêntico ao de `tests/Fixtures` na API: não mude só aqui. */
export const peloContrato = ({ pergunta }: Pergunta): RespostaFalsa => {
  const exemplo = Object.values(exemplos.respostas).find((e) => e.requisicao.pergunta === pergunta)
  return { status: 200, corpo: (exemplo ?? exemplos.respostas.sem_quadro).resposta }
}

/** Responde como a API Laravel, com um banco em memória novo a cada chamada. Sem `assistente`, ele está desligado. */
export function usarApiFalsa(despesasIniciais: Despesa[], assistente?: (dados: Pergunta) => RespostaFalsa | Promise<RespostaFalsa>) {
  const db: Record<string, { id: number }[]> = {
    despesas: structuredClone(despesasIniciais), orgaos: structuredClone(orgaos), fornecedores: structuredClone(fornecedores),
  }
  const arquivos = new Map<number, Blob>()
  let envios = 0

  const responder = (config: InternalAxiosRequestConfig, status: number, data: unknown = null) => {
    const resposta = { data, status, statusText: '', headers: {}, config }
    if (status >= 400) throw new AxiosError('erro', undefined, config, null, resposta)
    return resposta
  }

  api.defaults.adapter = apiPublica.defaults.adapter = async (config) => {
    const [, recurso, idTexto, subrecurso] = config.url!.split('/')
    const id = Number(idTexto)
    const corpo = typeof config.data === 'string' ? JSON.parse(config.data) : config.data
    const logado = config.headers.Authorization === 'Bearer valido'

    if (recurso === 'login') {
      return corpo.password === SENHA
        ? responder(config, 200, { token: 'valido', user: usuario })
        : responder(config, 401, { message: 'Credenciais incorretas.' })
    }
    if (recurso === 'assistente') {
      if (config.method === 'get') return responder(config, 200, { ativo: !!assistente })
      if (!assistente) return responder(config, 404, { message: 'Registro não encontrado.' })
      const { status, corpo: resposta } = await assistente(corpo)
      return responder(config, status, structuredClone(resposta))
    }
    if ((recurso === 'me' || config.method !== 'get') && !logado) return responder(config, 401, { message: 'Faça login para realizar esta ação.' })
    if (recurso === 'me') return responder(config, 200, usuario)
    if (recurso === 'logout') return responder(config, 204)

    if (recurso === 'despesas' && subrecurso === 'comprovante') {
      const despesa = (db.despesas as Despesa[]).find((d) => d.id === id)
      if (!despesa) return responder(config, 404, { message: 'Registro não encontrado.' })
      if (config.method === 'get') {
        const arquivo = arquivos.get(id)
        return arquivo ? responder(config, 200, arquivo) : responder(config, 404, { message: 'Registro não encontrado.' })
      }
      if (config.method === 'post') {
        const arquivo = (config.data as FormData).get('file') as File
        arquivos.set(id, arquivo)
        despesa.comprovante_path = `teste/${++envios}-${arquivo.name}`
        despesa.comprovante_mime = arquivo.type
        return responder(config, 201, structuredClone(despesa))
      }
      if (!despesa.comprovante_path) return responder(config, 404, { message: 'Registro não encontrado.' })
      arquivos.delete(id)
      despesa.comprovante_path = null
      despesa.comprovante_mime = null
      return responder(config, 204)
    }

    const lista = db[recurso]
    if (config.method === 'get') return responder(config, 200, structuredClone(lista))
    if (config.method === 'delete') {
      if ((recurso === 'orgaos' || recurso === 'fornecedores')
        && (db.despesas as Despesa[]).some((d) => (recurso === 'orgaos' ? d.orgao_id : d.fornecedor_id) === id)) {
        return responder(config, 409, { message: 'Não é possível excluir um registro com despesas vinculadas.' })
      }
      if (recurso === 'despesas') arquivos.delete(id)
      db[recurso] = lista.filter((x) => x.id !== id)
      return responder(config, 204)
    }

    if (recurso === 'despesas') {
      const atual = (db.despesas as Despesa[]).find((x) => x.id === id)
      const orgaoId = Number(corpo.orgao_id ?? atual?.orgao_id ?? 1)
      const fornecedorId = Number(corpo.fornecedor_id ?? atual?.fornecedor_id ?? 1)
      const orgao = (db.orgaos as Despesa['orgao'][]).find((o) => o.id === orgaoId)!
      const fornecedor = (db.fornecedores as Despesa['fornecedor'][]).find((f) => f.id === fornecedorId)!
      const salvo = novaDespesa(id || 1000, { ...atual, ...corpo, orgao_id: orgaoId, fornecedor_id: fornecedorId, orgao, fornecedor })
      db.despesas = [salvo, ...(db.despesas as Despesa[]).filter((x) => x.id !== salvo.id)]
      return responder(config, id ? 200 : 201, structuredClone(salvo))
    }

    const salvo = { motivo: recurso === 'orgaos' ? 7 : undefined, ...lista.find((x) => x.id === id), ...corpo, id: id || 1000 }
    db[recurso] = [salvo, ...lista.filter((x) => x.id !== salvo.id)]
    if (recurso === 'orgaos' || recurso === 'fornecedores') {
      const campo = recurso === 'orgaos' ? 'orgao' : 'fornecedor'
      const chaveId = recurso === 'orgaos' ? 'orgao_id' : 'fornecedor_id'
      db.despesas = (db.despesas as Despesa[]).map((d) => (d[chaveId] === salvo.id ? { ...d, [campo]: salvo } : d))
    }
    return responder(config, id ? 200 : 201, structuredClone(salvo))
  }
}
