"use strict";
const T = THREE,
  $ = (s) => document.querySelector(s),
  PI = Math.PI,
  { sin, cos, hypot, atan2 } = Math,
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  dist = (a, b) => hypot(a.x - b.x, a.z - b.z),
  point = (x, z) => ({ x, z }),
  vec = (...a) => new T.Vector3(...a);
// Shared balance for the surface and dungeons. Values are in seconds or HP.
const balance = Object.freeze({
  bladeBase: 22,
  bladeRank: 6,
  chestBlade: 1,
  bladeSweep: 0.6,
  arcaneBase: 50,
  arcaneRank: 30,
  arcaneCost: 30,
  evadeCost: 15,
  cooldowns: Object.freeze([0.52, 3.1, 1, 1.8]),
  potHealBase: 35,
  potHealFraction: 0.18,
  surfaceBossHP: Object.freeze([620, 980, 1450]),
  surfaceBossHit: Object.freeze([26, 32, 38]),
  surfaceSpellHit: Object.freeze([16, 20, 24]),
  dungeonBossHP: Object.freeze([380, 650, 950]),
});
const potionHeal = () =>
  Math.round(balance.potHealBase + maxHP() * balance.potHealFraction);
const hitDamage = (magic, order) =>
  magic
    ? dungeon.magic()
    : Math.round(dungeon.sword() * (order === 0 ? 1 : balance.bladeSweep));
function evadeDirection() {
  const x = pressed("d", "arrowright") - pressed("a", "arrowleft") + stickX;
  const z = pressed("w", "arrowup") - pressed("s", "arrowdown") + stickY;
  const length = hypot(x, z);
  if (length > 0.15) {
    dx = (x * cos(yaw) + z * sin(yaw)) / length;
    dz = (x * sin(yaw) - z * cos(yaw)) / length;
    player.rotation.y = atan2(-dx, -dz);
  } else {
    dx = -sin(player.rotation.y);
    dz = -cos(player.rotation.y);
  }
}
const key = saveName;
let dungeon = null;
const S = Object.assign(
  {
    track: 0,
    voyages: Array(6).fill(0),
    caches: [],
    race: 0,
    pulses: 0,
    eclipse: false,
    starGift: "",
    bells: [],
    hour: 16.95,
    charges: Array(12).fill(0),
    herbs: [],
    delivered: false,
    camps: [0],
    checkpoint: 0,
  },
  journey,
);
const bossSite = (n) => 4 * n + 3,
  regionAt = (x) => (x < -45 ? 1 : x > 45 ? 2 : 0);
const bases = [point(0, 29), point(-72, 27), point(72, 27)];
const mira = point(-3, 25);
const plants = [
  point(0, 17),
  point(-36, 28),
  point(36, 28),
  point(-85, 19),
  point(85, 19),
];
let lastArea = placeName();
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
  renderer.setPixelRatio(
    profile.low
      ? Math.min(0.8, devicePixelRatio)
      : Math.min(devicePixelRatio, 1.6),
  );
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
// Artistic randomness never advances the sequence used by the map and collisions.
let artSeed = S.seed ^ 0x356c191;
function art() {
  artSeed = (Math.imul(artSeed, 1664525) + 1013904223) >>> 0;
  return artSeed / 4294967296;
}
function paint(n, draw, repeat = 1) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = n;
  draw(canvas.getContext("2d"), n);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.setScalar(repeat);
  tex.anisotropy = 4;
  return tex;
}
function stroke(c, color, width, ...pts) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}
function surface(kind) {
  return paint(
    512,
    (c, n) => {
      c.fillStyle = "#dedad4";
      c.fillRect(0, 0, n, n);
      if (kind === "wall") {
        c.fillStyle = "#585664";
        c.fillRect(0, 0, n, n);
        for (let j = 0; j < 10; j++)
          for (let i = -1; i < 5; i++) {
            let x = (i + (j % 2) * 0.5) * 102.4,
              y = j * 51.2;
            c.fillStyle = "hsl(32 8% " + (62 + art() * 22) + "%)";
            c.beginPath();
            c.roundRect(x + 2, y + 2, 99, 48, 5);
            c.fill();
            stroke(c, "#fff9", 2, x + 6, y + 48, x + 3, y + 5, x + 96, y + 4);
            stroke(c, "#21193570", 3, x + 8, y + 48, x + 98, y + 48);
          }
      }
      if (kind === "silk")
        for (let i = 0; i < n; i += 4) {
          stroke(c, "#52343f42", 1, i, 0, i, n);
          stroke(c, "#fff5", 1, 0, i, n, i);
        }
      for (let i = 0; i < 24000; i++) {
        let x = art() * n,
          y = art() * n,
          r = 0.5 + art() * 2;
        c.fillStyle = art() > 0.5 ? "#fff4" : "#251d3350";
        if (kind === "soil" && i % 4 === 0) {
          r *= i % 32 === 0 ? 5 : 1.8;
          c.beginPath();
          c.ellipse(x, y, r, r * 0.6, art(), 0, 7);
          c.fill();
          stroke(
            c,
            "#fff6",
            0.8,
            x - r * 0.6,
            y - r * 0.42,
            x + r * 0.42,
            y - r * 0.53,
          );
        } else
          c.fillRect(
            x,
            y,
            kind === "steel" ? art() * 17 : r,
            kind === "wood" ? art() * 42 : kind === "steel" ? 0.6 : r,
          );
      }
    },
    kind === "soil" ? 22 : 1,
  );
}
const textures = Object.fromEntries(
  ["steel", "silk", "wood", "wall", "soil", "stone"].map((k) => [
    k,
    surface(k),
  ]),
);
function heraldry() {
  return paint(512, (c, n) => {
    c.fillStyle = "#aa0e28";
    c.fillRect(0, 0, n, n);
    c.globalAlpha = 0.28;
    c.drawImage(textures.silk.image, 0, 0);
    c.globalAlpha = 1;
    let ink = "#ffcf70";
    for (let off of [13, 23, 45]) {
      c.strokeStyle = ink;
      c.lineWidth = off === 23 ? 7 : 2;
      c.strokeRect(off, 0, n - 2 * off, n - off);
    }
    for (let side of [-1, 1]) {
      c.save();
      c.translate(256, 260);
      c.scale(side, 1);
      for (let i = 0; i < 8; i++) {
        let y = i * 13;
        stroke(c, ink, 6, 34, y - 13, 96 - i * 7, y - 46, 143 - i * 9, y - 95);
      }
      stroke(c, ink, 5, 0, -175, 14, -39, 45, 0, 13, 37, 0, 166);
      for (let i = 0; i < 11; i++)
        stroke(c, ink, 3, 67 + i * 12, 175, 79 + i * 12, 155, 91 + i * 12, 175);
      c.restore();
    }
    for (let r of [23, 54, 62]) {
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(256, 260, r, 0, 7);
      c.stroke();
    }
    for (let i = 0; i < 24; i++) {
      let a = (PI * i) / 12,
        r = i % 2 ? 76 : 93;
      stroke(
        c,
        ink,
        3,
        256 + 63 * sin(a),
        260 + 63 * cos(a),
        256 + r * sin(a),
        260 + r * cos(a),
      );
    }
  });
}
textures.crest = heraldry();
const library = new Map();
function material(kind, color) {
  const id = kind + color;
  if (!library.has(id)) {
    let metal = kind === "steel",
      lit = kind === "light",
      map = textures[kind];
    library.set(
      id,
      new T.MeshStandardMaterial({
        color,
        map: map || null,
        roughness: metal ? 0.32 : 0.87,
        metalness: metal ? 0.52 : 0,
        bumpMap: map || null,
        bumpScale: kind === "wall" ? 0.14 : kind === "soil" ? 0.055 : 0.012,
        emissive: lit ? color : 0,
        emissiveIntensity: lit ? 2.2 : 0,
        side: kind === "crest" || kind === "silk" ? T.DoubleSide : T.FrontSide,
      }),
    );
  }
  return library.get(id);
}
scene.fog = new T.FogExp2(0xffbc91, 0.0138);
const hemi = new T.HemisphereLight(0xffece4, 0xb6a3cd, 1.56);
scene.add(hemi);
const rim = new T.DirectionalLight(0x9bdafa, 1.55);
rim.position.set(6, 3, -8);
scene.add(rim);
const sun = new T.DirectionalLight(0xffcf86, 3.65);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -29,
  right: 29,
  bottom: -29,
  top: 29,
  near: 1,
  far: 120,
});
sun.shadow.mapSize.setScalar(profile.low ? 1024 : 2048);
sun.shadow.normalBias = 0.028;
sun.shadow.bias = -0.00018;
scene.add(sun, sun.target);
const air = {
  clock: { value: 0 },
  gust: { value: 0 },
  day: { value: 1 },
  elevation: { value: 0.3 },
  storm: { value: 0 },
  aurora: { value: 0 },
  flash: { value: 0 },
};
const sky = new T.Mesh(
  new T.SphereGeometry(245, 48, 32),
  new T.ShaderMaterial({
    uniforms: air,
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;
 uniform float clock,day,elevation,storm,dawn,aurora,flash;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);
 float h=clamp(d.y,0.,1.);
 vec3 lightDir=normalize(vec3(-.335,elevation,-1.));
 float r=length(d-lightDir);
 float high=smoothstep(.24,.83,elevation);
 vec3 horizon=mix(vec3(1.32,.48,.17),vec3(.66,.84,1.),high);
 vec3 c=mix(horizon,mix(vec3(.21,.19,.49),vec3(.09,.42,.91),high),smoothstep(.045,.46,h));
 c=mix(c,vec3(.035,.07,.235),smoothstep(.38,.95,h));
 vec2 p=d.xz/max(.05,d.y+.02)*2.3+vec2(clock*.019,clock*.003);
 float cloud=noise(p)*.51+noise(p*2.2)*.26+noise(p*4.5)*.14+noise(p*10.)*.065+noise(p*21.)*.035;
 float clouds=smoothstep(.46-storm*.29,.635,cloud);
 c=mix(c,mix(mix(vec3(1.5,.68,.32),vec3(1.2),high),mix(vec3(.44,.22,.32),vec3(.41,.56,.73),high),smoothstep(.49,.72,cloud)),clouds*.92);
 c+=vec3(1.,.45,.095)*(.115/(.045+r)+4.*(1.-smoothstep(.048,.05,r)));
 vec3 night=mix(vec3(.117,.16,.34),vec3(.004,.009,.041),smoothstep(.0,.48,h));
 vec2 stars=d.xy/(.4+abs(d.z))*198.;
 float id=hash(floor(stars));
 night+=vec3(.76,.83,1.)*step(.975,id)*(1.-smoothstep(.01,.19,length(fract(stars)-.5)))*(.78+.22*sin(clock*2.+id*531.))*smoothstep(.01,.27,h);
 float wave=h-.38-.085*sin(d.x*7.+clock*.23)-.048*cos(d.x*12.-clock*.16);
 float veil=(.37+noise(vec2(d.x*52.,clock*.36))*.63)*exp(-abs(wave)*10.);
 night+=aurora*veil*mix(vec3(.06,.73,.49),vec3(.29,.07,.55),smoothstep(0.,.16,wave));
 float moon=length(d-normalize(vec3(.35,max(.12,-elevation*.357),-1.)));
 night+=vec3(.51,.75,1.)*(.018/(moon+.025)+2.*(1.-smoothstep(.043,.045,moon)));
 night=mix(night,vec3(.046,.061,.148),clouds*.7);
 c=mix(night,c,day);
 c=mix(c,vec3(.09,.14,.22)*(.32+day)*(.45+cloud),storm*.82);
 gl_FragColor=vec4(c+flash*vec3(.7,.81,1.),1.);
 #include <colorspace_fragment>
 }`,
  }),
);
scene.add(sky);
// Linear scene -> bright pass -> separable Gaussian blur -> display.
const hdr =
  renderer.capabilities.isWebGL2 &&
  renderer.extensions.has("EXT_color_buffer_float");
const frameBuffer = new T.WebGLRenderTarget(1, 1, {
  type: hdr ? T.HalfFloatType : T.UnsignedByteType,
  samples: hdr && !profile.low && innerWidth > 850 ? 2 : 0,
});
const blurA = new T.WebGLRenderTarget(1, 1, { depthBuffer: false }),
  blurB = blurA.clone();
const postCamera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function pass(body) {
  return new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      src: { value: null },
      glow: { value: blurA.texture },
      stepUV: { value: new T.Vector2() },
    },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D src,glow;uniform vec2 stepUV;varying vec2 v;void main(){${body}}`,
  });
}
const extract = pass(
  `vec3 c=texture2D(src,v).rgb;gl_FragColor=vec4(c*smoothstep(.72,1.3,dot(c,vec3(.3,.6,.1))),1.);`,
);
const blur = pass(`vec3 c=texture2D(src,v).rgb*.227;
 for(int i=-1;i<=1;i+=2){vec2 u=stepUV*float(i);
 c+=texture2D(src,v+u*1.385).rgb*.316+texture2D(src,v+u*3.231).rgb*.0705;}
 gl_FragColor=vec4(c,1.);`);
