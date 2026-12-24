# Vulto: roteiro

**Conceito em uma frase:** um metal que aceita qualquer forma, contado por quem o encontrou.

**Objetivo e CTA:** a pessoa escolhe a hora e o metal vira o que aquela hora pede. Começa na hora real de quem está vendo ("Ver a forma de agora", "Voltar para agora", "Baixar imagem"). Nada é enviado. Tecnologia fictícia.

**O nome:** vulto é a silhueta que mal se vê, o volume de um corpo e a escultura feita para ser vista de todos os lados ("escultura de vulto").

**O mundo do tema:** concreto de fôrma, fresta de luz, laje em caixão, pedestal, registro de ocorrência, chapa, aço escovado, limalha, véu.

**Fio condutor:** a mesma matéria. Os mesmos 60 mil fragmentos fazem todas as peças, da primeira à última tela. Nenhum é criado ou apagado: cada um é um triângulo real da superfície, que ganha espessura quando se solta e volta a ser pele quando pousa.

**Motivo gráfico:** a fresta. Uma linha vermelha vertical dentro de uma massa preta. É o contador do carregamento, o vão das letras do logotipo, a luz do portal, o pegador da régua do dia.

## Identidade

| Nome | Hex | Papel |
|---|---|---|
| Breu | `#060607` | o lugar |
| Grafite | `#1A1B1E` | massa de concreto na sombra |
| Aço | `#9BA1A8` | metal, texto secundário |
| Osso | `#E9E6E1` | texto |
| Alarme | `#E3121B` | a fresta, o feixe, a ação |
| Brasa | `#4A0306` | vermelho na penumbra |

- **Logotipo próprio:** cinco monólitos quase cheios, cada letra aberta só por frestas. Existe em SVG e em concreto, com quase oito metros de altura.
- **Tipo:** Anybody (largura variável de 50 a 150, peso até 900) nos títulos: a letra se comprime e se alarga, como o metal. Instrument Sans condensada no texto.
- **Voz:** frase curta e concreta. Onde o texto explica (a abertura e a lasca por dentro), diz o que é e como funciona. Onde o metal muda de forma, a cena mostra a forma e o texto conta o que aconteceu em volta, sem nomeá-la: "Passou a noite sozinho. De manhã, ouvimos batidas." Nada de "ele é" ou "virou". A descrição direta existe só para leitor de tela e para a versão sem 3D (classe `cena`).
- **Trocado na revisão contra o genérico:** saíram a fonte condensada alta (já usada em dois projetos), a mono "de laboratório", os rótulos com numeração, as partículas de luz e a esfera de metal líquido.

## Linguagem de movimento
Peso. As coisas grandes demoram a sair do lugar e param de uma vez. `cubic-bezier(.7,0,.15,1)`, 0,9 a 1,6 s.
1. A câmera nunca corta: é um percurso só, do salão ao poço.
2. A rolagem é o relógio da matéria. Subir a página desfaz.
3. Cada mudança de forma tem um modo próprio (erosão, implosão, queda, enxame, montagem por camadas).
4. Títulos abrem pela largura da letra, como fresta.
Nunca se movem: a frase que está sendo lida e os botões.

**Tecnologia visual:** 3D em tempo real (three.js, shaders próprios). Peças e ambientes modelados por código no Blender (`3d/`), luz indireta calculada no Cycles e dividida em grupos que acendem e apagam. Feixe volumétrico com sombra dos fragmentos, piso molhado com reflexo real.
**Momentos-assinatura:** ver uma única lasca se abrir e mostrar como funciona; segurar o rosto até ele romper; arrastar o dia e ver a ponte virar abrigo e o abrigo virar barco.
**Som:** pedido no briefing. Todo sintetizado no navegador, ligado ao movimento da matéria. Botão e tecla M.

