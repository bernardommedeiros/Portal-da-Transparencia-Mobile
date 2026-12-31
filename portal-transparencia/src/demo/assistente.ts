import { agrupar, somar } from '@/lib/analise'
import { PERGUNTAS_FIXAS } from '@/lib/assistente'
import { filtrarDespesas, ordenarDespesas } from '@/lib/filtros'
import { chaveMes, moeda, nomeMes, plural, porcento, semAcento } from '@/lib/formato'
import type { Despesa } from '@/types/api.types'
import type { Contexto, LadoDaComparacao, Pergunta, Quem, Recorte, Resposta } from '@/types/assistente.types'

/**
 * Assistente da demonstração. Não há IA aqui: regras simples reconhecem as perguntas mais comuns, e as contas
 * são feitas sobre os dados em memória. Cada regra risca do texto o que entendeu; se sobrar palavra, a resposta
 * diz o que não entendeu, em vez de mostrar um número que ignora parte da pergunta.
 */

type Periodo = Required<Pick<Recorte, 'de' | 'ate'>>

const MESES = 'janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ')
const MES = `(${MESES.join('|')})(?: de| do)?(?: (20\\d\\d))?`
/** Palavras de nome próprio que também aparecem em qualquer pergunta. */
const GENERICAS = 'secretaria publica servicos ltda social meio ponto certo mais azul vivo aberto'.split(' ')
const FORA = /receitas? (publica|do|da|de)|arrecad|licita|contrato|salario|folha de pag|empenh|liquidad|futebol|piada|eleic/
const ESCRITA = /\b(apag|delet|exclu|cadastr|edit|alter|registre|crie)\w*/
/** O que pode sobrar sem mudar o sentido. */
const COMUNS = new Set(`a o as os um uma uns de do da dos das em no na nos nas e ou com por para pra pelo pela ao aos que se foi foram e sao ser esta estao tem teve
  qual quais quanto quanta quantos quantas quem como onde me mostre mostrar liste ver veja quero saber diga voce pode favor sobre todo toda todos todas tudo ja la
  gasto gastos gastou gastaram gastar gasta despesa despesas compra compras valor valores total totais dinheiro publico publica publicos reais custou custo soma somou
  recebeu receberam recebe receber pago pagos pagou pagamento foi portal registrado registrada registrados registradas periodo inteiro geral entre cada houve`.split(/\s+/))

/** Pedaços de uma comparação, um para cada lado: "Saúde em abril" e "Educação em maio". */
const ENTRE_LADOS = / (?:e|com|versus|contra|que) /

export const SUGESTOES = PERGUNTAS_FIXAS.slice(0, 4)

const anoMes = (ano: number, mes: number) => chaveMes(new Date(ano, mes - 1, 1))

/** Lê e risca trechos do texto. */
class Leitor {
  texto: string
  constructor(texto: string) { this.texto = ` ${texto.replace(/[?!;:"“”()]/g, ' ').replace(/[.,](?=\s|$)/g, ' ').replace(/\s+/g, ' ')} ` }
  tirar(padrao: RegExp) {
    const achado = this.texto.match(padrao)
    if (achado) this.texto = this.texto.replace(padrao, ' ')
    return achado
  }
}

