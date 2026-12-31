# Sistema visual

## Ideia

Um painel de 100 azulejos em que cada peça vale 1% do gasto. A referência são os painéis geométricos da arquitetura pública de Brasília; os oito motivos foram desenhados para este projeto. O painel responde à pergunta do cidadão numa frase: "De cada R$ 100 gastos, R$ 19 foram para…".

## Regras

1. **Cor é dado.** A interface usa só tinta (`--tinta`) e louça (`--louca`). Os oito matizes pertencem a órgãos e fornecedores.
2. **A identidade é fixa**, nunca segue a posição no ranking. No órgão, a cor é escolhida no cadastro e a forma é sorteada entre as que ainda não aparecem naquela cor. No fornecedor, as duas saem do id. Filtrar não repinta ninguém (`src/lib/azulejo.ts`).
3. **Cor nunca vem sozinha.** Cada identidade tem cor e motivo, e o nome vem sempre escrito ao lado. Dois órgãos podem ter a mesma cor, mas com motivos diferentes. A escolha é entre as oito cores da paleta, que já foram verificadas; cor livre quebraria o contraste e o tema escuro.
4. **O painel mostra no máximo nove grupos.** Com mais que isso, ficam os oito maiores e uma peça neutra soma o resto.
5. **Informar sem acusar.** As comparações dizem a posição de um gasto, não se ele está certo ou errado.
6. **Movimento com função.** As peças giram ao montar o painel e ao trocar a divisão. Com "reduzir movimento" ligado, o painel aparece pronto.

## Tipografia

- **Gabarito** (de um estúdio brasileiro) em títulos e em valores, com algarismos tabulares pela classe `numeros`.
- **Atkinson Hyperlegible Next** no texto, por ter letras fáceis de distinguir em baixa visão.

## Cores

A paleta foi verificada para daltonismo entre vizinhos na ordem fixa, em tema claro e escuro. Amarelo e azul-céu ficam abaixo de 3:1 contra o fundo claro, por isso dependem da regra 3. Ao mudar um matiz em `src/index.css`, verifique de novo os dois temas e o contraste de `--az-N-t` sobre `--az-N`.

## Gráficos

- Cada quadro abre com uma frase que diz o achado; o desenho comprova.
- Na pizza, as fatias são revestidas com o azulejo de cada órgão ou fornecedor. São no máximo seis fatias; o resto vira "Outros".
- No diagrama de caminho, só os órgãos têm cor. Os fornecedores ficam em tinta, para a mesma cor não significar duas coisas.
- O mapa de calor usa um matiz só, do claro ao forte.
- Os gráficos têm os números em texto: na legenda, numa tabela ou no próprio quadro.

## Componentes

- Área de toque mínima de 44 px em botões e campos. Raio de 8 px em controles e 14 px em painéis.
- Campos sempre com rótulo visível; o erro aparece junto do campo e diz como resolver.
- Em telas menores, a navegação é uma fileira de azulejos claros, de ponta a ponta. O da tela atual é pintado, desliza até o item tocado e o desenho gira ao assentar. Na tela ativa, o nome some suavemente e o ícone centraliza em destaque; nos demais itens, os nomes permanecem visíveis. O dourado dele (`--atual`) é só da barra e não é a cor Ipê dos órgãos: no tema claro é um mel suave; no escuro, um dourado fechado.
- Janelas sobem do rodapé no celular e ficam no centro em telas maiores.
- Filtros e ordenação vivem na URL, para poder voltar, recarregar e compartilhar.
