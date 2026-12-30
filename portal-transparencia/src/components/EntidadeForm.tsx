import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Botao } from '@/components/ui/Botao'
import { CampoTexto } from '@/components/ui/Campos'
import { Janela } from '@/components/ui/Janela'
import { useSalvar } from '@/hooks/dados'
import { documentoValido, formatarDocumento } from '@/lib/documento'
import { ENTIDADES } from '@/lib/entidades'
import { fornecedoresService, orgaosService } from '@/services/portal'
import type { Fornecedor, Orgao, TipoEntidade } from '@/types/api.types'

const esquemas = {
  orgao: z.object({ name: z.string().trim().min(1, 'Informe o nome do órgão.').max(255, 'Use até 255 caracteres.'), document: z.string() }),
  fornecedor: z.object({
    name: z.string().trim().min(1, 'Informe o nome do fornecedor.').max(255, 'Use até 255 caracteres.'),
    document: z.string().refine(documentoValido, 'Confira o número: este CPF ou CNPJ não é válido.'),
  }),
}

interface Props {
  tipo: TipoEntidade
  atual?: Orgao | Fornecedor
  aberta: boolean
  aoFechar: () => void
}

export function EntidadeForm({ aberta, ...props }: Props) {
  const { um, novo } = ENTIDADES[props.tipo]
  return (
    <Janela aberta={aberta} aoFechar={props.aoFechar} titulo={props.atual ? `Editar ${um}` : novo}>
      <Formulario {...props} />
    </Janela>
  )
}

function Formulario({ tipo, atual, aoFechar }: Omit<Props, 'aberta'>) {
  const salvar = useSalvar(
    (dados: { name: string; document: string }): Promise<Orgao> => {
      if (tipo === 'fornecedor') return atual ? fornecedoresService.editar(atual.id, dados) : fornecedoresService.criar(dados)
      const { name } = dados
      return atual ? orgaosService.editar(atual.id, { name }) : orgaosService.criar({ name })
    },
    atual ? 'Alterações salvas.' : `${tipo === 'orgao' ? 'Órgão' : 'Fornecedor'} cadastrado.`,
  )
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(esquemas[tipo]),
    defaultValues: { name: atual?.name ?? '', document: atual && 'document' in atual ? atual.document : '' },
  })

  return (
    <form onSubmit={handleSubmit((dados) => salvar.mutate(dados, { onSuccess: aoFechar }))} noValidate className="flex flex-col gap-5">
      <Controller control={control} name="name" render={({ field, fieldState }) => (
        <CampoTexto rotulo="Nome" autoFocus {...field} erro={fieldState.error?.message} />
      )} />
      {tipo === 'fornecedor' && (
        <Controller control={control} name="document" render={({ field, fieldState }) => (
          <CampoTexto
            rotulo="CPF ou CNPJ" ajuda="Aceita também o CNPJ novo, com letras." autoComplete="off"
            {...field} onChange={(v) => field.onChange(formatarDocumento(v))} erro={fieldState.error?.message}
          />
        )} />
      )}
      <Botao type="submit" isPending={salvar.isPending} className="mt-2">{atual ? 'Salvar alterações' : 'Cadastrar'}</Botao>
    </form>
  )
}
