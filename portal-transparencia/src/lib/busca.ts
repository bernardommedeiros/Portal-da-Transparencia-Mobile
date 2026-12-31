import { semAcento } from '@/lib/formato'

/**
 * A mesma busca de App\Models\Concerns\Pesquisavel, na API: os links do assistente só mostram o total da resposta se
 * as duas acharem as mesmas despesas. Mude nos dois lugares.
 */
const MAXIMO_DE_PALAVRAS = 10

export const palavrasDaBusca = (busca: string) => [...new Set(semAcento(busca).split(/\s+/).filter(Boolean))].slice(0, MAXIMO_DE_PALAVRAS)

const MASCARADO = /\*{3}\.\d{3}\.\d{3}-\*{2}/g

/** Todas as palavras precisam aparecer, em qualquer campo. Sem login, número nenhum é procurado dentro de um CPF. */
export function achaPalavras(palavras: string[], textos: string[], documento: string, gestor: boolean) {
  if (palavras.length === 0) return true
  // Os asteriscos não existem no texto que a API procura, só os pontos e o traço; os dígitos, ela retira.
  const original = semAcento(textos.join('\0'))
  const texto = original.replace(MASCARADO, '..-')
  const semCpf = original.replace(MASCARADO, ' ')
  const limpar = (t: string) => t.toUpperCase().replace(/[.\-/\s]/g, '')
  const numero = limpar(documento)
  return palavras.every((p) => {
    if ((/\p{N}/u.test(p) ? semCpf : texto).includes(p)) return true
    return limpar(p) !== '' && (gestor || numero.length === 14) && numero.includes(limpar(p))
  })
}
