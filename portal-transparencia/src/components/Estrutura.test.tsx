import { act, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { abrir } from '@/test/abrir'
import { usarApiFalsa } from '@/test/apiFalsa'

const matchMediaOriginal = window.matchMedia

beforeEach(() => {
  document.documentElement.classList.remove('dark')
  usarApiFalsa([])
})

afterEach(() => {
  document.documentElement.classList.remove('dark')
  vi.stubGlobal('matchMedia', matchMediaOriginal)
})

function simularEsquemaDeCor(escuroInicial: boolean) {
  let escuro = escuroInicial
  const ouvintes = new Set<(evento: MediaQueryListEvent) => void>()
  vi.stubGlobal('matchMedia', (consulta: string) => ({
    get matches() {
      if (consulta.includes('prefers-color-scheme: dark')) return escuro
      return consulta.includes('reduced-motion')
    },
    media: consulta,
    addEventListener: (_tipo: string, ouvinte: (evento: MediaQueryListEvent) => void) => {
      if (consulta.includes('prefers-color-scheme: dark')) ouvintes.add(ouvinte)
    },
    removeEventListener: (_tipo: string, ouvinte: (evento: MediaQueryListEvent) => void) => {
      ouvintes.delete(ouvinte)
    },
    addListener: () => undefined,
    removeListener: () => undefined,
  }))
  return {
    mudarPara(proximoEscuro: boolean) {
      escuro = proximoEscuro
      act(() => {
        ouvintes.forEach((ouvinte) => ouvinte({ matches: proximoEscuro, media: '(prefers-color-scheme: dark)' } as MediaQueryListEvent))
      })
    },
  }
}

it('permite escolher entre Sistema, Claro e Escuro no menu de conta e aparência', async () => {
  const pessoa = abrir('/')
  await pessoa.click(screen.getByRole('button', { name: /Conta e aparência/ }))

  const sistema = screen.getByRole('radio', { name: 'Sistema' })
  const claro = screen.getByRole('radio', { name: 'Claro' })
  const escuro = screen.getByRole('radio', { name: 'Escuro' })

  expect(sistema).toHaveAttribute('aria-checked', 'true')

  await pessoa.click(escuro)
  expect(document.documentElement).toHaveClass('dark')
  expect(localStorage.getItem('tema')).toBe('escuro')

  await pessoa.click(claro)
  expect(document.documentElement).not.toHaveClass('dark')
  expect(localStorage.getItem('tema')).toBe('claro')

  await pessoa.click(sistema)
  expect(localStorage.getItem('tema')).toBeNull()
})

it('acompanha a mudança do sistema apenas quando o tema está em Sistema', async () => {
  const sistema = simularEsquemaDeCor(false)
  const pessoa = abrir('/')
  expect(document.documentElement).not.toHaveClass('dark')

  sistema.mudarPara(true)
  expect(document.documentElement).toHaveClass('dark')

  await pessoa.click(screen.getByRole('button', { name: /Conta e aparência/ }))
  await pessoa.click(screen.getByRole('radio', { name: 'Claro' }))
  expect(document.documentElement).not.toHaveClass('dark')

  sistema.mudarPara(false)
  sistema.mudarPara(true)
  expect(document.documentElement).not.toHaveClass('dark')

  await pessoa.click(screen.getByRole('radio', { name: 'Sistema' }))
  expect(document.documentElement).toHaveClass('dark')
})

it('explica o endereço que não existe e leva o foco ao conteúdo ao sair dele', async () => {
  const pessoa = abrir('/nao-existe')
  expect(await screen.findByText('Esta página não existe')).toBeVisible()
  await pessoa.click(screen.getByRole('link', { name: 'Portal da Transparência' }))
  expect(screen.getByRole('main')).toHaveFocus()
})

it('mostra o crédito com link para o GitHub e os repositórios no rodapé', () => {
  abrir('/')
  const rodape = within(screen.getByRole('contentinfo'))
  expect(rodape.getByText(/Desenvolvido por/)).toBeVisible()
  expect(rodape.getByRole('link', { name: 'Bernardo Medeiros' })).toHaveAttribute('href', 'https://github.com/bernardommedeiros')
  expect(rodape.getByRole('link', { name: 'Repositório do app' })).toHaveAttribute('href', 'https://github.com/bernardommedeiros/Portal-da-Transparencia-Mobile')
  expect(rodape.getByRole('link', { name: 'Repositório da API' })).toHaveAttribute('href', 'https://github.com/bernardommedeiros/Portal-da-Transparencia-API')
})
