import { ResponsivePie } from '@nivo/pie'
import { useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Divisao } from '@/components/Divisao'
import { Balao } from '@/components/graficos/Base'
import { useCores } from '@/hooks/useCores'
import type { Grupo } from '@/lib/analise'
import { identidade, MOTIVOS } from '@/lib/azulejo'
import { moeda, porcento } from '@/lib/formato'
import type { TipoEntidade } from '@/types/api.types'

/** Cada fatia é revestida com o azulejo de quem ela representa: a cor nunca identifica sozinha. */
function Revestimentos({ grupos, prefixo }: { grupos: Grupo[]; prefixo: string }) {
  return (
    <svg aria-hidden className="absolute size-0">
      <defs>
        {grupos.map((g) => {
          const { cor, motivo } = identidade(g)
          return (
            <pattern key={g.id ?? 'outros'} id={`${prefixo}-${g.id ?? 'outros'}`} width="30" height="30" patternUnits="userSpaceOnUse">
              <g transform="scale(1.25)">
                <rect width="24" height="24" fill={`var(--az-${cor})`} />
                <path d={MOTIVOS[motivo]} fill={`var(--az-${cor}-m)`} />
              </g>
            </pattern>
          )
        })}
      </defs>
    </svg>
  )
}

export function Pizza({ grupos, tipo }: { grupos: Grupo[]; tipo: TipoEntidade }) {
  const cores = useCores()
  const parado = useReducedMotion()
  const [apontado, setApontado] = useState<number>()
  const total = grupos.reduce((s, g) => s + g.total, 0)
  const dados = grupos.map((g) => ({ id: String(g.id ?? 'outros'), nome: g.nome, value: g.total }))
  const prefixo = `fatia-${tipo}`

  return (
    <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <Revestimentos grupos={grupos} prefixo={prefixo} />
      <div role="img" aria-label={`Gráfico de pizza. ${grupos.map((g) => `${g.nome}: ${porcento(total ? g.total / total : 0)}`).join('; ')}.`} className="mx-auto h-72 w-full max-w-88">
        <ResponsivePie
          data={dados}
          margin={{ top: 26, right: 40, bottom: 26, left: 40 }}
          sortByValue={false}
          padAngle={1}
          activeOuterRadiusOffset={8}
          activeId={apontado === undefined ? null : dados[apontado]?.id}
          onActiveIdChange={(id) => setApontado(id === null ? undefined : dados.findIndex((d) => d.id === id))}
          colors={(d) => `url(#${prefixo}-${d.id})`}
          borderColor={cores.louca}
          enableArcLinkLabels={false}
          arcLabel={(d) => porcento(total ? d.value / total : 0)}
          arcLabelsRadiusOffset={1.2}
          arcLabelsSkipAngle={16}
          arcLabelsTextColor={cores.tinta}
          theme={{ labels: { text: { fontFamily: 'Gabarito Variable', fontSize: 14, fontWeight: 700 } } }}
          tooltip={({ datum }) => <Balao titulo={datum.data.nome}>{moeda(datum.value)}</Balao>}
          role="presentation"
          animate={!parado}
        />
      </div>
      <Divisao grupos={grupos} tipo={tipo} ativo={apontado} aoApontar={setApontado} />
    </div>
  )
}
