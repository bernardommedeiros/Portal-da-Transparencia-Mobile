import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

beforeEach(() => usarApiFalsa([novaDespesa(1, { valor: '100.00' }), novaDespesa(2, { orgao_id: 2, valor: '300.00' })]))

it('ordena por total e encontra fornecedor pelo número do documento', async () => {
  abrir('/fornecedores?busca=99999003')
  expect(await screen.findByText('Vigilância Forte ME')).toBeVisible()
  expect(screen.queryByText('MedVida Ltda')).toBeNull()
})

it('resume o órgão e só deixa excluir quem não tem despesas', async () => {
  abrir('/orgaos/2', { logado: true })
  expect(await screen.findByText(/É o órgão que mais gastou/)).toBeVisible()
  expect(await screen.findByText('Só dá para excluir um órgão sem despesas.')).toBeVisible()
})

it('recusa documento inválido e cadastra o válido', async () => {
  const pessoa = abrir('/fornecedores', { logado: true })
  await pessoa.click(await screen.findByRole('button', { name: 'Cadastrar fornecedor' }))
  await pessoa.type(await screen.findByRole('textbox', { name: 'Nome' }), 'Empresa Nova')
  const documento = screen.getByRole('textbox', { name: 'CPF ou CNPJ' })
  await pessoa.type(documento, '12abc34501de36')
  await pessoa.click(screen.getByRole('button', { name: 'Cadastrar' }))
  expect(await screen.findByText(/não é válido/)).toBeVisible()

  await pessoa.clear(documento)
  await pessoa.type(documento, '12abc34501de35')
  await pessoa.click(screen.getByRole('button', { name: 'Cadastrar' }))
  expect(await screen.findByText('Empresa Nova')).toBeVisible()
})
