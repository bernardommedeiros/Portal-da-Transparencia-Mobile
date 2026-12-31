import { agrupar, somar } from '@/lib/analise'
import { filtrarDespesas, ordenarDespesas } from '@/lib/filtros'
import { chaveMes, moeda, nomeMes, plural, porcento, semAcento } from '@/lib/formato'
import type { Despesa, Orgao } from '@/types/api.types'
import type { Contexto, LadoDaComparacao, Pergunta, Quem, Resposta } from '@/types/assistente.types'

/**
 * Assistente da demonstração. Não há IA aqui: regras simples reconhecem as perguntas mais comuns, e as contas
 * são feitas sobre os dados em memória. Serve para testar a conversa sem API, no mesmo contrato dela.
 */

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const ASSUNTOS = ['merenda', 'medicamento', 'transporte', 'limpeza', 'recapeamento', 'vigilancia', 'computador', 'veiculo', 'escolar', 'evento', 'camera', 'praca', 'muda', 'cesta', 'reforma', 'hospitalar']
const GENERICAS = ['secretaria', 'publica', 'publico', 'servicos', 'ltda', 'de', 'do', 'da', 'e', 'me', 's.a.', 'social', 'meio', 'ponto', 'certo', 'azul', 'mais', 'vivo', 'aberto', 'segura', 'transportes', 'distribuidora', 'informatica', 'alimentos', 'terra']
const FORA = /receitas? (publica|do|da|de)|arrecad|licita|contrato|salario|servidor|folha de pag|empenh|liquidad|bolo|futebol|tempo hoje|piada|presidente|eleic/
const ESCRITA = /\b(apag|delet|exclu|cadastr|edit|alter|registr)\w*/

export const SUGESTOES = [
  'Qual órgão mais gastou este ano?',
  'Quais foram as 5 maiores despesas?',
  'Quem mais recebeu dinheiro público?',
  'Como foram os gastos mês a mês?',
]

const anoMes = (ano: number, mes: number) => `${ano}-${String(mes).padStart(2, '0')}`

function periodoDe(texto: string, hoje: Date): Pick<Contexto, 'de' | 'ate'> | undefined {
  const ano = hoje.getFullYear()
  const atual = chaveMes(hoje)
  const anterior = chaveMes(new Date(ano, hoje.getMonth() - 1, 1))
  const escrito = Number(texto.match(/\b(20\d\d)\b/)?.[1]) || undefined
  const mes = MESES.findIndex((m) => new RegExp(`\\b${m}\\b`).test(texto)) + 1
  if (mes) {
    // Sem ano, vale a última vez em que esse mês aconteceu.
    const chave = anoMes(escrito ?? (mes > hoje.getMonth() + 1 ? ano - 1 : ano), mes)
    return { de: chave, ate: chave }
  }
  if (/mes passado|ultimo mes/.test(texto)) return { de: anterior, ate: anterior }
  if (/(este|nesse|neste|esse) mes/.test(texto)) return { de: atual, ate: atual }
  if (/ano passado/.test(texto)) return { de: anoMes(ano - 1, 1), ate: anoMes(ano - 1, 12) }
  const quantos = Number(texto.match(/ultimos (\d+) meses/)?.[1])
  if (quantos) return { de: chaveMes(new Date(ano, hoje.getMonth() - Math.min(quantos, 36) + 1, 1)), ate: atual }
  if (escrito || /(este|neste|esse|nesse) ano/.test(texto)) return { de: anoMes(escrito ?? ano, 1), ate: anoMes(escrito ?? ano, 12) }
  return undefined
}

function nomePeriodo({ de, ate }: Pick<Contexto, 'de' | 'ate'>) {
  if (!de || !ate) return 'todo o período registrado'
  if (de === ate) return nomeMes(de).toLowerCase()
  if (de.endsWith('-01') && ate === `${de.slice(0, 4)}-12`) return de.slice(0, 4)
  return `${nomeMes(de).toLowerCase()} a ${nomeMes(ate).toLowerCase()}`
}

const emPeriodo = (c: Contexto) => (c.de ? (c.de === c.ate || /^\d{4}$/.test(nomePeriodo(c)) ? `Em ${nomePeriodo(c)}` : `De ${nomePeriodo(c)}`) : 'Em todo o período registrado')

