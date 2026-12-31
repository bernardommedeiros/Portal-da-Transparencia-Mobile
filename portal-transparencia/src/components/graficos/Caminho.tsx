import { ResponsiveSankey } from '@nivo/sankey'
import { useReducedMotion } from 'motion/react'
import { Azulejo } from '@/components/Azulejo'
import { Balao, EmTabela } from '@/components/graficos/Base'
import { useCores } from '@/hooks/useCores'
import { useMidia } from '@/hooks/useMidia'
import type { Fluxo, Grupo } from '@/lib/analise'
import { identidade } from '@/lib/azulejo'
import { moeda } from '@/lib/formato'

const chave = (lado: string, g: Grupo) => `${lado}-${g.id ?? 'outros'}`
const nomeDe = (g: Grupo, tipo: string) => (g.id === null ? `${g.nome} ${tipo}` : g.nome)

export function Caminho({ fluxos }: { fluxos: Fluxo[] }) {
  const largo = useMidia('(width >= 48rem)')
  return largo ? <Diagrama fluxos={fluxos} /> : <Maiores fluxos={fluxos} />
}

/** No celular os fios do diagrama ficariam finos demais; os maiores caminhos viram uma lista. */
function Maiores({ fluxos }: { fluxos: Fluxo[] }) {
  if (fluxos.length === 0) return null
  const maximo = fluxos[0].total
  return (
    <ol className="space-y-5">
      {fluxos.filter((f) => f.de.id !== null && f.para.id !== null).slice(0, 6).map((f) => (
        <li key={`${f.de.id}-${f.para.id}`} className="flex gap-3">
          <Azulejo de={f.de} className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="leading-snug"><strong>{f.de.nome}</strong> pagou <span className="numeros font-semibold">{moeda(f.total)}</span> para <strong>{f.para.nome}</strong></p>
            <div aria-hidden className="mt-2 h-2 rounded-r" style={{ width: `${(f.total / maximo) * 100}%`, background: `var(--az-${identidade(f.de).cor})` }} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function Diagrama({ fluxos }: { fluxos: Fluxo[] }) {
  const cores = useCores()
  const parado = useReducedMotion()
  if (fluxos.length === 0) return null
  const nos = new Map(fluxos.flatMap((f) => [
    // Só quem gasta tem cor aqui. Colorir os dois lados daria a mesma cor a um órgão e a um fornecedor.
    [chave('de', f.de), { id: chave('de', f.de), nome: nomeDe(f.de, 'órgãos'), cor: cores.azulejo(identidade(f.de).cor) }],
    [chave('para', f.para), { id: chave('para', f.para), nome: nomeDe(f.para, 'fornecedores'), cor: cores.tinta }],
  ]))

  return (
    <>
      <div role="img" aria-label="Diagrama com faixas que ligam cada órgão aos fornecedores que ele pagou. Os valores estão na tabela abaixo." className="h-[30rem]">
        <ResponsiveSankey
          data={{ nodes: [...nos.values()], links: fluxos.map((f) => ({ source: chave('de', f.de), target: chave('para', f.para), value: f.total })) }}
          margin={{ top: 8, right: 215, bottom: 8, left: 215 }}
          align="justify"
          sort="descending"
          colors={(n) => n.cor}
          label={(n) => n.nome}
          valueFormat={moeda}
          nodeThickness={14}
          nodeSpacing={16}
          nodeBorderWidth={0}
          nodeOpacity={1}
          linkOpacity={0.45}
          linkHoverOpacity={0.85}
          linkHoverOthersOpacity={0.12}
          linkContract={1}
          linkBlendMode="normal"
          labelPosition="outside"
          labelPadding={12}
          labelTextColor={cores.tinta}
          theme={{ labels: { text: { fontFamily: 'Atkinson Hyperlegible Next Variable', fontSize: 14 } } }}
          nodeTooltip={({ node }) => <Balao titulo={node.nome}>{node.formattedValue}</Balao>}
          linkTooltip={({ link }) => <Balao titulo={`${link.source.nome} para ${link.target.nome}`}>{link.formattedValue}</Balao>}
          role="presentation"
          animate={!parado}
        />
      </div>
      <EmTabela legenda="Valores pagos por órgão a cada fornecedor" colunas={['Quem gastou', 'Quem recebeu', 'Valor']} linhas={fluxos.map((f) => [nomeDe(f.de, 'órgãos'), nomeDe(f.para, 'fornecedores'), moeda(f.total)])} />
    </>
  )
}
