import type { Icon } from '@phosphor-icons/react'
import { animate, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { MOTIVOS } from '@/lib/azulejo'
import { cn } from '@/lib/utils'

export interface ItemDeNavegacao {
  para: string
  nome: string
  Icone: Icon
}

const mola = { type: 'spring', stiffness: 420, damping: 34 } as const

/**
 * Leva o azulejo pintado (`data-segue`) até o item da tela atual e gira o desenho dele (`data-gira`).
 * Mede dentro da barra porque o `layoutId` do Motion somaria a rolagem da página ao movimento.
 */
function useSeguir() {
  const { pathname } = useLocation()
  const parado = useReducedMotion()
  const barra = useRef<HTMLElement>(null)
  const colocado = useRef(false)

  useLayoutEffect(() => {
    const raiz = barra.current!
    const pecas = [...raiz.querySelectorAll<HTMLElement>('[data-segue]')]
    const item = raiz.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement
    raiz.toggleAttribute('data-sem-atual', !item)
    if (!item) {
      colocado.current = false
      return
    }
    const ir = (animado: boolean) => pecas.forEach((p) =>
      animate(p, { x: item.offsetLeft + item.offsetWidth / 2 }, animado ? mola : { duration: 0 }))
    const deslizar = colocado.current && !parado
    ir(deslizar)
    if (deslizar) {
      raiz.querySelectorAll('[data-gira]').forEach((g) => animate(g, { rotate: [-90, 0] }, { duration: 0.5, ease: [0.16, 1, 0.3, 1] }))
    }
    colocado.current = true

    let lugar = item.offsetLeft + item.offsetWidth / 2
    const observador = new ResizeObserver(() => {
      const novo = item.offsetLeft + item.offsetWidth / 2
      if (novo !== lugar) ir(false)
      lugar = novo
    })
    for (const li of item.parentElement!.children) observador.observe(li)
    return () => observador.disconnect()
  }, [pathname, parado])

  return barra
}

function Motivo({ n, className, gira }: { n: number; className?: string; gira?: boolean }) {
  return <svg aria-hidden data-gira={gira ? '' : undefined} viewBox="0 0 24 24" className={className}><path d={MOTIVOS[n]} fill="currentColor" /></svg>
}

const MOTIVO_DO_ITEM = [0, 4, 2, 7, 1]

/** Navegação de celular e tablet: uma fileira de azulejos claros, com o da tela atual pintado. */
export function BarraInferior({ itens }: { itens: ItemDeNavegacao[] }) {
  const barra = useSeguir()
  return (
    <nav ref={barra} aria-label="Principal" className="group/barra fixed inset-x-0 bottom-0 z-30 border-t bg-esmalte pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(5_25_22/0.3)] lg:hidden">
      <ul className="relative grid grid-cols-5 divide-x overflow-hidden">
        {itens.map(({ para, nome, Icone }, i) => (
          <li key={para} className="relative overflow-hidden">
            <Motivo n={MOTIVO_DO_ITEM[i]} className="absolute top-1/2 left-1/2 aspect-square w-full min-w-[4.5rem] -translate-1/2 text-lavado" />
            <NavLink to={para} end={para === '/'} aria-label={nome} className="relative z-20 flex h-[4.5rem] flex-col items-center justify-center gap-1 px-0.5 text-[0.6875rem] font-semibold tracking-tight focus-visible:-outline-offset-4 max-[23rem]:text-[0.6rem]">
              {({ isActive }) => (
                <>
                  <Icone
                    aria-hidden
                    weight={isActive ? 'fill' : 'regular'}
                    className={cn(
                      'size-6 transition-[transform,color] duration-300 ease-saida',
                      isActive && 'translate-y-[7.5px] scale-[1.2] text-[#0c211e]',
                    )}
                  />
                  <span
                    className={cn(
                      'leading-none transition-[opacity,transform] duration-250 ease-saida',
                      isActive && 'pointer-events-none translate-y-1.5 opacity-0',
                    )}
                  >
                    {nome}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
        <li role="presentation" aria-hidden data-segue className="absolute inset-y-0 left-0 z-10 -ml-[10%] flex w-1/5 items-center justify-center overflow-hidden border-0 bg-(--atual) text-(--atual-m) group-data-sem-atual/barra:invisible">
          <Motivo n={3} gira className="aspect-square w-full min-w-[4.5rem] shrink-0" />
        </li>
      </ul>
    </nav>
  )
}
