import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { ArrowSquareOutIcon, CameraIcon, FileArrowUpIcon, TrashIcon } from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { DropZone, FileTrigger, type FileDropItem } from 'react-aria-components'
import { toast } from 'sonner'
import { Botao } from '@/components/ui/Botao'
import { Vulto } from '@/components/ui/Estados'
import { botao } from '@/components/ui/estilos'
import { Confirmar } from '@/components/ui/Janela'
import { useSalvar } from '@/hooks/dados'
import { useSessao } from '@/hooks/useSessao'
import { abrirNoAparelho, noAparelho } from '@/lib/aparelho'
import { mensagemDeErro } from '@/services/api'
import { comprovanteService } from '@/services/portal'
import type { Despesa } from '@/types/api.types'

const TIPOS = ['application/pdf', 'image/jpeg', 'image/png']
const LIMITE = 5 * 1024 * 1024

export function Comprovante({ despesa }: { despesa: Despesa }) {
  const { usuario } = useSessao()
  const [excluindo, setExcluindo] = useState(false)
  const excluir = useSalvar(comprovanteService.excluir, 'Comprovante excluído.')

  return (
    <div className="space-y-4">
      {despesa.comprovante_path
        ? <Visualizar despesa={despesa} />
        : !usuario && (
          <p className="rounded-painel border border-dashed border-rejunte-forte px-6 py-14 text-center text-tinta-media">
            Esta despesa ainda não tem comprovante anexado.
          </p>
        )}
      {usuario && <Enviar id={despesa.id} trocar={!!despesa.comprovante_path} />}
      {usuario && despesa.comprovante_path && (
        <Botao variante="texto" className="text-perigo" onPress={() => setExcluindo(true)}>
          <TrashIcon aria-hidden className="size-5" />Excluir comprovante
        </Botao>
      )}
      <Confirmar
        aberta={excluindo}
        aoFechar={() => setExcluindo(false)}
        titulo="Excluir o comprovante?"
        texto="O arquivo será apagado e a despesa voltará a aparecer como sem comprovante."
        acao="Excluir comprovante"
        pendente={excluir.isPending}
        aoConfirmar={() => excluir.mutate(despesa.id, { onSettled: () => setExcluindo(false) })}
      />
    </div>
  )
}

function Visualizar({ despesa }: { despesa: Despesa }) {
  const { data: arquivo, error, refetch } = useQuery({
    queryKey: ['comprovante', despesa.id, despesa.comprovante_path],
    queryFn: () => comprovanteService.baixar(despesa.id),
    staleTime: Infinity,
  })
  const url = useMemo(() => (arquivo ? URL.createObjectURL(arquivo) : undefined), [arquivo])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  if (error) {
    return (
      <div role="alert" className="space-y-3 rounded-painel bg-perigo-lavado p-5">
        <p className="font-medium text-perigo">{mensagemDeErro(error)}</p>
        <Botao variante="contorno" onPress={() => refetch()}>Tentar de novo</Botao>
      </div>
    )
  }
  if (!arquivo || !url) return <Vulto className="aspect-[4/5] w-full rounded-painel" />

  const pdf = despesa.comprovante_mime === 'application/pdf'
  const nativo = noAparelho()
  const abrir = async () => {
    try {
      await abrirNoAparelho(arquivo, `comprovante-${despesa.id}`, despesa.comprovante_mime ?? '')
    } catch {
      toast.error('Não conseguimos abrir o arquivo. Confira se o aparelho tem um aplicativo que abre este tipo de arquivo.')
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-painel border bg-lavado">
        {pdf && nativo ? <p className="px-6 py-14 text-center text-tinta-media">O comprovante é um PDF e abre no leitor do seu aparelho.</p>
          : pdf ? <iframe src={url} title={`Comprovante de ${despesa.descricao}`} className="h-[36rem] w-full" />
          : <img src={url} alt={`Comprovante de ${despesa.descricao}`} className="mx-auto max-h-[36rem] w-auto" />}
      </div>
      {nativo ? (
        <Botao variante="contorno" onPress={abrir}>
          <ArrowSquareOutIcon aria-hidden className="size-5" />{pdf ? 'Abrir PDF' : 'Abrir imagem'}
        </Botao>
      ) : (
        <a href={url} target="_blank" rel="noreferrer" className={botao('contorno')}>
          <ArrowSquareOutIcon aria-hidden className="size-5" />Abrir em outra aba
        </a>
      )}
    </>
  )
}

function Enviar({ id, trocar }: { id: number; trocar: boolean }) {
  const enviar = useSalvar((arquivo: File) => comprovanteService.enviar(id, arquivo), 'Comprovante anexado.')

  const receber = (arquivo?: File | null) => {
    if (!arquivo) return
    if (!TIPOS.includes(arquivo.type)) toast.error('Use um arquivo PDF, JPG ou PNG.')
    else if (arquivo.size > LIMITE) toast.error('O arquivo passa do limite de 5 MB. Tente uma versão menor.')
    else enviar.mutate(arquivo)
  }

  const fotografar = async () => {
    try {
      const foto = await Camera.getPhoto({ quality: 70, width: 1600, resultType: CameraResultType.Uri, source: CameraSource.Camera })
      if (!foto.webPath) return
      const blob = await (await fetch(foto.webPath)).blob()
      receber(new File([blob], `comprovante-${id}.jpg`, { type: 'image/jpeg' }))
    } catch (e) {
      if (!(e instanceof Error && /cancel/i.test(e.message))) toast.error('Não conseguimos abrir a câmera. Confira a permissão nos ajustes do aparelho.')
    }
  }

  return (
    <DropZone
      getDropOperation={(tipos) => (TIPOS.some((t) => tipos.has(t)) ? 'copy' : 'cancel')}
      onDrop={async (e) => {
        const item = e.items.find((i): i is FileDropItem => i.kind === 'file')
        receber(await item?.getFile())
      }}
      className="flex flex-col items-center gap-4 rounded-painel border-2 border-dashed border-rejunte-forte px-6 py-8 text-center transition-colors drop-target:border-tinta drop-target:bg-lavado"
    >
      <p>
        <span className="font-semibold">{trocar ? 'Trocar o comprovante' : 'Anexe a nota ou o recibo'}</span>
        <span className="mt-1 block text-sm text-tinta-media">PDF, JPG ou PNG, até 5 MB. No computador, você pode arrastar o arquivo até aqui.</span>
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <FileTrigger acceptedFileTypes={TIPOS} onSelect={(arquivos) => receber(arquivos?.[0])}>
          <Botao variante={trocar ? 'contorno' : 'principal'} isPending={enviar.isPending}>
            <FileArrowUpIcon aria-hidden className="size-5" />Escolher arquivo
          </Botao>
        </FileTrigger>
        {noAparelho() && (
          <Botao variante="contorno" onPress={fotografar} isDisabled={enviar.isPending}>
            <CameraIcon aria-hidden className="size-5" />Tirar foto
          </Botao>
        )}
      </div>
    </DropZone>
  )
}
