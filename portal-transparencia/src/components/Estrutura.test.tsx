import { screen, within } from '@testing-library/react'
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

it('mostra o crédito com link para o GitHub e os repositórios no rodapé', () => {
  abrir('/')
  const rodape = within(screen.getByRole('contentinfo'))
  expect(rodape.getByText(/Desenvolvido por/)).toBeVisible()
  expect(rodape.getByRole('link', { name: 'Bernardo Medeiros' })).toHaveAttribute('href', 'https://github.com/bernardommedeiros')
  expect(rodape.getByRole('link', { name: 'Repositório do app' })).toHaveAttribute('href', 'https://github.com/bernardommedeiros/Portal-da-Transparencia-Mobile')
  expect(rodape.getByRole('link', { name: 'Repositório da API' })).toHaveAttribute('href', 'https://github.com/bernardommedeiros/Portal-da-Transparencia-API')
})
