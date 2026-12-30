import { ResponsiveLine } from '@nivo/line'
import { useReducedMotion } from 'motion/react'
import { Balao, EmTabela } from '@/components/graficos/Base'
import { useCores } from '@/hooks/useCores'
import { mesCurto, moeda, moedaCurta, nomeMes } from '@/lib/formato'

export function Acumulado({ meses }: { meses: { mes: string; total: number; acumulado: number }[] }) {
  const cores = useCores()
  const parado = useReducedMotion()

  return (
    <>
      <div role="img" aria-label="Gráfico de linha com o total acumulado mês a mês. Os valores estão na tabela abaixo." className="h-80">
        <ResponsiveLine
          data={[{ id: 'acumulado', data: meses.map((m) => ({ x: m.mes, y: m.acumulado })) }]}
          margin={{ top: 12, right: 16, bottom: 32, left: 84 }}
          yScale={{ type: 'linear', min: 0, max: 'auto', nice: true }}
          curve="monotoneX"
          colors={[cores.tinta]}
          lineWidth={2}
          enableArea
          areaOpacity={0.1}
          pointSize={8}
          pointBorderWidth={2}
          pointBorderColor={cores.louca}
          enableGridX={false}
          gridYValues={4}
          axisLeft={{ tickValues: 4, tickSize: 0, tickPadding: 10, format: (v) => moedaCurta(Number(v)) }}
          axisBottom={{ tickSize: 0, tickPadding: 12, format: mesCurto }}
          theme={{
            grid: { line: { stroke: cores.rejunte } },
            axis: { ticks: { text: { fill: cores.tintaMedia, fontFamily: 'Atkinson Hyperlegible Next Variable', fontSize: 12 } } },
            crosshair: { line: { stroke: cores.tintaMedia, strokeDasharray: 'none' } },
          }}
          enableSlices="x"
          sliceTooltip={({ slice }) => {
            const m = meses.find((x) => x.mes === slice.points[0].data.x)
            return m && <Balao titulo={nomeMes(m.mes)}>{moeda(m.acumulado)} até aqui<br />{moeda(m.total)} no mês</Balao>
          }}
          role="presentation"
          animate={!parado}
        />
      </div>
      <EmTabela legenda="Total por mês e acumulado" colunas={['Mês', 'No mês', 'Acumulado']} linhas={meses.map((m) => [nomeMes(m.mes), moeda(m.total), moeda(m.acumulado)])} />
    </>
  )
}
