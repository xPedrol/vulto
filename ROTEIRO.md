# Vulto: roteiro

**Conceito em uma frase:** um metal que aceita qualquer forma, contado por quem o encontrou.

**Objetivo e CTA:** a pessoa chega perto, desmancha, entra, e no fim descobre que quem observava era ele ("Chegar mais perto", "Voltar ao início", "Baixar imagem"). Nada é enviado. Tecnologia fictícia.

**O nome:** vulto é a silhueta que mal se vê, o volume de um corpo e a escultura feita para ser vista de todos os lados ("escultura de vulto").

**O mundo do tema:** concreto de fôrma, fresta de luz, laje em caixão, pedestal, registro de ocorrência, chapa, aço escovado, limalha, véu.

**Fio condutor:** a mesma matéria. Os mesmos 60 mil fragmentos fazem todas as peças, da primeira à última tela. Nenhum é criado ou apagado: cada um é um triângulo real da superfície, que ganha espessura quando se solta e volta a ser pele quando pousa.

**Motivo gráfico:** a fresta. Uma linha vermelha vertical dentro de uma massa preta. É o contador do carregamento, o vão das letras do logotipo, a luz do portal, a primeira abertura dos olhos.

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
5. Os olhos são a exceção: não obedecem à rolagem. Abrem, piscam e procuram o cursor no próprio tempo.
Nunca se movem: a frase que está sendo lida e os botões.

**Tecnologia visual:** 3D em tempo real (three.js, shaders próprios). Peças e ambientes modelados por código no Blender (`3d/`), luz indireta calculada no Cycles e dividida em grupos que acendem e apagam. Feixe volumétrico com sombra dos fragmentos, piso molhado com reflexo real.
**Momentos-assinatura:** ver uma única lasca se abrir e mostrar como funciona; segurar o rosto até ele romper; apagar a luz e ver o rosto abrir os olhos.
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
7. **A luz (penúltima, 3 telas).** Ainda diante do rosto, "O último a sair apaga a luz." No dia 97 ninguém quis apagar; agora a rolagem apaga. As galerias se desligam de cima para baixo, com um estalo de chave cada, depois o chão vermelho, e o feixe por último. Fica tudo preto. Então o rosto, que foi esculpido de olhos fechados, abre os olhos: primeiro uma fresta, depois inteiros, vermelhos, seguindo o cursor. Dá para ouvir as batidas do dia 41. Sem texto.
```
|                                |
|          -o-      -o-          |
|                         /      |
|                        /       |
```
8. **A volta (última, 3,9 telas).** Os olhos fecham e o rosto se solta em brasas, que passam por quem está vendo. "Hora de voltar." A câmera vira com elas e atravessa a porta no escuro. O feixe acende no salão, e as mesmas lascas remontam a figura velada no pedestal, dos pés à cabeça. A câmera recua até o quadro exato da abertura: "Ainda tem alguém aqui." responde ao "Havia alguém aqui." do começo. A cada 8 a 12 segundos de luz, ela falha por quase cinco: primeiro o escuro inteiro, depois os olhos embaixo do véu, que só aparecem aí. "Voltar ao início" recomeça sem corte, porque o último quadro é igual ao primeiro.
```
|   V  U  L  T  O                |
|          |feixe|               |
|          figura                |
| Ainda tem                      |
| alguém aqui. [Início] [Imagem] |
```
   Este final substituiu dois: escrever uma palavra e escolher a hora do dia (ponte, abrigo e barco). Os dois abriam assunto novo na hora de fechar.

## Interface fixa
Logotipo à esquerda, som à direita. Mais nada.

## Celular, acessibilidade e desempenho
- Dois conjuntos de peças: 60 mil fragmentos no computador, 22 mil no celular.
- A qualidade cai sozinha se faltar quadro: resolução, reflexo, passos do feixe.
- Movimento reduzido: sem rolagem suave, sem balanço de câmera, troca direta entre estados, olhos parados, sem falha de luz no fim.
- Sem WebGL 2: uma imagem da própria cena na abertura e todo o texto, com uma descrição curta de cada cena.

## Restrições
Nenhum filme, jogo ou marca é citado. Nenhum modelo de terceiros. Aviso de ficção no rodapé.
