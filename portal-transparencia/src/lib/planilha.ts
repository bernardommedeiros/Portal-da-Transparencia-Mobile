import type { Despesa } from '@/types/api.types'

/**
 * CSV que o Excel em português abre com um clique duplo: ponto e vírgula entre as colunas, vírgula nos centavos
 * e a marca de UTF-8 no começo, sem a qual os acentos saem trocados.
 */
const MARCA_UTF8 = '\uFEFF'

/** Um texto que começa assim seria executado como fórmula. O apóstrofo faz a planilha tratá-lo como texto. */
const PARECE_FORMULA = /^\s*[=+\-@]|^[\t\r]/

function celula(texto: string) {
  const seguro = PARECE_FORMULA.test(texto) ? `'${texto}` : texto
  return /[";\r\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro
}

const COLUNAS = ['Número', 'Data', 'Descrição', 'Órgão', 'Fornecedor', 'CPF ou CNPJ', 'Valor (R$)', 'Comprovante', 'Endereço']

export function planilhaDeDespesas(despesas: Despesa[], enderecoDe: (id: number) => string) {
  const linhas = despesas.map((d) => [
    String(d.id),
    // A data vem como "2026-03-01"; trocar a ordem do texto evita qualquer conta de fuso.
    d.data_despesa.split('-').reverse().join('/'),
    d.descricao, d.orgao.name, d.fornecedor.name, d.fornecedor.document,
    d.valor.replace('.', ','),
    d.comprovante_path ? 'Sim' : 'Não',
    enderecoDe(d.id),
  ])
  return MARCA_UTF8 + [COLUNAS, ...linhas].map((linha) => linha.map(celula).join(';')).join('\r\n') + '\r\n'
}
