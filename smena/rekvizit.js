// «Ночная смена» — реквизит: мебель, игрушки, хлам и украшения в каждой комнате кафе.
// Всё неподвижное в конце склеивается по материалам (bake), чтобы игра не тормозила.
'use strict';
const REKVIZIT = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const rnd = (a, b) => a + Math.random() * (b - a);

  function blot(g, w, h, n, rgb, aMax, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = rnd(rMin, rMax);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},${Math.random() * aMax})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  function speck(g, w, h, n, rgb, aMax, sMin, sMax) {
    for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rgb},${Math.random() * aMax})`; const s = rnd(sMin, sMax); g.fillRect(Math.random() * w, Math.random() * h, s, s); }
  }
  const colTex = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return rep(t); };

  // голый бетон: пятна, трещины, следы от ящиков
  function concrete(base = '#55514b') {
    const S = 512;
    const cc = U.canvas(S, S, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, S, S);
      blot(g, S, S, 70, '0,0,0', 0.22, 20, 120); blot(g, S, S, 40, '255,245,230', 0.1, 20, 100);
      blot(g, S, S, 10, '40,26,12', 0.5, 20, 60);
      speck(g, S, S, 7000, '0,0,0', 0.14, 1, 3); speck(g, S, S, 2500, '255,255,255', 0.07, 1, 2);
      for (let i = 0; i < 7; i++) {
        g.strokeStyle = 'rgba(15,12,10,0.6)'; g.lineWidth = 1 + Math.random(); let x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { x += rnd(-40, 40); y += rnd(-40, 40); g.lineTo(x, y); } g.stroke();
      }
    });
    const hc = U.canvas(S, S, (g) => {
      g.fillStyle = '#909090'; g.fillRect(0, 0, S, S);
      blot(g, S, S, 160, '255,255,255', 0.2, 4, 30); blot(g, S, S, 160, '0,0,0', 0.25, 4, 30);
      speck(g, S, S, 5000, '0,0,0', 0.3, 1, 3);
    });
    return { map: colTex(cc), normalMap: rep(U.normalMap(hc, 1.8)), roughness: 0.95 };
  }
  // палубные доски
  function planks(base = '#5d4126') {
    const S = 512, n = 8, t = S / n;
    const cc = U.canvas(S, S, (g) => {
      for (let i = 0; i < n; i++) {
        const k = 0.8 + Math.random() * 0.4; g.fillStyle = base; g.fillRect(0, i * t, S, t);
        g.fillStyle = `rgba(${k > 1 ? '255,220,170' : '0,0,0'},${Math.abs(k - 1) * 0.6})`; g.fillRect(0, i * t, S, t);
        for (let j = 0; j < 40; j++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '20,10,4' : '255,210,160'},${Math.random() * 0.14})`; g.lineWidth = 1; const y = i * t + Math.random() * t; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(S * 0.3, y + rnd(-4, 4), S * 0.6, y + rnd(-4, 4), S, y); g.stroke(); }
        const cut = Math.random() * S; g.fillStyle = 'rgba(8,5,2,0.9)'; g.fillRect(cut, i * t, 3, t);
        [cut + 10, cut - 10].forEach(x => { g.fillStyle = 'rgba(20,20,22,0.8)'; g.beginPath(); g.arc((x + S) % S, i * t + t * 0.25, 2.5, 0, 7); g.arc((x + S) % S, i * t + t * 0.75, 2.5, 0, 7); g.fill(); });
      }
      g.fillStyle = 'rgba(8,5,2,0.95)'; for (let i = 0; i <= n; i++) g.fillRect(0, i * t - 1.5, S, 3);
      blot(g, S, S, 30, '10,6,2', 0.35, 10, 60);
    });
    const hc = U.canvas(S, S, (g) => {
      g.fillStyle = '#a0a0a0'; g.fillRect(0, 0, S, S);
      for (let j = 0; j < 500; j++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.12})`; g.fillRect(0, Math.random() * S, S, 1); }
      g.fillStyle = '#181818'; for (let i = 0; i <= n; i++) g.fillRect(0, i * t - 2, S, 4);
    });
    return { map: colTex(cc), normalMap: rep(U.normalMap(hc, 2.4)), roughness: 0.7 };
  }

  // ---------- склейка неподвижного ----------
  function bake(root) {
    root.updateMatrixWorld(true);
    const groups = new Map(), gone = [];
    const isDyn = (o) => { for (let p = o; p && p !== root.parent; p = p.parent) if (p.userData.dyn) return true; return false; };
    root.traverse(o => {
      if (!o.isMesh || isDyn(o)) return;
      const m = o.material;
      if (Array.isArray(m) || m.transparent || !o.visible) return;
      const a = o.geometry.attributes; if (!a.position || !a.normal || !a.uv) return;
      const key = m.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
      if (!groups.has(key)) groups.set(key, { m, cast: o.castShadow, recv: o.receiveShadow, list: [] });
      groups.get(key).list.push(o);
    });
    let before = 0, after = 0;
    groups.forEach(G => {
      if (G.list.length < 2) return;
      let n = 0;
      const parts = G.list.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); n += g.attributes.position.count; return g; });
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
      let k = 0;
      parts.forEach(g => { pos.set(g.attributes.position.array, k * 3); nor.set(g.attributes.normal.array, k * 3); uv.set(g.attributes.uv.array, k * 2); k += g.attributes.position.count; g.dispose(); });
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const me = new THREE.Mesh(bg, G.m); me.castShadow = G.cast; me.receiveShadow = G.recv; me.frustumCulled = false; me.matrixAutoUpdate = false;
      me.userData.baked = true;
      G.list.forEach(o => gone.push(o)); G.out = me; before += G.list.length; after++;
    });
    gone.forEach(o => { if (o.parent) o.parent.remove(o); o.geometry.dispose(); });
    const holder = new THREE.Group(); holder.userData.dyn = true; root.parent.add(holder);
    groups.forEach(G => { if (G.out) holder.add(G.out); });
    return { before, after };
  }

  function add(H) {
    const { mat, box, sph, cyl, cone, tor, grp, rod, canvasTex } = U;
    const { W, M, tm, plane, poster, drawing, wood, metal, env } = H;
    const steel = mat(0x5a5f66, { metalness: 0.85, roughness: 0.4 });
    const dark = mat(0x1a1b1e, { roughness: 0.7 });
    const cardM = tm(canvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#8a6a44'; g.fillRect(0, 0, w, h); blot(g, w, h, 20, '40,26,12', 0.3, 8, 40);
      for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(0, y, w, 1); }
      g.fillStyle = 'rgba(190,160,110,0.7)'; g.fillRect(0, h / 2 - 9, w, 18); g.strokeStyle = 'rgba(30,20,10,0.5)'; g.strokeRect(1, 1, w - 2, h - 2);
    }), { roughness: 0.95 });
    const paper = mat(0xe6dfcc, { roughness: 1 });
    const cols = [0xd23b2c, 0x2d7bd0, 0xf4d03f, 0x2a8a4a, 0x7b3fc4, 0xe07a1a];

    // мягкая тень-пятно под мебелью
    const aoM = new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const ao = (x, z, w, d, y = 0.006, o = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoM); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; W.add(m); return m; };
    // конфетти и мусор на полу
    const confM = new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (g, w, h) => {
      const cc = ['#d23b2c', '#2d7bd0', '#f4d03f', '#2a8a4a', '#b05ad8', '#e8e2d0'];
      for (let i = 0; i < 260; i++) { g.save(); g.translate(Math.random() * w, Math.random() * h); g.rotate(Math.random() * 6.28); g.fillStyle = cc[i % 6]; g.globalAlpha = 0.5 + Math.random() * 0.4; if (i % 5 === 0) g.fillRect(-9, -1, 18, 2); else g.fillRect(-2.5, -1.5, 5, 3); g.restore(); }
    }), transparent: true, depthWrite: false, opacity: 0.75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, color: 0x9a9a9a });
    const confetti = (x, z, s, y = 0.004) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), confM); m.rotation.set(-Math.PI / 2, 0, Math.random() * 6); m.position.set(x, y, z); W.add(m); };
    const crate = (p, x, y, z, w, h, d, ry = 0) => { const b = box(p, w, h, d, cardM, x, y + h / 2, z); b.rotation.y = ry; return b; };
    const sign = (text, w, h, bg, fg, x, y, z, ry, o = {}) => plane(W, w, h, tm(canvasTex(256, Math.round(256 * h / w), (g, cw, ch) => {
      g.fillStyle = bg; g.fillRect(0, 0, cw, ch); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(6, 6, cw - 12, ch - 12);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = text.split('|');
      L.forEach((t, i) => { g.font = `bold ${o.size || 44}px "Russo One", Rubik, Arial`; g.fillText(t, cw / 2, ch / 2 + (i - (L.length - 1) / 2) * (o.size || 44) * 1.1); });
      blot(g, cw, ch, 12, '20,14,8', 0.35, 6, 30);
    })), x, y, z, ry);
    // подвесная лампа: провод, плафон, тусклая лампочка
    const pendant = (x, y, z, drop, colr = 0x2d4a2d, glow = 0.9) => {
      const g = grp(W, x, y, z);
      cyl(g, 0.006, 0.006, drop, dark, 0, -drop / 2, 0, 5);
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 14, 1, true), mat(colr, { side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 })); sh.position.y = -drop - 0.05; g.add(sh);
      sph(g, 0.05, new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc878, emissiveIntensity: glow }), 0, -drop - 0.12, 0, 8);
    };
    // карусельная лошадка на шесте
    const horse = (p, x, y, z, ry, c, o = {}) => {
      const g = grp(p, x, y, z); g.rotation.y = ry;
      const m = mat(c, { roughness: 0.35 }), mane = mat(o.mane || 0xe8c33a, { roughness: 0.6 }), hoof = mat(0x1a1410, { roughness: 0.5 });
      sph(g, 0.5, m, 0, 0, 0, 14).scale.set(0.42, 0.44, 0.95);
      const nk = cyl(g, 0.11, 0.15, 0.42, m, 0, 0.26, 0.36, 10); nk.rotation.x = 0.55;
      const hd = sph(g, 0.5, m, 0, 0.45, 0.56, 12); hd.scale.set(0.2, 0.22, 0.42); hd.rotation.x = 0.55;
      [-1, 1].forEach(s => { cone(g, 0.035, 0.1, m, s * 0.06, 0.6, 0.42, 5); sph(g, 0.022, o.eye || mat(0x0a0a0a, { roughness: 0.2 }), s * 0.085, 0.49, 0.6, 6); });
      for (let i = 0; i < 5; i++) box(g, 0.03, 0.12, 0.09, mane, 0, 0.5 - i * 0.07, 0.3 - i * 0.05).rotation.x = 0.55;
      const tl = cone(g, 0.07, 0.4, mane, 0, 0.0, -0.58, 6); tl.rotation.x = -2.5;
      [[-1, 1, 0.5], [1, 1, -0.3], [-1, -1, -0.5], [1, -1, 0.35]].forEach(([sx, sz, a]) => {
        const L = grp(g, sx * 0.13, -0.12, sz * 0.3); L.rotation.x = a;
        cyl(L, 0.05, 0.035, 0.36, m, 0, -0.18, 0, 7); cyl(L, 0.04, 0.045, 0.06, hoof, 0, -0.38, 0, 7);
      });
      box(g, 0.3, 0.05, 0.36, mat(o.saddle || 0x9c1818, { roughness: 0.6 }), 0, 0.2, -0.03);
      if (!o.noPole) { const pl = cyl(g, 0.02, 0.02, o.pole || 2.2, mat(0xc9a13a, { metalness: 0.8, roughness: 0.3 }), 0, (o.poleY || 0.5), 0, 8); }
      return g;
    };
    const drawSet = [['Мой друг', '#7b3fc4'], ['Карусель', '#d23b2c'], ['Сова', '#555'], ['Лиса', '#c0531f'], ['Бегемот', '#2a8a4a'], ['Спасибо!', '#1d5aa6'], ['Я тут был', '#d23b2c'], ['Не уходи', '#222']];

    // ======================= ОФИС =======================
    {
      // тумба с ящиками под столом
      box(W, 0.62, 0.7, 0.85, wood, 1.12, 0.38, -1.95);
      for (let i = 0; i < 3; i++) { box(W, 0.56, 0.2, 0.02, mat(0x4a3220, { roughness: 0.5 }), 1.12, 0.16 + i * 0.23, -1.52); box(W, 0.14, 0.02, 0.03, steel, 1.12, 0.16 + i * 0.23, -1.5); }
      ao(0, -1.95, 3.8, 1.7); ao(-2.25, -2.2, 0.8, 0.8);
      // кассеты, пирожное со свечкой, записки, фонарик
      for (let i = 0; i < 4; i++) box(W, 0.19, 0.028, 0.11, mat(i % 2 ? 0x18181a : 0x2a2420, { roughness: 0.4 }), -1.36 + rnd(-0.01, 0.01), 0.855 + i * 0.03, -2.16).rotation.y = rnd(-0.2, 0.2);
      box(W, 0.14, 0.004, 0.03, paper, -1.36, 0.97, -2.105);
      const cup = grp(W, 0.3, 0.84, -1.52);
      cyl(cup, 0.045, 0.035, 0.05, mat(0xd8cdb4, { roughness: 0.9 }), 0, 0.025, 0, 12); sph(cup, 0.05, mat(0xff8fc0, { roughness: 0.4 }), 0, 0.065, 0, 10).scale.y = 0.7;
      cyl(cup, 0.005, 0.005, 0.05, mat(0x6ab0ff), 0, 0.12, 0, 5); sph(cup, 0.009, new THREE.MeshStandardMaterial({ color: 0xffd060, emissive: 0xffa030, emissiveIntensity: 2.5 }), 0, 0.155, 0, 5);
      [[-1.05, 1.36, -1.79, 0xf4e04a], [-0.62, 1.3, -1.78, 0xff9ac0], [0.38, 1.33, -1.9, 0xa8e86a]].forEach(([x, y, z, c], i) => { const n = box(W, 0.07, 0.07, 0.003, mat(c, { roughness: 1 }), x, y, z); n.rotation.set(0.05, i === 2 ? -0.1 : 0.25, rnd(-0.2, 0.2)); });
      const fl = grp(W, -0.75, 0.865, -1.5); fl.rotation.set(0, 0.6, Math.PI / 2);
      cyl(fl, 0.022, 0.022, 0.16, mat(0x202226, { metalness: 0.5 }), 0, 0, 0, 10); cyl(fl, 0.032, 0.022, 0.04, steel, 0, 0.1, 0, 10);
      // трубка телефона и витой шнур
      box(W, 0.24, 0.035, 0.05, dark, -1.25, 0.94, -1.7).rotation.y = 0.1; sph(W, 0.03, dark, -1.36, 0.93, -1.71, 8); sph(W, 0.03, dark, -1.14, 0.93, -1.69, 8);
      for (let i = 0; i < 10; i++) tor(W, 0.012, 0.004, dark, -1.39 - i * 0.012, 0.9 - Math.sin(i / 9 * Math.PI) * 0.05, -1.66 + i * 0.008).rotation.y = Math.PI / 2;
      // часы на стене (стоят на без пяти шесть — насмешка)
      const ck = plane(W, 0.46, 0.46, new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.4, map: canvasTex(128, 128, (g) => {
        g.fillStyle = '#e8e2d0'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 7; g.stroke();
        g.fillStyle = '#1a1a1a'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.beginPath(); g.arc(64 + Math.sin(a) * 46, 64 - Math.cos(a) * 46, i % 3 ? 2 : 4, 0, 7); g.fill(); }
        g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 - 5, 64 + 30); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 - 40, 64 - 18); g.stroke();
      }) }), -2.91, 2.45, 0.85, Math.PI / 2);
      // щиток с рубильником и лампочками
      const fb = grp(W, 2.9, 1.6, 0.85);
      box(fb, 0.1, 0.55, 0.4, mat(0x5a6068, { metalness: 0.6, roughness: 0.5 }), 0, 0, 0); box(fb, 0.02, 0.5, 0.35, mat(0x464b52, { metalness: 0.6, roughness: 0.5 }), -0.055, 0, 0);
      box(fb, 0.04, 0.16, 0.03, mat(0xb02020, { roughness: 0.4 }), -0.08, 0.05, 0.05).rotation.z = 0.3;
      [0x30ff60, 0xff3030, 0xffb030].forEach((c, i) => sph(fb, 0.014, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i === 1 ? 2.2 : 0.8 }), -0.07, 0.19, -0.1 + i * 0.045, 6));
      sign('ОПАСНО|380 В', 0.3, 0.2, '#e8c21a', '#111', 2.91, 1.2, 0.85, -Math.PI / 2, { size: 46 });
      // шкафчики сторожей у задней стены и полка с папками
      [-2.55, -1.95].forEach((x, i) => {
        const lk = grp(W, x, 0, 3.2); box(lk, 0.56, 1.9, 0.5, tm(H.metalSet(0, i ? '#5f6d58' : '#566270'), { envMap: env, envMapIntensity: 0.5 }), 0, 0.95, 0);
        for (let k = 0; k < 4; k++) box(lk, 0.3, 0.012, 0.02, dark, 0, 1.55 + k * 0.05, -0.255); box(lk, 0.03, 0.1, 0.03, steel, 0.2, 1.0, -0.26);
      });
      box(W, 1.3, 0.04, 0.3, wood, 2.1, 1.5, 3.3);
      for (let i = 0; i < 8; i++) box(W, 0.07, 0.3 + (i % 3) * 0.03, 0.22, mat([0x2a4a7a, 0x7a2a2a, 0x2a6a3a, 0x8a7a3a][i % 4], { roughness: 0.8 }), 1.55 + i * 0.11, 1.67 + (i % 3) * 0.015, 3.3).rotation.z = i === 5 ? 0.25 : 0;
      crate(W, 2.5, 0, 2.9, 0.6, 0.45, 0.5, 0.2); crate(W, 2.45, 0.45, 2.95, 0.45, 0.35, 0.4, -0.15); ao(2.5, 2.9, 1.2, 1.1);
      // календарь, табличка, решётка на потолке, мёртвая лампа дневного света
      plane(W, 0.36, 0.5, tm(canvasTex(128, 180, (g, w, h) => {
        g.fillStyle = '#efe9d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#b02a2a'; g.fillRect(0, 0, w, 40); g.fillStyle = '#fff'; g.font = 'bold 22px Rubik, Arial'; g.textAlign = 'center'; g.fillText('НОЯБРЬ', w / 2, 28);
        g.fillStyle = '#222'; g.font = '12px Rubik, Arial';
        for (let d = 1; d <= 30; d++) { const x = 14 + ((d + 2) % 7) * 16.5, y = 62 + Math.floor((d + 2) / 7) * 22; g.fillText(d, x, y); if (d < 13) { g.strokeStyle = '#b02a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 6, y - 12); g.lineTo(x + 6, y + 2); g.moveTo(x + 6, y - 12); g.lineTo(x - 6, y + 2); g.stroke(); } }
        g.strokeStyle = '#b02a2a'; g.lineWidth = 3; g.beginPath(); g.arc(14 + (15 % 7) * 16.5, 62 + 2 * 22 - 5, 10, 0, 7); g.stroke();
      })), -2.35, 1.35, -2.91);
      sign('ВЕНТИЛЯЦИЯ|закрывать на ночь', 0.6, 0.22, '#d8d2c0', '#1a1a1a', 2.25, 1.95, -2.91, 0, { size: 26 });
      box(W, 0.6, 0.03, 0.6, metal, -1.6, 2.99, 1.2); for (let i = 0; i < 6; i++) box(W, 0.54, 0.035, 0.02, dark, -1.6, 2.985, 0.98 + i * 0.09);
      box(W, 0.16, 0.05, 1.2, mat(0xcfcab8, { roughness: 0.6 }), 1.7, 2.97, 1.0); cyl(W, 0.018, 0.018, 1.1, mat(0x8a8a80, { roughness: 0.3 }), 1.7, 2.93, 1.0, 8).rotation.x = Math.PI / 2;
      // бумажки и конфетти на полу
      for (let i = 0; i < 7; i++) { const p = box(W, 0.21, 0.003, 0.3, paper, rnd(-2.4, 2.4), 0.004 + i * 0.001, rnd(-0.8, 3)); p.rotation.y = Math.random() * 3; }
      confetti(-1.6, 0.5, 2.2); confetti(1.4, 2.2, 2);
      // второй плюшевый — лошадка-карусель на мониторе
      horse(W, -0.85, 1.47, -2.05, 0.6, 0xe8e2d0, { noPole: true }).scale.setScalar(0.16);
    }

    // ======================= ДВОР =======================
    {
      const conc = tm(concrete('#2c2b2a'));
      const yf = box(W, 6, 0.02, 6, conc, 0, -0.19, -6); H.tileBox(yf, 3, 3);
      const dm = tm(H.metalSet(0, '#2f5a3c'), { envMap: env, envMapIntensity: 0.4 });
      box(W, 1.5, 0.95, 0.8, dm, 1.25, 0.28, -8.3); const lid = box(W, 1.54, 0.05, 0.84, dark, 1.25, 0.8, -8.3); lid.rotation.x = -0.12;
      sph(W, 0.25, mat(0x101012, { roughness: 0.4 }), 0.4, -0.02, -7.9, 10).scale.set(1.1, 0.8, 1); sph(W, 0.2, mat(0x101012, { roughness: 0.4 }), 0.75, -0.05, -7.5, 10);
      // старая карусельная лошадка, которую выставили на улицу
      const hs = horse(W, -0.7, 0.75, -7.6, 0.5, 0xbfb8a8, { pole: 2.6, poleY: 0.35, mane: 0x5a4a3a, saddle: 0x4a1a1a }); hs.rotation.z = 0.12;
      cyl(W, 0.3, 0.34, 0.08, mat(0x3a3a3c, { metalness: 0.5 }), -0.62, -0.15, -7.6, 12);
      const pud = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.04, metalness: 0.9, envMap: env, envMapIntensity: 1.5 })); pud.rotation.x = -Math.PI / 2; pud.scale.set(1.3, 0.8, 1); pud.position.set(-1.6, -0.175, -5.2); W.add(pud);
      sign('КАРУСЕЛЬ|← вход', 1.3, 0.7, '#1d2b4a', '#f4d03f', -1.2, 2.6, -8.9, 0, { size: 46 });
      for (let i = 0; i < 9; i++) cone(W, 0.03, 0.12, mat(0x3b3f44, { metalness: 0.6 }), -2.6 + i * 0.65, 1.46, -6.5, 6);
    }

    // ======================= КОРИДОРЫ =======================
    [-1, 1].forEach(sd => {
      const xo = sd * 5.2, xi = sd * 3, s = sd < 0 ? 0 : 1;
      const ryIn = sd < 0 ? Math.PI / 2 : -Math.PI / 2;      // смотрит от внешней стены внутрь
      // трубы и кабель-канал под потолком
      const pm = mat(0x4a4e53, { metalness: 0.35, roughness: 0.75 }), pm2 = mat(0x6a3a22, { metalness: 0.3, roughness: 0.8 });
      cyl(W, 0.06, 0.06, 19.4, pm, xo - sd * 0.16, 3.38, -6.25, 8).rotation.x = Math.PI / 2;
      cyl(W, 0.035, 0.035, 19.4, pm2, xo - sd * 0.3, 3.46, -6.25, 8).rotation.x = Math.PI / 2;
      for (let i = 0; i < 7; i++) { tor(W, 0.065, 0.014, steel, xo - sd * 0.16, 3.38, 2 - i * 2.9); box(W, 0.03, 0.2, 0.03, steel, xo - sd * 0.16, 3.52, 2 - i * 2.9); }
      box(W, 0.1, 0.05, 19.4, mat(0x8a8778, { roughness: 0.7 }), xi + sd * 0.11, 3.2, -6.25);
      // корпуса ламп
      for (let i = 0; i < 4; i++) box(W, 0.4, 0.06, 1.16, mat(0x2c2e32, { metalness: 0.5 }), sd * 4.1, 3.615, 1 - i * 4.4);
      // закрытые двери служебных комнат
      const names = sd < 0 ? [['ПЕРСОНАЛ', -3.6]] : [['КУХНЯ', -5.6], ['СКЛАД', -14.3]];
      names.forEach(([t, z]) => {
        const d = grp(W, xo - sd * 0.085, 0, z);
        box(d, 0.05, 2.15, 1.0, mat(0x3a4650, { roughness: 0.55 }), 0, 1.075, 0);
        box(d, 0.07, 2.25, 0.08, dark, 0, 1.125, -0.54); box(d, 0.07, 2.25, 0.08, dark, 0, 1.125, 0.54); box(d, 0.07, 0.08, 1.16, dark, 0, 2.21, 0);
        box(d, 0.03, 0.5, 0.36, mat(0x10161a, { roughness: 0.15, metalness: 0.6 }), -sd * 0.02, 1.6, 0);
        sph(d, 0.035, steel, -sd * 0.05, 1.0, 0.38, 8);
        sign(t, 0.5, 0.16, '#d8d2c0', '#1a1a1a', xo - sd * 0.125, 1.98, z, ryIn, { size: 40 });
      });
      // огнетушитель
      const fe = grp(W, xi + sd * 0.16, 1.05, -4.6);
      cyl(fe, 0.07, 0.07, 0.42, mat(0xb01818, { roughness: 0.3, metalness: 0.3 }), 0, 0, 0, 12); sph(fe, 0.07, mat(0xb01818, { roughness: 0.3, metalness: 0.3 }), 0, 0.21, 0, 10);
      cyl(fe, 0.02, 0.02, 0.08, dark, 0, 0.3, 0, 6); box(fe, 0.03, 0.02, 0.12, dark, 0, 0.34, 0.03); box(fe, 0.04, 0.5, 0.2, steel, -sd * 0.09, 0, 0);
      // рисунки детей
      for (let i = 0; i < 4; i++) {
        const [t, c] = drawSet[(i * 2 + s) % drawSet.length];
        const onIn = i % 2 === 0, x = onIn ? xi + sd * 0.09 : xo - sd * 0.09, z = -1.8 - i * 3.4 - (onIn ? 1.4 : 0);
        if (!onIn && sd < 0 && z < -8 && z > -10.6) continue;
        const p = plane(W, 0.5, 0.39, tm(drawing(t, c)), x, 1.45 + (i % 3) * 0.2, z, onIn ? -ryIn : ryIn); p.rotation.z = rnd(-0.08, 0.08);
      }
      // хлам вдоль стен
      if (sd > 0) {
        const ws = grp(W, 4.92, 0, -8.3); ws.rotation.y = 0.5;
        [-1, 1].forEach(k => { const b = box(ws, 0.3, 0.6, 0.02, mat(0xe8c21a, { roughness: 0.6 }), 0, 0.29, k * 0.1); b.rotation.x = -k * 0.3; });
        crate(W, 4.85, 0, 1.6, 0.55, 0.5, 0.6, 0.1); crate(W, 4.8, 0.5, 1.65, 0.4, 0.3, 0.45, -0.2); crate(W, 4.82, 0, 2.5, 0.6, 0.35, 0.5, 0.3); ao(4.8, 2, 1.2, 2);
      } else {
        const bk = grp(W, -4.95, 0, -14.9);
        bk.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.34, 12, 1, true), mat(0xc9b81a, { roughness: 0.5, side: THREE.DoubleSide }))); bk.children[0].position.y = 0.17;
        cyl(bk, 0.015, 0.015, 1.5, mat(0x8a6a3a), 0.05, 0.85, -0.08, 6).rotation.z = 0.12;
        for (let i = 0; i < 7; i++) cyl(bk, 0.012, 0.02, 0.24, mat(0x9a9484, { roughness: 1 }), 0.14 + Math.cos(i) * 0.05, 0.14, -0.08 + Math.sin(i) * 0.05, 4);
        crate(W, -4.85, 0, 1.8, 0.6, 0.6, 0.6, -0.1); crate(W, -4.9, 0, 2.6, 0.5, 0.3, 0.7, 0.2); ao(-4.85, 2.1, 1.2, 2);
        // стопка детских стульчиков
        for (let i = 0; i < 4; i++) { const c = cols[i % 6]; cyl(W, 0.17, 0.15, 0.04, mat(c, { roughness: 0.4 }), -4.85, 0.32 + i * 0.09, 0.3, 12); }
        for (let k = 0; k < 4; k++) cyl(W, 0.015, 0.015, 0.32, steel, -4.85 + Math.cos(k * 1.57 + 0.78) * 0.13, 0.16, 0.3 + Math.sin(k * 1.57 + 0.78) * 0.13, 5);
      }
      // сдутые шарики и конфетти
      for (let i = 0; i < 5; i++) { const b = sph(W, 0.1, mat(cols[(i + s) % 6], { roughness: 0.35 }), sd * rnd(3.3, 4.9), 0.035, rnd(-15, 2.5), 8); b.scale.set(1, 0.3, rnd(0.8, 1.3)); }
      for (let i = 0; i < 4; i++) confetti(sd * 4.1, 1.5 - i * 4.6, 2.1);
      // следы и грязь у порога офиса
      ao(sd * 3.4, -1.0, 1.2, 1.6, 0.007);
    });

    // ======================= ПОДСОБКА =======================
    {
      // стеллаж у дальней стены
      const rack = grp(W, -6.75, 0, -11.67);
      [[-1.15, 0], [1.15, 0]].forEach(([x]) => { box(rack, 0.04, 2.2, 0.04, steel, x, 1.1, -0.2); box(rack, 0.04, 2.2, 0.04, steel, x, 1.1, 0.2); });
      for (let i = 0; i < 4; i++) box(rack, 2.34, 0.03, 0.46, steel, 0, 0.3 + i * 0.6, 0);
      crate(rack, -0.75, 0.315, 0, 0.5, 0.4, 0.38, 0.1); crate(rack, -0.1, 0.315, 0, 0.6, 0.3, 0.4); crate(rack, 0.7, 0.315, 0, 0.5, 0.45, 0.36, -0.1);
      for (let i = 0; i < 6; i++) cyl(rack, 0.05, 0.05, 0.22, mat([0x2d5fa8, 0xd8d8d8, 0x2a8a4a, 0xd2a82c][i % 4], { roughness: 0.35 }), -0.95 + i * 0.16, 1.025, 0.05, 8);
      for (let i = 0; i < 3; i++) cyl(rack, 0.09, 0.09, 0.2, mat(0xb5b0a0, { metalness: 0.6, roughness: 0.4 }), 0.35 + i * 0.25, 1.015, 0, 10);
      crate(rack, -0.6, 1.515, 0, 0.7, 0.35, 0.4); for (let i = 0; i < 5; i++) cone(rack, 0.07, 0.2, mat(cols[i], { roughness: 0.6 }), 0.2 + i * 0.17, 1.62, 0.02, 10);
      for (let i = 0; i < 3; i++) sph(rack, 0.14, mat(cols[i + 2], { roughness: 0.3 }), -0.8 + i * 0.75, 2.26, 0, 10);
      ao(-6.75, -11.6, 2.8, 1.0);
      // коробки, баллон с гелием, табличка «мокрый пол», швабра
      crate(W, -9.3, 0, -6.7, 0.7, 0.55, 0.6, 0.15); crate(W, -9.25, 0.55, -6.75, 0.5, 0.4, 0.45, -0.3); crate(W, -8.5, 0, -6.6, 0.55, 0.4, 0.5, 0.4); crate(W, -7.9, 0, -6.55, 0.4, 0.3, 0.4, -0.1); ao(-8.8, -6.7, 2.4, 1.2);
      const tank = grp(W, -5.65, 0, -11.3); cyl(tank, 0.14, 0.14, 1.1, mat(0x9a3a2a, { metalness: 0.5, roughness: 0.4 }), 0, 0.55, 0, 12); sph(tank, 0.14, mat(0x9a3a2a, { metalness: 0.5, roughness: 0.4 }), 0, 1.1, 0, 10); cyl(tank, 0.03, 0.03, 0.12, steel, 0, 1.28, 0, 6); tor(tank, 0.06, 0.012, steel, 0, 1.36, 0);
      const ws = grp(W, -6.4, 0, -7.6); ws.rotation.y = 1.1;
      [-1, 1].forEach(k => { const b = box(ws, 0.3, 0.6, 0.02, mat(0xe8c21a, { roughness: 0.6 }), 0, 0.29, k * 0.1); b.rotation.x = -k * 0.3; });
      const mop = grp(W, -9.82, 0, -9.6); mop.rotation.z = -0.1; cyl(mop, 0.015, 0.015, 1.6, mat(0x8a6a3a), 0, 0.8, 0, 6); for (let i = 0; i < 8; i++) cyl(mop, 0.012, 0.02, 0.26, mat(0x9a9484, { roughness: 1 }), Math.cos(i) * 0.05, 0.13, Math.sin(i) * 0.05, 4);
      // дверцы шкафа и пятно на полу
      [-0.45, 0.45].forEach(z => { box(W, 0.02, 2.1, 0.86, mat(0x565a60, { metalness: 0.5, roughness: 0.5 }), -9.44, 1.1, -8.2 + z); box(W, 0.03, 0.14, 0.03, steel, -9.42, 1.1, -8.2 + z * 0.15); });
      ao(-9.6, -8.2, 1.0, 2.2); ao(-8.2, -9.5, 2.5, 2.2, 0.005);
      pendant(-7.6, 3.0, -9.2, 0.55, 0x3a3a3c, 1.2);
      sign('ИНВЕНТАРЬ|не для детей', 0.8, 0.3, '#d8d2c0', '#8a1a1a', -8.6, 2.2, -11.91, 0, { size: 30 });
    }

    // ======================= ЗАЛ =======================
    {
      const spots = M.nodes.hall.spots;
      const free = (x, z, r = 0.75) => spots.every(s => Math.hypot(s.x - x, s.z - z) > r);
      const stoolM = cols.map(c => mat(c, { roughness: 0.4 }));
      for (let r = 0; r < 3; r++) {
        const z = -18.5 - r * 3.4;
        [-4, 4].forEach(cx => {
          ao(cx, z, 7.6, 2.6, 0.006);
          for (let k = 0; k < 5; k++) [-1, 1].forEach(sz => {
            const x = cx - 2.6 + k * 1.3 + rnd(-0.12, 0.12), zz = z + sz * rnd(0.86, 1.0);
            if (!free(x, zz)) return;
            const st = grp(W, x, 0, zz), fallen = Math.random() < 0.14;
            cyl(st, 0.17, 0.15, 0.05, stoolM[(k + r) % 6], 0, 0.42, 0, 12);
            for (let q = 0; q < 4; q++) cyl(st, 0.016, 0.016, 0.42, steel, Math.cos(q * 1.57 + 0.78) * 0.12, 0.21, Math.sin(q * 1.57 + 0.78) * 0.12, 5);
            if (fallen) { st.rotation.x = Math.PI / 2 * sz; st.position.y = 0.17; st.rotation.y = rnd(-0.6, 0.6); }
          });
          // угощение: торт, стаканчики, тарелки с кусочками
          const cake = grp(W, cx + rnd(-0.4, 0.4), 0.81, z);
          cyl(cake, 0.2, 0.2, 0.012, mat(0xf2f2f2, { roughness: 0.3 }), 0, 0.006, 0, 16);
          const cm = mat([0xf2c0d4, 0xf4e6c0, 0xc9e8f4][r], { roughness: 0.5 });
          const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 18, 1, false, 0, Math.PI * (1.3 + r * 0.25)), cm); ck.position.y = 0.062; cake.add(ck);
          const ic = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 18, 1, false, 0, Math.PI * (1.3 + r * 0.25)), mat(0x7a3a22, { roughness: 0.4 })); ic.position.y = 0.12; cake.add(ic);
          for (let q = 0; q < 4; q++) { cyl(cake, 0.006, 0.006, 0.07, mat(cols[q]), Math.cos(q * 0.9 + 0.3) * 0.1, 0.16, Math.sin(q * 0.9 + 0.3) * 0.1, 5); }
          for (let k = 0; k < 5; k++) {
            const hx = cx - 2.6 + k * 1.3;
            const c = cyl(W, 0.04, 0.03, 0.09, mat(cols[(k + r + 1) % 6], { roughness: 0.6 }), hx + 0.22, 0.855, z - 0.3, 8); if ((k + r) % 4 === 0) { c.rotation.z = Math.PI / 2; c.position.y = 0.845; }
            if ((k + r) % 2) { const sl = box(W, 0.09, 0.05, 0.06, cm, hx, 0.845, z - 0.25); sl.rotation.y = rnd(0, 3); }
          }
        });
      }
      // подвесные лампы
      [[-4, -19.5], [4, -19.5], [-4, -25.5], [4, -25.5], [0, -22.5]].forEach(([x, z], i) => pendant(x, 4.0, z, 0.8, [0x7a1d22, 0x1d4a7a, 0x7a6a1d, 0x1d7a4a, 0x5a1d7a][i], 0.8));
      // верёвочки шариков
      [[-8.5, -17.5], [-9, -28], [8.8, -28.5], [-4.2, -29.2], [4.5, -28.8], [9.2, -20.5], [-9.2, -22.5], [-6.5, -16.8]].forEach(([bx, bz], i) => cyl(W, 0.004, 0.004, 1.2, mat(0xd8d2c0), bx, 2.55 + (i % 3) * 0.15, bz, 4));
      // игровые автоматы у стены
      const arc = (x, c, title, on) => {
        const a = grp(W, x, 0, -16.5); a.rotation.y = Math.PI;
        const body = mat(c, { roughness: 0.5 });
        box(a, 0.7, 1.0, 0.7, body, 0, 0.5, 0); box(a, 0.7, 0.75, 0.5, body, 0, 1.38, -0.1); box(a, 0.7, 0.12, 0.76, dark, 0, 1.78, 0.02);
        const sl = box(a, 0.66, 0.06, 0.4, dark, 0, 1.02, 0.2); sl.rotation.x = 0.35;
        const scr = canvasTex(128, 110, (g, w, h) => {
          g.fillStyle = '#040410'; g.fillRect(0, 0, w, h);
          if (on) { g.fillStyle = '#ffe14a'; g.font = 'bold 15px "PT Mono", monospace'; g.textAlign = 'center'; g.fillText(title, w / 2, 26); g.fillStyle = '#ff5ab4'; g.fillText('ВСТАВЬ', w / 2, 62); g.fillText('ЖЕТОН', w / 2, 82); for (let i = 0; i < 30; i++) { g.fillStyle = ['#6affc8', '#ff6a6a', '#fff'][i % 3]; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }
          else { g.strokeStyle = '#333'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, 20); g.lineTo(70, 60); g.lineTo(50, 100); g.moveTo(70, 60); g.lineTo(110, 40); g.stroke(); }
          for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, w, 1); }
        });
        const sm = new THREE.MeshStandardMaterial({ color: 0x050508, emissive: 0xffffff, emissiveMap: scr, emissiveIntensity: on ? 1.1 : 0.25, roughness: 0.15 });
        const sc = box(a, 0.52, 0.44, 0.02, sm, 0, 1.38, 0.155); sc.rotation.x = -0.12;
        cyl(a, 0.012, 0.012, 0.1, steel, -0.14, 1.12, 0.22, 6); sph(a, 0.03, mat(0xd52a2a, { roughness: 0.3 }), -0.14, 1.18, 0.21, 8);
        [0xf4d03f, 0x2d7bd0].forEach((bc, i) => cyl(a, 0.025, 0.025, 0.02, mat(bc, { roughness: 0.3 }), 0.08 + i * 0.1, 1.09, 0.24, 8));
        plane(a, 0.6, 0.1, tm(canvasTex(128, 22, (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4d03f'; g.font = 'bold 16px "Russo One", Arial'; g.textAlign = 'center'; g.fillText(title, w / 2, 17); })), 0, 1.78, 0.405);
        box(a, 0.12, 0.16, 0.02, steel, 0, 0.55, 0.355);
        ao(x, -16.5, 1.2, 1.2);
      };
      arc(-2.2, 0x7a1d22, 'ГОНКИ', true); arc(-1.38, 0x1d3a7a, 'ПИРАТЫ', false); arc(1.55, 0x1d6a3a, 'ЗВЁЗДЫ', true); arc(2.37, 0x6a1d6a, 'МЯЧИК', false);
      // маленькая карусель в углу — в честь неё назвали кафе
      const car = grp(W, -8.45, 0, -28.35);
      cyl(car, 1.2, 1.25, 0.14, mat(0x7a1d22, { roughness: 0.5 }), 0, 0.07, 0, 24); cyl(car, 1.22, 1.22, 0.03, mat(0xc9a13a, { metalness: 0.7, roughness: 0.35 }), 0, 0.15, 0, 24);
      cyl(car, 0.12, 0.14, 2.5, mat(0xc9a13a, { metalness: 0.7, roughness: 0.35 }), 0, 1.4, 0, 12);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.7, 12, 1, true), tm(canvasTex(256, 64, (g, w, h) => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#b8242a' : '#ece6d4'; g.fillRect(i * w / 12, 0, w / 12 + 1, h); } blot(g, w, h, 16, '30,20,10', 0.4, 6, 30); }), { side: THREE.DoubleSide, roughness: 0.7 }));
      roof.position.y = 2.95; car.add(roof);
      cyl(car, 1.4, 1.4, 0.16, mat(0xc9a13a, { metalness: 0.6, roughness: 0.4 }), 0, 2.56, 0, 24);
      for (let i = 0; i < 12; i++) sph(car, 0.035, new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffc060, emissiveIntensity: i % 3 === 0 ? 0.1 : 1.0 }), Math.cos(i / 12 * 6.283) * 1.41, 2.56, Math.sin(i / 12 * 6.283) * 1.41, 6);
      sph(car, 0.09, mat(0xc9a13a, { metalness: 0.7, roughness: 0.3 }), 0, 3.34, 0, 8);
      [[0xece6d4, 0x9c1818], [0x3a3a3c, 0xc9a13a], [0xd8a6b8, 0x2a63ad], [0xb8742a, 0x2a8a4a]].forEach(([c, sdl], i) => {
        const a = i / 4 * 6.283 + 0.5; horse(car, Math.cos(a) * 0.82, 0.9 + (i % 2) * 0.22, Math.sin(a) * 0.82, -a, c, { pole: 2.1, poleY: 0.55 - (i % 2) * 0.22, saddle: sdl, eye: i === 1 ? new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 1.6 }) : null }).scale.setScalar(0.8);
      });
      ao(-8.45, -28.35, 3.4, 3.4);
      // колонки у сцены, звёзды на стенах, конфетти
      [-6.3, 6.3].forEach(x => { const sp = grp(W, x, 0, -29.55); box(sp, 0.7, 1.3, 0.55, dark, 0, 0.65, 0); [0.38, 0.95].forEach((y, i) => { cyl(sp, 0.2 - i * 0.07, 0.2 - i * 0.07, 0.03, mat(0x2c2c30, { roughness: 0.4 }), 0, y, 0.28, 16).rotation.x = Math.PI / 2; sph(sp, 0.07 - i * 0.03, mat(0x3a3a40, { metalness: 0.5 }), 0, y, 0.275, 8); }); ao(x, -29.5, 1.2, 1.1); });
      const starM = mat(0xe8c33a, { roughness: 0.5, metalness: 0.4 });
      const star = (x, y, z, ry, r) => { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? r * 0.45 : r, a = k * Math.PI / 5 + Math.PI / 2; k ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), starM); m.position.set(x, y, z); m.rotation.set(0, ry, rnd(-0.3, 0.3)); W.add(m); };
      for (let i = 0; i < 7; i++) { star(-9.9, rnd(2.4, 3.6), -17 - i * 1.0 + (i > 2 ? -6.5 : 0), Math.PI / 2, rnd(0.14, 0.3)); star(9.9, rnd(2.4, 3.6), -17 - i * 1.0 + (i > 2 ? -6.5 : 0), -Math.PI / 2, rnd(0.14, 0.3)); }
      for (let i = 0; i < 9; i++) confetti(rnd(-8.5, 8.5), rnd(-29, -17), rnd(2, 3.4));
      plane(W, 1.0, 1.4, tm(poster(['С ДНЁМ', 'РОЖДЕНИЯ!', 'торт · игры', 'аниматроники'], '#d23b2c', '#fff')), -9.91, 1.9, -17.4, Math.PI / 2);
      plane(W, 1.0, 1.4, tm(poster(['ШОУ', 'каждый час', 'Мистер Сбой', 'и друзья'], '#1d2b4a', '#f4d03f')), 9.91, 1.9, -27.6, -Math.PI / 2);
      for (let i = 0; i < 6; i++) { const [t, c] = drawSet[i]; const p = plane(W, 0.5, 0.39, tm(drawing(t, c)), -0.6 + (i % 3) * 0.6, 2.2 + Math.floor(i / 3) * 0.45, -16.09, Math.PI); p.rotation.z = rnd(-0.1, 0.1); }
    }

    // ======================= СЦЕНА =======================
    {
      // ферма с прожекторами
      const tr = mat(0x26282c, { metalness: 0.7, roughness: 0.45 });
      [3.5, 3.32].forEach((y, i) => { cyl(W, 0.025, 0.025, 9.8, tr, 0, y, -30.7 - i * 0.0, 6).rotation.z = Math.PI / 2; });
      for (let i = 0; i < 14; i++) rod(W, V(-4.9 + i * 0.7, 3.32, -30.7), V(-4.55 + i * 0.7, 3.5, -30.7), 0.012, tr);
      [-3.4, -1.2, 1.2, 3.4].forEach((x, i) => {
        const c = grp(W, x, 3.22, -30.75); c.rotation.x = 0.75; c.rotation.z = (i - 1.5) * -0.12;
        cyl(c, 0.11, 0.14, 0.3, dark, 0, -0.1, 0, 12);
        const lm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: [0xffb060, 0xff60b0, 0x60b0ff, 0xffe060][i], emissiveIntensity: 1.5 });
        cyl(c, 0.125, 0.125, 0.01, lm, 0, -0.255, 0, 12); box(c, 0.02, 0.2, 0.3, tr, 0, 0.1, 0);
      });
      // огоньки рампы, микрофон, колонки-мониторы
      for (let i = 0; i < 16; i++) sph(W, 0.04, new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: [0xffb060, 0xff5a5a, 0x6ab0ff][i % 3], emissiveIntensity: i % 5 === 3 ? 0.05 : 1.0 }), -4.7 + i * 0.627, 0.68, -30.08, 6);
      const mic = grp(W, 0.75, 0.6, -31.1); cyl(mic, 0.16, 0.18, 0.03, dark, 0, 0.015, 0, 12); cyl(mic, 0.012, 0.012, 1.25, steel, 0, 0.64, 0, 6); const mh = sph(mic, 0.04, mat(0x3a3a3e, { metalness: 0.7, roughness: 0.5 }), 0, 1.3, 0.04, 8); mh.scale.z = 1.5;
      [-3.2, 3.2].forEach(x => { const w = box(W, 0.6, 0.3, 0.4, dark, x, 0.75, -30.5); w.rotation.x = -0.4; });
      // задник со звёздным небом и луной
      plane(W, 2.0, 1.5, tm(canvasTex(256, 192, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0d1230'); gr.addColorStop(1, '#3a1d52'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,240,200,${Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h * 0.8, 2, 2); }
        g.fillStyle = '#f4e6a8'; g.beginPath(); g.arc(196, 50, 26, 0, 7); g.fill(); g.fillStyle = '#131838'; g.beginPath(); g.arc(184, 44, 24, 0, 7); g.fill();
        g.fillStyle = '#1a0d26'; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 24) g.lineTo(x, h - 26 - Math.sin(x / 40) * 14 - (x % 96 === 0 ? 30 : 0)); g.lineTo(w, h); g.fill();
        blot(g, w, h, 20, '0,0,0', 0.4, 10, 50);
      }), { roughness: 1 }), 0, 3.62, -34.9);
      // юбка сцены со ступеньками
      box(W, 1.4, 0.3, 0.5, mat(0x4a2216, { roughness: 0.6 }), -4.1, 0.15, -29.75); box(W, 1.4, 0.2, 0.3, mat(0x4a2216, { roughness: 0.6 }), -4.1, 0.1, -29.4);
      ao(0, -29.9, 10.5, 1.0, 0.006);
    }

    // ======================= ЗА КУЛИСАМИ =======================
    {
      const y0 = 0.6;
      // запасные головы: уши, челюсти, пустые глазницы
      const sc = [0x6e4527, 0xc0531f, 0x85847d, 0x8a7a94, 0x1d5aa6];
      sc.forEach((c, i) => {
        const x = -2 + i, m = mat(c, { roughness: 0.8 });
        [-1, 1].forEach(s => { i % 2 ? cone(W, 0.06, 0.16, m, x + s * 0.13, 2.45, -40.6, 5) : sph(W, 0.07, m, x + s * 0.15, 2.4, -40.6, 8); });
        sph(W, 0.11, mat(0xcfc5b0, { roughness: 0.8 }), x, 2.2, -40.45, 10).scale.set(1.1, 0.7, 0.9);
        box(W, 0.2, 0.05, 0.14, m, x, 2.085, -40.47).rotation.x = 0.3; for (let k = 0; k < 4; k++) box(W, 0.03, 0.035, 0.02, mat(0xe6dfc6, { roughness: 0.4 }), x - 0.065 + k * 0.043, 2.115, -40.4);
        if (i === 2) [-0.07, 0.07].forEach(dx => sph(W, 0.02, new THREE.MeshStandardMaterial({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 2 }), x + dx, 2.29, -40.41, 6));
      });
      // скелет-каркас на крюке
      const en = grp(W, -2.35, y0, -37.7); en.rotation.y = 0.9;
      cyl(en, 0.01, 0.01, 0.7, steel, 0, 2.7, 0, 5); tor(en, 0.05, 0.01, steel, 0, 2.33, 0);
      const skull = sph(en, 0.15, steel, 0, 2.12, 0, 12); skull.scale.set(0.9, 1, 1); box(en, 0.2, 0.08, 0.2, steel, 0, 1.97, 0.03);
      [-0.055, 0.055].forEach(dx => { sph(en, 0.045, mat(0x0a0a0a), dx, 2.14, 0.115, 8); sph(en, 0.02, new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0c0, emissiveIntensity: dx > 0 ? 1.8 : 0 }), dx, 2.14, 0.14, 6); });
      for (let k = 0; k < 5; k++) box(en, 0.022, 0.04, 0.015, mat(0xe6dfc6), -0.06 + k * 0.03, 1.95, 0.13);
      cyl(en, 0.03, 0.03, 0.6, steel, 0, 1.6, 0, 8); for (let k = 0; k < 4; k++) { const rb = tor(en, 0.15 - k * 0.012, 0.012, steel, 0, 1.78 - k * 0.1, 0.02, Math.PI * 1.5); rb.rotation.x = Math.PI / 2; rb.rotation.z = Math.PI * 0.75; }
      box(en, 0.3, 0.1, 0.14, steel, 0, 1.3, 0);
      [-1, 1].forEach(s => { rod(en, V(s * 0.2, 1.82, 0), V(s * 0.27, 1.4, 0.02), 0.018, steel); rod(en, V(s * 0.27, 1.4, 0.02), V(s * 0.25, 1.02, 0.1), 0.015, steel); sph(en, 0.035, steel, s * 0.2, 1.84, 0, 8); sph(en, 0.03, steel, s * 0.27, 1.4, 0.02, 8); rod(en, V(-0.2, 1.84, 0), V(0.2, 1.84, 0), 0.02, steel);
        rod(en, V(s * 0.1, 1.28, 0), V(s * 0.12, 0.82, 0.03), 0.02, steel); rod(en, V(s * 0.12, 0.82, 0.03), V(s * 0.12, 0.4, 0), 0.017, steel); sph(en, 0.035, steel, s * 0.12, 0.82, 0.03, 8); box(en, 0.08, 0.03, 0.2, steel, s * 0.12, 0.38, 0.05); });
      [0xd23b2c, 0xe8c23a, 0x3a7bd5].forEach((c, i) => rod(en, V(0.02, 1.9, -0.03), V(0.1 + i * 0.04, 1.35, -0.08), 0.007, mat(c)));
      // вешалка с костюмами-шкурами
      const rk = grp(W, -2.55, y0, -39.3);
      cyl(rk, 0.02, 0.02, 1.9, steel, 0, 0.95, -0.9, 6); cyl(rk, 0.02, 0.02, 1.9, steel, 0, 0.95, 0.9, 6); cyl(rk, 0.02, 0.02, 1.84, steel, 0, 1.88, 0, 6).rotation.x = Math.PI / 2;
      [0x6e4527, 0xb84a1a, 0x8a7a94, 0x2a63ad].forEach((c, i) => {
        const z = -0.62 + i * 0.42, fm = mat(c, { roughness: 0.95 });
        tor(rk, 0.03, 0.006, steel, 0, 1.92, z); cyl(rk, 0.2, 0.26, 0.85, fm, 0, 1.38, z, 10).scale.x = 0.45;
        [-1, 1].forEach(s => { const sl = cyl(rk, 0.06, 0.05, 0.6, fm, 0, 1.45, z + s * 0.2, 7); sl.rotation.x = s * 0.25; sl.scale.x = 0.5; });
        [-1, 1].forEach(s => { const lg = cyl(rk, 0.08, 0.07, 0.6, fm, 0, 0.68, z + s * 0.09, 7); lg.scale.x = 0.5; });
      });
      // стол с деталями
      const tb = grp(W, -1.95, y0, -36.0);
      box(tb, 1.5, 0.05, 0.7, wood, 0, 0.78, 0); [[-0.68, -0.3], [0.68, -0.3], [-0.68, 0.3], [0.68, 0.3]].forEach(([x, z]) => box(tb, 0.05, 0.78, 0.05, wood, x, 0.39, z));
      const arm = grp(tb, -0.2, 0.84, 0.05); arm.rotation.set(0, 0.5, Math.PI / 2);
      cyl(arm, 0.07, 0.06, 0.3, mat(0x6e4527, { roughness: 0.9 }), 0, 0, 0, 8); sph(arm, 0.045, steel, 0, 0.18, 0, 8); rod(arm, V(0, 0.18, 0), V(0, 0.45, 0), 0.016, steel); sph(arm, 0.06, mat(0xa77a4c, { roughness: 0.9 }), 0, 0.5, 0, 8);
      box(tb, 0.26, 0.1, 0.16, mat(0xb02020, { roughness: 0.4, metalness: 0.3 }), 0.45, 0.855, -0.15); cyl(tb, 0.04, 0.05, 0.14, mat(0x2a6a3a, { metalness: 0.5 }), 0.15, 0.875, -0.2, 8);
      [[0.3, 0.2, 0.4], [0.5, 0.15, -0.9], [0.0, 0.25, 1.3]].forEach(([x, z, r]) => { const t = box(tb, 0.22, 0.015, 0.025, steel, x, 0.812, z); t.rotation.y = r; });
      [-0.1, 0.02].forEach(dx => sph(tb, 0.04, mat(0xeeeadf, { roughness: 0.15 }), -0.5 + dx, 0.845, 0.2, 8));
      ao(-1.95, -36.0, 2.0, 1.2, y0 + 0.006); ao(-2.5, -39.3, 1.0, 2.4, y0 + 0.006);
      // ящик с надписью и лампа
      sign('ХРУПКОЕ|ГОЛОВЫ', 0.7, 0.4, '#8a6a44', '#2a1a0c', 2, 1.1, -36.09, 0, { size: 36 }).position.z = -36.09;
      pendant(0, 3.6, -38.2, 0.45, 0x5a1d1d, 1.0);
    }

    // ======================= ПИРАТСКАЯ БУХТА =======================
    {
      const pl = tm(planks()), pw = mat(0x5a3d26, { roughness: 0.7 }), rope = mat(0xb89a5a, { roughness: 1 });
      // палуба-помост у дальней стены с перилами
      const dk = box(W, 1.5, 0.35, 4.1, pl, -16.2, 0.175, -21.45); H.tileBox(dk, 1.5, 1.5);
      for (let i = 0; i < 6; i++) cyl(W, 0.035, 0.03, 0.6, pw, -15.5, 0.65, -19.55 - i * 0.76, 6);
      box(W, 0.07, 0.05, 4.0, pw, -15.5, 0.96, -21.45);
      // мачта с реей и рваным парусом
      cyl(W, 0.09, 0.11, 2.9, pw, -16.2, 1.8, -20.2, 10); const yd = cyl(W, 0.04, 0.04, 2.3, pw, -16.2, 2.75, -20.2, 8); yd.rotation.x = Math.PI / 2;
      const sail = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, map: canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#d8d0b8'; g.fillRect(0, 0, w, h); blot(g, w, h, 30, '60,45,25', 0.35, 10, 60);
        for (let x = 0; x < w; x += 42) { g.fillStyle = 'rgba(60,45,25,0.25)'; g.fillRect(x, 0, 2, h); }
        g.fillStyle = '#18181a'; g.beginPath(); g.arc(128, 105, 38, 0, 7); g.fill(); g.fillRect(104, 128, 48, 26);
        g.fillStyle = '#d8d0b8'; g.beginPath(); g.arc(114, 102, 10, 0, 7); g.arc(142, 102, 10, 0, 7); g.fill(); for (let i = 0; i < 4; i++) g.fillRect(108 + i * 11, 136, 5, 14);
        g.globalCompositeOperation = 'destination-out';
        g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 16) g.lineTo(x, h - 12 - Math.random() * 46); g.lineTo(w, h); g.fill();
        for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(Math.random() * w, 40 + Math.random() * 170, 5 + Math.random() * 10, 10 + Math.random() * 22, Math.random(), 0, 7); g.fill(); }
      }) });
      const sl = plane(W, 2.1, 1.9, sail, -16.17, 1.8, -20.2, Math.PI / 2); sl.rotation.z = 0.03;
      [[-16.2, 2.75, -19.1], [-16.2, 2.75, -21.3]].forEach(p => rod(W, V(p[0], p[1], p[2]), V(-16.2, 0.4, p[2] + (p[2] > -20 ? 0.25 : -0.25)), 0.008, rope));
      // сундук с золотом, обручи на бочках, якорь, канат, фонарь, флаг
      const lidC = box(W, 0.82, 0.08, 0.5, mat(0x5a3820, { roughness: 0.6 }), -16.2, 0.62, -24.42); lidC.rotation.x = -1.0;
      const gold = mat(0xe8c33a, { metalness: 0.9, roughness: 0.25, envMap: env, envMapIntensity: 1.2 });
      for (let i = 0; i < 26; i++) { const c = cyl(W, 0.03, 0.03, 0.008, gold, -16.2 + rnd(-0.32, 0.32), 0.5 + rnd(0, 0.05), -24.2 + rnd(-0.18, 0.18), 8); c.rotation.set(rnd(-0.6, 0.6), 0, rnd(-0.6, 0.6)); }
      for (let i = 0; i < 6; i++) cyl(W, 0.03, 0.03, 0.008, gold, rnd(-16.3, -15.3), 0.005, rnd(-23.8, -23.4), 8);
      [0.03, 0.47].forEach(y => { box(W, 0.84, 0.03, 0.54, steel, -16.2, y, -24.2); });
      [[-11, -24.3], [-11.6, -24.4]].forEach(([x, z]) => [0.15, 0.4, 0.65].forEach(y => { const t = tor(W, 0.305, 0.012, steel, x, y, z); t.rotation.x = Math.PI / 2; }));
      const brl = cyl(W, 0.3, 0.3, 0.8, pw, -10.9, 0.3, -19.9, 12); brl.rotation.z = Math.PI / 2; brl.rotation.y = 0.5;
      const an = grp(W, -12.9, 0, -24.82); an.rotation.z = 0.12;
      cyl(an, 0.03, 0.03, 1.2, steel, 0, 0.7, 0, 6); tor(an, 0.09, 0.02, steel, 0, 1.36, 0); box(an, 0.5, 0.04, 0.04, steel, 0, 1.15, 0);
      const ar = tor(an, 0.36, 0.035, steel, 0, 0.42, 0, Math.PI); ar.rotation.z = Math.PI; [-1, 1].forEach(s => cone(an, 0.06, 0.14, steel, s * 0.36, 0.46, 0, 4));
      for (let i = 0; i < 4; i++) { const t = tor(W, 0.22 - i * 0.012, 0.03, rope, -11.5, 0.03 + i * 0.055, -20.9); t.rotation.x = Math.PI / 2; }
      const ln = grp(W, -13.6, 3.2, -22.2); cyl(ln, 0.005, 0.005, 0.5, dark, 0, -0.25, 0, 4); cyl(ln, 0.09, 0.06, 0.04, steel, 0, -0.5, 0, 8); cyl(ln, 0.06, 0.06, 0.16, new THREE.MeshStandardMaterial({ color: 0xffb060, emissive: 0xff8a2a, emissiveIntensity: 1.3, transparent: true, opacity: 0.9 }), 0, -0.6, 0, 8); cyl(ln, 0.07, 0.09, 0.03, steel, 0, -0.7, 0, 8);
      sign('ВСЕ НА БОРТ!|шоу Лисы-Пиратки', 1.5, 0.5, '#2a1c10', '#e8c33a', -13.3, 2.45, -24.91, 0, { size: 30 });
      plane(W, 0.8, 0.6, tm(canvasTex(128, 96, (g, w, h) => { g.fillStyle = '#d8c9a0'; g.fillRect(0, 0, w, h); blot(g, w, h, 14, '90,60,20', 0.4, 6, 30); g.strokeStyle = '#6a3a1a'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(14, 78); g.bezierCurveTo(40, 20, 70, 90, 104, 30); g.stroke(); g.setLineDash([]); g.strokeStyle = '#b02020'; g.lineWidth = 4; g.beginPath(); g.moveTo(96, 22); g.lineTo(112, 38); g.moveTo(112, 22); g.lineTo(96, 38); g.stroke(); })), -11.6, 1.7, -24.91);
      ao(-16.2, -21.45, 2.2, 4.8); ao(-11.3, -24.3, 1.8, 1.2); ao(-16.2, -24.2, 1.4, 1.0);
      for (let i = 0; i < 3; i++) confetti(rnd(-15, -11), rnd(-24, -20), 2);
    }

    // ======================= ПОЧТА =======================
    {
      const blue = mat(0x1d4f8a, { roughness: 0.4, metalness: 0.3 });
      // почтовый ящик
      const mb = grp(W, 11.0, 0, -24.45);
      box(mb, 0.5, 0.9, 0.4, blue, 0, 0.75, 0); const top = cyl(mb, 0.2, 0.2, 0.5, blue, 0, 1.2, 0, 12, 1); top.rotation.z = Math.PI / 2;
      box(mb, 0.08, 0.3, 0.08, dark, -0.15, 0.15, 0); box(mb, 0.08, 0.3, 0.08, dark, 0.15, 0.15, 0); box(mb, 0.34, 0.03, 0.02, dark, 0, 1.05, 0.205);
      plane(mb, 0.36, 0.2, tm(canvasTex(128, 70, (g, w, h) => { g.fillStyle = '#e8e2d0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d4f8a'; g.font = 'bold 34px "Russo One", Arial'; g.textAlign = 'center'; g.fillText('ПОЧТА', w / 2, 46); })), 0, 0.75, 0.205);
      // посылки, мешок, весы, штемпель, вывеска
      crate(W, 16.1, 0, -19.7, 0.8, 0.6, 0.7, 0.1); crate(W, 16.15, 0.6, -19.75, 0.6, 0.45, 0.5, -0.2); crate(W, 15.2, 0, -19.6, 0.6, 0.4, 0.6, 0.35); crate(W, 16.2, 1.05, -19.7, 0.35, 0.25, 0.3, 0.4); crate(W, 12.2, 0, -24.4, 0.5, 0.5, 0.5, 0.2);
      ao(15.9, -19.7, 2.4, 1.4); ao(13.5, -24.3, 2.2, 1.3); ao(16.6, -22, 1.1, 4.4);
      const sack = sph(W, 0.4, mat(0x9a8a6a, { roughness: 1 }), 11.4, 0.3, -20.0, 12); sack.scale.set(1, 0.85, 0.9); cone(W, 0.14, 0.25, mat(0x9a8a6a, { roughness: 1 }), 11.4, 0.72, -20.0, 8);
      for (let i = 0; i < 5; i++) box(W, 0.28, 0.006, 0.2, H.letterM, 11.5 + rnd(-0.2, 0.5), 0.02 + i * 0.004, -19.6 + rnd(-0.2, 0.3)).rotation.y = Math.random() * 3;
      const sc = grp(W, 13.1, 0.8, -24.3); box(sc, 0.3, 0.06, 0.24, steel, 0, 0.03, 0); cyl(sc, 0.02, 0.02, 0.12, steel, 0, 0.12, 0, 6); cyl(sc, 0.15, 0.15, 0.015, steel, 0, 0.19, 0, 14); crate(sc, 0, 0.2, 0, 0.16, 0.12, 0.14, 0.3);
      cyl(W, 0.03, 0.025, 0.07, mat(0x7a2a1a, { roughness: 0.5 }), 13.75, 0.84, -24.2, 8); sph(W, 0.03, mat(0x2a1a10), 13.75, 0.89, -24.2, 6);
      box(W, 0.2, 0.01, 0.14, mat(0x2a2a8a, { roughness: 0.7 }), 13.95, 0.806, -24.15);
      sign('ПОЧТА|письма аниматроникам', 1.7, 0.55, '#1d4f8a', '#f2efe6', 13.5, 2.5, -24.91, 0, { size: 30 });
      for (let i = 0; i < 5; i++) { const [t, c] = drawSet[(i + 3) % 8]; const p = plane(W, 0.44, 0.34, tm(drawing(t, c)), 11.4 + i * 0.62, 1.55 + (i % 2) * 0.3, -19.09, Math.PI); p.rotation.z = rnd(-0.1, 0.1); }
      pendant(13.5, 3.2, -22, 0.5, 0x1d3a5a, 0.9);
    }

    // ======================= ТРУБЫ НАД ПОТОЛКОМ =======================
    {
      const red = mat(0xa02a1a, { roughness: 0.5, metalness: 0.4 });
      for (let i = 0; i < 4; i++) {
        const x = 42.6 + i * 0.5, y = 1.3 - i * 0.04, r = 0.06 + i * 0.02;
        for (let k = 0; k < 4; k++) { const fl = cyl(W, r + 0.035, r + 0.035, 0.04, steel, x, y, -1 - k * 2, 10); fl.rotation.x = Math.PI / 2; }
        if (i % 2) { const v = grp(W, x, y - r - 0.1, -3 - i); cyl(v, 0.015, 0.015, 0.14, steel, 0, 0.03, 0, 5); const t = tor(v, 0.07, 0.012, red, 0, -0.05, 0); t.rotation.x = Math.PI / 2; }
      }
      const wrap = mat(0xb5ad94, { roughness: 1 }); for (let k = 0; k < 5; k++) { const w = cyl(W, 0.15, 0.15, 0.5 + (k % 2) * 0.3, wrap, 44.1, 1.18, -1.2 - k * 1.45, 8); w.rotation.x = Math.PI / 2; }
      box(W, 0.3, 0.4, 0.1, steel, 44.8, 0.9, -7.92); for (let i = 0; i < 3; i++) rod(W, V(44.7 + i * 0.1, 0.7, -7.9), V(44.4 + i * 0.3, 0.02, -7.2 + i * 0.2), 0.012, dark);
      for (let i = 0; i < 5; i++) crate(W, rnd(43, 47.2), 0, rnd(-7.4, -0.6), rnd(0.2, 0.4), rnd(0.15, 0.3), rnd(0.2, 0.4), Math.random());
      for (let i = 0; i < 6; i++) ao(rnd(43, 47), rnd(-7, -1), rnd(1, 2.4), rnd(1, 2.4), 0.005);
    }
  }
  return { add, bake, concrete, planks };
})();
