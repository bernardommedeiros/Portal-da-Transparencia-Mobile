import { useState } from 'react'
import { Link } from 'react-router-dom'
import { data, moeda, moedaCurta } from '@/lib/formato'
import { cn } from '@/lib/utils'
import type { Despesa } from '@/types/api.types'

/** Onde esta despesa cai entre as que têm a mesma descrição. Mostra a posição, sem julgar. */
export function Comparacao({ despesa, parecidas }: { despesa: Despesa; parecidas: Despesa[] }) {
  const [apontada, setApontada] = useState<Despesa>()
  const ordem = [...parecidas].sort((a, b) => Number(b.valor) - Number(a.valor))
  const maximo = Number(ordem[0].valor)
  const minimo = Number(ordem[ordem.length - 1].valor)
  const posicao = ordem.findIndex((d) => d.id === despesa.id) + 1
  const x = (d: Despesa) => (maximo === minimo ? 50 : ((Number(d.valor) - minimo) / (maximo - minimo)) * 100)
  const foco = apontada ?? despesa

  return (
    <div>
      <p className="max-w-prose">
        {posicao === 1 ? 'É a de maior valor' : posicao === ordem.length ? 'É a de menor valor' : `É a ${posicao}ª maior`} entre as {ordem.length} despesas registradas como “{despesa.descricao}”.
      </p>
      <div className="mt-8 px-3">
        <ul className="relative h-11" onPointerLeave={() => setApontada(undefined)}>
          <li aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-rejunte-forte" />
          {ordem.map((d) => {
            const esta = d.id === despesa.id
            return (
              <li key={d.id} style={{ left: `${x(d)}%` }} className={cn('absolute top-1/2 -translate-1/2', esta && 'z-10')}>
                <Link
                  to={`/despesas/${d.id}`}
                  aria-current={esta ? 'page' : undefined}
                  aria-label={`${moeda(Number(d.valor))}, ${d.orgao.name}, ${data(d.data_despesa)}`}
                  onPointerEnter={() => setApontada(d)}
                  onFocus={() => setApontada(d)}
                  onBlur={() => setApontada(undefined)}
                  className="flex h-11 w-6 items-center justify-center rounded-full"
                >
                  <span className={cn(
                    'block rounded-full border-2 border-louca transition-transform',
                    esta ? 'size-6 bg-(--cor)' : 'size-4 bg-rejunte-forte',
                    apontada?.id === d.id && 'scale-125 bg-tinta',
                  )} />
                </Link>
              </li>
            )
          })}
        </ul>
        <div aria-hidden className="numeros flex justify-between text-sm text-tinta-media">
          <span>{moedaCurta(minimo)}</span><span>{moedaCurta(maximo)}</span>
        </div>
      </div>
      <p aria-live="polite" className="mt-4 min-h-12 text-sm text-tinta-media">
        <strong className="numeros text-tinta">{moeda(Number(foco.valor))}</strong> · {foco.orgao.name} · {data(foco.data_despesa)}{foco.id === despesa.id && ' (esta despesa)'}
      </p>
    </div>
  )
}
