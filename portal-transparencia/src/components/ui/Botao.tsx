import { CircleNotchIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Button, type ButtonProps } from 'react-aria-components'
import { botao, type Variante } from './estilos'

interface Props extends Omit<ButtonProps, 'className' | 'children'> {
  variante?: Variante
  className?: string
  children: ReactNode
}

export function Botao({ variante, className, children, isPending, ...props }: Props) {
  return (
    <Button {...props} isPending={isPending} className={botao(variante, className)}>
      {isPending && <CircleNotchIcon aria-hidden className="size-5 animate-spin" />}
      {children}
    </Button>
  )
}
