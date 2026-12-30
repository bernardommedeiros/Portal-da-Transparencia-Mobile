import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface QuadroProps {
  id: string
  titulo: string
  /** O que o gráfico mostra, numa frase: quem não lê o desenho lê isto. */
  achado: ReactNode
  children: ReactNode
  className?: string
}

export function Quadro({ id, titulo, achado, children, className }: QuadroProps) {
  return (
    <section aria-labelledby={id} className={cn('min-w-0', className)}>
      <h2 id={id} className="text-3xl">{titulo}</h2>
      <p className="mt-2 max-w-prose text-tinta-media [&_strong]:text-tinta">{achado}</p>
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function Balao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="w-max max-w-64 rounded-controle bg-esmalte px-3 py-2 text-sm text-tinta shadow-[0_8px_24px_-6px_rgb(5_25_22/0.4)] dark:border">
      <strong className="block">{titulo}</strong>
      <span className="numeros">{children}</span>
    </div>
  )
}

interface TabelaProps {
  legenda: string
  colunas: string[]
  linhas: (string | number)[][]
}

export function EmTabela({ legenda, colunas, linhas }: TabelaProps) {
  return (
    <details className="mt-3">
      <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline decoration-rejunte-forte underline-offset-4 hover:decoration-2">Ver em tabela</summary>
      <div className="mt-2 max-h-80 overflow-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{legenda}</caption>
          <thead><tr className="border-b">{colunas.map((c, i) => <th key={c} scope="col" className={cn('py-2 pr-4', i === colunas.length - 1 && 'pr-0 text-right')}>{c}</th>)}</tr></thead>
          <tbody className="divide-y">
            {linhas.map((l, n) => (
              <tr key={n}>{l.map((c, i) => <td key={i} className={cn('py-2 pr-4', i === l.length - 1 && 'numeros pr-0 text-right')}>{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
