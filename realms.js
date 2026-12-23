"use strict";
// IDs 0–2 remain the original interiors. Room IDs below double as save keys.
function otherRealms() {
  const names = [
    [
      "Gruta das Lanternas",
      "Matriarca dos Esporos",
      "Pólen de âmbar",
      "Raízes pulsantes",
      "Ninho das larvas",
    ],
    [
      "Abismo dos Assobios",
      "Mestre das Correntes",
      "Pena de grifo",
      "Poço dos ventos",
      "Galeria suspensa",
    ],
    [
      "Geodo Celeste",
      "Reflexo Cego",
      "Prisma lunar",
      "Nave de quartzo",
      "Fenda dos espelhos",
    ],
    [
      "Catacumbas de Seda",
      "Tecelã Pálida",
      "Fio da aurora",
      "Pomar soterrado",
      "Berçário de seda",
    ],
    [
      "Fossos da Maré",
      "Almirante Afogado",
      "Concha azul",
      "Navio encalhado",
      "Gruta das pérolas",
    ],
    [
      "Minas de Azinhavre",
      "Escavador de Bronze",
      "Roda do tempo",
      "Galeria de cobre",
      "Fornalha seca",
    ],
    [
      "Castelo das Cem Velas",
      "Rainha da Tempestade",
      "Estandarte do céu",
      "Torre dos falcões",
      "Ponte das velas",
    ],
    [
      "Alcácer do Sol Oco",
      "Sultão de Latão",
      "Coroa heliotrópica",
      "Pátio das horas",
      "Câmara do eclipse",
    ],
  ];
  // N points up. Adjacent chambers share a passage. The throne is always a leaf.
  const plans = [
    ["  B ", "  G ", " KAE", " O S"],
    ["B  ", "GKO", " EA", "  S"],
    [" B  ", " G  ", "EAKO", " S  "],
    ["  B", "  G", "OKA", " ES"],
    ["B   ", "G  E", "AKHO", " S  "],
    ["   B", "  OG", " KEA", " S  "],
    ["  B  ", "  G  ", "KHLTA", "M P F", "EWRVO", "  S  "],
    ["    B", "  H G", "KOPLA", "F R E", "TVWMS"],
  ];
  return names.map(([name, boss, relic, a, b], i) => {
    const land = i < 6 ? i : i === 6 ? 1 : 5,
      theme = reaches[land],
      castle = i >= 6;
    const labels = {
      S: castle ? "Ponte levadiça" : "Boca da caverna",
      K: a,
      A: b,
      E: "Passagem esquecida",
      G: castle ? "Guarda real" : "Garganta dos ecos",
      O: castle ? "Arquivo real" : "Lago subterrâneo",
      B: castle ? "Salão do trono" : "Covil",
      H: "Enfermaria",
      L: "Biblioteca",
      T: "Torre de vigia",
      M: "Arsenal",
      P: "Pátio de armas",
      F: "Forja",
      W: "Muralhas",
      R: "Refeitório",
      V: "Masmorra real",
    };
    const nodes = [];
    plans[i].forEach((line, y) =>
      [...line].forEach((id, x) => {
        if (id !== " ") nodes.push({ x, y, id, name: labels[id] });
      }),
    );
    for (const p of nodes)
      p.links = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ].map(([x, y]) => nodes.find((q) => q.x === p.x + x && q.y === p.y + y));
    const l = frontier.lands[land];
    const entry = castle
      ? point(l.x + 23, l.sign * 176)
      : point(l.x - 24, l.sign * 110);
    return {
      name,
      boss,
      relic,
      region: theme.region,
      accent: theme.tint,
      floor: castle ? (i === 6 ? 0x4d5c76 : 0x835245) : theme.ground,
      wall: castle ? (i === 6 ? 0x647893 : 0xb16135) : theme.ground,
      land,
      castle,
      entry,
      nodes,
      rooms: nodes.map((p) => p.name),
      hp: castle ? 1850 : 760 + 85 * i,
      reward: castle ? "+12 de vida" : "+3 de magia",
      keys: castle ? "KAV" : "KA",
    };
  });
}

