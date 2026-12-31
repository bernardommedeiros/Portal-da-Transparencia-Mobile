import axios from 'axios'

// A demonstração divide o endereço com o portal: sem chave própria, uma sessão derrubaria a outra.
const CHAVE_TOKEN = import.meta.env.MODE === 'demo' ? 'demo.token' : 'sessao.token'

export const token = {
  ler: () => {
    try {
      return localStorage.getItem(CHAVE_TOKEN)
    } catch {
      return null
    }
  },
  gravar: (valor: string) => {
    try {
      localStorage.setItem(CHAVE_TOKEN, valor)
    } catch {
      // Navegador com armazenamento bloqueado mantém a sessão apenas em memória.
    }
  },
  apagar: () => {
    try {
      localStorage.removeItem(CHAVE_TOKEN)
    } catch {
      // Ignora erro quando o armazenamento está bloqueado.
    }
  },
}

export const EVENTO_SESSAO_EXPIRADA = 'sessao-expirada'

export const sessaoExpirou = (erro: unknown) =>
  axios.isAxiosError(erro) && erro.response?.status === 401 && !!erro.config?.headers?.Authorization

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { Accept: 'application/json' },
})

/**
 * Para o assistente: nunca leva o token, porque ele consulta como visitante mesmo com login, e um 401 não encerra
 * a sessão. Quem troca o `adapter` de `api` (demonstração e testes) troca o deste também.
 */
export const apiPublica = axios.create({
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
