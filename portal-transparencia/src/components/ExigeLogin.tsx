import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { CarregandoLista } from '@/components/ui/Estados'
import { useSessao } from '@/hooks/useSessao'

export function ExigeLogin() {
  const { usuario, verificando } = useSessao()
  const { pathname, search } = useLocation()
  if (verificando) return <div className="faixa py-10"><CarregandoLista linhas={4} /></div>
  if (!usuario) return <Navigate to="/entrar" replace state={{ voltar: pathname + search }} />
  return <Outlet />
}
