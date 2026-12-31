import { expect, it } from 'vitest'
import { filtrarDespesas, filtrosValidos, ordenarDespesas } from '@/lib/filtros'
import { novaDespesa } from '@/test/apiFalsa'

const despesas = [
  novaDespesa(1, { valor: '50.00', data_despesa: '2026-01-10' }),
  novaDespesa(2, { descricao: 'Vigilância patrimonial', valor: '900.00', fornecedor_id: 2, comprovante_path: 'a.pdf', data_despesa: '2026-03-10' }),
  novaDespesa(3, { valor: '300.00', orgao_id: 2, data_despesa: '2026-02-10' }),
]
const ids = (busca: string) => filtrarDespesas(despesas, new URLSearchParams(busca)).map((d) => d.id)

it.each([
  ['', [1, 2, 3]],
  ['busca=vigilancia', [2]],
  ['busca=medicamentos educacao', [3]],
  ['busca=99.999.003', [2]],
  ['busca=99999003000148', [2]],
  ['busca=99999003 vigilancia', [2]],
  ['busca=99999009', []],
  ['orgao=2', [3]],
  ['fornecedor=2', [2]],
  ['mes=2026-02', [3]],
  ['de=2026-02', [2, 3]],
  ['ate=2026-02', [1, 3]],
  ['de=2026-02&ate=2026-02', [3]],
  ['de=2026-03&ate=2026-01', []],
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

it('ignora filtros que não fazem sentido e mantém os demais', () => {
  const limpar = (busca: string) => filtrosValidos(new URLSearchParams(busca)).toString()
  expect(limpar('mes=abc&min=x&max=-1&comprovante=talvez&orgao=2&pagina=3')).toBe('orgao=2&pagina=3')
  expect(limpar('mes=2026-13')).toBe('')
  expect(limpar('min=%20&max=&orgao=abc&fornecedor=-1&ordem=invalida')).toBe('')
  expect(limpar('mes=2026-02&min=10.5&comprovante=nao&ordem=maior')).toBe('mes=2026-02&min=10.5&comprovante=nao&ordem=maior')
})
