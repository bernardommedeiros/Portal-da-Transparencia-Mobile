import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { abrir } from '@/test/abrir'
import { usarApiFalsa } from '@/test/apiFalsa'

beforeEach(() => usarApiFalsa([]))

it('troca o tema e oferece a volta', async () => {
  const pessoa = abrir('/')
  const antes = screen.getByRole('button', { name: /Usar tema/ }).getAttribute('aria-label')
  await pessoa.click(screen.getByRole('button', { name: /Usar tema/ }))
  expect(screen.getByRole('button', { name: /Usar tema/ })).not.toHaveAccessibleName(antes!)
})

it('explica o endereço que não existe e leva o foco ao conteúdo ao sair dele', async () => {
  const pessoa = abrir('/nao-existe')
  expect(await screen.findByText('Esta página não existe')).toBeVisible()
  await pessoa.click(screen.getByRole('link', { name: 'Portal da Transparência' }))
  expect(screen.getByRole('main')).toHaveFocus()
})