function lerPeriodos(l: Leitor, hoje: Date): Periodo[] {
  const ano = hoje.getFullYear()
  const mesAtual = hoje.getMonth() + 1
  const achados: Periodo[] = []
  // Sem ano, vale a última vez em que esse mês aconteceu.
  const chave = (nome: string, escrito?: string) => {
    const mes = MESES.indexOf(nome) + 1
    return anoMes(Number(escrito) || (mes > mesAtual ? ano - 1 : ano), mes)
  }
  const regras: [RegExp, (m: RegExpMatchArray) => Periodo][] = [
    [new RegExp(`\\b(?:entre|de|desde) ${MES} (?:e|a|ate) ${MES}\\b`), (m) => {
      const ate = chave(m[3], m[4])
      const de = chave(m[1], m[2] ?? ate.slice(0, 4))
      return { de: de > ate ? anoMes(Number(ate.slice(0, 4)) - 1, MESES.indexOf(m[1]) + 1) : de, ate }
    }],
    [new RegExp(`\\b(?:desde|a partir de) ${MES}\\b`), (m) => ({ de: chave(m[1], m[2]), ate: anoMes(ano, mesAtual) })],
    [/\b(primeiro|segundo) semestre(?: de| do)?(?: (20\d\d))?\b/, (m) => {
      const inicio = m[1] === 'primeiro' ? 1 : 7
      return { de: anoMes(Number(m[2]) || ano, inicio), ate: anoMes(Number(m[2]) || ano, inicio + 5) }
    }],
    [/\bultimos (\d{1,2}) meses\b/, (m) => ({ de: anoMes(ano, mesAtual - Math.max(1, Number(m[1])) + 1), ate: anoMes(ano, mesAtual) })],
    [/\b(mes passado|ultimo mes)\b/, () => ({ de: anoMes(ano, mesAtual - 1), ate: anoMes(ano, mesAtual - 1) })],
    [/\b(neste|este|nesse|esse|no) mes( atual)?\b/, () => ({ de: anoMes(ano, mesAtual), ate: anoMes(ano, mesAtual) })],
    [/\bano passado\b/, () => ({ de: anoMes(ano - 1, 1), ate: anoMes(ano - 1, 12) })],
    [/\b(neste|este|nesse|esse) ano\b/, () => ({ de: anoMes(ano, 1), ate: anoMes(ano, 12) })],
    [/\b(0?[1-9]|1[0-2])\/(20\d\d)\b/, (m) => ({ de: anoMes(Number(m[2]), Number(m[1])), ate: anoMes(Number(m[2]), Number(m[1])) })],
    [new RegExp(`\\b${MES}\\b`), (m) => ({ de: chave(m[1], m[2]), ate: chave(m[1], m[2]) })],
    [/\b(20\d\d)\b/, (m) => ({ de: anoMes(Number(m[1]), 1), ate: anoMes(Number(m[1]), 12) })],
  ]
  for (const [padrao, ler] of regras) {
    for (let m = l.tirar(padrao); m && achados.length < 3; m = l.tirar(padrao)) achados.push(ler(m))
  }
  return achados
}

function lerValores(l: Leitor): Pick<Recorte, 'min' | 'max'> {
  const numero = '(?:de )?(?:r\\$ ?)?(\\d[\\d.]*(?:,\\d+)?)(?: (mil|milhao|milhoes))?(?: reais)?(?= |$)'
  const ler = (m: RegExpMatchArray | null, i = 1) =>
    (m ? Number(m[i].replaceAll('.', '').replace(',', '.')) * (m[i + 1] === 'mil' ? 1e3 : m[i + 1] ? 1e6 : 1) : undefined)
  const min = ler(l.tirar(new RegExp(`\\b(?:acima|mais|maior(?:es)?(?: que)?|passa(?:m|ram)?|a partir) ${numero}`)))
  const max = ler(l.tirar(new RegExp(`\\b(?:abaixo|menos|menor(?:es)?(?: que)?|ate) ${numero}`)))
  return { ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}) }
}

function nomePeriodo({ de, ate }: Recorte) {
  if (!de || !ate) return 'todo o período registrado'
  if (de === ate) return nomeMes(de).toLowerCase()
  if (de.endsWith('-01') && ate === `${de.slice(0, 4)}-12`) return de.slice(0, 4)
  return `${nomeMes(de).toLowerCase()} a ${nomeMes(ate).toLowerCase()}`
}

const emPeriodo = (r: Recorte) => (!r.de ? 'Em todo o período registrado' : `${/ a /.test(nomePeriodo(r)) ? 'De' : 'Em'} ${nomePeriodo(r)}`)

