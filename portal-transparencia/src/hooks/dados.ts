import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { mensagemDeErro } from '@/services/api'
import { despesasService, fornecedoresService, orgaosService } from '@/services/portal'

/**
 * A lista completa alimenta painel, rankings, busca e ordenação.
 * Quando a API ganhar busca e ordenação de despesas, só este arquivo e a tela Despesas mudam.
 */
export const useDespesas = () => useQuery({ queryKey: ['despesas'], queryFn: despesasService.listar })
export const useOrgaos = () => useQuery({ queryKey: ['orgaos'], queryFn: orgaosService.listar })
export const useFornecedores = () => useQuery({ queryKey: ['fornecedores'], queryFn: fornecedoresService.listar })

/** Toda escrita mexe em totais de mais de uma tela, então atualiza os três conjuntos. */
export function useSalvar<V, R>(mutationFn: (dados: V) => Promise<R>, sucesso: string) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await Promise.all(['despesas', 'orgaos', 'fornecedores'].map((chave) =>
        cliente.invalidateQueries({ queryKey: [chave] })))
      toast.success(sucesso)
    },
    onError: (erro) => { toast.error(mensagemDeErro(erro)) },
  })
}
