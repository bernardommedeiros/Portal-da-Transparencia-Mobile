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
    <nav aria-label="Páginas" className="mt-6 flex items-center justify-between gap-2 sm:gap-4">
      <Botao variante="contorno" className="px-2.5 sm:px-4" isDisabled={atual === 1} onPress={() => aoMudar(atual - 1)}>
        <CaretLeftIcon aria-hidden weight="bold" className="size-4" />Anterior
      </Botao>
      <span className="numeros whitespace-nowrap text-center text-sm text-tinta-media sm:text-base">
        <span aria-hidden className="sm:hidden">{atual} / {total}</span>
        <span className="sr-only sm:not-sr-only">Página {atual} de {total}</span>
      </span>
      <Botao variante="contorno" className="px-2.5 sm:px-4" isDisabled={atual === total} onPress={() => aoMudar(atual + 1)}>
        Próxima<CaretRightIcon aria-hidden weight="bold" className="size-4" />
      </Botao>
    </nav>
  )
}
