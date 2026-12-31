import { expect, it } from 'vitest'
import { agrupar, limitar, porMes, repartir, somar, ultimosMeses, type Grupo } from '@/lib/analise'
import { novaDespesa } from '@/test/apiFalsa'

const grupo = (id: number, total: number): Grupo => ({ id, nome: `G${id}`, total, quantidade: 1 })

it('soma em centavos, sem erro de ponto flutuante', () => {
  expect(somar([novaDespesa(1, { valor: '0.10' }), novaDespesa(2, { valor: '0.20' })])).toBe(0.3)
  expect(somar([novaDespesa(1, { valor: '1.00' }), novaDespesa(2, { valor: '2.35' })])).toBe(3.35)
  expect(somar([novaDespesa(1, { valor: '19.99' }), novaDespesa(2, { valor: '0.01' })])).toBe(20)
})

it('agrupa por órgão, do maior para o menor', () => {
  const grupos = agrupar([novaDespesa(1), novaDespesa(2, { orgao_id: 2, valor: '500.00' }), novaDespesa(3)], 'orgao')
  expect(grupos.map((g) => [g.id, g.total, g.quantidade])).toEqual([[2, 500, 1], [1, 200, 2]])
})

it('sempre distribui exatamente 100 azulejos', () => {
  expect(repartir([grupo(1, 1), grupo(2, 1), grupo(3, 1)])).toEqual([34, 33, 33])
  expect(repartir([grupo(1, 999_999), grupo(2, 1)])).toEqual([100, 0])
  expect(repartir([])).toEqual([])
})

it('soma em "Outros" o que passa do limite, sem perder valor', () => {
  const grupos = Array.from({ length: 12 }, (_, i) => grupo(i + 1, 12 - i))
  const limitados = limitar(grupos)
  expect(limitados).toHaveLength(9)
  expect(limitados.at(-1)).toMatchObject({ id: null, nome: 'Outros 4', total: 10 })
  // Um só de fora ocuparia o mesmo espaço que "Outros 1".
  expect(limitar(grupos.slice(0, 9)).every((g) => g.id !== null)).toBe(true)
})

it('traz doze meses, terminando no atual, mesmo sem despesas', () => {
  const meses = porMes([novaDespesa(1)])
  expect(meses).toHaveLength(12)
  expect(meses.at(-1)).toMatchObject({ total: 100, quantidade: 1 })
  expect(meses[0].total).toBe(0)
})

it('conta no mês do gasto, não no do cadastro', () => {
  const antigo = ultimosMeses(12)[8]
  const meses = porMes([novaDespesa(1, { data_despesa: `${antigo}-01` })])
  expect(meses.filter((m) => m.quantidade > 0)).toEqual([{ mes: antigo, total: 100, quantidade: 1 }])
})
