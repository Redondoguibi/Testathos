"use strict";
const threads = [
  [
    "Os esporos perderam a luz da árvore-mãe",
    "O espírito procura o ninho",
    "O Ceifador caça pelo som",
    "A passagem está livre",
  ],
  [
    "A carta traz o rumo da frota",
    "O selo dura nove segundos",
    "O Lanceiro confiscou o óleo",
    "O farol já tem combustível",
  ],
  [
    "A luneta perdeu o reflexo da lua",
    "O enigma indica o astro",
    "O reflexo precisa apontar ao norte",
    "A lente está alinhada",
  ],
  [
    "Só o luar abre o botão",
    "A semente precisa de terra",
    "O Jardineiro quer arrancar o broto",
    "Os canteiros voltaram à vida",
  ],
  [
    "A frota espera água para partir",
    "A água chegou à cisterna",
    "Os feridos precisam de duas poções",
    "O cais está livre",
  ],
  [
    "A chave dá partida no dínamo",
    "A chave exige duas cargas",
    "O motor despertou o Colosso",
    "As engrenagens estão soltas",
  ],
];
function missionNote(n) {
  if (finished(n)) return "";
  if (n >= 5 && n <= 10) {
    const i = n - 5,
      j = S.voyages[i];
    return (
      "<p>" +
      threads[i][j] +
      ".</p>" +
      stopNames[i]
        .map((s, k) => (k < j ? "✓ " : k === j ? "◆ " : "· ") + s)
        .join("<br>")
    );
  }
  if (n < 3)
    return (
      "<p>" +
      siteNames
        .slice(n * 4, n * 4 + 4)
        .map(
          (s, k) =>
            (cleared(n * 4 + k)
              ? "✓ "
              : k === 3 && seals(n) < 3
                ? "🔒 "
                : "◆ ") + s,
        )
        .join("<br>") +
      "</p>"
    );
  return "";
}
function placeTitle(p) {
  if (!p) return null;
  for (const l of frontier.lands) {
    const j = l.stops.indexOf(p);
    if (j >= 0) return stopNames[l.i][j];
  }
  return (
    siteNames[sites.indexOf(p)] ||
    (p === mira ? "Mira" : p === frontier.pole ? "Observatório do Norte" : null)
  );
}

function drawRoute(ctx, route, scale) {
  if (!route.length) return;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(S.x, S.z);
  for (const p of route) ctx.lineTo(p.x, p.z);
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = 6 / scale;
  ctx.strokeStyle = "#102337";
  ctx.stroke();
  ctx.lineWidth = 3 / scale;
  ctx.strokeStyle = "#ffe778";
  ctx.stroke();
  ctx.setLineDash([2 / scale, 11 / scale]);
  ctx.lineDashOffset = (-time * 12) / scale;
  ctx.strokeStyle = "#fff";
  ctx.stroke();
  ctx.restore();
}

function goldKey(parent) {
  const m = group(parent),
    box = cached("keyBar", () => new T.BoxGeometry());
  part(m, hoop, brass, 0, 0.5, 0, 0.28);
  part(m, box, brass, 0, -0.18, 0, 0.13, 0.94, 0.14);
  for (const y of [-0.58, -0.33])
    part(m, box, brass, 0.15, y, 0, 0.31, 0.11, 0.14);
  shape(m, "gem", 0xffdf72, 0, 0.5, 0, 0.113, 0.15, 0.11);
  return m;
}

