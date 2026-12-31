import { PlusIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Azulejo } from '@/components/Azulejo'
import { CampoBusca } from '@/components/CampoBusca'
import { EntidadeForm } from '@/components/EntidadeForm'
import { Paginas } from '@/components/Paginas'
import { Botao } from '@/components/ui/Botao'
import { Escolha } from '@/components/ui/Campos'
import { Aviso, CarregandoLista, Falha } from '@/components/ui/Estados'
import { useDespesas, useFornecedores, useOrgaos } from '@/hooks/dados'
import { useSessao } from '@/hooks/useSessao'
import { useTitulo } from '@/hooks/useTitulo'
import { agrupar } from '@/lib/analise'
import { ENTIDADES } from '@/lib/entidades'
import { moeda, plural, semAcento } from '@/lib/formato'
import type { TipoEntidade } from '@/types/api.types'

const POR_PAGINA = 20
const ORDENS = [{ id: 'total', nome: 'Maior total' }, { id: 'nome', nome: 'Nome, de A a Z' }]

export default function Entidades({ tipo }: { tipo: TipoEntidade }) {
  const { titulo, resumo, rota, novo } = ENTIDADES[tipo]
  useTitulo(titulo)
  const { usuario } = useSessao()
  const [params, setParams] = useSearchParams()
  const [criando, setCriando] = useState(false)
  const orgaos = useOrgaos()
  const fornecedores = useFornecedores()
  const cadastro = tipo === 'orgao' ? orgaos : fornecedores
  const despesas = useDespesas()

  const busca = params.get('busca') ?? ''
  const ordem = params.get('ordem') === 'nome' ? 'nome' : 'total'
  const mudar = (chave: string, valor: string) => setParams((atual) => {
    const p = new URLSearchParams(atual)
    if (chave !== 'pagina') p.delete('pagina')
    if (valor) p.set(chave, valor)
    else p.delete(chave)
    return p
  }, { replace: chave !== 'pagina' })

  const linhas = useMemo(() => {
    const totais = new Map(agrupar(despesas.data ?? [], tipo).map((g) => [g.id, g]))
    const todas = (cadastro.data ?? []).map((e) => ({
      ...e,
      documento: 'document' in e ? String(e.document) : undefined,
      total: totais.get(e.id)?.total ?? 0,
      quantidade: totais.get(e.id)?.quantidade ?? 0,
    }))
    return ordem === 'total' ? todas.sort((a, b) => b.total - a.total) : todas.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [cadastro.data, despesas.data, tipo, ordem])

  const falhou = [cadastro, despesas].find((q) => q.error && !q.data)
  if (falhou) return <Falha erro={falhou.error} tentar={() => { void cadastro.refetch(); void despesas.refetch() }} />

  const maior = Math.max(...linhas.map((l) => l.total), 0)
  const termos = semAcento(busca.trim()).split(/\s+/).filter(Boolean)
  const achadas = linhas.filter((l) => {
    if (termos.length === 0) return true
    const nome = semAcento(l.name)
    const doc = l.documento ? semAcento(l.documento).replace(/[^0-9a-z]/g, '') : ''
    return termos.every((t) => {
      const limpo = t.replace(/[^0-9a-z]/g, '')
      return nome.includes(t) || (!!limpo && !!doc && /\d/.test(t) && doc.includes(limpo))
    })
  })
  const paginas = Math.max(1, Math.ceil(achadas.length / POR_PAGINA))
  const pagina = Math.min(paginas, Math.max(1, Number(params.get('pagina')) || 1))

  return (
    <div className="faixa py-8 lg:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">{titulo}</h1>
          <p className="mt-3 max-w-prose text-lg text-tinta-media">{resumo}</p>
        </div>
        {usuario && <Botao onPress={() => setCriando(true)}><PlusIcon aria-hidden weight="bold" className="size-5" />{novo}</Botao>}
      </div>

      <div className="mt-8 flex flex-wrap items-end gap-3">
        <CampoBusca
          rotulo={`Buscar ${titulo.toLowerCase()}`}
          placeholder={tipo === 'fornecedor' ? 'Nome, CPF ou CNPJ' : 'Nome do órgão'}
          valor={busca}
          aoMudar={(v) => mudar('busca', v)}
          className="w-full min-w-0 sm:w-auto sm:min-w-60 sm:flex-1"
        />
        <Escolha rotulo="Ordenar por" opcoes={ORDENS} valor={ordem} aoMudar={(v) => mudar('ordem', v === 'nome' ? 'nome' : '')} className="w-full sm:w-52" />
      </div>

      <div className="mt-6">
        {!cadastro.data || !despesas.data ? <CarregandoLista /> : achadas.length === 0 ? (
          <Aviso titulo={busca ? `Nada encontrado para “${busca}”` : `Nenhum ${ENTIDADES[tipo].um} cadastrado`}>
            {busca && 'Confira a grafia ou tente só uma parte do nome.'}
          </Aviso>
        ) : (
          <>
            <ul className="divide-y border-y">
              {achadas.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA).map((l) => (
                <li key={l.id}>
                  <Link to={`${rota}/${l.id}`} className="group -mx-3 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 rounded-controle px-3 py-4 hover:bg-lavado md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_10rem]">
                    <Azulejo de={l} className="size-14" />
                    <span className="min-w-0">
                      <span className="block text-lg leading-snug font-semibold group-hover:underline group-hover:underline-offset-4">{l.name}</span>
                      <span className="numeros block text-sm text-tinta-media">{l.documento && `${l.documento} · `}{plural(l.quantidade, 'despesa', 'despesas')}</span>
                    </span>
                    <span aria-hidden className="col-span-2 h-3 md:col-span-1">
                      <span className="block h-full rounded-r" style={{ width: `${maior ? Math.max(0.5, (l.total / maior) * 100) : 0}%`, background: 'var(--tinta)' }} />
                    </span>
                    <span className="numeros col-span-2 font-semibold md:col-span-1 md:text-right">{moeda(l.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Paginas atual={pagina} total={paginas} aoMudar={(n) => { mudar('pagina', String(n)); window.scrollTo({ top: 0 }) }} />
          </>
        )}
      </div>
      <EntidadeForm tipo={tipo} aberta={criando} aoFechar={() => setCriando(false)} />
    </div>
  )
}
