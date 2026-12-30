import { expect, it } from 'vitest'
import { giro, identidade } from '@/lib/azulejo'

it('dá uma identidade diferente a cada um dos 64 primeiros ids', () => {
  const vistas = Array.from({ length: 64 }, (_, i) => JSON.stringify(identidade({ id: i + 1 })))
  expect(new Set(vistas).size).toBe(64)
})

it('reserva a cor neutra para a soma dos demais', () => {
  expect(identidade({ id: null }).cor).toBe(0)
  expect(identidade({ id: 1 }).cor).not.toBe(0)
})

it('usa a cor escolhida e a forma sorteada quando existem', () => {
  expect(identidade({ id: 1, cor: 6, motivo: 3 })).toEqual({ cor: 6, motivo: 3 })
})

it('gira as peças sempre do mesmo jeito, em ângulos retos', () => {
  for (let celula = 0; celula < 100; celula++) expect([0, 90, 180, 270]).toContain(giro(celula))
  expect(giro(42)).toBe(giro(42))
})
