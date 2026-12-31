/** A pergunta sai do aparelho e chega a um serviço de IA. O que identifica uma pessoa é trocado antes. */
const PADROES: [string, RegExp][] = [
  ['CPF', /(?<![\d./-])\d{3}\.?\d{3}\.?\d{3}-?\d{2}(?![\d./-]?\d)/g],
  ['e-mail', /[\w.+-]+@[\w-]+\.[\w.-]+/g],
  ['telefone', /(?<![\d./-])\(?\d{2}\)?[\s-]?9?\d{4}[\s-]\d{4}(?!\d)/g],
]

export function esconderDadosPessoais(texto: string) {
  const retirados: string[] = []
  const limpo = PADROES.reduce((t, [nome, padrao]) => t.replace(padrao, () => {
    if (!retirados.includes(nome)) retirados.push(nome)
    return `[${nome} retirado]`
  }), texto)
  return { texto: limpo, retirados }
}
