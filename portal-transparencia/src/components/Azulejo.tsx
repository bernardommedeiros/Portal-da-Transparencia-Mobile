import { identidade, MOTIVOS } from '@/lib/azulejo'
import { cn } from '@/lib/utils'

interface Props {
  id: number | null
  rotacao?: number
  className?: string
}

/** A peça que identifica um órgão ou fornecedor. Sempre decorativa: o nome vem escrito ao lado. */
export function Azulejo({ id, rotacao = 0, className }: Props) {
  const { cor, motivo } = identidade(id)
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={cn('block size-11 shrink-0', className)}>
      <rect width="24" height="24" fill={`var(--az-${cor})`} />
      <path d={MOTIVOS[motivo]} fill={`var(--az-${cor}-m)`} transform={`rotate(${rotacao} 12 12)`} />
    </svg>
  )
}
