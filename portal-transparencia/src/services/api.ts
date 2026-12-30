import axios from 'axios'

const CHAVE_TOKEN = 'sessao.token'

export const token = {
  ler: () => localStorage.getItem(CHAVE_TOKEN),
  gravar: (valor: string) => localStorage.setItem(CHAVE_TOKEN, valor),
  apagar: () => localStorage.removeItem(CHAVE_TOKEN),
}

export const EVENTO_SESSAO_EXPIRADA = 'sessao-expirada'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const valor = token.ler()
  if (valor) config.headers.Authorization = `Bearer ${valor}`
  return config
})

api.interceptors.response.use(undefined, (erro: unknown) => {
  if (axios.isAxiosError(erro) && erro.response?.status === 401 && token.ler()) {
    token.apagar()
    window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA))
  }
  return Promise.reject(erro)
})

/** A API sempre manda `message` em português; o resto cobre falha de rede e proxy. */
export function mensagemDeErro(erro: unknown): string {
  if (axios.isAxiosError<{ message?: string }>(erro)) {
    if (!erro.response) return 'Não foi possível falar com o servidor. Confira sua conexão e tente de novo.'
    if (erro.response.status === 413) return 'O arquivo passa do limite de 5 MB.'
    if (erro.response.status === 429) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'
    if (erro.response.data?.message) return erro.response.data.message
  }
  return 'Algo deu errado do nosso lado. Tente de novo em instantes.'
}
