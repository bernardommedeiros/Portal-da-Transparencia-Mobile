import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { SessaoContext } from '@/hooks/useSessao'
import { EVENTO_SESSAO_EXPIRADA, token } from '@/services/api'
import { sessaoService } from '@/services/portal'
import type { Usuario } from '@/types/api.types'

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null)
  const [verificando, setVerificando] = useState(() => token.ler() !== null)

  useEffect(() => {
    let ativo = true
    const expirou = () => {
      setUsuario(null)
      toast.info('Sua sessão terminou. Entre de novo para continuar editando.')
    }
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, expirou)
    if (token.ler()) {
      // Token vencido cai no evento acima; falha de rede só deixa a pessoa como visitante.
      sessaoService.eu()
        .then((u) => { if (ativo) setUsuario(u) })
        .catch(() => undefined)
        .finally(() => { if (ativo) setVerificando(false) })
    }
    return () => {
      ativo = false
      window.removeEventListener(EVENTO_SESSAO_EXPIRADA, expirou)
    }
  }, [])

  const entrar = useCallback(async (email: string, senha: string) => {
    const { token: novo, user } = await sessaoService.entrar(email, senha)
    token.gravar(novo)
    setUsuario(user)
  }, [])

  const sair = useCallback(async () => {
    // Mesmo sem rede, a pessoa precisa conseguir sair neste aparelho.
    await sessaoService.sair().catch(() => undefined)
    token.apagar()
    setUsuario(null)
  }, [])

  const valor = useMemo(() => ({ usuario, verificando, entrar, sair }), [usuario, verificando, entrar, sair])
  return <SessaoContext value={valor}>{children}</SessaoContext>
}
