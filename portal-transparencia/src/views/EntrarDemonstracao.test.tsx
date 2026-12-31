import { screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { usarDemonstracao } from '@/demo/api'
import { abrir } from '@/test/abrir'

vi.mock('@/lib/demonstracao', async (original) => ({ ...await original<object>(), DEMONSTRACAO: true }))

it('avisa que é demonstração e entra na gestão sem senha', async () => {
  usarDemonstracao(0)
  const pessoa = abrir('/despesas/nova')
  expect(await screen.findByRole('complementary', { name: 'Demonstração' })).toHaveTextContent('Demonstração com dados fictícios')

  await pessoa.click(await screen.findByRole('button', { name: 'Entrar como gestor' }))
  expect(await screen.findByRole('heading', { name: 'Registrar despesa' })).toBeVisible()
})
