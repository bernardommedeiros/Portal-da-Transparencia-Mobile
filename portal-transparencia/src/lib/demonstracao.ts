import { SITE } from '@/lib/aparelho'

/** A versão com dados fictícios em memória, em que qualquer pessoa testa a gestão. */
export const DEMONSTRACAO = import.meta.env.MODE === 'demo'

/** Fica dentro do site publicado; `npm run build:site` gera as duas versões juntas. */
export const ENDERECO_DEMONSTRACAO = `${SITE}/demo/entrar`
export const ENDERECO_PORTAL = `${SITE}/`
