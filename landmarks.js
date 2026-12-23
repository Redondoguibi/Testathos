"use strict";
const stopNames = [
  ["Fonte dos esporos", "Ninho de âmbar", "Passo do Ceifador", "Árvore-mãe"],
  [
    "Torre dos mensageiros",
    "Moinho das nuvens",
    "Liça do Lanceiro",
    "Farol dos ventos",
  ],
  ["Luneta de Orla", "Espelho da lua", "Lente boreal", "Planetário aberto"],
  [
    "Flor da meia-noite",
    "Canteiros de seda",
    "Estufa de ferro",
    "Bosque das lanternas",
  ],
  [
    "Comporta de Nácar",
    "Cisterna das marés",
    "Cais do Corsário",
    "Semáforo da frota",
  ],
  [
    "Ruínas do chaveiro",
    "Dínamo de cobre",
    "Oficina do Colosso",
    "Relógio solar",
  ],
];
const siteNames = [
  "Porta do Sol",
  "Selo das águas",
  "Jardim lunar",
  "Corte da Névoa",
  "Facho de gelo",
  "Vigia das neves",
  "Coroa polar",
  "Palácio de Nival",
  "Alto-forno",
  "Forja do martelo",
  "Caldeira das correntes",
  "Trono de Cinzas",
];
function createLandmarks() {
  const models = [],
    box = new T.BoxGeometry(),
    rod = new T.CylinderGeometry(1, 1, 1, 10);
  const wood = material("wood", 0x8b4e2a),
    oak = material("wood", 0x482835),
    red = material("silk", 0xab2b36),
    ivory = material("silk", 0xffe4aa),
    jade = material("silk", 0x489458),
    rose = material("silk", 0xf56d99),
    copper = material("steel", 0xd47737),
    blue = material("steel", 0x469fc9);
  const bowl = loft(
    [
      [0, 0.4],
      [0.17, 0.55],
      [0.55, 1],
      [0.68, 1.04],
      [0.72, 0.92],
      [0.44, 0.72],
      [0.35, 0],
    ],
    24,
  );
  const barrel = loft(
    [
      [-0.5, 0.81],
      [-0.42, 0.94],
      [0, 1],
      [0.42, 0.94],
      [0.5, 0.81],
    ],
    18,
  );
  const petal = loft(
    [
      [0, 0.02],
      [0.4, 0.32, 0.12, 0.1],
      [0.83, 0.29, 0.12, 0.35],
      [1, 0.01, 0.01, 0.55],
    ],
    9,
  );
  function model(p, id, c, done) {
    const root = group(scene, p.x, height(p.x, p.z), p.z),
      base = group(root),
      motions = [];
    const glow = material("light", c);
    const make = (geo, mat, x, y, z, w, h = w, d = w, parent = base) =>
      part(parent, geo, mat, x, y, z, w, h, d);
    const block = (...v) => make(box, ...v),
      ball = (...v) => make(sphere, ...v);
    function beam(mat, a, b, r, parent = base) {
      const start = vec(...a),
        end = vec(...b),
        v = end.clone().sub(start),
        mid = start.lerp(end, 0.5);
      const m = make(rod, mat, mid.x, mid.y, mid.z, r, v.length(), r, parent);
      m.quaternion.setFromUnitVectors(vec(0, 1, 0), v.normalize());
      return m;
    }
    function ring(mat, x, y, z, r, flat = false, parent = base) {
      const m = make(hoop, mat, x, y, z, r, r, r, parent);
      if (flat) m.rotation.x = PI / 2;
      return m;
    }
    function circle(n, r, fn) {
      for (let j = 0; j < n; j++) {
        const a = (2 * PI * j) / n;
        fn(sin(a) * r, cos(a) * r, a, j);
      }
    }
    function wheel(x, y, z, r, rate) {
      const g = group(root, x, y, z);
      ring(copper, 0, 0, 0, r, false, g);
      circle(12, r, (u, v, a, j) => {
        if (j % 2 === 0) beam(brass, [0, 0, 0], [u, v, 0], 0.068, g);
        block(iron, u, v, 0, r * 0.21, r * 0.26, 0.38, g).rotation.z = -a;
      });
      ball(brass, 0, 0, 0, 0.29, 0.29, 0.28, g);
      motions.push((on) => (g.rotation.z = time * rate * (on ? 1 : 0.13)));
    }
    function lamp(x, y, z, size = 1) {
      ball(glow, x, y, z, 0.24 * size, 0.42 * size, 0.24 * size);
      for (let h of [-0.36, 0.36])
        make(
          moulding,
          brass,
          x,
          y + h * size,
          z,
          0.25 * size,
          0.12,
          0.25 * size,
        );
    }
    function signal(x, y, z, r) {
      const g = group(root, x, y, z);
      for (let j = -2; j <= 2; j++)
        make(
          jewel,
          j % 2 ? fire : glow,
          j * r * 0.22,
          0.64 * r,
          0,
          r * 0.32,
          r * (1.1 - 0.19 * Math.abs(j)),
          0.3 * r,
          g,
        );
      aura(g, r * 4, c, r);
      motions.push((on) => {
        g.visible = id >= 32 ? !on : on;
        g.scale.y = 0.94 + 0.16 * sin(time * 9);
      });
    }
    function bloom(x, y, z, s, parent = base) {
      for (let j = 0; j < 12; j++) {
        const m = make(petal, j % 2 ? rose : ivory, x, y, z, s, s, s, parent);
        m.rotation.set(0.55 + (j % 2) * 0.4, (j * PI) / 6, 0, "YXZ");
      }
      ball(glow, x, y + 0.46 * s, z, 0.39 * s, 0.35 * s, 0.39 * s, parent);
    }
    const sides = [-1, 1];
    switch (id) {
      case 0: {
        // Water falling from a mushroom cap into a mineral spring.
        make(bowl, slate, 0, -0.5, -1.4, 2.4, 1.4, 2.4);
        ball(blue, 0, 0.31, -1.4, 2.12, 0.1, 2.12);
        make(column, wood, 0, 0, -2.1, 1.3, 1.1, 1.3);
        ball(jade, 0, 3.32, -2.1, 2, 0.68, 1.83);
        circle(14, 1.46, (x, z, a) => {
          beam(
            glow,
            [x, 3, -2.1 + z],
            [x * 1.08, 0.28, -2.1 + z * 1.08],
            0.034,
          );
          ball(ivory, x, 3.77, z - 2.1, 0.14, 0.08, 0.14);
        });
        break;
      }
      case 1:
        circle(18, 1.94, (x, z, a, j) => {
          beam(wood, [x, -0.6, z], [x * 0.73, 1.27, z * 0.73], 0.14);
          make(petal, jade, x, 0.52, z, 0.94, 1.4, 0.85).rotation.set(
            0.86,
            a,
            0,
            "YXZ",
          );
          if (j % 6 === 0)
            ball(glow, x * 0.48, 0.67, z * 0.48, 0.42, 0.64, 0.42);
        });
        for (let k = 0; k < 8; k++)
          ring(k % 2 ? oak : wood, 0, 0.15 * k, 0, 1.95 - k * 0.065, true);
        break;
      case 2:
        for (const s of sides) {
          for (let j = 0; j < 8; j++) {
            let x = s * (2.8 + 0.48 * sin(j)),
              z = j - 4,
              h = 1.5 + sin(j * 3.8 + s);
            beam(oak, [x, -1, z], [x, h, z], 0.17);
            ball(jade, x, h, z, 1, 0.48, 1);
            ball(glow, x, h - 0.34, z, 0.66, 0.12, 0.65);
          }
          beam(iron, [4 * s, 0, -2], [2 * s, 5, -2], 0.15);
          make(
            pipe(
              [
                [0, 0, 0],
                [0.5, 1, 0],
                [1.8, 1.45, 0],
                [3, 1.2, 0],
              ],
              0.18,
            ),
            brass,
            2 * s,
            4.8,
            -2,
            1,
            1,
            1,
          ).rotation.y = s === 1 ? PI : 0;
        }
        break;
      case 3:
        circle(10, 4, (x, z, a, j) => {
          make(
            pipe(
              [
                [0, -0.5, 0],
                [x * 0.52, 0.6, z * 0.5],
                [x, 1, z],
                [x * 1.23, 0.1, z * 1.23],
              ],
              0.39,
            ),
            wood,
            0,
            0,
            -5,
          );
          if (j % 2) lamp(x, 2.4, z - 5);
        });
        signal(0, 1, -4, 2.4);
        break;
      case 4:
        for (const s of sides)
          for (const t of sides) {
            beam(
              oak,
              [s * 2, -1, t * 2 - 3],
              [s * 1.44, 7, t * 1.44 - 3],
              0.21,
            );
            beam(
              wood,
              [s * 1.8, 0.2, t * 1.8 - 3],
              [-s * 1.44, 6, t * 1.44 - 3],
              0.12,
            );
          }
        block(wood, 0, 6, -3, 4.6, 0.45, 4.6);
        make(finial, red, 0, 7, -3, 3.7, 4, 3.7);
        for (let j = 0; j < 14; j++)
          block(wood, 0, j * 0.44, -1, 1.16, 0.12, 0.21);
        block(oak, 2, 1, 0, 0.23, 3, 0.23);
        block(red, 2, 2, 0, 1.25, 0.94, 0.86);
        block(iron, 2, 2, 0.44, 0.87, 0.14, 0.07);
        block(ivory, 2, 1.8, 0.53, 0.66, 0.39, 0.09).rotation.z = 0.26;
        make(pennant, red, 0, 10, -3, 1.4, 2, 0.5);
        break;
      case 5:
        make(
          loft(
            [
              [-2, 2.6],
              [0, 2.5],
              [6, 1.65],
              [7, 1.8],
            ],
            20,
          ),
          masonry,
          4,
          0,
          -2,
          1,
        );
        make(finial, oak, 4, 6.9, -2, 2.54, 3, 2.54);
        for (let j = 0; j < 4; j++) {
          make(
            barrel,
            wood,
            -2 - (j % 2),
            0.49,
            -Math.floor(j / 2),
            0.55,
            1.3,
            0.55,
          );
          ring(iron, -2 - (j % 2), 0.85, -Math.floor(j / 2), 0.54, true);
        }
        block(wood, 3, 1, -0.13, 1.38, 2.4, 0.3);
        break;
      case 6:
        for (const s of sides)
          for (let j = -3; j <= 3; j++) {
            let x = s * 5,
              z = j * 2;
            beam(wood, [x, -1, z], [x, 2, z], 0.17);
            block(oak, x, 1, z, 0.18, 0.29, 2.15);
            if (j % 3 === 0) {
              beam(brass, [x, 1, z], [x, 5, z], 0.08);
              make(pennant, s > 0 ? red : ivory, x, 4, z, 1, 2, 1);
            } else make(jewel, iron, x, 2.4, z, 0.22, 0.61, 0.22);
          }
        break;
      case 7:
        for (let j = 0; j < 6; j++)
          make(
            moulding,
            j % 2 ? red : masonry,
            0,
            j * 1.8,
            -4,
            2.7 - j * 0.23,
            2.15,
            2.7 - j * 0.23,
          );
        make(moulding, iron, 0, 10, -4, 2.44, 0.45, 2.44);
        circle(8, 1.62, (x, z) =>
          beam(brass, [x, 10, z - 4], [x, 13, z - 4], 0.1),
        );
        make(finial, blue, 0, 13, -4, 2.36, 3, 2.36);
        signal(0, 10.4, -4, 1.42);
        break;
      case 8:
        circle(3, 1.83, (x, z) =>
          beam(wood, [x, -0.5, z - 2], [0, 2.7, -2], 0.14),
        );
        for (let j = 0; j < 4; j++)
          beam(
            j % 2 ? brass : iron,
            [j * 0.95 - 1.6, 2 + j * 0.52, -2],
            [j * 0.95 - 0.6, 2.54 + j * 0.52, -2],
            0.25 + j * 0.088,
          );
        ball(glow, 2.24, 4.08, -2, 0.24, 0.52, 0.52);
        break;
      case 9: {
        const mirror = group(root, 0, 2.64, -2);
        ball(blue, 0, 0, 0, 1.7, 2.25, 0.14, mirror);
        ring(brass, 0, 0, 0, 1.8, false, mirror).scale.y = 2.4;
        circle(16, 1.9, (x, z) =>
          ball(glow, x, z * 1.3, 0, 0.09, 0.09, 0.09, mirror),
        );
        for (const s of sides) make(column, iron, s * 2, 0, -2, 1, 1.14, 1);
        motions.push((on) => (mirror.rotation.y = on ? 0.1 : 1.03));
        break;
      }
      case 10:
        for (let j = 0; j < 5; j++) {
          let z = -2 - j * 2.2;
          ring(j % 2 ? iron : brass, 0, 2.5, z, 2.1 - j * 0.27);
          for (const s of sides)
            make(jewel, blue, s * 2, 1, z, 0.43, 2.1, 0.47);
        }
        ball(glow, 0, 2.5, -11, 0.53);
        break;
      case 11:
        make(bowl, iron, 0, -0.35, -1, 2, 2, 2);
        circle(7, 3, (x, z, a, j) => {
          const y = 4 + sin(j * 5) * 2;
          ball(glow, x, y, z, 0.22);
          beam(
            brass,
            [x, y, z],
            [
              3 * sin(a + (2 * PI) / 7),
              4 + sin(((j + 1) % 7) * 5) * 2,
              3 * cos(a + (2 * PI) / 7),
            ],
            0.039,
          );
        });
        signal(0, 1, -1, 0.92);
        break;
      case 12: {
        const bud = group(root, 0, 1.24, -1.6);
        beam(jade, [0, -1, -1.6], [0, 1.5, -1.6], 0.21);
        bloom(0, 0, 0, 2, bud);
        motions.push((on) => (bud.visible = !on));
        motions.push(() =>
          bud.scale.set(
            S.hour >= 19 || S.hour < 6 ? 1 : 0.24,
            1,
            S.hour >= 19 || S.hour < 6 ? 1 : 0.24,
          ),
        );
        break;
      }
      case 13:
        {
          const plant = group(root, 0, 0.18, 0.8);
          beam(jade, [0, 0, 0], [0, 1.12, 0], 0.07, plant);
          bloom(0, 1.1, 0, 1.23, plant);
          let growth = S.voyages[3] > 1 ? 1 : 0;
          motions.push((on) => {
            plant.visible = on;
            if (on)
              plant.scale.setScalar((growth = Math.min(1, growth + 0.028)));
          });
        }
        for (const s of sides)
          for (let j = 0; j < 5; j++) {
            block(wood, 2 * s, 0.17, j - 2, 2.1, 0.47, 0.88);
            bloom(2 * s, 0.45, j - 2, 0.76);
          }
        block(oak, 0, 1, -3, 7, 0.26, 0.2);
        signal(0, 0.15, -1, 0.56);
        break;
      case 14:
        for (let j = -2; j <= 2; j++) {
          const z = j * 2.4;
          make(
            pipe(
              [
                [-5, -1, 0],
                [-5, 4, 0],
                [-3, 6, 0],
                [0, 7, 0],
                [3, 6, 0],
                [5, 4, 0],
                [5, -1, 0],
              ],
              0.13,
            ),
            iron,
            0,
            0,
            z,
            1,
          );
          for (let s of sides) {
            make(bowl, wood, s * 4, 0, z, 1);
            bloom(s * 4, 0.59, z, 1);
            lamp(s * 3, 5, z);
          }
        }
        break;
      case 15:
        for (let j = -2; j <= 2; j++) {
          const z = j * 2;
          for (let s of sides) {
            beam(red, [s * 2.5, -1, z], [s * 2.5, 4.4, z], 0.16);
            lamp(s * 1.94, 3, z);
          }
          block(oak, 0, 4.4, z, 6, 0.28, 0.43);
          block(red, 0, 3.78, z, 5.6, 0.2, 0.22);
        }
        break;
      case 16: {
        const gate = group(root, 0, 0, -2.3);
        for (const s of sides) {
          make(column, slate, s * 2.24, 0, -2.3, 1.52, 1.78, 1.5);
          obstacles.push({ x: p.x + s * 2.24, z: p.z - 2.3, r: 0.92 });
        }
        for (let j = 0; j < 8; j++)
          block(wood, 0, j * 0.48, 0, 4.3, 0.44, 0.32, gate);
        block(blue, 0, -0.12, -2, 3.7, 0.34, 8);
        wheel(3, 2, 0, 1.6, 0.8);
        motions.push((on) => (gate.position.y = on ? 2.32 : 0));
        break;
      }
      case 17: {
        circle(20, 2.9, (x, z, a, j) => {
          if (Math.abs(x) > 1.25)
            block(masonry, x, 0.36, z, 0.94, 1.49, 0.54).rotation.y = a;
        });
        const water = ball(blue, 0, 0.19, 0, 2.74, 0.15, 2.74, root);
        motions.push(
          (on) =>
            (water.position.y = on
              ? 0.92
              : 0.18 + 0.68 * clamp(voyages.waterLevel())),
        );
        break;
      }
      case 18:
        for (let j = 0; j < 13; j++)
          block(wood, 0, 0.045, j * 0.68 - 4, 5, 0.12, 0.64);
        for (const s of sides)
          for (let j = -1; j <= 1; j++)
            beam(oak, [s * 2.55, -2, j * 4], [s * 2.55, 1, j * 4], 0.24);
        ball(oak, 5, 0.73, 0, 1.67, 1.22, 4.2);
        beam(wood, [5, 0, 0], [5, 8, 0], 0.14);
        make(pennant, ivory, 5, 6, 0, 3, 5, 1);
        ring(brass, -2, 0.93, -3, 0.76);
        break;
      case 19:
        beam(oak, [0, -1, 3], [0, 9, 3], 0.26);
        for (const s of sides) {
          beam(brass, [0, 6, 3], [3 * s, 8, 3], 0.13);
          make(pennant, s > 0 ? red : ivory, s * 2.58, 7.46, 3, 1.4, 2.38, 1);
          signal(s * 3, 7.95, 3, 0.81);
        }
        break;
      case 20:
        for (let j = 0; j < 6; j++)
          make(
            column,
            slate,
            4 * sin(j),
            0,
            4 * cos(j),
            1.4,
            0.52 + 0.36 * j,
            1.4,
          );
        {
          const key = goldKey(root);
          key.position.set(0, 1.65, -1.8);
          motions.push((on) => {
            key.visible = !on;
            key.rotation.y = time;
          });
        }
        break;
      case 21:
        wheel(-2, 2, -2, 1.86, 1.5);
        wheel(1.97, 2, -2, 1.72, -1.66);
        for (let j = 0; j < 8; j++)
          ring(copper, 0, 1 + j * 0.41, -3, 1.44, true);
        signal(0, 1, -3, 1.87);
        break;
      case 22:
        for (const s of sides) {
          for (let j = -1; j <= 1; j++)
            make(barrel, iron, s * 5, 1, j * 3, 1.08, 3, 1.08);
          wheel(s * 5, 3, -3, 1.58, s * 0.4);
          beam(copper, [5 * s, 2, 0], [4 * s, 6, 0], 0.45);
        }
        block(iron, 0, 6, -2, 10, 0.71, 0.86);
        for (let j = 0; j < 9; j++)
          ring(j % 2 ? brass : iron, 0, 5.64 - j * 0.34, -2, 0.26).rotation.y =
            (j % 2) * 1.57;
        break;
      case 23: {
        make(moulding, masonry, 0, 0, 0, 4.25, 0.3, 4.25);
        circle(
          24,
          3.64,
          (x, z, a, j) =>
            (block(
              j % 2 ? iron : brass,
              x,
              0.18,
              z,
              0.11,
              0.065,
              j % 2 ? 0.38 : 0.88,
            ).rotation.y = a),
        );
        beam(copper, [0, 0, 0], [0, 3, -1], 0.13);
        const hand = group(root);
        block(iron, 0, 0.22, 1.7, 0.15, 0.063, 3.4, hand);
        motions.push(() => (hand.rotation.y = (S.hour * PI) / 12));
        break;
      }
      // The old seal portals retain their collision posts and gain different crowns.
      case 24:
        circle(
          18,
          1.6,
          (x, z, a) =>
            (make(jewel, brass, x, 7 + z, 0, 0.17, 0.78, 0.16).rotation.z = -a),
        );
        ball(fire, 0, 7, 0.12, 0.95, 0.95, 0.23);
        break;
      case 25:
        for (const s of sides) {
          make(
            pipe(
              [
                [0, 0, 0],
                [1, 2, 0],
                [2, 5, 0],
                [0.4, 7, 0],
              ],
              0.38,
            ),
            blue,
            3 * s,
            0,
            0,
            s,
            1,
            1,
          );
          for (let k = 0; k < 6; k++)
            beam(
              glow,
              [s * (0.5 + k * 0.3), 5.6, 0.4],
              [s * (0.5 + k * 0.3), 0.2, 0.4],
              0.025,
            );
          make(bowl, slate, 2 * s, -0.56, 0, 2, 1.4, 2);
        }
        break;
      case 26:
        make(
          pipe(
            [
              [1, 2, 0],
              [-1, 1.6, 0],
              [-1.4, 0, 0],
              [-0.6, -1.4, 0],
              [1, -1.6, 0],
            ],
            0.38,
          ),
          glow,
          0,
          7.3,
          0,
          1,
        );
        for (const s of sides)
          for (let k = 0; k < 7; k++)
            bloom(s * (2.81 + 0.51 * sin(k)), k * 0.72, 0.81, 0.67);
        break;
      case 27:
        for (const s of sides) {
          make(column, slate, s * 5, -0.2, -3, 2, 3, 2);
          make(finial, iron, s * 5, 8, -3, 2.3, 6, 2.3);
          make(pennant, red, s * 5, 7, -1.6, 2.1, 4, 1);
          beam(brass, [s * 5, 9, -3], [0, 6.5, 0], 0.13);
        }
        break;
      case 28:
        circle(8, 1.8, (x, z, a, j) =>
          make(jewel, blue, x, 1, z, 0.57, 2.7 + sin(j * 3), 0.51).rotation.set(
            0,
            a,
            0.22,
            "YXZ",
          ),
        );
        signal(0, 2, 0, 2);
        break;
      case 29:
        for (const s of sides)
          for (let t of sides) beam(oak, [s * 2, -1, t * 2], [s, 5, t], 0.24);
        block(wood, 0, 4.6, 0, 3.8, 0.6, 3.8);
        make(bowl, iron, 0, 5, 0, 1.85, 1.4, 1.85);
        signal(0, 5.7, 0, 2);
        break;
      case 30:
        circle(7, 2.8, (x, z, a) => {
          make(finial, masonry, x, -0.5, z, 0.72, 5, 0.72);
          lamp(x, 4.4, z);
        });
        ring(brass, 0, 3, 0, 2.75, true);
        signal(0, 2, 0, 2.5);
        break;
      case 31:
        for (const s of sides)
          for (let j = 0; j < 7; j++) {
            let h = 14 - j * 1.32;
            make(
              jewel,
              j % 2 ? blue : masonry,
              s * (3 + j * 1.3),
              h * 0.26,
              -2,
              0.99,
              h * 0.76,
              1.4,
            ).rotation.z = s * -0.15;
          }
        break;
      case 32:
        make(
          loft(
            [
              [-1, 2],
              [2, 2],
              [4, 1.1],
              [7, 0.9],
              [7.5, 1.2],
            ],
            14,
          ),
          slate,
          0,
          0,
          -2,
          1,
        );
        for (let j = 0; j < 5; j++) ring(iron, 0, 1 + j * 0.45, -2, 2, true);
        block(iron, 0, 1, -0.11, 2.3, 2, 0.4);
        signal(0, 1, 0.22, 1.03);
        signal(0, 7.4, -2, 1.8);
        break;
      case 33: {
        block(iron, 0, 0.57, 0, 2.7, 1.42, 1.7);
        const hammer = group(root, -3, 3, 0);
        block(wood, 1.5, 0, 0, 4, 0.29, 0.34, hammer);
        block(iron, 3, 0, 0, 1.26, 2.4, 1.28, hammer);
        beam(iron, [-3, -1, 0], [-3, 3, 0], 0.46);
        motions.push(
          (on) => (hammer.rotation.z = on ? 0.33 : 0.23 + 0.36 * sin(time * 4)),
        );
        signal(0, 1.25, 0, 0.64);
        break;
      }
      case 34:
        make(bowl, iron, 0, 0.3, 0, 2.35, 2.6, 2.35);
        circle(3, 3.7, (x, z, a) => {
          beam(oak, [x, -1, z], [x, 6, z], 0.29);
          for (let k = 0; k < 10; k++)
            ring(
              brass,
              x * (0.5 + k * 0.055),
              2 + k * 0.43,
              z * (0.5 + k * 0.055),
              0.26,
            ).rotation.y = a + (k % 2) * 1.57;
        });
        signal(0, 1.8, 0, 1.9);
        break;
      case 35:
        for (let j = -6; j <= 6; j++) {
          const h = 10 - Math.abs(j);
          make(jewel, iron, j * 1.27, 2, -4, 1.6, h, 1.32).rotation.z =
            -j * 0.081;
          beam(fire, [j * 1.27, 0, -3], [j * 1.27, h, -3], 0.055);
        }
        block(copper, 0, 1.2, -2.4, 4.2, 2.4, 2.6);
        break;
    }
    packDecor(base);
    models.push({ root, p, motions, done });
  }
  for (const { i, stops, theme } of frontier.lands)
    stops.forEach((p, j) =>
      model(p, i * 4 + j, theme.tint, () => S.voyages[i] > j),
    );
  sites.forEach((p, i) =>
    model(p, 24 + i, i < 4 ? 0xe7b6ff : i < 8 ? 0x6aeaff : 0xff6423, () =>
      i >= 4 && i % 4 !== 3 ? S.charges[i] >= (i < 8 ? 8 : 2) : cleared(i),
    ),
  );
  return () => {
    for (const { root, p, motions, done } of models) {
      root.visible = dist(p, S) < 72;
      if (root.visible) for (const fn of motions) fn(done());
    }
  };
}
