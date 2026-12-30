import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

beforeEach(() => usarApiFalsa([novaDespesa(1, { valor: '100.00' })]))

it('manda o visitante para o login', async () => {
  abrir('/despesas/nova')
  expect(await screen.findByRole('heading', { name: 'Área de gestão' })).toBeVisible()
})

it('diz o que falta em cada campo', async () => {
  const pessoa = abrir('/despesas/nova', { logado: true })
  await pessoa.click(await screen.findByRole('button', { name: 'Registrar despesa' }))
  expect(await screen.findByText('Descreva o que foi comprado ou contratado.')).toBeVisible()
  expect(screen.getByText('Escolha o órgão que fez o gasto.')).toBeVisible()
  expect(screen.getByText('Escolha quem recebeu o pagamento.')).toBeVisible()
  expect(screen.getByText('Informe o valor pago.')).toBeVisible()
})

it('entende o valor digitado no formato brasileiro', async () => {
  const pessoa = abrir('/despesas/1/editar', { logado: true })
  const valor = await screen.findByLabelText('Valor')
  await pessoa.clear(valor)
  await pessoa.type(valor, '1.234,56')
  await pessoa.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  expect((await screen.findAllByText(/R\$\s1\.234,56/)).length).toBeGreaterThan(0)
})
