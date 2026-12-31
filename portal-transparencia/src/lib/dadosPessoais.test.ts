import { expect, it } from 'vitest'
import { esconderDadosPessoais } from '@/lib/dadosPessoais'

it('retira CPF, e-mail e telefone, com ou sem pontuação', () => {
  expect(esconderDadosPessoais('Meu CPF é 529.982.247-25.')).toEqual({ texto: 'Meu CPF é [CPF retirado].', retirados: ['CPF'] })
  expect(esconderDadosPessoais('52998224725 recebeu?').retirados).toEqual(['CPF'])
  expect(esconderDadosPessoais('ana@example.com ou (61) 99999-1234').retirados).toEqual(['e-mail', 'telefone'])
})

it.each(['(61)999991234', '6133334444', '+5561999991234', '61 9 9999-1234', '(061) 99999-1234', '61999991234'])('reconhece o telefone %s', (numero) => {
  expect(esconderDadosPessoais(`Ligue ${numero} já`)).toEqual({ texto: 'Ligue [telefone retirado] já', retirados: ['telefone'] })
})

it.each(['529 982 247 25', '529.982.247–25', '529.982.247-25'])('reconhece o CPF %s', (numero) => {
  expect(esconderDadosPessoais(numero).retirados).toEqual(['CPF'])
})

it('mantém CNPJ, valores e anos, que são o assunto do portal', () => {
  for (const texto of ['CNPJ 99.999.001/0001-59', 'CNPJ 99999001000159', 'mais de R$ 100.000,00 em 2025 e 2026', 'acima de 1000000', 'mes 12 2025-2026']) {
    expect(esconderDadosPessoais(texto)).toEqual({ texto, retirados: [] })
  }
})