const combine = pass(`vec3 c=texture2D(src,v).rgb+texture2D(glow,v).rgb*.23;
 c*=1.09-.37*dot(v-.5,v-.5);
 c=c*(1.+c*.16)/(1.+c*.78);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 `);
const quad = new T.Mesh(new T.PlaneGeometry(2, 2), extract);
const heroDepth = { value: 0 };
function draw() {
  heroDepth.value = dungeon?.active() || cinema.playing
    ? 0
    : camera.position.distanceTo(player.position);
  const { width: w, height: h } = renderer.domElement,
    bw = Math.ceil(w / 4),
    bh = Math.ceil(h / 4);
  frameBuffer.setSize(w, h);
  blurA.setSize(bw, bh);
  blurB.setSize(bw, bh);
  renderer.setRenderTarget(frameBuffer);
  renderer.render(dungeon?.scene() || scene, camera);
  function renderPass(mat, src, dst) {
    quad.material = mat;
    mat.uniforms.src.value = src.texture;
    renderer.setRenderTarget(dst);
    renderer.render(quad, postCamera);
  }
  renderPass(extract, frameBuffer, blurA);
  blur.uniforms.stepUV.value.set(1 / bw, 0);
  renderPass(blur, blurA, blurB);
  blur.uniforms.stepUV.value.set(0, 1 / bh);
  renderPass(blur, blurB, blurA);
  renderPass(combine, frameBuffer, null);
}
function group(parent = scene, x = 0, y = 0, z = 0) {
  let m = new T.Group();
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
const geometryCache = new Map();
function cached(key, create) {
  if (!geometryCache.has(key)) geometryCache.set(key, create());
  return geometryCache.get(key);
}
function grid(nx, ny, vertex) {
  const g = new T.BufferGeometry(),
    positions = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      let u = i / nx,
        v = j / ny,
        k = j * (nx + 1) + i;
      positions.push(...vertex(u, v, j, i));
      uv.push(u, v);
      if (i && j) idx.push(k - nx - 2, k - nx - 1, k, k - nx - 2, k, k - 1);
    }
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Cross sections: height, lateral and depth radii, forward offset, lateral offset.
function loft(rows, n = 20, power = 1) {
  return cached(JSON.stringify([rows, n, power]), () =>
    grid(n, rows.length - 1, (u, v, j) => {
      let [y, x, z = x, oz = 0, ox = 0] = rows[j],
        a = u * 2 * PI;
      const f = (q) => Math.sign(q) * Math.pow(Math.abs(q), power);
      return [ox + x * f(sin(a)), y, oz + z * f(cos(a))];
    }),
  );
}
function pipe(pts, r) {
  return cached(
    JSON.stringify([pts, r]),
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((a) => vec(...a))),
        Math.max(6, pts.length * 3),
        r,
        6,
        false,
      ),
  );
}
const terrain = group(),
  batches = new Map();
function part(
  p,
  geo,
  mat,
  x = 0,
  y = 0,
  z = 0,
  w = 1,
  h = w,
  d = w,
  rz = 0,
  ry = 0,
) {
  let m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.rotation.set(0, ry, rz, "YXZ");
  m.castShadow = !mat.emissive?.getHex();
  m.receiveShadow = true;
  if (p !== terrain) p.add(m);
  else {
    m.updateMatrix();
    let k = geo.id + ":" + mat.id + ":" + regionAt(x);
    if (!batches.has(k)) batches.set(k, []);
    batches.get(k).push(m);
  }
  return m;
}
function sceneryMaterial(first) {
  const mat = first.material.clone();
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 viewPoint;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nviewPoint=mvPosition.xyz;",
      );
    if (first.geometry === pennant || first.geometry === branches) {
      shader.uniforms.clock = air.clock;
      shader.uniforms.gust = air.gust;
      shader.vertexShader =
        "uniform float clock,gust;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n" +
            (first.geometry === pennant
              ? "transformed.z+=.124*(1.-uv.y)*gust*sin(clock*4.+uv.x*7.-uv.y*3.);"
              : "transformed.x+=.016*gust*uv.y*sin(clock*2.+instanceMatrix[3].x+position.y*5.);"),
        );
    }
    shader.uniforms.heroDepth = heroDepth;
    shader.fragmentShader =
      "uniform float heroDepth; varying vec3 viewPoint;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
 // Feather foreground occluders in screen space without moving the camera.
 if(-viewPoint.z < heroDepth-.35){
   float radius=length(viewPoint.xy/max(.05,-viewPoint.z)+vec2(0.,.07));
   float coverage=smoothstep(.29,.54,radius);
   float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   if(threshold>=coverage) discard;
 }`,
      );
  };
  mat.customProgramCacheKey = () =>
    first.geometry === pennant
      ? "flag"
      : first.geometry === branches
        ? "pine"
        : "fixed";
  return mat;
}
function flush() {
  for (const list of batches.values()) {
    const first = list[0], mat = sceneryMaterial(first);
    const triangles = (first.geometry.index?.count ?? first.geometry.attributes.position.count) / 3;
    // Split expensive world batches only; small batches stay consolidated.
    // Per-tile bounds let Three cull both the camera and shadow passes.
    const cells = new Map();
    const split = list.length >= 20 && list.length * triangles >= 10000;
    for (const o of list) {
      const key = split ? Math.floor(o.position.x / 48) + ":" + Math.floor(o.position.z / 48) : "all";
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(o);
    }
    for (const objects of cells.values()) {
      const m = new T.InstancedMesh(first.geometry, mat, objects.length);
      objects.forEach((o, i) => m.setMatrixAt(i, o.matrix));
      m.computeBoundingSphere();
      m.castShadow = first.castShadow && first.geometry !== mountain && first.geometry !== flower;
      m.receiveShadow = true;
      scene.add(m);
    }
  }
  batches.clear();
}
const jewel = loft(
  [
    [-1, 0],
    [-0.27, 0.85],
    [0.14, 1],
    [0.48, 0.75],
    [1, 0],
  ],
  6,
);
const hoop = new T.TorusGeometry(1, 0.033, 8, 64);
function shape(p, g, c, ...args) {
  return part(p, g === "ring" ? hoop : jewel, material("light", c), ...args);
}
const boulder = (() => {
  let g = new T.IcosahedronGeometry(1, 1),
    v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    let x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i),
      r = 1 + 0.135 * sin(8 * x + 3 * y) * cos(z * 6);
    v.setXYZ(i, x * r + 0.17 * y, Math.min(0.79, y * r), z * r);
  }
  g.computeVertexNormals();
  return g;
})();
const mountain = grid(32, 14, (u, v) => {
  let a = u * 2 * PI,
    r =
      (1 - v) *
      (0.96 +
        0.18 * cos(a * 7) +
        0.16 * sin(a * 13 + v * 5) +
        0.22 * sin(4 * a + v * 4));
  return [
    r * sin(a) + v * 0.23,
    v + 0.045 * sin(v * PI) * sin(a * 5 + v * 8),
    r * cos(a),
  ];
});
const peaks = material("stone", 0x645871).clone();
peaks.flatShading = true;
peaks.vertexColors = true;
let snow = [];
for (let i = 0; i < mountain.attributes.position.count; i++) {
  let v = mountain.attributes.position;
  let t = clamp((v.getY(i) + 0.08 * sin(v.getX(i) * 27) - 0.68) * 12);
  snow.push(1 + 4 * t, 1 + 5 * t, 1 + 4 * t);
}
mountain.setAttribute("color", new T.Float32BufferAttribute(snow, 3));
const branchMap = paint(512, (ctx, n) => {
  ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    let x = 256 + (art() - 0.5) * 411,
      y = 50 + art() * 340;
    stroke(ctx, "#483529", 7, 256, 510, x, y);
    for (let j = 0; j < 48; j++) {
      let t = j / 48,
        a = 256 + (x - 256) * t,
        b = 505 + (y - 505) * t;
      for (let side of [-1, 1]) {
        let len = (0.1 + sin(t * PI) * 0.9) * (18 + art() * 42);
        stroke(
          ctx,
          "hsl(" +
            (80 + art() * 40) +
            " 38% " +
            (22 + t * 36 + art() * 20) +
            "%)",
          4,
          a,
          b,
          a + side * len,
          b - len * 0.8 - 8,
        );
      }
    }
  }
});
const branches = (() => {
  let pos = [],
    uv = [],
    idx = [],
    colors = [];
  for (let j = 0; j < 10; j++)
    for (let i = 0; i < 8; i++) {
      let a = (i * PI) / 4 + j * 2.38 + art() * 0.3,
        h = 0.26 + j * 0.074 + art() * 0.06,
        w = 0.27 - j * 0.019;
      for (let k = 0; k < 3; k++)
        for (let s of [-1, 1]) {
          let r = k * 0.52 * w,
            b = s * w * (k === 1 ? 0.65 : 0.39),
            l = pos.length / 3;
          pos.push(
            r * sin(a) + b * cos(a),
            h + 0.09 - k * 0.055 + (k === 1 ? 0.034 : 0),
            r * cos(a) - b * sin(a),
          );
          uv.push((s + 1) / 2, k / 2);
          let light = 0.35 + j * 0.06 + k * 0.12;
          colors.push(light, light, light);
          if (k && s === 1) idx.push(l - 3, l - 2, l, l - 3, l, l - 1);
        }
    }
  let g = new T.BufferGeometry();
  for (let [name, a, n] of [
    ["position", pos, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(a, n));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
})();
const foliage = [0x84b998, 0x729aa3, 0xb2be75].map(
  (color) =>
    new T.MeshStandardMaterial({
      map: branchMap,
      color,
      alphaTest: 0.45,
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 1,
    }),
);
const trunk = loft(
  [
    [-0.12, 0.08],
    [0.025, 0.064],
    [0.08, 0.045],
    [0.41, 0.035],
    [0.93, 0.009],
  ],
  10,
);
const flower = grid(20, 4, (u, v) => {
  let a = u * PI * 2,
    r = v * (0.65 + 0.32 * cos(5 * a));
  return [r * sin(a), v * v * 0.58, r * cos(a)];
});
const stalk = loft(
  [
    [-1, 0.013],
    [0, 0.009],
  ],
  4,
);
const petals = [0xffac1c, 0xffead1, 0xd589ff].map((c) => material("silk", c));
const spawn = point(0, 29),
  sites = [
    point(range(-2, 2), 6),
    point(range(-34, -26), range(-19, -9)),
    point(range(26, 34), range(-19, -9)),
    point(0, -42),
    point(-95, 11),
    point(-57, -5),
    point(-108, -17),
    point(-81, -41),
    point(95, 11),
    point(57, -5),
    point(108, -17),
    point(81, -41),
  ];
const roads = [
  [spawn, sites[0]],
  [sites[0], sites[1]],
  [sites[0], sites[2]],
  [sites[0], sites[3]],
  [sites[1], sites[3]],
  [sites[2], sites[3]],
];
for (let n of [1, 2]) {
  const [a, b, c, d] = sites.slice(n * 4, n * 4 + 4);
  roads.push(
    [spawn, bases[n]],
    [bases[n], a],
    [bases[n], b],
    [a, c],
    [b, d],
    [c, d],
    [a, b],
    [b, sites[n]],
  );
}
const oldRoads = roads.slice();
const frontier = planFrontier();
function path(x, z, network = roads) {
  let best = 100;
  for (let [a, b] of network) {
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
    clamp((Math.abs(z) - 52) / 23) *
      (1.9 +
        1.72 * sin(x * 0.075 + z * 0.04) * cos(z * 0.084) +
        (x > 38 && z > 54 ? 0.94 * cos(z * 0.33 + x * 0.18) : 0)) +
    0.53 * sin(x * 0.23 + phase) +
    0.55 * cos(z * 0.24 + x * 0.06) +
    0.19 * sin(z * 0.5 + x * 0.4) +
    1.1 * sin(x * 0.09 + z * 0.08) +
    Math.max(0, Math.abs(x) - 119, Math.abs(z) - 194) * -0.68
  );
}
function ground() {
  const dirt = material("soil", 0xffffff).clone();
  dirt.vertexColors = true;
  // Keep the original strip's RNG consumption unchanged.
  for (const center of [0, -104, 104, -176, 176]) {
    const depth = center === 0 ? 128 : Math.abs(center) === 104 ? 80 : 64;
    let g = new T.PlaneGeometry(264, depth, 528, center ? depth : 256)
        .rotateX(-PI / 2)
        .translate(0, 0, center),
      v = g.attributes.position,
      colors = [];
    for (let i = 0; i < v.count; i++) {
      let x = v.getX(i),
        z = v.getZ(i),
        y = height(x, z);
      v.setY(i, y);
      let p =
        path(x, z) +
        (center ? 0.24 * sin(x * 72 + z * 11) : range(-0.24, 0.24));
      let col = new T.Color(
        p < 1.55 ? 0xce965d : p < 2 ? 0xb2a053 : y < -2 ? 0xb29c69 : 0x75a340,
      );
      if (p >= 2)
        col.lerp(
          new T.Color(0x268360),
          clamp(0.4 + 0.32 * sin(0.4 * x + 0.3 * z) + 0.2 * cos(0.63 * z)),
        );
      if (x < -37)
        col.lerp(
          new T.Color(p < 1.65 ? 0x7895bd : 0xe6f6ff),
          clamp((-37 - x) / 14),
        );
      if (x > 37)
        col.lerp(
          new T.Color(
            p < 1.65
              ? 0xac623d
              : sin(x * 0.36 + z * 0.48) > 0.85
                ? 0x833531
                : 0x493a49,
          ),
          clamp((x - 37) / 14),
        );
      terrainTint(col, x, z, p);
      col
        .multiplyScalar(
          center ? 0.96 + 0.13 * cos(x * 72 + z * 37) : range(0.77, 1.13),
        )
        .toArray(colors, i * 3);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    if (center) {
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setY(k, (uv.getY(k) * depth) / 128);
    }
    // Preserve each original triangle and its vertex normals at tile seams.
    // The source strip consumes exactly the same random stream as older saves.
    const nx = 528, nz = center ? depth : 256, stride = nx + 1;
    const dx = 96, dz = center ? 48 : 96;
    for (let z0 = 0; z0 < nz; z0 += dz) {
      for (let x0 = 0; x0 < nx; x0 += dx) {
        const w = Math.min(dx, nx - x0), h = Math.min(dz, nz - z0);
        const tile = new T.BufferGeometry();
        for (const [name, attr] of Object.entries(g.attributes)) {
          const data = new attr.array.constructor((w + 1) * (h + 1) * attr.itemSize);
          for (let row = 0; row <= h; row++) {
            const start = ((z0 + row) * stride + x0) * attr.itemSize;
            data.set(attr.array.subarray(start, start + (w + 1) * attr.itemSize), row * (w + 1) * attr.itemSize);
          }
          tile.setAttribute(name, new T.BufferAttribute(data, attr.itemSize, attr.normalized));
        }
        const idx = new Uint16Array(w * h * 6);
        for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const a = j * (w + 1) + i, b = a + w + 1, c = b + 1, d = a + 1;
          idx[k++] = a; idx[k++] = b; idx[k++] = d;
          idx[k++] = b; idx[k++] = c; idx[k++] = d;
        }
        tile.setIndex(new T.BufferAttribute(idx, 1));
        tile.computeBoundingSphere();
        const mesh = new T.Mesh(tile, dirt);
        mesh.receiveShadow = true;
        scene.add(mesh);
      }
    }
    g.dispose();
  }
  let water = part(
    scene,
    new T.PlaneGeometry(430, 520),
    material("steel", 0x418697),
    0,
    -3.35,
    0,
  );
  water.rotation.x = -PI / 2;
  return dirt;
}
const soil = ground();
for (let i = 0; i < 135; i++) {
  let a = i * 2.4,
    r = range(64, 116),
    h = range(14, 39),
    w = range(9, 26);
  part(
    terrain,
    mountain,
    peaks,
    sin(a) * (r + 155),
    -9,
    cos(a) * (r + 226),
    w,
    h,
    w,
    0,
    a,
  );
}
// Preserve the legacy cloud draws so existing worlds retain their collision layout.
for (let i = 0; i < 40 * (2 + 6 * 3); i++) random();
const trees = [],
  obstacles = [];
function pine(x, z, h) {
  trees.push(point(x, z));
  obstacles.push({ x, z, r: h * 0.044 + 0.32 });
  let y = height(x, z);
  if (x > 44) {
    for (let j = -1; j <= 1; j++) {
      const h2 = h * (j === 0 ? 0.79 : 0.39);
      part(
        terrain,
        jewel,
        material("stone", 0x372635),
        x + j * 0.53,
        y + 0.32 * h2,
        z,
        0.79,
        h2 * 0.67,
        0.64,
        -j * 0.29,
      );
      part(
        terrain,
        jewel,
        material("light", 0xff4512),
        x + j * 0.53,
        y + 0.32 * h2,
        z + 0.48,
        0.113,
        h2 * 0.32,
        0.13,
        -j * 0.29,
      );
    }
    return;
  }
  part(terrain, trunk, material("wood", 0x58372c), x, y, z, h);
  part(
    terrain,
    branches,
    x < -44 ? snowBranch : foliage[Math.floor(art() * 3)],
    x,
    y,
    z,
    h,
    h,
    h,
    0,
    art() * 6.28,
  );
}
const snowBranch = foliage[1].clone();
snowBranch.color.setRGB(2.8, 2.65, 4.5);
snowBranch.emissive.set(0x24486c);
for (let i = 0; i < 1190; i++) {
  let x = range(-120, 120),
    z = range(-53, 52),
    p = path(x, z, oldRoads);
  if (
    Math.abs(z) > 50 ||
    bases.some((b) => dist(b, { x, z }) < 6) ||
    p < 4 ||
    sites.some((s) => dist(s, { x, z }) < 6) ||
    (Math.abs(x) < 6 && z > 20)
  )
    continue;
  if (path(x, z) < 3.5) {
    const tree = random() < 0.72;
    random();
    if (!tree) random();
    continue;
  }
  if (random() < 0.72) pine(x, z, range(3, 10));
  else {
    obstacles.push({ x, z, r: 1.28 });
    part(
      terrain,
      boulder,
      material("stone", 0x807078),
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
for (let i = 0; i < 115; i++) {
  let x = range(-117, -50),
    z = range(-43, 43);
  if (path(x, z) < 5) continue;
  for (let j = -1; j < 2; j++)
    part(
      terrain,
      jewel,
      material("steel", 0x66ddff),
      x + j * 0.4,
      height(x, z) + 0.64,
      z,
      0.32,
      range(0.8, 2.34),
      0.35,
      -j * 0.35,
    );
}
let blades = [],
  tints = [];
for (let i = 0; i < 34000; i++) {
  let x = range(-49, 49),
    z = range(-49, 49),
    y = height(x, z) - 0.06,
    p = path(x, z);
  if (y < -3 || Math.abs(x) > 43) continue;
  if (p < 1.75) {
    if (random() < 0.09)
      part(
        terrain,
        boulder,
        material("stone", 0xac8264),
        x,
        y + 0.05,
        z,
        0.12,
        0.06,
        0.08,
      );
    continue;
  }
  let h = range(0.16, 0.53),
    col = new T.Color(random() < 0.5 ? 0x99bd36 : 0x588a41);
  for (let j = -1; j <= 1; j++) {
    let u = range(-0.11, 0.11);
    let tip = h * range(0.6, 1.2);
    for (let k = 0; k < 2; k++) {
      let ox = x + art() * 0.29,
        oz = z + art() * 0.29,
        base = height(ox, oz) - 0.03,
        w = 0.014 + art() * 0.014;
      let top = base + tip * (0.67 + art() * 0.42),
        bend = j * 0.125 + 0.07;
      blades.push(
        ox - w,
        base,
        oz - u * 0.24,
        ox + w,
        base,
        oz + u * 0.24,
        ox + bend,
        top,
        oz + u,
      );
      tints.push(0.035, 0.092, 0.024, 0.043, 0.115, 0.03, col.r, col.g, col.b);
    }
  }
  if (random() < 0.047) {
    let petal = petals[sin(x * 1.5 + z) > 0.2 ? 0 : z % 3 > 1 ? 1 : 2];
    for (let j = 0; j < 3; j++) {
      let px = x + range(-0.26, 0.26),
        py = y + h * 0.9 + random() * 0.14,
        pz = z + random() * 0.25;
      part(
        terrain,
        stalk,
        material("wood", 0x547235),
        px,
        py,
        pz,
        1,
        Math.max(0.09, py - height(px, pz) + 0.045),
        1,
      );
      part(
        terrain,
        flower,
        petal,
        px,
        py,
        pz,
        0.095,
        0.112,
        0.095,
        0.32,
        art() * 6,
      );
    }
  }
}
let grassGeo = new T.BufferGeometry();
grassGeo.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
grassGeo.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
grassGeo.computeVertexNormals();
// Upward tilted normals soften the lighting on thin, two-sided blades.
const grassNormals = grassGeo.attributes.normal;
for (let i = 0; i < grassNormals.count; i++)
  grassNormals.setXYZ(
    i,
    grassNormals.getX(i) * 0.35,
    0.88,
    grassNormals.getZ(i) * 0.35,
  );
const meadow = new T.Mesh(
  grassGeo,
  new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  }),
);
const tips = new Float32Array(blades.length / 3);
for (let i = 2; i < tips.length; i += 3) tips[i] = 1;
grassGeo.setAttribute("tip", new T.BufferAttribute(tips, 1));
meadow.material.onBeforeCompile = (shader) => {
  shader.uniforms.clock = air.clock;
  shader.uniforms.gust = air.gust;
  shader.vertexShader =
    "attribute float tip;uniform float clock,gust;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
 transformed.x+=tip*gust*.115*sin(clock*2.7-position.x*.66+position.z*.46);
 transformed.z+=tip*gust*.05*cos(clock*3.-position.x*.46);`,
    );
};
meadow.receiveShadow = true;
scene.add(meadow);
const gold = 0xe4a342,
  light = "#fff397";
