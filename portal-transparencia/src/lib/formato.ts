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
export const data = (iso: string) => dataFmt.format(new Date(iso)).replaceAll('.', '').replaceAll(' de ', ' ')
export const dataLonga = (iso: string) => dataLongaFmt.format(new Date(iso))

/** Mês no formato "2026-03", no fuso de quem lê. */
export function chaveMes(iso: string | Date) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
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
