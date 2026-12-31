import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { BrowserRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import App from '@/App'
import { PERGUNTAS_FIXAS } from '@/lib/assistente'
import { moeda } from '@/lib/formato'
import { apiPublica, token } from '@/services/api'
import { abrir } from '@/test/abrir'
import { novaDespesa, peloContrato, usarApiFalsa } from '@/test/apiFalsa'
import exemplos from '@/test/assistente.json'

/** Os dados por trás dos exemplos do contrato. */
const despesas = [
  novaDespesa(10, { descricao: 'Medicamentos da atenção básica', valor: '1000.50', data_despesa: '2026-04-10' }),
  novaDespesa(11, { valor: '500.00', data_despesa: '2026-04-12' }),
  novaDespesa(12, { valor: '500.17', data_despesa: '2026-04-20', orgao_id: 2 }),
]
const botaoDoTopo = { name: 'Perguntar ao portal' }

async function perguntar(texto: string, opcoes?: { logado: boolean }) {
  const pessoa = abrir('/despesas', opcoes)
  await pessoa.click(await screen.findByRole('button', botaoDoTopo))
  await pessoa.type(await screen.findByLabelText('Sua pergunta'), `${texto}{Enter}`)
  return pessoa
}

/** Troca só o que chega do assistente e devolve os pedidos feitos a ele. */
function interceptar(responder: (config: InternalAxiosRequestConfig) => Promise<AxiosResponse> | undefined) {
  const normal = apiPublica.defaults.adapter as (c: InternalAxiosRequestConfig) => Promise<AxiosResponse>
  const pedidos: InternalAxiosRequestConfig[] = []
  apiPublica.defaults.adapter = (config) => { pedidos.push(config); return responder(config) ?? normal(config) }
  return pedidos
}
const falha = (config: InternalAxiosRequestConfig, status: number, data: unknown = {}) =>
  Promise.reject(new AxiosError('erro', undefined, config, null, { data, status, statusText: '', headers: {}, config }))

it.each([
  ['desligado', undefined],
  ['numa API antiga', (c: InternalAxiosRequestConfig) => falha(c, 404)],
  ['sem rede', (c: InternalAxiosRequestConfig) => Promise.reject(new AxiosError('x', 'ERR_NETWORK', c))],
])('fica escondido %s, sem aviso nem nova tentativa', async (_, responder) => {
  usarApiFalsa(despesas)
  const pedidos = interceptar((c) => responder?.(c))
  abrir('/despesas')
  expect(await screen.findByText('3 despesas')).toBeVisible()
  act(() => { window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('online')) })
  await act(() => new Promise((pronto) => { setTimeout(pronto, 50) }))
  expect(screen.queryByRole('button', botaoDoTopo)).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(pedidos.map((p) => p.url)).toEqual(['/assistente'])
})

it.each(Object.entries(exemplos.respostas))('desenha o exemplo "%s" do contrato', async (_, { requisicao, resposta }) => {
  usarApiFalsa(despesas, peloContrato)
  await perguntar(requisicao.pergunta)
  const conversa = await screen.findByRole('log')
  expect(await within(conversa).findByText(resposta.texto)).toBeVisible()
  const links = within(conversa).queryAllByRole('link').map((l) => l.getAttribute('href'))
  const rotas = [...JSON.stringify(resposta).matchAll(/"rota":"([^"]+)"/g)].map((m) => m[1])
  expect(links.sort()).toEqual(rotas.sort())
  for (const s of resposta.sugestoes) expect(within(conversa).getByRole('button', { name: s })).toBeVisible()
})

it('leva ao mesmo total da resposta, e o histórico volta aos filtros de antes', async () => {
  usarApiFalsa(despesas, peloContrato)
  window.history.replaceState(null, '', '/despesas?orgao=2')
  render(<BrowserRouter><App /></BrowserRouter>)
  const pessoa = userEvent.setup()
  const soma = (texto: string) => waitFor(() => expect(screen.getByText(/, somando/)).toHaveTextContent(texto))
  await soma(`1 despesa, somando ${moeda(500.17)}`.replace(/\s/g, ' '))
  await pessoa.click(await screen.findByRole('button', botaoDoTopo))
  await pessoa.type(await screen.findByLabelText('Sua pergunta'), 'Como foram os gastos mês a mês?{Enter}')
  await pessoa.click(await screen.findByRole('link', { name: 'Conferir as 3 despesas' }))
  await soma(`3 despesas, somando ${moeda(2000.67)}`.replace(/\s/g, ' '))
  expect(window.location.search).toBe('?de=2026-03&ate=2026-04&ordem=maior')
  expect(screen.getByRole('button', { name: 'Voltar à conversa' })).toBeVisible()

  act(() => window.history.back())
  await soma(`1 despesa, somando ${moeda(500.17)}`.replace(/\s/g, ' '))
  window.history.replaceState(null, '', '/')
})

it('não envia o token, e um 401 não encerra a sessão', async () => {
  usarApiFalsa(despesas, () => ({ status: 401, corpo: {} }))
  const pedidos = interceptar(() => undefined)
  await perguntar('Quanto foi gasto?', { logado: true })
  expect(await screen.findByRole('alert')).toHaveTextContent('O assistente não conseguiu responder agora.')
  expect(pedidos.map((p) => p.url)).toEqual(['/assistente', '/assistente/perguntas'])
  for (const p of pedidos) expect(p.headers.Authorization).toBeUndefined()
  expect(token.ler()).toBe('valido')
  expect(screen.queryByText(/Sua sessão terminou/)).toBeNull()
})

