import { screen, waitFor } from '@testing-library/react'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { beforeEach, expect, it, vi } from 'vitest'
import { usarDemonstracao } from '@/demo/api'
import { apiPublica } from '@/services/api'
import { abrir } from '@/test/abrir'

vi.mock('@/lib/demonstracao', () => ({ DEMONSTRACAO: true, ENDERECO_DEMONSTRACAO: '/demo', ENDERECO_PORTAL: '/' }))
beforeEach(() => usarDemonstracao(0))

async function perguntar(texto: string) {
  const pessoa = abrir('/despesas')
  await pessoa.click(await screen.findByRole('button', { name: 'Perguntar ao portal' }))
  await pessoa.type(await screen.findByLabelText('Sua pergunta'), `${texto}{Enter}`)
  return pessoa
}

it('leva da resposta à tela com os mesmos números e deixa voltar à conversa', async () => {
  const pessoa = await perguntar('Quais despesas passaram de R$ 100 mil?')
  const conferir = await screen.findByRole('link', { name: /Conferir as/ })
  const quantas = conferir.textContent!.match(/\d+ despesas/)![0]
  await pessoa.click(conferir)

  expect(await screen.findByText(quantas, { selector: 'strong' })).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await pessoa.click(screen.getByRole('button', { name: 'Voltar à conversa' }))
  expect(await screen.findByText('Quais despesas passaram de R$ 100 mil?')).toBeVisible()
})

it('não envia o CPF que a pessoa digitou', async () => {
  const enviado: string[] = []
  const normal = apiPublica.defaults.adapter as (c: InternalAxiosRequestConfig) => Promise<AxiosResponse>
  apiPublica.defaults.adapter = (config) => { enviado.push(String(config.data)); return normal(config) }
  await perguntar('O CPF 529.982.247-25 recebeu algo?')
  expect(await screen.findByText(/Retiramos o CPF antes de enviar/)).toBeVisible()
  expect(enviado.join()).toContain('[CPF retirado]')
  expect(enviado.join()).not.toContain('529.982')
})
