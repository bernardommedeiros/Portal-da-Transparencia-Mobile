import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { EVENTO_SESSAO_EXPIRADA } from '@/services/api'

/** Só na memória: recarregar a página descarta, e nada fica gravado no aparelho. */
const rascunhos = new Map<string, unknown>()

/** O que estava no formulário desta página quando a sessão venceu, se a pessoa acabou de voltar do login. */
export function useRascunho<T>() {
  const { pathname } = useLocation()
  const [rascunho] = useState(() => rascunhos.get(pathname) as T | undefined)
  useEffect(() => { rascunhos.delete(pathname) }, [pathname])
  return rascunho
}

/** A sessão vencida leva ao login e desmonta o formulário; antes disso, guarda o que está nos campos. */
export function useGuardarRascunho(lerCampos: () => unknown) {
  const { pathname } = useLocation()
  useEffect(() => {
    const guardar = () => { rascunhos.set(pathname, lerCampos()) }
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, guardar)
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, guardar)
  }, [pathname, lerCampos])
}