## Seções
1. **Salão (abertura).** Ponto de fuga central. As letras de concreto pendem no fundo, acima da figura velada; o feixe desce do teto sobre ela. Rolar aproxima a câmera e as letras sobem para dentro do teto.
```
+--------------------------------+
| V  U  L  T  O   (concreto, 8 m)|
|          |feixe|               |
|          figura                |
| Vulto é um metal programável.  |
| Ele se desfaz em lascas e volta|
| no que for preciso. [Ver agora]|
+--------------------------------+
```
2. **A nuvem.** A figura se desfaz e a câmera atravessa a nuvem de lascas. Três frases, uma de cada vez, em cantos diferentes.
```
| HAVIA ALGUÉM                   |
| AQUI.                          |
|                        NINGUÉM |
|                    FOI EMBORA. |
| CADA LASCA SABE VOLTAR.        |
```
3. **Uma delas.** Uma lasca sai da nuvem e se aproxima girando, até ocupar a tela.
4. **Dentro da lasca (8,8 telas).** A emenda em Y acende e o triângulo se abre. Tudo cabe nele: a antena deitada em volta dos anéis, um ímã em cada ponta, o núcleo no meio. Cada peça mostra o que faz enquanto o texto diz em uma frase. Peça de um lado, texto do outro.
```
| CASCA   seis tampas viram na dobradiça      |
| ANTENA  a lasca deita, o feixe acende o anel|
| ÍMÃS    três vizinhas encaixam e soltam     |
| ANÉIS   os anéis se armam, a câmera entra   |
| MAPA    o núcleo abre: miniatura da estátua |
```
   A miniatura também é feita de lascas. A câmera entra na vermelha, que é ela mesma, e volta para a nuvem: "Todas têm o mesmo mapa."
5. **Registro (pinada, seis dias).** O número do dia é projetado em luz na parede do fundo. A mesma matéria: bloco, cadeira, mão, coração que bate, figura velada, porta. Cada dia com câmera e enquadramento próprios. No fim a porta abre e a câmera passa.
```
|  DIA 40 (luz na parede)        |
|        mão, 4 m                |
|       Um técnico encostou nele |
|       sem luva. O metal copiou |
|       até a cicatriz.          |
```
6. **Rosto.** Do outro lado há um poço redondo. Um rosto colossal com cabelo de prismas, à direita; à esquerda, "Lembra alguém?". Segurar desmancha a partir do ponto tocado, soltar refaz devagar. O gesto vale para todas as peças; de longe, a câmera quase não treme.
7. **Um dia de uso (6,2 telas).** Uma história de três frases, no mesmo poço, contada pelo que faltava. "De manhã, faltava chão": uma ponte entre as galerias, com o sol entrando inclinado pela claraboia. "À tarde, faltava teto": a ponte desce com a chuva e vira abrigo, com bancos e uma lanterna. "À noite, sobrava água": o poço alagou e o telhado virou casco. O nível da água, o reflexo e a chuva são reais na cena.
8. **Agora (final).** A cena vai para a hora de quem está vendo: "Agora, 21h52. Já não dá pé." O texto nunca diz a forma, porque a imagem já mostra: é o que alguém falaria ali ("Não olhe para baixo." na ponte, "Cabe mais um." no abrigo). Uma régua de 24 horas, das 6h às 6h, com a fresta vermelha como pegador. Arrastar o dia muda peça, luz, chuva e água juntas. O metal nunca para no meio: perto das trocas (12h e 18h) ele assenta na forma da hora. Voltar para agora, baixar imagem, rodapé curto.
```
|        a forma da hora         |
| Agora, 21h52.                  |
| Já não dá pé.                  |
| |--|--|--|--|--|--|--#--|--|--||
| manhã    tarde    noite        |
| Arraste a hora.  [Baixar imagem]|
```

## Interface fixa
Logotipo à esquerda, som à direita. Mais nada.

## Celular, acessibilidade e desempenho
- Dois conjuntos de peças: 60 mil fragmentos no computador, 22 mil no celular.
- A qualidade cai sozinha se faltar quadro: resolução, reflexo, passos do feixe.
- Movimento reduzido: sem rolagem suave, sem balanço de câmera, troca direta entre estados, chuva parada como numa foto.
- Sem WebGL 2: uma imagem da própria cena na abertura e todo o texto. A régua da hora continua funcionando, só com as frases.

## Restrições
Nenhum filme, jogo ou marca é citado. Nenhum modelo de terceiros. Aviso de ficção no rodapé.
