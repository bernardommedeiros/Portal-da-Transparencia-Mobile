import { cleanup, fireEvent, screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { token } from '@/services/api'
import { abrir } from '@/test/abrir'
import { novaDespesa, SENHA, usarApiFalsa } from '@/test/apiFalsa'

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
  expect(screen.getByText('Informe o dia em que o gasto aconteceu.')).toBeVisible()
})

it('entende o valor digitado no formato brasileiro', async () => {
  const pessoa = abrir('/despesas/1/editar', { logado: true })
  const valor = await screen.findByLabelText('Valor')
  await pessoa.clear(valor)
  await pessoa.type(valor, '1.234,56')
  await pessoa.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  expect((await screen.findAllByText(/R\$\s1\.234,56/)).length).toBeGreaterThan(0)
})

it('registra um gasto antigo no mês em que ele aconteceu', async () => {
  const pessoa = abrir('/despesas/nova', { logado: true })
  await pessoa.type(await screen.findByLabelText('O que foi pago'), 'Reforma da praça')
  await pessoa.click(screen.getByRole('combobox', { name: /Quem gastou/ }))
  await pessoa.click(await screen.findByRole('option', { name: 'Secretaria de Obras' }))
  await pessoa.click(screen.getByRole('combobox', { name: /Quem recebeu/ }))
  await pessoa.click(await screen.findByRole('option', { name: /MedVida/ }))
  await pessoa.type(screen.getByLabelText('Valor'), '500')
  fireEvent.change(screen.getByLabelText('Data da despesa'), { target: { value: '2024-03-01' } })
  await pessoa.click(screen.getByRole('button', { name: 'Registrar despesa' }))

  expect(await screen.findByRole('heading', { level: 1, name: 'Reforma da praça' })).toBeVisible()
  expect(screen.getByText('1 de março de 2024')).toBeVisible()

  cleanup()
  abrir('/despesas?mes=2024-03')
  expect(await screen.findByText('01 mar 2024')).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent(/1 despesa, somando R\$\s500,00/)
})

it('recusa data futura e ano incompleto', async () => {
  const pessoa = abrir('/despesas/1/editar', { logado: true })
  const campo = await screen.findByLabelText('Data da despesa')
  fireEvent.change(campo, { target: { value: '2999-01-01' } })
  await pessoa.click(screen.getByRole('button', { name: 'Salvar alterações' }))
  expect(await screen.findByText('A data não pode ser futura.')).toBeVisible()
  fireEvent.change(campo, { target: { value: '0026-01-01' } })
  expect(await screen.findByText('Confira o ano, com quatro dígitos.')).toBeVisible()
})

it('devolve o que foi digitado quando a sessão vence no meio do cadastro', async () => {
  const pessoa = abrir('/despesas/1/editar', { logado: true })
  const campo = await screen.findByLabelText('O que foi pago')
  await pessoa.clear(campo)
  await pessoa.type(campo, 'Vacinas')
  token.gravar('vencido')
  await pessoa.click(screen.getByRole('button', { name: 'Salvar alterações' }))

  await pessoa.type(await screen.findByLabelText('E-mail'), 'gestora@example.com')
  await pessoa.type(screen.getByLabelText('Senha'), `${SENHA}{Enter}`)
  expect(await screen.findByLabelText('O que foi pago')).toHaveValue('Vacinas')
  expect(screen.getByText(/Recuperamos o que você já havia preenchido/)).toBeVisible()

  // Só vale uma vez: depois de cancelar, o formulário volta a mostrar o que está gravado.
  await pessoa.click(screen.getByRole('link', { name: 'Cancelar' }))
  await pessoa.click(await screen.findByRole('link', { name: 'Editar' }))
  expect(await screen.findByLabelText('O que foi pago')).toHaveValue('Medicamentos')
})
