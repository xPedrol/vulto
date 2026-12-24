# Vulto

Experiência 3D sobre um metal programável fictício. O conceito, a identidade e as seções estão em [ROTEIRO.md](ROTEIRO.md).

## Abrir

```
node servidor.mjs
```

Depois, `http://localhost:5191`. Precisa ser por HTTP: aberto direto do disco (`file://`), o navegador bloqueia os módulos.

Não há instalação nem compilação. Para publicar, basta copiar `index.html`, `css`, `js`, `img`, `fontes`, `modelos` e `vendor` para qualquer hospedagem de arquivos. O site está no GitHub Pages, em https://xpedrol.github.io/vulto/, e atualiza a cada envio para a `main`. Se mudar de endereço, troque `og:url` e `og:image` em `index.html`.

## Controles

- Rolar move a câmera e o tempo da matéria. Voltar desfaz.
- O cursor levanta as lascas. Segurar o botão (ou a barra de espaço, na seção do rosto) desmancha a peça a partir do ponto tocado; soltar remonta em uns quatro segundos.
- No escuro, os olhos seguem o cursor. Em tela de toque, olham em volta sozinhos.
- `M` liga e desliga o som.

## Pastas

| Pasta | O que tem |
|---|---|
| `js/principal.js` | laço, luzes, câmera, interação |
| `js/roteiro.js` | percurso da câmera e passagens da matéria, em alturas de tela |
| `js/metal.js` | fragmentos: cada um é um triângulo real da peça; e o aço das peças mecânicas |
| `js/lasca.js` | a lasca que se abre: tampas, antena, ímãs, anéis, mapa |
| `js/cenario.js` | salão, silo, reflexo do piso |
| `js/pos.js` | feixe volumétrico, foco, brilho, cor final |
| `js/som.js` | som sintetizado |
| `js/toque.js` | a marca do cursor na pele do metal: pinta o caminho e esfria aos poucos |
| `js/olhos.js` | os olhos que abrem no escuro: no rosto e embaixo do véu |
| `3d/` | código que esculpe as peças e assa a luz no Blender |

Para refazer uma peça: `bash 3d/r.sh pecas.py mao` ou `bash 3d/r.sh lasca.py aro` (o caminho do Blender está em `3d/r.sh`). `3d/previa` guarda os arquivos intermediários; o site não usa. Só `vulto4.blend` é necessário para reexportar a figura.

## A régua da rolagem

Tudo em `js/roteiro.js` usa `x`, medido em alturas de tela. Em `x = 7` esse relógio para, e as próximas 8,8 telas (`DURA`, em `js/lasca.js`) correm dentro da lasca, na régua `u`. No HTML, os textos do percurso usam `data-x` e os de dentro da lasca usam `data-m`.

A luz do final também está lá: `APAGA` diz em que ponto cada anel de galerias desliga, `OLHOS` quando os olhos abrem e fecham, `ACENDE` quando o feixe volta no salão e `FECHO` onde começa o último quadro. A última linha do percurso da câmera precisa continuar igual à primeira, para "Voltar ao início" recomeçar sem corte. O tempo entre as falhas de luz está em `pane`, em `js/principal.js`.

## Opções na URL

- `?q=alto`, `?q=medio`, `?q=leve`: força a qualidade.
- `?sem3d`: versão sem WebGL.
- `?teste`: expõe `window.__v` para inspeção.

## Licenças

three.js e Lenis: MIT. Anybody e Instrument Sans: SIL OFL (textos em `fontes/`). Modelos, texturas, luz e som foram feitos para o projeto.
