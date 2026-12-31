/** CPF e CNPJ, incluindo o CNPJ alfanumérico. Mesmas regras de App\Support\Documento na API. */

export const normalizarDocumento = (texto: string) => texto.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14)

/** Aplica a máscara enquanto a pessoa digita. Com letras ou mais de 11 caracteres, só pode ser CNPJ. */
export function formatarDocumento(texto: string) {
  const d = normalizarDocumento(texto)
  const cnpj = d.length > 11 || /[A-Z]/.test(d)
  const cortes: [number, string][] = cnpj ? [[2, '.'], [5, '.'], [8, '/'], [12, '-']] : [[3, '.'], [6, '.'], [9, '-']]
  return [...d].map((c, i) => (cortes.find(([p]) => p === i)?.[1] ?? '') + c).join('')
}

/** Como na API: "123.456.789-09" vira "***.456.789-**", e o CNPJ continua inteiro. */
export const esconderCpf = (documento: string) => documento.replace(/^\d{3}(\.\d{3}\.\d{3}-)\d{2}$/, '***$1**')

function digitosConferem(documento: string, base: number, pesoMaximo: number) {
  for (let tamanho = base; tamanho < base + 2; tamanho++) {
    let soma = 0
    let peso = 2
    for (let i = tamanho - 1; i >= 0; i--) {
      // Letras valem o código ASCII menos 48, regra da Receita Federal.
      soma += (documento.charCodeAt(i) - 48) * peso
      peso = peso === pesoMaximo ? 2 : peso + 1
    }
    const resto = soma % 11
    if (Number(documento[tamanho]) !== (resto < 2 ? 0 : 11 - resto)) return false
  }
  return true
}

export function documentoValido(texto: string) {
  const d = normalizarDocumento(texto)
  if (/^(.)\1+$/.test(d)) return false
  if (/^\d{11}$/.test(d)) return digitosConferem(d, 9, 11)
  if (/^[0-9A-Z]{12}\d{2}$/.test(d)) return digitosConferem(d, 12, 9)
  return false
}
