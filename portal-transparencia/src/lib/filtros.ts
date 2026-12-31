import { chaveMes, semAcento } from '@/lib/formato'
import type { Despesa } from '@/types/api.types'

/** Para achar "99999001000159" em "99.999.001/0001-59", e o contrário. */
const soLetrasENumeros = (texto: string) => semAcento(texto).replace(/[^0-9a-z]/g, '')

export const ORDENS = [
  { id: 'recente', nome: 'Mais recentes' },
  { id: 'antiga', nome: 'Mais antigas' },
  { id: 'maior', nome: 'Maior valor' },
  { id: 'menor', nome: 'Menor valor' },
] as const

export type Ordem = (typeof ORDENS)[number]['id']

const numero = (v: string) => v.trim() !== '' && Number.isFinite(Number(v)) && Number(v) >= 0

const ehMes = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v)

const VALIDOS: Record<string, (valor: string) => boolean> = {
  mes: ehMes,
  de: ehMes,
  ate: ehMes,
  min: numero,
  max: numero,
  orgao: (v) => /^\d+$/.test(v),
  fornecedor: (v) => /^\d+$/.test(v),
  ordem: (v) => ORDENS.some((o) => o.id === v),
  comprovante: (v) => v === 'sim' || v === 'nao',
}

/** O endereço pode ter sido digitado ou cortado: um filtro que não faz sentido é ignorado, em vez de quebrar a tela. */
export function filtrosValidos(params: URLSearchParams) {
  return new URLSearchParams([...params].filter(([chave, valor]) => VALIDOS[chave]?.(valor) ?? true))
}

export function filtrarDespesas(despesas: Despesa[], filtros: URLSearchParams) {
  const f = (chave: string) => filtros.get(chave)
  const termos = semAcento(f('busca') ?? '').split(/\s+/).filter(Boolean)

  return despesas.filter((d) => {
    const valor = Number(d.valor)
    if (f('orgao') && String(d.orgao_id) !== f('orgao')) return false
    if (f('fornecedor') && String(d.fornecedor_id) !== f('fornecedor')) return false
    if (f('mes') && chaveMes(d.data_despesa) !== f('mes')) return false
    if (f('de') && chaveMes(d.data_despesa) < f('de')!) return false
    if (f('ate') && chaveMes(d.data_despesa) > f('ate')!) return false
    if (f('min') && valor < Number(f('min'))) return false
    if (f('max') && valor > Number(f('max'))) return false
    if (f('comprovante') && (f('comprovante') === 'sim') !== !!d.comprovante_path) return false
    if (termos.length === 0) return true
    const texto = semAcento(`${d.descricao} ${d.orgao.name} ${d.fornecedor.name} ${d.fornecedor.document}`)
    const documento = soLetrasENumeros(d.fornecedor.document)
    return termos.every((t) => texto.includes(t) || (/\d/.test(t) && documento.includes(soLetrasENumeros(t))))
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
