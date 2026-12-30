<div align="center">

# Portal da Transparência Mobile

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)](https://capacitorjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)

**Veja para onde vai o dinheiro público: por órgão, por fornecedor e mês a mês.**


</div>

---

## Visão Geral

O **Portal da Transparência** mostra gastos públicos de um jeito que qualquer pessoa entende. A consulta é aberta; cadastrar, editar e excluir exige login. Os dados vêm da [Portal da Transparência API](https://github.com/bernardommedeiros/Portal-da-Transparencia-API), em Laravel, e são fictícios.

## Funcionalidades

| Tela | O que faz |
| :--- | :--- |
| **Início** | Painel de 100 azulejos em que cada peça vale 1% do gasto, dividido por quem gastou ou quem recebeu, com gastos mês a mês e maiores despesas. |
| **Gráficos** | Pizza por órgão ou fornecedor, gasto acumulado, diagrama do dinheiro entre órgãos e fornecedores, mapa de calor por mês e faixas de valor, com filtro de período e órgão. |
| **Despesas** | Busca sem acento, filtros por órgão, fornecedor, mês, valor e comprovante, e ordenação. Tudo fica na URL, então o link pode ser compartilhado. |
| **Despesa** | Valor, envolvidos, comprovante na própria página e comparação com gastos de mesma descrição. |
| **Órgãos e Fornecedores** | Ranking por total e uma página para cada um, com a divisão dos gastos. |
| **Gestão** | Com login: cadastro, edição e exclusão, e envio de comprovante por arquivo ou câmera. Aceita CNPJ alfanumérico. |

Tema claro e escuro, navegação por teclado e respeito a "reduzir movimento". As decisões visuais estão em [DESIGN.md](portal-transparencia/DESIGN.md).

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

## 🌐 Acessos públicos

### 🌎 Domínio na Web
- https://portal-da-transparencia-mobile.vercel.app

### 🤖 APK android - disponível para instalação em dispositivos Android
- https://drive.google.com/file/d/1dWShJCwFT-0w1S_4oz0ESZuwueSbk6dq/view?usp=drive_link

---

## ⚙️ Instalação e Configuração

### Pré-requisitos
- **Node.js** (v22.22 ou superior)
- **Android Studio** (para emulação Android)

### 1. Preparação do Ambiente
```bash
# Navegue até o diretório do projeto
cd portal-transparencia

# Instale as dependências com NPM
npm i
```

### 2. Variáveis de Ambiente
Crie um arquivo `.env` baseado no `.env.example`, apontando para a API:
```env
VITE_API_URL=http://localhost:8000/api
```

---

## 📱 Emulação no Android Studio

Antes de abrir o projeto no Android Studio, é necessário garantir que o seu ambiente de desenvolvimento nativo está configurado corretamente.

### Passo 1: Variáveis de Ambiente do Sistema (ANDROID_HOME)
Para que o Capacitor consiga compilar o projeto, o seu sistema operacional precisa saber onde o Android SDK está instalado. 

Configure a variável de ambiente `ANDROID_HOME` apontando para o diretório do SDK:
* **Windows:** `C:\Users\SEU_USUARIO\AppData\Local\Android\Sdk`
* **macOS:** `/Users/SEU_USUARIO/Library/Android/sdk`
* **Linux:** `/home/SEU_USUARIO/Android/Sdk`

### Passo 2: Arquivo local.properties
Normalmente, o Android Studio gera este arquivo automaticamente. Porém, é recomendado criá-lo ou verificar sua existência.

Na pasta `android/` do seu projeto, verifique se o arquivo `local.properties` existe. Caso não exista, crie-o e adicione o caminho do seu SDK:

```properties
# Exemplo para macOS/Linux:
sdk.dir=/Users/SEU_USUARIO/Library/Android/sdk

# Exemplo para Windows:
sdk.dir=C\:\\Users\\SEU_USUARIO\\AppData\\Local\\Android\\Sdk
```

### Passo 3: Configuração Nativa no Android Studio
- Clique em Open (Abrir) e selecione especificamente a pasta /portal-transparencia/android do seu projeto.
- Aguarde o Android Studio realizar a sincronização inicial do Gradle. Isso pode levar alguns minutos na primeira vez, pois ele fará o download das dependências nativas.
  
### Passo 4: Configurando Dispositivo Virtual (AVD)
- Acesse Tools > Device Manager (Gerenciador de Dispositivos).
- Clique em Create Device (Criar Dispositivo).
- Selecione um perfil de hardware (utilizei o Pixel 2 e Pixel 4 para validação).
- Escolha uma imagem de sistema (System Image) com API 34 ou superior e finalize a criação do emulador.
- Inicie o emulador.

### Passo 5: Build e Execução
Com o emulador aberto e as configurações validadas, execute os comandos abaixo no diretório raiz para compilar a aplicação e enviá-la ao Android:
```bash
# Build da aplicação Web
npm run build

# Sincronização Capacitor
npx cap sync

# Deploy para o emulador
npx cap run android
```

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
Para ver o app sem subir a API, use `npm run demo` no lugar de `npm run dev`. Ele abre com dados fictícios. Em **Entrar**, qualquer e-mail válido e qualquer senha dão acesso à gestão; não use os seus. Nada sai do navegador, e recarregar a página desfaz as mudanças.

`npm run build:demo` gera essa mesma versão em `dist/`.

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

## 👨‍💻 Criador

**Bernardo Medeiros**
