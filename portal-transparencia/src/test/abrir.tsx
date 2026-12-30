import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '@/App'
import { token } from '@/services/api'

/** Abre o app inteiro numa rota, como visitante ou já com login. */
export function abrir(rota: string, { logado = false } = {}) {
  if (logado) token.gravar('valido')
  render(<MemoryRouter initialEntries={[rota]}><App /></MemoryRouter>)
  return userEvent.setup()
}