const brass = material("steel", 0xf6ad45),
  iron = material("steel", 0x414054),
  slate = material("wall", 0x80768a),
  masonry = material("wall", 0xb9a597),
  fire = material("light", 0xffab39);
const moulding = loft(
  [
    [-0.5, 0],
    [-0.5, 0.93],
    [-0.32, 1],
    [0, 0.96],
    [0.26, 1],
    [0.5, 0.92],
    [0.5, 0],
  ],
  16,
);
const finial = loft(
  [
    [0, 0],
    [0, 0.87],
    [0.09, 1],
    [0.31, 0.66],
    [0.35, 0.73],
    [0.46, 0.44],
    [1, 0],
  ],
  12,
);
const stonework = slate.clone();
stonework.map = textures.wall.clone();
stonework.map.repeat.set(4, 4);
stonework.bumpMap = stonework.map;
const windowPane = loft(
  [
    [0, 0],
    [0, 0.52, 0.13],
    [0.69, 0.52, 0.13],
    [0.86, 0.33, 0.12],
    [1, 0],
  ],
  8,
  0.4,
);
function tower(x, z, h, w) {
  let y = height(x, z) - 2,
    r = w * 0.61;
  part(
    terrain,
    loft(
      [
        [0, 1.24],
        [0.2, 1],
        [0.86, 1],
        [0.95, 1.12],
        [1, 1.12],
        [1, 0],
      ],
      16,
    ),
    stonework,
    x,
    y,
    z,
    r,
    h,
    r,
  );
  for (let t of [0.22, 0.51, 0.9, 0.97, 1])
    part(
      terrain,
      moulding,
      masonry,
      x,
      y + h * t,
      z,
      r * (t > 0.85 ? 1.21 : 1.08),
      0.4,
      r * (t > 0.85 ? 1.21 : 1.08),
    );
  for (let i = 0; i < 12; i++) {
    let a = (i * PI) / 6,
      dx = sin(a),
      dz = cos(a);
    part(
      terrain,
      moulding,
      masonry,
      x + r * dx,
      y + h + 0.37,
      z + r * dz,
      0.5,
      0.88,
      0.44,
      0,
      a,
    );
    if (i % 2)
      for (let j = 3; j < h - 1; j += 3) {
        part(
          terrain,
          windowPane,
          iron,
          x + r * dx,
          y + j,
          z + r * dz,
          0.67,
          1.94,
          0.75,
          0,
          a,
        );
        part(
          terrain,
          windowPane,
          fire,
          x + (r + 0.09) * dx,
          y + j + 0.16,
          z + (r + 0.09) * dz,
          0.36,
          1.45,
          0.6,
          0,
          a,
        );
      }
  }
  part(
    terrain,
    finial,
    material("steel", 0x353451),
    x,
    y + h,
    z,
    r,
    2.8 * r,
    r,
  );
  for (let k = 0; k < 3; k++)
    part(
      terrain,
      moulding,
      brass,
      x,
      y + h + r * (0.23 + k * 0.36),
      z,
      r * (0.99 - k * 0.155),
      0.1,
      r * (0.99 - k * 0.155),
    );
  part(terrain, finial, brass, x, y + h + 2.52 * r, z, 0.23, 2, 0.23);
  part(
    terrain,
    pennant,
    material("crest", 0xf98e80),
    x + 1,
    y + h + 3 * r,
    z,
    2.2,
    1.23,
    1,
  );
}
const pennant = grid(20, 10, (u, v) => [
  u - 0.5,
  v - 0.5 - (1 - v) * (0.35 - Math.abs(u - 0.5) * 0.65),
  0.112 * sin(8 * u + v) + 0.06 * sin(18 * u - v),
]);
for (let j = -3; j <= 3; j++)
  tower(j * 4, -49 + Math.abs(j), 21 - Math.abs(j) * 4, 4);
