import { screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

// O elemento do NumberFlow depende de APIs do navegador que o jsdom não tem.
vi.mock('@number-flow/react', () => ({ default: ({ value }: { value: number }) => <span>{value}</span> }))

it('divide o gasto por órgão e por fornecedor', async () => {
  usarApiFalsa([novaDespesa(1, { valor: '750.00' }), novaDespesa(2, { orgao_id: 2, valor: '250.00' })])
  const pessoa = abrir('/')
  const [painel] = await screen.findAllByRole('img', { name: /Painel de 100 azulejos/ })
  expect(painel).toHaveAccessibleName(/Secretaria de Saúde: 75; Secretaria de Educação: 25/)

  await pessoa.click(screen.getByRole('radio', { name: 'Quem recebeu' }))
  expect(painel).toHaveAccessibleName(/MedVida Ltda: 100/)
})

it('leva a busca para a lista de despesas', async () => {
  usarApiFalsa([novaDespesa(1)])
  abrir('/')
  const busca = await screen.findByRole('search')
  expect(within(busca).getByLabelText('O que você quer conferir?')).toBeVisible()
})

it('explica o painel vazio', async () => {
  usarApiFalsa([])
  abrir('/')
  expect(await screen.findByText('Ainda não há despesas registradas')).toBeVisible()
})
