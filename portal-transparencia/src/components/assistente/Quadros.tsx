import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { identidade } from '@/lib/azulejo'
import { data, mesCurto, moeda, moedaCurta, nomeMes, plural, porcento } from '@/lib/formato'
import type { Quadro } from '@/types/assistente.types'

type De<T extends Quadro['tipo']> = Extract<Quadro, { tipo: T }>
interface Props<T extends Quadro['tipo']> { quadro: De<T>; aoSair: () => void }

const linha = '-mx-2 flex min-h-11 items-center gap-3 rounded-controle px-2 py-1.5 transition-colors [a&]:hover:bg-lavado'

/** `lerResposta` tira a rota que o app não abre; o conteúdo continua, sem o link. */
function Elo({ rota, aoSair, className, rotulo, children }: { rota?: string; aoSair: () => void; className: string; rotulo?: string; children: ReactNode }) {
  if (rota) return <Link to={rota} onClick={aoSair} aria-label={rotulo} className={className}>{children}</Link>
  return <div className={className}>{rotulo && <span className="sr-only">{rotulo}</span>}{children}</div>
}

function Total({ quadro: { total, quantidade, media } }: Props<'total'>) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      <div className="col-span-2">
        <dt className="text-sm text-tinta-media">Total</dt>
        <dd className="numeros text-[2rem] leading-tight font-bold">{moeda(total)}</dd>
      </div>
      <div><dt className="text-sm text-tinta-media">Quantidade</dt><dd className="numeros text-lg font-semibold">{plural(quantidade, 'despesa', 'despesas')}</dd></div>
      <div><dt className="text-sm text-tinta-media">Valor médio</dt><dd className="numeros text-lg font-semibold">{moeda(media)}</dd></div>
    </dl>
  )
}

function Ranking({ quadro: { itens }, aoSair }: Props<'ranking'>) {
  const maior = Math.max(...itens.map((i) => i.total), 1)
  return (
    <ol className="space-y-1">
      {itens.map((i) => (
        <li key={i.quem.id}>
          <Elo rota={i.rota} aoSair={aoSair} className={linha}>
            <Azulejo de={i.quem} className="size-9" />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3 leading-tight">
                <span className="font-semibold">{i.quem.nome}</span>
                <span className="numeros shrink-0 font-semibold">{moedaCurta(i.total)}</span>
              </span>
              <span className="mt-1.5 flex items-center gap-3">
                <span aria-hidden className="h-1.5 flex-1 bg-lavado">
                  <span className="block h-full" style={{ width: `${(i.total / maior) * 100}%`, background: `var(--az-${identidade(i.quem).cor})` }} />
                </span>
                <span className="numeros w-11 text-right text-sm text-tinta-media">{porcento(i.fracao)}</span>
              </span>
            </span>
          </Elo>
        </li>
      ))}
    </ol>
  )
}

function Lista({ quadro: { itens, quantidade }, aoSair }: Props<'despesas'>) {
  return (
    <>
      <ul className="divide-y">
        {itens.map((d) => (
          <li key={d.id}>
            <Elo rota={d.rota} aoSair={aoSair} className={linha}>
              <Azulejo de={d.orgao} className="size-9" />
              <span className="min-w-0 flex-1 leading-tight">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{d.descricao}</span>
                  <span className="numeros shrink-0 font-semibold">{moeda(d.valor)}</span>
                </span>
                <span className="mt-0.5 block text-sm text-tinta-media">{d.orgao.nome} · {data(d.data)}</span>
              </span>
            </Elo>
          </li>
        ))}
      </ul>
      {quantidade > itens.length && <p className="mt-2 text-sm text-tinta-media">Mostrando {itens.length} de {plural(quantidade, 'despesa', 'despesas')}.</p>}
    </>
  )
}

function Comparacao({ quadro: { lados }, aoSair }: Props<'comparacao'>) {
  const maior = Math.max(...lados.map((l) => l.total), 1)
  return (
    <ul className="space-y-1">
      {lados.map((l, i) => (
        <li key={i}>
          <Elo rota={l.rota} aoSair={aoSair} className={linha}>
            {l.quem && <Azulejo de={l.quem} className="size-11" />}
            <span className="min-w-0 flex-1">
              <span className="block leading-tight font-semibold">{l.nome}</span>
              <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="numeros text-xl font-bold">{moeda(l.total)}</span>
                <span className="text-sm text-tinta-media">{plural(l.quantidade, 'despesa', 'despesas')}</span>
              </span>
              <span aria-hidden className="mt-1.5 block h-2 bg-lavado">
                <span className="block h-full" style={{ width: `${(l.total / maior) * 100}%`, background: l.quem ? `var(--az-${identidade(l.quem).cor})` : 'var(--tinta)' }} />
              </span>
            </span>
          </Elo>
        </li>
      ))}
    </ul>
  )
}

/** Quando os meses não cabem, a parte à vista é a mais recente. */
const mostrarOFim = (el: HTMLElement | null) => { if (el) el.scrollLeft = el.scrollWidth }

function PorMes({ quadro: { meses }, aoSair }: Props<'meses'>) {
  const maior = Math.max(...meses.map((m) => m.total), 1)
  return (
    <ol ref={mostrarOFim} className="flex h-36 items-stretch gap-1 overflow-x-auto">
      {meses.map((m) => (
        <li key={m.mes} className="min-w-5 flex-1">
          <Elo rota={m.rota} aoSair={aoSair} rotulo={`${nomeMes(m.mes)}: ${moeda(m.total)}`} className="flex h-full flex-col justify-end [a&]:hover:opacity-75">
            <span aria-hidden className="block min-h-[3px] rounded-t bg-tinta" style={{ height: `${(m.total / maior) * 84}%`, opacity: m.total === maior ? 1 : 0.45 }} />
            <span aria-hidden className="border-t border-rejunte-forte pt-1 text-center text-[0.6875rem] text-tinta-media">{mesCurto(m.mes)}</span>
          </Elo>
        </li>
      ))}
    </ol>
  )
}

/** Desenha os números da resposta. Vêm das consultas, e não do texto escrito pela IA. */
export function QuadroDaResposta({ quadro, aoSair }: { quadro: Quadro; aoSair: () => void }): ReactNode {
  switch (quadro.tipo) {
    case 'total': return <Total quadro={quadro} aoSair={aoSair} />
    case 'ranking': return <Ranking quadro={quadro} aoSair={aoSair} />
    case 'despesas': return <Lista quadro={quadro} aoSair={aoSair} />
    case 'comparacao': return <Comparacao quadro={quadro} aoSair={aoSair} />
    case 'meses': return <PorMes quadro={quadro} aoSair={aoSair} />
  }
}
