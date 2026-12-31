import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { mensagemDeErro, sessaoExpirou } from '@/services/api'
import { despesasService, fornecedoresService, orgaosService } from '@/services/portal'

/**
 * A lista completa alimenta painel, rankings, busca e ordenação.
 * Quando a API ganhar busca e ordenação de despesas, só este arquivo e a tela Despesas mudam.
 */
export const useDespesas = () => useQuery({ queryKey: ['despesas'], queryFn: despesasService.listar })
export const useOrgaos = (enabled = true) => useQuery({ queryKey: ['orgaos'], queryFn: orgaosService.listar, enabled })
export const useFornecedores = () => useQuery({ queryKey: ['fornecedores'], queryFn: fornecedoresService.listar })

type Chave = 'despesas' | 'orgaos' | 'fornecedores'
const CHAVES: Chave[] = ['despesas', 'orgaos', 'fornecedores']

/** Toda escrita mexe em totais de mais de uma tela, então atualiza os três conjuntos. */
const atualizarTudo = (cliente: QueryClient) =>
  Promise.all(CHAVES.map((chave) => cliente.invalidateQueries({ queryKey: [chave] })))

export function useSalvar<V, R>(mutationFn: (dados: V) => Promise<R>, sucesso: string) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await atualizarTudo(cliente)
      toast.success(sucesso)
    },
    onError: (erro) => { if (!sessaoExpirou(erro)) toast.error(mensagemDeErro(erro)) },
  })
}

/**
 * `aoExcluir` roda antes de as listas mudarem: a página de um registro some assim que ele sai da lista,
 * e o que ficasse para depois disso não rodaria mais.
 */
export function useExcluir(chave: Chave, mutationFn: (id: number) => Promise<void>, sucesso: string, aoExcluir: () => void) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async (_, id) => {
      aoExcluir()
      cliente.setQueryData<{ id: number }[]>([chave], (lista) => lista?.filter((x) => x.id !== id))
      toast.success(sucesso)
      await atualizarTudo(cliente)
    },
    onError: (erro) => { if (!sessaoExpirou(erro)) toast.error(mensagemDeErro(erro)) },
  })
}