function realmFacade(entry, t) {
  const g = entry.m,
    stone = material("wall", t.wall),
    lit = material("light", t.accent);
  if (!t.castle) {
    for (let j = 0; j < 13; j++) {
      const a = (PI * j) / 12;
      part(
        g,
        boulder,
        stone,
        3.4 * cos(a),
        3.9 * sin(a) - 0.4,
        -1.3,
        1.6,
        1.4,
        2.5,
        a,
        j,
      );
      if (j % 2 === 0)
        part(
          g,
          jewel,
          lit,
          3.6 * cos(a),
          4.2 * sin(a) + 0.4,
          -0.2,
          0.21,
          0.86,
          0.22,
          0.45 * cos(a),
        );
    }
    return;
  }
  const sky = t.land === 1,
    tile = material("silk", sky ? 0x26569e : 0x822831);
  const tower = loft(
    [
      [-3, 1],
      [0.1, 1],
      [1, 0.84],
      [8, 0.84],
      [8.4, 1],
      [9, 1],
    ],
    12,
  );
  for (let side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const x = side * (4 + j * 3),
        z = -2 - 6 * j,
        h = 1 + j * 0.62;
      part(g, tower, stone, x, 0, z, 2, h, 2);
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4;
        part(
          g,
          moulding,
          brass,
          x + 1.75 * cos(a),
          9 * h,
          z + 1.75 * sin(a),
          0.42,
          1.34,
          0.42,
        );
        part(
          g,
          windowPane,
          lit,
          x + 1.68 * cos(a),
          6.7 * h,
          z + 1.68 * sin(a),
          0.26,
          1.24,
          0.26,
          0,
          -a,
        );
      }
      part(
        g,
        sky ? finial : sphere,
        tile,
        x,
        9 * h,
        z,
        2.16,
        sky ? 6 : 2.65,
        2.16,
      );
      part(g, jewel, lit, x, 9 * h + (sky ? 6 : 3), z, 0.31, 1.18, 0.31);
    }
    part(g, pennant, tile, side * 2.1, 6, -0.35, 1.2, 2.65, 0.8);
  }
  part(g, new T.BoxGeometry(7, 4, 2), stone, 0, 4.8, -1.7);
  part(g, hoop, brass, 0, 5, -0.52, 1.16);
  part(g, jewel, lit, 0, 5, -0.44, 0.52, 0.96, 0.48);
}

