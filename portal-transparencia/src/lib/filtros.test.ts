import { expect, it } from 'vitest'
import { filtrarDespesas, ordenarDespesas } from '@/lib/filtros'
import { novaDespesa } from '@/test/apiFalsa'

const despesas = [
  novaDespesa(1, { valor: '50.00', created_at: '2026-01-10T12:00:00Z' }),
  novaDespesa(2, { descricao: 'Vigilância patrimonial', valor: '900.00', fornecedor_id: 2, comprovante_path: 'a.pdf', created_at: '2026-03-10T12:00:00Z' }),
  novaDespesa(3, { valor: '300.00', orgao_id: 2, created_at: '2026-02-10T12:00:00Z' }),
]
const ids = (busca: string) => filtrarDespesas(despesas, new URLSearchParams(busca)).map((d) => d.id)

it.each([
  ['', [1, 2, 3]],
  ['busca=vigilancia', [2]],
  ['busca=medicamentos educacao', [3]],
  ['busca=99.999.003', [2]],
  ['orgao=2', [3]],
  ['fornecedor=2', [2]],
  ['mes=2026-02', [3]],
  ['min=300', [2, 3]],
  ['max=300', [1, 3]],
  ['comprovante=sim', [2]],
  ['comprovante=nao&min=100', [3]],
])('filtra com "%s"', (busca, esperado) => expect(ids(busca)).toEqual(esperado))

it('ordena sem alterar a lista original', () => {
  const ordem = (o: Parameters<typeof ordenarDespesas>[1]) => ordenarDespesas(despesas, o).map((d) => d.id)
  expect(ordem('recente')).toEqual([2, 3, 1])
  expect(ordem('antiga')).toEqual([1, 3, 2])
  expect(ordem('maior')).toEqual([2, 3, 1])
  expect(ordem('menor')).toEqual([1, 3, 2])
  expect(despesas.map((d) => d.id)).toEqual([1, 2, 3])
})
