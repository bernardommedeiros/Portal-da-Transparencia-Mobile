import { expect, it } from 'vitest'
import { formasLivres, sugerirCores } from '@/lib/cores'

const orgao = (id: number, cor: number, motivo: number) => ({ id, name: `Órgão ${id}`, cor, motivo })

it.each([
  ['Secretaria de Educação', 2], ['Secretaria de Meio Ambiente', 8], ['Fundação de Saúde', 3], ['SECRETARIA DE FINANÇAS', 7],
])('para "%s", sugere primeiro a cor %i', (nome, cor) => {
  expect(sugerirCores(nome, [])[0]).toMatchObject({ cor, motivo: 'combina com o nome' })
})

it('não confunde um pedaço no meio da palavra', () => {
  expect(sugerirCores('Departamento de Partes', []).every((s) => s.motivo === 'ainda não usada')).toBe(true)
})

it('sem tema no nome, sugere as cores que ninguém usa', () => {
  const outros = [1, 2, 3, 4, 5, 7].map((cor, i) => orgao(i + 1, cor, 0))
  expect(sugerirCores('', outros)).toMatchObject([
    { cor: 6, motivo: 'ainda não usada' }, { cor: 8, motivo: 'ainda não usada' }, { motivo: 'pouco usada' },
  ])
})

it('só oferece formas que ainda não existem na cor, até acabarem', () => {
  expect(formasLivres(3, [orgao(1, 3, 0), orgao(2, 3, 5), orgao(3, 4, 1)])).toEqual([1, 2, 3, 4, 6, 7])
  expect(formasLivres(3, Array.from({ length: 8 }, (_, i) => orgao(i, 3, i)))).toHaveLength(8)
})
