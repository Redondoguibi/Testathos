"use strict";
function destination() {
  return S.pin || dungeon?.selected() || objective();
}
function markPlace(p, name) {
  dungeon.clearTarget();
  S.pin = { x: p.x, z: p.z, name };
  persist();
  pilgrimage.guide();
  notice(name + " • Siga a trilha");
}
function atlas() {
  const colors = ["#73dcff", "#e5a4ff", "#ffca62", "#74fbd1", "#ffa58b"];
  const groups = [
      "Fogueiras",
      "Cavernas",
      "Castelos",
      "Encontros",
      "Aventuras",
    ],
    points = [];
  function add(p, name, k, info, travel = -1, quest = -1) {
    points.push({ ...point(p.x, p.z), name, k, info, travel, quest });
  }
  bases.forEach((p, i) =>
    add(
      p,
      campName(i),
      0,
      S.camps.includes(i) ? "Viagem disponível" : "Visite para desbloquear",
      S.camps.includes(i) ? i : -1,
    ),
  );
  dungeon.entries.forEach((p, i) => {
    const t = dungeon.themes[i];
    add(
      p,
      t.name,
      t.castle ? 2 : 1,
      t.rooms.length +
        " salas • " +
        (S.dungeons[i].reward ? "Relíquia obtida" : t.relic),
    );
  });
  locals.places().forEach((p) => add(p, p.name, 3, p.info));
  tales.places().forEach((p) => add(p, p.name, 3, p.info));
  frontier.lands.forEach(({ i }) => {
    if (!finished(i + 5))
      add(
        voyages.goal(i),
        stopNames[i][S.voyages[i]],
        4,
        reaches[i].title + " • " + voyages.hint(i),
        -1,
        i + 5,
      );
  });
  if (!finished(11))
    add(frontier.pole, lastStar.title, 4, progress(11), -1, 11);
  sites.forEach((p, i) =>
    add(
      p,
      siteNames[i],
      4,
      cleared(i) ? "Concluído" : progress(Math.floor(i / 4)),
    ),
  );
  bells.forEach((p, i) => {
    if (!S.bells.includes(i)) add(p, "Sino • " + campName(i), 4, progress(4));
  });
  if (!S.delivered) add(mira, "Mira", 4, progress(3));
  plants.forEach((p, i) => {
    if (!S.herbs.includes(i)) add(p, "Erva de Mira", 4, progress(3));
  });
  chests
    .filter((c) => c.m.visible)
    .forEach((c) => add(c, "Baú", 4, "Poção e melhoria de espada"));
  points.sort((a, b) => dist(S, a) - dist(S, b));
  panel(
    "Atlas de Eldora",
    `<div id="worldbook">
 <div class="chart"><canvas id="chart" aria-label="Mapa interativo de Eldora"></canvas>
 <div class="lenses"><button id="minus" aria-label="Afastar">−</button><button id="plus" aria-label="Aproximar">+</button><button id="locate">Você</button><button id="fit">Reino</button></div></div>
 <section><select id="layers" aria-label="Filtrar locais"><option value="-1">Todos os locais</option>${groups.map((g, i) => '<option value="' + i + '">' + g + "</option>").join("")}</select>
 <div id="place"></div><div id="destinations"></div></section></div>`,
    [["Voltar"]],
  );
  const canvas = $("#chart"),
    ctx = canvas.getContext("2d"),
    list = $("#destinations");
  let w,
    h,
    zoom = 2.1,
    cx = S.x,
    cz = S.z,
    scale = 1,
    dragging,
    filter = -1;
  const aim = destination();
  let selected = aim
    ? (points.find((p) => dist(p, aim) < 0.01) ?? {
        ...aim,
        name: aim.name || "Destino",
        info: "Marcador ativo",
      })
    : points[0];
  const visible = () => points.filter((p) => filter < 0 || filter === p.k);
  const screen = (p) => [
    w / 2 + (p.x - cx) * scale,
    h / 2 + (p.z - cz) * scale,
  ];
  function draw() {
    if (!canvas.isConnected) return;
    const rect = canvas.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio, 2);
    w = rect.width;
    h = rect.height;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);
    scale = Math.min(w / 256, h / 407) * zoom;
    const px = 125 - w / (2 * scale),
      pz = 200 - h / (2 * scale);
    cx = px < 0 ? 0 : clamp(cx, -px, px);
    cz = pz < 0 ? 0 : clamp(cz, -pz, pz);
    const sea = ctx.createRadialGradient(
      w / 2,
      h / 2,
      12,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.7,
    );
    sea.addColorStop(0, "#235272");
    sea.addColorStop(1, "#09192c");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2 - cx * scale, h / 2 - cz * scale);
    ctx.scale(scale, scale);
    ctx.strokeStyle = "#94cbde32";
    ctx.lineWidth = 0.65 / scale;
    for (let i = -16; i <= 16; i++) {
      ctx.beginPath();
      ctx.moveTo(-550, i * 25);
      ctx.lineTo(550, i * 25);
      ctx.moveTo(i * 25, -300);
      ctx.lineTo(i * 25, 300);
      ctx.stroke();
    }
    ctx.beginPath();
    for (let i = -192; i <= 192; i += 2)
      ctx.lineTo(-116 - 1.8 * sin(i * 0.16) - 1.1 * cos(i), i);
    for (let i = 192; i >= -192; i -= 2)
      ctx.lineTo(116 + 2 * sin(i * 0.26) - 0.9 * cos(i), i);
    ctx.closePath();
    ctx.strokeStyle = "#cbb684";
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.drawImage(mapLayer, -125, -200, 250, 400);
    ctx.fillStyle = "#08142940";
    ctx.fillRect(-125, -200, 250, 400);
    ctx.lineWidth = 0.6;
    ctx.strokeStyle = "#f4e3b342";
    for (let i = 0; i < 135; i++) {
      const x = 112 * sin(i * 29),
        z = 185 * cos(i * 37);
      if (Math.abs(z) < 51 || path(x, z) < 5) continue;
      ctx.beginPath();
      ctx.moveTo(x - 2, z + 2);
      ctx.lineTo(x, z - 2);
      ctx.lineTo(x + 2, z + 2);
      ctx.stroke();
    }
    ctx.restore();
    drawRoute(
      ctx,
      trail(point(S.x, S.z), point(selected.x, selected.z)),
      scale,
    );
    ctx.restore();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    function label(str, x, y, size, col) {
      ctx.font = "600 " + size + "px Cinzel,serif";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#091728";
      ctx.strokeText(str, x, y);
      ctx.fillStyle = col;
      ctx.fillText(str, x, y);
    }
    for (const [i, p] of bases.entries()) {
      const [x, y] = screen(point(p.x, i < 3 ? 41 : p.z + Math.sign(p.z) * 10));
      label(
        campName(i),
        x,
        y,
        Math.min(15, Math.max(8, 7.3 * scale)),
        "#fff2c4",
      );
    }
    for (const p of visible().reverse()) {
      const [x, y] = screen(p),
        r = zoom < 1.6 ? 5 : 8;
      ctx.fillStyle = colors[p.k];
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#091728";
      ctx.beginPath();
      if (p.k === 0) ctx.arc(x, y, r, 0, 2 * PI);
      if (p.k === 1) {
        ctx.moveTo(x - r, y + r);
        ctx.lineTo(x, y - r);
        ctx.lineTo(x + r, y + r);
      }
      if (p.k === 2) {
        ctx.rect(x - r, y - r, r * 2, r * 2);
        ctx.rect(x - r, y - r - 3, 3, 3);
        ctx.rect(x + r - 3, y - r - 3, 3, 3);
      }
      if (p.k === 3) ctx.arc(x, y, r, 0, 2 * PI);
      if (p.k === 4) {
        ctx.moveTo(x - r, y);
        ctx.lineTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (p.k === 3) label("?", x, y, 10, "#fff");
    }
    if (zoom >= 2.4) {
      const boxes = [screen(selected), screen(S)];
      for (const p of visible()) {
        const [lx, ly] = screen(p);
        if (
          lx < 60 ||
          lx > w - 60 ||
          ly < 30 ||
          ly > h - 24 ||
          boxes.some(
            ([a, b]) => Math.abs(a - lx) < 135 && Math.abs(b - ly) < 40,
          )
        )
          continue;
        label(p.name, lx, ly - 16, 11, colors[p.k]);
        boxes.push([lx, ly]);
      }
    }
    const [x, y] = screen(selected),
      [u, v] = screen(S);
    ctx.strokeStyle = "#fff3a1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, PI * 2);
    ctx.stroke();
    ctx.save();
    ctx.translate(u, v);
    ctx.rotate(yaw);
    ctx.fillStyle = "white";
    ctx.strokeStyle = "#122139";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(w - 28, 36);
    ctx.strokeStyle = "#f6da93";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      ctx.rotate(PI / 4);
      ctx.fillStyle = i % 2 ? "#ffdd8c" : "#7397af";
      ctx.beginPath();
      ctx.moveTo(-3, 1);
      ctx.lineTo(0, i % 2 ? -18 : -10);
      ctx.lineTo(3, 1);
      ctx.fill();
    }
    ctx.restore();
    label("N", w - 28, 11, 12, "#ffe1a6");
    const meters = zoom > 4 ? 5 : 20;
    ctx.beginPath();
    ctx.moveTo(13, h - 15);
    ctx.lineTo(13, h - 10);
    ctx.lineTo(13 + meters * scale, h - 10);
    ctx.lineTo(13 + meters * scale, h - 15);
    ctx.strokeStyle = "#f9db92";
    ctx.lineWidth = 2;
    ctx.stroke();
    label(
      meters + " m",
      Math.max(25, 13 + (meters * scale) / 2),
      h - 24,
      11,
      "#fff",
    );
    if (x >= 0 && x <= w && y >= 0 && y <= h)
      label(
        selected.name,
        clamp(x, Math.min(w / 2, 94), Math.max(w / 2, w - 94)),
        clamp(y - 22, 15, h - 18),
        12,
        "#fff5cf",
      );
  }
  function center(p, z) {
    cx = p.x;
    cz = p.z;
    zoom = clamp(z, 1, 7);
    draw();
  }
  function show(p, focus = false) {
    selected = p;
    if (focus) center(p, Math.max(zoom, 2.6));
    else draw();
    const box = $("#place");
    box.innerHTML = "<strong></strong><small></small>";
    box.querySelector("strong").textContent = p.name;
    box.querySelector("small").textContent =
      Math.round(dist(S, p)) + " m • " + p.info;
    function button(label, fn) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = () => {
        dialog.close();
        fn();
      };
      box.append(b);
    }
    button(p.quest >= 0 ? "Acompanhar aventura" : "Marcar rota", () =>
      p.quest >= 0 ? trackQuest(p.quest) : markPlace(p, p.name),
    );
    if (p.travel >= 0) button("Viajar", () => campMenu(p.travel));
    if (S.pin || dungeon.selected())
      button("Limpar marca", () => {
        S.pin = null;
        dungeon.clearTarget();
        persist();
      });
  }
  function populate() {
    list.replaceChildren();
    for (const p of visible()) {
      const b = document.createElement("button");
      b.style.borderLeftColor = colors[p.k];
      b.textContent = p.name + " · " + Math.round(dist(S, p)) + " m";
      b.onclick = () => show(p, true);
      list.append(b);
    }
  }
  $("#layers").onchange = (e) => {
    filter = +e.target.value;
    populate();
    center(point(0, 0), 1);
    show(visible()[0] || selected);
  };
  $("#minus").onclick = () => center(point(cx, cz), zoom / 1.55);
  $("#plus").onclick = () =>
    center(zoom === 1 ? selected : point(cx, cz), zoom * 1.55);
  $("#fit").onclick = () => center(point(0, 0), 1);
  $("#locate").onclick = () => center(S, 3);
  canvas.onwheel = (e) => {
    e.preventDefault();
    center(point(cx, cz), zoom * (e.deltaY > 0 ? 0.82 : 1.22));
  };
  canvas.onpointerdown = (e) => {
    dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, cx, cz };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (dragging?.id !== e.pointerId) return;
    cx = dragging.cx + (dragging.x - e.clientX) / scale;
    cz = dragging.cz + (dragging.y - e.clientY) / scale;
    draw();
  };
  canvas.onpointerup = (e) => {
    if (dragging?.id !== e.pointerId) return;
    const old = dragging;
    dragging = null;
    if (hypot(e.clientX - old.x, e.clientY - old.y) > 6) return;
    const rect = canvas.getBoundingClientRect(),
      p = point(
        clamp(cx + (e.clientX - rect.left - w / 2) / scale, -116, 116),
        clamp(cz + (e.clientY - rect.top - h / 2) / scale, -192, 192),
      );
    const near = visible().sort((a, b) => dist(p, a) - dist(p, b))[0];
    show(
      near && dist(near, p) * scale < 13
        ? near
        : { ...p, name: "Ponto escolhido", info: placeAt(p) },
    );
  };
  canvas.onpointercancel = () => (dragging = null);
  const watcher = new ResizeObserver(draw);
  watcher.observe(canvas);
  dialog.addEventListener("close", () => watcher.disconnect(), { once: true });
  populate();
  show(selected);
}
function placeAt(p) {
  const land = frontierIndex(p.x, p.z);
  return land < 0 ? chapters[regionAt(p.x)].region : reaches[land].region;
}
