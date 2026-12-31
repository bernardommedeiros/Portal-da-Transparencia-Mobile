import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { FileViewer } from '@capacitor/file-viewer'
import { Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { act, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { comprovanteService } from '@/services/portal'
import { abrir } from '@/test/abrir'
import { novaDespesa, peloContrato, usarApiFalsa } from '@/test/apiFalsa'

vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(), minimizeApp: vi.fn() } }))
vi.mock('@capacitor/file-viewer', () => ({ FileViewer: { openDocumentFromLocalPath: vi.fn() } }))
vi.mock('@capacitor/filesystem', () => ({ Filesystem: { writeFile: vi.fn() }, Directory: { Cache: 'CACHE' } }))
// O elemento do NumberFlow depende de APIs do navegador que o jsdom não tem.
vi.mock('@number-flow/react', () => ({ default: ({ value }: { value: number }) => <span>{value}</span> }))
vi.mock('@capacitor/share', () => ({ Share: { share: vi.fn() } }))

let voltar: (evento: { canGoBack: boolean }) => void

beforeEach(() => {
  usarApiFalsa([novaDespesa(1, { comprovante_path: 'a.pdf', comprovante_mime: 'application/pdf' })])
  vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true)
  vi.spyOn(comprovanteService, 'baixar').mockResolvedValue(new Blob(['pdf']))
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }))
  vi.mocked(App.addListener).mockImplementation(((_: string, f: typeof voltar) => {
    voltar = f
    return Promise.resolve({ remove: () => Promise.resolve() })
  }) as never)
})
afterEach(() => { vi.restoreAllMocks(); vi.clearAllMocks() })

it('abre o PDF no leitor do aparelho', async () => {
  vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: 'file:///cache/comprovante-1.pdf' })
  const pessoa = abrir('/despesas/1')
  await pessoa.click(await screen.findByRole('button', { name: 'Abrir PDF' }))
  await waitFor(() => expect(FileViewer.openDocumentFromLocalPath).toHaveBeenCalledWith({ path: 'file:///cache/comprovante-1.pdf' }))
  expect(Filesystem.writeFile).toHaveBeenCalledWith({ path: 'comprovante-1.pdf', data: btoa('pdf'), directory: 'CACHE' })
  expect(document.querySelector('iframe')).toBeNull()
  expect(screen.queryByText('Abrir em outra aba')).toBeNull()
})

it('avisa quando nenhum aplicativo abre o arquivo', async () => {
  vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: 'file:///x.pdf' })
  vi.mocked(FileViewer.openDocumentFromLocalPath).mockRejectedValue(new Error('There is no app to open this document.'))
  const pessoa = abrir('/despesas/1')
  await pessoa.click(await screen.findByRole('button', { name: 'Abrir PDF' }))
  expect(await screen.findByText(/Não conseguimos abrir o arquivo/)).toBeVisible()
})

it('compartilha o endereço público, e desistir não vira erro', async () => {
  vi.mocked(Share.share).mockRejectedValue(new Error('Share canceled'))
  const pessoa = abrir('/despesas/1')
  await pessoa.click(await screen.findByRole('button', { name: 'Compartilhar' }))
  expect(Share.share).toHaveBeenCalledWith({ title: 'Medicamentos', url: expect.stringMatching(/^https:\/\/portal-da-transparencia-mobile\.vercel\.app\//) })
  expect(screen.queryByText(/Não foi possível compartilhar/)).toBeNull()
})

it('usa o botão voltar para fechar a janela, voltar de tela e só então sair', async () => {
  const historico = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
  const pessoa = abrir('/despesas/1', { logado: true })
  await pessoa.click(await screen.findByRole('button', { name: 'Excluir' }))
  expect(await screen.findByRole('alertdialog')).toBeVisible()
  act(() => voltar({ canGoBack: true }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(historico).not.toHaveBeenCalled()

  voltar({ canGoBack: true })
  expect(historico).toHaveBeenCalledOnce()
  expect(App.minimizeApp).not.toHaveBeenCalled()
  voltar({ canGoBack: false })
  expect(App.minimizeApp).toHaveBeenCalledOnce()
})

it.each([
  ['do topo', '/despesas', 'Perguntar ao portal'],
  ['do início', '/', 'Quanto foi gasto com merenda?'],
])('usa o botão voltar para fechar a conversa e devolve o foco ao botão %s', async (_, rota, nome) => {
  usarApiFalsa([novaDespesa(1)], peloContrato)
  const historico = vi.spyOn(window.history, 'back').mockImplementation(() => undefined)
  const pessoa = abrir(rota)
  const botao = await screen.findByRole('button', { name: nome })
  await pessoa.click(botao)
  expect(await screen.findByRole('dialog', { name: 'Pergunte ao portal' })).toBeVisible()
  act(() => voltar({ canGoBack: true }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  await waitFor(() => expect(botao).toHaveFocus())
  expect(historico).not.toHaveBeenCalled()
})

it('entrega a planilha pela folha de compartilhar', async () => {
  vi.mocked(Filesystem.writeFile).mockResolvedValue({ uri: 'file:///cache/despesas.csv' })
  const pessoa = abrir('/despesas')
  await pessoa.click(await screen.findByRole('button', { name: 'Baixar planilha' }))
  await waitFor(() => expect(Share.share).toHaveBeenCalledWith({ title: expect.stringMatching(/^despesas-.*\.csv$/), files: ['file:///cache/despesas.csv'] }))
})