for (let n of [1, 2]) {
  let o = sites[bossSite(n)];
  for (let j = -2; j <= 2; j++) {
    let x = o.x + j * 4;
    if (n === 1) tower(x, -47, 18 - 4 * Math.abs(j), 3.65);
    else {
      let h = 24 - 5 * Math.abs(j);
      part(terrain, finial, iron, x, -3, -49, 6, h, 6, -j * 0.12);
      part(terrain, jewel, fire, x, h * 0.37, -47, 1, h * 0.25, 1);
    }
  }
}
for (let x of [-3.6, 3.6]) {
  let y = height(x, 18);
  part(
    terrain,
    loft(
      [
        [-0.4, 0.17],
        [0.12, 0.14],
        [0.36, 0.079],
        [3.86, 0.056],
        [4.3, 0.088],
      ],
      12,
    ),
    iron,
    x,
    y,
    18,
  );
  part(terrain, finial, brass, x, y + 4.2, 18, 0.16, 0.58, 0.16);
  part(terrain, moulding, brass, x, y + 4, 18, 0.07, 1.87, 0.07, PI / 2);
  part(
    terrain,
    pennant,
    material("crest", 0xffd8b8),
    x,
    y + 2.85,
    18.285,
    1.4,
    2.24,
    1,
  );
}
function archStone(i) {
  let path = new T.Shape();
  function corner(t, offset) {
    let a = t * 1.22;
    return [-1.35 + (3.48 + offset) * cos(a), (3.48 + offset) * sin(a)];
  }
  let a = i / 9 + 0.004,
    b = (i + 1) / 9 - 0.004;
  path.moveTo(...corner(a, 0));
  path.lineTo(...corner(a, 0.79));
  path.lineTo(...corner(b, 0.79));
  path.lineTo(...corner(b, 0));
  path.closePath();
  return new T.ExtrudeGeometry(path, {
    depth: 0.81,
    bevelSegments: 2,
    bevelThickness: 0.04,
    bevelSize: 0.026,
  });
}
const arch = Array.from({ length: 9 }, (_, i) => archStone(i));
const column = loft(
  [
    [-1, 0.68],
    [0.27, 0.68],
    [0.44, 0.57],
    [0.54, 0.59],
    [0.68, 0.48],
    [2.4, 0.43],
    [2.58, 0.57],
    [2.8, 0.66],
    [2.98, 0.66],
    [2.98, 0],
  ],
  12,
  0.7,
);
sites.forEach(({ x, z }, i) => {
  let y = height(x, z),
    accent = material(
      "light",
      i < 4
        ? [0xffac30, 0x6defff, 0xe289ff, 0xff3f30][i]
        : i < 8
          ? 0x6beeff
          : 0xff4913,
    );
  if (i >= 4 && i % 4 !== 3) return;
  for (let s of [-1, 1]) {
    let px = x + s * 2.6;
    obstacles.push({ x: px, z, r: 0.94 });
    part(terrain, column, slate, px, y, z);
    for (let k of [0.33, 0.63, 2.47, 2.86])
      part(terrain, moulding, brass, px, y + k, z, 0.69, 0.115, 0.69);
    for (let j of [-1, 1]) {
      part(
        terrain,
        column,
        masonry,
        px + s * 0.38,
        y,
        z + j * 0.3,
        0.48,
        1.2,
        0.5,
      );
      part(
        terrain,
        jewel,
        accent,
        px,
        y + 1.57,
        z + 0.46 * j,
        0.09,
        0.64,
        0.09,
      );
    }
    part(terrain, finial, iron, px + s * 0.33, y + 3.34, z, 0.48, 2.02, 0.48);
    part(terrain, jewel, accent, px + s * 0.33, y + 5.43, z, 0.12, 0.34, 0.12);
    arch.forEach((geo, k) =>
      part(
        terrain,
        geo,
        k % 2 ? masonry : slate,
        x,
        y + 2.96,
        z - s * 0.405,
        1,
        1,
        1,
        0,
        s === 1 ? 0 : PI,
      ),
    );
    for (let j of [-1, 1]) {
      let pts = Array.from({ length: 12 }, (_, k) => {
        let t = k * 0.111;
        return [s * (3.47 * cos(t) - 1.35), 3.47 * sin(t), 0];
      });
      part(terrain, pipe(pts, 0.074), brass, x, y + 2.96, z + j * 0.47);
    }
  }
  part(terrain, jewel, iron, x, y + 6.52, z, 0.61, 1.05, 0.74);
  for (let j of [-1, 1]) {
    part(terrain, hoop, brass, x, y + 6.47, z + j * 0.66, 0.56);
    part(terrain, jewel, accent, x, y + 6.47, z + j * 0.68, 0.22, 0.44, 0.15);
  }
});
for (const b of bases) {
  const x = b.x + 3,
    z = b.z - 2,
    y = height(x, z);
  for (let i = 0; i < 9; i++)
    part(
      terrain,
      boulder,
      slate,
      x + 0.8 * sin(i * 0.698),
      y + 0.12,
      z + 0.8 * cos(i * 0.698),
      0.35,
      0.23,
      0.28,
    );
  part(
    terrain,
    finial,
    material("silk", 0x9e4d35),
    b.x + 5,
    height(b.x + 5, b.z + 2),
    b.z + 2,
    2.1,
    3.5,
    2.1,
  );
}

// Region-specific undergrowth, using only artistic RNG (unchanged map collisions).
for (let n = 0; n < 3; n++) {
  for (let j = 0; j < 180; j++) {
    const x =
        (n === 0 ? -39 : n === 1 ? -116 : 48) + art() * (n === 0 ? 78 : 68),
      z = -44 + art() * 85;
    if (
      path(x, z) < 2.6 ||
      sites.some((p) => dist(p, { x, z }) < 4) ||
      bases.some((p) => dist(p, { x, z }) < 5)
    )
      continue;
    const y = height(x, z),
      scale = 0.45 + art() * 0.6;
    if (n === 0) {
      // Golden and green ferns with pronounced fronds.
      for (let k = 0; k < 5; k++) {
        const a = (k * PI * 2) / 5 + art() * 0.5;
        part(
          terrain,
          jewel,
          material("silk", j % 3 === 0 ? 0xc5ae4e : 0x50894d),
          x + sin(a) * 0.34 * scale,
          y + 0.27 * scale,
          z + cos(a) * 0.34 * scale,
          0.12 * scale,
          0.55 * scale,
          0.16 * scale,
          0.55,
          a,
        );
      }
    } else if (n === 1) {
      for (let k = 0; k < 3; k++)
        part(
          terrain,
          boulder,
          material("stone", k === 0 ? 0xe1effc : 0x607e9c),
          x + (k - 1) * 0.25,
          y + 0.14,
          z,
          0.36 * scale,
          0.21 * scale,
          0.32 * scale,
        );
    } else {
      for (let k = 0; k < 3; k++) {
        const xx = x + (k - 1) * 0.33;
        part(
          terrain,
          jewel,
          material("stone", 0x2e2230),
          xx,
          y + 0.19,
          z,
          0.1,
          0.3 * scale,
          0.1,
        );
        part(
          terrain,
          boulder,
          material("light", j % 2 ? 0xff8440 : 0xb374de),
          xx,
          y + 0.38 * scale,
          z,
          0.19 * scale,
          0.09,
          0.19 * scale,
        );
      }
    }
  }
}
// The landscape stream never advances the save's map generator.
function landscape() {
  let state = 173;
  const rand = () =>
    ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const limb = loft(
    [
      [0, 1],
      [0.45, 0.74],
      [0.95, 0.36],
      [1, 0],
    ],
    7,
  );
  const bark = material("wood", 0x523831),
    charcoal = material("wood", 0x392d39);
  const canopy = [0xa5421c, 0xd96c21, 0xf59726, 0xffbb3f].map((c) =>
    material("stone", c),
  );
  const crown = new T.IcosahedronGeometry(1, 1);
  const frost = material("stone", 0xcfeafa);
  const caps = [0xb33027, 0x4890b5, 0xe03a14].map((c) => material("silk", c));
  const cap = loft(
    [
      [0, 0.9],
      [0.16, 1],
      [0.57, 0.82],
      [0.91, 0.46],
      [1, 0],
    ],
    9,
  );
  const stem = material("wood", 0xe9cfae);
  const fern = grid(5, 8, (u, v, j) => {
    const leaf = Math.floor(j / 3);
    const angle = leaf * 2.1;
    const h = ((j % 3) - 1) * 0.092 * sin(u * PI),
      r = u * (1 - leaf * 0.15);
    return [
      r * cos(angle) + h * sin(angle),
      0.48 * sin(2.6 * u) + u * leaf * 0.15,
      r * sin(angle) - h * cos(angle),
    ];
  });
  // Independent fronds have no connecting triangles.
  const indices = [];
  for (let j of [0, 1, 3, 4, 6, 7])
    for (let i = 0; i < 5; i++) {
      const k = j * 6 + i;
      indices.push(k, k + 1, k + 6, k + 1, k + 7, k + 6);
    }
  fern.setIndex(indices);
  fern.computeVertexNormals();
  const leaves = [
    0x4c9a47, 0x95b735, 0x5a8b95, 0x9ddddf, 0x8a2533, 0xdf531c,
  ].map((c) => material("silk", c));
  for (let i = 0; i < (profile.low ? 2150 : 4150); i++) {
    let x = rand() * 232 - 116,
      z = rand() * 90 - 45,
      p = path(x, z),
      n = regionAt(x);
    if (p < 1.94 || (p > 10 && rand() < 0.63) || (Math.abs(x) < 2 && z > 19))
      continue;
    let y = height(x, z) - 0.035,
      r = 0.34 + rand() * 0.79;
    for (let j = 0; j < 2; j++)
      part(
        terrain,
        fern,
        leaves[n * 2 + j],
        x,
        y,
        z,
        r,
        r * (n === 2 ? 1.4 : 0.93),
        r,
        0,
        j * 2.9 + x,
      );
    if (rand() < 0.17)
      for (let j = 0; j < 3; j++) {
        let px = x + rand() * 0.62,
          pz = z + rand() * 0.52,
          py = height(px, pz),
          h = 0.16 + rand() * 0.24;
        if (n === 1)
          part(
            terrain,
            jewel,
            material("steel", 0x95edff),
            px,
            py + h * 0.4,
            pz,
            0.085,
            h,
            0.085,
            rand() - 0.5,
          );
        else {
          part(terrain, limb, stem, px, py, pz, 0.052, h, 0.052);
          part(
            terrain,
            cap,
            caps[n],
            px,
            py + h * 0.8,
            pz,
            h * 0.59,
            h * 0.45,
            h * 0.59,
            0.15,
          );
          if (n === 2)
            part(
              terrain,
              jewel,
              material("light", 0xff590e),
              px,
              py + h * 0.85,
              pz,
              h * 0.48,
              0.045,
              h * 0.48,
            );
        }
      }
  }
  for (const { x, z } of trees) {
    const n = regionAt(x),
      y = height(x, z);
    if (n === 1) {
      for (let j = 0; j < 3; j++)
        part(
          terrain,
          boulder,
          frost,
          x + rand() - 0.5,
          y,
          z + rand() - 0.5,
          0.7 + rand(),
          0.18 + rand() * 0.46,
          0.74,
          0,
          j,
        );
      continue;
    }
    if (rand() > 0.26 || path(x, z) < 5 || dist(spawn, { x, z }) < 10) continue;
    const h = 3 + rand() * 3.2,
      treeMat = n === 2 ? charcoal : bark;
    part(terrain, limb, treeMat, x, y, z, 0.29, h, 0.29, 0.08);
    for (let j = 0; j < 6; j++) {
      let a = j * 2.4,
        len = h * (0.35 + rand() * 0.27),
        base = y + h * (0.37 + j * 0.064);
      part(terrain, limb, treeMat, x, base, z, 0.142, len, 0.142, -0.96, a);
      let px = x + cos(a) * len * 0.81,
        pz = z - sin(a) * len * 0.81,
        py = base + len * 0.58;
      if (n === 0) {
        for (let k = 0; k < 3; k++)
          part(
            terrain,
            crown,
            canopy[(j + k) % 4],
            px + rand() - 0.5,
            py + k * 0.43,
            pz + rand() - 0.5,
            1.45,
            0.84,
            1.34,
            0.25 * sin(a),
            a,
          );
      } else
        part(
          terrain,
          limb,
          charcoal,
          px,
          py - 0.12,
          pz,
          0.073,
          len * 0.59,
          0.073,
          0.22,
          a,
        );
    }
  }
}

