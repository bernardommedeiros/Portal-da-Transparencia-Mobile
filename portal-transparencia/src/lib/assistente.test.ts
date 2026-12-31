import { expect, it } from 'vitest'
import { rotaPermitida } from '@/lib/assistente'
import { lerResposta } from '@/lib/respostaDoAssistente'
import exemplos from '@/test/assistente.json'

it.each([
  '/despesas', '/despesas/10', '/orgaos', '/fornecedores', '/despesas?mes=2026-04&ordem=maior', '/despesas?de=2026-03&ate=2026-04',
  '/despesas?orgao=1&fornecedor=2&busca=a%C3%A7%C3%A3o+social&min=0&max=10.5&comprovante=nao&ordem=menor', '/despesas?busca=50%25%20%26%20%5C',
])('abre %s', (rota) => expect(rotaPermitida(rota)).toBe(true))

it.each([
  '', '/', 'despesas', '//exemplo.com', '//exemplo.com/despesas', '/\\exemplo.com', '\\\\exemplo.com', 'https://exemplo.com/despesas', 'javascript:alert(1)',
  '/entrar', '/entrar?voltar=/despesas', '/graficos', '/orgaos/1', '/orgaos?mes=2026-04', '/fornecedores?busca=a', '/demo', '/dashboard',
  '/despesas/nova', '/despesas/1/editar', '/despesas/0', '/despesas/1?x=1', '/despesas/', '/despesas/../entrar', '/despesas/%2e%2e/entrar', '/despesas//exemplo.com',
  '/despesas?', '/despesas?pagina=2', '/despesas?ordem=recente', '/despesas?mes=2026-13', '/despesas?min=-1', '/despesas?orgao=abc',
  '/despesas?mes=2026-04&mes=2026-05', '/despesas?busca=a#x', '/despesas?busca=a\\b', '/despesas\n', ' /despesas', '/despesas?busca=a\n',
])('não abre %j', (rota) => expect(rotaPermitida(rota)).toBe(false))

it.each(Object.entries(exemplos.respostas))('lê o exemplo "%s" do contrato sem perder nada', (_, { resposta }) => {
  expect(lerResposta(resposta)).toEqual(resposta)
})

it('tira só o link ruim e a cor fora da paleta', () => {
  const resposta = structuredClone(exemplos.respostas.ranking.resposta)
  resposta.conferir.rota = '//exemplo.com'
  resposta.quadro.itens[0].rota = '/entrar'
  resposta.quadro.itens[0].quem.cor = 99
  const lida = lerResposta(resposta)
  expect(lida.conferir).toBeUndefined()
  const itens = lida.quadro?.tipo === 'ranking' ? lida.quadro.itens : []
  expect(itens.map((i) => i.rota)).toEqual([undefined, '/despesas?orgao=2&ordem=maior'])
  expect(itens[0].quem).toMatchObject({ nome: 'Secretaria de Saúde', cor: undefined })
})

const total = exemplos.respostas.total.resposta
it.each([
  ['vazia', null], ['página de erro', '<html></html>'], ['sem texto', { ...total, texto: undefined }], ['quadro de outro tipo', { ...total, quadro: { tipo: 'mapa' } }],
  ['total em texto', { ...total, quadro: { ...total.quadro, total: '1500.50' } }], ['mês impossível', { ...total, quadro: { tipo: 'meses', meses: [{ mes: '2026-99', total: 1 }] } }],
])('recusa resposta %s', (_, dados) => expect(() => lerResposta(dados)).toThrow())
