# Eldora • Crônicas do Reino

[Baixar o jogo em um arquivo HTML](https://github.com/Redondoguibi/Testathos/raw/refs/heads/main/Eldora.html)

Abra `Eldora.html` em um navegador com WebGL. Todas as texturas, fontes, scripts e a arte da capa estão incluídos. O jogo funciona offline. Em dispositivos com menos recursos, escolha **Opções → Gráficos leves** antes de jogar.

![Menu de Eldora](menu.png)

## Um reino para explorar

Comece no vale. Siga as estradas para oeste até a Serra de Nival ou para leste até as Terras de Brasa. O mundo é contínuo e as novas partidas usam o mesmo mapa. O personagem conserva o equipamento, as bênçãos e a vida entre regiões.

Abra o diário com **L** ou toque no título da missão. Acompanhar outra aventura muda a bússola. Você pode cumprir os objetivos em qualquer ordem.

| Aventura | Objetivo |
| --- | --- |
| Os Três Selos | Derrote os guardiões dos portais e o Rei da Névoa. |
| Luzes do Norte | Passe oito segundos dentro de cada círculo azul, elimine as sentinelas e enfrente a Rainha da Geada. |
| Coração de Cinzas | Use o pulso arcano duas vezes perto de cada forja, vença a guarda e enfrente o Senhor das Cinzas. Saia dos círculos vermelhos antes da explosão. |
| A cura de Mira | Recolha as cinco ervas verdes das estradas e entregue-as a Mira no vale. A recompensa acrescenta 25 pontos à vida máxima. |

Cada objetivo regional concluído antes de um chefe dá uma escolha de bênção. Cada um dos 12 baús concede duas poções e dois pontos de dano de espada. A vitória sobre os três chefes rende a coroa de Eldora. Depois do final, você pode explorar livremente.

![Vale de Eldora](vale.png)

| Serra de Nival | Terras de Brasa |
| --- | --- |
| ![Farol na serra](serra.png) | ![Forja nas cinzas](brasa.png) |

## Controles

| Ação | Comando |
| --- | --- |
| Andar | WASD ou setas |
| Câmera | Arrastar, R/E para girar e roda para zoom |
| Espada | J (segure para repetir) ou clique |
| Pulso arcano | Q |
| Esquiva | Espaço |
| Poção | F |
| Mapa, mochila e diário | M, I e L |
| Pausa, viagem rápida e menu principal | Esc |

No celular, use o controle esquerdo, arraste o cenário para girar a câmera e toque nos ícones de ação à direita. O botão ☰ abre a pausa.

Visite as fogueiras para salvar pontos de retorno. Fora de combate, use **Esc → Fogueiras** para descansar e viajar a um acampamento descoberto. A derrota preserva equipamentos e objetivos. Recarregar restaura a vida de inimigos que sobreviveram.

O salvamento automático depende do armazenamento local do navegador. Mudar de navegador, endereço ou caminho do arquivo pode mudar o acesso ao progresso. A edição aceita o salvamento anterior na mesma origem. Se o personagem estiver dentro de um novo obstáculo, ele retorna à fogueira. Iniciar outra aventura pelo menu pede confirmação antes de substituir o progresso.

## Desenvolvimento

Edite `index.html`, `menu.js`, `game.js` e `style.css`. A capa fica em `capa.webp`. Execute `python portable.py` para gerar `Eldora.html`. O jogo usa Three.js r160 e as fontes Inter e Cinzel, com licenças em `vendor/`.

Execute `python -m http.server 8100 --bind 127.0.0.1` na raiz. Em outro terminal, com Playwright para Python e Chromium em `/usr/bin/chromium`, use os comandos abaixo.

- `python tests/journey.py` verifica menus, derrota, recuperação, travessia, as quatro aventuras, viagem rápida, salvamento e reinício. A simulação usa passos fixos durante as lutas e viagens.
- `python tests/journey.py Eldora.html` verifica o mesmo percurso na edição portátil.
- `python tests/visual.py /tmp/eldora` abre um salvamento do formato anterior, verifica erros de WebGL e captura as três regiões e seus chefes.
