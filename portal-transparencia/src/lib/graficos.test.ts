import { expect, it } from 'vitest'
import { acumular, fluxos, porFaixa, porMes, somar } from '@/lib/analise'
import { novaDespesa } from '@/test/apiFalsa'

const despesas = [
  novaDespesa(1, { valor: '10000.00' }),
  novaDespesa(2, { valor: '10000.01', fornecedor_id: 2 }),
  novaDespesa(3, { valor: '300000.00', orgao_id: 2 }),
]

it('coloca o valor do limite na faixa de baixo e não perde nenhuma despesa', () => {
  const faixas = porFaixa(despesas)
  expect(faixas.map((f) => f.quantidade)).toEqual([1, 1, 0, 0, 0, 1])
})

it('acumula até chegar ao total', () => {
  expect(acumular(porMes(despesas)).at(-1)?.acumulado).toBeCloseTo(somar(despesas), 2)
})

it('liga órgão e fornecedor conservando o total', () => {
  const caminhos = fluxos(despesas)
  expect(caminhos[0]).toMatchObject({ de: { id: 2 }, para: { id: 1 }, total: 300_000 })
  expect(caminhos.reduce((s, f) => s + f.total, 0)).toBeCloseTo(somar(despesas), 2)
})