it.each(Object.entries(exemplos.erros))('mostra a mensagem da API em "%s"', async (codigo, erro) => {
  usarApiFalsa(despesas, () => erro)
  await perguntar('Quanto foi gasto?')
  const aviso = await screen.findByRole('alert')
  expect(aviso).toHaveTextContent(erro.corpo.message)
  const denovo = within(aviso).queryByRole('button', { name: 'Perguntar de novo' })
  if (['cota_dia', 'limite_visitante_dia'].includes(codigo)) expect(denovo).toBeNull()
  else expect(denovo).toBeVisible()
  const fixas = PERGUNTAS_FIXAS.map((p) => screen.queryByRole('button', { name: p })).filter(Boolean)
  expect(fixas).toHaveLength(codigo === 'cota_dia' ? 5 : 0)
})

it('com a cota esgotada, uma sugestão fixa ainda traz a resposta', async () => {
  usarApiFalsa(despesas, (dados) => (PERGUNTAS_FIXAS.includes(dados.pergunta) ? peloContrato(dados) : exemplos.erros.cota_dia))
  const pessoa = await perguntar('Quanto foi gasto?')
  await pessoa.click(await screen.findByRole('button', { name: 'Como foram os gastos mês a mês?' }))
  expect(await screen.findByText(exemplos.respostas.meses.resposta.texto)).toBeVisible()
  expect(screen.queryByRole('button', { name: PERGUNTAS_FIXAS[4] })).toBeNull()
})

it.each([
  ['demora', 'ECONNABORTED', 'A resposta demorou demais.'],
  ['queda da rede', 'ERR_NETWORK', 'Não foi possível falar com o assistente.'],
])('explica a %s e deixa tentar de novo', async (_, codigo, texto) => {
  usarApiFalsa(despesas, peloContrato)
  interceptar((c) => (c.method === 'post' ? Promise.reject(new AxiosError('x', codigo, c)) : undefined))
  await perguntar('Quanto foi gasto?')
  const aviso = await screen.findByRole('alert')
  expect(aviso).toHaveTextContent(texto)
  expect(within(aviso).getByRole('button', { name: 'Perguntar de novo' })).toBeVisible()
})

it('desligado com o app aberto, avisa e não oferece nova tentativa', async () => {
  usarApiFalsa(despesas, () => ({ status: 404, corpo: { message: 'Registro não encontrado.' } }))
  await perguntar('Quanto foi gasto?')
  const aviso = await screen.findByRole('alert')
  expect(aviso).toHaveTextContent('O assistente não está disponível agora.')
  expect(aviso).not.toHaveTextContent('Registro não encontrado.')
  expect(within(aviso).queryByRole('button', { name: 'Perguntar de novo' })).toBeNull()
})

it('trata resposta fora do formato como erro, sem derrubar a tela', async () => {
  usarApiFalsa(despesas, () => ({ status: 200, corpo: { texto: 'x', quadro: { tipo: 'ranking', itens: null } } }))
  await perguntar('Quanto foi gasto?')
  expect(await screen.findByRole('alert')).toHaveTextContent('O assistente não conseguiu responder agora.')
})

it('mostra o conteúdo de um link proibido, mas sem o link', async () => {
  const { resposta } = structuredClone(exemplos.respostas.despesas)
  resposta.quadro.itens[0].rota = '/despesas/10/editar'
  resposta.conferir.rota = 'https://exemplo.com'
  usarApiFalsa(despesas, () => ({ status: 200, corpo: resposta }))
  await perguntar('Quais despesas?')
  const conversa = await screen.findByRole('log')
  expect(await within(conversa).findByText('Medicamentos da atenção básica')).toBeVisible()
  expect(within(conversa).queryByRole('link')).toBeNull()
})

it('avisa sobre o envio ao Google e oferece as quatro primeiras perguntas fixas', async () => {
  usarApiFalsa(despesas, peloContrato)
  const pessoa = abrir('/despesas')
  await pessoa.click(await screen.findByRole('button', botaoDoTopo))
  expect(await screen.findByLabelText('Sua pergunta')).toHaveAccessibleDescription(/dados pessoais.*Google \(Gemini\).*usá-la e revisá-la.*pode errar/)
  const sugestoes = screen.getByRole('list', { name: 'Sugestões de pergunta' })
  expect(within(sugestoes).getAllByRole('button').map((b) => b.textContent)).toEqual(PERGUNTAS_FIXAS.slice(0, 4))
})

it('se a conversa quebra, o resto do portal continua', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const quadros = await import('@/components/assistente/Quadros')
  const quebra = vi.spyOn(quadros, 'QuadroDaResposta').mockImplementation(() => { throw new Error('defeito de teste') })
  usarApiFalsa(despesas, peloContrato)
  await perguntar(exemplos.respostas.total.requisicao.pergunta)
  expect(await screen.findByText(/Não conseguimos abrir a conversa/)).toBeVisible()
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByRole('heading', { level: 1, name: 'Despesas' })).toBeVisible()
  quebra.mockRestore()
  vi.restoreAllMocks()
})
