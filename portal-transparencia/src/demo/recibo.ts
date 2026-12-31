import { data, moeda } from '@/lib/formato'
import type { Despesa } from '@/types/api.types'

/** Recibo fictício em PDF, igual ao que a API cria em App\Support\ReciboDeExemplo. */

const TINTA = '0.04 0.13 0.11'
const MEDIA = '0.35 0.42 0.4'
const BRANCO = '1 1 1'

const texto = (fonte: 'F1' | 'F2', tamanho: number, y: number, conteudo: string, cor = TINTA) =>
  `BT ${cor} rg /${fonte} ${tamanho} Tf 48 ${y} Td (${conteudo.replace(/[\\()]/g, '\\$&')}) Tj ET`

const campo = (y: number, rotulo: string, valor: string) => `${texto('F1', 12, y, rotulo, MEDIA)}\n${texto('F2', 15, y - 20, valor)}`

/** As fontes do PDF usam um byte por letra. O latin1 cobre o português; o resto vira "?". */
const bytes = (conteudo: string) => Uint8Array.from(conteudo, (c) => (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63))

export function reciboDeExemplo(despesa: Despesa) {
  const desenho = [
    '0.04 0.23 0.2 rg 0 742 595 100 re f',
    texto('F2', 24, 782, 'Recibo de exemplo', BRANCO),
    texto('F1', 12, 760, 'Documento fictício, sem valor fiscal', BRANCO),
    campo(690, 'Despesa', `nº ${despesa.id}`),
    campo(636, 'Quem gastou', despesa.orgao.name),
    campo(582, 'Quem recebeu', despesa.fornecedor.name),
    campo(528, 'Descrição', despesa.descricao),
    campo(474, 'Data da despesa', data(despesa.data_despesa)),
    '0.8 0.84 0.82 RG 48 424 m 547 424 l S',
    texto('F1', 12, 394, 'Valor', MEDIA),
    texto('F2', 32, 356, moeda(Number(despesa.valor)).replace('\u00a0', ' ')),
    texto('F1', 11, 48, 'Portal da Transparência: órgãos, empresas e valores inventados.', MEDIA),
  ].join('\n')

  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
    `<< /Length ${desenho.length} >>\nstream\n${desenho}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ]

  let pdf = '%PDF-1.4\n'
  let posicoes = ''
  objetos.forEach((objeto, i) => {
    posicoes += `${String(pdf.length).padStart(10, '0')} 00000 n \n`
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`
  })
  const total = objetos.length + 1
  pdf += `xref\n0 ${total}\n0000000000 65535 f \n${posicoes}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${pdf.length}\n%%EOF\n`
  return new File([bytes(pdf)], `recibo-${despesa.id}.pdf`, { type: 'application/pdf' })
}
