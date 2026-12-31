import { motion } from 'motion/react'
import { useMemo } from 'react'
import { Azulejo } from '@/components/Azulejo'
import { repartir, type Grupo } from '@/lib/analise'
import { giro } from '@/lib/azulejo'
import { cn } from '@/lib/utils'

const LADO = 10

interface Props {
  grupos: Grupo[]
  /** Muda quando o painel passa a mostrar outra divisão, para as peças girarem de novo. */
  divisao: string
  ativo?: number | null
  aoApontar?: (indice: number | undefined) => void
  /** Clique de mouse. No toque, a primeira batida só destaca. */
  aoAbrir?: (grupo: Grupo) => void
  className?: string
}

/** Cem azulejos: cada um vale 1% do total. A lista ao lado traz os mesmos números em texto. */
export function Painel({ grupos, divisao, ativo, aoApontar, aoAbrir, className }: Props) {
  const partes = useMemo(() => repartir(grupos), [grupos])
  const dono = useMemo(() => partes.flatMap((n, i) => Array<number>(n).fill(i)), [partes])
  const resumo = partes.map((n, i) => `${grupos[i].nome}: ${n}`).join('; ')

  return (
    <div
      role="img"
      aria-label={`Painel de 100 azulejos, cada um igual a 1% do total. ${resumo}.`}
      className={cn('grid aspect-square grid-flow-col grid-cols-10 grid-rows-10 gap-[2px]', className)}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') aoApontar?.(undefined) }}
    >
      {Array.from({ length: LADO * LADO }, (_, celula) => {
        const indice = dono[celula]
        const grupo = grupos[indice]
        if (!grupo) return <div key={celula} className="bg-lavado" />
        const coluna = Math.floor(celula / LADO)
        const linha = celula % LADO
        return (
          <div
            key={celula}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') aoApontar?.(indice) }}
            onClick={(e) => {
              const mouse = (e.nativeEvent as PointerEvent).pointerType === 'mouse'
              if (mouse) aoAbrir?.(grupo)
              else aoApontar?.(indice)
            }}
            className={cn(
              'overflow-hidden transition-opacity duration-200',
              aoAbrir && grupo.id !== null && 'cursor-pointer',
              ativo != null && ativo !== indice && 'opacity-25',
            )}
          >
            <motion.div
              key={`${divisao}-${grupo.id}`}
              initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1], delay: (coluna + linha) * 0.022 }}
            >
              <Azulejo de={grupo} rotacao={giro(celula)} className="size-full" />
            </motion.div>
          </div>
        )
      })}
    </div>
  )
}

export function PainelCarregando({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('grid aspect-square animate-pulse grid-cols-10 gap-[2px]', className)}>
      {Array.from({ length: LADO * LADO }, (_, i) => <div key={i} className="aspect-square bg-rejunte" />)}
    </div>
  )
}
