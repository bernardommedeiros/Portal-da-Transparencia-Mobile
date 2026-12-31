import { act, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

// O elemento do NumberFlow depende de APIs do navegador que o jsdom não tem.
vi.mock('@number-flow/react', () => ({ default: ({ value }: { value: number }) => <span>{value}</span> }))

let reduzirMovimento = true
vi.mock('motion/react', async (importOriginal) => {
  const mod = await importOriginal<typeof import('motion/react')>()
  return { ...mod, useReducedMotion: () => reduzirMovimento }
})

afterEach(() => {
  reduzirMovimento = true
})

it('divide o gasto por órgão e por fornecedor', async () => {
  usarApiFalsa([novaDespesa(1, { valor: '750.00' }), novaDespesa(2, { orgao_id: 2, valor: '250.00' })])
  const pessoa = abrir('/')
  const [painel] = await screen.findAllByRole('img', { name: /Painel de 100 azulejos/ })
  expect(painel).toHaveAccessibleName(/Secretaria de Saúde: 75; Secretaria de Educação: 25/)

  await pessoa.click(screen.getByRole('radio', { name: 'Quem recebeu' }))
  expect(painel).toHaveAccessibleName(/MedVida Ltda: 100/)
})

it('leva a busca para a lista de despesas', async () => {
  usarApiFalsa([novaDespesa(1)])
  abrir('/')
  const busca = await screen.findByRole('search')
  expect(within(busca).getByLabelText('O que você quer conferir?')).toBeVisible()
})

it('permite trocar o órgão em destaque pelo seletor, destaca na lista e reseta ao mudar a divisão', async () => {
  usarApiFalsa([
    novaDespesa(1, { orgao_id: 1, fornecedor_id: 1, valor: '750.00' }),
    novaDespesa(2, { orgao_id: 2, fornecedor_id: 2, valor: '250.00' }),
  ])
  const pessoa = abrir('/')
  const seletor = await screen.findByRole('button', { name: /Escolher órgão/ })
  expect(seletor).toHaveTextContent('Secretaria de Saúde')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/75/)

  await pessoa.click(seletor)
  await pessoa.click(await screen.findByRole('option', { name: /Secretaria de Educação/ }))
  expect(seletor).toHaveTextContent('Secretaria de Educação')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/25/)
  const divisao = within(seletor.closest('section')!.querySelector('ol')!)
  expect(divisao.getByRole('link', { name: /Secretaria de Educação/ })).toHaveClass('bg-lavado')

  // Hover sintético imediatamente após fechar o popover não deve sobrescrever a escolha.
  const linkSaude = divisao.getByRole('link', { name: /Secretaria de Saúde/ })
  fireEvent.pointerEnter(linkSaude.closest('li')!, { pointerType: 'mouse' })
  expect(seletor).toHaveTextContent('Secretaria de Educação')

  // Após movimento real do ponteiro, o hover volta a responder.
  fireEvent.pointerMove(window)
  fireEvent.pointerEnter(linkSaude.closest('li')!, { pointerType: 'mouse' })
  expect(seletor).toHaveTextContent('Secretaria de Saúde')
  fireEvent.pointerLeave(linkSaude.closest('ol')!)

  await pessoa.click(screen.getByRole('radio', { name: 'Quem recebeu' }))
  const seletorFornecedor = screen.getByRole('button', { name: /Escolher fornecedor/ })
  expect(seletorFornecedor).toHaveTextContent('MedVida Ltda')
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/75/)
})

it('avança automaticamente, respeita escolha manual, menu aberto, aba oculta e reduzir movimento', async () => {
  reduzirMovimento = false
  vi.useFakeTimers({ shouldAdvanceTime: true })

  try {
    usarApiFalsa([novaDespesa(1, { valor: '750.00' }), novaDespesa(2, { orgao_id: 2, valor: '250.00' })])
    const pessoa = abrir('/')
    const seletor = await screen.findByRole('button', { name: /Escolher órgão/ })
    expect(seletor).toHaveTextContent('Secretaria de Saúde')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/75/)

    act(() => { vi.advanceTimersByTime(12_000) })
    expect(seletor).toHaveTextContent('Secretaria de Educação')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/25/)

    act(() => { vi.advanceTimersByTime(12_000) })
    expect(seletor).toHaveTextContent('Secretaria de Saúde')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/75/)

    // Pausa com aba oculta.
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    act(() => { vi.advanceTimersByTime(12_000) })
    expect(seletor).toHaveTextContent('Secretaria de Saúde')
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })

    // Pausa com o seletor aberto.
    await pessoa.click(seletor)
    expect(await screen.findByRole('listbox')).toBeVisible()
    act(() => { vi.advanceTimersByTime(12_000) })
    expect(seletor).toHaveTextContent('Secretaria de Saúde')

    // Após escolha manual, mantém a entidade selecionada mesmo depois do intervalo.
    await pessoa.click(await screen.findByRole('option', { name: /Secretaria de Educação/ }))
    act(() => { vi.advanceTimersByTime(12_000) })
    expect(seletor).toHaveTextContent('Secretaria de Educação')
  } finally {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false })
    vi.useRealTimers()
  }
})

it('não gira automaticamente quando reduzir movimento está ligado', async () => {
  reduzirMovimento = true
  vi.useFakeTimers({ shouldAdvanceTime: true })
  try {
    usarApiFalsa([novaDespesa(1, { valor: '750.00' }), novaDespesa(2, { orgao_id: 2, valor: '250.00' })])
    abrir('/')
    const seletor = await screen.findByRole('button', { name: /Escolher órgão/ })
    act(() => { vi.advanceTimersByTime(24_000) })
    expect(seletor).toHaveTextContent('Secretaria de Saúde')
  } finally {
    vi.useRealTimers()
  }
})

it('explica o painel vazio', async () => {
  usarApiFalsa([])
  abrir('/')
  expect(await screen.findByText('Ainda não há despesas registradas')).toBeVisible()
})
