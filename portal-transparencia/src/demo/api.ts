import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import * as iniciais from '@/demo/dados'
import { api } from '@/services/api'
import type { Despesa, Fornecedor, Orgao, Usuario } from '@/types/api.types'

const ESPERA = 250
const DIA = 24 * 60 * 60 * 1000
const FORMAS = [0, 1, 2, 3, 4, 5, 6, 7]
const usuario: Usuario = { id: 1, name: 'Gestor', email: 'gestor@example.com' }

interface Banco { orgaos: Orgao[]; fornecedores: Fornecedor[]; despesas: Despesa[] }
type Recurso = keyof Banco

const proximoId = (lista: { id: number }[]) => Math.max(0, ...lista.map((x) => x.id)) + 1

/** "2026-03-01", no fuso de quem lê: o padrão sueco é o ISO. */
const diaLocal = (quando: Date) => quando.toLocaleDateString('sv-SE')

function criarBanco(): Banco {
  const orgaos = structuredClone(iniciais.orgaos)
  const fornecedores = structuredClone(iniciais.fornecedores)
  const agora = Date.now()
  const despesas = iniciais.despesas.map(([id, idade, orgao_id, fornecedor_id, valor, descricao]) => {
    const quando = new Date(agora - idade * DIA)
    return {
      id, orgao_id, fornecedor_id, descricao, valor,
      data_despesa: diaLocal(quando), created_at: quando.toISOString(),
      comprovante_path: null, comprovante_mime: null,
      orgao: orgaos.find((o) => o.id === orgao_id)!,
      fornecedor: fornecedores.find((f) => f.id === fornecedor_id)!,
    }
  })
  return { orgaos, fornecedores, despesas }
}

/** Como na API, dois órgãos da mesma cor não repetem a forma enquanto houver uma livre. */
function escolherMotivo(orgao: Orgao, orgaos: Orgao[]) {
  const usados = orgaos.filter((o) => o.id !== orgao.id && o.cor === orgao.cor).map((o) => o.motivo)
  if (orgao.motivo !== undefined && !usados.includes(orgao.motivo)) return orgao.motivo
  const livres = FORMAS.filter((f) => !usados.includes(f))
  const opcoes = livres.length > 0 ? livres : FORMAS
  return opcoes[Math.floor(Math.random() * opcoes.length)]
}

/** Troca a API por um banco em memória: nada sai do navegador, e recarregar a página desfaz tudo. */
export function usarDemonstracao(espera = ESPERA) {
  const banco = criarBanco()
  const arquivos = new Map<number, File>()
  let envios = 0

  const salvar = (recurso: Recurso, id: number | undefined, dados: object) => {
    const atual = banco[recurso].find((x) => x.id === id)
    const novo = { id: proximoId(banco[recurso]) }

    if (recurso === 'despesas') {
      const agora = new Date()
      const base = atual ?? {
        ...novo, data_despesa: diaLocal(agora), created_at: agora.toISOString(), comprovante_path: null, comprovante_mime: null,
      }
      const despesa = { ...base, ...dados } as Despesa
      despesa.orgao = banco.orgaos.find((o) => o.id === despesa.orgao_id)!
      despesa.fornecedor = banco.fornecedores.find((f) => f.id === despesa.fornecedor_id)!
      banco.despesas = atual ? banco.despesas.map((d) => (d.id === id ? despesa : d)) : [despesa, ...banco.despesas]
      return despesa
    }

    if (recurso === 'orgaos') {
      const orgao = { ...(atual ?? novo), ...dados } as Orgao
      orgao.motivo = escolherMotivo(orgao, banco.orgaos)
      banco.orgaos = [...banco.orgaos.filter((o) => o.id !== orgao.id), orgao].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
      banco.despesas = banco.despesas.map((d) => (d.orgao_id === orgao.id ? { ...d, orgao } : d))
      return orgao
    }

    const fornecedor = { ...(atual ?? novo), ...dados } as Fornecedor
    banco.fornecedores = [...banco.fornecedores.filter((f) => f.id !== fornecedor.id), fornecedor].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    banco.despesas = banco.despesas.map((d) => (d.fornecedor_id === fornecedor.id ? { ...d, fornecedor } : d))
    return fornecedor
  }

  const comprovante = (metodo: string, id: number, corpo: unknown): [number, unknown?] => {
    if (metodo === 'get') return arquivos.has(id) ? [200, arquivos.get(id)] : [404, { message: 'Comprovante não encontrado.' }]
    const arquivo = metodo === 'post' ? (corpo as FormData).get('file') as File : undefined
    if (arquivo) arquivos.set(id, arquivo)
    else arquivos.delete(id)
    // O caminho muda a cada envio para a tela buscar o arquivo novo, e não o que ficou guardado.
    const campos = { comprovante_path: arquivo ? `demo/${++envios}` : null, comprovante_mime: arquivo?.type ?? null }
    banco.despesas = banco.despesas.map((d) => (d.id === id ? { ...d, ...campos } : d))
    return arquivo ? [201, banco.despesas.find((d) => d.id === id)] : [204]
  }

  const atender = (config: InternalAxiosRequestConfig): [number, unknown?] => {
    const [, recurso, idTexto, anexo] = config.url!.split('/')
    const metodo = config.method!
    const id = idTexto ? Number(idTexto) : undefined
    const corpo: unknown = typeof config.data === 'string' ? JSON.parse(config.data) : config.data

    if (recurso === 'login') return [200, { token: 'demonstracao', user: usuario }]
    if (recurso === 'me') return [200, usuario]
    if (recurso === 'logout') return [204]
    if (!(recurso in banco)) return [404, { message: 'Endereço não encontrado.' }]

    const nome = recurso as Recurso
    if (id !== undefined && !banco[nome].some((x) => x.id === id)) return [404, { message: 'Registro não encontrado.' }]
    if (anexo) return comprovante(metodo, id!, corpo)
    if (metodo === 'get') return [200, banco[nome]]
    if (metodo === 'delete') {
      Object.assign(banco, { [nome]: banco[nome].filter((x) => x.id !== id) })
      if (nome === 'despesas') arquivos.delete(id!)
      return [204]
    }
    return [id === undefined ? 201 : 200, salvar(nome, id, corpo as object)]
  }

  api.defaults.adapter = async (config) => {
    await new Promise((pronto) => { setTimeout(pronto, espera) })
    const [status, dados = null] = atender(config)
    const resposta: AxiosResponse = { data: dados, status, statusText: '', headers: {}, config }
    if (status >= 400) throw new AxiosError('erro', undefined, config, null, resposta)
    return resposta
  }
}
