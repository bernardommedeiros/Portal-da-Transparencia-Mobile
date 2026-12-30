import { Link } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import type { Grupo } from '@/lib/analise'
import { ENTIDADES } from '@/lib/entidades'
import { moedaCurta, porcento } from '@/lib/formato'
import { cn } from '@/lib/utils'
import type { TipoEntidade } from '@/types/api.types'

interface Props {
  grupos: Grupo[]
  tipo: TipoEntidade
  ativo?: number
  aoApontar: (indice: number | undefined) => void
}

/** Legenda e tabela do painel ao mesmo tempo: é por aqui que teclado e leitor de tela chegam aos números. */
export function Divisao({ grupos, tipo, ativo, aoApontar }: Props) {
  const total = grupos.reduce((s, g) => s + g.total, 0)
  return (
    <ol onPointerLeave={() => aoApontar(undefined)}>
      {grupos.map((g, i) => (
        <li key={g.id ?? 'outros'} onPointerEnter={(e) => { if (e.pointerType === 'mouse') aoApontar(i) }}>
            <Link
              to={g.id === null ? ENTIDADES[tipo].rota : `${ENTIDADES[tipo].rota}/${g.id}`}
              onFocus={() => aoApontar(i)}
              onBlur={() => aoApontar(undefined)}
              className={cn('-mx-2 flex min-h-11 items-center gap-3 rounded-controle px-2 transition-colors', ativo === i && 'bg-lavado')}
            >
              <Azulejo id={g.id} className="size-7" />
              <span className="min-w-0 flex-1 leading-tight">{g.nome}</span>
              <span className="numeros hidden text-tinta-media min-[24rem]:block">{moedaCurta(g.total)}</span>
              <span className="numeros w-14 text-right font-semibold">{porcento(total ? g.total / total : 0)}</span>
            </Link>
        </li>
      ))}
    </ol>
  )
}
