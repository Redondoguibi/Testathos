"use strict";
const T = THREE,
  $ = (s) => document.querySelector(s),
  PI = Math.PI,
  { sin, cos, hypot, atan2 } = Math,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z),
  point = (x, z) => ({ x, z }),
  vec = (...a) => new T.Vector3(...a);
const key = "eldora-v1";
let resetting = false,
  save;
try {
  save = JSON.parse(localStorage.getItem(key));
} catch {}
const S = save || {
  seed: Math.floor(Math.random() * 999999),
  x: 0,
  z: 29,
  hp: 100,
  mp: 100,
  pots: 3,
  kills: [],
  loot: [],
  power: 0,
  vigor: 0,
  magic: 0,
  muted: false,
};
let seed = S.seed;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const range = (a, b) => a + (b - a) * random();
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, 1, 0.08, 310),
  renderer = new T.WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
scene.fog = new T.FogExp2(0xffce9d, 0.015);
scene.add(new T.HemisphereLight(0xfff6e8, 0xb7a1c9, 1.96));
const sun = new T.DirectionalLight(0xffe1a1, 2.68);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -29,
  right: 29,
  bottom: -29,
  top: 29,
  near: 1,
  far: 120,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00025;
scene.add(sun, sun.target);
const sky = new T.Mesh(
  new T.SphereGeometry(245, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;
void main(){
vec3 d=normalize(v);
float r=length(d-normalize(vec3(-.335,.32,-1.)));
vec3 c=mix(vec3(1.,.63,.36),vec3(.15,.58,.91),smoothstep(.07,.40,d.y));
c=mix(c,vec3(.045,.21,.58),smoothstep(.38,.95,d.y));
c+=vec3(1.,.52,.14)*(.21/(.09+r)*.52+1.-smoothstep(.067,.069,r));
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }),
);
scene.add(sky);
function group(parent = scene, x = 0, y = 0, z = 0) {
  let m = new T.Group();
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
const geos = {
  box: new T.BoxGeometry(),
  rock: new T.DodecahedronGeometry(1),
  gem: new T.OctahedronGeometry(),
  cone: new T.ConeGeometry(1, 1, 8),
  rod: new T.CylinderGeometry(1, 1, 1, 10),
  ring: new T.TorusGeometry(1, 0.055, 6, 48),
};
const mats = new Map(),
  batches = {},
  terrain = group();
function shape(p, g, c, x, y, z, w, h = w, d = w, rz = 0, ry = 0) {
  if (!mats.has(c))
    mats.set(
      c,
      typeof c === "string"
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, flatShading: true }),
    );
  let m = new T.Mesh(geos[g], mats.get(c));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.set(0, ry, rz, "YXZ");
  if (p === terrain) {
    m.updateMatrix();
    (batches[g + typeof c] ??= []).push(m);
  } else {
    p.add(m);
    m.castShadow = typeof c !== "string";
    m.receiveShadow = true;
  }
  return m;
}
function flush() {
  for (let list of Object.values(batches)) {
    let mat = list[0].material.clone();
    mat.color.set(0xffffff);
    // Dither scenery between the camera and the knight.
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 viewPoint;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nviewPoint=mvPosition.xyz;",
        );
      shader.fragmentShader =
        "varying vec3 viewPoint;\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
if(viewPoint.z > -7.1 && length(viewPoint.xy+vec2(0.,.55)) < 1.85){
if(mod(gl_FragCoord.x+2.*gl_FragCoord.y,5.)>0.9) discard;
}`,
        );
    };
    let m = new T.InstancedMesh(list[0].geometry, mat, list.length);
    list.forEach((o, i) => {
      m.setColorAt(i, o.material.color);
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = list[0].geometry !== geos.gem;
    m.receiveShadow = true;
    scene.add(m);
    list.length = 0;
  }
}
const spawn = point(0, 29),
  sites = [
    point(range(-2, 2), 6),
    point(range(-34, -26), range(-19, -9)),
    point(range(26, 34), range(-19, -9)),
    point(0, -42),
  ];
const roads = [
  [spawn, sites[0]],
  [sites[0], sites[1]],
  [sites[0], sites[2]],
  [sites[0], sites[3]],
  [sites[1], sites[3]],
  [sites[2], sites[3]],
];
function path(x, z) {
  let best = 100;
  for (let [a, b] of roads) {
    let u = b.x - a.x,
      v = b.z - a.z,
      t = clamp(((x - a.x) * u + (z - a.z) * v) / (u * u + v * v));
    best = Math.min(best, hypot(x - a.x - u * t, z - a.z - v * t));
  }
  return best + 0.38 * sin(z * 0.8 + x * 0.46) + 0.18 * cos(x * 2 + z);
}
let phase = range(0, 6);
function height(x, z) {
  return (
    0.53 * sin(x * 0.23 + phase) +
    0.55 * cos(z * 0.24 + x * 0.06) +
    0.19 * sin(z * 0.5 + x * 0.4) +
    1.1 * sin(x * 0.09 + z * 0.08) +
    Math.max(0, hypot(x, z) - 48) * -0.65
  );
}
function ground() {
  let g = new T.PlaneGeometry(128, 128, 256, 256).rotateX(-PI / 2),
    v = g.attributes.position,
    colors = [];
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i),
      z = v.getZ(i),
      y = height(x, z);
    v.setY(i, y);
    let p = path(x, z) + range(-0.24, 0.24);
    let col = new T.Color(
      p < 1.55 ? 0xce965d : p < 2 ? 0xb2a053 : y < -2 ? 0xb29c69 : 0x75a340,
    );
    if (p >= 2)
      col.lerp(
        new T.Color(0x268360),
        clamp(0.4 + 0.32 * sin(0.4 * x + 0.3 * z) + 0.2 * cos(0.63 * z)),
      );
    col.multiplyScalar(range(0.77, 1.13)).toArray(colors, i * 3);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  let mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  );
  mesh.receiveShadow = true;
  scene.add(mesh);
  shape(scene, "box", 0x279ea7, 0, -3.6, 0, 350, 0.5, 350);
}
ground();
for (let i = 0; i < 135; i++) {
  let a = i * 2.4,
    r = range(64, 116),
    h = range(14, 39),
    w = range(9, 26);
  let x = sin(a) * r,
    z = cos(a) * r;
  shape(terrain, "cone", 0x536182, x, h / 2 - 9, z, w, h, w, 0, a);
  shape(
    terrain,
    "cone",
    0xfff6eb,
    x,
    h * 0.88 - 9,
    z,
    w * 0.245,
    h * 0.24,
    w * 0.245,
    0,
    a,
  );
}
for (let i = 0; i < 40; i++) {
  let a = range(0, 6.28),
    y = range(21, 57);
  for (let j = 0; j < 6; j++)
    shape(
      terrain,
      "rock",
      "#ffefd7",
      100 * sin(a) + j * 3,
      y + range(-1, 1),
      100 * cos(a),
      range(5, 14),
      range(1, 4),
      6,
    );
}
const trees = [],
  obstacles = [];
function pine(x, z, h) {
  trees.push(point(x, z));
  obstacles.push({ x, z, r: h * 0.044 + 0.32 });
  let y = height(x, z);
  shape(
    terrain,
    "rod",
    0x693b24,
    x,
    y + h * 0.23,
    z,
    h * 0.044,
    h * 0.65,
    h * 0.044,
  );
  for (let j = 0; j < 4; j++) {
    let w = h * (0.24 - j * 0.035);
    shape(
      terrain,
      "cone",
      [0x144540, 0x1c634c, 0x328050, 0x669735][j],
      x,
      y + h * (0.41 + j * 0.16),
      z,
      w,
      h * 0.49,
      w,
      0,
      j,
    );
  }
}
for (let i = 0; i < 670; i++) {
  let x = range(-52, 52),
    z = range(-53, 52),
    p = path(x, z);
  if (
    hypot(x, z) > 52 ||
    p < 4 ||
    sites.some((s) => dist(s, { x, z }) < 6) ||
    (Math.abs(x) < 6 && z > 20)
  )
    continue;
  if (random() < 0.72) pine(x, z, range(3, 10));
  else {
    obstacles.push({ x, z, r: 1.28 });
    shape(
      terrain,
      "rock",
      0x646072,
      x,
      height(x, z) - 0.1,
      z,
      range(0.6, 2),
      range(0.7, 2.1),
      1,
      0.3,
      x,
    );
  }
}
for (let x of [-6, 6]) pine(x, 22, 8);
let blades = [],
  tints = [];
for (let i = 0; i < 34000; i++) {
  let x = range(-49, 49),
    z = range(-49, 49),
    y = height(x, z) - 0.06,
    p = path(x, z);
  if (y < -3) continue;
  if (p < 1.75) {
    if (random() < 0.09)
      shape(terrain, "rock", 0x986746, x, y + 0.05, z, 0.12, 0.06, 0.08);
    continue;
  }
  let h = range(0.16, 0.53),
    col = new T.Color(random() < 0.5 ? 0x99bd36 : 0x5ea43b);
  for (let j = -1; j <= 1; j++) {
    let u = range(-0.11, 0.11);
    blades.push(
      x - 0.076,
      y,
      z - u,
      x + 0.076,
      y,
      z + u,
      x + j * 0.19 + 0.09,
      y + h * range(0.6, 1.2),
      z + u,
    );
    tints.push(0.05, 0.17, 0.055, 0.05, 0.17, 0.055, col.r, col.g, col.b);
  }
  if (random() < 0.047) {
    let c = sin(x * 1.5 + z) > 0.2 ? 0xffba16 : z % 3 > 1 ? 0xfffae1 : 0xb073ff;
    for (let j = 0; j < 3; j++)
      shape(
        terrain,
        "gem",
        c,
        x + range(-0.26, 0.26),
        y + h * 0.9 + random() * 0.14,
        z + random() * 0.25,
        0.085,
        0.12,
        0.085,
        0.5,
      );
  }
}
let grassGeo = new T.BufferGeometry();
grassGeo.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
grassGeo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
scene.add(
  new T.Mesh(
    grassGeo,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  ),
);
const gold = 0xe4a342,
  stone = 0x494259,
  light = "#fff397";
function tower(x, z, h, w) {
  let y = height(x, z) - 1;
  shape(terrain, "box", stone, x, y + h / 2, z, w, h, w);
  for (let k of [0.12, 0.76, 1])
    shape(terrain, "box", 0x847581, x, y + h * k, z, w * 1.18, 0.38, w * 1.18);
  shape(
    terrain,
    "cone",
    0x253056,
    x,
    y + h + w * 0.95,
    z,
    w * 0.96,
    w * 2,
    w * 0.96,
  );
  shape(terrain, "rod", gold, x, y + h + w * 2, z, 0.06, 2, 0.06);
  shape(
    terrain,
    "box",
    0xb5222d,
    x + 0.72,
    y + h + w * 2 + 0.6,
    z,
    1.5,
    0.75,
    0.08,
  );
  for (let k = 2; k < h; k += 3)
    shape(terrain, "box", light, x, y + k, z + w * 0.51, w * 0.14, 1, 0.08);
}
for (let j = -3; j <= 3; j++)
  tower(j * 4, -49 + Math.abs(j), 21 - Math.abs(j) * 4, 4);
function banner(x, z) {
  let y = height(x, z);
  shape(terrain, "rod", 0x463033, x, y + 2, z, 0.074, 4.5, 0.074);
  shape(terrain, "gem", gold, x, y + 4.4, z, 0.17, 0.36, 0.17);
  shape(terrain, "box", gold, x, y + 3.93, z, 1.59, 0.08, 0.08);
  shape(terrain, "box", 0xaf1728, x, y + 2.83, z, 1.25, 2.16, 0.08);
  shape(terrain, "box", gold, x, y + 2.88, z + 0.05, 0.58, 0.58, 0.05, PI / 4);
  shape(
    terrain,
    "box",
    0xb41a1a,
    x,
    y + 2.88,
    z + 0.09,
    0.36,
    0.36,
    0.05,
    PI / 4,
  );
  shape(terrain, "box", gold, x, y + 2.88, z + 0.11, 0.06, 1.46, 0.05);
}
for (let x of [-3.6, 3.6]) banner(x, 18);
sites.forEach(({ x, z }, i) => {
  let y = height(x, z);
  for (let dir of [-1, 1]) {
    obstacles.push({ x: x + dir * 2.6, z, r: 0.94 });
    for (let j = 0; j < 6; j++)
      shape(
        terrain,
        "box",
        j % 2 ? stone : 0x72647a,
        x + dir * 2.6,
        y + j - 0.25,
        z,
        1,
        0.97,
        1,
      );
    for (let j of [0, 4.8])
      shape(terrain, "box", gold, x + dir * 2.6, y + j, z, 1.32, 0.22, 1.3);
    shape(terrain, "gem", light, x + dir * 2.6, y + 5.6, z, 0.25, 0.66, 0.25);
  }
  shape(terrain, "box", stone, x, y + 5, z, 6.55, 0.68, 1.32);
  shape(terrain, "box", gold, x, y + 5.41, z, 6.85, 0.14, 1.36);
  shape(terrain, "box", gold, x, y + 5, z, 1.32, 1.32, 1.46, PI / 4);
  shape(terrain, "box", light, x, y + 5, z + 0.75, 0.65, 0.65, 0.08, PI / 4);
});
flush();
const steel = 0x62778c,
  dark = 0x202235,
  red = 0xcf1f30;
function knight(foe, boss = false) {
  let m = group(),
    body = group(m, 0, 0.83, 0),
    legs = [];
  let plate = foe ? 0x4a325d : steel,
    trim = foe ? 0xab5976 : gold;
  for (let s of [-1, 1]) {
    let l = group(m, s * 0.18, 0.78, 0);
    shape(l, "box", dark, 0, -0.34, 0, 0.255, 0.63, 0.31);
    shape(l, "box", 0x372435, 0, -0.61, -0.04, 0.31, 0.32, 0.43);
    shape(l, "box", trim, 0, -0.48, 0, 0.32, 0.07, 0.37);
    legs.push(l);
    shape(body, "rock", plate, s * 0.4, 0.56, 0, 0.29, 0.26, 0.32);
    shape(body, "rock", trim, s * 0.42, 0.48, 0, 0.3, 0.18, 0.32);
    shape(body, "box", dark, s * 0.48, 0.24, -0.04, 0.23, 0.48, 0.3, 0.16 * s);
    shape(body, "box", plate, s * 0.51, 0.09, -0.12, 0.24, 0.27, 0.31);
    if (foe)
      shape(
        body,
        "cone",
        boss ? gold : 0xf0c6a1,
        s * 0.31,
        1.27,
        0,
        0.126,
        0.62,
        0.126,
        -s * 0.52,
      );
  }
  shape(body, "box", dark, 0, 0.28, 0, 0.62, 0.71, 0.42);
  shape(body, "rock", plate, 0, 0.43, -0.04, 0.45, 0.47, 0.36);
  shape(body, "box", trim, 0, 0.035, 0, 0.74, 0.13, 0.54);
  shape(body, "rod", plate, 0, 1, 0, 0.334, 0.53, 0.334);
  shape(body, "rock", plate, 0, 1.21, 0, 0.36, 0.235, 0.36);
  shape(body, "rod", trim, 0, 1.11, 0, 0.361, 0.055, 0.361);
  shape(body, "box", dark, 0, 1, -0.305, 0.49, 0.14, 0.09);
  shape(
    body,
    "box",
    foe ? "#ff3145" : "#9efaff",
    0,
    1,
    -0.36,
    0.39,
    0.044,
    0.05,
  );
  shape(body, "box", trim, 0, 1.16, 0, 0.065, 0.53, 0.72);
  shape(body, "rod", foe ? dark : red, 0, 0.74, 0, 0.395, 0.19, 0.39);
  let cape = group(body, 0, 0.71, 0.28);
  shape(cape, "box", foe ? 0x652653 : red, 0, -0.64, 0, 0.88, 1.32, 0.086);
  shape(cape, "box", trim, 0, -1.23, 0.052, 0.88, 0.055, 0.03);
  for (let s of [-1, 1]) {
    shape(
      cape,
      "box",
      foe ? dark : 0xa3192d,
      s * 0.398,
      -0.65,
      0.04,
      0.125,
      1.34,
      0.115,
      s * 0.075,
    );
    shape(
      cape,
      "box",
      gold,
      s * 0.098,
      -0.49,
      0.055,
      0.032,
      0.32,
      0.04,
      s * -0.65,
    );
    shape(
      cape,
      "box",
      gold,
      s * 0.098,
      -0.74,
      0.055,
      0.032,
      0.32,
      0.04,
      s * 0.65,
    );
  }
  shape(cape, "box", gold, 0, -0.61, 0.06, 0.043, 0.68, 0.04);
  if (!foe) {
    shape(body, "rock", red, 0, 1.52, 0.13, 0.113, 0.16, 0.34);
    shape(
      body,
      "box",
      red,
      0,
      1.42,
      0.445,
      0.14,
      0.22,
      0.42,
      -0.12,
    ).rotation.x = 0.6;
    shape(body, "box", red, -0.5, 0.72, 0.36, 0.86, 0.15, 0.09, 0.18);
  }
  let sword = group(body, 0.53, 0.1, -0.2);
  shape(sword, "rod", 0x46283b, 0, 0.02, 0, 0.055, 0.55, 0.055);
  shape(sword, "box", trim, 0, 0.31, 0, 0.56, 0.093, 0.14);
  shape(sword, "box", foe ? 0xbb7198 : 0xcde7ef, 0, 0.94, 0, 0.17, 1.17, 0.083);
  shape(sword, "cone", 0xf5faff, 0, 1.65, 0, 0.108, 0.27, 0.075);
  shape(
    sword,
    "box",
    foe ? "#ff3f51" : "#90fffe",
    0,
    0.91,
    0.046,
    0.038,
    1.15,
    0.015,
  );
  shape(sword, "gem", foe ? "#ff3f51" : "#90fffe", 0, 0.32, 0, 0.102);
  return Object.assign(m, { legs, body, cape, sword });
}
function pose(m, walk, hit, t) {
  let swing = sin(t * 11) * walk;
  m.legs[0].rotation.x = swing * 0.75;
  m.legs[1].rotation.x = -swing * 0.75;
  m.body.position.y = 0.84 + Math.abs(swing) * 0.08 + 0.024 * sin(3 * t);
  m.cape.rotation.x = -0.24 - 0.32 * walk + 0.11 * sin(t * 4);
  m.body.rotation.y = -hit * 1.5;
  m.sword.rotation.set(-0.42 - hit * 1.35, 0, -0.63 - hit * 0.86);
}
// Shared soft additive halo for magic and fire.
const glowCanvas = document.createElement("canvas");
glowCanvas.width = glowCanvas.height = 128;
const brush = glowCanvas.getContext("2d"),
  gradient = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [t, a] of [
  [0, 0.95],
  [0.17, 0.58],
  [0.5, 0.18],
  [1, 0],
])
  gradient.addColorStop(t, "rgba(255,255,255," + a + ")");
brush.fillStyle = gradient;
brush.fillRect(0, 0, 128, 128);
const glowTexture = new T.CanvasTexture(glowCanvas);
function aura(parent, size, color, y = 0) {
  let sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTexture,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color,
    }),
  );
  parent.add(sprite);
  sprite.scale.set(size, size, 1);
  sprite.position.y = y;
  return sprite;
}
const player = knight(false),
  enemies = [],
  chests = [],
  runes = [];
function spawnGuard(x, z, i, boss = false) {
  let m = knight(true, boss),
    max = boss ? 450 : 65 + i * 13;
  m.scale.setScalar(boss ? 1.72 : 1);
  m.position.set(x, height(x, z), z);
  let ring = shape(m, "ring", "#ff4d35", 0, 0.14, 0, 1);
  ring.rotation.x = PI / 2;
  ring.visible = false;
  if (boss) aura(m, 4, 0xb12a65, 1.6);
  let id = enemies.length;
  enemies.push({
    x,
    z,
    m,
    id,
    site: i,
    boss,
    hp: S.kills.includes(id) ? 0 : max,
    max,
    ring,
    cd: 0,
    wind: 0,
    hit: 0,
    stun: 0,
  });
}
sites.forEach(({ x, z }, i) => {
  let m = group(scene, x, height(x, z) + 2, z);
  shape(m, "gem", light, 0, 0, 0, 0.33, 0.74, 0.33);
  shape(m, "ring", "#ffcd42", 0, 0, 0, 0.94);
  aura(m, 4, 0xffac24);
  runes.push(m);
  if (i === 3) spawnGuard(x, z + 3, i, true);
  else {
    spawnGuard(x - 1.28, z + 2.5, i);
    spawnGuard(x + 1.34, z + 1.4, i);
    if (i) spawnGuard(x, z - 1.6, i);
  }
});
for (let j = 0; j < roads.length; j++) {
  let [a, b] = roads[j],
    x = (a.x + b.x) * 0.5 + 2.25,
    z = (a.z + b.z) * 0.5,
    m = group(scene, x, height(x, z), z);
  shape(m, "box", 0x814123, 0, 0.36, 0, 1.25, 0.83, 0.8);
  for (let s of [-1, 1])
    shape(m, "box", gold, s * 0.45, 0.37, 0, 0.1, 0.87, 0.86);
  shape(m, "box", gold, 0, 0.49, 0, 1.31, 0.08, 0.88);
  shape(m, "box", light, 0, 0.48, 0.45, 0.22, 0.25, 0.1);
  aura(m, 1.55, 0xffb735, 0.62);
  m.visible = !S.loot.includes(j);
  chests.push({ x, z, m, j });
}
const fx = [],
  particles = [],
  spells = [];
let spellClock = 2.5;
function volley(e, a) {
  spellClock = e.hp < e.max / 2 ? 2.2 : 3.6;
  for (let offset of [-0.43, 0, 0.43]) {
    let m = group();
    shape(m, "gem", "#ff8844", 0, 0, 0, 0.32);
    aura(m, 2.6, 0xff2618);
    spells.push({
      m,
      x: e.x,
      z: e.z,
      u: sin(a + offset) * 6,
      v: cos(a + offset) * 6,
      life: 2.8,
    });
  }
  sound(246, 0.4, 60);
}
function wound(amount) {
  if (inv > 0 || !S.hp || dialog.open) return;
  inv = 0.53;
  S.hp = Math.max(0, S.hp - amount);
  sound(110, 0.24, 22);
  $("#hud").animate(
    [{ boxShadow: "inset 0 0 100px #ff3025" }, { boxShadow: "none" }],
    350,
  );
  if (!S.hp) {
    persist();
    fallen();
  }
}
function fly(dt) {
  for (let i = spells.length - 1; i >= 0; i--) {
    let b = spells[i];
    b.x += dt * b.u;
    b.z += dt * b.v;
    b.life -= dt;
    b.m.position.set(b.x, height(b.x, b.z) + 1, b.z);
    let contact = dist(S, b) < 0.81;
    if (contact && !cleared(3)) wound(17);
    if (contact || b.life <= 0 || cleared(3)) {
      scene.remove(b.m);
      spells.splice(i, 1);
    }
  }
}

for (let i = 0; i < 88; i++)
  particles.push(shape(scene, "gem", light, 0, 0, 0, range(0.012, 0.035)));
function burst(a, color, r) {
  let m = shape(scene, "ring", color, a.x, height(a.x, a.z) + 0.64, a.z, 1);
  m.rotation.x = PI / 2;
  fx.push({ m, t: 0, r });
}
const icons = [
  '<path fill="#daeefa" d="M12 26L32 4L39 2L37 11L17 31Z"/><path fill="#7493b5" d="M15 29L38 4L37 11L17 31Z"/><path stroke="#ffcb66" stroke-width="4" d="M7 23L20 36M14 29L4 39"/>',
  '<path fill="#9bfaff" d="M23 1L26 15L39 9L31 21L42 25L28 27L29 40L20 30L11 40L14 27L1 24L14 19L8 7L20 15Z"/><circle cx="22" cy="23" r="6" fill="white"/>',
  '<path fill="#ffe08e" d="M9 6L26 21L9 36L15 21ZM22 6L40 21L22 36L28 21Z"/>',
  '<path fill="#ffd2ae" d="M15 5H27V14A14 14 0 1 1 15 14Z"/><circle fill="#e82443" cx="21" cy="26" r="12"/><path fill="white" d="M19 18H23V24H29V28H23V34H19V28H13V24H19Z"/><path stroke="#ae6338" stroke-width="5" d="M14 5H28"/>',
];
const svg = (d) => '<svg viewBox="0 0 42 42">' + d + "</svg>";
$("#options button").innerHTML = svg(
  '<path d="M13 11Q13 0 29 11M7 36V16Q7 10 15 10H27Q35 10 35 16V36ZM7 23H35M21 20V27" stroke="#ffdda0" stroke-width="3" fill="none"/>',
);
$("#hot").innerHTML = icons
  .map(
    (d, i) =>
      '<button data-k="' +
      ["j", "q", " ", "f"][i] +
      '" style="--glow:' +
      ["#477da6", "#0a9bcb", "#bc6823", "#a13046"][i] +
      '" title="' +
      [
        "Espada • segure para atacar",
        "Pulso arcano",
        "Esquiva",
        "Poção de cura",
      ][i] +
      '">' +
      svg(d) +
      "<b>" +
      ["J", "Q", "Espaço", "F"][i] +
      "</b>" +
      (i === 3 ? "<small></small>" : "") +
      "</button>",
  )
  .join("");
const dialog = $("dialog"),
  article = $("article"),
  held = new Set();
let zoom = 7.5,
  yaw = 0,
  pitch = 0.232,
  time = 0,
  hit = 0,
  dash = 0,
  dx = 0,
  dz = 0,
  inv = 0,
  msg = 0,
  stickX = 0,
  stickY = 0,
  audio,
  dirty = true;
const timers = [0, 0, 0, 0],
  duration = [0.43, 3.5, 1, 0.7];
const maxHP = () => 100 + 30 * S.vigor,
  level = () => 1 + S.power + S.magic + S.vigor;
function cleared(i) {
  return enemies.every((e) => e.site !== i || !e.hp);
}
function seals() {
  return [0, 1, 2].filter(cleared).length;
}
function objective() {
  return sites
    .filter((s, i) => !cleared(i) && (i < 3 || seals() === 3))
    .sort((a, b) => dist(a, S) - dist(b, S))[0];
}
function persist() {
  if (resetting) return;
  try {
    localStorage.setItem(key, JSON.stringify(S));
  } catch {
    notice("Salvamento indisponível neste navegador");
  }
}
function notice(s) {
  $("#notice").textContent = s;
  msg = 2.6;
}
function sound(freq, len = 0.16, end = freq * 0.55) {
  if (!audio || S.muted) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.type = "triangle";
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, audio.currentTime + len);
  g.gain.value = 0.14;
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + len);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + len);
}
function wake() {
  if (!audio && window.AudioContext) audio = new AudioContext();
  audio?.resume();
}
function panel(title, body, buttons) {
  held.clear();
  stickX = stickY = 0;
  article.innerHTML = "<h1>" + title + "</h1>" + body;
  for (let [label, act] of buttons) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => {
      dialog.close();
      act?.();
    };
    article.append(b);
  }
  dialog.showModal();
}
function restart() {
  resetting = true;
  try {
    localStorage.removeItem(key);
  } catch {}
  location.reload();
}
function menu() {
  panel(
    "Eldora",
    "Derrote os guardiões dos três portais para enfrentar o Rei da Névoa na fortaleza.<p>WASD ou setas para andar • Arraste para olhar • J ou clique para atacar • Q para magia • Espaço para esquivar • F para curar • M para mapa • I para mochila</p>Semente " +
      S.seed,
    [
      ["Continuar"],
      [
        "Som " + (S.muted ? "desligado" : "ligado"),
        () => {
          S.muted = !S.muted;
          persist();
          menu();
        },
      ],
      [
        "Novo mundo",
        () =>
          panel("Novo mundo", "Apagar esta aventura e gerar outro vale?", [
            ["Cancelar", menu],
            ["Gerar novo mundo", restart],
          ]),
      ],
    ],
  );
}
function inventory() {
  panel(
    "Mochila",
    "Nível " +
      level() +
      " • " +
      S.kills.length +
      " inimigos derrotados<p>Espada de Eldora • " +
      (23 + S.power * 9 + S.loot.length * 2) +
      " de dano<br>Pulso arcano • " +
      (42 + S.magic * 24) +
      " de dano<br>Vitalidade • " +
      maxHP() +
      " de vida<br>Poções • " +
      S.pots +
      " (60 de cura)<br>Baús encontrados • " +
      S.loot.length +
      "/6</p>",
    [["Voltar"], ["Usar poção", () => action("f")]],
  );
}
function advance() {
  if (cleared(3)) {
    panel(
      "Eldora renasce",
      "O Rei da Névoa caiu. Os três selos voltaram a brilhar e as trilhas do vale estão seguras.<p>Nível " +
        level() +
        " • " +
        S.loot.length +
        "/6 baús • Semente " +
        S.seed +
        "</p>",
      [["Explorar o vale"], ["Outra aventura", restart]],
    );
    return;
  }
  if (level() <= seals()) {
    panel(
      "Nível " + (level() + 1),
      "Selo recuperado! Escolha uma bênção permanente.",
      [
        ["Lâmina • +9 de dano", "power"],
        ["Vigor • +30 de vida", "vigor"],
        ["Arcano • +24 de magia", "magic"],
      ].map(([l, k]) => [
        l,
        () => {
          S[k]++;
          S.hp = maxHP();
          S.mp = 100;
          persist();
          advance();
        },
      ]),
    );
  }
}
function fallen() {
  panel("Você caiu", "Os selos e itens continuam com você.", [
    [
      "Voltar ao início do vale",
      () => {
        Object.assign(S, spawn, {
          hp: maxHP(),
          mp: 100,
          pots: Math.max(2, S.pots),
        });
        yaw = 0;
        inv = 2;
        persist();
        advance();
      },
    ],
  ]);
}
function action(k) {
  if (dialog.open) return;
  if (k === "escape") return menu();
  if (k === "i") return inventory();
  if (k === "m") {
    panel(
      "Mapa de Eldora",
      '<canvas width="680" height="680"></canvas><p>▲ Você　 ◆ Portais　 ■ Baús<br>Vermelho indica a fortaleza.</p>',
      [["Voltar"]],
    );
    drawMap($("article canvas"), true);
    return;
  }
  let i = ["j", "q", " ", "f"].indexOf(k);
  if (i < 0 || timers[i] > 0) return;
  if (i === 3) {
    if (!S.pots || S.hp >= maxHP())
      return notice(S.pots ? "Vida cheia" : "Procure poções nos baús");
    S.pots--;
    S.hp = Math.min(maxHP(), S.hp + 60);
    sound(420, 0.4, 820);
    burst(S, "#64ff99", 2);
    persist();
  } else if (i === 2) {
    if (S.mp < 15) return notice("Energia insuficiente");
    S.mp -= 15;
    dash = 0.2;
    inv = 0.36;
    dx = -sin(player.rotation.y);
    dz = -cos(player.rotation.y);
    sound(160);
    burst(S, "#ffd872", 1.6);
  } else {
    if (i && S.mp < 35) return notice("Energia insuficiente");
    if (i) S.mp -= 35;
    hit = 0.32;
    sound(i ? 690 : 185, i ? 0.36 : 0.14, 48);
    burst(S, i ? "#66ffff" : "#fff5bc", i ? 6 : 2.8);
    let victims = enemies
      .filter(
        (e) =>
          e.hp &&
          (!e.boss || seals() === 3) &&
          dist(e, S) < (i ? 6 : 2.85) + (e.boss ? 0.7 : 0),
      )
      .sort((a, b) => dist(a, S) - dist(b, S));
    if (victims.length)
      player.rotation.y = atan2(S.x - victims[0].x, S.z - victims[0].z);
    for (let e of victims) {
      e.hp = Math.max(
        0,
        e.hp - (i ? 42 + 24 * S.magic : 23 + 9 * S.power + S.loot.length * 2),
      );
      e.stun = i ? 0.54 : 0.12;
      burst(e, "#ff6853", 1.05);
      if (!e.hp) {
        S.kills.push(e.id);
        e.m.visible = false;
        S.mp = Math.min(100, S.mp + 18);
        sound(380, 0.3, 780);
        if (cleared(e.site)) {
          S.pots++;
          persist();
          advance();
        } else {
          notice("Guardião derrotado");
          persist();
        }
      }
    }
  }
  timers[i] = duration[i];
}
dialog.oncancel = (e) => {
  e.preventDefault();
  if (S.hp && level() > seals()) dialog.close();
};
onkeydown = (e) => {
  let k = e.key.toLowerCase();
  if (dialog.open || e.repeat) return;
  if (k === " ") e.preventDefault();
  if (k === "escape") e.preventDefault();
  wake();
  held.add(k);
  action(k);
};
onkeyup = (e) => held.delete(e.key.toLowerCase());
onblur = () => {
  held.clear();
  stickX = stickY = 0;
  persist();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !dialog.open) menu();
});
onpagehide = persist;
onwheel = (e) => {
  if (!dialog.open) zoom = clamp(zoom + e.deltaY * 0.005, 6, 12);
};
let drag;
const stick = $("#stick");
function moveStick(e) {
  let b = stick.getBoundingClientRect(),
    x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2,
    l = Math.max(35, hypot(x, y));
  stickX = x / l;
  stickY = -y / l;
  $("#stick i").style.transform =
    "translate(" + 35 * stickX + "px," + (35 * y) / l + "px)";
}
document.querySelectorAll("#hud button").forEach(
  (b) =>
    (b.onclick = (e) => {
      if (e.detail === 0) action(b.id === "map" ? "m" : b.dataset.k);
    }),
);
onpointerdown = (e) => {
  wake();
  if (dialog.open) return;
  let btn = e.target.closest("button");
  if (btn) {
    let k = btn.id === "map" ? "m" : btn.dataset.k;
    if (k === "j") held.add("tap");
    action(k);
  } else if (stick.contains(e.target)) {
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY, amount: 0 };
};
onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) return moveStick(e);
  if (drag?.id !== e.pointerId || dialog.open) return;
  let x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  yaw += x * 0.006;
  pitch = clamp(pitch + y * 0.004, -0.04, 0.83);
  drag.x = e.clientX;
  drag.y = e.clientY;
  drag.amount += Math.abs(x) + Math.abs(y);
};
onpointerup = onpointercancel = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) {
    stickX = stickY = 0;
    $("#stick i").style.transform = "";
  } else if (drag?.id === e.pointerId) {
    if (drag.amount < 7) action("j");
    drag = null;
  } else held.delete("tap");
};
const pressed = (...keys) => +keys.some((k) => held.has(k));
function update(dt) {
  yaw = atan2(sin(yaw), cos(yaw));
  time += dt;
  let x = pressed("d", "arrowright") - pressed("a", "arrowleft") + stickX,
    z = pressed("w", "arrowup") - pressed("s", "arrowdown") + stickY;
  yaw += (pressed("e") - pressed("r")) * dt * 2;
  let l = hypot(x, z),
    speed = (dt * 6) / Math.max(1, l),
    u = (x * cos(yaw) + z * sin(yaw)) * speed,
    v = (x * sin(yaw) - z * cos(yaw)) * speed;
  if (l && hit <= 0) player.rotation.y = atan2(-u, -v);
  if (dash > 0) {
    u = dx * dt * 19;
    v = dz * dt * 19;
  }
  S.x += u;
  S.z += v;
  for (let o of obstacles) {
    let d = dist(o, S);
    if (d < o.r && d > 0) {
      S.x += (S.x - o.x) * (o.r / d - 1);
      S.z += (S.z - o.z) * (o.r / d - 1);
    }
  }
  let scale = Math.max(1, hypot(S.x, S.z) / 47);
  S.x /= scale;
  S.z /= scale;
  Object.assign(player.position, { x: S.x, y: height(S.x, S.z), z: S.z });
  pose(player, Math.min(1, l), sin(PI * clamp(hit / 0.32)), time);
  player.body.rotation.x = dash > 0 ? -0.46 : 0;
  S.mp = Math.min(100, S.mp + dt * 9);
  timers.forEach((t, i) => (timers[i] = Math.max(0, t - dt)));
  inv -= dt;
  dash -= dt;
  hit -= dt;
  msg -= dt;
  if (msg <= 0) $("#notice").textContent = "";
  if (pressed("j", "tap")) action("j");
  for (let c of chests)
    if (c.m.visible && dist(c, S) < 1.9) {
      c.m.visible = false;
      S.loot.push(c.j);
      S.pots += 2;
      notice("Baú aberto • +2 poções e +2 de dano");
      sound(550, 0.34, 900);
      persist();
    }
  let nearest = null;
  for (let e of enemies) {
    e.m.visible = !!e.hp && (!e.boss || seals() === 3);
    if (!e.m.visible) continue;
    let d = dist(e, S),
      a = atan2(S.x - e.x, S.z - e.z),
      walk = 0,
      reach = e.boss ? 3.6 : 2.1;
    e.cd -= dt;
    e.stun -= dt;
    e.hit -= dt;
    if (d < (e.boss ? 13 : 9) && !dialog.open) {
      if (!nearest || d < dist(nearest, S)) nearest = e;
      e.m.rotation.y = a + PI;
      if (e.boss) {
        spellClock -= dt;
        if (spellClock <= 0) volley(e, a);
      }
      if (e.wind > 0) {
        e.wind -= dt;
        if (e.wind <= 0) {
          e.hit = 0.35;
          e.cd = e.boss ? 0.88 : 1.28;
          burst(e, "#ff3434", reach);
          if (d < reach) wound(e.boss ? 32 : 12 + e.site * 2);
        }
      } else if (e.stun <= 0) {
        if (d > reach * 0.77) {
          let step = dt * (e.boss ? 3.4 : 2.16);
          e.x += sin(a) * step;
          e.z += cos(a) * step;
          walk = 1;
        } else if (e.cd <= 0) e.wind = e.boss ? 0.81 : 0.59;
      }
    }
    e.ring.visible = e.wind > 0;
    e.ring.scale.setScalar(reach / e.m.scale.x);
    e.m.position.set(e.x, height(e.x, e.z) + Math.max(0, e.stun) * 0.5, e.z);
    pose(e.m, walk, e.wind > 0 ? -0.57 : sin(clamp(e.hit / 0.35) * PI), time);
  }
  fly(dt);
  $("#target").innerHTML = nearest
    ? (nearest.boss ? "Rei da Névoa" : "Guardião do selo") +
      '<i style="width:' +
      (100 * nearest.hp) / nearest.max +
      '%"></i>'
    : seals() < 3 && dist(S, sites[3]) < 12
      ? "Fortaleza selada"
      : "";
  runes.forEach((m, i) => {
    m.visible = !cleared(i);
    m.rotation.y = time * 1.3;
    m.position.y = height(sites[i].x, sites[i].z) + 2 + 0.25 * sin(time * 2);
  });
  for (let i = fx.length - 1; i >= 0; i--) {
    let f = fx[i];
    f.t += dt * 3.6;
    f.m.scale.set(f.r * f.t, f.r * f.t, 0.6);
    if (f.t >= 1) {
      scene.remove(f.m);
      fx.splice(i, 1);
    }
  }
  particles.forEach((p, i) =>
    p.position.set(
      S.x + sin(i * 529.1 + time * 0.043) * 11,
      player.position.y + 2.3 + 2 * sin(i + time * 0.7),
      S.z + cos(i * 21.7 + time * 0.058) * 12,
    ),
  );
  let behind = zoom * cos(pitch);
  camera.position.set(
    S.x - sin(yaw) * behind,
    player.position.y + 1.42 + zoom * sin(pitch),
    S.z + cos(yaw) * behind,
  );
  camera.position.y = Math.max(
    camera.position.y,
    height(camera.position.x, camera.position.z) + 0.75,
  );
  camera.lookAt(S.x, player.position.y + 2.28, S.z);
  sky.position.copy(camera.position);
  sun.target.position.copy(player.position);
  sun.position.copy(player.position).add(vec(-31, 42, -20));
}
const mapLayer = document.createElement("canvas");
mapLayer.width = mapLayer.height = 680;
let pen = mapLayer.getContext("2d");
pen.translate(340, 340);
pen.scale(6, 6);
pen.fillStyle = "#317582";
pen.fillRect(-60, -60, 120, 120);
for (let r = 51; r > 0; r -= 0.4) {
  pen.fillStyle =
    r > 49 ? "#c6b275" : "hsl(104 29% " + (31 + 6 * cos(r * 0.3)) + "%)";
  pen.beginPath();
  pen.arc(0, 0, r, 0, 7);
  pen.fill();
}
for (let a of trees) {
  pen.fillStyle = "#124038aa";
  pen.beginPath();
  pen.arc(a.x, a.z, 1.5, 0, 7);
  pen.fill();
}
pen.strokeStyle = "#dab87d";
pen.lineWidth = 1.6;
for (let [a, b] of roads) {
  pen.beginPath();
  pen.moveTo(a.x, a.z);
  pen.lineTo(b.x, b.z);
  pen.stroke();
}
function drawMap(canvas, full = false) {
  let ctx = canvas.getContext("2d"),
    r = canvas.width / 2,
    s = r / (full ? 56 : 32);
  ctx.save();
  ctx.fillStyle = "#265970";
  ctx.fillRect(0, 0, r * 2, r * 2);
  ctx.translate(r, r);
  ctx.scale(s, s);
  if (!full) ctx.translate(-S.x, -S.z);
  ctx.drawImage(mapLayer, -340 / 6, -340 / 6, 680 / 6, 680 / 6);
  ctx.strokeStyle = "#23162a";
  ctx.lineWidth = 0.45;
  function icon(p, c, size, rot) {
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(rot);
    ctx.fillStyle = c;
    ctx.fillRect(-size, -size, 2 * size, 2 * size);
    ctx.strokeRect(-size, -size, 2 * size, 2 * size);
    ctx.restore();
  }
  chests.forEach((c) => {
    if (c.m.visible) icon(c, "#e79849", 0.86, 0);
  });
  sites.forEach((p, i) =>
    icon(
      p,
      cleared(i) ? "#5ae9bf" : i === 3 ? "#fc4743" : "#ffdd5c",
      1.72,
      PI / 4,
    ),
  );
  ctx.translate(S.x, S.z);
  ctx.rotate(yaw);
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(0, -3.4);
  ctx.lineTo(2.4, 2.4);
  ctx.lineTo(0, 1.4);
  ctx.lineTo(-2.4, 2.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
function hud() {
  $("#life").style.width = (S.hp / maxHP()) * 100 + "%";
  $("#mana").style.width = S.mp + "%";
  $("#hp").textContent = S.hp + " / " + maxHP();
  $("#mp").textContent = Math.floor(S.mp) + " / 100";
  $("#lvl").textContent = level();
  $("#xp i").style.width = (100 * S.kills.length) / enemies.length + "%";
  $("#hot small").textContent = S.pots;
  document
    .querySelectorAll("#hot button")
    .forEach((b, i) =>
      b.style.setProperty("--cd", 100 - (100 * timers[i]) / duration[i] + "%"),
    );
  let dest = objective();
  $("#goal").textContent = !dest
    ? "Vale libertado"
    : seals() < 3
      ? "Recupere os selos  •  " + seals() + " / 3"
      : "Derrote o Rei da Névoa";
  let ticks = "";
  for (let i = 0; i < 24; i++) {
    let a = (i * PI) / 12 - yaw,
      delta = atan2(sin(a), cos(a));
    if (Math.abs(delta) < 1.1)
      ticks +=
        '<span style="left:' +
        (50 + delta * 49) +
        '%">' +
        (i % 6 ? "·" : ["N", "L", "S", "O"][i / 6]) +
        "</span>";
  }
  $("#ticks").innerHTML = ticks;
  drawMap($("#map canvas"));
  if (dest) {
    let a = atan2(dest.x - S.x, S.z - dest.z) - yaw;
    $("#region").textContent =
      "◆ " +
      Math.ceil(dist(S, dest)) +
      " m  " +
      ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
        Math.round((a * 4) / PI + 8000) % 8
      ];
  } else $("#region").textContent = "Vale de Eldora";
}
let last = performance.now(),
  nextUI = 0,
  nextSave = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = clamp((now - last) / 1000, 0, 0.08);
  last = now;
  if (dialog.open && !dirty) return;
  update(dt);
  if (now >= nextUI || dirty) {
    hud();
    nextUI = now + 80;
  }
  if (now >= nextSave) {
    persist();
    nextSave = now + 2000;
  }
  renderer.render(scene, camera);
  dirty = false;
}
if (!S.hp) fallen();
else if (level() <= seals()) advance();
frame(last);
