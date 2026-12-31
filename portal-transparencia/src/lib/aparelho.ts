import { Capacitor } from '@capacitor/core'
import { FileViewer } from '@capacitor/file-viewer'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

/** O que muda quando o portal roda como app instalado, e não no navegador. */

export const noAparelho = () => Capacitor.isNativePlatform()

export const SITE = (import.meta.env.VITE_SITE_URL || 'https://portal-da-transparencia-mobile.vercel.app').replace(/\/$/, '')

/** No app instalado o endereço é `https://localhost`, que não abre em nenhum outro lugar. */
export const enderecoPublico = () =>
  noAparelho() ? SITE + window.location.pathname + window.location.search : window.location.href

/** Endereço de uma tela, para usar fora do app. Na demonstração, inclui o `/demo`. */
export const enderecoDe = (rota: string) =>
  (noAparelho() ? SITE : window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '')) + rota

/** Devolve false quando o aparelho não tem folha de compartilhamento e o link foi só copiado. */
export async function compartilhar(titulo: string): Promise<boolean> {
  const dados = { title: titulo, url: enderecoPublico() }
  if (noAparelho()) await Share.share(dados)
  else if (navigator.share) await navigator.share(dados)
  else {
    await navigator.clipboard.writeText(dados.url)
    return false
  }
  return true
}

/** Fechar a folha de compartilhamento sem escolher nada não é erro. */
export const desistiu = (erro: unknown) =>
  erro instanceof Error && (erro.name === 'AbortError' || /cancel/i.test(erro.message))

const paraBase64 = (arquivo: Blob) => new Promise<string>((pronto, falhou) => {
  const leitor = new FileReader()
  leitor.onload = () => pronto(String(leitor.result).split(',')[1])
  leitor.onerror = () => falhou(leitor.error)
  leitor.readAsDataURL(arquivo)
})

const EXTENSOES: Record<string, string> = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg' }

/** O WebView do Android não mostra PDF nem abre outra aba: o arquivo vai para o leitor do aparelho. */
export async function abrirNoAparelho(arquivo: Blob, nome: string, tipo: string) {
  const { uri } = await Filesystem.writeFile({
    path: `${nome}.${EXTENSOES[tipo] ?? 'jpg'}`, data: await paraBase64(arquivo), directory: Directory.Cache,
  })
  await FileViewer.openDocumentFromLocalPath({ path: uri })
}

/** No navegador, baixa. No app instalado não há downloads: a pessoa escolhe onde guardar ou para quem mandar. */
export async function salvarArquivo(arquivo: Blob, nome: string) {
  if (noAparelho()) {
    const { uri } = await Filesystem.writeFile({ path: nome, data: await paraBase64(arquivo), directory: Directory.Cache })
    await Share.share({ title: nome, files: [uri] })
    return
  }
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  link.click()
  // Alguns navegadores só leem o endereço depois do clique.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
