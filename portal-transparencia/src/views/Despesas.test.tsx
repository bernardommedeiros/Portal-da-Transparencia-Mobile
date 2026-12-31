import { screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import * as aparelho from '@/lib/aparelho'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

const muitas = [
  ...Array.from({ length: 24 }, (_, i) => novaDespesa(i + 1)),
  novaDespesa(25, { descricao: 'Vigilância patrimonial', fornecedor_id: 2, valor: '900.00' }),
]

const lerTexto = (arquivo: Blob) => new Promise<string>((pronto) => {
  // O Blob do jsdom não tem text().
  const leitor = new FileReader()
  leitor.onload = () => pronto(String(leitor.result))
  leitor.readAsText(arquivo)
})

it('não perde letras de quem digita rápido e soma o resultado', async () => {
  usarApiFalsa(muitas)
  const pessoa = abrir('/despesas')
  const campo = await screen.findByRole('searchbox', { name: 'Buscar despesas' })
  await pessoa.type(campo, 'vigilancia patrimonial')
  expect(campo).toHaveValue('vigilancia patrimonial')
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/1 despesa, somando R\$\s900,00/))
})

it('ajusta uma página que não existe mais', async () => {
  usarApiFalsa(muitas)
  abrir('/despesas?pagina=9')
  expect(await screen.findByText('Página 2 de 2')).toBeVisible()
  expect(screen.getAllByText('Medicamentos').length).toBeGreaterThan(0)
})

it('limpa os filtros e o texto da busca', async () => {
  usarApiFalsa(muitas)
  const pessoa = abrir('/despesas?busca=nada&orgao=2')
  expect(await screen.findByText('Nenhuma despesa com esses critérios')).toBeVisible()
  await pessoa.click(screen.getByRole('button', { name: 'Limpar busca e filtros' }))
  expect(await screen.findByText('Página 1 de 2')).toBeVisible()
  expect(screen.getByRole('searchbox', { name: 'Buscar despesas' })).toHaveValue('')
})

it('só oferece o cadastro para quem entrou', async () => {
  usarApiFalsa(muitas)
  abrir('/despesas')
  await screen.findByText('Página 1 de 2')
  expect(screen.queryByRole('link', { name: 'Registrar despesa' })).toBeNull()
})

it('abre a lista mesmo com um mês inválido no endereço', async () => {
  abrir('/despesas?mes=abc')
  expect(await screen.findByRole('heading', { level: 1, name: 'Despesas' })).toBeVisible()
  expect(await screen.findByText(/despesas?, somando|^\d+ despesas?$/)).toBeVisible()
})

it('baixa na planilha tudo o que os filtros acharam, e não só a página aberta', async () => {
  usarApiFalsa(muitas)
  const salvar = vi.spyOn(aparelho, 'salvarArquivo').mockResolvedValue()
  const pessoa = abrir('/despesas?busca=medicamentos&pagina=2')
  await pessoa.click(await screen.findByRole('button', { name: 'Baixar planilha' }))

  const [arquivo, nome] = salvar.mock.calls[0]
  expect(nome).toMatch(/^despesas-\d{4}-\d{2}-\d{2}\.csv$/)
  const texto = await lerTexto(arquivo)
  expect(texto.trim().split('\r\n')).toHaveLength(25)
  expect(texto).not.toContain('Vigilância patrimonial')
  salvar.mockRestore()
})

it('não oferece planilha quando não há resultado', async () => {
  usarApiFalsa(muitas)
  abrir('/despesas?busca=nada')
  await screen.findByText('Nenhuma despesa com esses critérios')
  expect(screen.queryByRole('button', { name: 'Baixar planilha' })).toBeNull()
})

const porMes = [1, 2, 3, 4].map((m) => novaDespesa(m, { descricao: `Gasto ${m}`, valor: `${m}00.00`, data_despesa: `2026-0${m}-15` }))

it('com `de` e `ate`, mostra o período nas etiquetas, na soma e na planilha', async () => {
  usarApiFalsa(porMes)
  const salvar = vi.spyOn(aparelho, 'salvarArquivo').mockResolvedValue()
  const pessoa = abrir('/despesas?de=2026-02&ate=2026-03&ordem=maior')
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/2 despesas, somando R\$\s500,00/))
  await pessoa.click(screen.getByRole('button', { name: 'Baixar planilha' }))
  const linhas = (await lerTexto(salvar.mock.calls[0][0])).trim().split('\r\n')
  expect(linhas.slice(1).map((l) => l.split(';')[2])).toEqual(['Gasto 3', 'Gasto 2'])
  salvar.mockRestore()

  await pessoa.click(screen.getByRole('button', { name: 'Remover filtro: Desde fevereiro de 2026' }))
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('3 despesas'))
  expect(screen.getByRole('button', { name: 'Remover filtro: Até março de 2026' })).toBeVisible()
})

it('escolher um mês na tela troca o período que veio no link', async () => {
  usarApiFalsa(porMes)
  const pessoa = abrir('/despesas?de=2026-02&ate=2026-03')
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 despesas'))
  await pessoa.click(screen.getByRole('button', { name: /Mês da despesa/ }))
  await pessoa.click(await screen.findByRole('option', { name: 'Abril de 2026' }))
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(/1 despesa, somando R\$\s400,00/))
  expect(screen.queryByRole('button', { name: /Remover filtro: (Desde|Até)/ })).toBeNull()
})

it('um período invertido só não encontra nada', async () => {
  usarApiFalsa(porMes)
  const pessoa = abrir('/despesas?de=2026-04&ate=2026-01')
  expect(await screen.findByText('Nenhuma despesa com esses critérios')).toBeVisible()
  await pessoa.click(screen.getByRole('button', { name: 'Limpar busca e filtros' }))
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('4 despesas'))
})
