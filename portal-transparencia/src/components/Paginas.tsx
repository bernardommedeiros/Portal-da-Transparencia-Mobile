import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react'
import { Botao } from '@/components/ui/Botao'

interface Props {
  atual: number
  total: number
  aoMudar: (pagina: number) => void
}

export function Paginas({ atual, total, aoMudar }: Props) {
  if (total <= 1) return null
  return (
    <nav aria-label="Páginas" className="mt-6 flex items-center justify-between gap-4">
      <Botao variante="contorno" isDisabled={atual === 1} onPress={() => aoMudar(atual - 1)}>
        <CaretLeftIcon aria-hidden weight="bold" className="size-4" />Anterior
      </Botao>
      <span className="numeros text-tinta-media">Página {atual} de {total}</span>
      <Botao variante="contorno" isDisabled={atual === total} onPress={() => aoMudar(atual + 1)}>
        Próxima<CaretRightIcon aria-hidden weight="bold" className="size-4" />
      </Botao>
    </nav>
  )
}
