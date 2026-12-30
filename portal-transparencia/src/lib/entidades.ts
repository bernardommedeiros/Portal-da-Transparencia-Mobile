import type { TipoEntidade } from '@/types/api.types'

export const ENTIDADES = {
  orgao: {
    rota: '/orgaos', titulo: 'Órgãos', um: 'órgão', novo: 'Cadastrar órgão', outro: 'fornecedor',
    resumo: 'Quem gasta: as secretarias e departamentos que contratam e pagam.',
    verbo: 'gastou', dividido: 'Para quem o dinheiro foi',
  },
  fornecedor: {
    rota: '/fornecedores', titulo: 'Fornecedores', um: 'fornecedor', novo: 'Cadastrar fornecedor', outro: 'orgao',
    resumo: 'Quem recebe: as empresas e pessoas pagas com dinheiro público.',
    verbo: 'recebeu', dividido: 'De quem o dinheiro veio',
  },
} as const satisfies Record<TipoEntidade, { outro: TipoEntidade } & Record<string, string>>
