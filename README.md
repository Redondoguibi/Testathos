# Eldora • Os Três Selos

RPG de ação 3D em português. Baixe [Eldora.html](https://github.com/Redondoguibi/Testathos/raw/refs/heads/main/Eldora.html) e abra o arquivo em um navegador moderno com WebGL. Tudo está incluído no HTML. A versão em arquivos separados abre pelo `index.html`.

![Cavaleiro na trilha de Eldora](vale.png)

## Aventura

Siga a seta sob o minimapa. Derrote os guardiões dos três portais dourados, escolha uma bênção por selo e entre na fortaleza vermelha. O Rei da Névoa dispara projéteis em leque. Saia dos círculos vermelhos antes do golpe. Cada baú concede duas poções e mais dois pontos de dano de espada.

| Ação | Comando |
| --- | --- |
| Andar | WASD ou setas |
| Câmera | Arrastar, R/E para girar e roda para zoom |
| Espada | J (segure para repetir) ou clique |
| Pulso arcano | Q |
| Esquiva | Espaço |
| Poção | F |
| Mapa e mochila | M e I |
| Pausa, som e novo mundo | Esc |

No celular, mova o controle à esquerda e toque nos ícones de ação à direita. Arraste o cenário para girar a câmera.

O progresso é salvo no armazenamento local do navegador. Inimigos feridos recuperam a vida ao recarregar. Inimigos derrotados continuam mortos. Trocar de navegador, endereço ou caminho do arquivo pode mudar o acesso ao salvamento. Para uma origem estável, use um servidor local.

## Desenvolvimento

Edite `index.html`, `game.js` e `style.css`. Execute `python portable.py` para atualizar a edição portátil. Three.js r160 e as fontes Inter e Cinzel estão em `vendor/` com suas licenças.

Para verificar a campanha, execute `python -m http.server 8100 --bind 127.0.0.1` na raiz. Com Playwright para Python e Chromium em `/usr/bin/chromium`, rode `python tests/journey.py` em outro terminal. O teste usa o navegador para carregar a página e operar menus e avança a simulação em passos fixos durante a travessia e os combates.

A geração conecta os pontos principais por seis trilhas e exclui árvores e rochas da faixa de passagem. A semente controla o relevo, os portais laterais e a distribuição da vegetação. As malhas repetidas são agrupadas por geometria e material com InstancedMesh.

## Arte e verificação visual

A iluminação do vale combina o sol baixo, luz de recorte, sombras filtradas e névoa. O renderizador usa texturas geradas em canvas, malhas de armadura articuladas e um passe de bloom em um quarto da largura e da altura da cena. O HUD permanece em HTML. A sequência aleatória usada para pintar materiais e gerar detalhes é independente da sequência do mapa.

![Rei da Névoa na entrada da fortaleza](fortaleza.png)

Com o mesmo servidor e dependências do teste de campanha, rode `python tests/visual.py /tmp/eldora` para capturar a entrada do vale, os três portais e a fortaleza na semente 245442. O teste verifica erros do WebGL e do navegador. Compare as imagens para inspecionar a luz, os materiais e a legibilidade dos personagens.
