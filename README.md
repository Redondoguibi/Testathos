# ABYSS — O último selo

Aventura em primeira pessoa com seis masmorras procedurais, raycasting DDA, sprites com oclusão, combate, navegação por campo BFS, progressão, loja, controles móveis e salvamento local.

GitHub Pages: main / root. O jogo anterior permanece em forge.html.

Athos: user-journey-verification, fixed-timestep-decoupling, combat-state-authority, frame-time-budget. Hierarchical-pathfinding foi consultado mas não aplicado: mapa pequeno favorece campo BFS compartilhado. Geração usa seed independente por andar, não chunks.

Verificação: 600 mapas, conectividade, determinismo, colisão e transição até vitória; sintaxe JS verificada. Navegador real e desempenho mobile ainda não medidos.