landscape();
flush();
buildFrontier();
flush();
function treasure(m) {
  const lid = loft(
    [
      [-0.42, 0],
      [-0.42, 0.67, 0.4],
      [0.1, 0.67, 0.4],
      [0.25, 0.66, 0.35],
      [0.37, 0.64, 0.22],
      [0.42, 0.62, 0.09],
      [0.42, 0],
    ],
    24,
    0.23,
  );
  part(m, lid, material("wood", 0x99512b), 0, 0.49);
  for (let s of [-1, 1]) {
    part(m, lid, brass, s * 0.48, 0.49, 0, 0.097, 1.07, 1.06);
    for (let j of [-1, 1])
      part(m, jewel, brass, s * 0.46, 0.28, j * 0.43, 0.06);
  }
  for (let y of [0.13, 0.52])
    part(m, moulding, iron, 0, y, 0, 0.83, 0.08, 0.54);
  part(m, jewel, brass, 0, 0.49, 0.46, 0.18, 0.26, 0.065);
  part(m, jewel, fire, 0, 0.49, 0.54, 0.075, 0.1, 0.035);
}
const contactMap = paint(128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 63);
  g.addColorStop(0, "#180f20cc");
  g.addColorStop(0.5, "#1b102360");
  g.addColorStop(1, "#190d2200");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
const contactMaterial = new T.MeshBasicMaterial({
  map: contactMap,
  transparent: true,
  depthWrite: false,
});
const sphere = new T.SphereGeometry(1, 16, 10);
const mail = material("steel", 0x292335),
  leather = material("wood", 0x4b2630);
const flame = material("silk", 0xce1632);
function knight(foe, boss = false, site = 0) {
  let m = group(),
    body = group(m, 0, 0.86),
    head = group(body, 0, 0.78),
    legs = [],
    arms = [];
  const contact = part(
    m,
    cached("shadow", () => new T.PlaneGeometry(1.5, 1.23).rotateX(-PI / 2)),
    contactMaterial,
    0,
    0.038,
  );
  contact.castShadow = false;
  let plate = material(
    "steel",
    foe ? [0x583958, 0x27445c, 0x633475, 0x331e42][site] : 0x7692b4,
  );
  let trim = foe && !boss ? material("steel", 0xcd877c) : brass;
  let glow = material("light", foe ? 0xff3c20 : 0x6afaff);
  let silk = material("crest", foe ? (boss ? 0xff99ba : 0x8267a9) : 0xffb999);
  let armPlate = loft([
    [-0.16, 0],
    [-0.16, 0.16, 0.18],
    [-0.105, 0.235, 0.235],
    [0.012, 0.224, 0.23],
    [0.11, 0.166, 0.18],
    [0.16, 0.07],
    [0.16, 0],
  ]);
  for (let s of [-1, 1]) {
    let thigh = group(m, s * 0.146, 0.85),
      knee = group(thigh, 0, -0.404);
    part(thigh, sphere, mail, 0, -0.17, 0, 0.128, 0.27, 0.14);
    part(thigh, moulding, leather, 0, -0.26, 0, 0.141, 0.064, 0.148);
    part(
      knee,
      loft([
        [-0.36, 0.09, 0.105],
        [-0.29, 0.087, 0.115],
        [-0.12, 0.121, 0.133],
        [0, 0.109, 0.12],
      ]),
      plate,
    );
    part(knee, sphere, trim, 0, -0.024, -0.09, 0.115, 0.113, 0.09);
    part(knee, moulding, trim, 0, -0.274, 0, 0.106, 0.042, 0.132);
    part(knee, sphere, leather, 0, -0.354, -0.067, 0.127, 0.095, 0.21);
    part(knee, sphere, plate, 0, -0.368, -0.16, 0.132, 0.067, 0.144);
    legs.push({ thigh, knee });
    let arm = group(body, s * 0.346, 0.552),
      elbow = group(arm, s * 0.09, -0.285);
    part(arm, sphere, mail, s * 0.054, -0.15, 0, 0.11, 0.24, 0.128);
    for (let j = 0; j < 3; j++) {
      let scale = 1 - j * 0.088;
      part(
        arm,
        armPlate,
        plate,
        s * (0.056 - j * 0.019),
        j * 0.073,
        0,
        scale,
        scale,
        scale,
        s * 0.23,
      );
      part(
        arm,
        moulding,
        trim,
        s * (0.079 - j * 0.019),
        j * 0.073 - 0.105,
        0,
        0.234 * scale,
        0.031,
        0.242 * scale,
        s * 0.23,
      );
    }
    for (let j of [-1, 1])
      part(arm, jewel, trim, s * 0.067, 0.045, j * 0.23, 0.046, 0.069, 0.035);
    if (foe)
      part(
        arm,
        finial,
        trim,
        s * 0.155,
        0.116,
        0,
        0.082,
        boss ? 0.43 : 0.21,
        0.082,
        -s * 0.47,
      );
    part(
      elbow,
      loft([
        [-0.285, 0.076],
        [-0.19, 0.109],
        [-0.04, 0.13],
        [0, 0.085],
      ]),
      plate,
    );
    part(elbow, moulding, trim, 0, -0.206, 0, 0.114, 0.046, 0.114);
    part(elbow, sphere, leather, 0, -0.31, 0, 0.101, 0.131, 0.107);
    arms.push({ arm, elbow });
  }
  part(
    body,
    loft([
      [-0.18, 0.35, 0.25],
      [0, 0.31, 0.2],
      [0.18, 0.246, 0.178],
      [0.48, 0.37, 0.226],
      [0.59, 0.355, 0.198],
      [0.7, 0.17, 0.14],
      [0.71, 0],
    ]),
    plate,
  );
  for (let j = 0; j < 3; j++)
    part(
      body,
      moulding,
      j === 1 ? leather : trim,
      0,
      0.024 + j * 0.05,
      0,
      0.313,
      0.048,
      0.219,
    );
  part(body, jewel, trim, 0, 0.4, -0.212, 0.108, 0.208, 0.045);
  part(body, jewel, glow, 0, 0.42, -0.251, 0.036, 0.084, 0.018);
  part(head, sphere, mail, 0, 0.167, 0, 0.221, 0.246, 0.226);
  part(
    head,
    loft([
      [0.2, 0.238, 0.245],
      [0.265, 0.24, 0.248],
      [0.364, 0.207, 0.219],
      [0.428, 0.137, 0.153],
      [0.465, 0],
    ]),
    plate,
  );
  part(
    head,
    loft(
      [
        [-0.042, 0.19, 0.2],
        [0.012, 0.217, 0.235],
        [0.129, 0.238, 0.253],
        [0.146, 0.235, 0.254],
      ],
      20,
      0.78,
    ),
    plate,
  );
  part(head, moulding, trim, 0, 0.225, 0, 0.251, 0.032, 0.257);
  part(
    head,
    pipe(
      [
        [0, 0.151, -0.26],
        [0, 0.35, -0.207],
        [0, 0.46, 0],
        [0, 0.35, 0.21],
        [0, 0.136, 0.238],
      ],
      0.024,
    ),
    trim,
  );
  for (let s of [-1, 1]) {
    part(
      head,
      sphere,
      glow,
      s * 0.098,
      0.173,
      -0.202,
      0.084,
      0.016,
      0.025,
      s * 0.18,
    );
    part(head, sphere, trim, s * 0.224, 0.157, 0, 0.035, 0.092, 0.092);
    for (let j = 0; j < 3; j++)
      part(
        head,
        sphere,
        mail,
        s * (0.045 + j * 0.04),
        0.068,
        -0.253 + j * 0.009,
        0.009,
        0.039,
        0.011,
      );
    if (foe)
      part(
        head,
        loft([
          [0, 0.082],
          [0.13, 0.067, 0.067, 0.024, s * 0.088],
          [0.29, 0.045, 0.045, 0.09, s * 0.14],
          [boss ? 0.61 : 0.42, 0, 0, 0.18, s * 0.105],
        ]),
        trim,
        s * 0.18,
        0.29,
      );
  }
  if (boss)
    for (let j = -2; j <= 2; j++)
      part(
        head,
        finial,
        brass,
        0.088 * j,
        0.27,
        -0.156,
        0.069,
        0.54 - 0.08 * Math.abs(j),
        0.078,
        -j * 0.16,
      );
  if (!foe) {
    part(head, moulding, trim, 0, 0.46, 0, 0.072, 0.09, 0.073);
    for (let j = -2; j <= 2; j++)
      part(
        head,
        pipe(
          [
            [0, 0.49, 0],
            [0, 0.606, 0.082],
            [j * 0.019, 0.578, 0.243],
            [j * 0.023, 0.43, 0.35],
            [j * 0.025, 0.23 + j * 0.04, 0.373],
          ],
          0.041,
        ),
        j % 2 ? flame : material("silk", 0x992338),
      );
  }
  for (let i = 0; i < 3; i++)
    part(
      body,
      moulding,
      foe ? mail : flame,
      0,
      0.682 + i * 0.052,
      0,
      0.337 - 0.018 * i,
      0.104,
      0.315 - 0.02 * i,
      0.09 * sin(i),
    );
  const capeGeo = grid(28, 20, (u, v) => [
    (u - 0.5) * (0.97 - v * 0.37),
    -(1 - v) * (1.32 - 0.09 * cos(u * PI * 4)),
    0.05 * cos(32 * u) + 0.1 * sin(u * PI),
  ]);
  const cape = part(body, capeGeo, silk, 0, 0.713, 0.207);
  cape.rest = capeGeo.attributes.position.array.slice();
  const sword = group(arms[1].elbow, 0, -0.31);
  part(
    sword,
    loft([
      [-0.22, 0.041],
      [0.25, 0.042],
    ]),
    leather,
  );
  part(sword, jewel, trim, 0, -0.22, 0, 0.064, 0.098, 0.064);
  part(
    sword,
    pipe(
      [
        [-0.272, 0.332, 0],
        [-0.132, 0.235, 0],
        [0, 0.221, 0],
        [0.132, 0.235, 0],
        [0.272, 0.332, 0],
      ],
      0.034,
    ),
    trim,
  );
  part(
    sword,
    loft(
      [
        [0.242, 0.07, 0.035],
        [0.366, 0.115, 0.041],
        [0.477, 0.082, 0.028],
        [1.386, 0.053, 0.02],
        [1.63, 0],
      ],
      4,
    ),
    material("steel", foe ? 0xb185ac : 0xe9f4ff),
  );
  for (let s of [-1, 1])
    part(sword, jewel, glow, 0, 0.874, s * 0.035, 0.016, 0.504, 0.008);
  part(sword, jewel, glow, 0, 0.236, 0, 0.077, 0.114, 0.066);
  return Object.assign(m, {
    contact,
    body,
    legs,
    arms,
    head,
    cape,
    sword,
    pace: 0,
    prevT: 0,
  });
}
function pose(m, walk, hit, t) {
  let dt = clamp(t - m.prevT, 0, 0.1);
  m.prevT = t;
  m.pace += (walk - m.pace) * (1 - Math.exp(-dt * 15));
  let { x, z } = m.position;
  m.contact.quaternion
    .copy(m.quaternion)
    .invert()
    .multiply(
      new T.Quaternion().setFromUnitVectors(
        vec(0, 1, 0),
        vec(
          height(x - 0.25, z) - height(x + 0.25, z),
          0.5,
          height(x, z - 0.25) - height(x, z + 0.25),
        ).normalize(),
      ),
    );
  let swing = sin(t * 11) * m.pace;
  for (let i = 0; i < 2; i++) {
    let leg = m.legs[i],
      arm = m.arms[i],
      step = i ? swing : -swing;
    leg.thigh.rotation.x = 0.72 * step + 0.116 * m.pace;
    leg.knee.rotation.x = -0.84 * Math.max(0, -step);
    arm.arm.rotation.x = -step * 0.38 + (i ? hit * 0.92 : 0.09);
    arm.arm.rotation.z = (i ? 1 : -1) * 0.127;
    arm.elbow.rotation.x = 0.4 + (i ? hit * 0.61 : 0.1);
  }
  m.body.position.y = 0.85 + Math.abs(swing) * 0.064 + 0.014 * sin(t * 3);
  m.body.rotation.y = -hit * 1.4 + swing * 0.1;
  m.head.rotation.set(
    0.036 * cos(3 * t),
    hit * 0.52 + 0.077 * sin(t * 1.1),
    0.03 * sin(t * 2),
  );
  m.sword.rotation.set(-0.73 - hit * 2.58, 0, -0.84 - hit * 0.71);
  const attr = m.cape.geometry.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    let x = m.cape.rest[i * 3],
      y = m.cape.rest[i * 3 + 1],
      z = m.cape.rest[i * 3 + 2],
      v = -y / 1.36;
    attr.setXYZ(
      i,
      x + 0.078 * v * sin(t * 3 + v * 4),
      y + v * m.pace * 0.13,
      z + v * (0.31 + 0.48 * m.pace + 0.097 * sin(v * 6 - t * 4 + x * 5)),
    );
  }
  attr.needsUpdate = true;
  m.cape.geometry.computeVertexNormals();
}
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
  let m = knight(true, boss, i < 4 ? i : i < 8 ? 1 : 2),
    max = boss
      ? balance.surfaceBossHP[Math.floor(i / 4)]
      : 58 + (i % 4) * 11 + Math.floor(i / 4) * 19;
  m.scale.setScalar(boss ? 1.72 : 1);
  if (i >= 4 && boss)
    for (let j = 0; j < 7; j++) {
      const a = (j * PI) / 3.5;
      part(
        m.body,
        jewel,
        material("light", i < 8 ? 0x61edff : 0xff4a0e),
        0.78 * sin(a),
        0.92 + 0.68 * cos(a),
        0.42,
        0.07,
        0.18,
        0.08,
        -a,
      );
    }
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
    cd: boss ? 0.35 : 0.15 + (id % 3) * 0.28,
    wind: 0,
    hit: 0,
    stun: 0,
  });
}
sites.forEach(({ x, z }, i) => {
  let m = group(scene, x, height(x, z) + 2, z);
  shape(
    m,
    "gem",
    i < 4 ? light : i < 8 ? "#69dfff" : "#ff5314",
    0,
    0,
    0,
    0.33,
    0.74,
    0.33,
  );
  shape(m, "ring", "#ffcd42", 0, 0, 0, 0.94);
  aura(m, 4, i < 4 ? 0xffac24 : i < 8 ? 0x58d9ff : 0xff3f11);
  runes.push(m);
  if (i % 4 === 3) spawnGuard(x, z + 3, i, true);
  else {
    spawnGuard(x - 1.28, z + 2.5, i);
    spawnGuard(x + 1.34, z + 1.4, i);
    if (i % 4) spawnGuard(x, z - 1.6, i);
  }
});
for (let j = 0; j < roads.length; j++) {
  if (j >= 6 && ![7, 8, 10, 15, 16, 18].includes(j)) continue;
  let [a, b] = roads[j],
    x = (a.x + b.x) * 0.5 + 2.25,
    z = (a.z + b.z) * 0.5,
    m = group(scene, x, height(x, z), z);
  treasure(m);
  aura(m, 1.55, 0xffb735, 0.62);
  m.visible = !S.loot.includes(j);
  chests.push({ x, z, m, j });
}
const spells = [];
// Mira has a hood, a staff and a distinct silhouette from the sentinels.
const healer = group(scene, mira.x, height(mira.x, mira.z), mira.z);
const cloak = material("silk", 0x177c6a),
  tunic = material("silk", 0xf1deaf);
