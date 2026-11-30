// «Ночная смена» — все звуки синтезируются прямо в браузере (Web Audio), файлов нет.
'use strict';
const ZV = (() => {
  let ac = null, master, cue, music, amb, noiseBuf, fanG, buzzL, buzzR, buzzW;
  let vol = 0.8;
  const R = (a, b) => a + Math.random() * (b - a);

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = vol; master.connect(ac.destination);
    cue = ac.createGain(); cue.connect(master);      // шаги и прочие подсказки (их глушит колыбельная)
    music = ac.createGain(); music.gain.value = 0.9; music.connect(master);
    amb = ac.createGain(); amb.gain.value = 0.55; amb.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startFan();
    buzzL = makeBuzz(-0.8); buzzR = makeBuzz(0.8); buzzW = makeBuzz(0);
  }
  const ok = () => !!ac;
  const now = () => ac.currentTime;

  function out(pan, bus) {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain();
    if (p.pan) p.pan.value = Math.max(-1, Math.min(1, pan || 0));
    p.connect(bus || cue);
    return p;
  }
  function noise(t0, dur, dest, filt, f, q, g0, attack = 0.004) {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ac.createBiquadFilter(); fl.type = filt; fl.frequency.value = f; fl.Q.value = q || 1;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(g0, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl); fl.connect(g); g.connect(dest);
    s.start(t0, Math.random() * 1.5); s.stop(t0 + dur + 0.05);
    return fl;
  }
  function tone(t0, dur, dest, type, f, g0, f2, attack = 0.005) {
    const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(g0, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }

  // ---------- фон ----------
  function startFan() {
    fanG = ac.createGain(); fanG.gain.value = 0.18; fanG.connect(amb);
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const lfo = ac.createOscillator(); lfo.frequency.value = 7.5;
    const lg = ac.createGain(); lg.gain.value = 0.05;
    lfo.connect(lg); lg.connect(fanG.gain); lfo.start();
    s.connect(f); f.connect(fanG); s.start();
    const hum = ac.createOscillator(); hum.frequency.value = 50;
    const hg = ac.createGain(); hg.gain.value = 0.05; hum.connect(hg); hg.connect(fanG); hum.start();
  }
  function fan(on) { if (ok()) fanG.gain.setTargetAtTime(on ? 0.18 : 0, now(), 0.4); }
  function makeBuzz(pan) {
    const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 118;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    const g = ac.createGain(); g.gain.value = 0;
    o.connect(f); f.connect(g); g.connect(out(pan, amb)); o.start();
    return g;
  }
  function buzz(which, on) {
    if (!ok()) return;
    const g = which === 'l' ? buzzL : which === 'r' ? buzzR : buzzW;
    g.gain.setTargetAtTime(on ? 0.05 : 0, now(), 0.03);
  }

  // ---------- подсказки (шина cue) ----------
  function step(pan, v = 1, heavy = 1) {
    if (!ok()) return; const t = now(), o = out(pan);
    noise(t, 0.12 * heavy, o, 'lowpass', 420, 1, 0.5 * v);
    tone(t, 0.16 * heavy, o, 'sine', 90 / heavy, 0.7 * v, 45);
  }
  function steps(pan, v, n = 3, gap = 0.45, heavy = 1) {
    for (let i = 0; i < n; i++) setTimeout(() => step(pan, v * R(0.8, 1), heavy), i * gap * 1000);
  }
  function chain(pan, v = 1) {
    if (!ok()) return; const o = out(pan);
    for (let i = 0; i < 4; i++) {
      const t = now() + i * R(0.05, 0.11);
      const b = R(1800, 2600);
      [1, 1.47, 2.09, 2.76].forEach((m, k) => tone(t, R(0.12, 0.3), o, 'sine', b * m, 0.12 * v / (k + 1)));
      noise(t, 0.04, o, 'highpass', 4000, 1, 0.12 * v);
    }
  }
  function creak(pan, v = 1) {
    if (!ok()) return; const t = now(), o = out(pan);
    const osc = ac.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(R(120, 160), t);
    osc.frequency.linearRampToValueAtTime(R(190, 260), t + 0.55);
    const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 6;
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.25 * v, t + 0.1);
    for (let i = 1; i < 8; i++) g.gain.linearRampToValueAtTime(R(0.05, 0.3) * v, t + i * 0.07);
    g.gain.linearRampToValueAtTime(0.0001, t + 0.62);
    osc.connect(bp); bp.connect(g); g.connect(o); osc.start(t); osc.stop(t + 0.7);
  }
  function stilt(pan, v = 1) {
    if (!ok()) return; const o = out(pan);
    for (let i = 0; i < 2; i++) {
      const t = now() + i * 0.32;
      tone(t, 0.07, o, 'sine', R(560, 700), 0.35 * v);
      noise(t, 0.05, o, 'bandpass', 1600, 3, 0.35 * v);
    }
  }
  function needles(pan, v = 1) {
    if (!ok()) return; const o = out(pan);
    for (let i = 0; i < 6; i++) {
      const t = now() + i * R(0.09, 0.16);
      tone(t, 0.03, o, 'triangle', R(3500, 4600), 0.15 * v);
    }
  }
  function knock(pan, v = 1) {
    if (!ok()) return; const o = out(pan);
    [0, 0.22, 0.44].forEach(d => {
      const t = now() + d;
      noise(t, 0.12, o, 'bandpass', 380, 1.5, 0.9 * v);
      tone(t, 0.14, o, 'sine', 140, 0.6 * v, 70);
    });
  }
  function paper(pan, v = 1) {
    if (!ok()) return; const t = now() + 0.7;
    noise(t, 0.45, out(pan), 'highpass', 2600, 0.7, 0.25 * v, 0.15);
  }
  function thump(v = 1) {
    if (!ok()) return; const t = now(), o = out(R(-0.2, 0.2));
    tone(t, 0.35, o, 'sine', 70, 0.9 * v, 32);
    noise(t, 0.25, o, 'lowpass', 220, 1, 0.6 * v);
  }
  function glass(v = 1) {
    if (!ok()) return; const o = out(0);
    [0, 0.15].forEach(d => {
      const t = now() + d;
      noise(t, 0.08, o, 'bandpass', 2400, 4, 0.5 * v);
      tone(t, 0.18, o, 'sine', R(1500, 1900), 0.15 * v);
      tone(t, 0.12, o, 'sine', 180, 0.4 * v, 90);
    });
  }
  function vent(pan, v = 1) {
    if (!ok()) return; const t = now(), o = out(pan);
    const f = noise(t, 1.1, o, 'bandpass', 600, 4, 0.35 * v, 0.2);
    f.frequency.linearRampToValueAtTime(1400, t + 1);
    tone(t + 0.2, 0.3, o, 'square', 70, 0.05 * v, 60);
  }
  function snip(pan, v = 1) {
    if (!ok()) return; const o = out(pan);
    [0, 0.28].forEach(d => {
      const t = now() + d;
      noise(t, 0.09, o, 'highpass', 3500, 1, 0.5 * v);
      tone(t, 0.1, o, 'sine', 2900, 0.12 * v, 2400);
    });
    // искры и щелчок проводки
    const t = now() + 0.6;
    for (let i = 0; i < 6; i++) noise(t + i * R(0.02, 0.07), 0.03, o, 'highpass', 5000, 1, 0.3 * v);
  }
  function whoosh(pan, v = 1) {
    if (!ok()) return; const t = now(), o = out(pan);
    const f = noise(t, 0.9, o, 'bandpass', 300, 2, 0.35 * v, 0.35);
    f.frequency.exponentialRampToValueAtTime(2500, t + 0.8);
  }
  function juggle(pan, v = 1) {
    if (!ok()) return; const o = out(pan);
    for (let i = 0; i < 3; i++) tone(now() + i * 0.22, 0.06, o, 'sine', R(900, 1200), 0.08 * v);
  }
  function dust() {
    if (!ok()) return; const t = now();
    noise(t, 1.3, out(0, master), 'highpass', 1200, 0.5, 0.5, 0.05);
  }

  // ---------- интерфейс ----------
  function door(pan, down) {
    if (!ok()) return; const t = now(), o = out(pan, master);
    noise(t, 0.35, o, 'lowpass', down ? 900 : 1500, 1, 0.6);
    tone(t, 0.4, o, 'sine', down ? 60 : 90, 0.7, down ? 40 : 130);
  }
  function click() { if (ok()) tone(now(), 0.03, out(0, master), 'square', 1800, 0.08); }
  function deny() {
    if (!ok()) return; const o = out(0, master);
    tone(now(), 0.12, o, 'square', 200, 0.12); tone(now() + 0.16, 0.12, o, 'square', 160, 0.12);
  }
  function camOpen(up) {
    if (!ok()) return; const t = now(), o = out(0, master);
    noise(t, 0.25, o, 'bandpass', up ? 1800 : 900, 1, 0.15);
    tone(t, 0.12, o, 'square', up ? 900 : 500, 0.04);
  }
  function camSwitch() { if (ok()) noise(now(), 0.18, out(0, master), 'highpass', 1500, 0.7, 0.18); }
  function powerDown() {
    if (!ok()) return; const t = now(), o = out(0, master);
    tone(t, 2.2, o, 'sawtooth', 300, 0.25, 30, 0.02);
    noise(t, 0.6, o, 'lowpass', 600, 1, 0.5);
  }
  function chime() {
    if (!ok()) return; const o = out(0, master);
    [0, 1.3, 2.6, 3.9, 5.2, 6.5].forEach((d, i) => {
      const t = now() + d;
      [1, 2.76, 5.4].forEach((m, k) => tone(t, 2.4, o, 'sine', 392 * m * (i % 2 ? 0.84 : 1), 0.25 / (k + 1), null, 0.01));
    });
  }
  function scream() {
    if (!ok()) return; const t = now(), o = out(0, master);
    const sh = ac.createWaveShaper(); const c = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 6); }
    sh.curve = c; const g = ac.createGain(); g.gain.value = 0.5; sh.connect(g); g.connect(o);
    for (let i = 0; i < 5; i++) {
      const osc = ac.createOscillator(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(R(250, 500), t);
      osc.frequency.linearRampToValueAtTime(R(700, 1300), t + 0.25);
      osc.frequency.linearRampToValueAtTime(R(300, 600), t + 1.5);
      const lfo = ac.createOscillator(); lfo.frequency.value = R(20, 40);
      const lg = ac.createGain(); lg.gain.value = R(40, 120); lfo.connect(lg); lg.connect(osc.frequency);
      const og = ac.createGain(); og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.4, t + 0.03); og.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      osc.connect(og); og.connect(sh); osc.start(t); osc.stop(t + 1.8); lfo.start(t); lfo.stop(t + 1.8);
    }
    noise(t, 1.6, o, 'bandpass', 1500, 0.6, 0.9, 0.02);
  }

  // ---------- мелодии (петли) ----------
  // искажённая колыбельная музыкальной шкатулки (своя мелодия)
  const LULL = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 74, 72];
  function lullaby(pan, v = 1) {
    if (!ok()) return { stop() {} };
    const o = out(pan, music); const sh = ac.createWaveShaper();
    const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.round(x * 5) / 5; }
    sh.curve = c; sh.connect(o);
    let i = 0, alive = true;
    const tick = () => {
      if (!alive) return;
      const n = LULL[i++ % LULL.length] + (Math.random() < 0.2 ? R(-0.7, 0.7) : 0);
      const f = 440 * Math.pow(2, (n - 69) / 12) * R(0.985, 1.0);
      const t = now();
      tone(t, 0.9, sh, 'triangle', f, 0.22 * v, f * R(0.93, 0.99), 0.003);
      tone(t, 0.6, sh, 'sine', f * 2.01, 0.06 * v, null, 0.003);
      setTimeout(tick, R(330, 470));
    };
    tick();
    return { stop() { alive = false; } };
  }
  // фальшивая скрипка павлина
  const VIOL = [64, 66, 67, 71, 69, 67, 66, 62, 63, 66, 69, 68];
  function violin(pan, v = 1) {
    if (!ok()) return { stop() {} };
    const o = out(pan, music); let i = 0, alive = true;
    const tick = () => {
      if (!alive) return;
      const n = VIOL[i++ % VIOL.length] + R(-0.45, 0.45);
      const f = 440 * Math.pow(2, (n - 69) / 12), t = now(), d = R(0.45, 0.75);
      const osc = ac.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = f;
      const vib = ac.createOscillator(); vib.frequency.value = 5.5;
      const vg = ac.createGain(); vg.gain.value = f * 0.012; vib.connect(vg); vg.connect(osc.frequency);
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 1.2;
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09 * v, t + 0.12); g.gain.linearRampToValueAtTime(0.0001, t + d);
      osc.connect(bp); bp.connect(g); g.connect(o); osc.start(t); osc.stop(t + d + 0.05); vib.start(t); vib.stop(t + d + 0.05);
      setTimeout(tick, d * 1000);
    };
    tick();
    return { stop() { alive = false; } };
  }
  // мягкое заглушение подсказок (колыбельная Мистера Сбоя)
  function mask(on) { if (ok()) cue.gain.setTargetAtTime(on ? 0.15 : 1, now(), 0.5); }
  function setVolume(v) { vol = v; if (ok()) master.gain.value = v; }
  function hush(on) { if (ok()) { music.gain.setTargetAtTime(on ? 0 : 0.9, now(), 0.2); cue.gain.setTargetAtTime(on ? 0 : 1, now(), 0.2); } }

  function sleep(on) { if (ac) { try { on ? ac.suspend() : ac.resume(); } catch (e) {} } }

  return { sleep, init, ok, fan, buzz, step, steps, chain, creak, stilt, needles, knock, paper, thump, glass, vent, snip,
    whoosh, juggle, dust, door, click, deny, camOpen, camSwitch, powerDown, chime, scream, lullaby, violin, mask, setVolume, hush };
})();
