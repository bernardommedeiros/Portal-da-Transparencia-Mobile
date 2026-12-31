import { expect, it } from 'vitest'
import { planilhaDeDespesas } from '@/lib/planilha'
import { novaDespesa } from '@/test/apiFalsa'

const linhas = (...despesas: Parameters<typeof planilhaDeDespesas>[0]) =>
  planilhaDeDespesas(despesas, (id) => `https://portal.example/despesas/${id}`).split('\r\n')

it('escreve no formato que o Excel em português entende', () => {
  const [titulo, linha, fim] = linhas(novaDespesa(7, { valor: '1234.50', data_despesa: '2026-03-01', comprovante_path: 'a.pdf' }))
  expect(titulo).toBe('\uFEFFNúmero;Data;Descrição;Órgão;Fornecedor;CPF ou CNPJ;Valor (R$);Comprovante;Endereço')
  expect(linha).toBe('7;01/03/2026;Medicamentos;Secretaria de Saúde;MedVida Ltda;99.999.001/0001-59;1234,50;Sim;https://portal.example/despesas/7')
  expect(fim).toBe('')
})

it('protege aspas, ponto e vírgula e quebra de linha', () => {
  expect(planilhaDeDespesas([novaDespesa(1, { descricao: 'Tinta "azul"; 2\nlatas' })], String)).toContain(';"Tinta ""azul""; 2\nlatas";')
})

it.each(['=1+1', '+55', '-1', '@SOMA(A1)', '\t=1', ' =1'])('não deixa "%s" virar fórmula', (descricao) => {
  expect(linhas(novaDespesa(1, { descricao }))[1]).toContain(`;'${descricao};`)
})