part(
  healer,
  loft([
    [0, 0.47, 0.39],
    [0.16, 0.43, 0.36],
    [0.62, 0.32, 0.28],
    [1.02, 0.24, 0.23],
    [1.38, 0.356, 0.241],
    [1.55, 0.2, 0.17],
    [1.57, 0],
  ]),
  cloak,
);
part(healer, moulding, brass, 0, 1.03, 0, 0.272, 0.073, 0.245);
part(healer, moulding, brass, 0, 0.11, 0, 0.465, 0.047, 0.383);
part(healer, sphere, cloak, 0, 1.72, -0.07, 0.316, 0.442, 0.29);
part(
  healer,
  sphere,
  material("silk", 0x572f37),
  0,
  1.73,
  0.108,
  0.25,
  0.273,
  0.14,
);
part(
  healer,
  sphere,
  material("stone", 0xe0a579),
  0,
  1.73,
  0.167,
  0.196,
  0.233,
  0.137,
);
for (let s of [-1, 1]) {
  part(healer, sphere, iron, s * 0.082, 1.748, 0.294, 0.024, 0.034, 0.021);
  part(healer, sphere, tunic, s * 0.315, 1.26, 0, 0.123, 0.296, 0.143, s * 0.3);
  part(healer, sphere, leather, s * 0.405, 1.06, 0.1, 0.09, 0.1, 0.12);
  part(
    healer,
    pipe(
      [
        [s * 0.24, 1.45, 0.12],
        [s * 0.14, 1.36, 0.226],
        [0, 1.23, 0.237],
      ],
      0.022,
    ),
    brass,
  );
}
part(
  healer,
  jewel,
  material("light", 0x39ffad),
  0,
  1.27,
  0.241,
  0.052,
  0.104,
  0.05,
);
part(
  healer,
  pipe(
    [
      [0.43, 0, 0.13],
      [0.42, 1, 0.13],
      [0.48, 1.86, 0.13],
    ],
    0.04,
  ),
  leather,
);
part(healer, hoop, brass, 0.48, 1.89, 0.13, 0.153);
part(
  healer,
  jewel,
  material("light", 0x61ffaa),
  0.48,
  1.89,
  0.13,
  0.059,
  0.113,
  0.058,
);
aura(healer, 1.24, 0x4cffa8, 2.27);
const flag = shape(healer, "gem", "#7dffcf", 0, 2.49, 0, 0.095, 0.18, 0.095);
const pickups = plants.map((p) => {
  let m = group(scene, p.x, height(p.x, p.z) + 0.74, p.z);
  for (let s of [-1, 0, 1])
    shape(m, "gem", "#58ff9d", s * 0.18, 0, 0, 0.15, 0.42, 0.15, -s * 0.56);
  aura(m, 2, 0x44ff99);
  return m;
});
const circles = sites.map((p, i) => {
  if (i < 4 || i % 4 === 3) return null;
  let m = shape(
    scene,
    "ring",
    i < 8 ? "#6deaff" : "#ff5018",
    p.x,
    height(p.x, p.z) + 0.32,
    p.z,
    i < 8 ? 4 : 6,
  );
  m.rotation.x = PI / 2;
  return m;
});
let spellClock = 2.5;
function volley(e, a) {
  spellClock = e.hp < e.max / 2 ? 2.45 : 3.5;
  const pattern = e.expedition ? frontierVolley(e) : null;
  for (let offset of pattern ||
    (e.site === 7
      ? [-0.86, -0.43, 0, 0.43, 0.86]
      : e.site === 11
        ? Array.from({ length: 12 }, (_, j) => (j * PI) / 6)
        : [-0.43, 0, 0.43])) {
    let m = group();
    shape(
      m,
      "gem",
      e.expedition
        ? (reaches[e.i] || lastStar).tint
        : e.site === 7
          ? "#72dfff"
          : "#ff8844",
      0,
      0,
      0,
      0.32,
    );
    aura(
      m,
      2.6,
      e.expedition
        ? (reaches[e.i] || lastStar).tint
        : e.site === 7
          ? 0x59bfff
          : 0xff2618,
    );
    spells.push({
      owner: e,
      m,
      x: e.x,
      z: e.z,
      u: sin(a + offset) * (e.speed || 6),
      v: cos(a + offset) * (e.speed || 6),
      life: 2.8,
    });
  }
  sound(246, 0.4, 60);
}
function wound(amount) {
  if (inv > 0 || !S.hp || dialog.open) return;
  effects.scatter(S.dungeonPosition ?? S, 16, 1, 0xff6722);
  inv = 0.53;
  S.hp = Math.max(0, S.hp - amount);
  sound(110, 0.24, 22);
  if (!profile.calm)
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
    if (contact && b.owner.hp)
      wound(balance.surfaceSpellHit[Math.floor(b.owner.site / 4)]);
    if (contact || b.life <= 0 || !b.owner.hp) {
      scene.remove(b.m);
      spells.splice(i, 1);
    }
  }
}

