const moedaFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const curtaFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1,
})
const pctFmt = new Intl.NumberFormat('pt-BR', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 })
const dataFmt = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
const dataLongaFmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' })
const mesFmt = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' })
const mesCurtoFmt = new Intl.DateTimeFormat('pt-BR', { month: 'short' })

export const moeda = (valor: number) => moedaFmt.format(valor)
export const moedaCurta = (valor: number) => curtaFmt.format(valor)
export const porcento = (fracao: number) => pctFmt.format(fracao)
/**
 * `new Date('2026-03-01')` é meia-noite em UTC, ou seja, 28 de fevereiro no Brasil.
 * Uma data sem hora vale pelo dia escrito, em qualquer fuso; o meio-dia foge das trocas de horário de verão.
 */
const paraData = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00` : iso)

export const data = (iso: string) => dataFmt.format(paraData(iso)).replaceAll('.', '').replaceAll(' de ', ' ')
export const dataLonga = (iso: string) => dataLongaFmt.format(paraData(iso))

/** Mês no formato "2026-03", no fuso de quem lê. */
export function chaveMes(iso: string | Date) {
  return chaveDia(iso).slice(0, 7)
}

/** Dia no formato "2026-03-01", no fuso de quem lê. */
export function chaveDia(iso: string | Date) {
  const d = typeof iso === 'string' ? paraData(iso) : iso
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const mesParaData = (chave: string) => new Date(Number(chave.slice(0, 4)), Number(chave.slice(5)) - 1, 1)

export function nomeMes(chave: string) {
  const texto = mesFmt.format(mesParaData(chave))
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
export const mesCurto = (chave: string) => mesCurtoFmt.format(mesParaData(chave)).replace('.', '')

export const plural = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`

/** Para buscas: sem acento e em minúsculas. */
export const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