function enderecoDe(r: Recorte, ordem?: string) {
  const p = new URLSearchParams()
  if (r.orgao_id) p.set('orgao', String(r.orgao_id))
  if (r.fornecedor_id) p.set('fornecedor', String(r.fornecedor_id))
  if (r.de && r.de === r.ate) p.set('mes', r.de)
  else if (r.de && r.ate) { p.set('de', r.de); p.set('ate', r.ate) }
  if (r.busca) p.set('busca', r.busca)
  if (r.min !== undefined) p.set('min', String(r.min))
  if (r.max !== undefined) p.set('max', String(r.max))
  if (r.comprovante) p.set('comprovante', r.comprovante)
  if (ordem) p.set('ordem', ordem)
  return p.size ? `/despesas?${p}` : '/despesas'
}

/** "A, B e C" ou, quando são muitos, "A, B, C e mais 4". */
const enumerar = (nomes: string[]) => {
  const partes = nomes.length > 4 ? [...nomes.slice(0, 3), `mais ${nomes.length - 3}`] : nomes
  return `${partes.slice(0, -1).join(', ')} e ${partes.at(-1)}`
}

const semDados = (texto: string, sugestoes = SUGESTOES.slice(0, 3)): Resposta => ({ texto, recorte: [], sugestoes })

