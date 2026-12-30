import type { ReactNode } from 'react'
import { mensagemDeErro } from '@/services/api'
import { giro, MOTIVOS } from '@/lib/azulejo'
import { cn } from '@/lib/utils'
import { Botao } from './Botao'

/** Um pedaço de parede com peças faltando: o vazio também é azulejo. */
function ParedeIncompleta() {
  return (
    <svg aria-hidden viewBox="0 0 98 48" className="h-20">
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const falta = i === 2 || i === 5
        return (
          <g key={i} transform={`translate(${(i % 4) * 25} ${Math.floor(i / 4) * 25}) scale(0.96)`}>
            <rect width="24" height="24" fill={falta ? 'none' : 'var(--az-0)'} stroke={falta ? 'var(--rejunte-forte)' : 'none'} strokeDasharray="3 3" />
            {!falta && <path d={MOTIVOS[i]} fill="var(--az-0-m)" transform={`rotate(${giro(i)} 12 12)`} />}
          </g>
        )
      })}
    </svg>
  )
}

interface AvisoProps {
  titulo: string
  children?: ReactNode
  acao?: ReactNode
}

export function Aviso({ titulo, children, acao }: AvisoProps) {
  return (
    <div role="status" className="flex flex-col items-start gap-3 py-12">
      <ParedeIncompleta />
      <h2 className="mt-3 text-2xl">{titulo}</h2>
      {children && <p className="max-w-prose text-tinta-media">{children}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  )
}

export function Falha({ erro, tentar }: { erro: unknown; tentar: () => void }) {
  return (
    <div className="faixa">
      <Aviso titulo="Não conseguimos carregar os dados" acao={<Botao onPress={tentar}>Tentar de novo</Botao>}>
        {mensagemDeErro(erro)}
      </Aviso>
    </div>
  )
}

export function Vulto({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-md bg-rejunte', className)} />
}

export function CarregandoLista({ linhas = 8 }: { linhas?: number }) {
  return (
    <div role="status" aria-label="Carregando" className="divide-y">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} className="flex items-center gap-4 py-4">
          <Vulto className="size-11 rounded-none" />
          <div className="flex-1 space-y-2"><Vulto className="h-4 w-3/5" /><Vulto className="h-3 w-2/5" /></div>
          <Vulto className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}