// Mineral seams, roots, and clusters are assembled once per room and batched.
function caveDress(parent, t, index, z = 0, room = 0) {
  const type = index < 3 ? index + 6 : t.land,
    rock = material("stone", t.wall),
    shine = material("light", t.accent);
  const shale = loft(
    [
      [0, 1],
      [0.16, 0.89],
      [0.61, 0.51],
      [0.82, 0.38],
      [1, 0.03],
    ],
    7,
  );
  const cap = loft(
    [
      [0, 0.68],
      [0.1, 1],
      [0.35, 0.88],
      [0.8, 0.5],
      [1, 0],
    ],
    9,
  );
  for (const side of [-1, 1]) {
    for (let k = 0; k < 12; k++) {
      const x = side * (7.3 + 0.39 * cos(k * 4 + room)),
        w = z + k - 5.5,
        v = sin(5 * k + room + side);
      if (index >= 3 && Math.abs(k - 5.5) < 1.6) continue;
      part(
        parent,
        boulder,
        rock,
        x,
        0.55,
        w,
        1.25,
        0.97 + 0.43 * v,
        1.51,
        0.32 * v,
        k,
      );
      part(
        parent,
        shale,
        rock,
        x + 0.3 * side,
        0.35,
        w,
        1.34,
        2.6 + 1.4 * v,
        1.43,
        0.22 * v,
        k,
      );
      const u = x - 1.05 * side;
      if (type === 0 || type === 3 || type === 6) {
        part(parent, shale, leather, u, 0.12, w, 0.24, 1.55, 0.27, 0.36 * v);
        part(
          parent,
          cap,
          k % 3 === 0 ? shine : material("silk", t.accent),
          u - 0.4 * v,
          1.28,
          w,
          0.78,
          0.63,
          0.75,
        );
        if (type === 6)
          part(
            parent,
            shale,
            leather,
            u,
            0.15,
            w,
            0.3,
            4,
            0.34,
            side * 0.95,
            v,
          );
      } else if (type === 1 || type === 2 || type === 7) {
        part(
          parent,
          jewel,
          k % 3 ? material("steel", t.accent) : shine,
          u,
          0.82,
          w,
          0.38,
          1.34 + v * 0.55,
          0.4,
          v * 0.47,
        );
        part(parent, shale, rock, u, 4.8, w, 0.46, 1.4 + v, 0.46, PI);
      } else {
        part(parent, moulding, shine, u, 0.06, w, 0.86, 0.09, 0.83);
        part(parent, boulder, rock, u - 0.35, 0.15, w, 0.37, 0.45, 0.41);
        if (type === 4)
          part(parent, sphere, material("steel", 0xffedca), u, 0.45, w, 0.24);
      }
    }
  }
}
// Camera collision uses the bounds of actual static props before instancing.
// Floor tiles and tiny ground inlays cannot block the view of the character.
function viewObstacles(root, props = null) {
  root.updateMatrixWorld(true);
  const boxes = [];
  root.traverse(m => {
    if (!m.isMesh || !m.visible || m.isInstancedMesh) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    const b = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
    if (!(b.max.y > 1.3 && b.min.y < 8 && b.max.x - b.min.x > .15 && b.max.z - b.min.z > .15)) return;
    const size = b.getSize(vec(0,0,0));
    // Individual tall furnishings are cheap compared with the world. Leave
    // their walls/floors instanced, but let view-blocking props become translucent.
    if (props && (m.geometry === column || m.geometry === finial ||
        m.geometry === moulding || m.geometry === pennant ||
        (b.min.y > 2.5 && size.y < .6 && Math.max(size.x,size.z) > 5))) {
      m.userData.viewProp = true;
      props.push({ mesh:m, box:b.clone().expandByScalar(.24), base:m.material });
    } else boxes.push(b);
  });
  return boxes;
}
const decorMaterials = new Map(), viewMaterials = new Map();
function translucentProp(base) {
  if (!viewMaterials.has(base)) {
    const mat = base.clone();
    mat.transparent = true;
    mat.opacity = .16;
    mat.depthWrite = false;
    viewMaterials.set(base, mat);
  }
  return viewMaterials.get(base);
}
function packDecor(g) {
  const groups = new Map();
  for (const m of [...g.children]) {
    if (!m.isMesh || m.userData.viewProp) continue;
    const k = m.material.id + "/" + m.geometry.id;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(m);
  }
  for (const ms of groups.values()) {
    const key = ms[0].material.id + ":" + ms[0].geometry.id;
    if (!decorMaterials.has(key))
      decorMaterials.set(key, sceneryMaterial(ms[0]));
    const batch = new T.InstancedMesh(
      ms[0].geometry,
      decorMaterials.get(key),
      ms.length,
    );
    ms.forEach((m, j) => {
      m.updateMatrix();
      batch.setMatrixAt(j, m.matrix);
      g.remove(m);
    });
    g.add(batch);
  }
}
const passages = [
  ["Norte", 0, -7],
  ["Leste", 8, 0],
  ["Sul", 0, 7],
  ["Oeste", -8, 0],
];
function createLabyrinth(n, t, save) {
  const world = new T.Scene(),
    decor = group(world),
    floor = material("stone", t.floor),
    stone = material("wall", t.wall),
    lit = material("light", t.accent);
  world.background = new T.Color(t.wall).multiplyScalar(0.082);
  world.fog = new T.Fog(world.background, 8, 26);
  const sun = new T.DirectionalLight(0xffebce, 1.4),
    lantern = new T.PointLight(t.accent, 32, 14, 1.55);
  sun.position.set(-4, 10, 5);
  world.add(sun, lantern, new T.HemisphereLight(0xe1e8ff, 0x785d70, 1.1));
  const cube = cached("realmBlock", () => new T.BoxGeometry());
  const block = (m, x, y, z, w, h, d) => part(decor, cube, m, x, y, z, w, h, d);
  const chest = group(world, 0, 0, -3.8);
  treasure(chest);
  aura(chest, 2.8, t.accent, 0.7);
  const prize = point(0, -3.8),
    altar = group(world, 0, 0, -2.7);
  part(altar, column, stone, 0, 0, 0, 0.9, 0.38, 0.9);
  const gem = shape(altar, "gem", t.accent, 0, 1.63, 0, 0.38, 0.68, 0.38);
  aura(altar, 2.5, t.accent, 1.5);
  const keyModel = goldKey(altar);
  keyModel.position.y = 1.8;
  const back = group(world);
  for (const side of [-1, 1]) {
    shape(
      back,
      "gem",
      0x21ffdc,
      side * 0.34,
      0,
      0,
      0.113,
      0.58,
      0.13,
      -side * 0.84,
    );
    shape(back, "gem", 0x21ffdc, side * 1.5, 0.65, 0, 0.1, 0.88, 0.1);
  }
  aura(back, 2, 0x21ffdc);
  const pool = [false, false, false, true].map((boss, j) => {
    const m = knight(true, boss, (n + j) % 4);
    world.add(m);
    m.scale.setScalar(boss ? 1.65 : 1);
    const ring = shape(m, "ring", 0xff4132, 0, 0.12, 0, 1);
    ring.rotation.x = PI / 2;
    if (boss) {
      bossCrest(m, n, t.accent);
      aura(m, 4, t.accent, 1.35);
      for (let k = 0; k < 8; k++)
        shape(
          m.body,
          "gem",
          t.accent,
          sin(k * 0.785) * 0.8,
          0.68 + cos(k * 0.785) * 0.9,
          0.36,
          0.11,
          0.27,
          0.1,
          k * 0.785,
        );
    }
    return { m, ring, boss };
  });
  const state = {
    n,
    world,
    sconces: [],
    foes: [],
    walls: [],
    hazards: [],
    runes: [],
    chest,
    chestPoint: prize,
    lastRoom: 0,
  };
  const seen = (id) => save.events.includes(id);
  const locks = () => [...t.keys].filter((id) => !seen(id));
  const room = () => t.nodes[state.lastRoom];
  const clear = () => state.foes.every((e) => !e.hp);
  let timer = 0,
    trap = null,
    lastPad = -1,
    step = 0;
  const orders = [
    [1, 0, 2],
    [0, 2, 1],
    [2, 1, 0],
    [1, 2, 0],
    [2, 0, 1],
    [0, 1, 2],
    [1, 0, 2, 0, 1],
    [2, 1, 2, 0, 1],
  ];
  const order = orders[n - 3];
  const plates = t.castle || [0, 1, 4].includes(t.land);
  const pads = [-1, 0, 1].map((k, i) => {
    const m = group(world, k * 3.85, 0.13, 0.8);
    part(m, hoop, lit, 0, 0, 0, 1.35).rotation.x = PI / 2;
    for (let j = 0; j <= i; j++)
      shape(m, "gem", t.accent, (j - i / 2) * 0.51, 0.28, 0, 0.16, 0.24, 0.16);
    return m;
  });
  const pattern = () =>
    order.map((j, i) => (i < step ? "✓" : j + 1)).join(" › ");
  const riddles = {
    2: [
      "Guardo montanhas, mas não tenho pedras. Mostro rios, mas nunca me molho.",
      ["O vidro", "O mapa", "A neblina"],
      1,
    ],
    3: [
      "Para vestir asas de seda, primeiro preciso me desfazer desta casa.",
      ["Casulo", "Colmeia", "Concha"],
      0,
    ],
    5: [
      "Giro sem caminhar. Tenho dentes, mas não uma boca.",
      ["Ampulheta", "Serpente", "Engrenagem"],
      2,
    ],
  };

  function reset() {
    for (const m of decor.children) if (m.isInstancedMesh) m.dispose();
    trap?.removeFromParent();
    decor.clear();
    state.hazards.forEach((h) => h.m.removeFromParent());
    state.hazards = [];
    state.walls = [];
    state.foes = [];
    pool.forEach((e) => (e.m.visible = false));
    timer = 0;
    trap = null;
    step = 0;
    lastPad = -1;
  }
  function load(id, from = -1, restore = false) {
    reset();
    state.lastRoom = Math.max(
      0,
      t.nodes.findIndex((p) => p.id === id),
    );
    const p = room(),
      r = state.lastRoom;
    if (!save.visited.includes(p.id)) save.visited.push(p.id);
    const pos = S.dungeonPosition;
    pos.room = p.id;
    if (!restore) pos.back = from < 0 ? -1 : (from + 2) % 4;
    back.visible = !!p.links[pos.back];
    if (back.visible) {
      const [, x, z] = passages[pos.back];
      back.position.set(x * 0.83, 1, z * 0.83);
      back.rotation.y = x ? PI / 2 : 0;
    }
    keyModel.visible = id === "K";
    gem.visible = !keyModel.visible;
    if (!restore) {
      pos.x = from < 0 ? 0 : -passages[from][1] * 0.61;
      pos.z = from < 0 ? 1.9 : -passages[from][2] * 0.61;
      yaw = 0;
      dash = hit = 0;
      inv = 1;
      stickX = stickY = 0;
      held.clear();
    }
    effects.clear();
    block(floor, 0, -0.22, 0, 18, 0.4, 16);
    for (let i = -4; i <= 4; i++)
      for (let j = -3; j <= 3; j++)
        block(
          (i + j + r) % 4 ? floor : stone,
          i * 2,
          -0.063,
          j * 2,
          1.96,
          0.16,
          1.96,
        );
    for (const [j, [label, x, z]] of passages.entries()) {
      const link = p.links[j],
        locked = link?.id === "B" && locks().length;
      for (let s of [-1, 1]) {
        const u = x || s * 5,
          w = z || s * 4.5;
        block(stone, u, 1.1, w, x ? 0.7 : 6, 2.2, x ? 5 : 0.7);
        if (link) {
          part(decor, column, stone, x || s * 2, 0, z || s * 2, 0.8, 1.05, 0.8);
          part(
            decor,
            jewel,
            locked ? fire : lit,
            x || s * 2,
            3.42,
            z || s * 2,
            0.23,
            0.62,
            0.23,
          );
        }
      }
      if (!link || locked)
        block(
          locked ? iron : stone,
          x,
          1.06,
          z,
          x ? 0.6 : 4,
          2.12,
          x ? 4 : 0.6,
        );
      else
        part(decor, hoop, lit, x, 1.48, z, 1.26, 1.5, 1.26, 0, x ? PI / 2 : 0);
    }
    if (p.id === "B") {
      for (let j = 0; j < 3; j++)
        part(decor, hoop, j ? brass : lit, 0, 3.5, -6.6, 1.58 + j * 0.39);
      for (let s of [-1, 1]) {
        part(
          decor,
          pennant,
          material("silk", t.accent),
          s * 2.9,
          3.47,
          -6.44,
          1.49,
          2.74,
          0.4,
        );
        part(decor, jewel, lit, s * 3.25, 3, -6, 0.35, 1.9, 0.38);
      }
    }
    if (!t.castle) caveDress(decor, t, n, 0, r);
    else {
      const silk = material("silk", t.land === 1 ? 0x225aaa : 0xa43118);
      for (let side of [-1, 1])
        for (let s of [-1, 1]) {
          const x = side * 5.65,
            z = s * 4.4;
          part(decor, column, stone, x, 0, z, 1.1, 1.45, 1.1);
          part(decor, pennant, silk, x, 3.48, z + 0.4, 1.42, 2, 1);
          if ("LRO".includes(id)) {
            for (let y = 0.35; y < 3; y += 0.64) {
              block(leather, x, y, z, 3.3, 0.11, 0.83);
              for (let k = -4; k <= 4; k++)
                block(
                  [silk, iron, brass][(k + 4) % 3],
                  x + k * 0.33,
                  y + 0.28,
                  z,
                  0.26,
                  0.49,
                  0.5,
                );
            }
          } else if ("VGM".includes(id)) {
            for (let k = -3; k <= 3; k++)
              block(iron, x + 0.38 * k, 1.49, z, 0.13, 3, 0.15);
          } else if ("FA".includes(id)) {
            part(decor, moulding, brass, x, 1, z, 1, 1.1, 1);
            part(decor, jewel, fire, x, 1.68, z, 0.68, 1.36, 0.65);
          } else part(decor, finial, lit, x, 3.95, z, 0.59, 1.12, 0.59);
        }
      if (id === "S") {
        for (let side of [-1, 1]) {
          for (let k = -2; k <= 2; k++) {
            part(
              decor,
              column,
              stone,
              side * 3.8,
              0,
              k * 2.6,
              0.91,
              1.26,
              0.91,
            );
            part(
              decor,
              moulding,
              brass,
              side * 3.8,
              3.8,
              k * 2.6,
              0.65,
              0.28,
              0.65,
            );
            part(
              decor,
              finial,
              lit,
              side * 3.8,
              3.91,
              k * 2.6,
              0.31,
              1.05,
              0.31,
            );
          }
          block(brass, side * 3.8, 3.62, 0, 0.24, 0.3, 12.6);
        }
      }
      block(silk, 0, 0.032, 0, 3.67, 0.03, 13);
      for (const x of [-1.7, 1.7]) block(brass, x, 0.055, 0, 0.063, 0.02, 13);
    }
    for (let j = 0; j < 3; j++)
      part(
        decor,
        hoop,
        j === 1 ? lit : brass,
        0,
        0.082,
        0,
        2.1 + j * 0.21,
      ).rotation.x = PI / 2;
    state.viewProps = [];
    state.viewBoxes = viewObstacles(decor, state.viewProps);
    packDecor(decor);
    // Party composition depends on the chamber. Only four animated rigs per interior.
    const boss = id === "B",
      count = boss
        ? 1
        : "SHOT".includes(id)
          ? 0
          : id === "G"
            ? 3
            : "KAV".includes(id)
              ? 1
              : 2;
    for (let j = 0; j < count; j++) {
      let actor = pool[boss ? 3 : j],
        key = id + ":" + j,
        max = boss ? t.hp : (t.castle ? 160 : 83) + t.land * 6;
      const x = (j - (count - 1) / 2) * 2.6,
        z = -0.75;
      const e = {
        ...actor,
        id: key,
        x,
        z,
        room: r,
        hp: save.defeated.includes(key) ? 0 : max,
        max,
        stun: 0,
        hit: 0,
        wind: 0,
        special: 2.7,
        cd: 0.6,
      };
      e.m.position.set(x, 0, z);
      e.ring.visible = false;
      state.foes.push(e);
    }
    sync();
    player.position.set(pos.x, 0, pos.z);
    if (!restore) {
      persist();
      notice(p.name + " • " + hint());
    }
  }
  function sync() {
    for (const e of state.foes) e.m.visible = !!e.hp;
    chest.visible = room().id === "B" && clear() && !save.reward;
    const play = plates && room().id === "A" && clear() && !seen("A");
    pads.forEach((m) => (m.visible = play));
    altar.visible =
      !play && clear() && "KAVEHOTF".includes(room().id) && !seen(room().id);
  }
  const events = {
    K: "Recolher chave",
    A: "Sintonizar o selo",
    V: "Libertar o carcereiro",
    E: "Abrir esconderijo",
    H: "Usar a enfermaria",
    O: "Ler a inscrição",
    T: "Revelar a planta",
    F: "Reforjar lâmina",
  };
  function hint() {
    if (room().id === "B")
      return clear()
        ? save.reward
          ? "Relíquia obtida"
          : "Abra o baú"
        : "Vença " + t.boss;
    if (!clear()) return "Elimine a guarda";
    if (pads[0].visible) return "Pise • " + pattern();
    if (altar.visible) return events[room().id];
    return locks().length
      ? "Busque " + locks().join(" • ") + " no mapa"
      : "Vá para B • " + t.boss;
  }
  function perform(id) {
    if (seen(id)) return;
    save.events.push(id);
    if (id === "H") {
      S.hp = maxHP();
      S.mp = 100;
    }
    if (id === "E") {
      S.hp = Math.min(maxHP(), S.hp + 35);
      S.mp = 100;
    }
    if (id === "T") save.visited = t.nodes.map((p) => p.id);
    effects.scatter(altar.position, 28, 1, t.accent);
    sync();
    persist();
    soundtrack?.chime();
    notice(
      {
        H: "Vida e energia restauradas",
        E: "Suprimentos • até 35 de vida e energia cheia",
        K: "Chave recolhida • " + hint(),
        T: "Planta revelada",
        O: "K guarda a chave • A guarda o selo",
        F: "+2 de espada",
      }[id] || "Passagem • " + hint(),
    );
  }
  function interact() {
    const p = room(),
      pos = S.dungeonPosition;
    if (altar.visible && dist(pos, altar.position) < 2.32)
      return [
        events[p.id],
        () => {
          if (p.id === "A") {
            const [clue, answers, correct] = riddles[t.land];
            return panel(
              "O selo de " + t.name,
              clue,
              answers.map((a, i) => [
                a,
                () =>
                  i === correct
                    ? perform("A")
                    : notice("A pedra permanece fria"),
              ]),
            );
          }
          perform(p.id);
        },
      ];
    if (chest.visible && dist(pos, prize) < 2.7)
      return [
        "Recolher relíquia",
        () => {
          if (save.reward) return;
          save.reward = true;

          if (t.castle) S.hp += 12;
          sync();
          persist();
          soundtrack?.chime();
          panel(t.relic, t.reward, [
            ["Continuar"],
            ["Voltar à superfície", () => dungeon.returnSurface()],
          ]);
        },
      ];
    if (p.id === "S" && dist(pos, point(0, 4.5)) < 1.9)
      return ["Sair", () => dungeon.returnSurface()];
    for (const [j, next] of p.links.entries()) {
      if (!next || dist(pos, point(...passages[j].slice(1))) > 2.65) continue;
      if (!clear()) return ["Passagem selada", () => notice(hint())];
      if (next.id === "B" && locks().length)
        return ["Faltam " + locks().join(" • "), () => notice(hint())];
      return [
        (j === pos.back ? "↩ Voltar • " : "") + next.name,
        () => load(next.id, j),
      ];
    }
  }
  function tick(dt) {
    const p = S.dungeonPosition;
    lantern.position.set(p.x, 3, p.z + 0.7);
    gem.rotation.y = keyModel.rotation.y = time * 1.8;
    back.position.y = 1.1 + 0.15 * sin(time * 3);
    if (pads[0].visible) {
      const pad = pads.findIndex((m) => dist(p, m.position) < 1.3);
      if (pad >= 0 && pad !== lastPad) {
        if (pad === order[step]) {
          step++;
          sound(366 + step * 110);
          effects.scatter(pads[pad].position, 20, 0.28, t.accent);
          if (step === order.length) perform("A");
        } else {
          step = 0;
          notice("O piso apagou • Recomece");
          sound(139);
        }
      }
      lastPad = pad;
    }
    if (!clear() && room().id !== "B") {
      timer += dt;
      if (timer > 2.1 && !trap) {
        const x = clamp(p.x, -5, 5),
          z = clamp(p.z, -4, 4);
        trap = shape(world, "ring", t.accent, x, 0.14, z, 1.85);
        trap.rotation.x = PI / 2;
      }
      if (timer > 3.6) {
        effects.scatter(trap.position, 26, 0.18, t.accent);
        if (dist(p, trap.position) < 1.85) wound(12 + t.land);
        trap.removeFromParent();
        trap = null;
        timer = 0;
      }
    } else if (trap) {
      trap.removeFromParent();
      trap = null;
    }
  }
  function map(canvas) {
    const c = canvas.getContext("2d"),
      w = canvas.width,
      h = canvas.height;
    c.fillStyle = "#111727";
    c.fillRect(0, 0, w, h);
    const cols = Math.max(...t.nodes.map((p) => p.x)) + 1,
      rows = Math.max(...t.nodes.map((p) => p.y)) + 1,
      s = Math.min(w / cols, h / rows);
    c.save();
    c.translate((w - (cols - 1) * s) / 2, (h - (rows - 1) * s) / 2);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = 8;
    c.strokeStyle = "#737080";
    for (const p of t.nodes)
      for (const q of p.links)
        if (q) {
          c.beginPath();
          c.moveTo(p.x * s, p.y * s);
          c.lineTo(q.x * s, q.y * s);
          c.stroke();
        }
    const prev = room().links[S.dungeonPosition.back];
    if (prev) {
      c.strokeStyle = "#21ffdc";
      c.lineWidth = s * 0.14;
      c.beginPath();
      c.moveTo(room().x * s, room().y * s);
      c.lineTo(prev.x * s, prev.y * s);
      c.stroke();
    }
    for (const p of t.nodes) {
      c.fillStyle =
        p === room()
          ? "#ffe29b"
          : seen(p.id)
            ? "#51c8a4"
            : t.keys.includes(p.id)
              ? "#b893fd"
              : p.id === "B"
                ? "#ef7971"
                : save.visited.includes(p.id)
                  ? "#79bdd8"
                  : "#9394a7";
      c.fillRect((p.x - 0.32) * s, (p.y - 0.32) * s, 0.64 * s, 0.64 * s);
      c.fillStyle = "#121328";
      c.font = "bold " + Math.round(s * 0.32) + "px sans-serif";
      c.fillText(p.id, s * p.x, s * p.y);
    }
    c.restore();
  }
  return Object.assign(state, {
    load,
    room,
    interact,
    sync,
    tick,
    hint,
    map,
    reset,
  });
}
