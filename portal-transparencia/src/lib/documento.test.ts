import { expect, it } from 'vitest'
import { documentoValido, esconderCpf, formatarDocumento } from '@/lib/documento'

it.each(['529.982.247-25', '99.999.001/0001-59', '12.ABC.345/01DE-35', '12abc34501de35'])('aceita %s', (d) => {
  expect(documentoValido(d)).toBe(true)
})

it.each(['', '529.982.247-26', '111.111.111-11', '12.ABC.345/01DE-36', '99.999.001/0001-5', '12ABC34501DE3A'])('recusa "%s"', (d) => {
  expect(documentoValido(d)).toBe(false)
})

it('aplica a máscara enquanto a pessoa digita', () => {
  expect(formatarDocumento('5299')).toBe('529.9')
  expect(formatarDocumento('52998224725')).toBe('529.982.247-25')
  expect(formatarDocumento('12abc34501de35')).toBe('12.ABC.345/01DE-35')
  expect(formatarDocumento('99999001000159999')).toBe('99.999.001/0001-59')
})

it('esconde as pontas do CPF e mantém o CNPJ', () => {
  expect(esconderCpf('529.982.247-25')).toBe('***.982.247-**')
  expect(esconderCpf('99.999.001/0001-59')).toBe('99.999.001/0001-59')
})
