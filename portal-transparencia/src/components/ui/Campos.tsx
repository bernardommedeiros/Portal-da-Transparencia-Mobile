import { CaretDownIcon, CheckIcon, WarningCircleIcon } from '@phosphor-icons/react'
import type { ReactNode, Ref } from 'react'
import {
  Button, ComboBox, FieldError, Group, Input, Label, ListBox, ListBoxItem, NumberField, Popover, Select, SelectValue,
  Text, TextField, type TextFieldProps,
} from 'react-aria-components'
import { cn } from '@/lib/utils'
import { caixaCampo } from './estilos'

interface Base {
  rotulo: string
  erro?: string
  ajuda?: string
  className?: string
}

const rotuloCls = 'text-sm font-semibold'

function Rodape({ erro, ajuda }: Pick<Base, 'erro' | 'ajuda'>) {
  return (
    <>
      {ajuda && !erro && <Text slot="description" className="text-sm text-tinta-media">{ajuda}</Text>}
      <FieldError className="flex items-start gap-1.5 text-sm font-medium text-perigo">
        <WarningCircleIcon aria-hidden weight="fill" className="mt-0.5 size-4 shrink-0" />
        <span>{erro}</span>
      </FieldError>
    </>
  )
}

interface CampoTextoProps extends Base, Omit<TextFieldProps, 'className' | 'children'> {
  placeholder?: string
  ref?: Ref<HTMLInputElement>
}

export function CampoTexto({ rotulo, erro, ajuda, className, placeholder, ref, ...props }: CampoTextoProps) {
  return (
    <TextField {...props} isInvalid={!!erro} validationBehavior="aria" className={cn('flex flex-col gap-1.5', className)}>
      <Label className={rotuloCls}>{rotulo}</Label>
      <Input ref={ref} placeholder={placeholder} className={caixaCampo} />
      <Rodape erro={erro} ajuda={ajuda} />
    </TextField>
  )
}

interface CampoDataProps extends Base {
  /** No formato "2026-03-01"; vazio quando falta alguma parte. */
  valor: string
  aoMudar: (valor: string) => void
  aoSair?: () => void
  minimo?: string
  maximo?: string
  ref?: Ref<HTMLInputElement>
}

/** Usa o calendário do próprio aparelho, que no celular é o que a pessoa já conhece. */
export function CampoData({ rotulo, erro, ajuda, className, valor, aoMudar, aoSair, minimo, maximo, ref }: CampoDataProps) {
  return (
    <TextField type="date" value={valor} onChange={aoMudar} onBlur={aoSair} isInvalid={!!erro} validationBehavior="aria" className={cn('flex flex-col gap-1.5', className)}>
      <Label className={rotuloCls}>{rotulo}</Label>
      <Input ref={ref} min={minimo} max={maximo} className={cn(caixaCampo, 'numeros sm:max-w-60')} />
      <Rodape erro={erro} ajuda={ajuda} />
    </TextField>
  )
}

interface CampoMoedaProps extends Base {
  /** null quando vazio. */
  valor: number | null
  aoMudar: (valor: number | null) => void
  aoSair?: () => void
  /**
   * Guarda a linha do erro mesmo sem erro. O valor só é lido quando a pessoa sai do campo, e sair costuma ser
   * apertar o botão de enviar: se o erro sumisse da página nessa hora, o botão andaria e o clique se perderia.
   */
  guardarLinhaDoErro?: boolean
  placeholder?: string
  ref?: Ref<HTMLInputElement>
}

export function CampoMoeda({ rotulo, erro, ajuda, className, valor, aoMudar, aoSair, guardarLinhaDoErro, placeholder = 'R$ 0,00', ref }: CampoMoedaProps) {
  return (
    <NumberField
      value={valor ?? NaN}
      onChange={(v) => aoMudar(Number.isNaN(v) ? null : v)}
      onBlur={aoSair}
      minValue={0}
      formatOptions={{ style: 'currency', currency: 'BRL' }}
      isInvalid={!!erro}
      validationBehavior="aria"
      className={cn('flex flex-col gap-1.5', className)}
    >
      <Label className={rotuloCls}>{rotulo}</Label>
      <Input ref={ref} placeholder={placeholder} className={cn(caixaCampo, 'numeros', guardarLinhaDoErro && 'sm:max-w-60')} />
      {guardarLinhaDoErro ? <div className="min-h-5"><Rodape erro={erro} ajuda={ajuda} /></div> : <Rodape erro={erro} ajuda={ajuda} />}
    </NumberField>
  )
}

