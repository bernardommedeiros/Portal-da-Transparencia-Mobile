import { screen } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { token } from '@/services/api'
import { abrir } from '@/test/abrir'
import { novaDespesa, SENHA, usarApiFalsa } from '@/test/apiFalsa'

beforeEach(() => usarApiFalsa([novaDespesa(1)]))

it('explica cada campo que falta', async () => {
  const pessoa = abrir('/entrar')
  await pessoa.click(await screen.findByRole('button', { name: 'Entrar' }))
  expect(await screen.findByText(/Informe um e-mail válido/)).toBeVisible()
  expect(screen.getByText('Informe sua senha.')).toBeVisible()
})

it('mostra a recusa da API e deixa tentar de novo', async () => {
  const pessoa = abrir('/entrar')
  await pessoa.type(await screen.findByLabelText('E-mail'), 'gestora@example.com')
  await pessoa.type(screen.getByLabelText('Senha'), 'errada{Enter}')
  expect(await screen.findByRole('alert')).toHaveTextContent('Credenciais incorretas.')

  await pessoa.clear(screen.getByLabelText('Senha'))
  await pessoa.type(screen.getByLabelText('Senha'), `${SENHA}{Enter}`)
  await pessoa.click(await screen.findByRole('button', { name: /Conta e aparência \(/ }))
  await pessoa.click(await screen.findByRole('button', { name: 'Sair' }))
  await pessoa.click(await screen.findByRole('button', { name: 'Conta e aparência' }))
  expect(await screen.findByRole('link', { name: 'Entrar' })).toBeVisible()
  expect(token.ler()).toBeNull()
})

it('descarta o token vencido e avisa', async () => {
  token.gravar('vencido')
  abrir('/entrar')
  expect(await screen.findByText(/Sua sessão terminou/)).toBeVisible()
  expect(token.ler()).toBeNull()
})
