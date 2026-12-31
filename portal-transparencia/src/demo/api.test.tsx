import { screen, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { usarDemonstracao } from '@/demo/api'
import { token } from '@/services/api'
import { comprovanteService, despesasService, fornecedoresService, orgaosService } from '@/services/portal'
import { abrir } from '@/test/abrir'

beforeEach(() => usarDemonstracao(0))

it('mostra as despesas fictícias e deixa entrar com qualquer senha', async () => {
  const pessoa = abrir('/entrar')
  await pessoa.type(await screen.findByLabelText('E-mail'), 'visita@example.com')
  await pessoa.type(screen.getByLabelText('Senha'), 'qualquer{Enter}')
  await pessoa.click(await screen.findByRole('button', { name: /Conta e aparência \(/ }))
  expect(await screen.findByRole('button', { name: 'Sair' })).toBeVisible()
  await pessoa.keyboard('{Escape}')

  await pessoa.click(within(screen.getAllByRole('navigation')[0]).getByRole('link', { name: 'Órgãos' }))
  expect((await screen.findAllByText('Secretaria de Saúde'))[0]).toBeVisible()
})

it('mantém todas as despesas nos últimos 12 meses, sem datas futuras', async () => {
  const datas = (await despesasService.listar()).map((d) => Date.parse(d.created_at))
  expect(datas).toHaveLength(120)
  expect(Math.max(...datas)).toBeLessThanOrEqual(Date.now())
  expect(Math.min(...datas)).toBeGreaterThan(Date.now() - 365 * 24 * 60 * 60 * 1000)
})

it('cria, edita e exclui uma despesa', async () => {
  const dados = { orgao_id: 1, fornecedor_id: 2, descricao: 'Tinta para escola', valor: '10.50', data_despesa: '2026-03-01' }
  const { id } = await despesasService.criar(dados)
  await despesasService.editar(id, { ...dados, orgao_id: 3 })
  expect((await despesasService.listar())[0]).toMatchObject({ id, valor: '10.50', orgao: { id: 3 }, fornecedor: { id: 2 } })

  await despesasService.excluir(id)
  expect((await despesasService.listar()).some((d) => d.id === id)).toBe(false)
})

it('leva o nome e a cor novos do órgão às despesas dele, sem repetir a forma', async () => {
  await orgaosService.editar(1, { name: 'Saúde', cor: 2 })
  const orgao = (await orgaosService.listar()).find((o) => o.id === 1)!
  const vizinho = (await orgaosService.listar()).find((o) => o.id === 2)!
  expect(orgao).toMatchObject({ name: 'Saúde', cor: 2 })
  expect(orgao.motivo).not.toBe(vizinho.motivo)
  expect((await despesasService.listar()).find((d) => d.orgao_id === 1)!.orgao).toEqual(orgao)
})

it('guarda, troca e apaga o comprovante', async () => {
  const ler = async () => (await despesasService.listar()).find((d) => d.id === 6)!
  await comprovanteService.enviar(6, new File(['a'], 'nota.pdf', { type: 'application/pdf' }))
  const primeiro = await ler()
  expect(primeiro.comprovante_mime).toBe('application/pdf')

  await comprovanteService.enviar(6, new File(['b'], 'nota.png', { type: 'image/png' }))
  expect((await ler()).comprovante_path).not.toBe(primeiro.comprovante_path)
  expect((await comprovanteService.baixar(6)).type).toBe('image/png')

  await comprovanteService.excluir(6)
  expect((await ler()).comprovante_path).toBeNull()
  await expect(comprovanteService.baixar(6)).rejects.toMatchObject({ response: { status: 404 } })
})

it('recusa um registro que não existe', async () => {
  await expect(fornecedoresService.excluir(999)).rejects.toMatchObject({ response: { status: 404 } })
})

it('já vem com recibos de exemplo, em PDF e em foto, e deixa algumas despesas sem', async () => {
  const despesas = await despesasService.listar()
  const tipos = despesas.map((d) => d.comprovante_mime)
  expect(tipos.filter((t) => t === 'image/png')).toHaveLength(8)
  expect(tipos.filter((t) => t === null).length).toBeGreaterThan(20)

  const recibo = await comprovanteService.baixar(despesas.find((d) => d.comprovante_mime === 'application/pdf')!.id)
  expect(recibo.type).toBe('application/pdf')
  expect(recibo.size).toBeGreaterThan(1000)
})

it('mostra o CPF inteiro só enquanto a pessoa está com login', async () => {
  const { id } = await fornecedoresService.criar({ name: 'Ana Souza', document: '529.982.247-25' })
  const pessoa = abrir(`/fornecedores/${id}`)
  expect(await screen.findByText('***.982.247-**')).toBeVisible()

  await pessoa.click(screen.getByRole('button', { name: 'Conta e aparência' }))
  await pessoa.click(await screen.findByRole('link', { name: 'Entrar' }))
  await pessoa.type(await screen.findByLabelText('E-mail'), 'visita@example.com')
  await pessoa.type(screen.getByLabelText('Senha'), 'qualquer{Enter}')
  expect(await screen.findByText('529.982.247-25')).toBeVisible()

  await pessoa.click(screen.getByRole('button', { name: /Conta e aparência \(/ }))
  await pessoa.click(await screen.findByRole('button', { name: 'Sair' }))
  expect(await screen.findByText('***.982.247-**')).toBeVisible()
  expect(screen.queryByText('529.982.247-25')).toBeNull()
})

it('para visitante, mascara o CPF escrito em nomes e descrições', async () => {
  token.gravar('demonstracao')
  await orgaosService.editar(1, { name: 'Saúde 529.982.247-25', cor: 1 })
  await fornecedoresService.editar(2, { name: 'Ana 52998224725', document: '529.982.247-25' })
  const { id } = await despesasService.criar({ orgao_id: 1, fornecedor_id: 2, descricao: 'Diária de 529.982.247-25', valor: '10.50', data_despesa: '2026-03-01' })
  const ler = async () => JSON.stringify([await orgaosService.listar(), await fornecedoresService.listar(), (await despesasService.listar()).find((d) => d.id === id)])
  expect(await ler()).toContain('52998224725')
  token.apagar()
  const publico = await ler()
  expect(publico).not.toMatch(/529\.?982\.?247-?25/)
  expect(publico).toContain('Diária de ***.982.247-**')
})
