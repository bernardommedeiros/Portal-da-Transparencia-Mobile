import { expect, it } from 'vitest'
import { achaPalavras, palavrasDaBusca } from '@/lib/busca'

const acha = (busca: string, texto: string, documento = '99.999.001/0001-59', gestor = false) =>
  achaPalavras(palavrasDaBusca(busca), ['Gasto', texto], documento, gestor)
const comCpf = 'Ana ***.982.247-** ME'

it.each(['982', '247', '982.247', '***', '000', '00'])('visitante não acha "%s" pelo CPF mascarado', (busca) => {
  expect(acha(busca, comCpf, '12.345.678/9123-45')).toBe(false)
  expect(acha(busca, 'Ana', '***.982.247-**')).toBe(false)
})

it.each(['982', '529.982.247-25', '52998224725'])('quem entrou acha "%s" no documento', (busca) => {
  expect(acha(busca, 'Ana', '529.982.247-25', true)).toBe(true)
  expect(acha(busca, 'Ana', '529.982.247-25')).toBe(false)
})

it('quem entrou acha o CPF escrito no nome', () => expect(acha('529.982', 'Ana 529.982.247-25', undefined, true)).toBe(true))

it.each([
  ['99.999.001', true], ['99999001000159', true], ['001/0001', true], ['100%', false], ['001%', false], ['.', false], ['ana', true],
])('normaliza "%s" como a API', (busca, esperado) => expect(acha(busca, 'Ana')).toBe(esperado))

it('procura letras no CNPJ alfanumérico e usa só as dez primeiras palavras', () => {
  expect(acha('01de', 'Ana', '12.ABC.345/01DE-35')).toBe(true)
  expect(acha('a n an na ana g ga gas gast gasto inexistente', 'Ana')).toBe(true)
})

it('acha outro número de onze dígitos, que não é CPF', () => expect(acha('247-26', 'Processo 529.982.247-26')).toBe(true))