// Each shot holds simulation time, including combat cooldowns and delivery timers.
const cinema = {
  queue(p, title, line, i) {
    if (profile.calm) return;
    this.shot = { p, title, line, i, t: 0 };
  },
  rest(fire, title, fromHour, hour) {
    if (profile.calm || !fire) return;
    this.shot = { rest: true, p: fire, title, fromHour, hour, t: 0 };
  },
  stop() {
    const q = this.shot;
    if (q?.rest && this.playing) {
      player.position.set(S.x, height(S.x, S.z), S.z);
      player.rotation.y = q.rotation;
      player.sword.visible = q.sword;
      for (const leg of player.legs) leg.thigh.position.y = 0.85;
      player.body.rotation.x = 0;
      player.cape.scale.y = 1;
      player.pace = 0;
      pose(player, 0, 0, time);
      atmosphere.tick(0, false, S.hour);
    }
    if (this.lights) this.lights.visible = false;
    this.shot = null;
    this.playing = false;
    this.bar?.remove();
    $("#hud").style.visibility = "";
    held.clear();
    stickX = stickY = 0;
    attackPointers.clear();
    drag = null;
    $("#stick i").style.transform = "";
  },
  restTick(q, dt) {
    const f = q.p, duration = 4.4;
    const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
    if (!this.playing) {
      this.playing = true;
      q.rotation = player.rotation.y;
      q.sword = player.sword.visible;
      // Stage the existing knight on the road side of the fire; never move S.
      const a = atan2(-3, 2);
      q.seat = point(f.x + 1.7 * sin(a), f.z + 1.7 * cos(a));
      q.focus = point((q.seat.x + f.x) / 2, (q.seat.z + f.z) / 2);
      q.bearing = a + 1.35;
      // Test real nearby scenery (including non-colliding tents and trunks).
      // Resolve once per shot, never raycast the whole world on every frame.
      const radius = camera.aspect < 1 ? Math.max(6.2, 3.45/camera.aspect) : 4.6;
      const center = vec(q.focus.x, (f.y+height(q.seat.x,q.seat.z))/2+.83, q.focus.z);
      const nearby = [], transform = new T.Matrix4(), bounds = new T.Sphere();
      const local = new T.Sphere(center, radius*1.1+2);
      const twoSided = new T.MeshBasicMaterial({side:T.DoubleSide});
      for (const m of scene.children) {
        if (!m.isInstancedMesh || !m.visible || !m.boundingSphere) continue;
        if (!bounds.copy(m.boundingSphere).applyMatrix4(m.matrixWorld).intersectsSphere(local)) continue;
        const geo = m.geometry;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        for (let j=0; j<m.count; j++) {
          m.getMatrixAt(j,transform);
          transform.premultiply(m.matrixWorld);
          bounds.copy(geo.boundingSphere).applyMatrix4(transform);
          if (bounds.radius < .25 || !bounds.intersectsSphere(local)) continue;
          const proxy = new T.Mesh(geo,twoSided);
          proxy.matrixWorld.copy(transform);
          nearby.push({proxy,bounds:bounds.clone()});
        }
      }
      const ray = new T.Raycaster(), targets = [
        vec(q.seat.x,height(q.seat.x,q.seat.z)+.55,q.seat.z),
        vec(q.seat.x,height(q.seat.x,q.seat.z)+1.45,q.seat.z),
        vec(f.x,f.y+.85,f.z),
      ];
      let best = -Infinity;
      for (const delta of [1.35,-1.35,.85,-.85,2.1,-2.1,.4,-.4,2.6,-2.6]) {
        const angle = a+delta;
        let blocked = 0;
        for (const sweep of [-.12,.12]) {
          const eye = vec(center.x+sin(angle+sweep)*radius,center.y+1.42,center.z+cos(angle+sweep)*radius);
          eye.y = Math.max(eye.y,height(eye.x,eye.z)+1.3);
          for (const target of targets) {
            const direction = target.clone().sub(eye);
            ray.far = direction.length()-.32;
            ray.set(eye,direction.normalize());
            const hits = [];
            for (const {proxy,bounds} of nearby)
              if (ray.ray.intersectsSphere(bounds)) proxy.raycast(ray,hits);
            if (hits.length) blocked++;
          }
        }
        const score = -blocked*10 - Math.abs(Math.abs(delta)-1.35);
        if (score>best) {best=score;q.bearing=angle;}
        if (blocked===0 && Math.abs(delta)===1.35) break;
      }
      twoSided.dispose();
      this.bar = document.createElement("button");
      this.bar.id = "film";
      this.bar.className = "camp-rest";
      this.bar.onclick = () => this.stop();
      this.bar.setAttribute("aria-label", "Pular descanso");
      this.bar.innerHTML = "<strong>À luz da fogueira</strong><span></span><small>Pular ›</small>";
      this.bar.querySelector("span").textContent = q.title + " • Vida e energia restauradas";
      document.body.append(this.bar);
      $("#hud").style.visibility = "hidden";
      held.clear();
      attackPointers.clear();
      stickX = stickY = 0;
      player.sword.visible = false;
    }
    q.t += dt;
    if (q.t >= duration) { this.stop(); return false; }
    const u = q.t / duration, settle = ease((q.t - .25) / .8) * ease((duration - q.t - .2) / .75);
    const y = height(q.seat.x, q.seat.z);
    player.position.set(q.seat.x, y, q.seat.z);
    player.rotation.y = atan2(q.seat.x - f.x, q.seat.z - f.z);
    player.pace = 0;
    pose(player, 0, 0, time + q.t);
    for (let j = 0; j < 2; j++) {
      const leg = player.legs[j], arm = player.arms[j];
      leg.thigh.position.y = .85 - settle * .37;
      leg.thigh.rotation.x = settle * 1.35;
      leg.knee.rotation.x = -settle * 1.55;
      arm.arm.rotation.x = .12 + settle * .62;
      arm.arm.rotation.z = (j ? 1 : -1) * .12;
      arm.elbow.rotation.x = .4 + settle * .35;
    }
    player.body.position.y = .85 - settle * .37;
    player.body.rotation.x = -settle * .12;
    player.head.rotation.x = settle * -.17 + .035 * sin(q.t*2);
    player.cape.scale.y = 1 - settle * .23;
    const a = q.bearing + .24 * (ease(u) - .5),
      radius = (camera.aspect < 1 ? Math.max(6.2, 3.45/camera.aspect) : 4.6) * (1.05 - .12*ease(u));
    camera.position.set(q.focus.x + sin(a)*radius, (f.y+y)/2+2.25, q.focus.z + cos(a)*radius);
    camera.position.y = Math.max(camera.position.y, height(camera.position.x,camera.position.z)+1.3);
    camera.lookAt(q.focus.x, (f.y+y)/2+.83, q.focus.z);
    sky.position.copy(camera.position);
    sun.target.position.copy(player.position);
    const elapsed = (q.hour-q.fromHour+24)%24;
    atmosphere.tick(dt, false, (q.fromHour + elapsed*ease((q.t-.55)/2.8))%24, time+q.t);
    effects.tick(dt, 0, 0);
    this.bar.style.setProperty("--fade", 1 - Math.min(ease(q.t/.42), ease((duration-q.t)/.42)));
    return true;
  },
  tick(dt) {
    const q = this.shot;
    if (!q || dialog.open || dungeon.active()) return false;
    if (q.rest) return this.restTick(q, dt);
    if (!this.playing) {
      this.playing = true;
      if (!this.lights) {
        this.lights = group();
        for (let j = 0; j < 30; j++)
          shape(this.lights, "gem", 0xffe181, 0, 0, 0, 0.045, 0.11, 0.045);
      }
      this.lights.visible = true;
      this.lights.position.set(q.p.x, height(q.p.x, q.p.z), q.p.z);
      this.bar = document.createElement("button");
      this.bar.id = "film";
      this.bar.onclick = () => this.stop();
      this.bar.innerHTML =
        "<strong>" + q.title + "</strong>" + q.line + "<small>Pular ›</small>";
      document.body.append(this.bar);
      $("#hud").style.visibility = "hidden";
      soundtrack?.chime();
      refreshLandmarks();
    }
    q.t += dt;
    if (q.t > 5.6) {
      this.stop();
      return false;
    }
    const { p, i } = q,
      u = q.t / 5.6,
      k = u * u * (3 - 2 * u);
    const [radius, alt, focus, sweep] = [
      [17, 13, 5, 1.1],
      [23, 21, 7, -0.8],
      [21, 16, 6, 1.1],
      [13, 10, 3, -1.0],
      [22, 16, 6, 0.9],
      [16, 13, 2, -1.3],
      [24, 17, 7, 0.9],
      [25, 18, 8, -0.9],
      [27, 19, 8, 0.9],
      [23, 17, 6, 1.2],
    ][i];
    // Travel along the approach road rather than orbit through off-road trees.
    const approach = i < 6 ? frontier.lands[i].stops[2] : i < 9
      ? sites[(i-6)*4+2] : frontier.lands[1].stops[3];
    // The Observatory is at the north edge; the southern road puts the lighthouse roof in front.
    const bearing = i === 9 ? PI : atan2(approach.x-p.x, approach.z-p.z);
    const a = bearing + (k - 0.5) * sweep * .45,
      r = radius * (1.05 - 0.17 * k),
      y = height(p.x, p.z);
    this.lights.children.forEach((m, j) => {
      const t = j * 2.4 + q.t,
        rise = (j / 30 + u) % 1;
      const radius = i === 9 ? (1 - k) * 5 : 1 + rise * 2;
      m.position.set(sin(t) * radius, 0.35 + rise * focus * 2, cos(t) * radius);
      m.rotation.z = t;
      m.scale.setScalar(0.09 * sin(PI * rise));
    });
    camera.position.set(
      p.x + sin(a) * r,
      y + alt * (1 - 0.16 * k),
      p.z + cos(a) * r,
    );
    camera.position.y = Math.max(
      camera.position.y,
      height(camera.position.x, camera.position.z) + 1,
    );
    camera.lookAt(p.x, y + focus, p.z);
    sky.position.copy(camera.position);
    if (q.t - dt < 2.4 && q.t >= 2.4) sound(660, 0.8, 990);
    return true;
  },
};

