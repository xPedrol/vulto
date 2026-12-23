# Vulto: roteiro

**Conceito em uma frase:** um metal que aceita qualquer forma, contado por quem o encontrou.

**Objetivo e CTA:** a pessoa dá uma ordem ao metal. Escreve uma palavra, os fragmentos a formam, e ela guarda a imagem ("Dar uma ordem", "Formar", "Guardar imagem"). Nada é enviado. Tecnologia fictícia.

**O nome:** vulto é a silhueta que mal se vê, o volume de um corpo e a escultura feita para ser vista de todos os lados ("escultura de vulto").

**O mundo do tema:** concreto de fôrma, fresta de luz, laje em caixão, pedestal, registro de ocorrência, chapa, aço escovado, limalha, véu.

**Fio condutor:** a mesma matéria. Os mesmos 60 mil fragmentos fazem todas as peças, da primeira à última tela. Nenhum é criado ou apagado: cada um é um triângulo real da superfície, que ganha espessura quando se solta e volta a ser pele quando pousa.

**Motivo gráfico:** a fresta. Uma linha vermelha vertical dentro de uma massa preta. É o contador do carregamento, o vão das letras do logotipo, a luz do portal, o cursor do campo final.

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
- **Voz:** registro de vigia. Frase curta, fato seco, nada explicado.
- **Trocado na revisão contra o genérico:** saíram a fonte condensada alta (já usada em dois projetos), a mono "de laboratório", os rótulos com numeração, as partículas de luz e a esfera de metal líquido.

## Linguagem de movimento
Peso. As coisas grandes demoram a sair do lugar e param de uma vez. `cubic-bezier(.7,0,.15,1)`, 0,9 a 1,6 s.
1. A câmera nunca corta: é um percurso só, do salão ao poço.
2. A rolagem é o relógio da matéria. Subir a página desfaz.
3. Cada mudança de forma tem um modo próprio (erosão, implosão, queda, enxame, montagem por camadas).
4. Títulos abrem pela largura da letra, como fresta.
Nunca se movem: a frase que está sendo lida e os botões.

**Tecnologia visual:** 3D em tempo real (three.js, shaders próprios). Peças e ambientes modelados por código no Blender (`3d/`), luz indireta calculada no Cycles e dividida em grupos que acendem e apagam. Feixe volumétrico com sombra dos fragmentos, piso molhado com reflexo real.
**Momentos-assinatura:** segurar o rosto até ele romper; escrever uma palavra e o metal obedecer.
**Som:** pedido no briefing. Todo sintetizado no navegador, ligado ao movimento da matéria. Botão e tecla M.

## Seções
1. **Salão (abertura).** Ponto de fuga central. As letras de concreto pendem no fundo, acima da figura velada; o feixe desce do teto sobre ela. Rolar aproxima a câmera e as letras sobem para dentro do teto.
```
+--------------------------------+
| V  U  L  T  O   (concreto, 8 m)|
|          |feixe|               |
|          figura                |
| Um metal que aceita            |
| qualquer forma.                |
| Inclusive a sua.   [Dar ordem] |
+--------------------------------+
```
2. **Três matérias (manifesto).** A figura se desfaz e a câmera atravessa a nuvem de lascas. Três frases, uma de cada vez, em cantos diferentes.
```
| A pedra                        |
| esperou o cinzel.              |
|                 O ferro        |
|                 esperou o fogo.|
|   ESTE METAL NÃO ESPERA.       |
```
3. **Um grão.** Um fragmento só, em macro, girando com o cursor. Texto estreito no canto de baixo.
4. **Registro (pinada, seis dias).** O número do dia é projetado em luz na parede do fundo. A mesma matéria: bloco, cadeira, mão, coração que bate, figura velada, porta. Cada dia com câmera e enquadramento próprios. No fim a porta abre e a câmera passa.
```
|  DIA 40 (luz na parede)        |
|        mão, 4 m                |
|               Copiou a mão que |
|               a tocou.         |
```
5. **Rosto.** Do outro lado há um poço redondo. Um rosto colossal com cabelo de prismas, à direita; o texto fica à esquerda. Segurar rompe, soltar refaz.
6. **Depois dela.** A câmera sobe o poço, a matéria vira hélice em volta. Quatro frases, uma por anel.
7. **Dê uma ordem (final).** A pessoa escreve, o metal forma a palavra. Guardar imagem. Rodapé curto.

## Interface fixa
Logotipo à esquerda, som à direita. Mais nada.

## Celular, acessibilidade e desempenho
- Dois conjuntos de peças: 60 mil fragmentos no computador, 22 mil no celular.
- A qualidade cai sozinha se faltar quadro: resolução, reflexo, passos do feixe.
- Movimento reduzido: sem rolagem suave, sem balanço de câmera, troca direta entre estados.
- Sem WebGL 2: uma imagem da própria cena na abertura e todo o texto.

## Restrições
Nenhum filme, jogo ou marca é citado. Nenhum modelo de terceiros. Aviso de ficção no rodapé.
