import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { LimiteDeErro } from '@/components/LimiteDeErro'

afterEach(() => vi.restoreAllMocks())

function Quebrada(): never {
  throw new Error('defeito de teste')
}

it('mostra uma saída no lugar da tela em branco e se recupera ao mudar de endereço', () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const { rerender } = render(<LimiteDeErro endereco="/a"><Quebrada /></LimiteDeErro>)
  expect(screen.getByText('Não conseguimos abrir esta tela')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Recarregar' })).toBeVisible()

  rerender(<LimiteDeErro endereco="/b"><p>Outra tela</p></LimiteDeErro>)
  expect(screen.getByText('Outra tela')).toBeVisible()
})
