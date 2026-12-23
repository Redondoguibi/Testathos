"use strict";
// Reuse two streams across all scenes. Airborne dust absorbs light, sparks add it.
function createEffects() {
  const rand = Math.random,
    low = profile.low || matchMedia("(pointer:coarse)").matches;
  const resolution = { value: 1 };
  function stream(count, bright) {
    const geo = new T.BufferGeometry();
    function buffer(name, n) {
      const a = new T.BufferAttribute(new Float32Array(n * count), n).setUsage(
        T.DynamicDrawUsage,
      );
      geo.setAttribute(name, a);
      return a;
    }
    const pos = buffer("position", 3),
      velocity = buffer("velocity", 3),
      color = buffer("tint", 4),
      size = buffer("diameter", 1);
    const material = new T.ShaderMaterial({
      uniforms: { resolution },
      transparent: true,
      depthWrite: false,
      blending: bright ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: `
     uniform float resolution;
     attribute vec4 tint;
     attribute vec3 velocity;
     attribute float diameter;
     varying vec4 shade;
     varying vec2 axis;
     varying float stretch;
     void main(){
       vec4 eye=modelViewMatrix*vec4(position,1.);
       vec3 v=mat3(modelViewMatrix)*velocity;
       vec2 dir=v.xy+eye.xy*v.z/max(.2,-eye.z);
       axis=normalize(dir+vec2(.0001,0.));
       stretch=1.+min(4.,length(dir)*.57);
       shade=tint;
       shade.a*=smoothstep(.7,2.,-eye.z)*(1.-smoothstep(12.,24.,-eye.z));
       gl_Position=projectionMatrix*eye;
       gl_PointSize=clamp(resolution*diameter*stretch/max(.25,-eye.z),1.5,112.);
     }`,
      fragmentShader: `
     varying vec4 shade;
     varying vec2 axis;
     varying float stretch;
     void main(){
       vec2 q=(gl_PointCoord*2.-1.)*vec2(1.,-1.);
       vec2 p=vec2(dot(q,axis),dot(q,vec2(-axis.y,axis.x))*stretch);
       float r=dot(p,p);
       float mask=max(0.,1.-r);
       ${
         bright
           ? "mask=mask*mask*(.45+2.7*exp(-14.*r));"
           : "mask*=mask*(.84+.16*sin(11.*q.x+3.*sin(q.y*7.))*sin(8.*q.y));"
       }
       gl_FragColor=vec4(shade.rgb,shade.a*mask);
     }`,
    });
    const cloud = new T.Points(geo, material);
    cloud.frustumCulled = false;
    cloud.renderOrder = bright ? 4 : 3;
    const slots = Array.from({ length: count }, () => ({
      life: 0,
      c: new T.Color(),
    }));
    let cursor = 0;
    function emit(
      x,
      y,
      z,
      u,
      w,
      v,
      gravity,
      life,
      d,
      color,
      alpha,
      floor = -Infinity,
    ) {
      const p = slots[cursor++ % count];
      Object.assign(p, {
        x,
        y,
        z,
        u,
        w,
        v,
        gravity,
        life,
        total: life,
        d,
        alpha,
        floor,
      });
      p.c.set(color);
    }
    function clear() {
      for (const p of slots) p.life = 0;
      cloud.removeFromParent();
    }
    function tick(dt, root) {
      if (cloud.parent !== root) root.add(cloud);
      let i = 0;
      for (const p of slots) {
        if (p.life <= 0 || (p.life -= dt) <= 0) continue;
        p.w -= dt * p.gravity;
        p.x += dt * p.u;
        p.z += dt * p.v;
        p.y += dt * p.w;
        if (p.y < p.floor) {
          p.y = p.floor;
          p.w *= -0.32;
          p.u *= 0.6;
          p.v *= 0.6;
          if (p.w < 0.4) p.life = 0;
        }
        const t = p.life / p.total;
        pos.setXYZ(i, p.x, p.y, p.z);
        if (bright) velocity.setXYZ(i, p.u, p.w, p.v);
        color.setXYZW(
          i,
          p.c.r,
          p.c.g,
          p.c.b,
          p.alpha * t * (bright ? 1 : Math.min(1, (1 - t) * 7)),
        );
        size.setX(i++, p.d * (bright ? 0.6 + 0.4 * t : 2.1 - 1.3 * t));
      }
      geo.setDrawRange(0, i);
      cloud.visible = i > 0;
      pos.needsUpdate = color.needsUpdate = size.needsUpdate = true;
      if (bright) velocity.needsUpdate = true;
    }
    return { emit, clear, tick };
  }
  const fire = stream(low ? 180 : 480, true),
    mist = stream(low ? 55 : 145, false);
  let stride = 0,
    foot = 1;
  function scatter(p, n = 18, y = 1, color = 0xffb445, speed = 1) {
    const floor = (dungeon.active() ? 0 : height(p.x, p.z)) + 0.035;
    for (let i = 0; i < n * (profile.calm ? 0.25 : low ? 0.6 : 1); i++) {
      const a = rand() * PI * 2,
        s = (0.8 + rand() * 4) * speed;
      fire.emit(
        p.x,
        floor + y,
        p.z,
        s * sin(a),
        rand() * 4.5 * speed,
        s * cos(a),
        10,
        0.35 + rand() * 0.65,
        0.042 + rand() * 0.085,
        i % 5 ? color : 0xfff8cd,
        1.24,
        floor,
      );
    }
  }
  // A narrow luminous front and two weaker trailing ripples on one quad.
  const waves = [],
    plane = new T.PlaneGeometry(2, 2);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d"),
    ripple = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [t, a] of [
    [0, 0],
    [0.54, 0],
    [0.64, 0.21],
    [0.66, 0.04],
    [0.8, 0.38],
    [0.82, 0.08],
    [0.93, 0.51],
    [0.95, 1],
    [0.97, 0.41],
    [1, 0],
  ])
    ripple.addColorStop(t, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = ripple;
  ctx.fillRect(0, 0, 256, 256);
  const map = new T.CanvasTexture(canvas);
  function burst(p, color, r) {
    const indoors = dungeon.active();
    const m = new T.Mesh(
      plane,
      new T.MeshBasicMaterial({
        color,
        map,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    (dungeon.scene() ?? scene).add(m);
    m.position.set(p.x, indoors ? 0.13 : height(p.x, p.z) + 0.64, p.z);
    m.rotation.x = -PI / 2;
    m.scale.setScalar(0.01);
    waves.push({ m, t: 0, r });
    scatter(p, r > 3 ? 38 : 17, r > 3 ? 0.48 : 0.86, color, r > 3 ? 1.85 : 1);
  }
  function stepWaves(dt) {
    for (let i = waves.length - 1; i >= 0; i--) {
      const f = waves[i];
      f.t += dt * 3.6;
      f.m.scale.set(f.r * f.t, f.r * f.t, 0.6);
      f.m.material.opacity = (1 - clamp(f.t)) * (profile.calm ? 0.39 : 0.95);
      if (f.t >= 1) {
        f.m.removeFromParent();
        f.m.material.dispose();
        waves.splice(i, 1);
      }
    }
  }
  function tick(dt, dx, dz, accent) {
    stepWaves(dt);
    const inside = S.dungeonPosition,
      hero = inside ?? S;
    const land = inside ? -1 : frontierIndex(hero.x, hero.z);
    const region = inside
        ? inside.n % 3
        : land < 0
          ? regionAt(hero.x)
          : [0, 0, 1, 0, 0, 2][land],
      { gust, storm, night } = atmosphere.state;
    const wind = inside ? 0.09 : gust,
      wet = !inside && !region && land !== 0 && land !== 3 && storm > 0.35;
    const tint = inside
      ? accent
      : land >= 0
        ? reaches[land].tint
        : region === 1
          ? 0xc5eeff
          : region === 2
            ? 0xff5013
            : 0xffdc52;
    const budget = profile.calm ? 0.23 : low ? 0.56 : 1,
      rate = dt * budget;
    // Sample the actual blade in world space, including arm motion and turns.
    if (hit > 0 && !profile.calm) {
      player.sword.localToWorld(tip.set(0, 1.54, 0));
      if (tracing) {
        const steps = Math.min(
          low ? 8 : 16,
          Math.ceil(previous.distanceTo(tip) * 10),
        );
        for (let i = 1; i <= steps; i++) {
          const q = sample.lerpVectors(previous, tip, i / steps);
          fire.emit(q.x, q.y, q.z, 0, 0.06, 0, 0, 0.105, 0.24, 0x84efff, 0.55);
        }
      }
      previous.copy(tip);
    }
    tracing = hit > 0 && !profile.calm;
    stride += Math.min(1, hypot(dx, dz));
    if (stride > 0.99) {
      foot *= -1;
      stride = 0;
      const x = hero.x + foot * 0.16 * cos(player.rotation.y),
        z = hero.z - foot * 0.16 * sin(player.rotation.y);
      const y = (inside ? 0 : height(x, z)) + 0.09;
      for (let i = 0; i < (low ? 3 : 6); i++) {
        const c = wet
          ? 0x91c8ed
          : inside
            ? 0xad9987
            : [0xd5a86e, 0xe0f6ff, 0xae6853][region];
        mist.emit(
          x,
          y,
          z,
          rand() - 0.5 + wind * 0.22,
          0.3 + rand() * 0.6,
          rand() - 0.5,
          0.65,
          0.34 + rand() * 0.44,
          0.28 + rand() * 0.39,
          c,
          inside ? 0.18 : 0.39,
        );
        if (wet || dash > 0)
          fire.emit(
            x,
            y,
            z,
            rand() * 2 - 1,
            rand() * 2,
            rand() * 2 - 1,
            wet ? 8 : 1,
            0.35,
            0.075,
            wet ? 0xadeaff : 0xffb746,
            0.85,
          );
      }
    }
    // Seed a local volume once, then let each mote drift independently in world space.
    const volume = fresh
      ? Math.ceil(100 * budget)
      : Math.floor(rate * 39 + rand());
    for (let i = 0; i < volume; i++) {
      const x = hero.x + rand() * 24 - 12,
        z = hero.z + rand() * 24 - 12;
      if (inside && (Math.abs(x) > 8 || z > 7 || z < -49)) continue;
      const ash = region === 2,
        ice = region === 1 && !inside;
      fire.emit(
        x,
        (inside ? 0 : height(x, z)) + rand() * 6,
        z,
        wind * rand(),
        ice ? -0.83 : ash ? 0.92 : 0.15,
        rand() * 0.38 - 0.19,
        0,
        2 + rand() * 3,
        0.06 + rand() * 0.12,
        tint,
        ash || ice ? 1 : inside ? 0.46 : 0.57 + night * 0.6,
      );
    }
    fresh = false;
    if (wet)
      for (let i = Math.floor(rate * 85 * storm + rand()); i > 0; i--) {
        const x = hero.x + rand() * 14 - 7,
          z = hero.z + rand() * 14 - 7;
        fire.emit(
          x,
          (inside ? 0 : height(x, z)) + 0.05,
          z,
          0.15,
          1.1,
          0,
          9,
          0.22,
          0.081,
          0xb6def8,
          0.69,
        );
      }
    if (!inside) {
      const f = atmosphere.state.fire;
      if (dist(S, f) < 19 && rand() < rate * 14)
        mist.emit(
          f.x,
          f.y + 0.93,
          f.z,
          wind * 0.65,
          0.95 + rand() * 0.6,
          rand() * 0.35,
          -0.18,
          2.3,
          1.16,
          0x665461,
          0.34,
        );
    }
    if (dash > 0)
      fire.emit(
        hero.x,
        player.position.y + 0.72,
        hero.z,
        0,
        0.18,
        0,
        0,
        0.29,
        0.56,
        0xffca69,
        0.55,
      );
    if (!inside)
      for (const b of spells)
        fire.emit(
          b.x,
          b.m.position.y,
          b.z,
          0,
          0.2,
          0,
          0,
          0.32,
          0.59,
          b.owner.site === 7 ? 0x56ccff : 0xff4815,
          0.89,
        );
    resolution.value =
      renderer.domElement.height * camera.projectionMatrix.elements[5] * 0.5;
    for (const layer of [mist, fire]) layer.tick(dt, dungeon.scene() ?? scene);
  }
  const tip = vec(),
    previous = vec(),
    sample = vec();
  let fresh = true,
    tracing = false;
  function clear() {
    stepWaves(1);
    fire.clear();
    mist.clear();
    tracing = false;
    fresh = true;
    stride = 0;
  }
  return { tick, clear, scatter, burst };
}
