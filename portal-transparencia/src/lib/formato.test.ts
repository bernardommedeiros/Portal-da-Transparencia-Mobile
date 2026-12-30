import { expect, it, vi } from 'vitest'
import { chaveDia, chaveMes, data, dataLonga, nomeMes, plural, semAcento } from '@/lib/formato'

it('monta a chave do mês com dois dígitos', () => {
  expect(chaveMes(new Date(2026, 2, 31))).toBe('2026-03')
  expect(nomeMes('2026-03')).toBe('Março de 2026')
})

it.each(['America/Sao_Paulo', 'UTC', 'Asia/Tokyo'])('mantém o dia escrito de uma data sem hora em %s', (fuso) => {
  vi.stubEnv('TZ', fuso)
  expect(chaveMes('2026-03-01')).toBe('2026-03')
  expect(chaveDia('2026-03-01')).toBe('2026-03-01')
  expect(new Date(2026, 2, 1).getTimezoneOffset()).toBe({ 'America/Sao_Paulo': 180, UTC: 0, 'Asia/Tokyo': -540 }[fuso])
  vi.unstubAllEnvs()
})

it('escreve o dia da despesa', () => {
  expect(data('2026-03-01')).toBe('01 mar 2026')
  expect(dataLonga('2026-03-01')).toBe('1 de março de 2026')
})

it('concorda em número', () => {
  expect(plural(0, 'despesa', 'despesas')).toBe('0 despesas')
  expect(plural(1, 'despesa', 'despesas')).toBe('1 despesa')
})

it('ignora acento e caixa na busca', () => {
  expect(semAcento('Vigilância É AÇÃO')).toBe('vigilancia e acao')
})
