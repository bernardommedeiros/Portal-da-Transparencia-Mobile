import { XIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { Button, Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { Botao } from './Botao'

interface Props {
  aberta: boolean
  aoFechar: () => void
  titulo: string
  children: ReactNode
  alerta?: boolean
}

/** No celular sobe do rodapé, perto do polegar; em telas maiores fica no centro. */
export function Janela({ aberta, aoFechar, titulo, children, alerta }: Props) {
  return (
    <ModalOverlay
      isOpen={aberta}
      onOpenChange={(v) => { if (!v) aoFechar() }}
      isDismissable={!alerta}
      className="fixed inset-0 z-50 flex h-(--visual-viewport-height) items-end justify-center bg-[rgb(5_18_16/0.6)] transition-opacity duration-200 entering:opacity-0 exiting:opacity-0 sm:items-center sm:p-6"
    >
      <Modal className="max-h-[92%] w-full overflow-auto rounded-t-2xl bg-esmalte pb-[env(safe-area-inset-bottom)] transition duration-300 ease-saida entering:translate-y-full exiting:translate-y-full sm:max-w-md sm:rounded-2xl sm:entering:translate-y-4 sm:exiting:translate-y-4">
        <Dialog role={alerta ? 'alertdialog' : 'dialog'} className="p-5 outline-none sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <Heading slot="title" className="pt-2 text-xl">{titulo}</Heading>
            {!alerta && (
              <Button aria-label="Fechar" onPress={aoFechar} className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-controle hover:bg-lavado">
                <XIcon aria-hidden weight="bold" className="size-5" />
              </Button>
            )}
          </div>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

interface ConfirmarProps extends Omit<Props, 'children' | 'alerta'> {
  texto: string
  acao: string
  aoConfirmar: () => void
  pendente: boolean
}

export function Confirmar({ texto, acao, aoConfirmar, pendente, ...props }: ConfirmarProps) {
  return (
    <Janela {...props} alerta>
      <p className="text-tinta-media">{texto}</p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Botao variante="contorno" onPress={props.aoFechar} autoFocus>Cancelar</Botao>
        <Botao variante="perigo" onPress={aoConfirmar} isPending={pendente}>{acao}</Botao>
      </div>
    </Janela>
  )
}
