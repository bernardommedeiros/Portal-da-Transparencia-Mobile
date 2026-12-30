import { ResponsiveBar } from '@nivo/bar'
import { useReducedMotion } from 'motion/react'
import { Balao, EmTabela } from '@/components/graficos/Base'
import { useCores } from '@/hooks/useCores'
import type { porFaixa } from '@/lib/analise'
import { moeda, plural } from '@/lib/formato'

export function Faixas({ faixas }: { faixas: ReturnType<typeof porFaixa> }) {
  const cores = useCores()
  const parado = useReducedMotion()
  return (
    <>
      <div role="img" aria-label={`Gráfico de barras. ${faixas.map((f) => `${f.faixa}: ${f.quantidade}`).join('; ')}.`} className="h-80">
        <ResponsiveBar
          // O Nivo desenha de baixo para cima; invertido, a menor faixa fica no topo.
          data={faixas.toReversed().map(({ faixa, quantidade, total }) => ({ faixa, quantidade, total }))}
          keys={['quantidade']}
          indexBy="faixa"
          layout="horizontal"
          margin={{ top: 0, right: 36, bottom: 0, left: 116 }}
          padding={0.45}
          colors={cores.tinta}
          borderRadius={3}
          enableGridX={false}
          enableGridY={false}
          axisBottom={null}
          axisLeft={{ tickSize: 0, tickPadding: 12 }}
          enableLabel={false}
          enableTotals
          totalsOffset={8}
          theme={{
            axis: { ticks: { text: { fill: cores.tinta, fontFamily: 'Atkinson Hyperlegible Next Variable', fontSize: 14 } } },
            labels: { text: { fill: cores.tinta, fontFamily: 'Gabarito Variable', fontSize: 15, fontWeight: 700 } },
          }}
          tooltip={({ data }) => <Balao titulo={data.faixa}>{plural(data.quantidade, 'despesa', 'despesas')}, somando {moeda(data.total)}</Balao>}
          role="presentation"
          animate={!parado}
        />
      </div>
      <EmTabela legenda="Despesas por faixa de valor" colunas={['Faixa', 'Despesas', 'Total']} linhas={faixas.map((f) => [f.faixa, f.quantidade, moeda(f.total)])} />
    </>
  )
}
