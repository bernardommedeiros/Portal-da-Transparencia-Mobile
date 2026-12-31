import { screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import * as aparelho from '@/lib/aparelho'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

const muitas = [
  ...Array.from({ length: 24 }, (_, i) => novaDespesa(i + 1)),
  novaDespesa(25, { descricao: 'Vigilância patrimonial', fornecedor_id: 2, valor: '900.00' }),
]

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
  const texto = await new Promise<string>((pronto) => {
    // O Blob do jsdom não tem text().
    const leitor = new FileReader()
    leitor.onload = () => pronto(String(leitor.result))
    leitor.readAsText(arquivo)
  })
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