function bossCrest(m, i, color) {
  const crest = group(m.body, 0, 0.56, 0.32);
  const wings = [1, 3, 4, 9].includes(i);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3 + (i % 4); j++) {
      const a = 0.28 + j * 0.24;
      const piece = part(
        crest,
        i === 0 ? sphere : jewel,
        j % 2 ? material("steel", color) : material("light", color),
        side * (0.48 + sin(a) * 0.45),
        cos(a) * 0.54,
        0.1,
        0.09 + (i === 0 ? 0.12 : 0),
        wings ? 0.76 : 0.28,
        0.12,
        -side * a,
      );
      if (i === 5 || i === 8) piece.scale.x = 0.21;
    }
  }
  if ([2, 5, 6, 10].includes(i))
    shape(crest, "ring", color, 0, 0.24, 0.16, 1.01);
}

function frontierVolley(e) {
  const phase = (e.phase = (e.phase || 0) + 1);
  const fan = (count, gap, shift = 0) =>
    Array.from(
      { length: count },
      (_, j) => (j - (count - 1) / 2) * gap + shift,
    );
  e.speed = [3, 11, 7, 4, 8, 5, 7][e.i];
  switch (e.i) {
    case 0:
      return fan(8, PI / 4, phase * 0.35);
    case 1:
      spellClock = phase % 3 ? 0.62 : 3;
      return [0];
    case 2:
      return fan(6, 0.31);
    case 3:
      return fan(5, 0.55, phase % 2 ? 0.26 : -0.26);
    case 4:
      return phase % 2 ? [-0.72, -0.36, 0.36, 0.72] : [-0.13, 0, 0.13];
    case 5:
      return fan(10, PI / 5, phase * 0.31);
    default:
      spellClock = phase % 4 ? 0.68 : 3;
      return fan(6, PI / 3, phase * 0.38);
  }
}

