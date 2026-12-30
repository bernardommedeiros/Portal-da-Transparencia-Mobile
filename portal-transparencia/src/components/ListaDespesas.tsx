import { PaperclipIcon } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { data, moeda } from '@/lib/formato'
import type { Despesa, TipoEntidade } from '@/types/api.types'

/** `sem` esconde a coluna que já é o assunto da página. */
export function ListaDespesas({ despesas, sem }: { despesas: Despesa[]; sem?: TipoEntidade }) {
  return (
    <ul className="divide-y border-y">
      {despesas.map((d) => (
        <li key={d.id}>
          <Link to={`/despesas/${d.id}`} className="group -mx-3 flex items-center gap-3 rounded-controle px-3 py-3 hover:bg-lavado sm:gap-4">
            <Azulejo de={d.orgao} className="size-10 sm:size-11" />
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-semibold group-hover:underline group-hover:underline-offset-4">{d.descricao}</span>
              <span className="block text-sm text-tinta-media">
                {sem !== 'orgao' && <span>{d.orgao.name}</span>}
                {!sem && <span aria-hidden> · </span>}
                {sem !== 'fornecedor' && <span>{d.fornecedor.name}</span>}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="numeros block font-semibold">{moeda(Number(d.valor))}</span>
              <span className="flex items-center justify-end gap-1 text-sm text-tinta-media">
                {d.comprovante_path && <PaperclipIcon role="img" aria-label="Com comprovante" className="size-4" />}
                <time dateTime={d.data_despesa}>{data(d.data_despesa)}</time>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
