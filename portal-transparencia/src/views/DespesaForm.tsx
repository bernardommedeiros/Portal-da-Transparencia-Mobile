import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from '@/lib/zod'
import { Azulejo } from '@/components/Azulejo'
import { Botao } from '@/components/ui/Botao'
import { BuscaOpcao, CampoData, CampoMoeda, CampoTexto } from '@/components/ui/Campos'
import { CarregandoLista, Falha } from '@/components/ui/Estados'
import { botao } from '@/components/ui/estilos'
import { useDespesas, useFornecedores, useOrgaos, useSalvar } from '@/hooks/dados'
import { useGuardarRascunho, useRascunho } from '@/hooks/useRascunho'
import { useTitulo } from '@/hooks/useTitulo'
import { chaveDia } from '@/lib/formato'
import { despesasService } from '@/services/portal'
import type { Despesa, DespesaPayload, Fornecedor, Orgao } from '@/types/api.types'
import NaoEncontrada from '@/views/NaoEncontrada'

/** Um ano digitado pela metade, como 0026, também é uma data válida para o navegador. */
const PRIMEIRO_DIA = '1900-01-01'

const esquema = z.object({
  descricao: z.string().trim().min(1, 'Descreva o que foi comprado ou contratado.').max(255, 'Use até 255 caracteres.'),
  orgao_id: z.number('Escolha o órgão que fez o gasto.'),
  fornecedor_id: z.number('Escolha quem recebeu o pagamento.'),
  valor: z.number('Informe o valor pago.').positive('O valor precisa ser maior que zero.').max(9_999_999_999_999.99, 'O valor é alto demais.'),
  data_despesa: z.string()
    .min(1, 'Informe o dia em que o gasto aconteceu.')
    .refine((dia) => !dia || dia >= PRIMEIRO_DIA, 'Confira o ano, com quatro dígitos.')
    .refine((dia) => dia <= chaveDia(new Date()), 'A data não pode ser futura.'),
})

type Campos = z.infer<typeof esquema>

export default function DespesaForm() {
  const { id } = useParams()
  const titulo = id ? 'Editar despesa' : 'Registrar despesa'
  useTitulo(titulo)
  const despesas = useDespesas()
  const orgaos = useOrgaos()
  const fornecedores = useFornecedores()

  const falhou = [despesas, orgaos, fornecedores].find((q) => q.error && !q.data)
  if (falhou) return <Falha erro={falhou.error} tentar={falhou.refetch} />
  if (!despesas.data || !orgaos.data || !fornecedores.data) return <div className="faixa py-10"><CarregandoLista linhas={4} /></div>

  const despesa = id ? despesas.data.find((d) => d.id === Number(id)) : undefined
  if (id && !despesa) return <NaoEncontrada />

  return (
    <div className="faixa py-8 lg:py-12">
      <div className="max-w-xl">
        <h1 className="text-4xl">{titulo}</h1>
        <p className="mt-3 text-tinta-media">
          {id ? 'As mudanças aparecem na hora para quem consulta o portal.' : 'Depois de registrar, você poderá anexar o comprovante.'}
        </p>
        <Formulario despesa={despesa} orgaos={orgaos.data} fornecedores={fornecedores.data} />
      </div>
    </div>
  )
}

interface Props {
  despesa?: Despesa
  orgaos: Orgao[]
  fornecedores: Fornecedor[]
}

function Formulario({ despesa, orgaos, fornecedores }: Props) {
  const navegar = useNavigate()
  const salvar = useSalvar(
    (dados: DespesaPayload) => (despesa ? despesasService.editar(despesa.id, dados) : despesasService.criar(dados)),
    despesa ? 'Alterações salvas.' : 'Despesa registrada.',
  )
  const rascunho = useRascunho<Campos>()
  const { control, handleSubmit, getValues } = useForm<Campos>({
    resolver: zodResolver(esquema),
    defaultValues: rascunho ?? {
      descricao: despesa?.descricao ?? '',
      orgao_id: despesa?.orgao_id,
      fornecedor_id: despesa?.fornecedor_id,
      valor: despesa ? Number(despesa.valor) : undefined,
      // Começa vazia: já vir com hoje faria um gasto antigo cair no mês errado sem ninguém notar.
      data_despesa: despesa?.data_despesa?.slice(0, 10) ?? '',
    },
  })
  useGuardarRascunho(getValues)

  const enviar = handleSubmit((dados) =>
    salvar.mutate({ ...dados, valor: dados.valor.toFixed(2) }, {
      onSuccess: ({ id }) => navegar(`/despesas/${id}`, { replace: true }),
    }))

  return (
    <form onSubmit={enviar} noValidate className="mt-8 flex flex-col gap-6">
      {rascunho && <p role="status" className="rounded-controle bg-lavado px-4 py-3">Sua sessão tinha terminado. Recuperamos o que você já havia preenchido.</p>}
      <Controller control={control} name="descricao" render={({ field, fieldState }) => (
        <CampoTexto rotulo="O que foi pago" ajuda="Escreva como um vizinho entenderia. Exemplo: Material de limpeza." {...field} erro={fieldState.error?.message} />
      )} />
      <Controller control={control} name="orgao_id" render={({ field: { value, onChange, onBlur, ref }, fieldState }) => (
        <BuscaOpcao
          rotulo="Quem gastou (órgão)" placeholder="Digite para buscar" ref={ref}
          opcoes={orgaos.map((o) => ({ id: o.id, nome: o.name, marca: <Azulejo de={o} className="size-7" /> }))}
          valor={value ?? null} aoMudar={onChange} aoSair={onBlur} erro={fieldState.error?.message}
        />
      )} />
      <Controller control={control} name="fornecedor_id" render={({ field: { value, onChange, onBlur, ref }, fieldState }) => (
        <BuscaOpcao
          rotulo="Quem recebeu (fornecedor)" placeholder="Digite para buscar" ref={ref}
          opcoes={fornecedores.map((f) => ({ id: f.id, nome: f.name, detalhe: f.document }))}
          valor={value ?? null} aoMudar={onChange} aoSair={onBlur} erro={fieldState.error?.message}
        />
      )} />
      <Controller control={control} name="data_despesa" render={({ field: { value, onChange, onBlur, ref }, fieldState }) => (
        <CampoData
          rotulo="Data da despesa" ajuda="O dia em que o gasto aconteceu, mesmo que já faça tempo." ref={ref}
          minimo={PRIMEIRO_DIA} maximo={chaveDia(new Date())}
          valor={value} aoMudar={onChange} aoSair={onBlur} erro={fieldState.error?.message}
        />
      )} />
      <Controller control={control} name="valor" render={({ field: { value, onChange, onBlur, ref }, fieldState }) => (
        <CampoMoeda
          rotulo="Valor" guardarLinhaDoErro ref={ref}
          valor={value ?? null} aoMudar={(v) => onChange(v ?? undefined)} aoSair={onBlur} erro={fieldState.error?.message}
        />
      )} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Link to={despesa ? `/despesas/${despesa.id}` : '/despesas'} className={botao('contorno')}>Cancelar</Link>
        <Botao type="submit" isPending={salvar.isPending}>{despesa ? 'Salvar alterações' : 'Registrar despesa'}</Botao>
      </div>
    </form>
  )
}
