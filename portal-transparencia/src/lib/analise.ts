import type { Despesa, TipoEntidade } from '@/types/api.types'
import type { Peca } from '@/lib/azulejo'
import { chaveMes } from '@/lib/formato'

export interface Grupo extends Peca {
  /** null é a soma dos grupos que não couberam no painel. */
  id: number | null
  nome: string
  total: number
  quantidade: number
}

/** Converte decimal em centavos inteiros pela string, evitando desvios binários como `1.005 * 100`. */
function paraCentavos(valor: string | number) {
  const texto = String(valor).trim()
  const negativo = texto.startsWith('-')
  const [inteiro = '0', fracao = ''] = texto.replace(/^[+-]/, '').split('.')
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0').slice(0, 2))
  return negativo ? -centavos : centavos
}

/** Soma em centavos, para não acumular erro de ponto flutuante. */
export const somar = (despesas: Despesa[]) =>
  despesas.reduce((s, d) => s + paraCentavos(d.valor), 0) / 100

export function agrupar(despesas: Despesa[], tipo: TipoEntidade): Grupo[] {
  const porId = new Map<number, { peca: Peca; nome: string; itens: Despesa[] }>()
  for (const d of despesas) {
    const { id, name, ...resto } = d[tipo]
    const grupo = porId.get(id)
    if (grupo) grupo.itens.push(d)
    else porId.set(id, { peca: 'cor' in resto ? { id, cor: resto.cor, motivo: resto.motivo } : { id }, nome: name, itens: [d] })
  }
  return [...porId]
    .map(([id, g]) => ({ ...g.peca, id, nome: g.nome, total: somar(g.itens), quantidade: g.itens.length }))
    .sort((a, b) => b.total - a.total)
}

/** Mantém os maiores e junta o resto, porque o painel só distingue bem até oito identidades. */
export function limitar(grupos: Grupo[], maximo = 8): Grupo[] {
  // "Outros 1" ocuparia o mesmo espaço que o nome de quem ficou de fora.
  if (grupos.length <= maximo + 1) return grupos
  const resto = grupos.slice(maximo)
  return [
    ...grupos.slice(0, maximo),
    {
      id: null,
      nome: `Outros ${resto.length}`,
      total: resto.reduce((s, g) => s + paraCentavos(g.total.toFixed(2)), 0) / 100,
      quantidade: resto.reduce((s, g) => s + g.quantidade, 0),
    },
  ]
}

/** Reparte as peças pelo método dos maiores restos: a soma dá sempre o total de peças. */
export function repartir(grupos: Grupo[], pecas = 100): number[] {
  const total = grupos.reduce((s, g) => s + g.total, 0)
  if (total === 0) return grupos.map(() => 0)
  const exatos = grupos.map((g) => (g.total / total) * pecas)
  const partes = exatos.map(Math.floor)
  const faltam = pecas - partes.reduce((s, n) => s + n, 0)
  exatos
    .map((e, i) => ({ i, resto: e - Math.floor(e) }))
    .sort((a, b) => b.resto - a.resto)
    .slice(0, faltam)
    .forEach(({ i }) => partes[i]++)
  return partes
}

/** Os últimos meses, contando o atual, do mais antigo ao mais novo. */
export function ultimosMeses(quantos: number, hoje = new Date()) {
  return Array.from({ length: quantos }, (_, i) => chaveMes(new Date(hoje.getFullYear(), hoje.getMonth() - quantos + 1 + i, 1)))
}

/** Inclui os meses que não tiveram despesa. */
export function porMes(despesas: Despesa[], quantos = 12) {
  const chaves = ultimosMeses(quantos)
  return chaves.map((mes) => {
    const itens = despesas.filter((d) => chaveMes(d.data_despesa) === mes)
    return { mes, total: somar(itens), quantidade: itens.length }
  })
}

export function acumular(meses: ReturnType<typeof porMes>) {
  let acumulado = 0
  return meses.map((m) => {
    acumulado += m.total
    return { ...m, acumulado }
  })
}

/** Limites em reais; cada faixa vai do valor anterior até este. */
const FAIXAS = [
  [10_000, 'Até 10 mil'], [25_000, '10 a 25 mil'], [50_000, '25 a 50 mil'],
  [100_000, '50 a 100 mil'], [250_000, '100 a 250 mil'], [Infinity, 'Mais de 250 mil'],
] as const

export function porFaixa(despesas: Despesa[]) {
  return FAIXAS.map(([ate, faixa], i) => {
    const de = i === 0 ? 0 : FAIXAS[i - 1][0]
    const itens = despesas.filter((d) => Number(d.valor) > de && Number(d.valor) <= ate)
    return { faixa, quantidade: itens.length, total: somar(itens) }
  })
}

export interface Fluxo {
  de: Grupo
  para: Grupo
  total: number
}

/** Quanto saiu de cada órgão para cada fornecedor, com os menores somados em "Outros". */
export function fluxos(despesas: Despesa[], maximo = 5): Fluxo[] {
  const orgaos = limitar(agrupar(despesas, 'orgao'), maximo)
  const fornecedores = limitar(agrupar(despesas, 'fornecedor'), maximo)
  const pertence = (grupos: Grupo[], g: Grupo, id: number) => (g.id === null ? !grupos.some((x) => x.id === id) : g.id === id)
  return orgaos
    .flatMap((de) => fornecedores.map((para) => ({
      de,
      para,
      total: somar(despesas.filter((d) => pertence(orgaos, de, d.orgao_id) && pertence(fornecedores, para, d.fornecedor_id))),
    })))
    .filter((f) => f.total > 0)
    .sort((a, b) => b.total - a.total)
}
