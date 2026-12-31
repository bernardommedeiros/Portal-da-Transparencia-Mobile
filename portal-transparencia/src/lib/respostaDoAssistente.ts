import { rotaPermitida } from '@/lib/assistente'
import { z } from '@/lib/zod'
import type { Resposta } from '@/types/assistente.types'

/** Confere a resposta do assistente antes de desenhá-la. Carregado só na primeira pergunta, por causa do Zod. */

const mes = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)
const quantidade = z.int().nonnegative()
/** Link ruim não derruba a resposta: vira `undefined`, e a tela mostra o conteúdo sem link. */
const rota = z.string().refine(rotaPermitida).optional().catch(undefined)

const quem = z.object({
  tipo: z.enum(['orgao', 'fornecedor']),
  id: z.int().positive(),
  nome: z.string(),
  // Fora da paleta, o azulejo é calculado pelo id, como no resto do portal.
  cor: z.int().min(1).max(8).optional().catch(undefined),
  motivo: z.int().min(0).max(7).optional().catch(undefined),
})

const lado = z.object({ nome: z.string(), quem: quem.optional(), total: z.number(), quantidade, rota })

const quadro = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('total'), total: z.number(), quantidade, media: z.number() }),
  z.object({ tipo: z.literal('ranking'), itens: z.array(z.object({ quem, posicao: z.int(), total: z.number(), fracao: z.number(), rota })) }),
  z.object({
    tipo: z.literal('despesas'), quantidade, soma: z.number(),
    itens: z.array(z.object({ id: z.int(), descricao: z.string(), valor: z.number(), data: z.iso.date(), orgao: quem, fornecedor: z.string(), rota })),
  }),
  z.object({ tipo: z.literal('comparacao'), lados: z.tuple([lado, lado]) }),
  z.object({ tipo: z.literal('meses'), meses: z.array(z.object({ mes, total: z.number(), rota })) }),
])

const recorte = z.object({
  orgao_id: z.int().optional(), fornecedor_id: z.int().optional(), de: mes.optional(), ate: mes.optional(), busca: z.string().optional(),
  min: z.number().optional(), max: z.number().optional(), comprovante: z.enum(['sim', 'nao']).optional(),
})

const resposta = z.object({
  texto: z.string().min(1),
  recorte: z.array(z.string()),
  quadro: quadro.optional(),
  conferir: z.object({ rotulo: z.string(), rota: z.string().refine(rotaPermitida) }).optional().catch(undefined),
  sugestoes: z.array(z.string()),
  contexto: z.object({
    assunto: z.enum(['total', 'ranking', 'despesas', 'comparacao', 'meses']),
    por: z.enum(['orgao', 'fornecedor']).optional(),
    recortes: z.array(recorte).min(1).max(2),
  }).optional(),
})

/** Lança erro quando a resposta não segue o contrato. */
export const lerResposta = (dados: unknown): Resposta => resposta.parse(dados)
