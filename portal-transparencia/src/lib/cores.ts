import { identidade, MOTIVOS } from '@/lib/azulejo'
import { semAcento } from '@/lib/formato'
import type { Orgao } from '@/types/api.types'

/** Os nomes vêm de coisas daqui. O número é o que a API grava e o que `--az-N` pinta. */
export const CORES = [
  { cor: 1, nome: 'Cobalto', combina: ['seguranca', 'policia', 'guarda', 'justica', 'procuradoria', 'defesa'] },
  { cor: 2, nome: 'Ipê', combina: ['educa', 'escola', 'ensino', 'infancia', 'crianca', 'juventude', 'energia'] },
  { cor: 3, nome: 'Esmeralda', combina: ['saude', 'hospital', 'medic', 'agricultura', 'pecuaria'] },
  { cor: 4, nome: 'Ametista', combina: ['cultura', 'turismo', 'mulher', 'direitos', 'igualdade', 'arte'] },
  { cor: 5, nome: 'Urucum', combina: ['obra', 'infraestrutura', 'habitacao', 'urban', 'bombeiro', 'assistencia'] },
  { cor: 6, nome: 'Céu', combina: ['agua', 'saneamento', 'transporte', 'transito', 'mobilidade', 'tecnologia', 'ciencia', 'esporte'] },
  { cor: 7, nome: 'Jabuticaba', combina: ['fazenda', 'financas', 'administracao', 'gestao', 'planejamento', 'camara', 'gabinete'] },
  { cor: 8, nome: 'Mata', combina: ['ambiente', 'ambiental', 'parque', 'jardim', 'rural', 'floresta', 'clima'] },
] as const

export interface Sugestao {
  cor: number
  nome: string
  motivo: string
}

/** Primeiro o que combina com o nome do órgão, depois as cores menos usadas pelos outros. */
export function sugerirCores(nome: string, outros: Orgao[], quantas = 3): Sugestao[] {
  const palavras = semAcento(nome).split(/[^a-z0-9]+/)
  const usos = (cor: number) => outros.filter((o) => identidade(o).cor === cor).length
  const combinam = CORES.flatMap(({ cor, nome: nomeCor, combina }) => {
    const tema = palavras.find((p) => combina.some((c) => p.startsWith(c)))
    return tema ? [{ cor, nome: nomeCor, motivo: 'combina com o nome' }] : []
  })
  const livres = CORES
    .filter(({ cor }) => !combinam.some((s) => s.cor === cor))
    .map(({ cor, nome: nomeCor }) => ({ cor, nome: nomeCor, usos: usos(cor) }))
    .sort((a, b) => a.usos - b.usos)
    .map(({ cor, nome: nomeCor, usos: n }) => ({ cor, nome: nomeCor, motivo: n === 0 ? 'ainda não usada' : 'pouco usada' }))
  return [...combinam, ...livres].slice(0, quantas)
}

/** As formas que a API pode sortear nesta cor: as que nenhum outro órgão usa ou, sem nenhuma livre, todas. */
export function formasLivres(cor: number, outros: Orgao[]): number[] {
  const usadas = new Set(outros.map((o) => identidade(o)).filter((i) => i.cor === cor).map((i) => i.motivo))
  const todas = MOTIVOS.map((_, i) => i)
  return usadas.size === todas.length ? todas : todas.filter((i) => !usadas.has(i))
}
