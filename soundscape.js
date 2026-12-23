"use strict";
// Original score and field sounds, synthesized locally. Music follows the audio
// clock, while effects are emitted only by accepted game events.
function createSoundscape(ctx) {
  const out = ctx.createGain(),
    compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -13;
  compressor.ratio.value = 5;
  out.gain.value = 0;
  out.connect(compressor).connect(ctx.destination);
  const echo = ctx.createDelay(),
    feedback = ctx.createGain(),
    music = ctx.createGain();
  echo.delayTime.value = 0.37;
  feedback.gain.value = 0.24;
  music.connect(out);
  music.connect(echo);
  echo.connect(feedback);
  feedback.connect(out);
  feedback.connect(echo);
  const samples = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = samples.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const voices = new Set();
  // Keep space for cues such as parries, an approaching projectile and a bell.
  function voice(src, bus, when, duration, strength, attack, pan, priority) {
    if (voices.size >= (priority ? 40 : 26)) return;
    const amp = ctx.createGain(),
      stereo = ctx.createStereoPanner();
    stereo.pan.value = clamp(pan, -1, 1);
    const start = Math.max(when, ctx.currentTime);
    amp.gain.setValueAtTime(0.00001, start);
    amp.gain.exponentialRampToValueAtTime(strength, start + attack);
    amp.gain.exponentialRampToValueAtTime(0.00001, start + duration);
    src.connect(amp).connect(stereo).connect(bus);
    voices.add(src);
    src.onended = () => {
      voices.delete(src);
      src.disconnect();
      amp.disconnect();
      stereo.disconnect();
    };
    src.start(start);
    src.stop(start + duration + 0.01);
  }
  function note(
    hz,
    vol,
    duration,
    when = ctx.currentTime,
    pan = 0,
    type = "sine",
    end = hz,
    bus = out,
    attack = 0.008,
  ) {
    const src = ctx.createOscillator();
    src.type = type;
    src.frequency.setValueAtTime(hz, when);
    src.frequency.exponentialRampToValueAtTime(end, when + duration);
    voice(src, bus, when, duration, vol, attack, pan, bus === out);
  }
  function noise(freq, vol, duration, pan = 0, delay = 0) {
    if (voices.size >= 36) return;
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    src.buffer = samples;
    src.playbackRate.value = 0.82 + Math.random() * 0.32;
    filter.type = "lowpass";
    filter.frequency.value = freq;
    src.connect(filter);
    const gain = ctx.createGain(),
      stereo = ctx.createStereoPanner(),
      t = ctx.currentTime + delay;
    stereo.pan.value = clamp(pan, -1, 1);
    filter.connect(gain).connect(stereo).connect(out);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    voices.add(src);
    src.onended = () => {
      voices.delete(src);
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
      stereo.disconnect();
    };
    src.start(t, Math.random());
    src.stop(t + duration);
  }
  function bed(freq, kind) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    src.buffer = samples;
    src.loop = true;
    src.playbackRate.value = 0.6 + Math.random() * 0.38;
    filter.type = kind;
    filter.frequency.value = freq;
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(pan).connect(out);
    src.start();
    return { gain: gain.gain, pan: pan.pan, freq: filter.frequency };
  }
  const wind = bed(290, "lowpass"),
    rain = bed(2800, "highpass"),
    fire = bed(580, "bandpass");
  function spatial(p, r) {
    const u = p.x - S.x,
      v = p.z - S.z,
      d = hypot(u, v);
    return [
      clamp(1 - d / r) ** 1.6,
      (u * cos(yaw) + v * sin(yaw)) / Math.max(d, 1),
    ];
  }
  function bell(n, p, force = false) {
    const [level, pan] = spatial(p, 30);
    if (!force && level < 0.025) return;
    const root = [293.66, 369.99, 440][n];
    [1, 2.01, 2.994, 4.12, 5.47].forEach((ratio, i) =>
      note(
        root * ratio,
        (force ? 0.23 : 0.14 * level) / (1 + i),
        4.5 - i * 0.61,
        ctx.currentTime,
        pan,
      ),
    );
  }
  const sequences = [
    [0, 7, 12, 14, 16, 14, 12, 7, -3, 4, 9, 12, 14, 9, 4, 7],
    [0, 7, 12, 19, 15, 12, 7, 3, -5, 2, 7, 10, 14, 10, 7, 2],
    [0, 7, 12, 13, 7, 3, 7, 12, -2, 5, 10, 17, 12, 10, 5, 1],
  ];
  let beat = 0,
    next = 0,
    combat = false,
    area = 0,
    previous = point(S.x, S.z),
    walk = 0,
    foot = 1,
    ambient = 0,
    call = 2,
    crackle = 0;
  function score() {
    if (
      ctx.state !== "running" ||
      document.hidden ||
      S.muted ||
      profile.music === false ||
      dialog.open
    )
      return;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.04;
    while (next < ctx.currentTime + 0.2) {
      const bar = beat % 16,
        root = [146.83, 164.81, 123.47][area];
      const harmony = sequences[area];
      const pitch = root * 2 ** (harmony[bar] / 12);
      if (bar % 4 === 0) {
        const bass = (root * 2 ** (harmony[bar < 8 ? 0 : 8] / 12)) / 2;
        note(bass, 0.105, 3.8, next, -0.2, "triangle", bass, music, 0.34);
        note(
          bass * 1.501,
          0.067,
          3.4,
          next,
          0.25,
          "sine",
          bass * 1.503,
          music,
          0.41,
        );
      }
      if (combat) {
        note(bar % 4 ? 100 : 148, 0.19, 0.32, next, 0, "sine", 36, music);
        if (bar % 2 === 0)
          note(pitch, 0.065, 0.62, next, -0.25, "triangle", pitch, music);
      } else if (bar !== 7 && bar !== 15) {
        const f = pitch * (beat % 32 >= 16 ? 2 : 1);
        note(f, 0.075, 1.53, next, 0.32 * sin(beat), "triangle", f, music);
        note(f * 2.002, 0.027, 0.62, next, 0.23, "sine", f * 2, music);
        if (bar % 4 === 2)
          note(f * 1.5, 0.034, 2.4, next, -0.45, "sine", f * 1.5, music, 0.23);
      }
      next += combat ? 0.295 : [0.59, 0.74, 0.51][area];
      beat++;
    }
  }
  setInterval(score, 90);
  function ramp(param, val, tau = 0.24) {
    param.setTargetAtTime(val, ctx.currentTime, tau);
  }
  function volume() {
    ramp(
      out.gain,
      S.muted || document.hidden ? 0 : dialog.open ? 0.17 : 0.72,
      0.055,
    );
    ramp(music.gain, profile.music === false ? 0 : 0.8);
  }
  dialog.addEventListener("close", volume);
  document.addEventListener("visibilitychange", volume);
  function tick(dt, state) {
    let step = dist(previous, S);
    previous.x = S.x;
    previous.z = S.z;
    if (step < 1.8) walk += step;
    if (walk > 1.66) {
      walk = 0;
      foot = -foot;
      const snow = state.region === 1,
        trail = path(S.x, S.z) < 2;
      noise(
        snow ? 5200 : trail ? 1250 : 2800,
        snow ? 0.14 : 0.24,
        0.16,
        foot * 0.14,
      );
      noise(230, 0.37, 0.19, foot * 0.14, 0.012);
      note(
        1550,
        0.022,
        0.084,
        ctx.currentTime + 0.016,
        foot * 0.22,
        "sine",
        1150,
      );
    }
    ambient -= dt;
    call -= dt;
    crackle -= dt;
    if (ambient > 0) return;
    ambient = 0.12;
    combat = state.battle;
    area = state.region;
    volume();
    const hearth = state.fire,
      [heat, pan] = spatial(hearth, 13);
    ramp(fire.gain, 0.084 * heat);
    ramp(fire.pan, pan);
    if (heat > 0.03 && crackle <= 0) {
      crackle = 0.15 + Math.random() * 0.36;
      noise(4600, 0.085 * heat, 0.08, pan);
    }
    ramp(wind.freq, 240 + 125 * state.gust + 220 * state.storm);
    ramp(wind.gain, 0.066 + 0.05 * state.gust + 0.11 * state.storm);
    ramp(wind.pan, 0.38 * sin(time * 0.41));
    ramp(rain.gain, area === 0 ? 0.038 * state.storm : 0.002);
    if (call <= 0) {
      call = 3.6 + Math.random() * 4.7;
      if (state.bell) bell(state.bell.n, state.bell);
      else if (area === 0 && !combat && state.storm < 0.6) {
        const f = state.night > 0.5 ? 740 : 2120,
          x = Math.random() * 1.6 - 0.8;
        for (let i = 0; i < 3; i++)
          note(
            f + i * 83,
            0.023,
            0.33,
            ctx.currentTime + i * 0.17,
            x,
            "sine",
            f * (i === 1 ? 1.32 : 0.64),
          );
      }
    }
  }
  volume();
  return {
    tick,
    bell,
    volume,
    voices,
    tap: (node) => compressor.connect(node),
    tone: (hz, len, end) =>
      note(hz, 0.11, len, ctx.currentTime, 0, "triangle", end),
    slash: () => noise(3300, 0.16, 0.255),
    impact: (p, magic) => {
      const [, pan] = spatial(p, 10);
      noise(2700, 0.21, 0.15, pan);
      note(
        magic ? 480 : 1180,
        0.115,
        0.5,
        ctx.currentTime,
        pan,
        "sine",
        magic ? 120 : 1120,
      );
      note(160, 0.19, 0.21, ctx.currentTime, pan, "triangle", 44);
    },
    thunder: () => {
      noise(180, 0.72, 1.85);
      noise(255, 0.36, 1.43, 0, 0.17);
    },
    chime: () =>
      [293.66, 440, 587.33, 739.99].forEach((f, i) =>
        note(f, 0.112, 2, ctx.currentTime + i * 0.18),
      ),
  };
}