export interface Opcao {
  id: string | number
  nome: string
  detalhe?: string
  marca?: ReactNode
}

function Opcoes({ itens }: { itens?: readonly Opcao[] }) {
  return (
    <ListBox
      items={itens}
      className="max-h-80 overflow-auto p-1.5 outline-none"
      renderEmptyState={() => <p className="p-3 text-tinta-media">Nada encontrado com esse nome.</p>}
    >
      {(o: Opcao) => (
        <ListBoxItem
          id={o.id}
          textValue={o.nome}
          className="group flex min-h-11 items-center gap-3 rounded-md px-2.5 py-1.5 outline-none focus:bg-lavado selected:font-semibold"
        >
          {o.marca}
          <span className="min-w-0 flex-1">
            <span className="block">{o.nome}</span>
            {o.detalhe && <span className="numeros block text-sm font-normal text-tinta-media">{o.detalhe}</span>}
          </span>
          <CheckIcon aria-hidden weight="bold" className="invisible size-4 shrink-0 group-selected:visible" />
        </ListBoxItem>
      )}
    </ListBox>
  )
}

const popoverCls =
  'min-w-(--trigger-width) max-w-[calc(100vw-2rem)] rounded-painel bg-esmalte shadow-[0_12px_32px_-8px_rgb(5_25_22/0.35)] ' +
  'transition duration-150 ease-saida entering:-translate-y-1 entering:opacity-0 exiting:opacity-0 dark:border dark:border-rejunte'

interface EscolhaProps extends Base {
  opcoes: readonly Opcao[]
  valor: string | number | null
  aoMudar: (valor: string | number) => void
  placeholder?: string
}

export function Escolha({ rotulo, erro, ajuda, className, opcoes, valor, aoMudar, placeholder }: EscolhaProps) {
  return (
    <Select
      selectedKey={valor}
      onSelectionChange={(k) => { if (k !== null) aoMudar(k) }}
      placeholder={placeholder}
      className={cn('flex min-w-0 flex-col gap-1.5', className)}
    >
      <Label className={rotuloCls}>{rotulo}</Label>
      <Button className={cn(caixaCampo, 'flex items-center justify-between gap-2 text-left')}>
        <SelectValue className="min-w-0 truncate">
          {({ selectedText, defaultChildren }) => selectedText || defaultChildren}
        </SelectValue>
        <CaretDownIcon aria-hidden weight="bold" className="size-4 shrink-0" />
      </Button>
      <Rodape erro={erro} ajuda={ajuda} />
      <Popover className={popoverCls}><Opcoes itens={opcoes} /></Popover>
    </Select>
  )
}

interface BuscaOpcaoProps extends EscolhaProps {
  aoSair?: () => void
  ref?: Ref<HTMLInputElement>
}

/** Escolha com digitação, para listas que podem crescer muito. */
export function BuscaOpcao({ rotulo, erro, ajuda, className, opcoes, valor, aoMudar, aoSair, placeholder, ref }: BuscaOpcaoProps) {
  return (
    <ComboBox
      defaultItems={opcoes}
      selectedKey={valor}
      onSelectionChange={(k) => { if (k !== null) aoMudar(k) }}
      onBlur={aoSair}
      menuTrigger="focus"
      allowsEmptyCollection
      isInvalid={!!erro}
      validationBehavior="aria"
      className={cn('flex flex-col gap-1.5', className)}
    >
      <Label className={rotuloCls}>{rotulo}</Label>
      <Group className="relative">
        <Input ref={ref} placeholder={placeholder} className={cn(caixaCampo, 'pr-11')} />
        <Button className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-controle">
          <CaretDownIcon aria-hidden weight="bold" className="size-4" />
        </Button>
      </Group>
      <Rodape erro={erro} ajuda={ajuda} />
      <Popover className={popoverCls}><Opcoes /></Popover>
    </ComboBox>
  )
}
