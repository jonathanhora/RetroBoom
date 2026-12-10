# Retro Boom — pré-venda

Página de pré-venda com a caixa de som em 3D (Three.js) que acompanha o scroll (GSAP ScrollTrigger).

## Arquivos

- `index.html` — estrutura e textos
- `css/style.css` — estilos
- `js/main.js` — modelo 3D, poses por seção, botões da caixa, notas em pixel e áudio chiptune
- `js/pixel.js` — pixel art 16 bits: céu animado da hero, estrelas da seção Jogo e sprites
- `assets/marca.svg` — marca (também é o favicon), criada no Figma
- `assets/og-image.png` — imagem de compartilhamento 1200×630, exportada do Figma

## Como abrir

Dois cliques no `index.html`. O Three.js e o GSAP vêm da internet, então é preciso estar conectado.
Também funciona com Live Server ou `npx serve`.

## Onde mexer

- Posição da caixa em cada seção: `const DESK` (desktop) e `const MOB` (celular) em `js/main.js`
- Acabamentos: `const FINISH` em `js/main.js`
- Músicas e modos: `const TRACKS` e `const MODES` em `js/main.js`
- Ficha técnica e preço: seções `#ficha` e `#prevenda` em `index.html`
- O formulário não envia nada ainda: ligue o `submit` de `#f` em `js/main.js` ao seu serviço de e-mail
