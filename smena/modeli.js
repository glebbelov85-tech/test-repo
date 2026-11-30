// «Ночная смена» — модели десяти аниматроников из простых фигур (смотрят вдоль +Z, ноги на y=0).
'use strict';
const U = (() => {
  const cache = {};
  function mat(color, o = {}) {
    const key = color + JSON.stringify(o);
    if (!o.unique && cache[key]) return cache[key];
    const m = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0.05 }, o));
    delete m.unique;
    if (!o.unique) cache[key] = m;
    return m;
  }
  function add(parent, geo, m, x = 0, y = 0, z = 0) {
    const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); parent.add(me); return me;
  }
  const box = (p, w, h, d, m, x, y, z) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const sph = (p, r, m, x, y, z, seg = 16) => add(p, new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.75 | 0)), m, x, y, z);
  const cyl = (p, rt, rb, h, m, x, y, z, seg = 14) => add(p, new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z);
  const cone = (p, r, h, m, x, y, z, seg = 12) => add(p, new THREE.ConeGeometry(r, h, seg), m, x, y, z);
  const tor = (p, r, t, m, x, y, z, arc = Math.PI * 2) => add(p, new THREE.TorusGeometry(r, t, 8, 20, arc), m, x, y, z);
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
  // палка между двумя точками
  function rod(p, a, b, r, m) {
    const d = new THREE.Vector3().subVectors(b, a), L = d.length();
    const me = cyl(p, r, r, L, m, 0, 0, 0, 8);
    me.position.copy(a).addScaledVector(d, 0.5);
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return me;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  }
  return { mat, add, box, sph, cyl, cone, tor, grp, rod, canvasTex };
})();

