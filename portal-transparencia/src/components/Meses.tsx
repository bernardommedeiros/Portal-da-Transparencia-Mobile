import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { porMes } from '@/lib/analise'
import { mesCurto, moeda, moedaCurta, nomeMes, plural } from '@/lib/formato'
import { cn } from '@/lib/utils'

interface Props {
  meses: ReturnType<typeof porMes>
  /** Busca extra do link de cada mês, por exemplo "orgao=3". */
  filtro?: string
}

/** Colunas dos últimos doze meses. Cada uma leva às despesas daquele mês. */
export function Meses({ meses, filtro }: Props) {
  const [apontado, setApontado] = useState<string>()
  if (meses.length === 0) return null
  const maior = meses.reduce((m, x) => (x.total > m.total ? x : m), meses[0])
  const foco = meses.find((m) => m.mes === apontado)
  const atual = meses.at(-1)?.mes

  return (
    <div>
      <p aria-live="polite" className="min-h-12 text-tinta-media">
        {foco ? (
          <><strong className="numeros text-tinta">{moeda(foco.total)}</strong> em {nomeMes(foco.mes).toLowerCase()}, com {plural(foco.quantidade, 'despesa', 'despesas')}{foco.mes === atual && ' até agora'}.</>
        ) : maior.total > 0 ? (
          <>{nomeMes(maior.mes)} foi o mês com mais gastos: <strong className="numeros text-tinta">{moeda(maior.total)}</strong>.</>
        ) : 'Nenhuma despesa nos últimos doze meses.'}
      </p>
      <ol className="mt-4 grid h-56 grid-cols-12 items-stretch gap-[3px] sm:gap-2" onPointerLeave={() => setApontado(undefined)}>
        {meses.map((m) => (
          <li key={m.mes} className="min-w-0">
            <Link
              to={`/despesas?mes=${m.mes}${filtro ? `&${filtro}` : ''}`}
              aria-label={`${nomeMes(m.mes)}: ${moeda(m.total)}, ${plural(m.quantidade, 'despesa', 'despesas')}`}
              onPointerEnter={() => setApontado(m.mes)}
              onFocus={() => setApontado(m.mes)}
              onBlur={() => setApontado(undefined)}
              className="flex h-full flex-col justify-end"
            >
              {m === maior && m.total > 0 && <span aria-hidden className="numeros mb-1 hidden text-center text-xs font-semibold whitespace-nowrap sm:block">{moedaCurta(m.total)}</span>}
              <span
                aria-hidden
                style={{ height: `${maior.total ? (m.total / maior.total) * 82 : 0}%`, background: 'var(--cor, var(--tinta))' }}
                className={cn('block min-h-[3px] rounded-t transition-opacity duration-150', apontado && apontado !== m.mes && 'opacity-35')}
              />
              <span aria-hidden className={cn('border-t border-rejunte-forte pt-1.5 text-center text-xs', apontado === m.mes ? 'font-bold' : 'text-tinta-media')}>
                <span className="sm:hidden">{mesCurto(m.mes).charAt(0).toUpperCase()}</span>
                <span className="hidden sm:inline">{mesCurto(m.mes)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
