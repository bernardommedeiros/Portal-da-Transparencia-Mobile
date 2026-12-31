# Guia para continuar o projeto

Leia este arquivo antes de mexer em qualquer coisa. Ele resume o que existe, por que foi feito assim e o que falta. **Atualize-o no mesmo commit em que mudar algo que ele descreve.**

## Resumo

O Portal da Transparência mostra gastos públicos fictícios para qualquer pessoa, em português. A consulta é aberta; cadastrar, editar e excluir exige login. É um projeto de portfólio de Bernardo Medeiros, que nasceu de um desafio técnico e teve a interface refeita do zero.

- **Este repositório:** o app, em `portal-transparencia/`. React 19, TypeScript, Vite 8, Tailwind 4 e Capacitor 8 (Android).
- **API:** [Portal-da-Transparencia-API](https://github.com/bernardommedeiros/Portal-da-Transparencia-API), em Laravel.

## O que já está nesta branch

| Módulo | Branch | Situação |
| :--- | :--- | :--- |
| Base visual e navegação | `feat/base-visual` | Pronto |
| Acesso (login e sessão) | `feat/acesso` | Pronto |
| Início | `feat/inicio` | Pronto |
| Lista de despesas | `feat/lista-despesas` | Pronto |
| Página da despesa e comprovante | `feat/pagina-despesa` | Pronto |
| Cadastro e edição de despesa | `feat/cadastro-despesa` | Pronto |
| Órgãos e fornecedores | `feat/orgaos-fornecedores` | Pronto |
| Gráficos | `feat/graficos` | Pronto |
| Cor do órgão no cadastro | `feat/cor-do-orgao` | Pronto; a API grava a cor na `dev` dela |
| Barra de navegação do celular (Mosaico) | `feat/barra-mosaico` | Pronto |
| Data da despesa | `claude/project-thread-169llq` | Pronto; precisa da API com `data_despesa` |
| Rodapé refinado e compacto | `feat/rodape` | Pronto |
| Seletor da entidade em destaque com rotação (7 s) | `feat/seletor-inicio` | Pronto |
| Revisão de código, responsividade, Postman e Android | `fix/revisao-e-responsividade` | Pronto |
| CPF protegido, comprovantes de exemplo e demonstração em `/demo` | `claude/project-thread-vspcnb` | Pronto; a API esconde o CPF desde 31/12/2026 |
| Exportação das despesas para planilha | `claude/project-thread-vspcnb` | Pronto |
| Menu de conta/aparência, tema do sistema e aba ativa animada | `feat/menu-conta-tema-barra` | Pronto |
| Assistente ("Pergunte ao portal") | `claude/project-thread-7fkz62` | Pronto no app; fora da demonstração, só aparece quando a API responde `ativo: true` em `GET /assistente` |

Cada módulo novo do quadro aparece em `src/App.tsx` (rota) e em `NAVEGACAO`, dentro de `src/components/Estrutura.tsx` (menu).

## Como rodar e verificar

Precisa de Node 22.22 ou mais novo. Em `portal-transparencia/`:

```bash
npm ci
cp .env.example .env   # VITE_API_URL aponta para a API
npm run dev            # http://localhost:5173
npm run lint && npm test && npm run build
```

As três últimas verificações também rodam no GitHub Actions a cada push. Os testes usam uma API falsa em memória (`src/test/apiFalsa.ts`); o app em desenvolvimento precisa da API de verdade, e o README dela explica como subir.

Para ver o app sem a API, use `npm run demo`: dados fictícios em memória, entra-se na gestão com um botão, sem senha, e recarregar desfaz tudo. `npm run build:demo` gera a mesma versão em `dist/`. Na Vercel, `npm run build:site` (definido em `vercel.json`) publica o portal na raiz e a demonstração em `/demo`. O código fica em `src/demo` e só é carregado por `main.tsx` nesse modo. **Quando a API ganhar campo ou rota, atualize também `src/demo/api.ts`.**

## Fluxo de branches

1. Crie `feat/<assunto>` ou `fix/<assunto>` a partir de `homologacao`. Uma branch por implementação.
2. Verifique (lint, testes e build), atualize este guia e faça o commit em português, com prefixo `feat:`, `fix:`, `test:`, `docs:` ou `ci:`.
3. Junte em `homologacao` com `git merge --no-ff`.
4. Quando `homologacao` estiver testada por inteiro, junte em `dev`.
5. **Não leve nada para a `main`** sem pedido de Bernardo.
6. **Não altere nem apague `backup/versao-original`.** Ela aponta para a `main` de 30/12/2026 e preserva a versão original para quando a nova chegar à `main`.

Bernardo pediu commits sem abrir pull request.

**Autoria (regra de Bernardo, vale para o app e a API):** todo commit tem Bernardo como autor e o Claude como coautor, inclusive os de merge.

```bash
git config user.name "Bernardo de Moura Medeiros"
git config user.email "bernardomedeiros.profissional@gmail.com"
git config commit.gpgsign false   # a chave do ambiente é do Claude, não de Bernardo
```

A mensagem termina com `Co-Authored-By: Claude <noreply@anthropic.com>` (o nome pode trazer o modelo). Em 31/12/2026 o histórico foi reescrito para seguir a regra: clones anteriores precisam de `git fetch` e de recomeçar a partir de `origin`.

## Mapa do código

| Caminho | Papel |
| :--- | :--- |
| `src/views` | Uma tela por rota, carregada sob demanda (menos o início). |
| `src/components` | Peças do portal. `Estrutura` é cabeçalho e rodapé; `BarraInferior` é o menu de celular e tablet; `Azulejo` é a identidade visual. |
| `src/components/ui` | Botões, estados, campos e janelas sobre React Aria Components. Use estes antes de criar outro. |
| `src/components/graficos` | Os quadros da tela Gráficos, com Nivo. `Base` traz a moldura comum. |
| `src/lib` | Regras sem interface, com testes ao lado. |
| `src/hooks/dados.ts` | Leitura e escrita da API com TanStack Query. Toda escrita passa por `useSalvar`. |
| `src/services` | Axios, token e rotas da API. |
| `src/demo` | API em memória e dados do modo de demonstração. |
| `src/test` | API falsa e `abrir(rota)`, que monta o app inteiro numa rota. |
| `DESIGN.md` | Regras visuais. Leia antes de mexer em cor, tipografia ou gráfico. |

## Decisões que não são óbvias

- **Cor é dado.** Os oito matizes pertencem a órgãos e fornecedores, nunca à posição no ranking. A interface em si só usa tinta e louça.
- **Cor e forma do órgão vêm da API** (`cor` de 1 a 8, `motivo` de 0 a 7). A pessoa escolhe a cor em `CorDoOrgao`, com sugestões de `src/lib/cores.ts`; a API sorteia a forma sem repetir na mesma cor. Fornecedores, e órgãos de uma API antiga, calculam as duas pelo `id`. Passe o objeto inteiro a `identidade`, `vestir` e `<Azulejo de>`, não só o id.
- **A lista completa de despesas fica no navegador.** `/despesas` devolve tudo, e painel, totais, busca e gráficos saem dessa lista. Se a API ganhar busca e paginação, mudam `src/hooks/dados.ts` e a tela Despesas.
- **Meses e gráficos usam `data_despesa`**, o dia em que o gasto aconteceu. `created_at` é só o momento do cadastro e aparece apenas na página da despesa. As despesas anteriores ao campo receberam da API o dia do cadastro. No formulário a data começa vazia, para um gasto antigo não ir parar no mês atual por descuido.
- **Sessão:** o token fica no `localStorage`. Um 401 com token gravado apaga o token e dispara `EVENTO_SESSAO_EXPIRADA`, que avisa a pessoa. `ExigeLogin` protege as rotas de gestão e devolve a pessoa à página pedida.
- **CPF:** sem login, a API manda `***.456.789-**`. O CPF escrito num nome ou numa descrição também chega mascarado. Por isso `SessaoProvider` busca órgãos, fornecedores e despesas de novo ao entrar, ao sair e quando a sessão vence; sem isso, a edição abriria com o número incompleto.
- **Busca igual à da API:** `src/lib/busca.ts` repete a regra de `Pesquisavel`, da API; se as duas divergirem, o link do assistente mostraria outro total. Sem login, nenhum número é procurado dentro de um CPF.
- **Demonstração:** divide o endereço com o portal, então usa outra chave de token (`demo.token`). `DEMONSTRACAO`, em `src/lib/demonstracao.ts`, liga o aviso no topo e a entrada sem senha.
- **Comprovantes de exemplo:** as oito maiores despesas usam fotos prontas, com o valor no nome do arquivo (`src/demo/comprovantes`); as outras, um PDF montado em `src/demo/recibo.ts`. A API tem as mesmas fotos e o mesmo recibo: mude nos dois lugares.
- **Planilha:** `src/lib/planilha.ts` gera um CSV para o Excel em português (`;`, vírgula decimal e marca UTF-8) com tudo o que os filtros acharam. Texto que começa com `=`, `+`, `-` ou `@` ganha um apóstrofo, para não ser executado como fórmula. No app instalado, o arquivo abre a folha de compartilhar.
- **Assistente:** o contrato está em `src/types/assistente.types.ts`, com exemplos em `src/test/assistente.json`, cópia idêntica à de `tests/Fixtures` na API: mude nos dois. Números, tabelas e links vêm prontos no `quadro`; o texto só os explica, e a tela não interpreta Markdown nem link escrito por IA. `conferir` leva sempre a uma tela com os mesmos números, por isso Despesas aceita `de` e `ate` (meses) na URL. `esconderDadosPessoais` retira CPF, e-mail e telefone antes do envio; com separador incomum, só o CPF de dígitos verificadores certos, para não atingir valores e datas. Na demonstração quem responde é `src/demo/assistente.ts`, por regras.
- **Entrada do assistente:** `AssistenteProvider` consulta `GET /assistente` uma vez por visita. Desligado, API antiga ou falha dão no mesmo: a entrada não aparece e nada avisa.
- **Assistente sem login:** as chamadas usam `apiPublica`, que nunca leva o token nem encerra a sessão num 401. Quem troca o `adapter` de `api` precisa trocar o dela também.
- **Resposta do assistente é conferida** por `lerResposta` (Zod, carregado na primeira pergunta). Fora do formato vira mensagem de erro; um link que `rotaPermitida` recusa some, e o conteúdo fica. `PERGUNTAS_FIXAS` precisa do texto exato do contrato: a API as responde sem IA, mesmo sem cota.
- **Política de segurança (CSP):** fica em `vercel.json` e só vale no site publicado. `connect-src` aceita qualquer `https:`, porque o endereço da API é configurável. Uma API em `http://` seria barrada.
- **Rascunho:** se a sessão vence com o formulário de despesa aberto, `useGuardarRascunho` guarda os campos na memória e `useRascunho` os devolve depois do login.
- **Excluir** usa `useExcluir`, não `useSalvar`: a página do registro some quando ele sai da lista, então a navegação acontece antes.
- **Erro inesperado** cai em `LimiteDeErro`, em volta das telas (o menu continua) e do app inteiro. Filtros inválidos na URL são descartados por `filtrosValidos`.
- **App instalado:** o que muda em relação ao navegador fica em `src/lib/aparelho.ts` (abrir arquivo, compartilhar) e em `useBotaoVoltar`. Os links compartilhados usam `VITE_SITE_URL`, porque no app o endereço é `https://localhost`.
- **Dinheiro é somado em centavos** (`somar`), e `repartir` distribui sempre exatamente 100 azulejos.
- **Filtros e ordenação vivem na URL**, para poder voltar, recarregar e compartilhar.
- **CNPJ alfanumérico** é aceito e validado em `src/lib/documento.ts`, com a mesma regra da API.
- **A barra do celular foi escolhida por Bernardo** entre quatro estilos. Ele não gostou da versão branca simples nem da escura. Os outros três ficaram só na branch de estudo `feat/estilos-da-barra`, que não deve ser juntada.

## Armadilhas já encontradas

- `new Date('2026-03-01')` é meia-noite em UTC: no Brasil, cai em 28 de fevereiro e no mês errado. Datas sem hora passam por `data`, `dataLonga`, `chaveDia` ou `chaveMes`, em `src/lib/formato.ts`.
- Ligar o campo de busca direto à URL faz perder letras de quem digita rápido. `CampoBusca` guarda o texto e só grava na URL depois de uma pausa; há teste para isso.
- Não invalide a consulta `comprovante` depois de excluir uma despesa: ela é buscada de novo e volta 404.
- O Nivo não aceita `defs` de tipo próprio na pizza. As fatias usam `url(#fatia-…)` com um `<pattern>` nosso.
- `NumberField` só entrega o valor quando a pessoa sai do campo. Se isso muda a altura da página, o botão de enviar anda no meio do clique e o clique se perde. Por isso `CampoMoeda` tem `guardarLinhaDoErro`. O jsdom não mede layout, então confira esse caso no navegador.
- O `layoutId` do Motion soma a rolagem da página ao movimento: na barra do celular, o marcador entrava voando ao trocar de tela. Por isso `useSeguir`, em `BarraInferior.tsx`, mede a posição na própria barra.
- O NumberFlow não funciona no jsdom; o teste do início o substitui.
- O jsdom não tem `matchMedia` nem `ResizeObserver`; `src/test/setup.ts` cobre os dois.
- O ESLint impede exportar hook e componente no mesmo arquivo, e reatribuir variáveis durante a renderização.
- **Android:** a pasta `android/` é código-fonte e vai para o git; os arquivos que `npx cap sync` copia para ela, não. A API local usa `http://localhost` com `adb reverse`, liberado só no build de desenvolvimento em `android/app/src/debug`. Não declare a permissão `CAMERA` no manifesto: a foto é tirada pelo app de câmera do aparelho, e declarar passa a exigir a permissão.
- Mudar o script do tema em `index.html` exige atualizar o `sha256` em `vercel.json`; `src/test/seguranca.test.ts` mostra o valor novo.
- Importe o Zod de `@/lib/zod`, não de `zod`: o padrão dele testa `new Function`, que a política de segurança barra e registra como violação.
- O arquivo `.env` não vai para o git. Nunca grave chaves no repositório, que é público.

## O que falta

- Testar em um aparelho Android de verdade, com o roteiro do README. O APK de desenvolvimento já compila a partir de um clone limpo.
- Conferir no aparelho o envio de comprovante pela câmera. Os testes cobrem o envio, a desistência e a falha, com a câmera simulada.
- Conferir no aparelho o que só foi testado com os plugins simulados: abrir PDF e imagem no leitor do aparelho, compartilhar um link e a planilha, e o botão voltar (fecha janela, volta de tela, minimiza).
- Criar as telas de troca de senha e de histórico de alterações. A API já oferece as duas (`PUT /me/senha` e `GET /auditoria`).
- Ligar o assistente em produção: pôr `GEMINI_API_KEY` e `ASSISTENTE_ATIVO=true` no serviço da API na Railway e conferir as respostas pelo site. O teste com o Gemini de verdade, na máquina de desenvolvimento, foi feito em 31/12/2026.
- Pôr no README da API e na descrição dos repositórios o endereço público dela, publicada na Railway.
- Trocar o APK público, que ainda é o da versão original.
