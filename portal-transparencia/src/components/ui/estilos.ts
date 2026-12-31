import { cn } from '@/lib/utils'

const VARIANTES = {
  principal: 'bg-tinta text-louca hover:opacity-85 pressed:opacity-75',
  contorno: 'border border-rejunte-forte bg-esmalte text-tinta hover:bg-lavado pressed:bg-rejunte',
  texto: 'text-tinta hover:bg-lavado pressed:bg-rejunte',
  perigo: 'bg-perigo text-louca hover:opacity-85 pressed:opacity-75',
}

export type Variante = keyof typeof VARIANTES

/** Compartilhado por <Button> e <Link>, para os dois terem a mesma cara e a mesma área de toque. */
export const botao = (variante: Variante = 'principal', extra?: string) =>
  cn(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-controle px-4 font-semibold whitespace-nowrap',
    'transition duration-150 disabled:opacity-50',
    VARIANTES[variante],
    extra,
  )

export const elo = 'font-semibold underline decoration-rejunte-forte underline-offset-4 hover:decoration-tinta hover:decoration-2'

export const caixaCampo =
  'min-h-11 w-full rounded-controle border border-rejunte-forte bg-esmalte px-3 text-base text-tinta placeholder:text-tinta-media ' +
  'transition-colors hover:border-tinta invalid:border-perigo disabled:opacity-50'

export const popoverCls =
  'min-w-(--trigger-width) max-w-[calc(100vw-2rem)] rounded-painel bg-esmalte shadow-[0_12px_32px_-8px_rgb(5_25_22/0.35)] ' +
  'transition duration-150 ease-saida entering:-translate-y-1 entering:opacity-0 exiting:pointer-events-none exiting:opacity-0 dark:border dark:border-rejunte'
