// «Ночная смена» — модели десяти аниматроников (смотрят вдоль +Z, ноги на y=0).
// v0.2: суставы с железным «скелетом», челюсти с зубами, веки, потёртая обшивка.
'use strict';
const U = (() => {
  const cache = {};
  function mat(color, o = {}) {
    const key = color + JSON.stringify(o);
    if (cache[key]) return cache[key];
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.05 }, o));
    cache[key] = m;
    return m;
  }
  function add(parent, geo, m, x = 0, y = 0, z = 0) {
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); parent.add(me); return me;
  }
  const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const sph = (p, r, m, x, y, z, seg = 16) => add(p, new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0)), m, x, y, z);
  const cyl = (p, rt, rb, h, m, x, y, z, seg = 14) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
  const cone = (p, r, h, m, x, y, z, seg = 12) => add(p, new THREE.ConeGeometry(r, h, seg), m, x, y, z);
  const tor = (p, r, t, m, x, y, z, arc = Math.PI * 2) => add(p, new THREE.TorusGeometry(r, t, 8, 24, arc), m, x, y, z);
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
  function rod(p, a, b, r, m) {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const me = cyl(p, r, r, L, m, 0, 0, 0, 8);
    me.position.copy(a).addScaledVector(d, 0.5);
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return me;
  }
  function canvas(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h); return c;
  }
  function canvasTex(w, h, draw, srgb = true) {
    const t = new THREE.CanvasTexture(canvas(w, h, draw)); t.anisotropy = 4;
    if (srgb) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  // карта нормалей из карты высот (яркость = высота)
  function normalMap(src, strength = 2) {
    const w = src.width, h = src.height, s = src.getContext('2d').getImageData(0, 0, w, h).data;
    const out = canvas(w, h, () => {}), g = out.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (H(x - 1, y) - H(x + 1, y)) * strength, dy = (H(x, y - 1) - H(x, y + 1)) * strength;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
      d[i] = (dx * l * 0.5 + 0.5) * 255; d[i + 1] = (-dy * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(out); t.anisotropy = 4; return t;
  }
  return { mat, add, box, sph, cyl, cone, tor, grp, rod, canvas, canvasTex, normalMap };
})();

