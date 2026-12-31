import axios from 'axios'
import { api, mensagemDeErro } from '@/services/api'
import type { Pergunta, Resposta } from '@/types/assistente.types'

export const assistenteService = {
  // O servidor desiste antes disso; o limite daqui cobre a rede que caiu no meio.
  perguntar: async (dados: Pergunta, signal: AbortSignal) =>
    (await api.post<Resposta>('/assistente/perguntas', dados, { signal, timeout: 40_000 })).data,
}

/** Aqui um 429 pode ser a cota do dia: vale o texto da API, e não o "espere um minuto" das outras telas. */
export function mensagemDoAssistente(erro: unknown) {
  return (axios.isAxiosError<{ message?: string }>(erro) && erro.response?.data?.message) || mensagemDeErro(erro)
}

export const semCota = (erro: unknown) => axios.isAxiosError(erro) && erro.response?.status === 429
