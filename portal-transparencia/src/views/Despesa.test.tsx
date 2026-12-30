import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

beforeEach(() => usarApiFalsa([
  novaDespesa(1, { valor: '100.00' }), novaDespesa(2, { valor: '300.00' }), novaDespesa(3, { valor: '200.00' }),
]))

it('mostra a despesa e a posição entre as parecidas, sem ações de gestão', async () => {
  abrir('/despesas/3')
  expect(await screen.findByRole('heading', { level: 1, name: 'Medicamentos' })).toBeVisible()
  expect(screen.getByText(/É a 2ª maior entre as 3 despesas/)).toBeVisible()
  expect(screen.getByText('Esta despesa ainda não tem comprovante anexado.')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Excluir' })).toBeNull()
})

it('pede confirmação antes de excluir', async () => {
  const pessoa = abrir('/despesas/3', { logado: true })
  await pessoa.click(await screen.findByRole('button', { name: 'Excluir' }))
  expect(await screen.findByRole('alertdialog')).toHaveTextContent(/Não dá para desfazer/)
  await pessoa.click(screen.getByRole('button', { name: 'Excluir despesa' }))
  expect(await screen.findByText('2 despesas')).toBeVisible()
})

it('avisa quando a despesa não existe', async () => {
  abrir('/despesas/99')
  expect(await screen.findByText('Esta página não existe')).toBeVisible()
})
