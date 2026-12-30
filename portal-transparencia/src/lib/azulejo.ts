import type { CSSProperties } from 'react'

/** Oito módulos geométricos numa grade de 24. Cada um funciona em qualquer rotação. */
export const MOTIVOS = [
  'M24 0V24H0A24 24 0 0 0 24 0Z',
  'M0 24A24 24 0 0 1 24 0A24 24 0 0 1 0 24Z',
  'M0 0H24L0 24Z',
  'M0 0H8A8 8 0 0 1 0 8ZM16 0H24A24 24 0 0 1 0 24V16A16 16 0 0 0 16 0Z',
  'M0 12A12 12 0 0 1 24 12Z',
  'M8 0H16A8 8 0 0 0 24 8V16A16 16 0 0 1 8 0ZM0 8A16 16 0 0 1 16 24H8A8 8 0 0 0 0 16Z',
  'M0 0H24V6H6V24H0Z',
  'M0 0L12 12L0 24ZM24 0V24L12 12Z',
] as const

export interface Identidade {
  cor: number
  motivo: number
}

/**
 * A identidade segue o id, nunca a posição no ranking: filtrar não repinta ninguém.
 * Depois do oitavo id a cor se repete, mas com outro motivo.
 */
export function identidade(id: number | null): Identidade {
  if (id === null) return { cor: 0, motivo: 2 }
  const i = Math.max(0, id - 1)
  return { cor: (i % 8) + 1, motivo: (i + Math.floor(i / 8) * 3) % 8 }
}

/** Rotação "ao acaso", mas igual a cada visita. */
export const giro = (celula: number) => (((celula * 2654435761) >>> 0) >>> 13) % 4 * 90

/** Expõe a identidade como variáveis, para a página inteira vestir a cor do órgão ou fornecedor. */
export function vestir(id: number | null): CSSProperties {
  const { cor } = identidade(id)
  return { '--cor': `var(--az-${cor})`, '--cor-m': `var(--az-${cor}-m)`, '--cor-t': `var(--az-${cor}-t)` } as CSSProperties
}
