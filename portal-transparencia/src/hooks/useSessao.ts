import { createContext, useContext } from 'react'
import type { Usuario } from '@/types/api.types'

export interface Sessao {
  usuario: Usuario | null
  /** true enquanto um token salvo ainda não foi confirmado. */
  verificando: boolean
  entrar: (email: string, senha: string) => Promise<void>
  sair: () => Promise<void>
}

export const SessaoContext = createContext<Sessao | null>(null)

export function useSessao() {
  const sessao = useContext(SessaoContext)
  if (!sessao) throw new Error('useSessao precisa estar dentro de <SessaoProvider>.')
  return sessao
}
