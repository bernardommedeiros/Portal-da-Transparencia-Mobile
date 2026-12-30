import { expect, it } from 'vitest'
import { chaveMes, nomeMes, plural, semAcento } from '@/lib/formato'

it('monta a chave do mês com dois dígitos', () => {
  expect(chaveMes(new Date(2026, 2, 31))).toBe('2026-03')
  expect(nomeMes('2026-03')).toBe('Março de 2026')
})

it('concorda em número', () => {
  expect(plural(0, 'despesa', 'despesas')).toBe('0 despesas')
  expect(plural(1, 'despesa', 'despesas')).toBe('1 despesa')
})

it('ignora acento e caixa na busca', () => {
  expect(semAcento('Vigilância É AÇÃO')).toBe('vigilancia e acao')
})
