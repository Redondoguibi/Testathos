"use strict";
// These encounters live in the landscape. They do not advance chapters or the crown.
function createTales() {
  const tales = [
    [
      "O coro de líquens",
      "Toque os três fungos na ordem das cores.",
      "O coro acordou os vaga-lumes. Agora eles iluminam o chão da mata.",
    ],
    [
      "Os papagaios de Íris",
      "Atravesse os arcos antes que o vento mude.",
      "Íris devolve as pipas ao céu e deixa uma no alto do moinho.",
    ],
    [
      "O prisma de Orla",
      "Gire os cristais até os feixes se encontrarem.",
      "Orla gravou seu nome na lente. O prisma ficará aceso.",
    ],
    [
      "A casa das mariposas",
      "Acompanhe a mariposa dourada até seu abrigo.",
      "O casulo se rompe. A clareira ganha uma nova colônia.",
    ],
    [
      "Pesca de estrelas",
      "Lance a linha e puxe quando a boia afundar.",
      "A estrela voltou ao mar e o pescador recuperou o anzol de prata.",
    ],
    [
      "O último gole",
      "Decida o destino do último cantil.",
      "Sua decisão ficará gravada nas pedras do oásis.",
    ],
  ];
  S.tales ??= Array(6).fill(false);
  const places = frontier.lands.map(({ i, x, sign }) => {
    const p = point(x + 21, sign * 98);
    return { ...p, i, name: tales[i][0], info: tales[i][1] };
  });
  const markers = [],
    props = [],
    sprites = [];
  const disc = hoop.clone().rotateX(PI / 2);
  const colors = [0x4de7ff, 0xffc447, 0xdd8bff];
  const at = (p, h = 0) => group(scene, p.x, height(p.x, p.z) + h, p.z);
  const diamond = (p, c) => {
    let m = at(p, 1.8);
    shape(m, "gem", c, 0, 0, 0, 0.23, 0.55, 0.23);
    aura(m, 2.45, c);
    return m;
  };
  const flagMat = material("silk", 0xffac61);
  for (const p of places) {
    const g = at(p),
      t = reaches[p.i];
    props.push(g);
    part(g, column, leather, -1.6, 0.1, 0, 0.4, 0.8, 0.4);
    part(g, pennant, material("silk", t.leaf), -1.6, 2.1, 0, 1.2, 1.6, 1);
    markers.push(diamond(p, 0x7affca));
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 1.8;
      if (p.i === 0) {
        part(g, moulding, leather, x, 0.44, -1, 0.19, 1.1, 0.19);
        part(
          g,
          sphere,
          material("light", colors[j]),
          x,
          1,
          -1,
          0.65,
          0.38,
          0.65,
        );
      }
      if (p.i === 2) {
        const m = part(
          g,
          jewel,
          material("steel", colors[j]),
          x,
          1.1,
          -1,
          0.52,
          1.64,
          0.52,
          j * 0.4 - 0.4,
        );
        aura(m, 2.1, colors[j]);
      }
      if (p.i === 4) {
        part(g, disc, material("light", 0x4edfee), 0, 0.21, -2, 1 + j * 0.6);
        part(
          g,
          moulding,
          material("steel", 0x1681ab),
          0,
          0.14,
          -2,
          2.72,
          0.1,
          2.72,
        );
      }
      if (p.i === 5)
        part(
          g,
          moulding,
          j === 2 ? brass : leather,
          x,
          0.51,
          -1,
          0.54,
          1,
          0.54,
        );
    }
  }
  const hoops = [1, 2, 3].map((j) => {
    const p = point(places[1].x + (j === 2 ? -5 : 0), places[1].z - j * 7);
    const m = at(p, 1.5);
    part(m, hoop, material("light", 0xffd051), 0, 0, 0, 1.83);
    part(m, pennant, flagMat, 1.79, 0.15, 0, 0.66, 1.52, 0.78);
    return { ...p, m };
  });
  const nest = point(places[3].x - 10, places[3].z + 19);
  const home = at(nest);
  part(home, moulding, masonry, 0, 0.66, 0, 1.8, 1.44, 1.8);
  part(home, finial, material("silk", 0xba395f), 0, 1.36, 0, 2.2, 2.1, 2.2);
  const moth = diamond(places[3], 0xffc75e);
  for (const side of [-1, 1])
    part(
      moth,
      sphere,
      flagMat,
      0.34 * side,
      0,
      0,
      0.45,
      0.38,
      0.09,
      0.51 * side,
    );
  const float = shape(props[4], "gem", 0xff7033, 0, 0.52, -2, 0.17, 0.37, 0.17);
  let fishing = -1,
    run = 0,
    gate = 0,
    escort = 0,
    melody = 0,
    turns = [1, 0, 2];
  function finish(i, ending = tales[i][2]) {
    if (S.tales[i]) return;
    S.tales[i] = true;
    S.pots += 2;
    S.mp = 100;
    persist();
    soundtrack?.chime();
    effects.scatter(S, 36, 1, reaches[i].tint);
    panel(tales[i][0], ending + "<p>+2 poções • Energia restaurada</p>", [
      ["Seguir viagem"],
    ]);
  }
  function choir() {
    const seq = [1, 0, 2, 1];
    panel(
      "O coro de líquens",
      "As lanternas piscam em sequência.<p>Ouro → Azul → Violeta → Ouro</p>" +
        melody +
        "/4",
      [
        ...["Azul", "Ouro", "Violeta"].map((c, i) => [
          c,
          () => {
            sound([392, 523, 659][i]);
            if (i !== seq[melody]) {
              melody = 0;
              return notice("O coro silenciou • Recomece");
            }
            if (++melody === 4) finish(0);
            else choir();
          },
        ]),
        ["Voltar"],
      ],
    );
  }
  function prism() {
    const arrows = turns.map((i) => ["↑", "→", "↓", "←"][i]).join("　");
    panel(
      "O prisma de Orla",
      "Aponte os três feixes para cima. O cristal vizinho também gira.<h2>" +
        arrows +
        "</h2>",
      [
        ...["Esquerda", "Centro", "Direita"].map((name, i) => [
          name,
          () => {
            turns[i] = (turns[i] + 1) % 4;
            if (i < 2) turns[i + 1] = (turns[i + 1] + 1) % 4;
            sound(410 + i * 98);
            if (turns.every((k) => !k)) finish(2);
            else prism();
          },
        ]),
        ["Voltar"],
      ],
    );
  }
  function offer() {
    if (escort >= 1 && dist(S, nest) < 3)
      return [
        "Abrir casulo",
        () => {
          escort = 0;
          finish(3);
        },
      ];
    const p = places.find((p) => !S.tales[p.i] && dist(S, p) < 3.6);
    if (!p) return;
    return [
      ["Ouvir os fungos", choir],
      [
        "Soltar pipas",
        () => {
          gate = 0;
          run = 10;
          notice("Cruze os três aros dourados rumo ao norte");
        },
      ],
      ["Girar prismas", prism],
      [
        "Seguir mariposa",
        () => {
          escort = 0.001;
          notice("Fique perto das asas douradas");
        },
      ],
      [
        fishing < 0 ? "Lançar linha" : fishing < 2.6 ? "Aguarde…" : "Puxar!",
        () => {
          if (fishing < 0) {
            fishing = 0;
            notice("Observe a boia • Puxe quando ela afundar");
          } else if (fishing >= 2.6) {
            fishing = -1;
            finish(4);
          } else {
            fishing = -1;
            notice("Cedo demais • Lance outra vez");
          }
        },
      ],
      [
        "Examinar cantil",
        () =>
          panel(
            "O último gole",
            "Uma muda seca e um viajante exausto dividem a sombra da mesma pedra. Há água para um só.",
            [
              [
                "Regar a muda",
                () => {
                  S.oasis = "tree";
                  finish(
                    5,
                    "Raízes encontram um veio de água. Uma palmeira agora dá sombra ao viajante.",
                  );
                },
              ],
              [
                "Dividir com o viajante",
                () => {
                  S.oasis = "traveler";
                  S.pots++;
                  finish(
                    5,
                    "O viajante troca a água por uma poção adicional e ergue uma bandeira para as próximas caravanas.",
                  );
                },
              ],
              ["Pensar mais"],
            ],
          ),
      ],
    ][p.i];
  }
  function tick(dt) {
    if (dialog.open) return;
    if (run > 0) {
      run -= dt;
      if (dist(S, hoops[gate]) < 2) {
        sound(520 + gate * 135);
        if (++gate === 3) {
          run = 0;
          finish(1);
        }
      }
      if (run > 0) notice("Pipas • " + gate + "/3 • " + Math.ceil(run) + " s");
      else if (!S.tales[1]) notice("O vento virou • Volte a Íris");
    }
    hoops.forEach(({ m }, i) => (m.visible = run > 0 && i >= gate));
    if (fishing >= 0) {
      fishing += dt;
      if (fishing > 4.2 || dist(S, places[4]) > 3.6) {
        fishing = -1;
        notice("A estrela escapou");
      } else if (fishing >= 2.6) notice("Puxe agora • T");
    }
    float.position.y = fishing >= 2.6 ? 0.05 : 0.51 + 0.13 * sin(time * 3);
    if (escort > 0 && escort < 1 && dist(S, moth.position) < 5)
      escort = Math.min(1, escort + dt * 0.18);
    const f = places[3],
      x = f.x + (nest.x - f.x) * escort,
      z = f.z + (nest.z - f.z) * escort;
    moth.position.set(
      x + sin(time * 2),
      height(x, z) + 1.65 + 0.24 * sin(time * 5),
      z,
    );
    moth.rotation.y = time * 2;
    if (escort && dist(S, moth.position) > 16) escort = 0;
    markers.forEach((m, i) => {
      m.visible = !S.tales[i] && dist(S, places[i]) < 38;
      m.rotation.y = time;
      m.position.y =
        height(places[i].x, places[i].z) + 2.4 + 0.2 * sin(time * 2);
      props[i].visible = dist(S, places[i]) < 62;
    });
    ambiance(dt);
  }
  // Local wildlife, suspended kites, a moving orrery, blossoms, sails and dust.
  const cloud = group(),
    wing = material("silk", 0xffe38f);
  const banners = group(),
    sapling = group(props[5]),
    standard = group(props[5]);
  part(sapling, column, leather, 0, 0.4, -1, 0.68, 1.8);
  for (let k = 0; k < 6; k++)
    part(
      sapling,
      sphere,
      material("silk", 0x63ac5b),
      1.1 * sin(k),
      5.4,
      -1 + cos(k),
      1.6,
      0.67,
      1,
    );
  part(standard, column, leather, 1, 0, -1, 0.33, 1.5);
  part(standard, pennant, flagMat, 1, 4, -1, 1.1, 2.3, 1);
  const sky = group();
  for (let i = 0; i < 7; i++) {
    const kite = group(sky);
    part(
      kite,
      jewel,
      material("silk", colors[i % 3]),
      0,
      0,
      0,
      0.59,
      1.02,
      0.08,
    );
    part(kite, pennant, flagMat, 0, -1.38, 0, 0.24, 1.5, 0.23);
    const leaf = part(cloud, sphere, wing, 0, 0, 0, 0.24, 0.049, 0.16);
    sprites.push({ kite, leaf });
  }
  const orrery = group(scene, 78, 13, -161);
  for (let j = 0; j < 4; j++)
    part(
      orrery,
      hoop,
      j % 2 ? brass : material("light", 0x93afff),
      0,
      0,
      0,
      4 + j,
      4 + j,
      4 + j,
      0.6,
      j * 0.82,
    );
  const boats = [];
  for (let j = 0; j < 4; j++) {
    const ship = group(banners);
    part(ship, boulder, leather, 0, 0, 0, 4.1, 1.14, 1.38);
    part(ship, column, leather, 0, 1, 0, 0.32, 2.7);
    part(
      ship,
      pennant,
      material("silk", j % 2 ? 0xf7deb4 : 0xb2433a),
      0,
      6,
      0,
      3.28,
      5.8,
      1,
    );
    boats.push(ship);
  }
  function ambiance(dt) {
    const i = frontierIndex(S.x, S.z);
    sapling.visible = S.oasis === "tree";
    standard.visible = S.oasis === "traveler";
    sky.visible = i === 1;
    cloud.visible = i === 3 || i === 0;
    banners.visible = i === 4;
    orrery.visible = i === 2;
    orrery.rotation.set(0.47 * sin(time * 0.4), time * 0.23, time * 0.13);
    sprites.forEach(({ kite, leaf }, k) => {
      kite.position.set(
        4 + sin(k * 5 + time * 0.13) * 18,
        11 + k + sin(time + k),
        -103 - k * 4,
      );
      kite.rotation.z = 0.42 * sin(time + k);
      kite.visible = k < 4 || S.tales[1];
      const p = places[i === 0 ? 0 : 3];
      leaf.position.set(
        p.x + sin(k + time * 0.74) * 4,
        4 + sin(time + k) * 1.13,
        p.z + cos(k + time * 0.61) * 4,
      );
      leaf.rotation.set(time * 2, k, 0.9 * sin(time * 9 + k));
    });
    boats.forEach((b, k) => {
      b.position.set(
        -21 + 14 * k + sin(time * 0.16 + k) * 4,
        -2.65 + 0.28 * sin(time + k),
        204 + (k % 2) * 6,
      );
      b.rotation.z = 0.08 * sin(time + k);
      b.visible = k === 0 || S.voyages[4] === 4;
    });
  }
  return { tick, places: () => places.filter((p) => !S.tales[p.i]), offer };
}
