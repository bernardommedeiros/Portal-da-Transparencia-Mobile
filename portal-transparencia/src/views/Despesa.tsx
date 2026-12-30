import { ArrowLeftIcon, PencilSimpleIcon, ShareNetworkIcon, TrashIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Azulejo } from '@/components/Azulejo'
import { Comparacao } from '@/components/Comparacao'
import { Comprovante } from '@/components/Comprovante'
import { Botao } from '@/components/ui/Botao'
import { CarregandoLista, Falha } from '@/components/ui/Estados'
import { botao } from '@/components/ui/estilos'
import { Confirmar } from '@/components/ui/Janela'
import { useDespesas, useSalvar } from '@/hooks/dados'
import { useSessao } from '@/hooks/useSessao'
import { useTitulo } from '@/hooks/useTitulo'
import { somar } from '@/lib/analise'
import { vestir } from '@/lib/azulejo'
import { dataLonga, moeda, porcento } from '@/lib/formato'
import { despesasService } from '@/services/portal'
import NaoEncontrada from '@/views/NaoEncontrada'

export default function Despesa() {
  const id = Number(useParams().id)
  const navegar = useNavigate()
  const { usuario } = useSessao()
  const { data: despesas, error, refetch } = useDespesas()
  const despesa = despesas?.find((d) => d.id === id)
  const [excluindo, setExcluindo] = useState(false)
  const excluir = useSalvar(despesasService.excluir, 'Despesa excluída.')
  useTitulo(despesa?.descricao)

  if (error && !despesas) return <Falha erro={error} tentar={refetch} />
  if (!despesas) return <div className="faixa py-10"><CarregandoLista linhas={4} /></div>
  if (!despesa) return <NaoEncontrada />

  const doOrgao = despesas.filter((d) => d.orgao_id === despesa.orgao_id)
  const parecidas = despesas.filter((d) => d.descricao === despesa.descricao)

  const compartilhar = async () => {
    const dados = { title: despesa.descricao, url: window.location.href }
    try {
      if (navigator.share) await navigator.share(dados)
      else {
        await navigator.clipboard.writeText(dados.url)
        toast.success('Link copiado.')
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) toast.error('Não foi possível compartilhar. Copie o endereço do navegador.')
    }
  }

  return (
    <article style={vestir(despesa.orgao)}>
      <header className="bg-(--cor) text-(--cor-t)">
        <div className="faixa flex items-stretch justify-between gap-8">
          <div className="py-6 lg:py-10">
            <Link to="/despesas" className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-controle px-1 font-semibold underline-offset-4 hover:underline focus-visible:outline-current">
              <ArrowLeftIcon aria-hidden weight="bold" className="size-4" />Despesas
            </Link>
            <h1 className="mt-2 max-w-2xl text-3xl sm:text-4xl">{despesa.descricao}</h1>
            <p className="numeros mt-3 font-display text-[clamp(2.5rem,1.5rem+4.5vw,4.5rem)] leading-none font-bold tracking-[-0.02em]">{moeda(Number(despesa.valor))}</p>
          </div>
          <Azulejo de={despesa.orgao} className="-mr-8 hidden h-auto w-64 self-end md:block" />
        </div>
      </header>

      <div className="faixa mt-10 grid gap-x-16 gap-y-14 lg:grid-cols-2">
        <div className="space-y-14">
          <dl className="grid gap-5 sm:grid-cols-[9rem_1fr] sm:gap-y-6 [&_dt]:text-tinta-media">
            <dt>Quem gastou</dt>
            <dd className="-mt-4 sm:mt-0">
              <Link to={`/orgaos/${despesa.orgao_id}`} className="text-lg font-semibold underline decoration-rejunte-forte underline-offset-4 hover:decoration-2">{despesa.orgao.name}</Link>
              <p className="mt-1 text-tinta-media">Este gasto é {porcento(Number(despesa.valor) / somar(doOrgao))} do total do órgão.</p>
            </dd>
            <dt>Quem recebeu</dt>
            <dd className="-mt-4 sm:mt-0">
              <Link to={`/fornecedores/${despesa.fornecedor_id}`} className="text-lg font-semibold underline decoration-rejunte-forte underline-offset-4 hover:decoration-2">{despesa.fornecedor.name}</Link>
              <p className="numeros mt-1 text-tinta-media">{despesa.fornecedor.document}</p>
            </dd>
            <dt>Data da despesa</dt>
            <dd className="-mt-4 text-lg sm:mt-0"><time dateTime={despesa.data_despesa}>{dataLonga(despesa.data_despesa)}</time></dd>
            <dt>Registro</dt>
            <dd className="-mt-4 sm:mt-0">
              <p className="numeros text-lg">nº {despesa.id}</p>
              <p className="mt-1 text-tinta-media">Incluída no portal em <time dateTime={despesa.created_at}>{dataLonga(despesa.created_at)}</time>.</p>
            </dd>
          </dl>

          <div className="flex flex-wrap gap-3">
            <Botao variante="contorno" onPress={compartilhar}><ShareNetworkIcon aria-hidden className="size-5" />Compartilhar</Botao>
            {usuario && (
              <>
                <Link to={`/despesas/${id}/editar`} className={botao('contorno')}><PencilSimpleIcon aria-hidden className="size-5" />Editar</Link>
                <Botao variante="texto" onPress={() => setExcluindo(true)} className="text-perigo"><TrashIcon aria-hidden className="size-5" />Excluir</Botao>
              </>
            )}
          </div>

          {parecidas.length > 2 && (
            <section aria-labelledby="t-comparacao">
              <h2 id="t-comparacao" className="mb-3 text-2xl">Comparada com gastos parecidos</h2>
              <Comparacao key={id} despesa={despesa} parecidas={parecidas} />
            </section>
          )}
        </div>

        <section aria-labelledby="t-comprovante">
          <h2 id="t-comprovante" className="mb-4 text-2xl">Comprovante</h2>
          <Comprovante key={id} despesa={despesa} />
        </section>
      </div>

      <Confirmar
        aberta={excluindo}
        aoFechar={() => setExcluindo(false)}
        titulo="Excluir esta despesa?"
        texto={`“${despesa.descricao}”, de ${moeda(Number(despesa.valor))}, e o comprovante anexado serão apagados. Não dá para desfazer.`}
        acao="Excluir despesa"
        pendente={excluir.isPending}
        aoConfirmar={() => excluir.mutate(id, { onSuccess: () => navegar('/despesas', { replace: true }), onSettled: () => setExcluindo(false) })}
      />
    </article>
  )
}
