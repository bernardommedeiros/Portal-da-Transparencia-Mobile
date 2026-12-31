import axios from 'axios'
import { apiPublica } from '@/services/api'
import type { CodigoDeErro, Pergunta } from '@/types/assistente.types'

export const assistenteService = {
  /** API antiga (404), desligado ou sem rede: em qualquer dúvida, o assistente não aparece. */
  estaAtivo: () => apiPublica.get<{ ativo?: unknown }>('/assistente', { timeout: 20_000 }).then(({ data }) => data?.ativo === true, () => false),

  perguntar: async (dados: Pergunta, signal: AbortSignal) => {
    const [{ data }, { lerResposta }] = await Promise.all([
      // O servidor desiste antes disso; o limite daqui cobre a rede que caiu no meio.
      apiPublica.post<unknown>('/assistente/perguntas', dados, { signal, timeout: 40_000 }),
      import('@/lib/respostaDoAssistente'),
    ])
    return lerResposta(data)
  },
}

const SEM_RESPOSTA = 'O assistente não conseguiu responder agora. Tente de novo em instantes.'

/** A API sempre explica o que houve em `message`; o resto cobre rede, proxy e resposta fora do formato. */
export function erroDoAssistente(erro: unknown): { mensagem: string; codigo?: CodigoDeErro } {
  if (!axios.isAxiosError<{ message?: unknown; codigo?: CodigoDeErro } | undefined>(erro)) return { mensagem: SEM_RESPOSTA }
  if (!erro.response) {
    return { mensagem: erro.code === 'ECONNABORTED' || erro.code === 'ETIMEDOUT'
      ? 'A resposta demorou demais. Tente de novo em instantes.'
      : 'Não foi possível falar com o assistente. Confira sua conexão e tente de novo.' }
  }
  const { message, codigo } = erro.response.data ?? {}
  return { mensagem: typeof message === 'string' && message ? message : SEM_RESPOSTA, codigo }
}
