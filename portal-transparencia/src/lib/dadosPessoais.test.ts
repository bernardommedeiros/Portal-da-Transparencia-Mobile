import { expect, it } from 'vitest'
import { esconderDadosPessoais, mascararCpf } from '@/lib/dadosPessoais'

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

const separadores = ['/', '_', ':', ',', '|', '·', '--', '\u2010', '\u2011', '\u2212', ' - ', '\n', '\u200b', '\u00ad']
it.each(separadores)('reconhece o CPF separado por %j', (s) => {
  for (const numero of [`529${s}982${s}247${s}25`, `529982247${s}25`, [...'52998224725'].join(s)]) {
    expect(esconderDadosPessoais(`CPF ${numero}, 2026`)).toEqual({ texto: 'CPF [CPF retirado], 2026', retirados: ['CPF'] })
  }
})

it.each(['５２９.９８２.２４７-２５', '٥٢٩٩٨٢٢٤٧٢٥', '५२९.९८२.२४७-२५', '𝟓𝟐𝟗𝟗𝟖𝟐𝟐𝟒𝟕𝟐𝟓', '529.982.247,25'])('reconhece o CPF %s', (numero) => {
  expect(esconderDadosPessoais(numero)).toEqual({ texto: '[CPF retirado]', retirados: ['CPF'] })
})

it('retira mais de um CPF da mesma lista', () => {
  expect(esconderDadosPessoais('529/982/247/25, 111/444/777/35').texto).toBe('[CPF retirado], [CPF retirado]')
})

it.each([
  'CNPJ 9 9 9 9 9 0 0 1 0 0 0 1 5 9', '99/999/001/0001/59', 'CNPJ 12.ABC.345/01DE-35', 'R$ 529.982.247,25', '529.982.247,25 reais', 'entre R$ 1.000,00 e R$ 2.500,50',
  'de 10/04/2026 a 12/05/2026', '10/04/2026 10:30', '2024, 2025, 2026', '01/2026 - 04/2026', '529/982/247/26', 'os 5 maiores de 2026',
])('não toca em "%s"', (texto) => expect(esconderDadosPessoais(texto)).toEqual({ texto, retirados: [] }))

it('mascara o CPF escrito num texto, e só o válido', () => {
  expect(mascararCpf('Ana 529.982.247-25 e 52998224725')).toBe('Ana ***.982.247-** e ***.982.247-**')
  expect(mascararCpf('Processo 529.982.247-26, CNPJ 99.999.001/0001-59')).toBe('Processo 529.982.247-26, CNPJ 99.999.001/0001-59')
})
