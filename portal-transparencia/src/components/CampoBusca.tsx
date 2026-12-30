import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Button, Input, SearchField } from 'react-aria-components'
import { caixaCampo } from '@/components/ui/estilos'
import { cn } from '@/lib/utils'

interface Props {
  rotulo: string
  placeholder: string
  valor: string
  aoMudar: (valor: string) => void
  className?: string
}

/**
 * O texto fica aqui e vai para a URL depois de uma pausa. Ligado direto na URL, que atualiza com atraso,
 * o campo perdia letras de quem digita rápido.
 */
export function CampoBusca({ rotulo, placeholder, valor, aoMudar, className }: Props) {
  const [texto, setTexto] = useState(valor)
  const [visto, setVisto] = useState(valor)
  const [enviado, setEnviado] = useState(valor)
  const espera = useRef<number>(undefined)

  // A URL mudou por fora (limpar filtros, voltar): o campo acompanha.
  if (valor !== visto) {
    setVisto(valor)
    if (valor !== enviado) {
      setEnviado(valor)
      setTexto(valor)
    }
  }

  useEffect(() => () => window.clearTimeout(espera.current), [])

  const digitar = (novo: string) => {
    setTexto(novo)
    window.clearTimeout(espera.current)
    espera.current = window.setTimeout(() => {
      setEnviado(novo)
      aoMudar(novo)
    }, 200)
  }

  return (
    <SearchField aria-label={rotulo} value={texto} onChange={digitar} className={cn('group relative flex-1', className)}>
      <MagnifyingGlassIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-tinta-media" />
      <Input placeholder={placeholder} className={cn(caixaCampo, 'px-11 [&::-webkit-search-cancel-button]:hidden')} />
      <Button aria-label="Limpar busca" className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-controle group-empty:hidden">
        <XIcon aria-hidden weight="bold" className="size-4" />
      </Button>
    </SearchField>
  )
}
