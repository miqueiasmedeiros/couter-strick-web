# Salitre

FPS tático original para navegador: rounds, economia, granadas, carga para plantar ou desarmar e bots.

## Como jogar

Abra `index.html` no Chrome, Edge ou Firefox (com dois cliques). Não precisa instalar nada nem ter internet.

Agachar é na tecla C, e não no Ctrl, porque Ctrl+W fecharia a aba do navegador.

## Onde mexer

| Arquivo | O que tem |
| --- | --- |
| `js/map.js` | Mapa em texto (`S.MAP_ROWS`), colisão e navegação dos bots |
| `js/sim.js` | Armas (`S.WEAPONS`), loja, tempos e dinheiro (`S.RULES`), dificuldade (`S.DIFF`) |
| `js/bots.js` | Comportamento dos bots |
| `js/render.js` | Motor gráfico WebGL2 |
| `js/models.js` | Armas e personagens 3D |
| `js/fx.js`, `js/audio.js` | Efeitos e sons gerados por código |
| `js/hud.js`, `js/main.js` | Interface, controles, câmera e laço do jogo |
