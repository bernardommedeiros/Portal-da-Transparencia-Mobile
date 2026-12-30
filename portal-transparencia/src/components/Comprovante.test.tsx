import { Camera } from '@capacitor/camera'
import { Capacitor } from '@capacitor/core'
import { screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi, type MockInstance } from 'vitest'
import { comprovanteService } from '@/services/portal'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

vi.mock('@capacitor/camera', async (original) => ({
  ...(await original<typeof import('@capacitor/camera')>()),
  Camera: { getPhoto: vi.fn() },
}))

let enviar: MockInstance<typeof comprovanteService.enviar>

beforeEach(() => {
  usarApiFalsa([novaDespesa(3)])
  vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true)
  enviar = vi.spyOn(comprovanteService, 'enviar').mockResolvedValue()
})
afterEach(() => vi.restoreAllMocks())

async function tirarFoto() {
  const pessoa = abrir('/despesas/3', { logado: true })
  await pessoa.click(await screen.findByRole('button', { name: 'Tirar foto' }))
}

it('envia a foto da câmera como JPG', async () => {
  vi.mocked(Camera.getPhoto).mockResolvedValue({ webPath: 'https://localhost/_capacitor_file_/foto.jpg', format: 'jpeg', saved: false })
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('foto'))
  await tirarFoto()
  expect(await screen.findByText('Comprovante anexado.')).toBeVisible()
  const [id, arquivo] = enviar.mock.calls[0]
  expect(id).toBe(3)
  expect(arquivo).toMatchObject({ name: 'comprovante-3.jpg', type: 'image/jpeg' })
  expect(arquivo.size).toBeGreaterThan(0)
})

it('não avisa erro nem envia nada quando a pessoa desiste da foto', async () => {
  vi.mocked(Camera.getPhoto).mockRejectedValue(new Error('User cancelled photos app'))
  await tirarFoto()
  await waitFor(() => expect(Camera.getPhoto).toHaveBeenCalled())
  await new Promise((r) => setTimeout(r, 50))
  expect(enviar).not.toHaveBeenCalled()
  expect(screen.queryByText(/Não conseguimos abrir a câmera/)).toBeNull()
})

it('avisa quando a câmera não abre', async () => {
  vi.mocked(Camera.getPhoto).mockRejectedValue(new Error('Unable to resolve camera activity'))
  await tirarFoto()
  expect(await screen.findByText(/Não conseguimos abrir a câmera/)).toBeVisible()
  expect(enviar).not.toHaveBeenCalled()
})
