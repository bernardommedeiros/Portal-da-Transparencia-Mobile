import { filtrosValidos } from '@/lib/filtros'

/** Texto exato do contrato: a API reconhece estas perguntas e responde sem IA, mesmo com a cota do dia esgotada. */
export const PERGUNTAS_FIXAS = [
  'Qual órgão mais gastou nos últimos 12 meses?',
  'Quais foram as 5 maiores despesas?',
  'Quem mais recebeu dinheiro público?',
  'Como foram os gastos mês a mês?',
  'Quais despesas estão sem comprovante?',
]

const PARAMETROS = ['orgao', 'fornecedor', 'mes', 'de', 'ate', 'busca', 'min', 'max', 'comprovante', 'ordem']

/**
 * As únicas telas para onde uma resposta pode levar. Um filtro que a tela ignoraria também reprova o link,
 * porque ela mostraria outros números.
 */
export function rotaPermitida(rota: string) {
  if (/^\/(orgaos|fornecedores|despesas(\/[1-9]\d{0,15})?)$/.test(rota)) return true
  const consulta = /^\/despesas\?([^\\#\s]+)$/.exec(rota)?.[1]
  if (!consulta) return false
  const params = new URLSearchParams(consulta)
  const chaves = [...params.keys()]
  return new Set(chaves).size === chaves.length
    && chaves.every((c) => PARAMETROS.includes(c))
    && filtrosValidos(params).size === chaves.length
    && ['maior', 'menor', null].includes(params.get('ordem'))
}