const MODELI = (() => {
  const { mat, box, sph, cyl, cone, tor, grp, rod } = U;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  let grime = null, fuzz = null, rough = null;
  const furCache = {};
  // обшивка: грязные пятна + мелкий ворс
  function fm(color, o = {}) {
    const key = color + JSON.stringify(o);
    if (furCache[key]) return furCache[key];
    if (!grime) {
      grime = U.canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) {
          const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 40;
          const gr = g.createRadialGradient(x, y, 0, x, y, r);
          const a = 0.05 + Math.random() * 0.22;
          gr.addColorStop(0, `rgba(30,22,16,${a})`); gr.addColorStop(1, 'rgba(30,22,16,0)');
          g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let i = 0; i < 26; i++) {           // царапины и подтёки
          g.strokeStyle = `rgba(20,14,10,${0.15 + Math.random() * 0.3})`; g.lineWidth = 0.6 + Math.random() * 1.6;
          const x = Math.random() * w, y = Math.random() * h;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 16, y + 10 + Math.random() * 50); g.stroke();
        }
      });
      grime.wrapS = grime.wrapT = THREE.RepeatWrapping;
      // ворс: много коротких штрихов разной яркости -> карта нормалей
      const fc = U.canvas(256, 256, (g, w, h) => {
        g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
        g.lineCap = 'round';
        for (let i = 0; i < 5200; i++) {
          const x = Math.random() * w, y = Math.random() * h, L = 4 + Math.random() * 9, a = Math.PI / 2 + (Math.random() - 0.5) * 1.1;
          const v = Math.random() < 0.5 ? 255 : 0;
          g.strokeStyle = `rgba(${v},${v},${v},${0.1 + Math.random() * 0.3})`; g.lineWidth = 0.7 + Math.random() * 1.1;
          for (const [ox, oy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * L, y + oy + Math.sin(a) * L); g.stroke(); }
        }
      });
      fuzz = U.normalMap(fc, 2.6);
      fuzz.wrapS = fuzz.wrapT = THREE.RepeatWrapping; fuzz.repeat.set(3, 3);
      // потёртости: где-то ворс вытерся до блеска
      rough = new THREE.CanvasTexture(U.canvas(128, 128, (g, w, h) => {
        g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = Math.random() * h, r = 5 + Math.random() * 20; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(110,110,110,0.8)'); gr.addColorStop(1, 'rgba(110,110,110,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      }));
      rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
    }
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, map: grime, normalMap: fuzz, normalScale: new THREE.Vector2(0.55, 0.55), roughnessMap: rough, roughness: 0.95, metalness: 0.0 }, o));
    furCache[key] = m; return m;
  }
  const steel = () => mat(0x4d5157, { metalness: 0.9, roughness: 0.38 });
  const TOOTH = () => mat(0xe6dfc6, { roughness: 0.35 });
  const MOUTH = () => mat(0x140606, { roughness: 1 });

  // глаз: тёмная глазница, белок, светящаяся радужка, зрачок и веко
  function eye(p, x, y, z, r, iris, eyeMats, o = {}) {
    const e = grp(p, x, y, z);
    sph(e, r * 1.22, mat(0x0c0a0a, { roughness: 1 }), 0, 0, -r * 0.35, 12).scale.set(1, 1, 0.6);
    sph(e, r, mat(0xeeeadf, { roughness: 0.18 }), 0, 0, 0, 14);
    const em = new THREE.MeshStandardMaterial({ color: iris, emissive: iris, emissiveIntensity: 0.4, roughness: 0.25 });
    eyeMats.push(em);
    sph(e, r * 0.56, em, 0, 0, r * 0.6, 12);
    sph(e, r * 0.24, mat(0x050505, { roughness: 0.2 }), 0, 0, r * 1.02, 8);
    tor(e, r * 0.5, r * 0.05, mat(0x0a0808, { roughness: 0.4 }), 0, 0, r * 0.84);
    sph(e, r * 0.09, new THREE.MeshBasicMaterial({ color: 0xffffff }), r * 0.22, r * 0.25, r * 1.12, 6);
    if (o.lid !== undefined && o.lidM) {
      const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), o.lidM);
      lid.rotation.set(o.lid, 0, (x > 0 ? -1 : 1) * (o.slant || 0)); e.add(lid);
    }
    return e;
  }
  // челюсть с зубами; возвращает группу, которую можно открывать (rotation.x)
  function jaw(head, o) {
    const w = o.w, len = o.len, n = o.teeth || 6, th = o.th || 0.045, tw = w / (n * 1.35);
    const tm = TOOTH();
    const arc = (i) => { const x = (i / (n - 1) - 0.5) * w * 0.88; return [x, len * (1 - Math.pow(Math.abs(x) / (w / 2), 2) * 0.4)]; };
    for (let i = 0; i < n; i++) { const [x, z] = arc(i); box(head, tw, th, tw, tm, x, o.y - th * 0.4, o.z - len + z - tw * 0.6); }
    if (o.fang) [-1, 1].forEach(s => cone(head, tw * 0.7, th * 2.2, tm, s * w * 0.36, o.y - th, o.z - len * 0.22, 6).rotation.x = Math.PI);
    const j = grp(head, 0, o.y - 0.01, o.z - len);
    const lower = sph(j, 0.5, o.m, 0, -o.h * 0.5, len * 0.5, 14); lower.scale.set(w * 1.02, o.h, len * 1.05);
    sph(j, 0.5, MOUTH(), 0, -o.h * 0.22, len * 0.5, 10).scale.set(w * 0.86, o.h * 0.6, len * 0.95);
    for (let i = 0; i < n; i++) { const [x, z] = arc(i); box(j, tw, th, tw, tm, x, th * 0.25, z - tw * 0.9); }
    if (o.tusk) [-1, 1].forEach(s => cone(j, tw * 0.9, th * 3.2, tm, s * w * 0.3, th * 1.2, len * 0.8, 8));
    sph(head, 0.5, MOUTH(), 0, o.y + 0.005, o.z - len * 0.5, 10).scale.set(w * 0.84, 0.03, len * 0.9);
    j.userData.rest = o.rest === undefined ? 0.1 : o.rest;
    return j;
  }
  function beak(head, o) {
    const up = cone(head, o.r, o.len, o.m, 0, o.y, o.z + o.len * 0.45, 10); up.rotation.x = Math.PI / 2 + (o.hook || 0); up.scale.z = 0.7;
    const j = grp(head, 0, o.y - o.r * 0.45, o.z);
    const lo = cone(j, o.r * 0.8, o.len * 0.8, o.m2 || o.m, 0, 0, o.len * 0.36, 10); lo.rotation.x = Math.PI / 2 + (o.hook || 0); lo.scale.z = 0.45;
    j.userData.rest = 0.05;
    return j;
  }

  function arm(g, side, x, y, s, furM, handM, o = {}) {
    const A = grp(g, side * x, y, 0), st = steel();
    sph(A, 0.125 * s, furM, 0, 0, 0, 12);
    cyl(A, 0.09 * s, 0.08 * s, 0.26 * s, furM, 0, -0.17 * s, 0);
    sph(A, 0.062 * s, st, 0, -0.33 * s, 0, 10);
    if (o.bare) { rod(A, V(-0.03 * s, -0.33 * s, 0), V(-0.025 * s, -0.6 * s, 0), 0.016 * s, st); rod(A, V(0.03 * s, -0.33 * s, 0), V(0.025 * s, -0.6 * s, 0), 0.016 * s, st); }
    else cyl(A, 0.088 * s, 0.07 * s, 0.24 * s, furM, 0, -0.48 * s, 0);
    sph(A, 0.045 * s, st, 0, -0.61 * s, 0, 8);
    const hand = grp(A, 0, -0.66 * s, 0);
    sph(hand, 0.09 * s, handM, 0, 0, 0, 10).scale.set(1, 0.85, 0.7);
    for (let i = -1; i <= 1; i++) { const f = cyl(hand, 0.026 * s, 0.022 * s, 0.11 * s, handM, i * 0.05 * s, -0.09 * s, 0.01 * s, 6); f.rotation.z = -i * 0.25; }
    cyl(hand, 0.026 * s, 0.022 * s, 0.08 * s, handM, -side * 0.085 * s, -0.02 * s, 0.03 * s, 6).rotation.z = -side * 1.0;
    const sm = mat(0x0d0b0a, { roughness: 1 });
    [[-0.04, 0.092], [-0.3, 0.082], [-0.37, 0.09], [-0.6, 0.072]].forEach(([y, r]) => { if (o.bare && y < -0.35) return; const t = tor(A, r * s, 0.006 * s, sm, 0, y * s, 0); t.rotation.x = Math.PI / 2; });
    [-1, 1].forEach(k => sph(A, 0.014 * s, st, k * 0.062 * s, -0.33 * s, 0, 6));
    A.rotation.z = side * 0.12; A.userData.hand = hand;
    return A;
  }
  function leg(g, sx, hipY, legH, s, m, footM) {
    const L = grp(g, sx, hipY, 0), st = steel();
    cyl(L, 0.125 * s, 0.11 * s, legH * 0.44, m, 0, -legH * 0.24, 0);
    sph(L, 0.075 * s, st, 0, -legH * 0.5, 0, 10);
    cyl(L, 0.105 * s, 0.09 * s, legH * 0.36, m, 0, -legH * 0.72, 0);
    sph(L, 0.05 * s, st, 0, -legH * 0.92, 0, 8);
    const foot = sph(L, 0.13 * s, footM, 0, -legH + 0.065 * s, 0.07 * s, 12); foot.scale.set(1.05, 0.5, 1.6);
    for (let i = -1; i <= 1; i++) sph(L, 0.045 * s, footM, i * 0.07 * s, -legH + 0.05 * s, 0.26 * s, 8);
    const sm = mat(0x0d0b0a, { roughness: 1 });
    [[-0.03, 0.127], [-0.455, 0.112], [-0.545, 0.107], [-0.895, 0.092]].forEach(([y, r]) => { const t = tor(L, r * s, 0.006 * s, sm, 0, y * legH, 0); t.rotation.x = Math.PI / 2; });
    [-1, 1].forEach(k => sph(L, 0.016 * s, st, k * 0.075 * s, -legH * 0.5, 0, 6));
    return L;
  }

  // общий «скелет»: тело, шея, голова, руки, ноги
  function biped(o) {
    const s = o.s || 1;
    const g = new THREE.Group(), eyes = [];
    const fur = fm(o.fur), belly = fm(o.belly || o.fur), st = steel();
    const legH = (o.legH || 0.72) * s, hipY = legH;
    const legL = leg(g, -0.17 * s, hipY, legH, s, o.legMat || fur, o.footMat || fur);
    const legR = leg(g, 0.17 * s, hipY, legH, s, o.legMat || fur, o.footMat || fur);
    const torsoH = 0.78 * s, body = grp(g, 0, hipY, 0);
    const pts = [[0.001, -0.06], [0.24, -0.05], [0.36, 0.06], [0.385, 0.25], [0.36, 0.48], [0.325, 0.66], [0.26, 0.78], [0.12, 0.84], [0.001, 0.85]]
      .map(p => new THREE.Vector2(p[0] * s, p[1] * s));
    U.add(body, new THREE.LatheGeometry(pts, 22), fur);
    sph(body, 0.27 * s, belly, 0, torsoH * 0.42, 0.15 * s).scale.set(1, 1.25, 0.6);
    const seam = tor(body, 0.378 * s, 0.006 * s, mat(0x0d0b0a, { roughness: 1 }), 0, 0.2 * s, 0); seam.rotation.x = Math.PI / 2;
    const seam2 = tor(body, 0.33 * s, 0.005 * s, mat(0x0d0b0a, { roughness: 1 }), 0, 0.62 * s, 0); seam2.rotation.x = Math.PI / 2;
    const hatch = box(body, 0.26 * s, 0.3 * s, 0.03 * s, st, 0, 0.42 * s, -0.365 * s); hatch.rotation.x = 0.06;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => sph(body, 0.014 * s, mat(0x9a9da2, { metalness: 0.9, roughness: 0.3 }), a * 0.105 * s, (0.42 + c * 0.125) * s, -0.385 * s, 6));
    // железная шея
    cyl(body, 0.065 * s, 0.075 * s, 0.26 * s, st, 0, 0.93 * s, 0, 10);
    for (let i = 0; i < 2; i++) { const r = tor(body, 0.075 * s, 0.014 * s, st, 0, (0.88 + i * 0.07) * s, 0); r.rotation.x = Math.PI / 2; }
    const shY = hipY + torsoH * 0.95;
    const armL = arm(g, -1, 0.4 * s, shY, s, fur, o.handMat || belly, { bare: o.bareL });
    const armR = arm(g, 1, 0.4 * s, shY, s, fur, o.handMat || belly);
    const head = grp(g, 0, shY + 0.32 * s, 0);
    const hr = (o.headR || 0.3) * s;
    sph(head, hr, fur, 0, 0, 0, 22);
    return { g, eyes, fur, belly, head, hr, armL, armR, legL, legR, body, s, shY, hipY };
  }

  // ------------------- 1. Мистер Сбой — медведь -------------------
  function bear() {
    const b = biped({ fur: 0x6e4527, belly: 0xa77a4c, s: 1.08, bareL: true });
    const { head, hr, eyes } = b;
    sph(head, 0.115, b.fur, 0.23, 0.25, 0, 12); sph(head, 0.06, b.belly, 0.23, 0.25, 0.06, 10);
    // левое ухо оторвано — торчит штырь
    cyl(head, 0.015, 0.015, 0.12, steel(), -0.22, 0.27, 0, 6).rotation.z = 0.4;
    sph(head, 0.16, b.belly, 0, -0.07, 0.23).scale.set(1.25, 0.75, 0.95);
    sph(head, 0.052, mat(0x120c0a, { roughness: 0.3 }), 0, -0.02, 0.385, 10).scale.set(1.2, 0.8, 0.8);
    const lo = { lidM: b.fur, lid: -0.55, slant: 0.35 };
    eye(head, -0.115, 0.08, 0.245, 0.066, 0x7fd6ff, eyes, lo);
    eye(head, 0.115, 0.08, 0.245, 0.066, 0x7fd6ff, eyes, lo);
    b.jaw = jaw(head, { y: -0.17, z: 0.39, w: 0.3, len: 0.27, h: 0.11, m: b.belly, teeth: 6 });
    // порванная щека с проводами
    sph(head, 0.085, mat(0x0c0a0a, { roughness: 1 }), 0.215, -0.06, 0.19, 10).scale.set(1, 1, 0.45);
    [0xd23b2c, 0xe8c23a, 0x3a7bd5].forEach((c, i) => rod(head, V(0.215, -0.06, 0.2), V(0.27 + i * 0.03, -0.22 - i * 0.04, 0.22), 0.008, mat(c)));
    // бабочка, пуговицы, цилиндр
    const red = mat(0x9c1818, { roughness: 0.5 }), blk = mat(0x0e0e10, { roughness: 0.45 });
    const bt = grp(b.g, 0, b.shY + 0.04, 0.31);
    cone(bt, 0.075, 0.15, red, -0.075, 0, 0).rotation.z = -Math.PI / 2;
    cone(bt, 0.075, 0.15, red, 0.075, 0, 0).rotation.z = Math.PI / 2;
    sph(bt, 0.035, red, 0, 0, 0.01, 8);
    [0.36, 0.2].forEach(y => sph(b.body, 0.03, blk, 0, y * 1.08, 0.335, 8));
    const hat = grp(head, 0.03, hr - 0.02, 0); hat.rotation.z = -0.12;
    cyl(hat, 0.15, 0.16, 0.24, blk, 0, 0.13, 0, 18);
    cyl(hat, 0.25, 0.25, 0.025, blk, 0, 0.01, 0, 20);
    cyl(hat, 0.163, 0.163, 0.045, red, 0, 0.045, 0, 18);
    b.anim = (t, st) => {
      if (st.frozen) { head.rotation.set(0.1, 0, 0.42); return; }
      if (Math.random() < 0.12) head.rotation.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.9);
      b.armL.rotation.x = Math.sin(t * 31) * 0.04;
    };
    return b;
  }

  // ------------------- 2. Лиса-Пиратка -------------------
  function fox() {
    const b = biped({ fur: 0xb84a1a, belly: 0xe8c9a4 });
    const { head, hr, eyes } = b;
    [-1, 1].forEach(sd => {
      const e = cone(head, 0.105, 0.3, b.fur, sd * 0.17, 0.3, 0, 4); e.rotation.z = -sd * 0.3; e.rotation.y = Math.PI / 4;
      const i = cone(head, 0.06, 0.2, mat(0x241410), sd * 0.17, 0.28, 0.035, 4); i.rotation.z = -sd * 0.3; i.rotation.y = Math.PI / 4;
    });
    // вытянутая морда
    const sn = cyl(head, 0.075, 0.15, 0.32, b.belly, 0, -0.06, 0.34, 12); sn.rotation.x = Math.PI / 2; sn.scale.x = 1.15;
    sph(head, 0.045, mat(0x0c0a0a, { roughness: 0.3 }), 0, -0.02, 0.5, 10);
    [-1, 1].forEach(sd => sph(head, 0.11, b.belly, sd * 0.15, -0.1, 0.16, 10).scale.set(1.3, 0.8, 1));
    eye(head, 0.115, 0.09, 0.235, 0.062, 0xffd23a, eyes, { lidM: b.fur, lid: -0.5, slant: 0.45 });
    b.jaw = jaw(head, { y: -0.14, z: 0.5, w: 0.2, len: 0.36, h: 0.085, m: b.belly, teeth: 7, fang: true, rest: 0.22 });
    // повязка на глазу
    const blk = mat(0x0c0c0e, { roughness: 0.6 });
    sph(head, 0.075, blk, -0.115, 0.09, 0.25, 10).scale.set(1, 1, 0.5);
    rod(head, V(-0.3, 0.2, 0.02), V(0.3, 0.0, 0.08), 0.012, blk);
    // треуголка
    const felt = mat(0x17130f, { roughness: 0.9 }), gold = mat(0xc9a13a, { metalness: 0.7, roughness: 0.4 });
    const hat = grp(head, 0, hr - 0.03, 0);
    const brim = cyl(hat, 0.37, 0.4, 0.06, felt, 0, 0.03, 0, 3); brim.rotation.y = Math.PI / 6;
    const rim = cyl(hat, 0.375, 0.375, 0.015, gold, 0, 0.065, 0, 3); rim.rotation.y = Math.PI / 6;
    cyl(hat, 0.19, 0.23, 0.17, felt, 0, 0.12, 0, 14);
    const bone = mat(0xe9e2cf);
    sph(hat, 0.04, bone, 0, 0.12, 0.22, 8); rod(hat, V(-0.05, 0.07, 0.22), V(0.05, 0.17, 0.22), 0.01, bone); rod(hat, V(0.05, 0.07, 0.22), V(-0.05, 0.17, 0.22), 0.01, bone);
    // дыра в груди, видны рёбра каркаса
    sph(b.body, 0.13, mat(0x0a0808, { roughness: 1 }), -0.12, 0.52, 0.27, 10).scale.set(1, 1.1, 0.5);
    for (let i = 0; i < 3; i++) rod(b.body, V(-0.22, 0.44 + i * 0.07, 0.3), V(-0.02, 0.46 + i * 0.07, 0.33), 0.012, steel());
    // крюк вместо кисти
    b.armR.userData.hand.visible = false;
    const stl = mat(0xb9bcc2, { metalness: 0.95, roughness: 0.22 });
    cyl(b.armR, 0.075, 0.055, 0.09, mat(0x3a2a1c), 0, -0.65, 0);
    cyl(b.armR, 0.015, 0.015, 0.1, stl, 0, -0.72, 0, 6);
    const hook = tor(b.armR, 0.085, 0.017, stl, 0.085, -0.77, 0, Math.PI * 1.25); hook.rotation.z = Math.PI * 0.95;
    // деревянная нога
    b.legL.children.forEach(c => c.visible = false);
    cyl(b.legL, 0.13, 0.12, 0.24, b.fur, 0, -0.11, 0);
    cyl(b.legL, 0.09, 0.07, 0.06, mat(0x2a1c10), 0, -0.25, 0);
    cyl(b.legL, 0.045, 0.03, 0.46, mat(0x7a5530, { roughness: 0.6 }), 0, -0.5, 0, 8);
    // хвост
    const tail = cone(b.g, 0.14, 0.62, b.fur, 0, 0.85, -0.4); tail.rotation.x = -2.2;
    sph(b.g, 0.08, b.belly, 0, 0.66, -0.64, 10);
    // цепь от левой руки до пола
    const ch = mat(0x7b7870, { metalness: 0.9, roughness: 0.35 });
    for (let i = 0; i < 12; i++) { const L = tor(b.armL, 0.035, 0.009, ch, 0.02, -0.74 - i * 0.055, -i * 0.025); L.rotation.y = i % 2 ? Math.PI / 2 : 0; }
    for (let i = 0; i < 10; i++) { const L = tor(b.g, 0.035, 0.009, ch, -0.42, 0.02, -0.2 - i * 0.06); L.rotation.x = Math.PI / 2; L.rotation.z = i % 2 ? Math.PI / 2 : 0; }
    b.anim = (t) => { b.armR.rotation.x = -0.5 + Math.sin(t * 1.3) * 0.1; head.rotation.z = Math.sin(t * 0.7) * 0.08; head.rotation.y = Math.sin(t * 0.33) * 0.15; };
    return b;
  }

  // ------------------- 3. Сова-Уборщица -------------------
  function janitor() {
    const g = new THREE.Group(), eyes = [];
    const fur = fm(0x7d6a55), face = fm(0xcdb99a), dark = fm(0x4f4234);
    const body = grp(g);
    sph(body, 0.5, fur, 0, 0.85, 0, 22).scale.set(1, 1.25, 0.9);
    sph(body, 0.38, face, 0, 0.85, 0.2, 16).scale.set(1, 1.2, 0.6);
    // перья на груди
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - (r % 2); i++) {
      const f = cone(body, 0.05, 0.11, dark, (i - (4 - (r % 2)) / 2) * 0.12, 1.3 - r * 0.09, 0.3 + r * 0.045, 5);
      f.rotation.x = Math.PI + 0.25; f.scale.z = 0.35;
    }
    // фартук
    const ap = mat(0xddd7c8, { roughness: 0.9 });
    box(body, 0.6, 0.62, 0.03, ap, 0, 0.72, 0.44).rotation.x = -0.08;
    box(body, 0.24, 0.14, 0.02, mat(0xaaa290), 0, 0.62, 0.47);
    [-1, 1].forEach(s => rod(body, V(s * 0.26, 1.02, 0.42), V(s * 0.2, 1.38, 0.2), 0.015, ap));
    sph(body, 0.06, mat(0x3a2d22, { roughness: 1 }), -0.15, 0.85, 0.455, 8).scale.set(1.2, 0.8, 0.2);   // пятно
    const head = grp(body, 0, 1.55, 0);
    sph(head, 0.36, fur, 0, 0, 0, 22);
    [-1, 1].forEach(sd => { const d = sph(head, 0.17, face, sd * 0.14, 0.02, 0.24, 16); d.scale.set(1, 1, 0.45); tor(head, 0.165, 0.014, dark, sd * 0.14, 0.02, 0.3); });
    eye(head, -0.14, 0.03, 0.3, 0.095, 0xffcf2e, eyes, { lidM: fur, lid: -0.75, slant: 0.2 });
    eye(head, 0.14, 0.03, 0.3, 0.095, 0xffcf2e, eyes, { lidM: fur, lid: -0.75, slant: 0.2 });
    const jw = beak(head, { r: 0.055, len: 0.15, y: -0.1, z: 0.33, m: mat(0xd88a1c, { roughness: 0.4 }), hook: 0.5 });
    // косынка в горошек
    const kr = mat(0xa82a2a, { roughness: 0.9, side: THREE.DoubleSide });
    const ks = new THREE.Mesh(new THREE.SphereGeometry(0.375, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.15), kr); ks.position.set(0, 0.05, -0.02); ks.rotation.x = -0.25; head.add(ks);
    cone(head, 0.07, 0.2, kr, 0.06, -0.05, -0.37).rotation.x = -2.2;
    cone(head, 0.06, 0.16, kr, -0.05, -0.08, -0.36).rotation.x = -2.5;
    for (let i = 0; i < 7; i++) sph(head, 0.022, mat(0xf0ead8), Math.cos(i * 0.9) * 0.3, 0.26 + (i % 2) * 0.05, Math.sin(i * 0.9) * 0.3 - 0.1, 6);
    // крылья
    const wingL = grp(body, -0.48, 1.1, 0), wingR = grp(body, 0.48, 1.1, 0);
    [wingL, wingR].forEach((W) => {
      sph(W, 0.18, fur, 0, -0.25, 0, 12).scale.set(0.45, 1.5, 0.9);
      for (let i = 0; i < 4; i++) { const f = cone(W, 0.05, 0.22, dark, 0, -0.5 - (i % 2) * 0.03, -0.1 + i * 0.07, 5); f.rotation.x = Math.PI; f.scale.x = 0.4; }
    });
    // лапки с когтями
    const org = mat(0xd88a1c, { roughness: 0.5 });
    [-0.15, 0.15].forEach(x => { cyl(body, 0.04, 0.04, 0.25, org, x, 0.12, 0.05); for (let i = -1; i <= 1; i++) cone(body, 0.022, 0.13, org, x + i * 0.045, 0.02, 0.13, 6).rotation.x = Math.PI / 2; });
    // метёлка
    const broom = grp(wingR, 0, -0.45, 0.2);
    cyl(broom, 0.02, 0.02, 1.3, mat(0x8a6a3a), 0, 0.2, 0, 8);
    cyl(broom, 0.05, 0.06, 0.06, mat(0x6b4322), 0, -0.44, 0, 8);
    for (let i = 0; i < 9; i++) { const st = cone(broom, 0.035, 0.34, mat(0xc9a75a, { roughness: 1 }), Math.cos(i * 0.7) * 0.06, -0.6, Math.sin(i * 0.7) * 0.06, 5); st.rotation.x = Math.PI; st.rotation.z = Math.cos(i * 0.7) * 0.2; }
    broom.rotation.z = 0.4;
    const b = { g, eyes, head, body, wingL, wingR, fur, jaw: jw };
    b.anim = (t, st) => {
      if (st.crawl) { body.rotation.x = 1.25; body.position.set(0, 0.45, -0.5); wingL.rotation.x = wingR.rotation.x = -1.1 + Math.sin(t * 4) * 0.25; head.rotation.set(-1.1, 0, Math.sin(t * 0.8) * 0.25); }
      else { body.rotation.x = 0; body.position.set(0, 0, 0); head.rotation.set(0, Math.sin(t * 0.5) * 0.5, 0); wingR.rotation.x = Math.sin(t * 2) * 0.2; wingL.rotation.x = 0; }
    };
    return b;
  }

  // ------------------- 4. Клоун-Балансёр — енот на ходулях -------------------
  function raccoon() {
    const pants = mat(0x2a63ad, { roughness: 0.9 });
    const b = biped({ fur: 0x85847d, belly: 0xcfcbc0, legH: 0.86, legMat: pants, footMat: mat(0xc9a82a, { roughness: 0.5 }) });
    const inner = b.g, outer = new THREE.Group();
    const H = 1.05; inner.position.y = H; outer.add(inner);
    // полосатые штанины
    const red = mat(0xc2372a, { roughness: 0.9 }), wht = mat(0xe8e3d6, { roughness: 0.9 });
    [b.legL, b.legR].forEach(L => { for (let i = 0; i < 6; i++) cyl(L, 0.128, 0.122, 0.07, i % 2 ? red : wht, 0, -0.08 - i * 0.135, 0); });
    // сами ходули
    const wood = mat(0x8a6238, { roughness: 0.7 }), rub = mat(0x141414, { roughness: 1 });
    const poles = grp(outer);
    [-0.17, 0.17].forEach(x => {
      cyl(poles, 0.04, 0.035, H + 0.5, wood, x, (H + 0.5) / 2, -0.09, 8);
      box(poles, 0.2, 0.04, 0.32, wood, x, H - 0.02, 0.04);
      cyl(poles, 0.05, 0.055, 0.07, rub, x, 0.035, -0.09, 8);
      for (let i = 0; i < 3; i++) cyl(poles, 0.043, 0.043, 0.05, i % 2 ? wht : red, x, 0.3 + i * 0.28, -0.09, 8);
    });
    const { head, eyes } = b, mask = fm(0x1b1a1a);
    [-1, 1].forEach(sd => { cone(head, 0.09, 0.18, b.fur, sd * 0.19, 0.27, 0).rotation.z = -sd * 0.35; cone(head, 0.05, 0.11, mat(0x2a2422), sd * 0.19, 0.265, 0.035).rotation.z = -sd * 0.35; });
    // чёрная «маска»
    [-1, 1].forEach(sd => sph(head, 0.115, mask, sd * 0.12, 0.07, 0.2, 12).scale.set(1.25, 0.8, 0.7));
    sph(head, 0.13, b.belly, 0, -0.09, 0.24).scale.set(1.05, 0.75, 1);
    sph(head, 0.062, mat(0xd4201a, { roughness: 0.25 }), 0, -0.06, 0.37, 12);   // клоунский нос
    const lo = { lidM: mask, lid: -0.35, slant: -0.25 };
    eye(head, -0.115, 0.075, 0.26, 0.056, 0xff5ab4, eyes, lo);
    eye(head, 0.115, 0.075, 0.26, 0.056, 0xff5ab4, eyes, lo);
    b.jaw = jaw(head, { y: -0.17, z: 0.36, w: 0.24, len: 0.22, h: 0.085, m: b.belly, teeth: 7, rest: 0.25 });
    // нарисованная улыбка до ушей
    [-1, 1].forEach(sd => rod(head, V(sd * 0.1, -0.16, 0.27), V(sd * 0.23, -0.06, 0.2), 0.012, mat(0xb01818)));
    // воротник и колпак
    const ruff = grp(inner, 0, b.shY + 0.07, 0);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const c = cone(ruff, 0.09, 0.2, mat(i % 2 ? 0xf2c93a : 0xd8402a, { roughness: 0.8 }), Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26, 6); c.rotation.z = Math.PI / 2; c.rotation.y = -a + Math.PI; c.scale.z = 0.6; }
    cone(head, 0.12, 0.32, mat(0x6f37b5, { roughness: 0.8 }), 0.06, 0.39, 0).rotation.z = -0.22;
    sph(head, 0.05, mat(0xf2c93a), 0.1, 0.55, 0, 8);
    [0.3, 0.14].forEach(y => sph(b.body, 0.045, mat(0xd8402a, { roughness: 0.5 }), 0, y + 0.1, 0.36, 8));   // помпоны
    // хвост в кольцах
    const tg = grp(inner, 0, b.hipY + 0.1, -0.32); tg.rotation.x = -0.6;
    for (let i = 0; i < 6; i++) cyl(tg, 0.11 - i * 0.008, 0.11 - i * 0.008, 0.11, i % 2 ? mask : b.fur, 0, -i * 0.11, 0);
    // белые перчатки
    const glove = mat(0xf2f0e8, { roughness: 0.6 });
    [b.armL, b.armR].forEach(A => A.userData.hand.traverse(o => { if (o.isMesh) o.material = glove; }));
    // всё выше ходуль — в камерах этого не видно
    b.upper = [b.body, head, ruff, tg, b.armL, b.armR];
    b.g = outer;
    b.anim = (t, st) => {
      if (st.wave > 0) { b.armR.rotation.z = 2.6 + Math.sin(t * 12) * 0.35; b.armR.rotation.x = 0; }
      else { b.armR.rotation.z = 0.12; b.armR.rotation.x = Math.sin(t * 1.1) * 0.1; }
      outer.rotation.z = Math.sin(t * 1.7) * 0.03;   // балансирует
      head.rotation.z = Math.sin(t * 0.9) * 0.2;
    };
    return b;
  }

  // ------------------- 5. Бабушка-Вязальщица — овечка -------------------
  function sheep() {
    const dk = fm(0x3c3532);
    const b = biped({ fur: 0xe2dccd, belly: 0xefeadc, s: 0.95, legMat: dk, footMat: fm(0x26211f), handMat: dk });
    const wool = fm(0xe2dccd, { roughness: 1, bumpScale: 0.03 });
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2 * 3 + (i % 3), y = b.hipY + 0.06 + (i / 34) * 0.7;
      sph(b.g, 0.13 + (i % 3) * 0.015, wool, Math.cos(a) * 0.3, y, Math.sin(a) * 0.27, 10);
    }
    const { head, eyes } = b; head.children[0].material = dk;
    head.children[0].scale.set(0.85, 1, 1.05);
    for (let i = 0; i < 11; i++) sph(head, 0.085, wool, Math.cos(i * 0.6) * 0.14 * (i % 2 ? 1 : 0.5), 0.2 + (i % 3) * 0.035, -0.06 + Math.sin(i * 0.6) * 0.1, 8);
    [-1, 1].forEach(sd => { const e = sph(head, 0.07, dk, sd * 0.3, 0.03, 0, 8); e.scale.set(1.9, 0.5, 0.9); e.rotation.z = sd * 0.5; });
    sph(head, 0.12, dk, 0, -0.1, 0.2, 12).scale.set(0.9, 0.8, 1.1);
    [-1, 1].forEach(sd => sph(head, 0.014, mat(0x0a0808), sd * 0.03, -0.06, 0.325, 6));
    const lo = { lidM: dk, lid: -1.0, slant: -0.15 };
    eye(head, -0.105, 0.065, 0.2, 0.054, 0xb6ff8a, eyes, lo);
    eye(head, 0.105, 0.065, 0.2, 0.054, 0xb6ff8a, eyes, lo);
    b.jaw = jaw(head, { y: -0.18, z: 0.32, w: 0.17, len: 0.18, h: 0.07, m: dk, teeth: 5, th: 0.035 });
    // очки
    const gl = mat(0xc9a64a, { metalness: 0.9, roughness: 0.25 });
    tor(head, 0.072, 0.008, gl, -0.105, 0.06, 0.262); tor(head, 0.072, 0.008, gl, 0.105, 0.06, 0.262);
    rod(head, V(-0.035, 0.06, 0.265), V(0.035, 0.06, 0.265), 0.006, gl);
    [-1, 1].forEach(sd => rod(head, V(sd * 0.175, 0.06, 0.25), V(sd * 0.26, 0.04, 0), 0.005, gl));
    // шаль с бахромой
    const shm = mat(0x6d357c, { roughness: 1 });
    const sh = cone(b.g, 0.46, 0.32, shm, 0, b.shY - 0.06, 0, 16); sh.scale.set(1, 1, 0.82);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cyl(b.g, 0.008, 0.008, 0.09, shm, Math.cos(a) * 0.44, b.shY - 0.25, Math.sin(a) * 0.36, 4); }
    sph(b.g, 0.035, mat(0xc9a64a, { metalness: 0.8 }), 0, b.shY - 0.03, 0.26, 8);
    // спицы и вязание в руках
    const knit = grp(b.g, 0, b.shY - 0.42, 0.42);
    const st = mat(0xd8d8d8, { metalness: 0.9, roughness: 0.2 });
    rod(knit, V(-0.25, -0.05, 0), V(0.17, 0.27, 0.08), 0.009, st);
    rod(knit, V(0.25, -0.05, 0), V(-0.17, 0.27, 0.08), 0.009, st);
    const yarnM = fm(0xd94b5c, { roughness: 1, bumpScale: 0.04 });
    box(knit, 0.3, 0.2, 0.035, yarnM, 0, -0.13, 0).rotation.x = 0.15;
    rod(knit, V(0.1, -0.22, 0), V(0.16, -0.55, -0.1), 0.006, yarnM);
    b.armL.rotation.x = b.armR.rotation.x = -0.9;
    b.armL.rotation.z = 0.5; b.armR.rotation.z = -0.5;
    b.anim = (t) => { knit.rotation.z = Math.sin(t * 6) * 0.08; head.rotation.x = 0.22 + Math.sin(t) * 0.05; head.rotation.z = Math.sin(t * 0.45) * 0.1; };
    return b;
  }

  // ------------------- 6. Дирижёр-Скрипач — павлин -------------------
  function peacock() {
    const grey = mat(0x7f858f, { roughness: 0.6 });
    const b = biped({ fur: 0x184f96, belly: 0x2470c4, s: 0.95, legMat: grey, footMat: grey });
    // фрак с фалдами
    const coat = mat(0x0f1116, { roughness: 0.6 }), white = mat(0xe8e6de, { roughness: 0.8 });
    cyl(b.body, 0.345, 0.4, 0.7, coat, 0, 0.36, -0.03, 18);
    box(b.body, 0.13, 0.34, 0.02, white, 0, 0.55, 0.335);
    [-1, 1].forEach(sd => { const l = box(b.body, 0.14, 0.4, 0.02, coat, sd * 0.13, 0.53, 0.345); l.rotation.z = sd * 0.25; const f = box(b.body, 0.2, 0.5, 0.03, coat, sd * 0.14, -0.2, -0.3); f.rotation.x = 0.25; });
    const bt = grp(b.g, 0, b.shY - 0.02, 0.33);
    cone(bt, 0.05, 0.1, white, -0.05, 0, 0).rotation.z = -Math.PI / 2; cone(bt, 0.05, 0.1, white, 0.05, 0, 0).rotation.z = Math.PI / 2;
    const { head, eyes } = b;
    head.position.y += 0.18; head.children[0].scale.set(0.75, 0.88, 0.88);
    cyl(b.g, 0.085, 0.11, 0.36, b.fur, 0, b.shY + 0.13, 0);
    const lo = { lidM: b.fur, lid: -0.6, slant: 0.5 };
    eye(head, -0.1, 0.06, 0.185, 0.05, 0xff3d3d, eyes, lo);
    eye(head, 0.1, 0.06, 0.185, 0.05, 0xff3d3d, eyes, lo);
    [-1, 1].forEach(sd => sph(head, 0.07, white, sd * 0.1, 0.0, 0.17, 8).scale.set(1.3, 0.5, 0.6));
    b.jaw = beak(head, { r: 0.05, len: 0.2, y: -0.04, z: 0.2, m: mat(0xc9a43a, { roughness: 0.4 }), hook: 0.15 });
    const crest = mat(0x1f8a5a, { emissive: 0x0a3320, emissiveIntensity: 0.5 });
    for (let i = -2; i <= 2; i++) { rod(head, V(i * 0.03, 0.22, 0), V(i * 0.085, 0.47 - Math.abs(i) * 0.03, -0.02), 0.006, b.fur); sph(head, 0.03, crest, i * 0.085, 0.48 - Math.abs(i) * 0.03, -0.02, 8); }
    // хвост-веер с «глазами»
    const tail = grp(b.g, 0, b.hipY + 0.1, -0.35);
    const fg = mat(0x176b40, { roughness: 0.6 }), spotA = mat(0x1e3fa0, { emissive: 0x15308a, emissiveIntensity: 0.5 }), spotB = mat(0xd09c22, { roughness: 0.4 }), spotC = mat(0x24c3a8, { roughness: 0.4 }), quill = mat(0xd8d4c4);
    for (let i = 0; i < 17; i++) {
      const a = -1.3 + i * (2.6 / 16);
      const f = grp(tail); f.rotation.z = a; f.rotation.x = -0.25;
      const L = 1.25 + (i % 2) * 0.16;
      rod(f, V(0, 0, 0), V(0, L, 0), 0.008, quill);
      sph(f, 0.5, fg, 0, L * 0.55, 0, 8).scale.set(0.14, L * 0.95, 0.02);
      sph(f, 0.085, spotC, 0, L - 0.08, 0.008, 10).scale.set(1, 1.3, 0.15);
      sph(f, 0.065, spotB, 0, L - 0.08, 0.014, 10).scale.set(1, 1.3, 0.15);
      sph(f, 0.04, spotA, 0, L - 0.09, 0.02, 10).scale.set(1, 1.2, 0.15);
    }
    // скрипка и смычок
    const vi = grp(b.g, -0.18, b.shY + 0.02, 0.3);
    const wood = mat(0x7a3210, { roughness: 0.3 });
    sph(vi, 0.1, wood, 0, 0, -0.06, 12).scale.set(1.1, 0.35, 1.1); sph(vi, 0.085, wood, 0, 0, 0.09, 12).scale.set(1.1, 0.35, 1.1);
    box(vi, 0.028, 0.025, 0.36, mat(0x120c0a), 0, 0.035, 0.28);
    sph(vi, 0.025, wood, 0, 0.04, 0.47, 6);
    for (let i = -1; i <= 1; i += 2) rod(vi, V(i * 0.008, 0.05, -0.1), V(i * 0.006, 0.05, 0.45), 0.002, mat(0xdddddd, { metalness: 1 }));
    vi.rotation.set(0.2, 0.5, 0.6);
    b.armL.rotation.set(-1.4, 0, -0.6);
    const bow = grp(b.armR, 0, -0.66, 0.05);
    rod(bow, V(-0.38, 0, 0.1), V(0.38, 0.05, -0.1), 0.007, mat(0x5a3a1a));
    rod(bow, V(-0.36, -0.02, 0.1), V(0.36, 0.03, -0.1), 0.003, mat(0xeeeeee));
    b.armR.rotation.set(-1.2, 0, 0.4);
    b.anim = (t, st) => {
      if (st.playing) { b.armR.rotation.z = 0.4 + Math.sin(t * 7) * 0.35; head.rotation.z = 0.3 + Math.sin(t * 3.5) * 0.08; }
      else { b.armR.rotation.z = 0.4; head.rotation.z = 0.1; }
      tail.rotation.y = Math.sin(t * 0.6) * 0.05; tail.scale.x = 1 + Math.sin(t * 0.8) * 0.03;
    };
    return b;
  }

  // ------------------- 7. Почтальон Филин -------------------
  function postman() {
    const navy = mat(0x1a2744, { roughness: 0.75 });
    const b = biped({ fur: 0x6c4a2b, belly: 0xb08a5c, s: 1.0, headR: 0.34, legMat: navy });
    const { head, hr, eyes } = b, dark = fm(0x3d2a18), brass = mat(0xd8b23a, { metalness: 0.8, roughness: 0.3 });
    // форменная куртка
    cyl(b.body, 0.345, 0.395, 0.52, navy, 0, 0.42, 0, 18);
    for (let i = 0; i < 3; i++) sph(b.body, 0.024, brass, 0, 0.26 + i * 0.14, 0.375 - i * 0.012, 8);
    [-1, 1].forEach(sd => { sph(head, 0.19, b.belly, sd * 0.14, 0.02, 0.2, 16).scale.set(1, 1, 0.45); tor(head, 0.185, 0.015, dark, sd * 0.14, 0.02, 0.27); });
    const lo = { lidM: b.fur, lid: -0.9, slant: 0.3 };
    eye(head, -0.14, 0.03, 0.27, 0.09, 0xff8a1e, eyes, lo);
    eye(head, 0.14, 0.03, 0.27, 0.09, 0xff8a1e, eyes, lo);
    b.jaw = beak(head, { r: 0.055, len: 0.15, y: -0.11, z: 0.31, m: mat(0x24201c, { roughness: 0.35 }), hook: 0.55 });
    [-1, 1].forEach(sd => { const t = cone(head, 0.07, 0.27, b.fur, sd * 0.23, 0.3, 0, 6); t.rotation.z = -sd * 0.5; });
    // фуражка
    const cap = grp(head, 0, hr - 0.05, 0.02); cap.rotation.x = -0.12;
    cyl(cap, 0.3, 0.26, 0.09, navy, 0, 0.1, 0, 18); cyl(cap, 0.26, 0.26, 0.06, mat(0x0c1222), 0, 0.03, 0, 18);
    const vz = cyl(cap, 0.24, 0.24, 0.015, mat(0x0a0a0a, { roughness: 0.2 }), 0, 0.0, 0.14, 18); vz.scale.z = 0.7;
    sph(cap, 0.045, brass, 0, 0.09, 0.27, 8).scale.z = 0.4;
    // сумка через плечо
    const lth = mat(0x6b4322, { roughness: 0.65 }), lth2 = mat(0x53331a, { roughness: 0.65 });
    const strap = tor(b.g, 0.45, 0.025, mat(0x4a3018), 0, b.shY - 0.25, 0); strap.rotation.set(0, Math.PI / 2, 0.6);
    box(b.g, 0.44, 0.34, 0.17, lth, 0.36, b.hipY + 0.05, 0.12);
    box(b.g, 0.45, 0.16, 0.18, lth2, 0.36, b.hipY + 0.16, 0.125);
    box(b.g, 0.07, 0.07, 0.02, brass, 0.36, b.hipY + 0.1, 0.22);
    const paper = mat(0xe6dcc4, { roughness: 0.9 });
    for (let i = 0; i < 4; i++) box(b.g, 0.24, 0.16, 0.008, paper, 0.28 + i * 0.045, b.hipY + 0.28, 0.07 + i * 0.03).rotation.z = 0.25 - i * 0.15;
    // письмо в руке
    box(b.armL, 0.22, 0.008, 0.15, paper, 0, -0.74, 0.07); sph(b.armL, 0.02, mat(0xa3322a), 0, -0.733, 0.07, 6).scale.y = 0.3;
    b.armL.rotation.x = -0.7;
    b.anim = (t, st) => {
      head.rotation.y = st.knock ? 0 : Math.sin(t * 0.4) * 1.1;   // совы вертят головой
      head.rotation.z = st.knock ? 0.25 : 0;
      b.armR.rotation.x = st.knock ? -1.5 + Math.abs(Math.sin(t * 9)) * 0.5 : 0;
    };
    return b;
  }

  // ------------------- 8. Садовник-Бегемот -------------------
  function hippo() {
    const ov = mat(0x35602f, { roughness: 0.85 });
    const b = biped({ fur: 0x857590, belly: 0xb3a3bb, s: 1.15, headR: 0.33, legMat: ov });
    cyl(b.body, 0.43, 0.46, 0.5, ov, 0, 0.2, 0.0, 18);
    box(b.body, 0.4, 0.34, 0.04, ov, 0, 0.62, 0.38);
    box(b.body, 0.2, 0.14, 0.02, mat(0x2a4d25), 0, 0.6, 0.405);
    const brass = mat(0xc9a13a, { metalness: 0.8, roughness: 0.4 });
    [-1, 1].forEach(sd => { rod(b.body, V(sd * 0.17, 0.78, 0.38), V(sd * 0.2, 0.98, 0.1), 0.03, ov); sph(b.body, 0.028, brass, sd * 0.17, 0.76, 0.405, 8); });
    const { head, hr, eyes } = b;
    // огромная морда
    sph(head, 0.3, b.belly, 0, -0.06, 0.27, 18).scale.set(1.3, 0.72, 1.05);
    [-1, 1].forEach(sd => { sph(head, 0.04, mat(0x1c1420, { roughness: 1 }), sd * 0.1, 0.07, 0.55, 8).scale.set(1, 0.6, 0.6); sph(head, 0.075, b.fur, sd * 0.25, 0.3, -0.02, 10); sph(head, 0.04, b.belly, sd * 0.25, 0.3, 0.03, 8); });
    const lo = { lidM: b.fur, lid: -0.85, slant: 0.3 };
    eye(head, -0.14, 0.17, 0.24, 0.056, 0x9cff3a, eyes, lo);
    eye(head, 0.14, 0.17, 0.24, 0.056, 0x9cff3a, eyes, lo);
    b.jaw = jaw(head, { y: -0.24, z: 0.6, w: 0.6, len: 0.5, h: 0.15, m: b.belly, teeth: 6, th: 0.06, tusk: true, rest: 0.12 });
    // соломенная шляпа с ромашкой
    const straw = fm(0xd4b254, { roughness: 1, bumpScale: 0.03 });
    const hat = grp(head, 0, hr - 0.03, 0); hat.rotation.x = -0.1;
    cyl(hat, 0.58, 0.6, 0.025, straw, 0, 0, 0, 22);
    cyl(hat, 0.25, 0.29, 0.21, straw, 0, 0.1, 0, 16);
    cyl(hat, 0.295, 0.295, 0.055, mat(0x9c2e26, { roughness: 0.8 }), 0, 0.03, 0, 16);
    for (let i = 0; i < 9; i++) { const a = i * 0.7; rod(hat, V(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5), V(Math.cos(a) * 0.66, -0.02 - (i % 3) * 0.02, Math.sin(a) * 0.66), 0.006, straw); }
    sph(hat, 0.05, mat(0xe8d43a), 0.2, 0.06, 0.25, 8); for (let i = 0; i < 6; i++) sph(hat, 0.035, mat(0xf2f0e8), 0.2 + Math.cos(i) * 0.06, 0.06 + Math.sin(i) * 0.06, 0.245, 6);
    // огромные ножницы
    const sc = grp(b.armR, 0, -0.76, 0.15);
    const stl = mat(0xc4c8ce, { metalness: 0.95, roughness: 0.2 }), hnd = mat(0x9c2e26, { roughness: 0.5 });
    const bl1 = grp(sc), bl2 = grp(sc);
    [bl1, bl2].forEach((B, k) => {
      box(B, 0.07, 0.015, 1.0, stl, 0, k * 0.018, 0.52);
      const tip = cone(B, 0.035, 0.14, stl, 0, k * 0.018, 1.08, 4); tip.rotation.x = Math.PI / 2; tip.scale.z = 0.25;
      tor(B, 0.075, 0.02, hnd, (k ? -1 : 1) * 0.06, k * 0.018, -0.1).rotation.x = Math.PI / 2;
    });
    sph(sc, 0.025, mat(0x333333, { metalness: 1 }), 0, 0.02, 0.02, 8);
    b.armR.rotation.x = -0.5;
    b.anim = (t, st) => {
      const o = st.snip ? Math.abs(Math.sin(t * 2.2)) * 0.32 : 0.15;
      bl1.rotation.y = o; bl2.rotation.y = -o;
      head.rotation.y = Math.sin(t * 0.3) * 0.2;
    };
    return b;
  }

  // ------------------- 9. Акробат-Обезьянка -------------------
  function monkeyBody(furC, faceC, s) {
    const b = biped({ fur: furC, belly: faceC, s, legH: 0.55, headR: 0.27 });
    const fur = b.fur, face = b.belly;
    const { head, eyes } = b;
    sph(head, 0.2, face, 0, -0.03, 0.15).scale.set(1.1, 1, 0.7);
    sph(head, 0.14, face, 0, -0.11, 0.2).scale.set(1.2, 0.8, 0.9);
    [-1, 1].forEach(sd => { sph(head, 0.11, fur, sd * 0.28, 0.03, 0, 10).scale.set(0.5, 1, 1); sph(head, 0.07, face, sd * 0.3, 0.03, 0.02, 8).scale.set(0.4, 1, 1); sph(head, 0.012, mat(0x0a0808), sd * 0.03, -0.07, 0.325, 6); });
    const lo = { lidM: fur, lid: -0.4, slant: 0.3 };
    eye(head, -0.085, 0.05, 0.235, 0.052, 0xffe14a, eyes, lo);
    eye(head, 0.085, 0.05, 0.235, 0.052, 0xffe14a, eyes, lo);
    b.jaw = jaw(head, { y: -0.19, z: 0.33, w: 0.24, len: 0.2, h: 0.08, m: face, teeth: 7, fang: true, rest: 0.3 });
    // длинные руки
    [b.armL, b.armR].forEach(A => { A.scale.y = 1.35; });
    const curve = new THREE.CatmullRomCurve3([V(0, 0.6 * s, -0.25), V(0, 0.4, -0.6), V(0, 0.8, -0.9), V(0, 1.2, -0.75), V(0, 1.15, -0.55), V(0, 1.02, -0.58)]);
    b.g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.035, 6), fur));
    return b;
  }
  function monkey() {
    const b = monkeyBody(0x6b4728, 0xe2c193, 0.82);
    const st = mat(0xc2372a, { roughness: 0.85 }), wt = mat(0xece6d8, { roughness: 0.85 });
    for (let i = 0; i < 5; i++) cyl(b.body, (0.385 - i * 0.012) * 0.83, (0.39 - i * 0.004) * 0.83, 0.085, i % 2 ? wt : st, 0, 0.18 + i * 0.085, 0, 18);
    const fez = grp(b.head, 0, 0.25, 0); fez.rotation.z = 0.2;
    cyl(fez, 0.1, 0.13, 0.14, mat(0xb52a22, { roughness: 0.8 }), 0, 0.06, 0, 14);
    rod(fez, V(0, 0.13, 0), V(0.12, 0.04, 0), 0.006, mat(0xe8c23a)); sph(fez, 0.022, mat(0xe8c23a), 0.12, 0.03, 0, 6);
    b.anim = (t, st2) => {
      if (st2.hang) {
        b.g.rotation.z = Math.PI;
        const k = Math.abs(Math.sin(t * 7));
        b.armL.rotation.x = b.armR.rotation.x = -1.3 - k * 0.3;   // стучит ладошками
        b.armL.rotation.z = -0.3; b.armR.rotation.z = 0.3;
        b.head.rotation.set(Math.sin(t * 2) * 0.1, 0, Math.sin(t * 0.9) * 0.3);
      } else if (st2.crawl) {
        b.g.rotation.z = 0; b.g.rotation.x = 1.4;
        b.armL.rotation.x = -2.2 + Math.sin(t * 5) * 0.4; b.armR.rotation.x = -2.2 - Math.sin(t * 5) * 0.4;
        b.head.rotation.set(-1.2, 0, 0);
      } else {
        b.g.rotation.set(0, b.g.rotation.y, 0);
        b.armL.rotation.x = Math.sin(t * 2) * 0.2; b.armR.rotation.x = -Math.sin(t * 2) * 0.2;
        b.head.rotation.set(0, 0, Math.sin(t * 0.8) * 0.15);
      }
    };
    return b;
  }

  // ------------------- 10. Теневой Жонглёр -------------------
  function shadow() {
    const trans = new THREE.MeshStandardMaterial({ color: 0x33244f, emissive: 0x24163f, emissiveIntensity: 0.6, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.6 });
    const b = monkeyBody(0x3a2a5c, 0x3a2a5c, 1.0);
    b.eyes.forEach(e => { e.color.setHex(0xf0e8ff); e.emissive.setHex(0xf0e8ff); e.transparent = true; e.emissiveIntensity = 1.4; e.depthWrite = false; });
    b.trans = trans;
    cyl(b.head, 0.14, 0.15, 0.3, trans, 0, 0.38, 0); cyl(b.head, 0.25, 0.25, 0.02, trans, 0, 0.24, 0);
    const balls = [];
    const bm = [0xff6a6a, 0x6affc8, 0xffe06a].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8, transparent: true, opacity: 0.6, depthWrite: false }));
    for (let i = 0; i < 3; i++) balls.push(sph(b.g, 0.07, bm[i], 0, 1.6, 0.4, 10));
    b.ballMats = bm;
    b.g.traverse(o => { if (o.isMesh && !b.eyes.includes(o.material) && !bm.includes(o.material)) o.material = trans; });
    b.armL.rotation.x = b.armR.rotation.x = -1.1;
    b.anim = (t) => {
      balls.forEach((bl, i) => {
        const a = t * 4 + i * (Math.PI * 2 / 3);
        bl.position.set(Math.cos(a) * 0.3, 1.55 + Math.max(0, Math.sin(a)) * 0.55, 0.5);
      });
      b.armL.rotation.x = -1.1 + Math.sin(t * 8) * 0.15; b.armR.rotation.x = -1.1 - Math.sin(t * 8) * 0.15;
      b.head.rotation.z = Math.sin(t * 1.3) * 0.25;
    };
    b.setOpacity = (o) => {
      trans.opacity = o; b.eyes.forEach(e => e.opacity = Math.min(1, o * 2)); bm.forEach(m => m.opacity = Math.min(1, o * 1.2));
      b.g.visible = o > 0.01;
    };
    return b;
  }

  const LIST = { bear, fox, janitor, raccoon, sheep, peacock, postman, hippo, monkey, shadow };
  function make(id) {
    const m = LIST[id]();
    const solid = id !== 'shadow';
    m.g.traverse(o => { if (o.isMesh) { o.userData.ch = id; o.castShadow = solid; o.receiveShadow = solid; } });
    m.setGlow = (k) => m.eyes.forEach(e => e.emissiveIntensity = k);
    const inner = m.anim || (() => {});
    m.anim = (t, st) => {
      inner(t, st);
      if (m.jaw) m.jaw.rotation.x = st.scare ? 0.75 + Math.sin(t * 9) * 0.2 : m.jaw.userData.rest + Math.max(0, Math.sin(t * 0.7 + id.length)) * 0.05;
    };
    return m;
  }
  return { make, IDS: Object.keys(LIST) };
})();
