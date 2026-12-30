import { chaveMes, semAcento } from '@/lib/formato'
import type { Despesa } from '@/types/api.types'

export const ORDENS = [
  { id: 'recente', nome: 'Mais recentes' },
  { id: 'antiga', nome: 'Mais antigas' },
  { id: 'maior', nome: 'Maior valor' },
  { id: 'menor', nome: 'Menor valor' },
] as const

export type Ordem = (typeof ORDENS)[number]['id']

export function filtrarDespesas(despesas: Despesa[], filtros: URLSearchParams) {
  const f = (chave: string) => filtros.get(chave)
  const termos = semAcento(f('busca') ?? '').split(/\s+/).filter(Boolean)

  return despesas.filter((d) => {
    const valor = Number(d.valor)
    if (f('orgao') && String(d.orgao_id) !== f('orgao')) return false
    if (f('fornecedor') && String(d.fornecedor_id) !== f('fornecedor')) return false
    if (f('mes') && chaveMes(d.data_despesa) !== f('mes')) return false
    if (f('min') && valor < Number(f('min'))) return false
    if (f('max') && valor > Number(f('max'))) return false
    if (f('comprovante') && (f('comprovante') === 'sim') !== !!d.comprovante_path) return false
    if (termos.length === 0) return true
    const texto = semAcento(`${d.descricao} ${d.orgao.name} ${d.fornecedor.name} ${d.fornecedor.document}`)
    return termos.every((t) => texto.includes(t))
  })
}

export function ordenarDespesas(despesas: Despesa[], ordem: Ordem) {
  const porData = (a: Despesa, b: Despesa) => b.data_despesa.localeCompare(a.data_despesa) || b.id - a.id
  const porValor = (a: Despesa, b: Despesa) => Number(b.valor) - Number(a.valor) || b.id - a.id
  const comparar = {
    recente: porData,
    antiga: (a: Despesa, b: Despesa) => -porData(a, b),
    maior: porValor,
    menor: (a: Despesa, b: Despesa) => -porValor(a, b),
  }[ordem]
  return [...despesas].sort(comparar)
}