function numeroDe(texto: string) {
  const achado = texto.match(/(?:acima|mais|maior(?:es)?|passa\w*|a partir)[^\d]{0,14}(\d[\d.]*)(?:,\d+)?\s*(mil|milh)?/)
  if (!achado) return undefined
  return Number(achado[1].replaceAll('.', '')) * (achado[2] === 'mil' ? 1e3 : achado[2] ? 1e6 : 1)
}

const enderecoDe = (c: Contexto, ordem?: string) => {
  const p = new URLSearchParams()
  if (c.orgao_id) p.set('orgao', String(c.orgao_id))
  if (c.fornecedor_id) p.set('fornecedor', String(c.fornecedor_id))
  if (c.de && c.de === c.ate) p.set('mes', c.de)
  else if (c.de && c.ate) { p.set('de', c.de); p.set('ate', c.ate) }
  if (c.busca) p.set('busca', c.busca)
  if (c.min) p.set('min', String(c.min))
  if (c.comprovante) p.set('comprovante', c.comprovante)
  if (ordem) p.set('ordem', ordem)
  const texto = p.toString()
  return texto ? `/despesas?${texto}` : '/despesas'
}

export function responder({ pergunta, contexto }: Pergunta, despesas: Despesa[], hoje = new Date()): Resposta {
  const texto = semAcento(pergunta)
  // A mesma busca da tela Despesas, para o link sempre mostrar o que a resposta contou.
  const buscar = (c: Contexto) => filtrarDespesas(despesas, new URLSearchParams(enderecoDe(c).split('?')[1]))
  const quem = (tipo: Quem['tipo'], x: Orgao | Despesa['fornecedor']): Quem =>
    ({ tipo, id: x.id, nome: x.name, ...('cor' in x && { cor: x.cor, motivo: x.motivo }) })

  const citados = (tipo: Quem['tipo']) => {
    const todos = [...new Map(despesas.map((d) => [d[tipo].id, d[tipo]])).values()]
    return todos.filter((x) => semAcento(x.name).split(/\s+/).some((p) => p.length > 3 && !GENERICAS.includes(p) && new RegExp(`\\b${p}\\b`).test(texto)))
  }

  if (ESCRITA.test(texto) && !/registrad/.test(texto)) {
    return { texto: 'Eu só consulto: não consigo criar, mudar nem apagar nada no portal. Posso mostrar os gastos que estão registrados.', recorte: [], sugestoes: SUGESTOES.slice(0, 3) }
  }
  if (FORA.test(texto)) {
    return { texto: 'Isso não está no portal. Aqui há só despesas: quem gastou, quem recebeu, quanto, quando e com qual comprovante. Não há receitas, licitações, contratos nem salários.', recorte: [], sugestoes: SUGESTOES.slice(0, 3) }
  }

  if (/\[(cpf|e-mail|telefone) retirado\]/.test(texto)) {
    return { texto: 'Não procuro pessoas por CPF, e-mail ou telefone. Para achar quem recebeu, pergunte pelo nome ou pelo CNPJ da empresa.', recorte: [], sugestoes: SUGESTOES.slice(1, 3) }
  }

  const orgaos = citados('orgao')
  const fornecedores = citados('fornecedor')
  const periodo = periodoDe(texto, hoje)
  const assunto = ASSUNTOS.find((a) => texto.includes(a))
  const min = numeroDe(texto)
  const semComprovante = /sem (o )?(comprovante|nota|recibo)/.test(texto)

  let c: Contexto = {
    assunto: 'total',
    ...periodo,
    ...(orgaos[0] ? { orgao_id: orgaos[0].id } : {}),
    ...(fornecedores[0] && !orgaos[0] ? { fornecedor_id: fornecedores[0].id } : {}),
    ...(assunto && !orgaos[0] && !fornecedores[0] ? { busca: assunto } : {}),
    ...(min !== undefined && { min }),
    ...(semComprovante && { comprovante: 'nao' as const }),
  }

  const porFornecedor = /empresa|fornecedor|receb|para quem/.test(texto)
  const porOrgao = /orgao|secretaria|quem (mais |menos )?gast|pasta/.test(texto)
  const compara = /compar|gastou mais (que|do que)|versus| ou /.test(texto) || orgaos.length > 1
  let entendeu = true
  if (compara && (orgaos.length > 1 || periodo)) c.assunto = 'comparacao'
  else if (/mes a mes|por mes|cada mes|qual (foi o )?mes|que mes/.test(texto)) c.assunto = 'meses'
  else if (semComprovante || min || /(maior|menor)\w* (despesa|gasto|compra)|quais (foram )?(as |os )?(despesas|gastos|compras)|liste|mostre/.test(texto)) c.assunto = 'despesas'
  else if ((porFornecedor && !fornecedores[0]) || (porOrgao && !orgaos[0])) {
    c.assunto = 'ranking'
    c.por = porFornecedor ? 'fornecedor' : 'orgao'
  } else if (!/quanto|total|gast|valor|custo/.test(texto)) entendeu = false

  // "E em maio?", "e a Educação?": o que não foi dito agora vem da pergunta anterior.
  if (contexto && (/^e\b/.test(texto) || !entendeu) && (periodo || orgaos[0] || fornecedores[0] || assunto)) {
    c = { ...contexto, ...c, assunto: contexto.assunto === 'comparacao' ? 'total' : contexto.assunto }
    entendeu = true
  }
  if (!entendeu && !orgaos[0] && !fornecedores[0] && !assunto) {
    return {
      texto: 'Não entendi a pergunta. Esta demonstração usa respostas preparadas, sem IA, e conhece perguntas sobre totais, maiores despesas, órgãos, fornecedores e meses.',
      recorte: [], sugestoes: SUGESTOES,
    }
  }

  const orgao = despesas.find((d) => d.orgao_id === c.orgao_id)?.orgao
  const fornecedor = despesas.find((d) => d.fornecedor_id === c.fornecedor_id)?.fornecedor
  const recorte = [
    orgao?.name, fornecedor?.name, c.busca && `busca por “${c.busca}”`, c.min && `a partir de ${moeda(c.min)}`,
    c.comprovante === 'nao' && 'sem comprovante', nomePeriodo(c),
  ].filter((x): x is string => !!x)

  const achadas = buscar(c)
  const total = somar(achadas)
  if (achadas.length === 0) {
    return { texto: 'Não há despesas registradas com esses critérios.', recorte, conferir: { rotulo: 'Ver a busca no portal', rota: enderecoDe(c) }, sugestoes: SUGESTOES.slice(0, 2), contexto: c }
  }
  const conferir = { rotulo: `Conferir ${achadas.length === 1 ? 'a despesa' : `as ${plural(achadas.length, 'despesa', 'despesas')}`}`, rota: enderecoDe(c, 'maior') }
  const sujeito = orgao ? `a ${orgao.name}` : fornecedor ? `${fornecedor.name}` : undefined

  if (c.assunto === 'comparacao') {
    const lado = (l: Contexto, nome: string, q?: Quem): LadoDaComparacao => {
      const itens = buscar(l)
      return { nome, quem: q, total: somar(itens), quantidade: itens.length, rota: enderecoDe(l, 'maior') }
    }
    const antes = periodo && new Date(Number(periodo.de!.slice(0, 4)), Number(periodo.de!.slice(5)) - 2, 1)
    const lados: [LadoDaComparacao, LadoDaComparacao] = orgaos.length > 1
      ? [orgaos[0], orgaos[1]].map((o) => lado({ ...c, orgao_id: o.id }, o.name, quem('orgao', o))) as [LadoDaComparacao, LadoDaComparacao]
      : [lado(c, nomeMes(c.de!)), lado({ ...c, de: chaveMes(antes!), ate: chaveMes(antes!) }, nomeMes(chaveMes(antes!)))]
    const [a, b] = [...lados].sort((x, y) => y.total - x.total)
    return {
      texto: a.total === b.total ? `${a.nome} e ${b.nome} têm o mesmo total: ${moeda(a.total)}.`
        : `${a.nome} teve mais gastos: ${moeda(a.total - b.total)} a mais que ${b.nome}${b.total ? `, uma diferença de ${porcento((a.total - b.total) / b.total)}` : ''}.`,
      recorte: orgaos.length > 1 ? [nomePeriodo(c)] : recorte.slice(0, -1),
      quadro: { tipo: 'comparacao', lados },
      sugestoes: ['Quem mais recebeu dinheiro público?', 'Como foram os gastos mês a mês?'],
      contexto: c,
    }
  }

  if (c.assunto === 'ranking') {
    const por = c.por ?? 'orgao'
    const grupos = agrupar(achadas, por)
    const menos = /menos/.test(texto)
    const itens = grupos.map((g, i) => ({
      quem: { tipo: por, id: g.id!, nome: g.nome, cor: g.cor, motivo: g.motivo } as Quem,
      posicao: i + 1, total: g.total, fracao: g.total / total,
      rota: enderecoDe({ ...c, [`${por}_id`]: g.id }, 'maior'),
    }))
    const primeiro = menos ? itens.at(-1)! : itens[0]
    return {
      texto: `${emPeriodo(c)}, ${primeiro.quem.nome} foi quem ${menos ? 'menos' : 'mais'} ${por === 'orgao' ? 'gastou' : 'recebeu'}: ${moeda(primeiro.total)}, ou ${porcento(primeiro.fracao)} do total.`,
      recorte, quadro: { tipo: 'ranking', itens: (menos ? itens.reverse() : itens).slice(0, 5) },
      // As telas de órgãos e fornecedores somam todo o período; com filtro, quem mostra os mesmos números é Despesas.
      conferir: recorte.length === 1 && !c.de ? { rotulo: por === 'orgao' ? 'Ver todos os órgãos' : 'Ver todos os fornecedores', rota: por === 'orgao' ? '/orgaos' : '/fornecedores' } : conferir,
      sugestoes: [por === 'orgao' ? 'Quem mais recebeu dinheiro público?' : 'Qual órgão mais gastou este ano?', 'Compare Saúde e Educação'],
      contexto: c,
    }
  }

  if (c.assunto === 'meses') {
    const meses = [...new Set(achadas.map((d) => chaveMes(d.data_despesa)))].sort().slice(-12)
      .map((mes) => ({ mes, total: somar(achadas.filter((d) => chaveMes(d.data_despesa) === mes)), rota: enderecoDe({ ...c, de: mes, ate: mes }, 'maior') }))
    const maior = meses.reduce((m, x) => (x.total > m.total ? x : m))
    return {
      texto: `${nomeMes(maior.mes)} foi o mês com mais gastos: ${moeda(maior.total)}.`,
      recorte, quadro: { tipo: 'meses', meses }, conferir,
      sugestoes: [`Quais foram as maiores despesas de ${nomeMes(maior.mes).toLowerCase()}?`, 'Qual órgão mais gastou este ano?'], contexto: c,
    }
  }

  if (c.assunto === 'despesas') {
    const menores = /menor/.test(texto)
    const quantas = Math.min(Number(texto.match(/\b(\d{1,2}) (maiores|menores)/)?.[1]) || 5, 10)
    const itens = ordenarDespesas(achadas, menores ? 'menor' : 'maior').slice(0, quantas)
    return {
      texto: `A ${menores ? 'menor' : 'maior'} é de ${moeda(Number(itens[0].valor))}: ${itens[0].descricao}, da ${itens[0].orgao.name}. ${achadas.length === 1 ? 'É a única despesa com esses critérios.' : `Ao todo são ${plural(achadas.length, 'despesa', 'despesas')}, somando ${moeda(total)}.`}`,
      recorte,
      quadro: {
        tipo: 'despesas', quantidade: achadas.length, soma: total,
        itens: itens.map((d) => ({ id: d.id, descricao: d.descricao, valor: Number(d.valor), data: d.data_despesa, orgao: quem('orgao', d.orgao), fornecedor: d.fornecedor.name, rota: `/despesas/${d.id}` })),
      },
      conferir: { ...conferir, rota: enderecoDe(c, menores ? 'menor' : 'maior') },
      sugestoes: ['Quais despesas estão sem comprovante?', 'Quem mais recebeu dinheiro público?'], contexto: c,
    }
  }

  return {
    texto: `${emPeriodo(c)}, ${sujeito ? `${sujeito} ${fornecedor ? 'recebeu' : 'gastou'}` : 'foram gastos'} ${moeda(total)} em ${plural(achadas.length, 'despesa', 'despesas')}.`,
    recorte, quadro: { tipo: 'total', total, quantidade: achadas.length, media: total / achadas.length }, conferir,
    sugestoes: [
      ...(c.de ? ['E em todo o período?'] : ['E este ano?']),
      orgao ? 'E a Educação?' : 'Qual órgão mais gastou este ano?',
    ].filter((s) => !(orgao?.name.includes('Educação') && s.includes('Educação'))),
    contexto: c,
  }
}
