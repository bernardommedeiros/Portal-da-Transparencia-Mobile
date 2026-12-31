import { documentoValido } from '@/lib/documento'

/** A pergunta sai do aparelho e chega a um serviço de IA. O que identifica uma pessoa é trocado antes. */
const PADROES: [string, RegExp][] = [
  ['e-mail', /[\w.+-]+@[\w-]+\.[\w.-]+/g],
  // Antes do CPF: um celular com DDD também tem onze dígitos, mas começa por DDD válido e 9.
  ['telefone', /(?<![\d./-])(?:\+?55[\s-]?)?(?:\(0?[1-9]\d\)\s?|0?[1-9][1-9][\s-]?)(?:9[\s-]?\d{4}|[2-5]\d{3})[\s-]?\d{4}(?![\d/])/g],
  ['CPF', /(?<![\d./-])\d{3}[.\s]?\d{3}[.\s]?\d{3}\s?[-–—\s]?\s?\d{2}(?![./-]?\d)/g],
]

/** "12 2025-2026" tem dez dígitos, mas são anos. */
const saoAnos = (t: string) => /(?:19|20)\d\d[\s-]+(?:19|20)\d\d$/.test(t)

export function esconderDadosPessoais(texto: string) {
  const retirados: string[] = []
  const limpo = PADROES.reduce((t, [nome, padrao]) => t.replace(padrao, (achado) => {
    if (saoAnos(achado) || (nome === 'telefone' && documentoValido(achado))) return achado
    if (!retirados.includes(nome)) retirados.push(nome)
    return `[${nome} retirado]`
  }), texto)
  return { texto: limpo, retirados }
}
