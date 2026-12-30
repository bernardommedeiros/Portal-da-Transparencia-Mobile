import { screen } from '@testing-library/react'
import type { AxiosAdapter } from 'axios'
import { beforeEach, expect, it } from 'vitest'
import { api } from '@/services/api'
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

it('sugere a cor pelo nome do órgão até a pessoa escolher outra', async () => {
  const pessoa = abrir('/orgaos', { logado: true })
  await pessoa.click(await screen.findByRole('button', { name: 'Cadastrar órgão' }))
  const nome = await screen.findByRole('textbox', { name: 'Nome' })
  await pessoa.type(nome, 'Secretaria de Meio Ambiente')
  expect(screen.getByRole('radio', { name: 'Mata' })).toBeChecked()

  await pessoa.click(screen.getByRole('radio', { name: 'Ipê' }))
  expect(screen.getByText(/Secretaria de Educação já usa esta cor, com outra forma/)).toBeVisible()
  await pessoa.type(nome, ' e Saúde')
  expect(screen.getByRole('radio', { name: 'Ipê' })).toBeChecked()

  await pessoa.click(screen.getByRole('button', { name: 'Cadastrar' }))
  await pessoa.click(await screen.findByRole('link', { name: /Meio Ambiente e Saúde/ }))
  await pessoa.click(await screen.findByRole('button', { name: 'Editar' }))
  expect(await screen.findByRole('radio', { name: 'Ipê' })).toBeChecked()
  expect(screen.getByText(/A forma continua a mesma/)).toBeVisible()
})

it('volta para a lista depois de excluir, mesmo com as despesas chegando por último', async () => {
  const pessoa = abrir('/orgaos/3', { logado: true })
  await pessoa.click(await screen.findByRole('button', { name: 'Excluir' }))
  const responder = api.defaults.adapter as AxiosAdapter
  api.defaults.adapter = async (config) => {
    if (config.method === 'get' && config.url === '/despesas') await new Promise((r) => setTimeout(r, 300))
    return responder(config)
  }
  await pessoa.click(screen.getByRole('button', { name: 'Excluir órgão' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Órgãos' })).toBeVisible()
  expect(screen.queryByText('Secretaria de Obras')).toBeNull()
})
