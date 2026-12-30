import { Aviso } from '@/components/ui/Estados'
import { useTitulo } from '@/hooks/useTitulo'

/** Ocupa o início até o painel ser implementado. */
export function EmObras() {
  useTitulo()
  return (
    <div className="faixa">
      <h1 className="sr-only">Portal da Transparência</h1>
      <Aviso titulo="O portal está em construção">Logo você vai poder ver aqui para onde foi o dinheiro.</Aviso>
    </div>
  )
}