const MODELI = (() => {
  const { mat, box, sph, cyl, cone, tor, grp, rod } = U;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // глаз: белок + светящийся зрачок
  function eye(p, x, y, z, r, iris, eyeMats) {
    const w = sph(p, r, mat(0xf2efe6, { roughness: 0.3 }), x, y, z, 12);
    const em = new THREE.MeshStandardMaterial({ color: iris, emissive: iris, emissiveIntensity: 0.4, roughness: 0.3 });
    eyeMats.push(em);
    sph(p, r * 0.5, em, x + (x > 0 ? 0.002 : -0.002), y, z + r * 0.75, 10);
    return w;
  }

  // общий «скелет»: тело, голова, руки, ноги
  function biped(o) {
    const s = o.s || 1;
    const g = new THREE.Group(), eyes = [];
    const fur = mat(o.fur), belly = mat(o.belly || o.fur);
    const legH = (o.legH || 0.72) * s, hipY = legH;
    const legL = grp(g, -0.17 * s, hipY, 0), legR = grp(g, 0.17 * s, hipY, 0);
    [legL, legR].forEach(L => {
      cyl(L, 0.12 * s, 0.11 * s, legH, o.legMat || fur, 0, -legH / 2, 0);
      box(L, 0.24 * s, 0.1 * s, 0.34 * s, o.footMat || fur, 0, -legH + 0.05 * s, 0.07 * s);
    });
    const torsoH = 0.78 * s, body = grp(g, 0, hipY, 0);
    cyl(body, 0.31 * s, 0.37 * s, torsoH, fur, 0, torsoH / 2, 0);
    sph(body, 0.37 * s, fur, 0, 0.02 * s, 0).scale.set(1, 0.55, 1);
    sph(body, 0.31 * s, fur, 0, torsoH, 0).scale.set(1, 0.5, 1);
    sph(body, 0.27 * s, belly, 0, torsoH * 0.42, 0.14 * s).scale.set(1, 1.25, 0.6);
    const shY = hipY + torsoH * 0.95;
    const arm = (side) => {
      const A = grp(g, side * 0.4 * s, shY, 0);
      sph(A, 0.11 * s, fur, 0, 0, 0, 10);
      cyl(A, 0.09 * s, 0.08 * s, 0.62 * s, fur, 0, -0.31 * s, 0);
      sph(A, 0.1 * s, o.handMat || belly, 0, -0.64 * s, 0, 10);
      A.rotation.z = side * 0.12;
      return A;
    };
    const armL = arm(-1), armR = arm(1);
    const head = grp(g, 0, shY + 0.32 * s, 0);
    const hr = (o.headR || 0.3) * s;
    sph(head, hr, fur, 0, 0, 0, 20);
    return { g, eyes, fur, belly, head, hr, armL, armR, legL, legR, body, s, shY, hipY };
  }

  // ------------------- 1. Мистер Сбой — медведь -------------------
  function bear() {
    const b = biped({ fur: 0x6e4527, belly: 0xa77a4c, s: 1.08 });
    const { head, hr, eyes } = b;
    [-1, 1].forEach(sd => { sph(head, 0.11, b.fur, sd * 0.22, 0.25, 0, 12); sph(head, 0.06, b.belly, sd * 0.22, 0.25, 0.05, 10); });
    sph(head, 0.15, b.belly, 0, -0.09, 0.24).scale.set(1.2, 0.8, 0.9);
    sph(head, 0.05, mat(0x1a1210), 0, -0.04, 0.37, 10);
    eye(head, -0.11, 0.07, 0.25, 0.065, 0x7fd6ff, eyes);
    eye(head, 0.11, 0.07, 0.25, 0.065, 0x7fd6ff, eyes);
    // порванная щека с проводами
    sph(head, 0.09, mat(0x161616), 0.2, -0.05, 0.2, 10).scale.set(1, 1, 0.4);
    [0xd23b2c, 0xe8c23a, 0x3a7bd5].forEach((c, i) => rod(head, V(0.2, -0.05, 0.22), V(0.27 + i * 0.03, -0.2 - i * 0.04, 0.24), 0.008, mat(c)));
    // бабочка и шляпа
    const red = mat(0xa31d1d);
    const bt = U.grp(b.g, 0, b.shY + 0.05, 0.3);
    cone(bt, 0.07, 0.14, red, -0.07, 0, 0).rotation.z = -Math.PI / 2;
    cone(bt, 0.07, 0.14, red, 0.07, 0, 0).rotation.z = Math.PI / 2;
    cyl(head, 0.15, 0.15, 0.22, mat(0x111111), 0, hr + 0.1, 0);
    cyl(head, 0.24, 0.24, 0.025, mat(0x111111), 0, hr - 0.01, 0);
    cyl(head, 0.152, 0.152, 0.04, red, 0, hr + 0.02, 0);
    b.anim = (t, st) => {
      if (st.frozen) { head.rotation.set(0, 0, 0.35); return; }
      if (Math.random() < 0.12) head.rotation.set((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.9);
    };
    return b;
  }

  // ------------------- 2. Лиса-Пиратка -------------------
  function fox() {
    const b = biped({ fur: 0xc0531f, belly: 0xf0d3b0 });
    const { head, hr, eyes } = b;
    [-1, 1].forEach(sd => { const e = cone(head, 0.1, 0.28, b.fur, sd * 0.16, 0.3, 0); e.rotation.z = -sd * 0.3; });
    const sn = cone(head, 0.12, 0.3, b.belly, 0, -0.07, 0.3); sn.rotation.x = Math.PI / 2;
    sph(head, 0.04, mat(0x111111), 0, -0.07, 0.46, 10);
    eye(head, 0.11, 0.08, 0.23, 0.06, 0xffd23a, eyes);
    // повязка на глазу
    box(head, 0.12, 0.1, 0.03, mat(0x111111), -0.11, 0.08, 0.27);
    rod(head, V(-0.3, 0.18, 0), V(0.3, 0.02, 0.05), 0.012, mat(0x111111));
    // треуголка
    const hat = cyl(head, 0.36, 0.36, 0.07, mat(0x1b1714), 0, hr + 0.02, 0, 3); hat.rotation.y = Math.PI / 6;
    cyl(head, 0.2, 0.22, 0.16, mat(0x1b1714), 0, hr + 0.1, 0);
    box(head, 0.08, 0.06, 0.02, mat(0xe9e2cf), 0, hr + 0.1, 0.21);
    // крюк вместо кисти
    b.armR.children[2].visible = false;
    const steel = mat(0xb9bcc2, { metalness: 0.9, roughness: 0.3 });
    cyl(b.armR, 0.07, 0.05, 0.08, mat(0x3a2a1c), 0, -0.64, 0);
    const hook = tor(b.armR, 0.08, 0.016, steel, 0.06, -0.76, 0, Math.PI * 1.3); hook.rotation.y = Math.PI / 2;
    // деревянная нога
    b.legL.children.forEach(c => c.visible = false);
    cyl(b.legL, 0.13, 0.13, 0.22, b.fur, 0, -0.1, 0);
    cyl(b.legL, 0.04, 0.03, 0.55, mat(0x7a5530), 0, -0.45, 0);
    // хвост
    const tail = cone(b.g, 0.13, 0.6, b.fur, 0, 0.85, -0.38); tail.rotation.x = -2.2;
    sph(b.g, 0.07, b.belly, 0, 0.66, -0.62, 10);
    // цепь от левой руки до пола
    const ch = mat(0x77746e, { metalness: 0.8, roughness: 0.4 });
    for (let i = 0; i < 12; i++) {
      const L = tor(b.armL, 0.035, 0.009, ch, 0.02, -0.7 - i * 0.055, -i * 0.025); L.rotation.y = i % 2 ? Math.PI / 2 : 0;
    }
    for (let i = 0; i < 10; i++) {
      const L = tor(b.g, 0.035, 0.009, ch, -0.42, 0.02, -0.2 - i * 0.06); L.rotation.x = Math.PI / 2; L.rotation.z = i % 2 ? Math.PI / 2 : 0;
    }
    b.anim = (t) => { b.armR.rotation.x = -0.4 + Math.sin(t * 1.3) * 0.1; head.rotation.z = Math.sin(t * 0.7) * 0.08; };
    return b;
  }

  // ------------------- 3. Сова-Уборщица -------------------
  function janitor() {
    const g = new THREE.Group(), eyes = [];
    const fur = mat(0x7d6a55), face = mat(0xcdb99a);
    const body = U.grp(g);
    sph(body, 0.5, fur, 0, 0.85, 0, 20).scale.set(1, 1.25, 0.9);
    sph(body, 0.38, face, 0, 0.85, 0.2, 16).scale.set(1, 1.2, 0.6);
    // фартук
    box(body, 0.6, 0.62, 0.03, mat(0xe8e4da), 0, 0.72, 0.43).rotation.x = -0.08;
    box(body, 0.22, 0.13, 0.02, mat(0xb9b2a2), 0, 0.62, 0.46);
    const head = U.grp(body, 0, 1.55, 0);
    sph(head, 0.36, fur, 0, 0, 0, 20);
    sph(head, 0.3, face, 0, -0.02, 0.15, 16).scale.set(1.15, 1, 0.6);
    eye(head, -0.13, 0.03, 0.28, 0.1, 0xffcf2e, eyes);
    eye(head, 0.13, 0.03, 0.28, 0.1, 0xffcf2e, eyes);
    const bk = cone(head, 0.05, 0.13, mat(0xe0901f), 0, -0.1, 0.37); bk.rotation.x = Math.PI / 2 + 0.4;
    // косынка
    const ks = sph(head, 0.37, mat(0xb52f2f), 0, 0.06, -0.02, 16); ks.scale.set(1, 0.75, 1);
    ks.geometry = new THREE.SphereGeometry(0.37, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.1);
    cone(head, 0.06, 0.16, mat(0xb52f2f), 0.05, 0.05, -0.38).rotation.x = -1.9;
    // крылья
    const wingL = U.grp(body, -0.48, 1.1, 0), wingR = U.grp(body, 0.48, 1.1, 0);
    [wingL, wingR].forEach((W, i) => { sph(W, 0.18, fur, 0, -0.25, 0, 12).scale.set(0.45, 1.5, 0.9); });
    // лапки
    [-0.15, 0.15].forEach(x => cyl(body, 0.04, 0.04, 0.25, mat(0xe0901f), x, 0.1, 0.05));
    // метёлка
    const broom = U.grp(wingR, 0, -0.45, 0.2);
    cyl(broom, 0.02, 0.02, 1.3, mat(0x8a6a3a), 0, 0.2, 0);
    cone(broom, 0.13, 0.32, mat(0xc9a75a), 0, -0.55, 0).rotation.x = Math.PI;
    broom.rotation.z = 0.4;
    const b = { g, eyes, head, body, wingL, wingR, fur };
    b.anim = (t, st) => {
      if (st.crawl) { body.rotation.x = 1.25; body.position.set(0, 0.45, -0.5); wingL.rotation.x = wingR.rotation.x = -1.1 + Math.sin(t * 4) * 0.25; head.rotation.x = -1.1; }
      else { body.rotation.x = 0; body.position.set(0, 0, 0); head.rotation.x = 0; head.rotation.y = Math.sin(t * 0.5) * 0.5; wingR.rotation.x = Math.sin(t * 2) * 0.2; }
    };
    return b;
  }

  // ------------------- 4. Клоун-Балансёр — енот на ходулях -------------------
  function raccoon() {
    const b = biped({ fur: 0x85847d, belly: 0xcfcbc0, legH: 1.95, legMat: mat(0x2d6fbf), footMat: mat(0xd9c13a) });
    // полосатые ходули — поверх «ног»
    const red = mat(0xd23b2c), wht = mat(0xf0ece2);
    [b.legL, b.legR].forEach(L => { for (let i = 0; i < 8; i++) cyl(L, 0.125, 0.125, 0.12, i % 2 ? red : wht, 0, -0.2 - i * 0.22, 0); });
    const { head, eyes } = b;
    [-1, 1].forEach(sd => cone(head, 0.09, 0.18, b.fur, sd * 0.19, 0.27, 0).rotation.z = -sd * 0.35);
    box(head, 0.5, 0.13, 0.12, mat(0x1d1d1d), 0, 0.06, 0.22);
    sph(head, 0.13, b.belly, 0, -0.1, 0.24).scale.set(1, 0.75, 1);
    sph(head, 0.06, mat(0xe0261d), 0, -0.08, 0.36, 10);
    eye(head, -0.11, 0.07, 0.26, 0.055, 0xff5ab4, eyes);
    eye(head, 0.11, 0.07, 0.26, 0.055, 0xff5ab4, eyes);
    // клоунский воротник и колпачок
    const ruff = tor(b.g, 0.3, 0.07, mat(0xf4d03f), 0, b.shY + 0.08, 0); ruff.rotation.x = Math.PI / 2;
    cone(head, 0.12, 0.3, mat(0x7b3fc4), 0.05, 0.38, 0).rotation.z = -0.2;
    sph(head, 0.05, mat(0xf4d03f), 0.08, 0.53, 0, 8);
    // хвост в кольцах
    const tg = U.grp(b.g, 0, b.hipY + 0.1, -0.32); tg.rotation.x = -0.6;
    for (let i = 0; i < 6; i++) cyl(tg, 0.11, 0.11, 0.11, i % 2 ? mat(0x2a2a2a) : b.fur, 0, -i * 0.11, 0);
    // белая перчатка для приветствия
    b.armR.children[2].material = mat(0xf7f7f2);
    // всё выше ходуль — в камерах этого не видно
    b.upper = [b.body, head, ruff, tg, b.armL];
    b.anim = (t, st) => {
      if (st.wave > 0) { b.armR.rotation.z = 2.6 + Math.sin(t * 12) * 0.35; b.armR.rotation.x = 0; }
      else { b.armR.rotation.z = 0.12; b.armR.rotation.x = Math.sin(t * 1.1) * 0.1; }
      b.g.rotation.z = Math.sin(t * 1.7) * 0.025;   // балансирует
    };
    return b;
  }

  // ------------------- 5. Бабушка-Вязальщица — овечка -------------------
  function sheep() {
    const b = biped({ fur: 0xece7da, belly: 0xf6f2e8, s: 0.95 });
    const wool = b.fur;
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, y = b.hipY + 0.1 + (i % 4) * 0.2;
      sph(b.g, 0.14, wool, Math.cos(a) * 0.33, y, Math.sin(a) * 0.3, 10);
    }
    const { head, eyes } = b; head.children[0].material = mat(0x3c3532);
    head.children[0].scale.set(0.85, 1, 1.1);
    for (let i = 0; i < 9; i++) sph(head, 0.09, wool, (i % 3 - 1) * 0.11, 0.2 + (i / 3 | 0) * 0.04, -0.05 + (i / 3 | 0) * 0.04, 8);
    [-1, 1].forEach(sd => sph(head, 0.07, mat(0x3c3532), sd * 0.3, 0.05, 0, 8).scale.set(1.8, 0.6, 0.8));
    eye(head, -0.1, 0.06, 0.22, 0.055, 0xb6ff8a, eyes);
    eye(head, 0.1, 0.06, 0.22, 0.055, 0xb6ff8a, eyes);
    const gl = mat(0xc9a64a, { metalness: 0.8, roughness: 0.3 });
    tor(head, 0.07, 0.008, gl, -0.1, 0.06, 0.27); tor(head, 0.07, 0.008, gl, 0.1, 0.06, 0.27);
    // шаль
    const sh = cone(b.g, 0.45, 0.3, mat(0x7a3d8a), 0, b.shY - 0.05, 0); sh.scale.set(1, 1, 0.8);
    // спицы и вязание в руках
    const knit = U.grp(b.g, 0, b.shY - 0.42, 0.42);
    const st = mat(0xd8d8d8, { metalness: 0.8 });
    rod(knit, V(-0.25, -0.05, 0), V(0.15, 0.25, 0.08), 0.01, st);
    rod(knit, V(0.25, -0.05, 0), V(-0.15, 0.25, 0.08), 0.01, st);
    box(knit, 0.3, 0.18, 0.04, mat(0xd94b5c), 0, -0.12, 0);
    b.armL.rotation.x = b.armR.rotation.x = -0.9;
    b.armL.rotation.z = 0.5; b.armR.rotation.z = -0.5;
    b.anim = (t) => { knit.rotation.z = Math.sin(t * 6) * 0.08; head.rotation.x = 0.25 + Math.sin(t) * 0.05; };
    return b;
  }

  // ------------------- 6. Дирижёр-Скрипач — павлин -------------------
  function peacock() {
    const b = biped({ fur: 0x1d5aa6, belly: 0x2d7bd0, s: 0.95, legMat: mat(0x8a8f99), footMat: mat(0x8a8f99) });
    // фрак
    const coat = mat(0x14161c);
    cyl(b.body, 0.33, 0.39, 0.7, coat, 0, 0.36, -0.02);
    box(b.body, 0.12, 0.3, 0.02, mat(0xf0f0f0), 0, 0.55, 0.33);
    const { head, eyes } = b;
    head.position.y += 0.18; head.children[0].scale.set(0.75, 0.85, 0.85);
    cyl(b.g, 0.09, 0.11, 0.35, b.fur, 0, b.shY + 0.12, 0);
    const bk = cone(head, 0.05, 0.18, mat(0xd8b23a), 0, -0.03, 0.28); bk.rotation.x = Math.PI / 2;
    eye(head, -0.1, 0.06, 0.18, 0.05, 0xff3d3d, eyes);
    eye(head, 0.1, 0.06, 0.18, 0.05, 0xff3d3d, eyes);
    for (let i = -1; i <= 1; i++) { rod(head, V(i * 0.05, 0.2, 0), V(i * 0.12, 0.45, 0), 0.008, b.fur); sph(head, 0.035, mat(0x1f8a5a), i * 0.12, 0.46, 0, 8); }
    // хвост-веер
    const tail = U.grp(b.g, 0, b.hipY + 0.1, -0.35);
    const fg = mat(0x1d7a4a), spotA = mat(0x1e3fa0, { emissive: 0x112266, emissiveIntensity: 0.3 }), spotB = mat(0xd9a72a);
    for (let i = 0; i < 15; i++) {
      const a = -1.25 + i * (2.5 / 14);
      const f = U.grp(tail); f.rotation.z = a; f.rotation.x = -0.25;
      box(f, 0.13, 1.35, 0.02, fg, 0, 0.7, 0);
      sph(f, 0.075, spotB, 0, 1.25, 0.012, 10).scale.set(1, 1.3, 0.2);
      sph(f, 0.045, spotA, 0, 1.25, 0.02, 10).scale.set(1, 1.3, 0.2);
    }
    // скрипка и смычок
    const vi = U.grp(b.g, -0.18, b.shY + 0.02, 0.3);
    const wood = mat(0x7a3612, { roughness: 0.4 });
    sph(vi, 0.12, wood, 0, 0, 0, 12).scale.set(1, 0.35, 1.5);
    box(vi, 0.03, 0.03, 0.32, mat(0x1a1210), 0, 0.03, 0.3);
    vi.rotation.set(0.2, 0.5, 0.6);
    b.armL.rotation.set(-1.4, 0, -0.6);
    const bow = U.grp(b.armR, 0, -0.62, 0.05);
    rod(bow, V(-0.35, 0, 0.1), V(0.35, 0.05, -0.1), 0.007, mat(0x5a3a1a));
    b.armR.rotation.set(-1.2, 0, 0.4);
    b.anim = (t, st) => {
      if (st.playing) { b.armR.rotation.z = 0.4 + Math.sin(t * 7) * 0.35; head.rotation.z = 0.3 + Math.sin(t * 3.5) * 0.08; }
      else { b.armR.rotation.z = 0.4; head.rotation.z = 0.1; }
      tail.rotation.y = Math.sin(t * 0.6) * 0.05;
    };
    return b;
  }

  // ------------------- 7. Почтальон Филин -------------------
  function postman() {
    const b = biped({ fur: 0x6c4a2b, belly: 0xb08a5c, s: 1.0, headR: 0.34 });
    const { head, hr, eyes } = b;
    sph(head, 0.27, b.belly, 0, -0.03, 0.14).scale.set(1.2, 1, 0.6);
    eye(head, -0.12, 0.04, 0.27, 0.09, 0xff8a1e, eyes);
    eye(head, 0.12, 0.04, 0.27, 0.09, 0xff8a1e, eyes);
    const bk = cone(head, 0.05, 0.13, mat(0x2b2b2b), 0, -0.1, 0.34); bk.rotation.x = Math.PI / 2 + 0.4;
    [-1, 1].forEach(sd => { const t = cone(head, 0.07, 0.25, b.fur, sd * 0.22, 0.3, 0); t.rotation.z = -sd * 0.45; });
    // фуражка
    const navy = mat(0x1d2b4a);
    cyl(head, 0.27, 0.25, 0.12, navy, 0, hr - 0.02, 0);
    box(head, 0.3, 0.02, 0.16, mat(0x111111), 0, hr - 0.07, 0.24).rotation.x = 0.2;
    box(head, 0.08, 0.06, 0.01, mat(0xd8b23a, { metalness: 0.7 }), 0, hr, 0.26);
    // сумка через плечо
    const strap = tor(b.g, 0.45, 0.025, mat(0x4a3018), 0, b.shY - 0.25, 0); strap.rotation.set(0, Math.PI / 2, 0.6);
    const bag = box(b.g, 0.42, 0.34, 0.16, mat(0x6b4322), 0.36, b.hipY + 0.05, 0.12);
    box(b.g, 0.42, 0.14, 0.17, mat(0x5a361a), 0.36, b.hipY + 0.17, 0.125);
    for (let i = 0; i < 3; i++) box(b.g, 0.24, 0.16, 0.01, mat(0xece2c8), 0.3 + i * 0.03, b.hipY + 0.28, 0.08 + i * 0.03).rotation.z = 0.2 - i * 0.15;
    // письмо в руке
    const letter = box(b.armL, 0.2, 0.01, 0.14, mat(0xece2c8), 0, -0.68, 0.06);
    b.armL.rotation.x = -0.7;
    b.anim = (t, st) => {
      head.rotation.y = st.knock ? 0 : Math.sin(t * 0.4) * 0.9;   // совы вертят головой
      b.armR.rotation.x = st.knock ? -1.5 + Math.abs(Math.sin(t * 9)) * 0.5 : 0;
    };
    return b;
  }

  // ------------------- 8. Садовник-Бегемот -------------------
  function hippo() {
    const b = biped({ fur: 0x8a7a94, belly: 0xb9a9c1, s: 1.15, headR: 0.33, legMat: mat(0x3d6b3a) });
    const ov = mat(0x3d6b3a);
    cyl(b.body, 0.36, 0.4, 0.55, ov, 0, 0.26, 0.0);
    box(b.body, 0.36, 0.3, 0.04, ov, 0, 0.6, 0.33);
    [-1, 1].forEach(sd => box(b.body, 0.06, 0.4, 0.04, ov, sd * 0.15, 0.85, 0.3));
    const { head, hr, eyes } = b;
    sph(head, 0.28, b.belly, 0, -0.1, 0.24).scale.set(1.25, 0.85, 1);
    [-1, 1].forEach(sd => { sph(head, 0.035, mat(0x2a2030), sd * 0.09, -0.02, 0.5, 8); sph(head, 0.07, b.fur, sd * 0.24, 0.28, -0.02, 8); });
    box(head, 0.06, 0.05, 0.02, mat(0xf3f0e4), -0.08, -0.25, 0.48); box(head, 0.06, 0.05, 0.02, mat(0xf3f0e4), 0.08, -0.25, 0.48);
    eye(head, -0.13, 0.12, 0.25, 0.055, 0x9cff3a, eyes);
    eye(head, 0.13, 0.12, 0.25, 0.055, 0x9cff3a, eyes);
    // соломенная шляпа
    const straw = mat(0xd9b85a, { roughness: 0.95 });
    cyl(head, 0.55, 0.55, 0.03, straw, 0, hr - 0.02, 0, 20);
    cyl(head, 0.25, 0.28, 0.2, straw, 0, hr + 0.08, 0, 16);
    cyl(head, 0.285, 0.285, 0.05, mat(0xa3322a), 0, hr + 0.01, 0, 16);
    // огромные ножницы
    const sc = U.grp(b.armR, 0, -0.7, 0.15);
    const steel = mat(0xc4c8ce, { metalness: 0.9, roughness: 0.25 });
    const bl1 = U.grp(sc), bl2 = U.grp(sc);
    box(bl1, 0.06, 0.02, 0.95, steel, 0, 0, 0.5); tor(bl1, 0.07, 0.02, mat(0xb52f2f), 0.05, 0, -0.08);
    box(bl2, 0.06, 0.02, 0.95, steel, 0, 0.02, 0.5); tor(bl2, 0.07, 0.02, mat(0xb52f2f), -0.05, 0.02, -0.08);
    b.armR.rotation.x = -0.5;
    b.anim = (t, st) => {
      const o = st.snip ? Math.abs(Math.sin(t * 10)) * 0.4 : 0.15;
      bl1.rotation.y = o; bl2.rotation.y = -o;
    };
    return b;
  }

  // ------------------- 9. Акробат-Обезьянка -------------------
  function monkeyBody(furC, faceC, s, trans) {
    const fur = trans ? trans : mat(furC), face = trans ? trans : mat(faceC);
    const b = biped({ fur: furC, s, legH: 0.55, headR: 0.27 });
    if (trans) b.g.traverse(o => { if (o.isMesh) o.material = trans; });
    const { head, eyes } = b;
    sph(head, 0.2, face, 0, -0.04, 0.16).scale.set(1.1, 0.95, 0.7);
    [-1, 1].forEach(sd => { sph(head, 0.1, fur, sd * 0.28, 0.03, 0, 10).scale.set(0.5, 1, 1); sph(head, 0.06, face, sd * 0.3, 0.03, 0.02, 8).scale.set(0.4, 1, 1); });
    eye(head, -0.08, 0.04, 0.24, 0.05, trans ? 0xf0e8ff : 0xffe14a, eyes);
    eye(head, 0.08, 0.04, 0.24, 0.05, trans ? 0xf0e8ff : 0xffe14a, eyes);
    // длинные руки
    [b.armL, b.armR].forEach(A => { A.scale.y = 1.35; });
    const curve = new THREE.CatmullRomCurve3([V(0, 0.65 * s, -0.25), V(0, 0.4, -0.6), V(0, 0.8, -0.9), V(0, 1.2, -0.75), V(0, 1.15, -0.55)]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.035, 6), fur); b.g.add(tail);
    return b;
  }
  function monkey() {
    const b = monkeyBody(0x6b4728, 0xe2c193, 0.82);
    const st = mat(0xd23b2c), wt = mat(0xf2ece0);
    for (let i = 0; i < 4; i++) cyl(b.body, 0.33 * 0.82, 0.36 * 0.82, 0.08, i % 2 ? wt : st, 0, 0.12 + i * 0.13, 0);
    cyl(b.head, 0.12, 0.14, 0.06, mat(0xd23b2c), 0, 0.27, 0);
    b.anim = (t, st2) => {
      if (st2.hang) {
        b.g.rotation.z = Math.PI;
        const k = Math.abs(Math.sin(t * 7));
        b.armL.rotation.x = b.armR.rotation.x = -1.3 - k * 0.3;   // стучит ладошками
        b.armL.rotation.z = -0.3; b.armR.rotation.z = 0.3;
        b.head.rotation.x = Math.sin(t * 2) * 0.1;
      } else if (st2.crawl) {
        b.g.rotation.z = 0; b.g.rotation.x = 1.4;
        b.armL.rotation.x = -2.2 + Math.sin(t * 5) * 0.4; b.armR.rotation.x = -2.2 - Math.sin(t * 5) * 0.4;
        b.head.rotation.x = -1.2;
      } else {
        b.g.rotation.set(0, b.g.rotation.y, 0);
        b.armL.rotation.x = Math.sin(t * 2) * 0.2; b.armR.rotation.x = -Math.sin(t * 2) * 0.2;
        b.head.rotation.x = 0;
      }
    };
    return b;
  }

  // ------------------- 10. Теневой Жонглёр -------------------
  function shadow() {
    const trans = new THREE.MeshStandardMaterial({ color: 0x3a2a5c, emissive: 0x24163f, emissiveIntensity: 0.6, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.6 });
    const b = monkeyBody(0x3a2a5c, 0x3a2a5c, 1.0, trans);
    b.eyes.forEach(e => { e.transparent = true; e.emissiveIntensity = 1.4; });
    b.trans = trans;
    cyl(b.head, 0.14, 0.14, 0.28, trans, 0, 0.36, 0); cyl(b.head, 0.24, 0.24, 0.02, trans, 0, 0.23, 0);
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
    };
    b.setOpacity = (o) => {
      trans.opacity = o; b.eyes.forEach(e => e.opacity = Math.min(1, o * 2)); bm.forEach(m => m.opacity = o * 1.2);
      b.g.visible = o > 0.01;
    };
    return b;
  }

  const LIST = { bear, fox, janitor, raccoon, sheep, peacock, postman, hippo, monkey, shadow };
  function make(id) {
    const m = LIST[id]();
    m.g.traverse(o => { if (o.isMesh) o.userData.ch = id; });
    m.setGlow = (k) => m.eyes.forEach(e => e.emissiveIntensity = k);
    if (!m.anim) m.anim = () => {};
    return m;
  }
  return { make, IDS: Object.keys(LIST) };
})();