export function responder({ pergunta, contexto }: Pergunta, despesas: Despesa[], hoje = new Date()): Resposta {
  const texto = semAcento(pergunta)
  // A mesma busca da tela Despesas, para o link sempre mostrar o que a resposta contou.
  const buscar = (r: Recorte) => filtrarDespesas(despesas, new URLSearchParams(enderecoDe(r).split('?')[1]))
  const quem = (tipo: Quem['tipo'], x: Despesa['orgao'] | Despesa['fornecedor']): Quem =>
    ({ tipo, id: x.id, nome: x.name, ...('cor' in x ? { cor: x.cor, motivo: x.motivo } : {}) })

  if (/\[(cpf|e-mail|telefone) retirado\]/.test(texto)) {
    return semDados('Não procuro pessoas por CPF, e-mail ou telefone. Para achar quem recebeu, pergunte pelo nome da empresa.', SUGESTOES.slice(1, 3))
  }
  if (ESCRITA.test(texto)) return semDados('Eu só consulto: não consigo criar, mudar nem apagar nada no portal. Posso mostrar os gastos que estão registrados.')
  if (FORA.test(texto)) return semDados('Isso não está no portal. Aqui há só despesas: quem gastou, quem recebeu, quanto, quando e com qual comprovante. Não há receitas, licitações, contratos nem salários.')

  const l = new Leitor(texto)
  const continua = !!l.tirar(/^ e /)
  const valores = lerValores(l)
  const quantas = Number(l.tirar(/\b(\d{1,2})(?= (maiores|menores)\b)/)?.[1]) || undefined
  const periodos = lerPeriodos(l, hoje)
  const semPeriodo = !!l.tirar(/\b(todo o periodo|desde o comeco|desde o inicio)\b/)
  const comprovante = l.tirar(/\bsem (o |a )?(comprovante|nota fiscal|nota|recibo)s?\b/) ? 'nao' as const
    : l.tirar(/\b(com|tem|possuem) (o |a )?(comprovante|nota fiscal|nota|recibo)s?\b/) ? 'sim' as const : undefined

  // A descrição vem antes dos nomes: "transporte escolar" é um gasto, e não a empresa Rota Segura Transportes.
  const descricoes = [...new Set(despesas.map((d) => semAcento(d.descricao)))]
  const radical = (p: string) => p.replace(/(oes|ao|s)$/, '')
  const citados = (tipo: Quem['tipo'], trecho = l.texto) => [...new Map(despesas.map((d) => [d[tipo].id, d[tipo]])).values()].filter((x) => {
    const partes = semAcento(x.name).split(/\s+/).filter((p) => p.length > 3 && !GENERICAS.includes(p))
    const ditas = partes.filter((p) => trecho.includes(` ${p} `))
    // Fornecedor é reconhecido pela primeira palavra do nome; as outras costumam ser o ramo dele.
    return tipo === 'orgao' ? ditas.length > 0 : trecho.includes(` ${semAcento(x.name).split(' ')[0]} `)
  })
  const orgaos = citados('orgao')
  const fornecedores = citados('fornecedor')
  for (const x of [...orgaos, ...fornecedores]) for (const p of semAcento(x.name).split(/\s+/)) l.tirar(new RegExp(` ${p.replaceAll('.', '\\.')}(?= )`))

  const mesAMes = !!l.tirar(/\b(mes a mes|por mes|cada mes|(qual|que|quais) (foi o |foram os )?mes(es)?)\b/)
  const comparar = !!l.tirar(/\b(compar\w*|versus|(mais|menos)( \w+)* (do )?que)\b/)
  const menos = !!l.tirar(/\b(menos|menor(es)?)\b/)
  const maiores = !!l.tirar(/\b(maior(es)?)\b/) || quantas !== undefined || /\bmenor(es)?\b/.test(texto)
  l.tirar(/\bmais\b/)
  const empresa = !!l.tirar(/\b(empresas?|fornecedor(es)?|prestador(es)?|para quem)\b/)
  const orgaoDito = !!l.tirar(/\b(orgaos?|secretarias?|pastas?)\b/)
  const recebeu = /\b(recebeu|receberam|recebe|receber)\b/.test(texto)
  const listar = /\b(quais|liste|mostre)\b/.test(texto)

  const sobras = l.texto.split(' ').filter((p) => p && !COMUNS.has(p))
  const busca = sobras.length > 0 && sobras.every((p) => p.length > 3 && descricoes.some((d) => d.split(' ').some((x) => x.startsWith(radical(p))))) ? sobras.map(radical).join(' ') : undefined
  // A busca da tela acha pedaços de palavra. Se foi só isso, como "cultura" em "Agricultura", não é o que a pessoa disse.
  const soPedaco = busca && filtrarDespesas(despesas, new URLSearchParams({ busca })).some((d) =>
    busca.split(' ').some((p) => !semAcento(` ${d.descricao} ${d.orgao.name} ${d.fornecedor.name}`).includes(` ${p}`)))
  if (sobras.length > 0 && (!busca || soPedaco)) {
    return semDados(`Não entendi “${sobras.slice(0, 4).join(' ')}”. Esta demonstração usa respostas preparadas, sem IA, e conhece totais, maiores despesas, órgãos, fornecedores e meses.`, SUGESTOES)
  }

  const dito: Recorte = {
    ...(orgaos[0] ? { orgao_id: orgaos[0].id } : {}), ...(fornecedores[0] ? { fornecedor_id: fornecedores[0].id } : {}),
    ...periodos[0], ...(busca ? { busca } : {}), ...valores, ...(comprovante ? { comprovante } : {}),
  }
  const temAlgo = Object.keys(dito).length > 0 || semPeriodo
  const pedeRanking = (empresa || orgaoDito || /\bquem\b/.test(texto)) && !(orgaos[0] && !recebeu && !empresa) && !fornecedores[0]

  let assunto: Contexto['assunto'] | undefined
  if (comparar || orgaos.length > 1 || fornecedores.length > 1 || periodos.length > 1) assunto = 'comparacao'
  else if (mesAMes) assunto = 'meses'
  else if (pedeRanking) assunto = 'ranking'
  else if (maiores || comprovante || valores.min !== undefined || valores.max !== undefined || (listar && !continua)) assunto = 'despesas'
  else if (/\b(quanto|total|gast\w+|recebeu|valor|custo\w*)\b/.test(texto) || (busca && !continua)) assunto = 'total'
  let por: 'orgao' | 'fornecedor' = empresa || recebeu ? 'fornecedor' : 'orgao'
  let recortes: Recorte[] = [dito]

  if (assunto === 'comparacao') {
    const variam = [orgaos, fornecedores, periodos].filter((x) => x.length > 1)
    const doisLados = 'Diga dois lados para comparar, um depois do outro, como no exemplo.'
    if (variam.some((x) => x.length > 2)) return semDados(doisLados, ['Compare Saúde e Educação'])
    if (variam.length > 1) {
      // Cada nome fica com o período dito junto dele; sem um par claro, é melhor perguntar do que trocar os lados.
      const pares = new Leitor(texto).texto.split(ENTRE_LADOS).map((trecho) => {
        const pedaco = ` ${trecho} `
        return { orgaos: citados('orgao', pedaco), fornecedores: citados('fornecedor', pedaco), periodos: lerPeriodos(new Leitor(trecho), hoje) }
      }).filter((x) => x.orgaos.length + x.fornecedores.length + x.periodos.length > 0)
      const claro = pares.length === 2 && pares.every((x) => x.orgaos.length === Math.min(orgaos.length, 1)
        && x.fornecedores.length === Math.min(fornecedores.length, 1) && x.periodos.length === Math.min(periodos.length, 1))
      if (!claro) return semDados(doisLados, ['Compare Saúde em abril e Educação em maio'])
      recortes = pares.map((x) => ({
        ...dito, ...x.periodos[0],
        ...(x.orgaos[0] ? { orgao_id: x.orgaos[0].id } : {}), ...(x.fornecedores[0] ? { fornecedor_id: x.fornecedores[0].id } : {}),
      }))
    } else if (orgaos.length > 1) recortes = orgaos.slice(0, 2).map((o) => ({ ...dito, orgao_id: o.id }))
    else if (fornecedores.length > 1) recortes = fornecedores.slice(0, 2).map((f) => ({ ...dito, fornecedor_id: f.id }))
    else if (periodos.length === 2) recortes = periodos.map((p) => ({ ...dito, ...p }))
    else if (periodos.length === 1 && /mes passado|ano passado/.test(texto)) {
      const anual = /ano passado/.test(texto)
      const [ano, mes] = [hoje.getFullYear(), hoje.getMonth() + 1]
      recortes = [{ ...dito, de: anoMes(ano, anual ? 1 : mes), ate: anoMes(ano, anual ? 12 : mes) }, dito]
    } else return semDados('Diga o que comparar: dois órgãos, duas empresas ou dois períodos.', ['Compare Saúde e Educação', 'Este mês gastou mais que o mês passado?'])
  } else if (contexto && temAlgo && (continua || !assunto)) {
    // "E em maio?", "e a Educação?": o que não foi dito agora vem da pergunta anterior.
    assunto = contexto.assunto
    por = contexto.por ?? por
    recortes = contexto.recortes.map((r) => {
      const novo = { ...r, ...dito }
      if (semPeriodo) { delete novo.de; delete novo.ate }
      return novo
    })
    // Citar um dos nomes de um ranking, ou só um lado da comparação, é perguntar por ele.
    if ((assunto === 'ranking' && dito[`${por}_id`]) || (assunto === 'comparacao' && new Set(recortes.map((r) => enderecoDe(r))).size < 2)) {
      assunto = 'total'
      recortes = [recortes[0]]
    }
  }
  if (!assunto) return semDados('Não entendi a pergunta. Esta demonstração usa respostas preparadas, sem IA, e conhece totais, maiores despesas, órgãos, fornecedores e meses.', SUGESTOES)

  const r = recortes[0]
  const novo: Contexto = { assunto, ...(assunto === 'ranking' ? { por } : {}), recortes }
  const nomeDoOrgao = (id?: number) => despesas.find((d) => d.orgao_id === id)?.orgao.name
  const nomeDoFornecedor = (id?: number) => despesas.find((d) => d.fornecedor_id === id)?.fornecedor.name
  const descrever = (x: Recorte) => [
    nomeDoOrgao(x.orgao_id), nomeDoFornecedor(x.fornecedor_id), x.busca && `busca por “${x.busca}”`,
    x.min !== undefined && `a partir de ${moeda(x.min)}`, x.max !== undefined && `até ${moeda(x.max)}`,
    x.comprovante && `${x.comprovante === 'sim' ? 'com' : 'sem'} comprovante`, nomePeriodo(x),
  ].filter((p): p is string => !!p)
  const recorte = descrever(r)

  if (assunto === 'comparacao') {
    const nomes = recortes.map((x, i) => descrever(x).filter((p) => !descrever(recortes[1 - i]).includes(p)).join(', '))
    const lados = recortes.map((x, i): LadoDaComparacao => {
      const itens = buscar(x)
      const dono = recortes[0].orgao_id !== recortes[1].orgao_id ? despesas.find((d) => d.orgao_id === x.orgao_id)?.orgao : undefined
      return { nome: nomes[i].charAt(0).toUpperCase() + nomes[i].slice(1), quem: dono && quem('orgao', dono), total: somar(itens), quantidade: itens.length, rota: enderecoDe(x, 'maior') }
    }) as [LadoDaComparacao, LadoDaComparacao]
    const [a, b] = [...lados].sort((x, y) => y.total - x.total)
    const diferenca = Math.round((a.total - b.total) * 100) / 100
    return {
      texto: diferenca === 0 ? `Os dois lados têm o mesmo total: ${moeda(a.total)}.`
        : `${a.nome} tem o maior total: ${moeda(diferenca)} a mais que ${b.nome.replace(/^\p{Lu}(?=\p{Ll}+ de 20)/u, (x) => x.toLowerCase())}${b.total ? `, ou ${porcento(diferenca / b.total)} acima` : ''}.`,
      recorte: recorte.filter((p) => descrever(recortes[1]).includes(p)).concat(recortes.some((x) => x.orgao_id || x.fornecedor_id) ? [] : 'todos os órgãos'),
      quadro: { tipo: 'comparacao', lados }, sugestoes: SUGESTOES.slice(2), contexto: novo,
    }
  }

  const achadas = buscar(r)
  const total = somar(achadas)
  if (achadas.length === 0) {
    return { texto: 'Não há despesas registradas com esses critérios.', recorte, conferir: { rotulo: 'Ver a busca no portal', rota: enderecoDe(r) }, sugestoes: SUGESTOES.slice(0, 2), contexto: novo }
  }
  const conferir = { rotulo: `Conferir ${achadas.length === 1 ? 'a despesa' : `as ${plural(achadas.length, 'despesa', 'despesas')}`}`, rota: enderecoDe(r, 'maior') }

  if (assunto === 'ranking') {
    const itens = agrupar(achadas, por).map((g, i) => ({
      quem: { tipo: por, id: g.id!, nome: g.nome, cor: g.cor, motivo: g.motivo } as Quem,
      posicao: i + 1, total: g.total, fracao: g.total / total, rota: enderecoDe({ ...r, [`${por}_id`]: g.id }, 'maior'),
    }))
    const primeiro = menos ? itens.at(-1)! : itens[0]
    const empatados = itens.filter((i) => i.total === primeiro.total)
    const verbo = `${menos ? 'menos' : 'mais'} ${por === 'orgao' ? 'gastou' : 'recebeu'}`
    // Quem não tem despesa também aparece nas telas, com zero; aqui só entra quem tem.
    const entre = menos ? `, entre ${por === 'orgao' ? 'os órgãos' : 'os fornecedores'} com despesas registradas` : ''
    return {
      texto: empatados.length > 1
        ? `${emPeriodo(r)}${entre}, há empate em quem ${verbo}: ${enumerar(empatados.map((i) => i.quem.nome))}, com ${moeda(primeiro.total)} cada.`
        : `${emPeriodo(r)}${entre}, ${primeiro.quem.nome} foi quem ${verbo}: ${moeda(primeiro.total)}, ou ${porcento(primeiro.fracao)} do total consultado.`,
      recorte, quadro: { tipo: 'ranking', itens: (menos ? itens.reverse() : itens).slice(0, quantas ?? 5) },
      // As telas de órgãos e fornecedores somam todo o período; com filtro, quem mostra os mesmos números é Despesas.
      conferir: Object.keys(r).length === 0 ? { rotulo: por === 'orgao' ? 'Ver todos os órgãos' : 'Ver todos os fornecedores', rota: por === 'orgao' ? '/orgaos' : '/fornecedores' } : conferir,
      sugestoes: [SUGESTOES[por === 'orgao' ? 2 : 0], 'Compare Saúde e Educação'], contexto: novo,
    }
  }

  if (assunto === 'meses') {
    // Do período pedido ou dos últimos doze meses, com os meses sem despesa: o desenho não pode esconder um vazio.
    const atual = chaveMes(hoje)
    const ate = r.ate && r.ate < atual ? r.ate : atual
    const de = r.de ?? anoMes(hoje.getFullYear(), hoje.getMonth() - 10)
    const chaves: string[] = []
    for (let [a, m] = ate.split('-').map(Number); chaves.length < 12 && anoMes(a, m) >= de; m--) chaves.unshift(anoMes(a, m))
    const janela = { ...r, de: chaves[0], ate }
    const itens = buscar(janela)
    const meses = chaves.map((mes) => ({ mes, total: somar(buscar({ ...r, de: mes, ate: mes })), rota: enderecoDe({ ...r, de: mes, ate: mes }, 'maior') }))
    const destaque = meses.reduce((m, x) => ((menos ? x.total < m.total : x.total > m.total) ? x : m))
    const iguais = meses.filter((m) => m.total === destaque.total)
    return {
      texto: iguais.length > 1 ? `Há empate no mês com ${menos ? 'menos' : 'mais'} gastos: ${enumerar(iguais.map((m) => nomeMes(m.mes).toLowerCase()))}, com ${moeda(destaque.total)} cada.`
        : `${nomeMes(destaque.mes)} foi o mês com ${menos ? 'menos' : 'mais'} gastos: ${moeda(destaque.total)}.`,
      recorte: descrever(janela), quadro: { tipo: 'meses', meses },
      conferir: { rotulo: `Conferir ${itens.length === 1 ? 'a despesa' : `as ${plural(itens.length, 'despesa', 'despesas')}`}`, rota: enderecoDe(janela, 'maior') },
      sugestoes: [`Quais foram as maiores despesas de ${nomeMes(destaque.mes).toLowerCase()}?`, SUGESTOES[0]], contexto: { ...novo, recortes: [janela] },
    }
  }

  if (assunto === 'despesas') {
    const ordem = menos ? 'menor' : 'maior'
    const itens = ordenarDespesas(achadas, ordem).slice(0, Math.min(quantas ?? 5, 10))
    return {
      texto: `A ${ordem} é de ${moeda(Number(itens[0].valor))}: ${itens[0].descricao}, da ${itens[0].orgao.name}. ${achadas.length === 1 ? 'É a única despesa com esses critérios.' : `Ao todo são ${plural(achadas.length, 'despesa', 'despesas')}, somando ${moeda(total)}.`}`,
      recorte,
      quadro: {
        tipo: 'despesas', quantidade: achadas.length, soma: total,
        itens: itens.map((d) => ({ id: d.id, descricao: d.descricao, valor: Number(d.valor), data: d.data_despesa, orgao: quem('orgao', d.orgao), fornecedor: d.fornecedor.name, rota: `/despesas/${d.id}` })),
      },
      conferir: { ...conferir, rota: enderecoDe(r, ordem) }, sugestoes: ['Quais despesas estão sem comprovante?', SUGESTOES[2]], contexto: novo,
    }
  }

  const orgao = nomeDoOrgao(r.orgao_id)
  const fornecedor = nomeDoFornecedor(r.fornecedor_id)
  const frase = fornecedor ? `${fornecedor} recebeu ${moeda(total)}${orgao ? ` da ${orgao}` : ''}` : orgao ? `a ${orgao} gastou ${moeda(total)}` : `foram gastos ${moeda(total)}`
  return {
    texto: `${emPeriodo(r)}, ${frase} em ${plural(achadas.length, 'despesa', 'despesas')}.`,
    recorte, quadro: { tipo: 'total', total, quantidade: achadas.length, media: total / achadas.length }, conferir,
    sugestoes: [r.de ? 'E em todo o período?' : 'E nos últimos 3 meses?', orgao && !orgao.includes('Educação') ? 'E a Educação?' : SUGESTOES[0]], contexto: novo,
  }
}
