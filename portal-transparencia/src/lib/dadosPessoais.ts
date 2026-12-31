import { documentoValido, esconderCpf, formatarDocumento } from '@/lib/documento'

/** A pergunta sai do aparelho e chega a um serviço de IA. O que identifica uma pessoa é trocado antes. */
const PADROES: [string, RegExp][] = [
  // Antes do CPF: um celular com DDD também tem onze dígitos, mas começa por DDD válido e 9.
  ['telefone', /(?<![\d./-])(?:\+?55[\s-]?)?(?:\(0?[1-9]\d\)\s?|0?[1-9][1-9][\s-]?)(?:9[\s-]?\d{4}|[2-5]\d{3})[\s-]?\d{4}(?![\d/])/g],
  // Pega também o CPF com dígito errado, que ainda pode identificar alguém.
  ['CPF', /(?<![\d./-])\d{3}[.\s]?\d{3}[.\s]?\d{3}\s?[-–—\s]?\s?\d{2}(?![./-]?\d)/g],
]
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g

/** "12 2025-2026" tem dez dígitos, mas são anos. */
const saoAnos = (t: string) => /(?:19|20)\d\d[\s-]+(?:19|20)\d\d$/.test(t)

/** Dígitos de outros alfabetos e de largura inteira viram 0 a 9; caracteres invisíveis somem. */
function normalizar(texto: string) {
  return texto.replace(/\p{Default_Ignorable_Code_Point}/gu, '').replace(/[^\P{Nd}0-9]/gu, (c) => {
    const simples = c.normalize('NFKC')
    if (/^\d$/.test(simples)) return simples
    // No Unicode, os dez dígitos de cada alfabeto são vizinhos: a distância até o zero é o valor.
    let zero = c.codePointAt(0)!
    const codigo = zero
    while (codigo - zero < 9 && /\p{Nd}/u.test(String.fromCodePoint(zero - 1))) zero--
    return String(codigo - zero)
  })
}

const SEQUENCIA = /\d+(?:[^\p{L}\p{N}]{1,3}\d+)*/gu
const DINHEIRO = /(?<!\d)\d{1,3}(?:\.\d{3})+,\d{2}(?!\d)/

/** CPF com qualquer separador, até dígito por dígito. Como a forma é livre, só vale com os dígitos verificadores certos. */
function trocarCpfSeparado(texto: string, trocar: (cpf: string) => string) {
  return texto.replace(SEQUENCIA, (sequencia, onde: number) => {
    const grupos = [...sequencia.matchAll(/\d+/g)].map((m) => ({ digitos: m[0], de: m.index, ate: m.index + m[0].length }))
    /** O último dos grupos que, a partir de `i`, somam um documento válido desse tamanho; -1 se não há. */
    const fim = (i: number, tamanho: number) => {
      let digitos = ''
      let j = i - 1
      while (digitos.length < tamanho && j + 1 < grupos.length) digitos += grupos[++j].digitos
      return digitos.length === tamanho && documentoValido(digitos) ? j : -1
    }
    const ehValor = (i: number, j: number) => {
      const trecho = sequencia.slice(grupos[i].de, grupos[j].ate)
      const comCara = /^\d{3}\.\d{3}\.\d{3},\d{2}$/.test(trecho)
      if (grupos.slice(i, j + 1).some((g) => /^(19|20)\d\d$/.test(g.digitos))) return true
      if (!comCara) return DINHEIRO.test(trecho)
      return /R\$\s*$/i.test(texto.slice(0, onde + grupos[i].de)) || /^\s*(reais|mil)/i.test(texto.slice(onde + grupos[j].ate))
    }
    let saida = ''
    let copiado = 0
    for (let i = 0; i < grupos.length; i++) {
      const cnpj = fim(i, 14)
      if (cnpj >= 0) { i = cnpj; continue }
      const cpf = fim(i, 11)
      if (cpf < 0 || ehValor(i, cpf)) continue
      saida += sequencia.slice(copiado, grupos[i].de) + trocar(grupos.slice(i, cpf + 1).map((g) => g.digitos).join(''))
      copiado = grupos[cpf].ate
      i = cpf
    }
    return saida + sequencia.slice(copiado)
  })
}

/** Como na API, para nomes e descrições: só o CPF válido é mascarado, e não outros números de onze dígitos. */
export const mascararCpf = (texto: string) => trocarCpfSeparado(texto, (cpf) => esconderCpf(formatarDocumento(cpf)))

export function esconderDadosPessoais(texto: string) {
  const retirados: string[] = []
  const trocar = (nome: string) => {
    if (!retirados.includes(nome)) retirados.push(nome)
    return `[${nome} retirado]`
  }
  const inicio = trocarCpfSeparado(normalizar(texto).replace(EMAIL, () => trocar('e-mail')), () => trocar('CPF'))
  const limpo = PADROES.reduce((t, [nome, padrao]) => t.replace(padrao, (achado) => (saoAnos(achado) ? achado : trocar(nome))), inicio)
  return { texto: limpo, retirados }
}
