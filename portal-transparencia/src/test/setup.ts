import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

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
