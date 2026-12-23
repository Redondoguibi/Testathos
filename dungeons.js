"use strict";
// Dungeons keep the surface coordinates and quest/kill IDs intact in eldora-v1.
function createDungeons() {
  const themes = [
    {
      name: "Cripta do Carvalho",
      region: "Vale de Eldora",
      boss: "O Guardião das Raízes",
      relic: "Selo do Carvalho",
      floor: 0x514435,
      wall: 0x726757,
      accent: 0x8dff9a,
      hp: balance.dungeonBossHP[0],
      reward: "+6 dano de espada",
      rooms: [
        "Vestíbulo",
        "Claustro das raízes",
        "Capela das runas",
        "Santuário do carvalho",
      ],
    },
    {
      name: "Bastião de Cristal",
      region: "Serra de Nival",
      boss: "O Vigia de Cristal",
      relic: "Estrela de Nival",
      floor: 0x425470,
      wall: 0x5d7e97,
      accent: 0x65dcff,
      hp: balance.dungeonBossHP[1],
      reward: "+20 vida máxima",
      rooms: [
        "Pórtico glacial",
        "Biblioteca congelada",
        "Galeria dos cristais",
        "Salão do vigia",
      ],
    },
    {
      name: "Fundição Subterrânea",
      region: "Terras de Brasa",
      boss: "O Mestre da Fornalha",
      relic: "Coração de Brasa",
      floor: 0x4a3035,
      wall: 0x6b4537,
      accent: 0xff8846,
      hp: balance.dungeonBossHP[2],
      reward: "+18 dano arcano",
      rooms: [
        "Pórtico de ferro",
        "Oficina dos acólitos",
        "Câmara da forja",
        "Trono das brasas",
      ],
    },
  ];
  themes.push(...otherRealms());
  const anchors = [
    point(12, 29),
    point(-82, 29),
    point(82, 29),
    ...themes.slice(3).map((t) => t.entry),
  ];
  const entries = anchors.map((p, n) => {
    // Use nearby free terrain; keep old roads and seeded obstacles unchanged.
    const offsets = [
      [0, 0],
      [0, -3],
      [0, 3],
      [3, 0],
      [-3, 0],
      [3, -3],
      [-3, -3],
      [6, 0],
      [-6, 0],
    ];
    let q =
      offsets
        .map(([dx, dz]) => point(p.x + dx, p.z + dz))
        .find(
          (a) =>
            obstacles.every((o) => dist(a, o) > o.r + 2) &&
            bases.every((b) => dist(a, b) > 5) &&
            sites.every((b) => dist(a, b) > 5) &&
            bells.every((b) => dist(a, b) > 4) &&
            dist(a, mira) > 5,
        ) || p;
    const m = group(scene, q.x, height(q.x, q.z), q.z),
      theme = themes[n];
    const stone = material("wall", theme.wall),
      metal = material("steel", 0x977649);
    const box = new T.BoxGeometry(1, 1, 1);
    for (const side of [-1, 1]) {
      part(m, box, stone, side * 1.3, 1.3, 0, 0.66, 2.6, 0.95);
      part(m, box, metal, side * 1.3, 0.17, 0, 0.92, 0.34, 1.1);
      part(
        m,
        jewel,
        material("light", theme.accent),
        side * 1.3,
        2.87,
        0,
        0.26,
        0.48,
        0.26,
      );
    }
    part(m, box, stone, 0, 2.8, 0, 3.3, 0.65, 0.95);
    part(m, box, material("stone", 0x1d2028), 0, 1.23, -0.23, 1.95, 2.35, 0.12);
    part(m, hoop, material("light", theme.accent), 0, 1.48, 0.12, 0.68);
    aura(m, 3, theme.accent, 1.4);
    const entry = { ...q, n, m, name: theme.name };
    realmFacade(entry, theme);
    if (theme.castle) {
      obstacles.push(
        { x: q.x - 4, z: q.z - 2, r: 2.25 },
        { x: q.x + 4, z: q.z - 2, r: 2.25 },
      );
    }
    return entry;
  });
  if (!Array.isArray(S.dungeons)) S.dungeons = [];
  for (let n = 0; n < themes.length; n++) {
    const v = S.dungeons[n] || {};
    S.dungeons[n] = {
      defeated: Array.isArray(v.defeated)
        ? [
            ...new Set(
              v.defeated.filter(
                (x) => typeof x === "string" && /^[0-3A-Z]:[0-2]$/.test(x),
              ),
            ),
          ]
        : [],
      runes: Number.isInteger(v.runes) ? clamp(v.runes, 0, 3) : 0,
      reward: v.reward === true,
      events: v.events || [],
      visited: v.visited || [],
    };
  }
  let interior = null,
    selected = -1,
    lastHint = "",
    lastFoot = 0;
  const rooms = [0, -14, -28, -42],
    gateZ = [-7, -21, -35];
  const roomAt = (z) => clamp(Math.floor((7 - z) / 14), 0, 3);
  const get = (n) => S.dungeons[n];
  const active = () => interior !== null;
  const current = () => (active() ? get(interior.n) : null);
  const pos = () => S.dungeonPosition;
  const isClear = (r) => interior.foes.every((e) => e.room !== r || e.hp <= 0);
  const activeRoom = () =>
    interior.room ? interior.lastRoom : roomAt(pos().z);
  function nearestEntry() {
    return entries.find((e) => dist(S, e) < 3.6);
  }
  function seek(n) {
    S.pin = null;
    selected = n;
    pilgrimage.guide();
    notice(themes[n].name + " • siga o símbolo violeta no mapa");
  }
  function journalPanel() {
    panel(
      "Masmorras de Eldora",
      "Nove cavernas e dois castelos. Marque uma entrada para seguir pela trilha.",
      [
        ...themes.map((d, n) => [
          (get(n).reward ? "✓ " : "") + d.name + " • " + d.region,
          () =>
            panel(
              d.name,
              (d.nodes
                ? d.nodes.length + " salas • " + d.boss
                : d.rooms.join(" → ")) +
                "<p>" +
                d.relic +
                " • " +
                d.reward +
                "</p>",
              [
                ["Marcar entrada", () => seek(n)],
                ["Voltar", journalPanel],
              ],
            ),
        ]),
        ["Voltar", journal],
      ],
    );
  }
  function returnSurface(toCamp = false) {
    if (!active()) return;
    const n = interior.n;
    effects.clear();
    interior.reset?.();
    scene.add(player);
    interior = null;
    S.dungeonPosition = null;
    if (toCamp)
      Object.assign(S, bases[S.checkpoint], {
        hp: maxHP(),
        mp: 100,
        pots: Math.max(2, S.pots),
      });
    else {
      const e = entries[n],
        candidates = [
          point(e.x, e.z + 2.2),
          point(e.x + 2.2, e.z),
          point(e.x, e.z - 2.2),
          point(e.x - 2.2, e.z),
        ];
      const dest =
        candidates.find((p) =>
          obstacles.every((o) => dist(o, p) > o.r + 0.5),
        ) || e;
      Object.assign(S, { x: dest.x, z: dest.z });
    }
    player.position.set(S.x, height(S.x, S.z), S.z);
    dash = hit = 0;
    inv = 2;
    yaw = 0;
    stickX = stickY = 0;
    held.clear();
    $("#hud").classList.remove("fighting", "underground");
    persist();
    notice("De volta à superfície");
  }
  const cache = [];
  function makeInterior(n) {
    const theme = themes[n],
      world = new T.Scene(),
      sconces = [];
    world.background = new T.Color(0x111523);
    world.fog = new T.Fog(0x111523, 13, 55);
    world.add(new T.HemisphereLight(theme.accent, 0x463534, 0.95));
    const fill = new T.DirectionalLight(0xffeed0, 1.1);
    fill.position.set(-3, 15, 7);
    world.add(fill);
    const cube = new T.BoxGeometry(1, 1, 1),
      stone = material("wall", theme.wall),
      floor = material("stone", theme.floor),
      metal = material("steel", 0x98754a),
      lightMat = material("light", theme.accent);
    function block(m, x, y, z, w, h, d) {
      return part(world, cube, m, x, y, z, w, h, d);
    }
    const doors = [],
      walls = [],
      foes = [],
      runes = [];
    function barrier(x, z, w, d, door = -1) {
      walls.push({ x, z, w, d, door });
    }
    function wall(x, z, w, d, door = -1) {
      const m = block(stone, x, 2.4, z, w, 4.8, d);
      barrier(x, z, w, d, door);
      return m;
    }
    function pillar(x, z) {
      block(stone, x, 2.4, z, 0.8, 4.8, 0.8);
      block(metal, x, 0.15, z, 1.1, 0.3, 1.1);
      block(metal, x, 4.3, z, 1.1, 0.28, 1.1);
      barrier(x, z, 0.8, 0.8);
    }
    for (let r = 0; r < 4; r++) {
      const z = rooms[r];
      block(floor, 0, -0.23, z, 17, 0.4, 14);
      // Inlaid aisle and ornamental floor seals distinguish the chambers.
      for (let side of [-1, 1]) {
        block(metal, side * 1.75, 0.018, z, 0.07, 0.035, 13.3);
        block(
          material("stone", theme.wall),
          side * 2.2,
          0.025,
          z,
          0.7,
          0.04,
          12.8,
        );
      }
      const seal = group(world, 0, 0.055, z);
      const circ = part(seal, hoop, lightMat, 0, 0, 0, r === 3 ? 2.8 : 1.8);
      circ.rotation.x = -PI / 2;
      for (let k = 0; k < 8; k++) {
        const a = (k * PI) / 4,
          rad = r === 3 ? 2.65 : 1.65;
        part(
          seal,
          cube,
          metal,
          sin(a) * rad,
          0,
          cos(a) * rad,
          0.16,
          0.045,
          0.48,
          0,
          a,
        );
      }
      const lamp = new T.PointLight(theme.accent, r === 3 ? 38 : 20, 11, 2);
      lamp.position.set(0, 3.6, z - 1.6);
      world.add(lamp);
      for (let x = -7.5; x <= 7.5; x += 3)
        for (let zz = z - 5.5; zz < z + 6; zz += 3)
          block(
            material(
              "stone",
              (Math.round((x + 8) / 3) + Math.round((zz - z + 6) / 3)) % 2
                ? theme.floor
                : theme.wall,
            ),
            x,
            -0.04,
            zz,
            2.88,
            0.09,
            2.88,
          );
      wall(-8.4, z, 0.8, 14);
      wall(8.4, z, 0.8, 14);
      for (let side of [-1, 1]) {
        pillar(side * 6.7, z - 3.8);
        pillar(side * 6.7, z + 3.8);
        const sconce = group(world, side * 7.5, 2.65, z);
        part(sconce, cube, metal, 0, -0.3, 0, 0.5, 0.5, 0.6);
        part(sconce, jewel, lightMat, 0, 0.15, 0, 0.16, 0.42, 0.16);
        sconces.push(aura(sconce, 2.3, theme.accent, 0.16));
        // Region-specific furnishings remain outside the main route.
        if (n === 0) {
          for (let j = 0; j < 4; j++)
            part(
              world,
              boulder,
              material("stone", 0x487d4f),
              side * (6.4 + j * 0.24),
              0.38,
              z - 1 + j * 0.4,
              0.45,
              0.65,
              0.45,
            );
        } else if (n === 1) {
          for (let j = 0; j < 4; j++)
            part(
              world,
              jewel,
              lightMat,
              side * (6.2 + j * 0.32),
              0.7 + j * 0.18,
              z - 0.55 + j * 0.38,
              0.38,
              0.88 + j * 0.18,
              0.38,
              side * 0.18,
            );
        } else {
          block(metal, side * 6.5, 0.42, z, 1.1, 0.84, 2.1);
          block(lightMat, side * 6.5, 0.85, z, 0.76, 0.08, 1.6);
        }
      }
      if (r < 3) {
        const zz = gateZ[r];
        wall(-5.3, zz, 6.2, 0.8);
        wall(5.3, zz, 6.2, 0.8);
        const m = block(metal, 0, 2.2, zz, 3.8, 4.4, 0.56);
        for (let i = -1; i <= 1; i++)
          part(m, cube, lightMat, i * 0.29, 0, 0.55, 0.04, 0.85, 0.08);
        const back = group(world, 0, 0.12, zz);
        for (const x of [-1, 1]) {
          const ring = shape(back, "ring", 0x21ffdc, x * 1.45, 0, 0, 0.42);
          ring.rotation.x = PI / 2;
          shape(back, "gem", 0x21ffdc, x * 1.45, 0.68, 0, 0.14, 0.46, 0.14);
        }
        back.visible = false;
        m.backMarker = back;
        doors.push(m);
        barrier(0, zz, 3.8, 0.56, r);
        for (const side of [-1, 1]) {
          block(metal, side * 2.12, 2.4, zz, 0.34, 4.8, 1.06);
          block(metal, side * 2.12, 4.6, zz, 0.65, 0.3, 1.2);
          part(
            world,
            jewel,
            lightMat,
            side * 2.12,
            3.9,
            zz + 0.57,
            0.18,
            0.34,
            0.18,
          );
        }
        block(metal, 0, 4.6, zz, 4.25, 0.4, 1.05);
        part(world, jewel, lightMat, 0, 4.61, zz + 0.62, 0.38, 0.41, 0.18);

        // Rune altar is accessible against one side; enemies must fall first.
        const p = point(r % 2 ? -3.8 : 3.8, z - 2.5);
        const altar = group(world, p.x, 0.1, p.z);
        part(altar, cube, stone, 0, 0.31, 0, 1.35, 0.62, 1.35);
        const gem = part(altar, jewel, lightMat, 0, 1.1, 0, 0.34, 0.66, 0.34);
        aura(altar, 2.3, theme.accent, 1.1);
        runes.push({ ...p, gem });
      }
      const count = r === 3 ? 1 : 2 + (r === 2 ? 1 : 0);
      for (let j = 0; j < count; j++) {
        const boss = r === 3,
          id = r + ":" + j,
          x = boss ? 0 : (j - (count - 1) / 2) * 3.2,
          zz = z - 1;
        const m = knight(true, boss, n === 0 ? 0 : n === 1 ? 1 : 2);
        world.add(m);
        m.scale.setScalar(boss ? 1.58 : 1);
        m.position.set(x, 0, zz);
        let ring = shape(m, "ring", 0xff5544, 0, 0.09, 0, 1);
        ring.rotation.x = PI / 2;
        ring.visible = false;
        const max = boss ? theme.hp : 48 + n * 22 + r * 11;
        foes.push({
          id,
          room: r,
          boss,
          x,
          z: zz,
          homeX: x,
          homeZ: zz,
          m,
          ring,
          max,
          hp: max,
          cd: 0.5 + j * 0.22,
          wind: 0,
          stun: 0,
          hit: 0,
          special: 3.4,
        });
      }
    }
    const cave = group(world);
    rooms.forEach((z, i) => caveDress(cave, theme, n, z, i));
    const caveViewBoxes = viewObstacles(cave);
    packDecor(cave);
    wall(0, 7, 17, 0.8);
    wall(0, -49, 17, 0.8);
    // Sculpted altar and banners form the boss hall's visual focal point.
    block(metal, 0, 0.08, -46, 4.8, 0.16, 3.7);
    block(lightMat, 0, 0.19, -47.35, 3.7, 0.07, 0.11);
    for (const side of [-1, 1]) {
      block(metal, side * 4.5, 2.45, -48.4, 0.3, 4.4, 0.25);
      block(
        material("silk", theme.wall),
        side * 4.5,
        2.2,
        -48.35,
        1.65,
        3.2,
        0.1,
      );
      part(world, jewel, lightMat, side * 4.5, 3.05, -48.16, 0.5, 0.7, 0.08);
      part(world, hoop, metal, side * 4.5, 2.1, -48.18, 0.59);
    }
    part(world, hoop, lightMat, 0, 3.0, -48.45, 1.35);
    part(world, jewel, lightMat, 0, 3.0, -48.16, 0.56, 1.05, 0.21);
    aura(world, 4, theme.accent, 3).position.z = -48.2;

    const chestPoint = point(0, -46),
      chest = group(world, 0, 0, -46);
    treasure(chest);
    aura(chest, 2.6, theme.accent, 0.7);
    const sign = group(world, 0, 0, 5.2);
    part(sign, hoop, lightMat, 0, 1.2, 0, 0.75);
    aura(sign, 2, theme.accent, 1.2);
    return {
      n,
      world,
      sconces,
      doors,
      walls,
      caveViewBoxes,
      foes,
      runes,
      chest,
      chestPoint,
      hazards: [],
      lastRoom: 0,
    };
  }
  function blocked(x, z, r = 0.43) {
    if (interior.room) return Math.abs(x) > 7.72 - r || Math.abs(z) > 6.72 - r;
    return interior.walls.some(
      (w) =>
        (w.door < 0 || w.door >= current().runes) &&
        Math.abs(x - w.x) < w.w / 2 + r &&
        Math.abs(z - w.z) < w.d / 2 + r,
    );
  }
  function move(p, u, v, r = 0.43) {
    // Substeps make dodging through closed doors impossible.
    const count = Math.max(1, Math.ceil(Math.hypot(u, v) / 0.18));
    for (let i = 0; i < count; i++) {
      if (!blocked(p.x + u / count, p.z, r)) p.x += u / count;
      if (!blocked(p.x, p.z + v / count, r)) p.z += v / count;
    }
  }
  function line(a, b) {
    const count = Math.ceil(dist(a, b) / 0.25);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 0.05))
        return false;
    }
    return true;
  }
  function sync() {
    if (interior.room) return interior.sync();
    const rec = current();
    interior.doors.forEach((d, i) => {
      d.visible = i >= rec.runes;
    });
    interior.runes.forEach((r, i) => {
      r.gem.visible = i >= rec.runes;
    });
    interior.chest.visible = isClear(3) && !rec.reward;
    interior.foes.forEach((e) => {
      e.m.visible = e.hp > 0;
    });
  }
  function enter(n, restore = false) {
    if (!Number.isInteger(n) || n < 0 || n >= themes.length || active()) return;
    selected = -1;
    S.pin = null;
    interior =
      cache[n] ||
      (cache[n] =
        n < 3 ? makeInterior(n) : createLabyrinth(n, themes[n], get(n)));
    if (interior.room) {
      const old = S.dungeonPosition;
      const resume =
        restore &&
        old?.n === n &&
        Number.isFinite(old.x) &&
        Number.isFinite(old.z) &&
        themes[n].nodes.some((a) => a.id === old.room);
      S.dungeonPosition = resume
        ? {
            n,
            back: old.back,
            x: clamp(old.x, -7.25, 7.25),
            z: clamp(old.z, -6.25, 6.25),
          }
        : { n, x: 0, z: 3.7 };
      interior.world.add(player);
      yaw = 0;
      dash = hit = 0;
      inv = 1.4;
      $("#hud").classList.add("underground");
      interior.load(resume ? old.room : "S", -1, resume);
      persist();
      return;
    }
    effects.clear();
    for (const f of interior.hazards) interior.world.remove(f.m);
    interior.hazards = [];
    interior.lastRoom = 0;
    const rec = current();
    interior.foes.forEach((e) => {
      e.hp = rec.defeated.includes(e.id) ? 0 : e.max;
      e.x = e.homeX;
      e.z = e.homeZ;
      e.m.position.set(e.x, 0, e.z);
      e.cd = 0.5;
      e.wind = e.stun = e.hit = 0;
      e.special = 3.4;
      e.ring.visible = false;
      e.m.visible = !!e.hp;
    });
    const old = S.dungeonPosition;
    S.dungeonPosition =
      restore &&
      old?.n === n &&
      Number.isFinite(old.x) &&
      Number.isFinite(old.z)
        ? { n, back: old.back, x: clamp(old.x, -7, 7), z: clamp(old.z, -48, 6) }
        : { n, x: 0, z: 4.6 };
    if (blocked(pos().x, pos().z) || roomAt(pos().z) > rec.runes)
      Object.assign(pos(), { x: 0, z: rooms[Math.min(3, rec.runes)] + 4.4 });
    interior.world.add(player);
    yaw = 0;
    dash = hit = 0;
    inv = 1.4;
    player.position.set(pos().x, 0, pos().z);
    held.clear();
    stickX = stickY = 0;
    $("#hud").classList.add("underground");
    sync();
    persist();
    notice(themes[n].name + " • " + themes[n].rooms[activeRoom()]);
  }
  function nearInteraction() {
    if (interior.room) return interior.interact();
    const p = pos(),
      r = activeRoom();
    if (dist(p, point(0, 5.2)) < 2.5)
      return ["Sair da masmorra", () => returnSurface()];
    if (r < 3 && dist(p, interior.runes[r]) < 2.2) {
      if (r < current().runes) return null;
      return [
        "Ativar runa",
        () => {
          if (r !== current().runes || !isClear(r))
            return notice("Derrote todos os guardiões desta sala");
          effects.scatter(
            interior.runes[r],
            32,
            1.3,
            themes[interior.n].accent,
          );
          current().runes++;
          sync();
          persist();
          soundtrack?.chime();
          notice("Runa " + current().runes + "/3 • passagem aberta");
        },
      ];
    }
    if (r === 3 && dist(p, interior.chestPoint) < 2.6 && isClear(3)) {
      if (current().reward)
        return [
          "Relíquia coletada",
          () => notice("Você já recebeu esta relíquia"),
        ];
      return [
        "Recolher relíquia",
        () => {
          if (current().reward || !isClear(3) || current().runes !== 3) return;
          effects.scatter(interior.chestPoint, 65, 1, 0xffce58);
          current().reward = true;

          if (interior.n === 1) S.hp = Math.min(maxHP(), S.hp + 20);
          sync();
          persist();
          soundtrack?.chime();
          panel(
            "Relíquia conquistada",
            themes[interior.n].relic +
              "<p>" +
              themes[interior.n].reward +
              "</p>",
            [["Continuar"], ["Voltar à superfície", () => returnSurface()]],
          );
        },
      ];
    }
    return null;
  }
  function interact() {
    if (!active()) {
      const e = nearestEntry();
      if (!e) return false;
      panel(
        themes[e.n].name,
        themes[e.n].nodes
          ? themes[e.n].nodes.length +
              " salas • " +
              themes[e.n].boss +
              "<p>Use T nos arcos para mudar de sala. M mostra a planta. Busque " +
              themes[e.n].keys.split("").join(", ") +
              ".</p>"
          : "Quatro salas, três runas e um guardião. O progresso fica salvo.",
        [["Entrar", () => enter(e.n)], ["Voltar"]],
      );
      return true;
    }
    const a = nearInteraction();
    if (a) a[1]();
    else
      notice(
        interior.room
          ? interior.hint()
          : "Aproxime-se de uma runa, relíquia ou saída",
      );
    return true;
  }
  const sword = () =>
    2 * S.dungeons.filter((d) => d.events.includes("F")).length +
    (S.starGift === "blade" ? 10 : 0) +
    balance.bladeBase +
    balance.bladeRank * S.power +
    S.loot.length * balance.chestBlade +
    (get(0).reward ? 6 : 0);
  const magic = () =>
    3 * S.dungeons.slice(3, 9).filter((d) => d.reward).length +
    balance.arcaneBase +
    balance.arcaneRank * S.magic +
    (get(2).reward ? 18 : 0);
  function combat(k) {
    const i = ["j", "q", " ", "f"].indexOf(k);
    if (i < 0 || timers[i] > 0) return;
    const p = pos();
    if (i === 3) {
      if (!S.pots || S.hp >= maxHP())
        return notice(S.pots ? "Vida cheia" : "Sem poções");
      S.pots--;
      S.hp = Math.min(maxHP(), S.hp + potionHeal());
      sound(420, 0.4, 820);
      effects.burst(p, 0x64ff99, 2);
      persist();
    } else if (i === 2) {
      if (S.mp < balance.evadeCost) return notice("Energia insuficiente");
      S.mp -= balance.evadeCost;
      dash = 0.2;
      inv = 0.36;
      evadeDirection();
      sound(160);
      effects.burst(p, 0xffd872, 1.6);
    } else {
      if (i && S.mp < balance.arcaneCost) return notice("Energia insuficiente");
      if (i) S.mp -= balance.arcaneCost;
      hit = 0.32;
      sound(i ? 690 : 230, 0.22, 65);
      effects.burst(p, i ? 0x66ffff : 0xfff5bc, i ? 6 : 2.8);
      const victims = interior.foes
        .filter(
          (e) =>
            e.hp &&
            e.room === activeRoom() &&
            dist(e, p) < (i ? 6 : 2.85) + (e.boss ? 0.7 : 0) &&
            line(p, e),
        )
        .sort((a, b) => dist(a, p) - dist(b, p));
      if (victims.length)
        player.rotation.y = atan2(p.x - victims[0].x, p.z - victims[0].z);
      for (const [order, e] of victims.entries()) {
        e.hp = Math.max(0, e.hp - hitDamage(i, order));
        e.stun = i ? (e.boss ? 0.45 : 0.75) : 0.1;
        if (i && !e.boss) {
          e.wind = 0;
          e.cd = Math.max(e.cd, 0.35);
        }
        effects.burst(e, 0xff6853, 1.1);
        if (!e.hp) {
          if (!current().defeated.includes(e.id)) current().defeated.push(e.id);
          S.mp = Math.min(100, S.mp + 12);
          sound(380, 0.3, 780);
          if (isClear(e.room)) {
            if (S.hp < maxHP() * 0.4 && !S.pots && !e.boss) S.pots = 1;
            sync();
            notice(
              interior.room
                ? interior.hint()
                : e.room === 3
                  ? "Guardião derrotado • recolha a relíquia"
                  : "Sala purificada • ative a runa",
            );
          }
          sync();
          persist();
        }
      }
    }
    timers[i] = duration[i];
  }
  function pause() {
    panel(
      themes[interior.n].name,
      "O progresso das salas e a posição são salvos.",
      [
        ["Continuar"],
        ["Mochila", inventory],
        ["Mapa da masmorra", mapPanel],
        ["Salvar e voltar ao menu", leave],
        [
          "Voltar à superfície",
          () =>
            panel(
              "Deixar a masmorra?",
              "Guardaremos os guardiões derrotados e as runas.",
              [["Sair", () => returnSurface()], ["Continuar"]],
            ),
        ],
      ],
    );
  }
  function mapPanel() {
    if (interior.room) {
      panel(
        themes[interior.n].name,
        '<canvas width="460" height="490"></canvas><p>Ouro • Você　S • Saída　B • Chefe<br>K • Chave　A • Selo　' +
          (themes[interior.n].castle ? "V • Prisão　T • Torre" : "") +
          "<br>Turquesa • Retorno　Verde • Concluída　E • Esconderijo</p>" +
          interior.hint(),
        [["Voltar"]],
      );
      map($("article canvas"));
      return;
    }
    panel(
      "Mapa • " + themes[interior.n].name,
      '<canvas width="440" height="560"></canvas><p>◆ Runas • ■ Relíquia • Traço vermelho: porta fechada</p>',
      [["Voltar"]],
    );
    map($("article canvas"));
  }
  function actionKey(k) {
    if (k === "t") return interact();
    if (k === "escape") return pause();
    if (k === "m") return mapPanel();
    if (interior.room && (k === "l" || k === "g")) return mapPanel();
    if (k === "l")
      return panel(
        themes[interior.n].name,
        "Sala " +
          (activeRoom() + 1) +
          "/4 • " +
          current().runes +
          "/3 runas<p>" +
          themes[interior.n].relic +
          "</p>",
        [["Continuar"]],
      );
    if (k === "i") return inventory();
    if (k === "g")
      return notice(
        activeRoom() < 3
          ? "Derrote a guarda e ative a runa da sala"
          : "Derrote o guardião e recolha a relíquia",
      );
    if (k === "h") {
      profile.minimal = !profile.minimal;
      storeSettings();
      $("#hud").classList.toggle("minimal", profile.minimal);
      return;
    }
    combat(k);
  }
  function updateInterior(dt) {
    if (dialog.open) return;
    yaw = atan2(sin(yaw), cos(yaw));
    time += dt;
    let x = pressed("d", "arrowright") - pressed("a", "arrowleft") + stickX,
      z = pressed("w", "arrowup") - pressed("s", "arrowdown") + stickY;
    yaw += (pressed("e") - pressed("r")) * dt * 2;
    const l = hypot(x, z),
      speed = (dt * 6) / Math.max(1, l),
      p = pos();
    let u = (x * cos(yaw) + z * sin(yaw)) * speed,
      v = (x * sin(yaw) - z * cos(yaw)) * speed;
    if (l && hit <= 0) player.rotation.y = atan2(-u, -v);
    if (dash > 0) {
      u = dx * dt * 19;
      v = dz * dt * 19;
    }
    const oldX = p.x,
      oldZ = p.z;
    move(p, u, v);
    player.position.set(p.x, 0, p.z);
    pose(player, Math.min(1, l), sin(PI * clamp(hit / 0.32)), time);
    player.body.rotation.x = dash > 0 ? -0.46 : 0;
    S.mp = Math.min(100, S.mp + dt * (S.bells.length === 3 ? 13 : 9));
    timers.forEach((v, i) => (timers[i] = Math.max(0, v - dt)));
    inv -= dt;
    dash -= dt;
    hit -= dt;
    msg -= dt;
    if (msg <= 0) $("#notice").textContent = "";
    if (pressed("j", "tap")) combat("j");
    if (l && time - lastFoot > 0.4) {
      lastFoot = time;
      sound(92, 0.06, 67);
    }
    interior.tick?.(dt);
    if (dialog.open) return;
    const r = activeRoom();
    if (!interior.room) {
      if (roomAt(oldZ) !== r) p.back = Math.min(roomAt(oldZ), r);
      interior.doors.forEach((door, j) => {
        door.backMarker.visible = j === p.back && !door.visible;
      });
    }
    if (r !== interior.lastRoom) {
      interior.lastRoom = r;
      notice(themes[interior.n].rooms[r]);
    }
    let nearest = null;
    for (const e of interior.foes) {
      if (!e.hp || e.room !== r) continue;
      const d = dist(e, p),
        a = atan2(p.x - e.x, p.z - e.z),
        reach = e.boss ? 3.4 : 2;
      if (!nearest || d < dist(nearest, p)) nearest = e;
      // Each guardian telegraphs a distinct area attack; movement or dodge can avoid it.
      if (e.boss && d < 10) {
        e.special -= dt;
        if (e.special <= 0) {
          e.special = e.hp < e.max / 2 ? 3.3 : 4.5;
          const n = interior.n % 3;
          let centers =
            n === 0
              ? [point(e.x, e.z)]
              : n === 1
                ? [point(p.x - 2, p.z), point(p.x + 2, p.z)]
                : [point(p.x, p.z)];
          let radius = n === 0 ? 3.8 : n === 1 ? 1.65 : 2.75;
          let warning = [
            "Raízes emergem • afaste-se",
            "Cristais instáveis • procure a abertura",
            "Erupção de brasas • esquive",
          ][n];
          if (interior.n === 9) {
            warning = "Raio em cruz • procure uma diagonal";
            radius = 1.56;
            centers = [
              point(p.x, p.z),
              ...[-3, 3].flatMap((a) => [
                point(p.x + a, p.z),
                point(p.x, p.z + a),
              ]),
            ];
          } else if (interior.n === 10) {
            warning = "Coroa de fogo • fique no centro ou escape";
            radius = 1.62;
            centers = Array.from({ length: 8 }, (_, i) =>
              point(p.x + 3 * cos((i * PI) / 4), p.z + 3 * sin((i * PI) / 4)),
            );
          } else if (interior.n >= 3) {
            warning =
              [
                "Nuvem de esporos",
                "Rajada cortante",
                "Chuva de quartzo",
                "Fios de seda",
                "Maré crescente",
                "Vapor de cobre",
              ][interior.n - 3] + " • saia da luz";
            if (interior.n === 3) {
              centers = [
                point(e.x, e.z),
                ...[-1, 1].map((k) => point(e.x + 3 * k, e.z + 1)),
              ];
              radius = 2.35;
              warning = "Esporos • recue para longe da Matriarca";
            } else if (interior.n === 4) {
              centers = [-6, -3, 0, 3, 6].map((z) => point(p.x, z));
              radius = 1.8;
              warning = "Corredor de vento • saia para os lados";
            } else if (interior.n === 5) {
              centers = [point(p.x, p.z), point(-p.x, -p.z), point(0, 0)];
              radius = 1.85;
              warning = "Reflexos • evite o centro e sua imagem";
            } else if (interior.n === 6) {
              centers = [-4, -2, 0, 2, 4].map((k) => point(p.x + k, p.z + k));
              radius = 1.56;
              warning = "Teia diagonal • corte caminho pela lateral";
            } else if (interior.n === 8) {
              centers = Array.from({ length: 5 }, (_, k) =>
                point(e.x + ((p.x - e.x) * k) / 4, e.z + ((p.z - e.z) * k) / 4),
              );
              radius = 1.65;
              warning = "Perfuração • saia da linha da broca";
            } else if (interior.n === 7) {
              centers = [-4, 0, 4].map((x) => point(x, p.z));
              radius = 2.1;
            }
          }
          for (const c of centers) {
            const m = shape(
              interior.world,
              "ring",
              themes[interior.n].accent,
              c.x,
              0.13,
              c.z,
              radius,
            );
            m.rotation.x = PI / 2;
            interior.hazards.push({
              ...c,
              r: radius,
              life:
                interior.n === 8
                  ? 0.75 + centers.indexOf(c) * 0.19
                  : n === 2
                    ? 1.18
                    : 1.02,
              m,
              owner: e,
            });
          }
          notice(warning);
        }
      }
      let walk = 0;
      e.cd -= dt;
      e.stun -= dt;
      e.hit -= dt;
      e.m.rotation.y = a + PI;
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) {
          e.hit = 0.35;
          e.cd = e.boss ? 0.85 : 1.35;
          effects.burst(e, 0xff3434, reach);
          if (d < reach && line(e, p))
            wound(
              interior.room
                ? e.boss
                  ? 32
                  : 16
                : e.boss
                  ? 24 + interior.n * 6
                  : 9 + interior.n * 4 + r * 2,
            );
          if (dialog.open) break;
        }
      } else if (e.stun <= 0) {
        if (d > reach * 0.78 && d < 10) {
          const step = dt * (e.boss ? 3.1 : 2.2);
          const before = roomAt(e.z),
            prev = { x: e.x, z: e.z };
          move(e, sin(a) * step, cos(a) * step, 0.48);
          if (!interior.room && roomAt(e.z) !== before) Object.assign(e, prev);
          walk = dist(prev, e) > 0.001 ? 1 : 0;
        } else if (d <= reach * 0.8 && e.cd <= 0 && line(e, p))
          e.wind = e.boss ? 0.9 : 0.66;
      }
      e.ring.visible = e.wind > 0;
      e.ring.scale.setScalar(reach / e.m.scale.x);
      e.m.position.set(e.x, 0, e.z);
      pose(e.m, walk, e.wind > 0 ? -0.57 : sin(clamp(e.hit / 0.35) * PI), time);
    }
    if (dialog.open) return;
    for (let i = interior.hazards.length - 1; i >= 0; i--) {
      const h = interior.hazards[i];
      h.life -= dt;
      if (h.life <= 0 || !h.owner.hp) {
        interior.world.remove(h.m);
        interior.hazards.splice(i, 1);
        if (h.owner.hp) {
          effects.burst(h, 0xff6038, h.r);
          if (dist(h, p) < h.r && line(h, p)) wound(18 + (interior.n % 3) * 6);
        }
      }
    }
    if (dialog.open) return;
    interior.sconces.forEach((glow, i) => {
      const point = glow.parent.position;
      glow.material.opacity =
        0.68 + 0.13 * sin(time * 7 + i) + 0.09 * cos(time * 13 - i);
      if (dist(point, p) < 12 && Math.random() < dt * 4)
        effects.scatter(point, 1, 2.96, themes[interior.n].accent, 0.4);
    });
    effects.tick(dt, p.x - oldX, p.z - oldZ, themes[interior.n].accent);
    interior.runes.forEach((r) => (r.gem.rotation.y = time));
    const a = nearInteraction(),
      btn = $("#interact");
    btn.hidden = !a;
    btn.textContent = a ? a[0] + " • T" : "";
    $("#target").innerHTML = nearest
      ? (nearest.boss ? themes[interior.n].boss : "Guardião da masmorra") +
        '<i style="width:' +
        (100 * nearest.hp) / nearest.max +
        '%"></i>'
      : "";
    $("#hud").classList.toggle("fighting", !!nearest);
    // Keep a physical, fully opaque room. Pull the camera in and lift it
    // when a wall or pillar lies between the eye and the character.
    const room = !!interior.room, pull = room ? clamp(zoom, 7, 10) : Math.min(zoom, 6);
    const aim = vec(p.x, 1.43, p.z);
    const behind = pull * cos(pitch);
    const eye = vec(p.x - sin(yaw) * behind,
      (room ? 6.8 + pull * sin(pitch) * .65 : 5.8 + pull * sin(pitch)),
      p.z + cos(yaw) * behind);
    const constrain = () => {
      eye.x = clamp(eye.x, room ? -7.15 : -7.7, room ? 7.15 : 7.7);
      eye.z = clamp(eye.z, room ? -6.0 : -48.3, room ? 6.0 : 6.5);
    };
    const boxes = room ? interior.viewBoxes : interior.caveViewBoxes;
    const ray = new T.Ray(), at = vec(0,0,0), wallBox = new T.Box3();
    function obstructed() {
      const delta = eye.clone().sub(aim), length = delta.length();
      ray.set(aim, delta.normalize());
      const blocks = b => !b.containsPoint(aim) && ray.intersectBox(b, at) && at.distanceTo(aim) < length + .3;
      if (boxes?.some(blocks)) return true;
      if (!room) for (const w of interior.walls) {
        if (w.door >= 0 && w.door < current().runes) continue;
        wallBox.min.set(w.x-w.w/2, 0, w.z-w.d/2);
        wallBox.max.set(w.x+w.w/2, 4.8, w.z+w.d/2);
        if (blocks(wallBox)) return true;
      }
      return false;
    }
    constrain();
    for (let i = 0; i < 5 && obstructed(); i++) {
      eye.x = p.x + (eye.x-p.x)*.52;
      eye.z = p.z + (eye.z-p.z)*.52;
      eye.y = Math.min(10.8, eye.y + .7);
      constrain();
    }
    // Keep solid geometry for gameplay, but suppress visual occlusion of the
    // hero for individual props. No screen-space stipple or whole-batch holes.
    if (room) for (const prop of interior.viewProps ?? []) {
      let hides = false;
      for (const y of [.35, .85, 1.43, 2.1]) {
        const target = vec(p.x, y, p.z);
        const delta = eye.clone().sub(target), length = delta.length();
        ray.set(target, delta.normalize());
        if (prop.box.containsPoint(target) ||
            (ray.intersectBox(prop.box, at) && at.distanceTo(target) < length)) {
          hides = true; break;
        }
      }
      prop.mesh.material = hides ? translucentProp(prop.base) : prop.base;
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
  }
  function map(canvas) {
    if (interior.room) return interior.map(canvas);
    const ctx = canvas.getContext("2d"),
      w = canvas.width,
      h = canvas.height,
      k = Math.min(w / 21, h / 62);
    ctx.save();
    ctx.fillStyle = "#111726";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h * 0.85);
    ctx.scale(k, k);
    for (let r = 0; r < 4; r++) {
      ctx.fillStyle = r <= current().runes ? "#384353" : "#202635";
      ctx.fillRect(-8, rooms[r] - 6.7, 16, 13.4);
      if (r < 3) {
        ctx.fillStyle =
          r === pos().back
            ? "#21ffdc"
            : r < current().runes
              ? "#83e6aa"
              : "#fb7a6e";
        ctx.fillRect(-2, gateZ[r] - 0.35, 4, 0.7);
      }
    }
    for (const r of interior.runes) {
      ctx.fillStyle = "#c19cff";
      ctx.fillRect(r.x - 0.6, r.z - 0.6, 1.2, 1.2);
    }
    ctx.fillStyle = "#f5ce79";
    ctx.fillRect(-0.8, -46.8, 1.6, 1.6);
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(pos().x, pos().z, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function surfaceHint() {
    entries.forEach(
      (e) => (e.m.visible = dist(e, S) < (themes[e.n].castle ? 110 : 66)),
    );
    const e = nearestEntry(),
      btn = $("#interact");
    if (e && !atmosphere.state.battle) {
      btn.hidden = false;
      btn.textContent = "Entrar: " + themes[e.n].name + " • T";
    }
  }
  function surfaceMapIcon(ctx, icon) {
    entries.forEach((e) =>
      icon(
        e,
        get(e.n).reward
          ? "#63ffc1"
          : themes[e.n].castle
            ? "#ffd371"
            : "#b687ff",
        themes[e.n].castle ? 2 : 1.4,
        themes[e.n].castle ? 0 : PI / 4,
      ),
    );
    if (selected >= 0) {
      ctx.beginPath();
      ctx.strokeStyle = "#f4d4ff";
      ctx.lineWidth = 0.6;
      ctx.arc(entries[selected].x, entries[selected].z, 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  function restore() {
    const p = S.dungeonPosition;
    if (p && Number.isInteger(p.n) && p.n >= 0 && p.n < themes.length && S.hp)
      enter(p.n, true);
    else S.dungeonPosition = null;
  }
  return {
    themes,
    seek,
    active,
    scene: () => interior?.world,
    entries,
    interact,
    actionKey,
    update: updateInterior,
    restore,
    returnSurface,
    pause,
    journalPanel,
    map,
    surfaceHint,
    surfaceMapIcon,
    info: () =>
      interior?.room
        ? {
            title: themes[interior.n].name,
            progress: interior.hint(),
            region: interior.room().name,
          }
        : active()
          ? {
              title: themes[interior.n].name,
              progress:
                "Sala " +
                (activeRoom() + 1) +
                "/4 • Runas " +
                current().runes +
                "/3",
              region: themes[interior.n].rooms[activeRoom()],
            }
          : null,
    sword,
    magic,
    bonusHP: () =>
      (get(1).reward ? 20 : 0) +
      12 * S.dungeons.slice(9).filter((d) => d.reward).length,
    selected: () => (selected >= 0 ? entries[selected] : null),
    // The ordinary action paths are tested against this live state, not alternate combat rules.
    clearTarget: () => {
      selected = -1;
    },
    state: () => interior,
    enter,
    blocked,
  };
}
