# FORGE — Colônia 48

Jogo de automação industrial e defesa em HTML, CSS e JavaScript ES modules. Sem dependências ou build.

## Publicação
Settings → Pages → Deploy from a branch → main → / (root) → Save.

## Jogar
Toque para construir, arraste para mover, gire as máquinas para direcionar saídas. Consulte a aba Manual. O objetivo é pesquisar e abastecer o foguete. O save local pertence ao navegador.

## Arquitetura
- engine.mjs: estado autoritativo, geração determinística, economia, logística, combate, pesquisa e validação de save.
- app.mjs: Canvas, entrada, interface e loop de simulação de 20 Hz com recuperação limitada.
- style.css: layout responsivo.
- test.mjs: regressões executáveis com `node test.mjs`.

## Athos's Codes
Referências utilizadas: task-completion-contract, user-journey-verification, fixed-timestep-decoupling, chunk-world-determinism, property-based-state-machines, schema-validation-boundary. Testes de simulação executados no ambiente JS do agente; navegador e Android ainda não validados. Sem alegação de benchmark de FPS.