function createLocals() {
  // Each trail starts with a witness. The other character can also be found first.
  const stories = [
    [
      "O mel das sombras",
      "Nara",
      "Bento",
      "As abelhas de Bento só pousam no escuro. Uma lanterna ficou acesa na colmeia.",
      "O enxame está fugindo. Como guio as abelhas de volta?",
      ["Apagar a lanterna", "Queimar a colmeia"],
      0,
      "Na escuridão, as abelhas desenham a entrada com luz verde.",
    ],
    [
      "A vela rasgada",
      "Ivo",
      "Lia",
      "Lia perdeu o leme. Para voltar, precisa soltar o pano quando o vento vier do sul.",
      "A bússola aponta para o norte. De onde deve soprar o vento?",
      ["Do norte", "Do sul", "Do poente"],
      1,
      "Uma rajada infla a vela. Lia retoma a rota do correio.",
    ],
    [
      "O eco do gelo",
      "Suri",
      "Élio",
      "O lago rachou ao terceiro golpe. Élio precisa repetir o sinal da margem oposta, agudo, grave, agudo.",
      "Qual foi o sinal dos mineiros?",
      [
        "Grave • agudo • grave",
        "Agudo • agudo • grave",
        "Agudo • grave • agudo",
      ],
      2,
      "Três notas respondem do outro lado. Os mineiros estão vivos.",
    ],
    [
      "Vigília de seda",
      "Mai",
      "Lino",
      "Os casulos de Lino só se abrem à noite. Leve uma vigília até eles depois das 19h.",
      "A lua subiu. Há um movimento sob a seda.",
      ["Aguardar em silêncio"],
      0,
      "Uma nuvem de mariposas escapa para o luar.",
    ],
    [
      "O bote sem nome",
      "Ema",
      "Dário",
      "Dário encontrou um bote. A mãe do remador bordou uma concha na vela.",
      "Qual destas velas pertence ao sobrevivente?",
      ["A da âncora", "A da concha"],
      1,
      "Dário ergue a vela e a família responde da praia.",
    ],
    [
      "A última sombra",
      "Ravi",
      "Ada",
      "O poço escondido fica na direção da sombra quando o sol nasce.",
      "Onde começamos a cavar?",
      ["Leste", "Norte", "Oeste"],
      2,
      "A areia escurece e água fresca brota do poço.",
    ],
  ];
  S.favors ??= Array(6).fill(0);
  const people = [];
  let vigil = 0,
    completeVigil;
  for (const { camp, i, theme, x, sign } of frontier.lands) {
    const story = stories[i];
    for (let j = 0; j < 2; j++) {
      const origin = j
        ? point(x - 20, sign * 119)
        : point(camp.x + 6, camp.z + sign * 2);
      const p =
        Array.from({ length: 24 }, (_, k) =>
          point(
            origin.x + Math.cos(k * 2.4) * k * 0.32,
            origin.z + Math.sin(k * 2.4) * k * 0.32,
          ),
        ).find(
          (q) =>
            obstacles.every((o) => dist(q, o) > o.r + 1.25) &&
            dungeon.entries.every((o) => dist(q, o) > 4) &&
            bases.every((o) => dist(q, o) > 5.6),
        ) || origin;
      const m = healer.clone();
      scene.add(m);
      m.position.set(p.x, height(p.x, p.z), p.z);
      m.scale.setScalar(0.87 + 0.04 * ((2 * i + j) % 6));
      for (const c of m.children) {
        if (c.material === cloak || c.material === tunic)
          c.material = material("silk", j ? theme.tint : theme.ground);
        if (c.isSprite || c.geometry === jewel) c.visible = false;
      }
      if (j) part(m, sphere, leather, 0, 1.98, 0, 0.47, 0.084, 0.46);
      else part(m, sphere, leather, 0, 1, -0.34, 0.32, 0.4, 0.2);
      const marker = shape(m, "gem", theme.tint, 0, 2.65, 0, 0.12, 0.25, 0.12);
      people.push({
        ...p,
        m,
        marker,
        i,
        j,
        name: story[j + 1],
        info: story[0],
      });
    }
  }
  // Small landscape clusters away from quest landmarks, batched per region.
  const patchSphere = profile.low ? new T.SphereGeometry(1, 8, 5) : sphere;
  const patches = frontier.lands.map(({ x, sign, i, theme, stops }) => {
    const root = group(),
      light = material("light", theme.tint),
      skin = material("silk", theme.leaf);
    for (let k = 0; k < 48; k++) {
      const a = x + 32 * sin(27 * k + 4),
        b = sign * (63 + ((k * 43) % 119));
      if (path(a, b) < 4 || stops.some((p) => dist(p, point(a, b)) < 9))
        continue;
      const m = group(root, a, height(a, b), b);
      m.rotation.y = k * 2.4;
      m.scale.setScalar(0.55 + 0.48 * Math.abs(sin(k)));
      for (let n = -1; n <= 1; n++) {
        const h = 1.35 - 0.56 * Math.abs(n);
        if (i === 0) {
          part(m, patchSphere, leather, n * 0.55, h * 0.43, 0, 0.09, h * 0.55, 0.09);
          part(m, patchSphere, light, n * 0.55, h, 0, 0.42, 0.19, 0.42);
        } else if (i === 1) {
          part(m, patchSphere, skin, n * 0.35, h * 0.5, 0, 0.045, h, 0.05, -0.23);
          part(
            m,
            patchSphere,
            brass,
            n * 0.35 + 0.23 * h,
            h * 1.48,
            0,
            0.1,
            0.32,
            0.1,
            -0.23,
          );
        } else if (i === 2)
          part(
            m,
            jewel,
            n ? skin : light,
            n * 0.38,
            0.37,
            0,
            0.3,
            h * 1.6,
            0.3,
            -n * 0.42,
          );
        else if (i === 3) {
          for (let l = 0; l < 5; l++)
            part(
              m,
              patchSphere,
              skin,
              n * 0.58,
              0.15 + 0.19 * h,
              0,
              0.13,
              0.34,
              0.13,
              l * 1.26,
            );
          part(m, patchSphere, light, n * 0.58, 0.37, 0.13, 0.12);
        } else if (i === 4) {
          for (let l = 0; l < 4; l++)
            part(
              m,
              patchSphere,
              skin,
              n * 0.58,
              0.26,
              0,
              0.1,
              h * 0.58,
              0.12,
              (l - 1.5) * 0.53,
            );
        } else {
          part(
            m,
            boulder,
            n ? leather : brass,
            n * 0.62,
            0.08,
            0,
            0.47,
            h,
            0.45,
            -n * 0.38,
          );
          if (!n) part(m, hoop, brass, 0, 1, 0, 0.82);
        }
      }
    }
    for (const cluster of [...root.children]) {
      for (const mesh of [...cluster.children]) root.attach(mesh);
      root.remove(cluster);
    }
    packDecor(root);
    return { root, x, z: sign * 122 };
  });
  function talk(p) {
    const { i, j } = p,
      [title, a, b, clue, ask, choices, correct, end] = stories[i];
    if (S.favors[i] === 2) return panel(p.name, end, [["Até logo"]]);
    if (!j)
      return panel(title, a + " • " + clue, [
        [
          "Encontrar " + b,
          () => {
            S.favors[i] = 1;
            markPlace(people[i * 2 + 1], b);
          },
        ],
        ["Depois"],
      ]);
    if (i === 3 && S.hour >= 6 && S.hour < 19)
      return panel(
        title,
        "Lino • Volte depois das 19h. Pode descansar na fogueira.",
        [["Voltar"]],
      );
    const finish = () => {
      S.favors[i] = 2;
      S.hp = maxHP();
      S.mp = 100;
      effects.scatter(p, 48, 1, reaches[i].tint);
      soundtrack?.chime();
      persist();
      panel(
        title,
        end +
          "<p>Descanso completo • " +
          S.favors.filter((v) => v === 2).length +
          "/6 histórias</p>",
        [["Continuar"]],
      );
    };
    if (i === 3) {
      if (!vigil)
        return panel(
          title,
          "Lino • Fique perto dos casulos por seis segundos sem atacar.",
          [
            [
              "Iniciar vigília",
              () => {
                vigil = 6;
                completeVigil = finish;
              },
            ],
            ["Voltar"],
          ],
        );
      return notice("Aguarde em silêncio");
    }
    if (i === 1) {
      const aligned = cos(yaw) > 0.965;
      return panel(
        title,
        "Lia • O vento chega do sul. Aponte a câmera para o norte e solte a vela.",
        [
          [
            "Soltar vela",
            () =>
              aligned
                ? finish()
                : notice("Gire a câmera até N ficar no centro"),
          ],
          ["Voltar"],
        ],
      );
    }
    if (i === 2) {
      const play = (step = 0) =>
        panel(title, "Élio • Reproduza o sinal dos mineiros. " + step + "/3", [
          ...["Grave", "Agudo"].map((name, k) => [
            name,
            () => {
              sound(k ? 740 : 330);
              if (k === step % 2)
                return notice("O eco se perdeu • Suri conhece o sinal");
              if (step === 2) finish();
              else play(step + 1);
            },
          ]),
          ["Voltar"],
        ]);
      return play();
    }
    panel(title, b + " • " + ask, [
      ...choices.map((s, k) => [
        s,
        () => {
          if (k !== correct) return notice("Peça uma pista a " + a);
          finish();
        },
      ]),
      ["Ouvir " + a, () => markPlace(people[2 * i], a)],
      ["Voltar"],
    ]);
  }
  return {
    places: () => people.filter((p) => S.favors[p.i] === p.j),
    offer() {
      const p = people.find((q) => dist(q, S) < 2.65);
      return p && ["Falar com " + p.name, () => talk(p)];
    },
    tick(dt) {
      if (vigil > 0 && !dialog.open) {
        const p = people[7];
        if (
          dist(p, S) > 3 ||
          hit > 0 ||
          dash > 0 ||
          (S.hour >= 6 && S.hour < 19)
        ) {
          vigil = 0;
          notice("Vigília interrompida");
        } else {
          vigil -= dt;
          notice("Vigília • " + Math.ceil(vigil) + " s");
          if (vigil <= 0 && !dialog.open) {
            vigil = 0;
            completeVigil();
          }
        }
      }
      for (const patch of patches) patch.root.visible = dist(patch, S) < 132;
      for (const p of people) {
        p.m.visible = dist(p, S) < 42;
        if (!p.m.visible) continue;
        p.m.rotation.y = atan2(S.x - p.x, S.z - p.z);
        p.marker.visible = S.favors[p.i] === p.j;
        p.marker.position.y = 2.66 + 0.11 * sin(time * 3 + p.i);
        p.marker.rotation.y = time;
        if (p.j && S.favors[p.i] === 2 && Math.random() < dt * 5)
          effects.scatter(p, 2, 1.7, reaches[p.i].tint);
      }
    },
  };
}
