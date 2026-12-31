<div align="center">

# Portal da Transparência Mobile

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)

**Veja para onde vai o dinheiro público: por órgão, por fornecedor e mês a mês.**

[Abrir o portal](https://portal-da-transparencia-mobile.vercel.app) · [Testar a gestão, sem senha](https://portal-da-transparencia-mobile.vercel.app/demo/entrar)

![Tela inicial: painel de 100 azulejos coloridos em que cada peça vale 1% do gasto](docs/imagens/inicio.png)

</div>

---

## Visão Geral

O **Portal da Transparência** mostra gastos públicos de um jeito que qualquer pessoa entende. A consulta é aberta; cadastrar, editar e excluir exige login. Os dados vêm da [Portal da Transparência API](https://github.com/bernardommedeiros/Portal-da-Transparencia-API), em Laravel, e são fictícios.

## Telas

| Despesa e comprovante | Gráficos |
| :---: | :---: |
| ![Página de uma despesa, com valor, envolvidos e foto do recibo](docs/imagens/despesa.png) | ![Tela de gráficos, com pizza por órgão e gasto acumulado](docs/imagens/graficos.png) |

| Gestão | Início no celular | Despesas no celular |
| :---: | :---: | :---: |
| ![Edição de um órgão, com escolha da cor](docs/imagens/gestao.png) | <img src="docs/imagens/celular-inicio.png" alt="Início em um celular" width="220"> | <img src="docs/imagens/celular-despesas.png" alt="Lista de despesas em um celular" width="220"> |

## Funcionalidades

| Tela | O que faz |
| :--- | :--- |
| **Início** | Painel de 100 azulejos em que cada peça vale 1% do gasto, dividido por quem gastou ou quem recebeu, com gastos mês a mês e maiores despesas. |
| **Gráficos** | Pizza por órgão ou fornecedor, gasto acumulado, diagrama do dinheiro entre órgãos e fornecedores, mapa de calor por mês e faixas de valor, com filtro de período e órgão. |
| **Despesas** | Busca sem acento, filtros por órgão, fornecedor, mês, valor e comprovante, e ordenação. Tudo fica na URL, então o link pode ser compartilhado. O resultado pode ser baixado em planilha (CSV). |
| **Despesa** | Valor, envolvidos, comprovante na própria página e comparação com gastos de mesma descrição. |
| **Assistente** | Responde perguntas sobre os gastos com os números do portal e um link para conferir. Usa IA e só aparece quando a API está com ele ligado; na demonstração, as respostas são preparadas, sem IA. |
| **Órgãos e Fornecedores** | Ranking por total e uma página para cada um, com a divisão dos gastos. |
| **Gestão** | Com login: cadastro, edição e exclusão, e envio de comprovante por arquivo ou câmera. Aceita CNPJ alfanumérico. |
| **Demonstração** | A gestão inteira com dados fictícios, em `/demo`: sem senha, e recarregar desfaz tudo. |

O CPF de um fornecedor só aparece inteiro para quem tem login.

Tema claro, escuro ou automático conforme o sistema, navegação por teclado e respeito a "reduzir movimento". As decisões visuais estão em [DESIGN.md](portal-transparencia/DESIGN.md).

---

## Stack

- **React 19, TypeScript e Vite 8**
- **Tailwind CSS 4** para estilo e tokens
- **React Aria Components** para campos, seleção, janelas e envio de arquivos acessíveis
- **Nivo** para os gráficos
- **Motion** e **NumberFlow** para animação
- **TanStack Query** e **Axios** para os dados da API
- **React Hook Form** e **Zod** para formulários
- **Phosphor Icons**, **Sonner** e fontes Gabarito e Atkinson Hyperlegible Next
- **Capacitor 8** para Android e câmera
- **Vitest** e **Testing Library** para testes, com GitHub Actions

---

## 🚀 Rodar app e API no computador

**1. API**, em um terminal, com o Docker aberto:
```bash
git clone https://github.com/bernardommedeiros/Portal-da-Transparencia-API.git
cd Portal-da-Transparencia-API
docker compose up --build
```
Espere aparecer `Server running`. A senha do usuário `gestor@example.com` é mostrada nesse mesmo terminal, só na primeira vez. Para rodar sem Docker, siga o [README da API](https://github.com/bernardommedeiros/Portal-da-Transparencia-API#como-rodar).

**2. App**, em outro terminal:
```bash
git clone https://github.com/bernardommedeiros/Portal-da-Transparencia-Mobile.git
cd Portal-da-Transparencia-Mobile/portal-transparencia
npm ci
cp .env.example .env
npm run dev
```
Abra `http://localhost:5173`.

Se você já tem os repositórios clonados, use `git fetch`, `git switch main` e `git pull` no lugar do `git clone`. Se já tem um `.env` antigo no app, substitua-o pelo `.env.example`.

---

## 🌐 Acessos públicos

### 🌎 Na web
- **Portal:** https://portal-da-transparencia-mobile.vercel.app
- **Demonstração da gestão:** https://portal-da-transparencia-mobile.vercel.app/demo/entrar

A Vercel publica as duas juntas, a partir da `main`, com `npm run build:site`.

### 🤖 APK Android
Este APK ainda é o da **versão original**. Para instalar a atual, siga [Rodar no Android](#-rodar-no-android).
- https://drive.google.com/file/d/1dWShJCwFT-0w1S_4oz0ESZuwueSbk6dq/view?usp=drive_link

---

## ⚙️ Instalação e Configuração

### Pré-requisitos
- **Node.js** (v22.22 ou superior)
- **Android Studio Otter (2025.2.1)** ou mais novo (só para rodar no Android)

### 1. Preparação do Ambiente
```bash
# Navegue até o diretório do projeto
cd portal-transparencia

# Instale as dependências com NPM
npm ci
```

### 2. Variáveis de Ambiente
Crie um arquivo `.env` baseado no `.env.example`, apontando para a API:
```env
VITE_API_URL=http://localhost:8000/api
```

---

## 📱 Rodar no Android

A pasta `portal-transparencia/android` é o projeto nativo e **vem no repositório**: não é preciso rodar `npx cap add android`. O Capacitor só copia para dentro dela o build da web e a lista de plugins, a cada `npx cap sync`. Essas cópias não vão para o git.

### Passo 1: Ferramentas
- **Android Studio Otter (2025.2.1) ou mais novo.** No SDK Manager, instale a **Android SDK Platform 36** e o **Android SDK Platform-Tools**.
- **Variáveis de ambiente**, usadas pelo Capacitor no terminal:

| Sistema | `ANDROID_HOME` | `JAVA_HOME` (Java 21 que vem no Android Studio) |
| :--- | :--- | :--- |
| Windows | `C:\Users\SEU_USUARIO\AppData\Local\Android\Sdk` | `C:\Program Files\Android\Android Studio\jbr` |
| macOS | `/Users/SEU_USUARIO/Library/Android/sdk` | `/Applications/Android Studio.app/Contents/jbr/Contents/Home` |
| Linux | `/home/SEU_USUARIO/Android/Sdk` | a pasta `jbr` dentro da instalação do Android Studio |

Coloque também `platform-tools`, que fica dentro do SDK, no `PATH`, para usar o comando `adb`. O arquivo `android/local.properties` não precisa ser criado à mão: o Android Studio o gera, e o terminal usa `ANDROID_HOME`.

### Passo 2: Aparelho ou emulador
- **Aparelho:** ative as opções do desenvolvedor e a **Depuração USB**, conecte o cabo e aceite o aviso na tela. É o melhor jeito de testar a câmera.
- **Emulador:** no Android Studio, abra **Device Manager**, crie um dispositivo com API 34 ou superior e inicie. A câmera dele é simulada.

Confira se ele aparece como `device`:
```bash
adb devices
```

### Passo 3: API
Suba a [API](https://github.com/bernardommedeiros/Portal-da-Transparencia-API) no computador, na porta 8000, e deixe o `.env` com `VITE_API_URL=http://localhost:8000/api`. Depois, faça o `localhost` do Android chegar ao computador:
```bash
adb reverse tcp:8000 tcp:8000
```
Repita esse comando sempre que reconectar o cabo ou reiniciar o emulador.

O acesso por `http://` só vale para `localhost` e só no build de desenvolvimento. Com a API publicada, use o endereço `https://` dela.

### Passo 4: Compilar e instalar
Em `portal-transparencia/`:
```bash
npm run build
npx cap sync android
npx cap run android
```
O endereço da API entra no app durante o `npm run build`. Se mudar o `.env`, repita os três comandos.

Se já existe uma versão antiga do app no aparelho, como a do APK acima, e a instalação falhar por assinatura diferente, desinstale a antiga antes.

Para abrir o projeto no Android Studio, use `npx cap open android`. Para só gerar o APK, rode `./gradlew assembleDebug` dentro de `android/` (no Windows, `gradlew.bat assembleDebug`); ele sai em `android/app/build/outputs/apk/debug/app-debug.apk`.

### Roteiro de teste no aparelho
1. **Abertura:** o app abre, o Início mostra os gastos e o menu de baixo não fica sob a barra do sistema.
2. **Login:** entre com o usuário gestor. A senha aparece no log da API, como explica o README dela.
3. **Câmera:** abra uma despesa, toque em **Tirar foto**, fotografe e confirme. Deve aparecer "Comprovante anexado." e a foto na página, na posição certa.
4. **Cancelar:** toque em **Tirar foto** e volte sem fotografar. Nada deve mudar, e nenhum erro deve aparecer.
5. **Arquivo:** em **Escolher arquivo**, envie um JPG ou PNG e depois um PDF. **Abrir imagem** e **Abrir PDF** devem abrir o arquivo em outro aplicativo do aparelho.
6. **Sem conexão:** rode `adb reverse --remove-all` e tente enviar outra foto. Deve aparecer o aviso de falha de conexão. Rode de novo o comando do Passo 3 ao terminar.
7. **Botão voltar:** com uma janela aberta, ele fecha a janela; nas telas, volta para a anterior; na primeira, minimiza o app.
8. **Compartilhar:** em uma despesa, toque em **Compartilhar**. O link enviado deve começar com o endereço público do site, e não com `https://localhost`.

O app não pede permissão de câmera, e isso é o esperado: a foto é tirada pelo aplicativo de câmera do aparelho.

---

## 💻 Execução Local na Web

### Passo 1: Inicialização do Servidor
1. Abra o terminal.
2. Navegue até a pasta `/portal-transparencia`.
3. Execute o comando `npm run dev`.

### Passo 2: Acessa aplicação
1. Abra o navegador de sua preferência.
2. Acesse o endereço `http://localhost:5173`.

### Sem a API: modo de demonstração
Para ver o app sem subir a API, use `npm run demo` no lugar de `npm run dev`. Ele abre com dados fictícios. Em **Entrar**, um botão dá acesso à gestão, sem senha. Nada sai do navegador, e recarregar a página desfaz as mudanças.

`npm run build:demo` gera essa mesma versão em `dist/`, e `npm run build:site` gera o portal em `dist/` com a demonstração em `dist/demo/`.

---

## 🧪 Testes

Em `portal-transparencia/`, rode `npm run lint`, `npm test` e `npm run build`. As mesmas verificações rodam no GitHub Actions a cada push.

Para continuar o desenvolvimento, comece pelo guia em [AGENTS.md](AGENTS.md).

---

## 📂 Estrutura de Diretórios

| Diretório | Responsabilidade |
| :--- | :--- |
| `src/views` | Uma tela por rota. |
| `src/components` | Peças do portal: painel, listas, gráficos, formulários e estrutura da página. |
| `src/components/ui` | Botões, campos, janelas e estados, feitos sobre React Aria Components. |
| `src/lib` | Regras sem interface: somas, filtros, CPF/CNPJ, formatos e identidade dos azulejos. |
| `src/hooks` | Dados da API, sessão, tema e título da página. |
| `src/services` | Cliente Axios, token e rotas da API. |
| `src/demo` | API em memória e dados fictícios do modo de demonstração. |
| `src/types` | Contratos da API. |
| `src/test` | API falsa e apoio aos testes. |

---

## 🗂️ Versão original

O projeto como era antes da reformulação, só com o app, está guardado na branch [`backup/versao-original`](https://github.com/bernardommedeiros/Portal-da-Transparencia-Mobile/tree/backup/versao-original).

---

## 👨‍💻 Criador

**Bernardo Medeiros**
