import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Na primeira visita, cada tela é carregada e compilada na hora: no GitHub Actions, isso passa do 1 s padrão.
configure({ asyncUtilTimeout: 5000 })

// O jsdom não implementa estas três, e a interface depende delas.
vi.stubGlobal('matchMedia', (consulta: string) => ({
  matches: consulta.includes('reduced-motion'),
  media: consulta,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
  addListener: () => undefined,
  removeListener: () => undefined,
}))
vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
vi.stubGlobal('scrollTo', () => undefined)

afterEach(() => {
  cleanup()
  localStorage.clear()
})
