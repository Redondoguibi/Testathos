"use strict";
// Ambient motion uses a separate random stream. The fixed terrain stays identical.
function createAtmosphere() {
  let rng = 18417;
  function sample() {
    rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
    return rng / 4294967296;
  }
  const paintClock = (hour = S.hour) =>
    String(Math.floor(hour)).padStart(2, "0") +
    ":" +
    String(Math.floor((hour % 1) * 60)).padStart(2, "0");
  const sunTones = [0xffce92, 0xe1f4ff, 0xff9851].map((c) => new T.Color(c));
  const frontierFog = reaches.map((t) => new T.Color(t.fog));
  const fogTones = [0xffbf99, 0xc2daff, 0xdd7859].map((c) => new T.Color(c));
  const daylight = new T.Color(0xffece4);
  const moonLight = new T.Color(0x8cb5ff),
    nightFog = new T.Color(0x263665),
    stormFog = new T.Color(0x6c829a);
  const flicker = new T.PointLight(0xff852e, 16, 11, 1.75),
    lantern = new T.PointLight(0xffce7c, 0, 7, 1.65);
  scene.add(flicker, lantern);
  const handLight = part(
    player,
    jewel,
    material("light", 0xffc055),
    -0.365,
    0.94,
    0.085,
    0.059,
    0.125,
    0.059,
  );
  const hearths = bases.map((b) => {
    const x = b.x + 3,
      z = b.z - 2,
      y = height(x, z);
    const m = group(scene, x, y, z);
    const flames = [];
    for (let i = 0; i < 7; i++) {
      let a = i * 2.4;
      const log = part(
        m,
        trunk,
        leather,
        0.15 * cos(a),
        0.18,
        0.15 * sin(a),
        1.92,
        0.68,
        1.92,
        1.11,
        a,
      );
      log.castShadow = false;
      const f = part(
        m,
        sphere,
        material("light", i % 2 ? 0xfe4810 : 0xffba32),
        0.28 * sin(a),
        0.51,
        0.29 * cos(a),
        0.14,
        0.4,
        0.13,
      );
      flames.push(f);
    }
    const glow = aura(m, 3.6, 0xff712a, 0.8);
    return { x, z, y, m, flames, glow };
  });
  // Wrap precipitation around the camera without dragging it with the hero.
  const count = profile.low ? 340 : 1080;
  function field(n, size, color) {
    const geo = new T.BufferGeometry();
    const points = new T.BufferAttribute(new Float32Array(n * 3), 3);
    points.setUsage(T.DynamicDrawUsage);
    geo.setAttribute("position", points);
    const mat = new T.PointsMaterial({
      map: glowTexture,
      color,
      size,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const cloud = new T.Points(geo, mat);
    cloud.frustumCulled = false;
    scene.add(cloud);
    return { cloud, points, mat };
  }
  const flakes = field(count, 0.15, 0xe5faff);
  const rainGeometry = new T.BufferGeometry();
  const drops = new T.BufferAttribute(new Float32Array(count * 6), 3);
  drops.setUsage(T.DynamicDrawUsage);
  rainGeometry.setAttribute("position", drops);
  const shower = new T.LineSegments(
    rainGeometry,
    new T.LineBasicMaterial({
      color: 0xaccffd,
      transparent: true,
      depthWrite: false,
      opacity: 0.37,
    }),
  );
  shower.frustumCulled = false;
  scene.add(shower);
  const offsets = Array.from({ length: count }, () => [
    sample() * 26 - 13,
    sample() * 14,
    sample() * 26 - 13,
  ]);
  let prevX = S.x,
    prevY = player.position.y,
    prevZ = S.z;
  const wrap = (v, period) => v - Math.floor(v / period) * period;
  function weather(dt, state, clock = time) {
    const { storm, region, night } = state;
    const biome = frontierIndex(S.x, S.z);
    const ash = region === 2 || biome === 0,
      snow = region === 1 || biome === 3;
    const density = snow
      ? 0.32 + 0.68 * storm
      : ash
        ? 0.11 + 0.34 * storm
        : storm;
    flakes.mat.color.set(
      biome === 3
        ? 0xff9dca
        : biome === 0
          ? 0x6affcd
          : biome === 5
            ? 0xffbf57
            : snow
              ? 0xe6faff
              : ash
                ? 0xff571d
                : 0xa6cfff,
    );
    flakes.mat.size = biome === 3 ? 0.23 : snow ? 0.145 : ash ? 0.119 : 0.086;
    flakes.mat.opacity = snow ? 0.95 : ash ? 0.8 : 0.57;
    const total = Math.floor(count * density);
    flakes.cloud.visible = ash || snow;
    flakes.cloud.geometry.setDrawRange(0, total);
    shower.visible = !ash && !snow && storm > 0.02;
    shower.material.opacity = 0.12 + storm * 0.25;
    rainGeometry.setDrawRange(0, total * 2);
    const wet = region === 0 && !snow && !ash ? storm : 0;
    soil.roughness = 0.87 - 0.47 * wet;
    soil.color.setScalar(1 - wet * 0.35);
    soil.metalness = 0.09 * wet;
    for (let i = 0; i < total; i++) {
      const o = offsets[i];
      const wind = 0.8 + state.gust * 1.6 + storm * 3.2;
      const fall = ash ? 1.6 : snow ? -1.34 - 0.82 * sin(i * 8.7) : -14;
      o[0] = wrap(o[0] + prevX - S.x + 13 + dt * wind, 26) - 13;
      o[2] = wrap(o[2] + prevZ - S.z + 13, 26) - 13;
      o[1] = wrap(o[1] + prevY - player.position.y + dt * fall, 14);
      const x = S.x + o[0] + (snow ? 0.52 * sin(clock * 1.8 + i) : 0),
        y = player.position.y + o[1] - 3,
        z = S.z + o[2] + 0.5 * sin(clock + i);
      if (shower.visible) {
        drops.setXYZ(i * 2, x, y, z);
        drops.setXYZ(i * 2 + 1, x - 0.083 * state.gust, y + 0.39, z);
      } else flakes.points.setXYZ(i, x, y, z);
    }
    if (shower.visible) drops.needsUpdate = true;
    else flakes.points.needsUpdate = true;
    prevX = S.x;
    prevY = player.position.y;
    prevZ = S.z;
    const f = state.fire;
    flicker.position.set(f.x, f.y + 1.05, f.z);
    flicker.intensity = 15 + 3 * sin(clock * 14) + 2 * sin(clock * 21);
    if (sample() < dt * 7) effects.scatter(f, 1, 0.66);
    for (const h of hearths) {
      h.glow.material.opacity = 0.48 + 0.05 * sin(clock * 7);
      h.flames.forEach((m, i) => {
        m.scale.y =
          0.33 + 0.18 * sin(clock * 6 + i * 2.3) + 0.1 * cos(clock * 11 + i);
        m.position.y = 0.26 + m.scale.y;
        m.rotation.z = 0.22 * cos(i + clock * 8) - 0.09 * state.gust;
      });
    }
    lantern.position.copy(player.position);
    lantern.position.y += 1.5;
    lantern.intensity = night * 5;
    handLight.visible = night > 0.26;
  }
  // Flock leader follows a wide circuit over the valley. Staggered wingbeats
  // and offsets preserve a V formation as the birds bank into the turn.
  const wingMesh = grid(6, 3, (u, v) => [
    u * 0.81,
    0.17 * sin(u * PI),
    (0.4 - u * 0.36) * (v - 0.5) + u * u * 0.19,
  ]);
  const wings = material("silk", 0x231b34);
  const flock = Array.from({ length: 9 }, (_, i) => {
    const m = group();
    part(m, sphere, wings, 0, 0, 0, 0.088, 0.082, 0.25);
    const pair = [-1, 1].map((s) => part(m, wingMesh, wings, 0, 0, 0, s, 1, 1));
    return { m, pair };
  });
  function birds(state) {
    let phase = time * 0.124 - 0.45;
    flock.forEach(({ m, pair }, i) => {
      const d = Math.ceil(i / 2),
        s = i % 2 ? 1 : -1,
        a = phase - d * 0.049;
      m.visible = state.night < 0.8 && state.region !== 2 && state.storm < 0.8;
      m.position.set(
        (state.region === 1 ? -76 : 0) + (30 + d * s * 1.47) * sin(a),
        10 + d * 0.31 + sin(time * 0.62 + i * 0.26),
        -3 + 18 * cos(a),
      );
      m.rotation.y = atan2(30 * cos(a), -18 * sin(a));
      m.rotation.z = -0.24;
      pair.forEach(
        (w, j) =>
          (w.rotation.z =
            (j ? 1 : -1) *
            (0.14 +
              0.49 *
                sin(i * 0.72 + time * 6.2) *
                clamp(0.6 + 0.85 * sin(time * 1.23 + i * 0.21)))),
      );
    });
  }
  // Reclaimed sites remain lit on later visits, including after a reload.
  const beacons = sites.map((s, i) => {
    const beacon = group(scene, s.x, height(s.x, s.z), s.z);
    const glow = aura(beacon, 4, 0x4dffbd, 2);
    glow.scale.set(1.5, 6, 1);
    const star = part(
      beacon,
      jewel,
      material("light", 0x68ffb1),
      0,
      2.5,
      0,
      0.21,
      0.51,
      0.21,
    );
    const circlet = part(beacon, hoop, brass, 0, 2.5, 0, 0.66);
    return { beacon, star, circlet, glow };
  });
  const state = {
    region: regionAt(S.x),
    night: 0,
    storm: 0,
    gust: 0,
    fire: hearths[0],
  };
  let flash = 0,
    lightning = 0,
    opening = 0;
  const smooth = (a, b, x) => {
    let t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  function tick(dt, battle, visualHour = null, clock = time) {
    const land = frontierIndex(S.x, S.z);
    const region = (state.region =
      land < 0 ? regionAt(S.x) : [0, 0, 1, 0, 0, 2][land]);
    const chapter = land < 0 ? region : land + 5;
    if (visualHour === null) S.hour = (S.hour + dt / 22) % 24;
    const hour = visualHour ?? S.hour;
    const a = ((hour - 6) * PI) / 12,
      elevation = sin(a);
    const day = smooth(-0.21, 0.2, elevation),
      night = (state.night = 1 - day);
    const storm = (state.storm =
      smooth(-0.02, 0.82, sin(((hour - 18) * PI) / 3)) *
      (finished(chapter) ? 0.26 : 1));
    const gust = (state.gust =
      0.65 + 0.31 * sin(clock * 1.7) + 0.23 * cos(clock * 0.47) + storm);
    state.battle = battle;
    state.fire = hearths[land < 0 ? region : land + 3];
    if (visualHour === null && (lightning -= dt) < 0 && storm > 0.84 && !region && !profile.calm) {
      lightning = 10 + sample() * 14;
      flash = 0.43;
      soundtrack?.thunder();
    }
    flash = Math.max(0, flash - dt * 1.45);
    air.clock.value = clock;
    air.day.value = day;
    air.gust.value = gust;
    air.elevation.value = elevation;
    air.aurora.value = region === 1 ? 1 : 0.12;
    air.storm.value = storm;
    air.flash.value = flash;
    hemi.intensity = 1.04 + day * 0.61 + flash * 3;
    hemi.color.copy(moonLight).lerp(daylight, day);
    rim.intensity = 1.03 + 0.48 * day;
    sun.intensity = (1.12 + 2.63 * day) * (1 - 0.6 * storm) + flash * 5;
    sun.color.copy(moonLight).lerp(sunTones[region], day);
    scene.fog.color
      .copy(nightFog)
      .lerp(land < 0 ? fogTones[region] : frontierFog[land], day)
      .lerp(stormFog, storm * 0.78);
    scene.fog.density =
      0.0138 + storm * 0.012 + night * 0.0025 - (finished(chapter) ? 0.004 : 0);
    sun.position
      .copy(player.position)
      .add(vec(-26 + 8 * cos(a), 18 + Math.abs(elevation) * 38, -29));
    const lit = finished(chapter);
    sky.position.copy(camera.position);
    weather(dt, state, clock);
    birds(state);
    beacons.forEach(({ beacon, star, circlet, glow }, i) => {
      beacon.visible = cleared(i) && dist(S, sites[i]) < 72;
      if (!beacon.visible) return;
      star.rotation.y = time;
      star.position.y = circlet.position.y = 2.6 + 0.16 * sin(i + time);
      circlet.rotation.y = -time * 0.67;
      glow.material.opacity = 0.36 + 0.24 * night + 0.09 * sin(time * 2);
    });
    const text =
      paintClock(hour) +
      "  ·  " +
      (storm > 0.45
        ? land < 0
          ? ["Chuva", "Nevasca", "Cinzas"][region]
          : ["Esporos", "Ventania", "Pó de gelo", "Pétalas", "Chuva", "Areia"][
              land
            ]
        : night > 0.5
          ? "Noite"
          : hour < 8
            ? "Alvorada"
            : hour < 16
              ? "Dia"
              : "Entardecer");
    if ($("#hours").textContent !== text) $("#hours").textContent = text;
    if (visualHour !== null) return state;
    if (opening > 0) opening -= dt;
    if (state.previous !== chapter) {
      state.previous = chapter;
      opening = 3.65;
      $("#arrival").innerHTML =
        "<span>" +
        chapters[chapter].region +
        "</span><small>" +
        (lit ? "Terras libertadas" : chapters[chapter].title) +
        "</small>";
    }
    $("#arrival").style.opacity = battle ? 0 : clamp(opening) * 0.96;
    return state;
  }
  return { tick, state, hearths };
}

// Project both endpoints onto the roads, then follow the shortest connected
// route. This avoids sending the guide straight through a wooded hillside.
function trail(start, goal) {
  const edges = roads.slice();
  function project(p) {
    let best = Infinity,
      at,
      q;
    edges.forEach(([a, b], i) => {
      let x = b.x - a.x,
        z = b.z - a.z,
        t = clamp(((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1));
      let f = point(a.x + x * t, a.z + z * t),
        d = dist(p, f);
      if (d < best) {
        best = d;
        at = i;
        q = f;
      }
    });
    const [a, b] = edges[at];
    edges.splice(at, 1, [a, q], [q, b], [p, q]);
  }
  if (dist(start, goal) < 6) return [goal];
  project(start);
  project(goal);
  const pending = new Set(edges.flat()),
    cost = new Map([[start, 0]]),
    parent = new Map();
  while (pending.size) {
    let u,
      low = Infinity;
    for (const node of pending)
      if (cost.get(node) < low) {
        low = cost.get(node);
        u = node;
      }
    if (!u || u === goal) break;
    pending.delete(u);
    for (const [a, b] of edges) {
      const v = a === u ? b : b === u ? a : null;
      if (v && pending.has(v) && low + dist(u, v) < (cost.get(v) ?? Infinity)) {
        cost.set(v, low + dist(u, v));
        parent.set(v, u);
      }
    }
  }
  const path = [];
  for (let n = goal; n && n !== start; n = parent.get(n)) path.unshift(n);
  return path;
}
const bells = [
  { x: 13, z: 27, n: 0 },
  { x: -67, z: 19, n: 1 },
  { x: 67, z: 19, n: 2 },
];
function createPilgrimage() {
  const inscriptions = [
    "“Quando o vale perdeu a voz, enterramos nossos nomes no bronze. Ao anoitecer, uma raposa veio escutar.”",
    "“Atravessamos a neve seguindo duas orelhas cor de cobre. Ao chegar ao farol, éramos um a mais.”",
    "“O último ferreiro prendeu no metal o som da chuva. Desde então, mesmo nas cinzas, sabemos o caminho de casa.”",
  ];
  const towers = bells.map(({ x, z, n }) => {
    const m = group(scene, x, height(x, z), z);
    for (let side of [-1, 1]) {
      part(m, column, masonry, side * 1.04, 0, 0, 0.55, 0.99, 0.55);
      part(m, finial, brass, side * 1.04, 2.91, 0, 0.34, 0.95, 0.34);
    }
    part(m, moulding, iron, 0, 2.79, 0, 0.21, 3.12, 0.21, PI / 2);
    const bell = group(m, 0, 2.65);
    part(
      bell,
      loft([
        [-1.28, 0.63],
        [-1.2, 0.66],
        [-1.12, 0.57],
        [-0.8, 0.44],
        [-0.34, 0.365],
        [-0.15, 0.22],
        [0, 0.08],
      ]),
      brass,
    );
    part(bell, sphere, iron, 0, -1.29, 0, 0.15, 0.2, 0.15);
    part(bell, moulding, brass, 0, -1.15, 0, 0.62, 0.052, 0.62);
    const halo = aura(m, 3, 0x82fffb, 1.65);
    const gem = shape(m, "gem", "#92fff1", 0, 3.33, 0, 0.115, 0.31, 0.115);
    return { bell, halo, gem, m, swing: 0 };
  });
  // A small articulated companion, with separate paws, muzzle and tail.
  const fox = group(),
    fur = material("silk", 0xff7428),
    white = material("silk", 0xffe5af);
  const torso = group(fox, 0, 0.47),
    face = group(torso, 0, 0.186, -0.4),
    tail = group(torso, 0, 0, 0.34);
  part(torso, sphere, fur, 0, 0, 0, 0.19, 0.196, 0.424);
  part(torso, sphere, white, 0, 0.03, -0.29, 0.18, 0.22, 0.16);
  part(face, sphere, fur, 0, 0.04, 0, 0.224, 0.202, 0.2);
  part(face, sphere, white, 0, -0.009, -0.164, 0.141, 0.087, 0.16);
  part(face, sphere, iron, 0, 0.025, -0.3, 0.055);
  const paws = [];
  for (let s of [-1, 1]) {
    part(face, finial, fur, 0.143 * s, 0.129, 0, 0.108, 0.28, 0.091, -s * 0.19);
    part(face, sphere, iron, 0.119 * s, 0.08, -0.161, 0.036);
    for (let k of [-1, 1]) {
      const leg = group(torso, s * 0.11, -0.016, k * 0.247);
      part(leg, sphere, fur, 0, -0.15, 0, 0.083, 0.22, 0.088);
      part(leg, sphere, mail, 0, -0.352, 0, 0.058, 0.118, 0.063);
      part(leg, sphere, mail, 0, -0.427, -0.033, 0.069, 0.056, 0.092);
      paws.push({ leg, phase: s * k });
    }
  }
  part(tail, sphere, fur, 0, 0.33, 0, 0.164, 0.445, 0.158);
  part(tail, sphere, white, 0, 0.724, 0, 0.118, 0.179, 0.12);
  tail.rotation.x = 1.23;
  const spirit = aura(torso, 1.6, 0xffa82b);
  const motes = Array.from({ length: 32 }, () => aura(group(), 0.46, 0x63ffe9));
  let gait = 0,
    lead = 0,
    updateRoute = 0,
    route = [],
    dest = null,
    routeOrigin = null;
  function guide() {
    if (!destination()) return notice("Todas as aventuras foram concluídas");
    lead = 35;
    updateRoute = 0;
    routeOrigin = null;
    if (!S.bells.length)
      notice("Siga as luzes • Toque um sino para chamar a raposa");
    else notice("A raposa encontrou a trilha");
    soundtrack?.chime();
  }
  function tick(dt, state) {
    const nearest = bells[state.region],
      range = dist(S, nearest);
    state.bell = range < 26 && !S.bells.includes(nearest.n) ? nearest : null;
    towers.forEach(({ m, bell, halo, gem }, i) => {
      m.visible = dist(bells[i], S) < 78;
      bell.rotation.z = 0.54 * sin(time * 7) * towers[i].swing;
      towers[i].swing = Math.max(0, towers[i].swing - dt * 0.42);
      halo.visible = gem.visible = S.bells.includes(i);
    });
    let label =
      range < 3.5
        ? "Tocar o sino"
        : dist(S, state.fire) < 5.5
          ? "Descansar"
          : dist(S, mira) < 3.4
            ? "Falar com Mira"
            : "";
    const btn = $("#interact");
    btn.hidden = !label || state.battle;
    btn.textContent = label + "  •  T";
    lead -= dt;
    updateRoute -= dt;
    const routeTarget = destination();
    const changed = !!routeTarget !== !!dest || (routeTarget && dest && dist(routeTarget, dest) > 0.01);
    if (changed || (updateRoute <= 0 && (!routeOrigin || dist(routeOrigin, S) > 1.25))) {
      updateRoute = 0.34;
      dest = routeTarget;
      routeOrigin = point(S.x, S.z);
      route = dest ? trail(routeOrigin, dest) : [];
    }
    let p = point(S.x, S.z),
      travel = 0,
      cursor = 0;
    for (const m of motes) {
      m.visible =
        (lead > 0 || travel < 6) &&
        !!dest &&
        !state.battle &&
        cursor < route.length;
      if (!m.visible) continue;
      let left = 0.67;
      while (cursor < route.length) {
        const q = route[cursor];
        const len = dist(p, q);
        if (len < 1e-4) {
          cursor++;
          continue;
        }
        const delta = Math.min(len, left);
        p = point(
          p.x + ((q.x - p.x) * delta) / len,
          p.z + ((q.z - p.z) * delta) / len,
        );
        left -= delta;
        travel += delta;
        if (delta === len) cursor++;
        if (left < 0.001) break;
      }
      // Keep the first stretch of the trail clear of the hero's silhouette.
      const screenX = (p.x - S.x) * cos(yaw) + (p.z - S.z) * sin(yaw);
      const offset =
        clamp(1 - Math.abs(screenX) / 2) *
        clamp((15 - travel) / 5) *
        Math.min(1, dist(dest, p) / 3);
      const x = p.x - 1.42 * offset * cos(yaw),
        z = p.z - 1.42 * offset * sin(yaw);
      m.position.set(x, height(x, z) + 0.69 + 0.23 * sin(travel - time * 4), z);
      m.material.opacity =
        clamp(lead, 0.62, 1) * (0.94 + 0.45 * sin(travel - time * 4));
    }
    fox.visible = S.bells.length > 0;
    if (!fox.visible) return;
    let target = point(
      S.x - 1.23 * cos(yaw) - 0.88 * sin(yaw),
      S.z - 1.23 * sin(yaw) + 0.88 * cos(yaw),
    );
    if (lead > 0 && dest && !state.battle) {
      const tip = !motes[5].visible ? dest : motes[5].position;
      target = point(tip.x, tip.z);
    }
    let d = dist(target, fox.position);
    if (d > 13) {
      fox.position.set(target.x, height(target.x, target.z), target.z);
      d = 0;
    }
    const speed = clamp((d - 0.2) * 2, 0, 8.6);
    if (speed > 0) {
      const a = atan2(fox.position.x - target.x, fox.position.z - target.z);
      fox.rotation.y +=
        atan2(sin(a - fox.rotation.y), cos(a - fox.rotation.y)) *
        clamp(dt * 12);
      fox.position.x -= sin(a) * speed * dt;
      fox.position.z -= cos(a) * speed * dt;
    }
    fox.position.y = height(fox.position.x, fox.position.z);
    gait += dt * speed * 2.25;
    for (let { leg, phase } of paws)
      leg.rotation.x = phase * sin(gait) * speed * 0.096;
    torso.position.y =
      0.476 + 0.013 * sin(time * 3) + 0.014 * speed * Math.abs(sin(gait));
    tail.rotation.z = 0.34 * sin(time * 3);
    face.rotation.y = 0.23 * sin(time * 2);
    spirit.material.opacity = 0.12 + state.night * 0.31;
  }
  function interact() {
    if (atmosphere.state.battle) return notice("Termine o combate primeiro");
    const b = bells[regionAt(S.x)];
    if (dist(S, b) < 3.5) {
      towers[b.n].swing = 1;
      soundtrack?.bell(b.n, b, true);
      effects.scatter(b, 38, 1.65);
      const fresh = !S.bells.includes(b.n);
      if (fresh) S.bells.push(b.n);
      followNext();
      const reward =
        S.bells.length === 1
          ? "Uma raposa saiu da mata. Use G ou o botão de trilha para que ela mostre o caminho da missão."
          : S.bells.length === 3
            ? "A melodia está completa. A bênção dos sinos recupera 4 pontos adicionais de energia por segundo."
            : "A raposa reconheceu a segunda nota.";
      panel(
        ["Sino do Vale", "Sino da Serra", "Sino das Cinzas"][b.n],
        inscriptions[b.n] +
          "<p>" +
          (fresh ? reward : "Você reconhece a melodia.") +
          "</p>",
        [["Continuar"], ["Diário de aventuras", journal]],
      );
    } else if (dist(S, atmosphere.state.fire) < 5.5) {
      panel(
        "À luz do fogo",
        "O tempo passa enquanto você descansa. Vida e energia serão restauradas.",
        [
          ...[
            ["Amanhecer", 6.6],
            ["Meio-dia", 12],
            ["Pôr do sol", 17],
            ["Noite", 22],
          ].map(([name, hour]) => [
            name,
            () => {
              const fromHour = S.hour;
              S.hour = hour;
              S.hp = maxHP();
              S.mp = 100;
              persist();
              soundtrack?.chime();
              notice(name + " • Descanso completo");
              cinema.rest(atmosphere.state.fire, name, fromHour, hour);
            },
          ]),
          ["Voltar"],
        ],
      );
    } else if (dist(S, mira) < 3.4) {
      panel(
        "Mira, a curandeira",
        S.delivered
          ? "“Os feridos já conseguem andar. Agora, quando ouço passos, sei que são eles voltando para casa.”"
          : S.bells.length
            ? "“Ela gosta de você. Repare na ponta branca da cauda quando a estrada escurecer.”"
            : "“Siga a estrada que vai para leste. Perto do primeiro sino, uma pequena guardiã espera que alguém a chame.”",
        [["Continuar"], ["Diário de aventuras", journal]],
      );
    } else guide();
  }
  return { tick, interact, guide, fox, route: () => route };
}