function burst(a, color, r) {
  effects.burst(a, color, r);
}
const icons = [
  '<path fill="#daeefa" d="M12 26L32 4L39 2L37 11L17 31Z"/><path fill="#7493b5" d="M15 29L38 4L37 11L17 31Z"/><path stroke="#ffcb66" stroke-width="4" d="M7 23L20 36M14 29L4 39"/>',
  '<path fill="#9bfaff" d="M23 1L26 15L39 9L31 21L42 25L28 27L29 40L20 30L11 40L14 27L1 24L14 19L8 7L20 15Z"/><circle cx="22" cy="23" r="6" fill="white"/>',
  '<path fill="#ffe08e" d="M9 6L26 21L9 36L15 21ZM22 6L40 21L22 36L28 21Z"/>',
  '<path fill="#ffd2ae" d="M15 5H27V14A14 14 0 1 1 15 14Z"/><circle fill="#e82443" cx="21" cy="26" r="12"/><path fill="white" d="M19 18H23V24H29V28H23V34H19V28H13V24H19Z"/><path stroke="#ae6338" stroke-width="5" d="M14 5H28"/>',
];
const svg = (d) => '<svg viewBox="0 0 42 42">' + d + "</svg>";
$("#options [data-k=i]").innerHTML = svg(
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
  duration = balance.cooldowns;
const maxHP = () =>
    100 +
    (S.starGift === "life" ? 35 : 0) +
    30 * S.vigor +
    (S.delivered ? 25 : 0) +
    (dungeon?.bonusHP() || 0),
  level = () => 1 + S.power + S.magic + S.vigor;
function cleared(i) {
  return (
    (i < 4 || i % 4 === 3 || S.charges[i] >= (i < 8 ? 8 : 2)) &&
    enemies.every((e) => e.site !== i || !e.hp)
  );
}
function seals(n = 0) {
  return [0, 1, 2].filter((i) => cleared(i + n * 4)).length;
}
const ranks = () => seals() + seals(1) + seals(2);
function finished(n) {
  if (n >= 5) return n === 11 ? !!S.starGift : S.voyages[n - 5] === 4;
  return n === 4
    ? S.bells.length === 3
    : n === 3
      ? S.delivered
      : cleared(bossSite(n));
}
function objective() {
  const n = S.track;
  if (finished(n)) return null;
  if (n >= 5) return voyages.goal(n - 5);
  const choices =
    n === 4
      ? bells.filter((b) => !S.bells.includes(b.n))
      : n === 3
        ? S.herbs.length === 5
          ? [mira]
          : plants.filter((p, i) => !S.herbs.includes(i))
        : sites.filter(
            (p, i) =>
              Math.floor(i / 4) === n &&
              !cleared(i) &&
              (i % 4 !== 3 || seals(n) === 3),
          );
  return choices.sort((a, b) => dist(a, S) - dist(b, S))[0];
}
function progress(n) {
  if (finished(n)) return "Concluída";
  if (n >= 5) return voyages.hint(n - 5);
  if (n === 4) return "Toque os sinos • " + S.bells.length + "/3";
  if (n === 3)
    return S.herbs.length === 5
      ? "Volte a Mira"
      : "Ervas • " + S.herbs.length + "/5";
  return seals(n) === 3
    ? "Derrote " + (n === 1 ? "a " : "o ") + chapters[n].boss
    : chapters[n].goal + " • " + seals(n) + "/3";
}
function trackQuest(n) {
  S.pin = null;
  dungeon.clearTarget();
  S.track = n;
  pilgrimage.guide();
  persist();
  notice(chapters[n].title + " • " + progress(n));
}
function journal() {
  panel(
    "Diário de aventuras",
    "A névoa cortou as estradas. Liberte as três fortalezas para reunir a coroa. Nas fronteiras, cada povo guarda uma estrela que enfraquece o Eclipse. Siga as seis até o Observatório.",
    [
      ["Atlas de Eldora", atlas],
      ...chapters.map((c, n) => [
        (finished(n) ? "✓ " : n === S.track ? "◆ " : "") +
          c.title +
          " • " +
          progress(n),
        () => {
          panel(
            c.title,
            "<em>" +
              c.region +
              "</em><p>" +
              c.desc +
              "</p>" +
              progress(n) +
              missionNote(n),
            [
              ...(finished(n)
                ? []
                : [["Acompanhar missão", () => trackQuest(n)]]),
              ["Voltar ao diário", journal],
              ["Retomar jogo"],
            ],
          );
        },
      ]),
      ["Masmorras", () => dungeon.journalPanel()],
      ["Voltar ao jogo"],
    ],
  );
}
function campMenu(travel = -1) {
  if (
    enemies
      .concat(voyages.active())
      .some(
        (e) =>
          e.hp &&
          (e.expedition || !e.boss || seals(Math.floor(e.site / 4)) === 3) &&
          dist(e, S) < 13,
      )
  ) {
    notice("Afaste-se dos inimigos para viajar");
    return;
  }
  function visit(n) {
    S.pin = null;
    dungeon.clearTarget();
    Object.assign(S, bases[n], { hp: maxHP(), mp: 100, checkpoint: n });
    yaw = 0;
    inv = 2;
    dash = hit = 0;
    persist();
    notice("Descanso • " + campName(n));
    cinema.rest(atmosphere.hearths[n], campName(n), S.hour, S.hour);
  }
  if (Number.isInteger(travel) && S.camps.includes(travel))
    return visit(travel);
  panel(
    "Fogueiras",
    "Visite as fogueiras para liberar a viagem rápida. Descansar recupera vida e energia.",
    [
      ...S.camps.map((n) => [
        campName(n),
        () => {
          visit(n);
        },
      ]),
      ["Voltar", menu],
    ],
  );
}
function followNext() {
  if (finished(S.track)) {
    let n = chapters.findIndex((_, i) => !finished(i));
    if (n >= 0) S.track = n;
  }
  persist();
}
function completeSite(i) {
  S.pots++;
  soundtrack?.chime();
  persist();
  if (i % 4 !== 3) {
    if (S.track === Math.floor(i / 4) && !S.pin && !dungeon.selected()) {
      pilgrimage.guide();
      notice(siteNames[i] + " ✓  →  " + placeTitle(objective()));
    }
    advance();
    return;
  }
  const n = Math.floor(i / 4),
    c = chapters[n];
  cinema.queue(sites[i], c.title, c.end, n + 6);
  followNext();
  const ending = [0, 1, 2].every(finished);
  panel(
    ending ? "A coroa de Eldora" : n === 0 ? "Eldora renasce" : c.title,
    c.end +
      (ending
        ? "<p>As três fortalezas estão livres. Os povos da serra, do vale e das cinzas entregam a você a coroa do reino.</p>"
        : "") +
      "<p>Nível " +
      level() +
      " • " +
      [0, 1, 2].filter(finished).length +
      "/3 fortalezas • " +
      S.loot.length +
      "/12 baús</p>",
    [
      ["Continuar explorando"],
      ["Diário de aventuras", journal],
      ["Menu principal", leave],
    ],
  );
}
function advance() {
  if (level() <= ranks())
    panel(
      "Nível " + (level() + 1),
      "Escolha uma bênção permanente.",
      [
        ["Lâmina • +" + balance.bladeRank + " de dano", "power"],
        ["Vigor • +30 de vida", "vigor"],
        ["Arcano • +" + balance.arcaneRank + " de magia", "magic"],
      ].map(([l, k]) => [
        l,
        () => {
          const oldMax = maxHP();
          S[k]++;
          S.hp = Math.min(
            maxHP(),
            S.hp + maxHP() - oldMax + Math.round(maxHP() * 0.35),
          );
          S.mp = Math.min(100, S.mp + 40);
          persist();
          advance();
        },
      ]),
    );
}
let hazard = null,
  ashClock = 2;
function worldTick(dt) {
  const region = placeName();
  if (region !== lastArea) {
    lastArea = region;
    notice(region);
  }
  flag.visible = !S.delivered;
  flag.position.y = 2.49 + sin(time * 3) * 0.087;
  healer.rotation.y = atan2(S.x - mira.x, S.z - mira.z);
  if (!S.delivered && S.met && dist(S, mira) < 2.6 && S.herbs.length < 5)
    notice("Mira • Ervas " + S.herbs.length + "/5");
  if (dialog.open) return;
  for (let [i, b] of bases.entries()) {
    if (dist(b, S) < 6 && S.checkpoint !== i) {
      S.checkpoint = i;
      if (!S.camps.includes(i)) S.camps.push(i);
      S.hp = maxHP();
      S.mp = 100;
      persist();
      sound(410, 0.44, 810);
      notice("Fogueira • " + campName(i));
    }
  }
  pickups.forEach((m, i) => {
    m.visible = !S.herbs.includes(i);
    m.rotation.y = time;
    if (m.visible && dist(S, plants[i]) < 1.9) {
      m.visible = false;
      S.herbs.push(i);
      sound(620, 0.3, 1000);
      persist();
      notice(
        S.herbs.length === 5
          ? "Leve as ervas a Mira"
          : "Erva de Mira • " + S.herbs.length + "/5",
      );
    }
  });
  if (!S.delivered && dist(S, mira) < 2.6) {
    if (S.herbs.length === 5) {
      S.delivered = true;
      S.hp = maxHP();
      followNext();
      panel(
        "A cura de Mira",
        "“Com estas ervas, o inverno não levará mais ninguém.”<p>Mira lhe oferece uma infusão. Sua vida máxima aumentou em 25.</p>",
        [["Continuar"], ["Diário", journal]],
      );
      return;
    }
    if (!S.met) {
      S.met = true;
      persist();
      panel(
        "Mira, a curandeira",
        "“Preciso de cinco ervas luminosas para cuidar dos feridos. Você pode encontrá-las nas estradas.”",
        [["Seguir A cura de Mira", () => trackQuest(3)], ["Mais tarde"]],
      );
      return;
    }
  }
  for (let i = 4; i < 11; i++) {
    let ring = circles[i];
    if (!ring) continue;
    let goal = i < 8 ? 8 : 2;
    ring.visible = S.charges[i] < goal;
    if (!ring.visible || dist(S, sites[i]) > (i < 8 ? 4 : 6)) continue;
    if (i < 8) {
      S.charges[i] = Math.min(8, S.charges[i] + dt);
      if (S.charges[i] >= 8) {
        burst(sites[i], "#96feff", 4);
        sound(600, 0.5, 890);
        if (cleared(i)) completeSite(i);
        else {
          notice("Farol aceso • Derrote a guarda");
          persist();
        }
      } else
        notice("Acendendo farol • " + Math.floor(S.charges[i] * 12.5) + "%");
    } else {
      notice("Pulso arcano na forja • " + S.charges[i] + "/2");
      ashClock -= dt;
      if (ashClock <= 0 && !hazard) {
        ashClock = 2.6;
        const m = shape(
          scene,
          "ring",
          "#ff280d",
          S.x,
          height(S.x, S.z) + 0.19,
          S.z,
          2.35,
        );
        m.rotation.x = PI / 2;
        hazard = { x: S.x, z: S.z, m, life: 1.25 };
      }
    }
  }
  if (hazard && (hazard.life -= dt) <= 0) {
    scene.remove(hazard.m);
    burst(hazard, "#ff6100", 2.35);
    if (dist(S, hazard) < 2.35) wound(18);
    hazard = null;
  }
}
function pulseForge() {
  for (let i = 8; i <= 10; i++)
    if (dist(S, sites[i]) <= 6 && S.charges[i] < 2) {
      S.charges[i]++;
      persist();
      burst(sites[i], "#ffc249", 3);
      if (cleared(i)) completeSite(i);
      else if (S.charges[i] === 2) notice("Forja destruída • Derrote a guarda");
    }
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(S));
    return true;
  } catch {
    notice("Salvamento indisponível neste navegador");
  }
}
function notice(s) {
  $("#notice").textContent = s;
  msg = 2.6;
}
let soundtrack;
function sound(freq, len = 0.16, end = freq * 0.55) {
  if (!S.muted) soundtrack?.tone(freq, len, end);
}
function wake() {
  if (!audio && window.AudioContext) {
    audio = window.eldoraContext || new AudioContext();
    soundtrack = createSoundscape(audio);
  }
  if (audio?.state === "suspended") audio.resume();
}
function panel(title, body, buttons) {
  drag = null;
  $("#stick i").style.transform = "";
  held.clear();
  attackPointers.clear();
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
  dialog.scrollTop = 0;
  soundtrack?.volume();
}
function leave() {
  if (persist()) location.reload();
  else
    panel(
      "Falha ao salvar",
      "O navegador não permitiu salvar. Se sair agora, você poderá perder o progresso.",
      [["Continuar"], ["Sair sem salvar", () => location.reload()]],
    );
}
function menu() {
  if (dungeon?.active()) return dungeon.pause();
  panel(placeName(), chapters[S.track].title + " • " + progress(S.track), [
    ["Continuar"],
    ["Diário de aventuras", journal],
    ["Fogueiras • Viagem rápida", campMenu],
    ["Imersão", immersionOptions],
    ["Controles", () => panel("Controles", controlsText, [["Voltar", menu]])],
    [
      "Som " + (S.muted ? "desligado" : "ligado"),
      () => {
        profile.muted = S.muted = !S.muted;
        storeSettings();
        persist();
        menu();
      },
    ],
    ["Salvar e voltar ao menu", leave],
  ]);
}
function immersionOptions() {
  panel(
    "Imersão",
    "G chama a trilha. T interage com sinos, Mira e fogueiras. H alterna a interface.",
    [
      [
        "Música • " + (profile.music === false ? "desligada" : "ligada"),
        () => {
          profile.music = profile.music === false;
          storeSettings();
          soundtrack?.volume();
          immersionOptions();
        },
      ],
      [
        "Clarões • " + (profile.calm ? "desligados" : "ligados"),
        () => {
          profile.calm = !profile.calm;
          storeSettings();
          immersionOptions();
        },
      ],
      [
        "Interface • " + (profile.minimal ? "discreta" : "completa"),
        () => {
          action("h");
          immersionOptions();
        },
      ],
      ["Voltar", menu],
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
      dungeon.sword() +
      " de dano<br>Pulso arcano • " +
      dungeon.magic() +
      " de dano<br>Vitalidade • " +
      maxHP() +
      " de vida<br>Poções • " +
      S.pots +
      " (" +
      potionHeal() +
      " de cura)<br>Baús encontrados • " +
      S.loot.length +
      "/12</p>Encontros • " +
      S.tales.filter(Boolean).length +
      "/6<p>Expedições • " +
      S.voyages.filter((v) => v === 4).length +
      "/6　 Tesouros • " +
      S.caches.length +
      "/6</p>" +
      (S.starGift
        ? "<p>Estrela • " +
          (S.starGift === "life" ? "+35 de vida" : "+10 de espada") +
          "</p>"
        : ""),
    [["Voltar"], ["Usar poção", () => action("f")]],
  );
}
function fallen() {
  panel("Você caiu", "Suas conquistas e itens continuam com você.", [
    [
      "Voltar à fogueira",
      () => {
        if (dungeon?.active()) {
          dungeon.returnSurface(true);
          advance();
          return;
        }
        Object.assign(S, bases[S.checkpoint], {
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
  if (cinema.shot?.rest) {
    if (k === "escape") cinema.stop();
    return;
  }
  if (cinema.playing) return cinema.stop();
  if (dungeon?.active()) return dungeon.actionKey(k);
  if (k === "escape") return menu();
  if (k === "g") return pilgrimage.guide();
  if (k === "t") {
    const extra = locals.offer() || tales.offer();
    if (extra && !atmosphere.state.battle) return extra[1]();
    if (!voyages.interact() && !dungeon.interact()) pilgrimage.interact();
    return;
  }
  if (k === "h") {
    profile.minimal = !profile.minimal;
    storeSettings();
    $("#hud").classList.toggle("minimal", profile.minimal);
    return;
  }
  if (k === "l") return journal();
  if (k === "i") return inventory();
  if (k === "m") return atlas();
  let i = ["j", "q", " ", "f"].indexOf(k);
  if (i < 0 || timers[i] > 0) return;
  if (i === 3) {
    if (!S.pots || S.hp >= maxHP())
      return notice(S.pots ? "Vida cheia" : "Procure poções nos baús");
    S.pots--;
    S.hp = Math.min(maxHP(), S.hp + potionHeal());
    sound(420, 0.4, 820);
    burst(S, "#64ff99", 2);
    persist();
  } else if (i === 2) {
    if (S.mp < balance.evadeCost) return notice("Energia insuficiente");
    S.mp -= balance.evadeCost;
    dash = 0.2;
    inv = 0.36;
    evadeDirection();
    sound(160);
    burst(S, "#ffd872", 1.6);
  } else {
    if (i && S.mp < balance.arcaneCost) return notice("Energia insuficiente");
    if (i) {
      S.mp -= balance.arcaneCost;
      pulseForge();
      voyages.pulse();
    }
    hit = 0.32;
    if (i) sound(690, 0.36, 48);
    else soundtrack?.slash();
    burst(S, i ? "#66ffff" : "#fff5bc", i ? 6 : 2.8);
    let victims = enemies
      .concat(voyages.active())
      .filter(
        (e) =>
          e.hp &&
          (e.expedition || !e.boss || seals(Math.floor(e.site / 4)) === 3) &&
          dist(e, S) < (i ? 6 : 2.85) + (e.boss ? 0.7 : 0),
      )
      .sort((a, b) => dist(a, S) - dist(b, S));
    if (victims.length)
      player.rotation.y = atan2(S.x - victims[0].x, S.z - victims[0].z);
    if (victims.length) soundtrack?.impact(victims[0], i);
    for (let [order, e] of victims.entries()) {
      e.hp = Math.max(0, e.hp - hitDamage(i, order));
      e.stun = i ? (e.boss ? 0.45 : 0.75) : 0.1;
      if (i && !e.boss) {
        e.wind = 0;
        e.cd = Math.max(e.cd, 0.35);
      }
      burst(e, "#ff6853", 1.05);
      if (!e.hp) {
        if (e.expedition) {
          voyages.won(e);
          continue;
        }
        S.kills.push(e.id);
        e.m.visible = false;
        S.mp = Math.min(100, S.mp + 12);
        sound(380, 0.3, 780);
        if (cleared(e.site)) {
          completeSite(e.site);
        } else {
          notice(
            e.site >= 4 && enemies.every((a) => a.site !== e.site || !a.hp)
              ? e.site < 8
                ? "Fique no círculo azul"
                : "Use Q junto à forja"
              : "Guardião derrotado",
          );
          persist();
        }
      }
    }
  }
  timers[i] = duration[i];
}
dialog.oncancel = (e) => {
  e.preventDefault();
  if (S.hp && level() > ranks()) dialog.close();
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
  attackPointers.clear();
  stickX = stickY = 0;
  persist();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !dialog.open) {
    if (cinema.shot?.rest) cinema.stop();
    menu();
  }
});
onpagehide = persist;
onwheel = (e) => {
  if (!dialog.open && !cinema.shot?.rest) zoom = clamp(zoom + e.deltaY * 0.005, 6, 12);
};
let drag;
const attackPointers = new Set();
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
  if (dialog.open || cinema.shot?.rest) return;
  let btn = e.target.closest("button,#quest");
  if (btn) {
    let k = btn.id === "map" ? "m" : btn.dataset.k;
    if (k === "j") {
      attackPointers.add(e.pointerId);
      held.add("tap");
      btn.setPointerCapture?.(e.pointerId);
    }
    action(k);
  } else if (stick.contains(e.target)) {
    stick.setPointerCapture(e.pointerId);
    moveStick(e);
  } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY, amount: 0 };
};
onpointermove = (e) => {
  if (cinema.shot?.rest) return;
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
  if (cinema.shot?.rest) return;
  if (stick.hasPointerCapture(e.pointerId)) {
    stickX = stickY = 0;
    $("#stick i").style.transform = "";
  } else if (drag?.id === e.pointerId) {
    if (drag.amount < 7) action("j");
    drag = null;
  }
  if (attackPointers.delete(e.pointerId) && !attackPointers.size)
    held.delete("tap");
};
const pressed = (...keys) => +keys.some((k) => held.has(k));
function update(dt) {
  if (dungeon?.active()) return dungeon.update(dt);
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
  const oldX = S.x,
    oldZ = S.z;
  S.x += u;
  S.z += v;
  for (let o of obstacles) {
    let d = dist(o, S);
    if (d < o.r && d > 0) {
      S.x += (S.x - o.x) * (o.r / d - 1);
      S.z += (S.z - o.z) * (o.r / d - 1);
    }
  }
  // The wooden gate is cosmetic when open, physically solid while closed.
  if (S.voyages[4] === 0) {
    const p = frontier.lands[4].stops[0], z = p.z - 2.3, w = 2.15 + 0.38, d = 0.16 + 0.38;
    const from = oldZ - z, to = S.z - z;
    if (Math.abs(from) < d || Math.abs(to) < d || from * to < 0) {
      const f = from === to ? 1 : clamp(from / (from - to));
      const crossingX = oldX + (S.x - oldX) * f;
      if (Math.abs(crossingX - p.x) < w && (Math.abs(to) < d || from * to <= 0))
        S.z = z + (from < 0 ? -d : d);
    }
  }
  S.x = clamp(S.x, -116, 116);
  S.z = clamp(S.z, -192, 192);
  Object.assign(player.position, { x: S.x, y: height(S.x, S.z), z: S.z });
  pose(player, Math.min(1, l), sin(PI * clamp(hit / 0.32)), time);
  player.body.rotation.x = dash > 0 ? -0.46 : 0;
  S.mp = Math.min(100, S.mp + dt * (S.bells.length === 3 ? 13 : 9));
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
      S.pots++;
      notice("Baú aberto • +1 poção e +1 de dano");
      sound(550, 0.34, 900);
      persist();
    }
  worldTick(dt);
  voyages.tick(dt);
  refreshLandmarks();
  tales.tick(dt);
  locals.tick(dt);
  if (S.pin && dist(S.pin, S) < 2.2) {
    S.pin = null;
    persist();
    notice("Destino alcançado");
  }
  let nearest = null;
  for (let e of enemies.concat(voyages.active())) {
    e.m.visible =
      !!e.hp &&
      (e.expedition || !e.boss || seals(Math.floor(e.site / 4)) === 3);
    if (!e.m.visible) continue;
    if (dist(S, e) > 53) {
      e.m.visible = false;
      continue;
    }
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
          e.cd = e.boss ? 0.78 : 1.32;
          burst(e, "#ff3434", reach);
          if (d < reach)
            wound(
              e.boss
                ? balance.surfaceBossHit[Math.floor(e.site / 4)]
                : 10 + (e.site % 4) * 2 + Math.floor(e.site / 4) * 4,
            );
        }
      } else if (e.stun <= 0) {
        if (d > reach * 0.77) {
          let step = dt * (e.boss ? 3.55 : 2.25);
          e.x += sin(a) * step;
          e.z += cos(a) * step;
          walk = 1;
        } else if (e.cd <= 0) e.wind = e.boss ? 0.86 : 0.66;
      }
    }
    e.ring.visible = e.wind > 0;
    e.ring.scale.setScalar(reach / e.m.scale.x);
    e.m.position.set(e.x, height(e.x, e.z) + Math.max(0, e.stun) * 0.5, e.z);
    pose(e.m, walk, e.wind > 0 ? -0.57 : sin(clamp(e.hit / 0.35) * PI), time);
  }
  fly(dt);
  $("#target").innerHTML = nearest
    ? (nearest.expedition
        ? nearest.name
        : nearest.boss
          ? chapters[Math.floor(nearest.site / 4)].boss
          : ["Guardião do selo", "Sentinela glacial", "Guarda da forja"][
              Math.floor(nearest.site / 4)
            ]) +
      '<i style="width:' +
      (100 * nearest.hp) / nearest.max +
      '%"></i>'
    : sites.some(
          (p, i) =>
            i % 4 === 3 && seals(Math.floor(i / 4)) < 3 && dist(S, p) < 12,
        )
      ? "Fortaleza selada"
      : "";
  runes.forEach((m, i) => {
    m.visible = i < 4 && !cleared(i);
    m.rotation.y = time * 1.3;
    m.position.y = height(sites[i].x, sites[i].z) + 2 + 0.25 * sin(time * 2);
  });
  effects.tick(dt, S.x - oldX, S.z - oldZ);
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
  const state = atmosphere.tick(dt, !!nearest);
  pilgrimage.tick(dt, state);
  dungeon.surfaceHint();
  voyages.prompt(!!nearest);
  const offer = locals.offer() || tales.offer();
  if (offer && !nearest) {
    $("#interact").hidden = false;
    $("#interact").textContent = offer[0] + " • T";
  }
  soundtrack?.tick(dt, state);
  $("#hud").classList.toggle("fighting", !!nearest);
}
const mapLayer = document.createElement("canvas");
mapLayer.width = 1500;
mapLayer.height = 2400;
let pen = mapLayer.getContext("2d");
pen.translate(750, 1200);
pen.scale(6, 6);
pen.fillStyle = "#28506b";
pen.fillRect(-125, -200, 250, 400);
for (const l of frontier.lands) {
  pen.fillStyle = "#" + l.theme.ground.toString(16).padStart(6, "0");
  pen.fillRect(l.x - 38, l.sign < 0 ? -192 : 48, 76, 144);
}
for (let n of [0, 1, 2]) {
  pen.fillStyle = ["#577542", "#94bad1", "#8f5041"][n];
  pen.fillRect([-45, -118, 45][n], -48, n ? 73 : 90, 96);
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
  if (dungeon?.active()) return dungeon.map(canvas);
  let ctx = canvas.getContext("2d"),
    r = canvas.width / 2,
    s = r / (full ? 125 : 32);
  ctx.save();
  ctx.fillStyle = "#265970";
  ctx.fillRect(0, 0, r * 2, r * 2);
  ctx.translate(r, canvas.height / 2);
  ctx.scale(s, s);
  if (!full) ctx.translate(-S.x, -S.z);
  ctx.drawImage(mapLayer, -125, -200, 250, 400);
  drawRoute(ctx, pilgrimage.route(), s);
  voyages.map(ctx, icon, full);
  for (const p of locals.places()) icon(p, "#94ffdc", 1.45, PI / 4);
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
  dungeon?.surfaceMapIcon(ctx, icon);
  chests.forEach((c) => {
    if (c.m.visible) icon(c, "#e79849", 0.86, 0);
  });
  sites.forEach((p, i) =>
    icon(
      p,
      cleared(i) ? "#5ae9bf" : i % 4 === 3 ? "#fc4743" : "#ffdd5c",
      1.72,
      PI / 4,
    ),
  );
  bases.forEach((p, i) =>
    icon(p, S.camps.includes(i) ? "#65dfff" : "#4054bc", 1.75, 0),
  );
  plants.forEach((p, i) => {
    if (!S.herbs.includes(i)) icon(p, "#46ff87", 1.32, PI / 4);
  });
  if (!S.delivered) icon(mira, "#48ffba", 1.38, 0);
  for (const p of tales.places()) icon(p, "#56ffb9", 1.23, PI / 4);
  let focus = destination();
  if (focus) {
    ctx.beginPath();
    ctx.arc(focus.x, focus.z, 3.28, 0, 2 * PI);
    ctx.strokeStyle = "#fffdbb";
    ctx.lineWidth = 0.82;
    ctx.stroke();
    ctx.strokeStyle = "#23162a";
  }
  for (const b of bells)
    if (!S.bells.includes(b.n)) icon(b, "#cb98ff", 1.38, 0);
  if (full) {
    ctx.font = "4.8px Cinzel";
    ctx.textAlign = "center";
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = "#11182f";
    ctx.fillStyle = "#fff3c7";
    for (let [i, b] of bases.entries()) {
      const y = i < 3 ? 41 : b.z + Math.sign(b.z) * 9;
      ctx.strokeText(campName(i), b.x, y);
      ctx.fillText(campName(i), b.x, y);
    }
    ctx.strokeText("Mira", -10, 21);
    ctx.fillText("Mira", -10, 21);
    ctx.lineWidth = 0.45;
  }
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
  const interiorInfo = dungeon?.info();
  let dest = destination();
  $("#quest div").innerHTML = "<em>◆</em> " + chapters[S.track].title;
  $("#goal").textContent = progress(S.track);
  if (!interiorInfo && dest) {
    const named = S.pin?.name || dungeon.selected()?.name;
    $("#quest div").textContent =
      "◆ " + (named || placeTitle(dest) || chapters[S.track].title);
    if (S.track === 11 && !named && dest !== frontier.pole) {
      const land = frontier.lands.find((l) => l.stops.includes(dest));
      if (land) $("#goal").textContent = voyages.hint(land.i);
    }
    if (named) $("#goal").textContent = "Rota marcada • M para alterar";
    else if (S.track < 3 && seals(S.track) < 3)
      $("#goal").textContent = [
        "Vença a guarda",
        "Fique 8 s na luz e vença a guarda",
        "2 pulsos (Q) e vença a guarda",
      ][S.track];
  }
  if (interiorInfo) {
    $("#quest div").textContent = interiorInfo.title;
    $("#goal").textContent = interiorInfo.progress;
    $("#region").textContent = interiorInfo.region;
    $("#hours").textContent = "Interior";
    drawMap($("#map canvas"));
    return;
  }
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
  } else $("#region").textContent = placeName();
}
let last = performance.now(),
  nextUI = 0,
  nextSave = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = clamp((now - last) / 1000, 0, 0.08);
  last = now;
  if (dialog.open && !dirty) return;
  if (cinema.tick(dt)) {
    draw();
    return;
  }
  update(dt);
  if (now >= nextUI || dirty) {
    hud();
    nextUI = now + 80;
  }
  if (now >= nextSave) {
    persist();
    nextSave = now + 2000;
  }
  draw();
  dirty = false;
}
$("#quest").onkeydown = (e) => {
  if (e.key === "Enter") journal();
};
const effects = createEffects(),
  atmosphere = createAtmosphere(),
  pilgrimage = createPilgrimage();
dungeon = createDungeons();
const voyages = createVoyages(),
  tales = createTales();
const locals = createLocals();
const refreshLandmarks = createLandmarks();
$("#hud").classList.toggle("minimal", !!profile.minimal);
if (window.eldoraContext) wake();
startScreen.hidden = true;
$("#hud").hidden = false;
followNext();
// The extended road network may place a legacy save inside new scenery.
if (!journey.camps && obstacles.some((o) => dist(S, o) < o.r))
  Object.assign(S, bases[S.checkpoint]);
dungeon.restore();
if (!S.hp) fallen();
else if (level() <= ranks()) advance();
else if (!S.bells.length) notice("G • Revelar trilha　 L • Diário");
frame(last);
