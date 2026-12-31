import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { agrupar, porMes } from '@/lib/analise'
import { mesCurto, moeda, nomeMes } from '@/lib/formato'
import type { Despesa, TipoEntidade } from '@/types/api.types'

interface Props {
  despesas: Despesa[]
  tipo: TipoEntidade
  quantosMeses: number
  /** Filtro que já vale na página, repetido no link de cada célula. */
  filtro?: string
}

const LINHAS = 10

/** Tabela de verdade: cada célula é um link para as despesas daquele mês. */
export function Calor({ despesas, tipo, quantosMeses, filtro }: Props) {
  const [apontada, setApontada] = useState<string>()
  const linhas = agrupar(despesas, tipo).slice(0, LINHAS).map((g) => ({
    ...g,
    meses: porMes(despesas.filter((d) => d[tipo].id === g.id), quantosMeses),
  }))
  const maximo = Math.max(...linhas.flatMap((l) => l.meses.map((m) => m.total)), 0)
  // Raiz quadrada: poucos gastos muito altos não apagam os demais.
  const tom = (v: number) => (v === 0 || maximo === 0 ? 'var(--lavado)' : `color-mix(in oklab, var(--az-1) ${Math.round(18 + 82 * Math.sqrt(v / maximo))}%, var(--lavado))`)

  return (
    <div>
      <p aria-live="polite" className="numeros mb-3 min-h-6 font-semibold">{apontada ?? <span className="font-sans font-normal text-tinta-media">Passe por um quadro para ver o valor, ou abra para ver as despesas.</span>}</p>
      <div className="overflow-x-auto">
        <table className="w-full table-fixed border-separate border-spacing-[2px]" onPointerLeave={() => setApontada(undefined)}>
          <caption className="sr-only">Total por mês. Quanto mais forte a cor, maior o gasto.</caption>
          <colgroup><col className="w-7 md:w-56" />{linhas[0]?.meses.map((m) => <col key={m.mes} />)}</colgroup>
          <thead>
            <tr>
              <td />
              {linhas[0]?.meses.map((m) => (
                <th key={m.mes} scope="col" className="pb-1 text-xs font-normal text-tinta-media">
                  <span className="sr-only">{nomeMes(m.mes)}</span>
                  <span aria-hidden className="sm:hidden">{mesCurto(m.mes).charAt(0).toUpperCase()}</span>
                  <span aria-hidden className="hidden sm:inline">{mesCurto(m.mes)}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.id}>
                <th scope="row" className="pr-1 text-left text-sm leading-tight font-normal md:pr-2">
                  <span className="flex items-center gap-2.5"><Azulejo de={l} className="size-6 md:size-7" /><span className="sr-only md:not-sr-only">{l.nome}</span></span>
                </th>
                {l.meses.map((m) => {
                  const texto = `${l.nome}, ${nomeMes(m.mes).toLowerCase()}: ${moeda(m.total)}`
                  const cls = 'block h-9 w-full'
                  const eventos = { onPointerEnter: () => setApontada(texto) }
                  return (
                    <td key={m.mes} className="p-0">
                      {m.total === 0
                        ? <span {...eventos} className={cls} style={{ background: tom(0) }}><span className="sr-only">Sem despesas</span></span>
                        : (
                          <Link
                            {...eventos}
                            to={`/despesas?${tipo}=${l.id}&mes=${m.mes}${filtro ? `&${filtro}` : ''}`}
                            aria-label={texto}
                            onFocus={() => setApontada(texto)}
                            onBlur={() => setApontada(undefined)}
                            className={`${cls} relative hover:z-10 hover:outline-2 hover:outline-tinta`}
                            style={{ background: tom(m.total) }}
                          />
                        )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div aria-hidden className="mt-3 flex items-center gap-2 text-xs text-tinta-media">
        menos
        <span className="flex gap-[2px]">{[0, 0.05, 0.25, 0.6, 1].map((f) => <span key={f} className="h-3 w-6" style={{ background: tom(f * maximo) }} />)}</span>
        mais
      </div>
    </div>
  )
}
