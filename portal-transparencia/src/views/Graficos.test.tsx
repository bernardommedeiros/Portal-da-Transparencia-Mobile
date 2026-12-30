import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { abrir } from '@/test/abrir'
import { novaDespesa, usarApiFalsa } from '@/test/apiFalsa'

it('resume o recorte e esconde o diagrama quando há um órgão só', async () => {
  usarApiFalsa([novaDespesa(1, { valor: '100.00' }), novaDespesa(2, { orgao_id: 2, valor: '300.00' })])
  abrir('/graficos?orgao=2')
  expect(await screen.findByRole('heading', { name: 'Divisão do gasto' })).toBeVisible()
  expect(screen.getByText(/recebeu 100,0% do total/)).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'O caminho do dinheiro' })).toBeNull()
})

it('oferece saída quando o recorte não tem despesas', async () => {
  usarApiFalsa([novaDespesa(1)])
  abrir('/graficos?orgao=2')
  expect(await screen.findByText('Nenhuma despesa neste recorte')).toBeVisible()
})

it('deixa fora do período um gasto antigo cadastrado hoje', async () => {
  usarApiFalsa([novaDespesa(1), novaDespesa(2, { valor: '900.00', data_despesa: '2020-03-01' })])
  abrir('/graficos')
  expect(await screen.findByText('Total no período')).toBeVisible()
  expect(screen.queryByText(/900,00/)).toBeNull()
})
