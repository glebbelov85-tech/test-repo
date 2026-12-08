'use strict';
// Новые места «Домика Зайки» (версия 6.0): столовая, спальня, оранжерея и двор с детской площадкой.
// Подключается к прогулке по дому (dom.js): тот вызывает каждую функцию из DOM_EXTRA, когда дом построен.
(() => {
  const EX = window.DOM_EXTRA = window.DOM_EXTRA || [];
  const WOOD = '#c98a55', DWOOD = '#8a5a34';
  const noSh = o => { o.traverse(q => { if (q.isMesh) q.castShadow = false; }); return o; };
  const recv = o => { o.traverse(q => { if (q.isMesh) q.receiveShadow = true; }); return o; };
  // плоский коврик или дорожка: одна плоскость с рисунком, чуть приподнята и никогда не «дерётся» с полом
  const decal = (w, d, tex, y = 0.03) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: tex, roughness: 1, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m; };
  const clampT = t => { t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1); return t; };
  // горшок, ведро, чашка: одна цельная фигура вращения со стенками — без двойных поверхностей
  const lathe = (pts, mat, seg = 24) => { const m = mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg), mat); return m; };
  window.mkLathe = lathe;

  // =========================== СТОЛОВАЯ: чаепитие ===========================
  EX.push(X => {
    const { world, RM, st, alive, fun, obst, TICK, mk, say } = X, R = RM.stol, cx0 = R.cx, cx = R.cx + 1.3, cz = R.cz, H = R.hs; // стол сдвинут к востоку: слева дверь в оранжерею
    // ковёр под столом
    { const t = clampT(cnv(256, 160, (x, w, h) => { x.fillStyle = '#b3472f'; rr2(x, 0, 0, w, h, 26); x.fill(); x.strokeStyle = '#ffe0a8'; x.lineWidth = 8; rr2(x, 14, 14, w - 28, h - 28, 16); x.stroke(); x.lineWidth = 3; rr2(x, 28, 28, w - 56, h - 56, 10); x.stroke(); x.fillStyle = '#ffe0a8'; for (let i = 0; i < 5; i++) { x.beginPath(); const px = 64 + i * 32, py = 80; x.moveTo(px, py - 16); x.lineTo(px + 12, py); x.lineTo(px, py + 16); x.lineTo(px - 12, py); x.closePath(); x.fill(); } })); const r = decal(9.4, 6.2, t); r.position.set(cx, 0.03, cz - 0.4); world.add(r); }
    // стол с клетчатой скатертью
    const TY = 1.95, tb = grp(cx, 0, cz - 0.4);
    const wd = M(DWOOD, 0.55);
    tb.add(cyl(wd, 0.34, 0.5, TY - 0.2, 0, (TY - 0.2) / 2, 0, 16)); { const b = cyl(wd, 1.3, 1.45, 0.16, 0, 0.08, 0, 28); b.scale.set(1.5, 1, 1); tb.add(b); }
    const ct = cnv(256, 256, (x, w, h) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(226,87,76,.55)'; for (let i = 0; i < 8; i += 2) { x.fillRect(i * 32, 0, 32, h); x.fillRect(0, i * 32, w, 32); } });
    ct.wrapS = ct.wrapT = T.RepeatWrapping; ct.repeat.set(3, 3);
    const clM = new T.MeshStandardMaterial({ map: ct, roughness: 0.95 });
    { const top = mesh(new T.CylinderGeometry(1, 1, 0.14, 40), clM, 0, TY - 0.07, 0); top.scale.set(3.0, 1, 1.75); top.receiveShadow = true; tb.add(top);
      const sk = mesh(new T.CylinderGeometry(1, 1.03, 0.7, 40, 1, true), clM, 0, TY - 0.49, 0); sk.scale.set(3.0, 1, 1.75); tb.add(sk); }
    world.add(tb); obst('stol', cx, cz - 0.4, 3.9, 2.9, 0.35);
    // стулья
    const chair = (x, z, ry, col) => { const c = grp(cx + x, 0, cz - 0.4 + z); c.rotation.y = ry; const m = M(col, 0.6);
      c.add(rbox(m, 1.15, 0.16, 1.1, 0.06, 0, 1.2, 0)); c.add(rbox(M('#fff1dc', 0.9), 0.95, 0.12, 0.9, 0.05, 0, 1.33, 0)); c.add(rbox(m, 1.15, 1.5, 0.14, 0.06, 0, 2.0, -0.5)); for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.add(cyl(m, 0.07, 0.06, 1.15, sx * 0.46, 0.575, sz * 0.44, 8)); world.add(c); return c; };
    [[-1.5, -2.45, 0], [1.5, -2.45, 0], [-1.5, 2.45, Math.PI], [1.5, 2.45, Math.PI]].forEach(([x, z, ry], i) => chair(x, z, ry, ['#d9765a', '#e2a23f', '#6aa9c9', '#7fb86a'][i]));
    // гости: мишка и ёжик сидят у торцов стола
    const guests = [[mkMishka, -3.75, 0.85, Math.PI / 2], [mkEzhik, 3.75, 1.0, -Math.PI / 2]].map(([f, x, s, ry]) => { const a = actor(f()); a.scale.setScalar(s); a.position.set(cx + x, 0.78, cz - 0.4); a.rotation.y = ry; world.add(a);
      const cu = grp(cx + x, 0, cz - 0.4); cu.add(cyl(M(DWOOD, 0.6), 0.75, 0.8, 0.78, 0, 0.39, 0, 20)); cu.add(ball(M('#ff8fb1', 0.9), [0.78, 0.14, 0.78], 0, 0.8, 0)); world.add(cu);
      fun(a, 'stol', [2.2 / s, 3.0 / s, 2.2 / s, 0, 1.4 / s, 0], () => { hop(a, 0.35); SFX.boing(); }, { stand: () => ({ x: cx + x * 0.72, z: cz + 3.6 }), fh: a.userData.h * s + 0.8 }); return a; });
    // посуда: чашки с блюдцами, самовар, торт, ваза с фруктами
    const onT = (o, x, z) => { o.position.set(cx + x, TY, cz - 0.4 + z); world.add(o); return o; };
    const cupPts = [[0, 0.02], [0.2, 0.02], [0.27, 0.3], [0.24, 0.3], [0.18, 0.06], [0, 0.06]];
    const cups = [[-2.15, -0.55], [-2.15, 0.55], [2.15, -0.55], [2.15, 0.55]].map(([x, z], i) => { const g = grp(); const col = ['#ff8fb1', '#ffd54f', '#81c784', '#4fc3f7'][i];
      const sc = cyl(M('#ffffff', 0.4), 0.42, 0.3, 0.05, 0, 0.025, 0, 24); sc.receiveShadow = true; g.add(sc); const cup = window.mkLathe(cupPts, M(col, 0.4), 20); cup.position.y = 0.04; g.add(cup);
      const hd = mesh(new T.TorusGeometry(0.11, 0.035, 6, 14), M(col, 0.4), 0.3, 0.2, 0); g.add(hd);
      const tea = cyl(M('#b5651d', 0.25), 0.225, 0.225, 0.02, 0, 0.27, 0, 18); tea.castShadow = false; tea.visible = false; g.add(tea); g.userData.tea = tea; onT(g, x, z); return g; });
    const pot = grp(); { // самовар-чайник
      const m = M('#f2b84b', 0.25, { metalness: 0.5 }), dk = M('#8a5a34', 0.5);
      pot.add(cyl(dk, 0.5, 0.56, 0.12, 0, 0.06, 0, 20)); pot.add(ball(m, [0.62, 0.68, 0.62], 0, 0.78, 0)); pot.add(cyl(m, 0.3, 0.42, 0.2, 0, 1.44, 0, 18)); pot.add(ball(dk, 0.1, 0, 1.6, 0));
      const sp = cyl(m, 0.06, 0.1, 0.6, 0.72, 0.8, 0, 10); sp.rotation.z = -1.0; pot.add(sp); for (const s of [-1, 1]) { const h = mesh(new T.TorusGeometry(0.2, 0.05, 6, 14, Math.PI), dk, 0, 0.95, s * 0.62); h.rotation.y = Math.PI / 2; h.rotation.x = s * -Math.PI / 2; pot.add(h); }
    }
    onT(pot, -0.2, 0);
    const cake = grp(); const slices = [];
    { cake.add(cyl(M('#ffffff', 0.4), 0.95, 0.5, 0.08, 0, 0.36, 0, 28)); cake.add(cyl(M('#ffffff', 0.4), 0.12, 0.3, 0.34, 0, 0.17, 0, 14));
      for (let i = 0; i < 6; i++) { const s = grp(0, 0.4, 0); s.rotation.y = i * Math.PI / 3; const a0 = 0, a1 = Math.PI / 3 - 0.06;
        s.add(mesh(new T.CylinderGeometry(0.78, 0.78, 0.42, 8, 1, false, a0, a1), M('#f7d9a8', 0.8), 0, 0.21, 0)); s.add(mesh(new T.CylinderGeometry(0.8, 0.8, 0.1, 8, 1, false, a0, a1), M('#ff8fb1', 0.6), 0, 0.47, 0));
        const ch = ball(M('#e2574c', 0.3), 0.09, Math.sin(Math.PI / 6) * 0.5, 0.58, Math.cos(Math.PI / 6) * 0.5, true); s.add(ch); cake.add(s); slices.push(s); } }
    onT(cake, 1.1, 0.15);
    { const bowl = grp(); bowl.add(window.mkLathe([[0, 0.02], [0.3, 0.02], [0.62, 0.4], [0.57, 0.4], [0.28, 0.08], [0, 0.08]], M('#8fd3c1', 0.4))); [[-0.2, 0.34, 0.1, '#f0352b'], [0.22, 0.34, 0.05, '#ffd21f'], [0, 0.36, -0.22, '#35b24a'], [0.02, 0.56, 0.02, '#ff8a1c']].forEach(([x, y, z, c]) => bowl.add(ball(M(c, 0.4), 0.2, x, y, z, true))); onT(bowl, -1.45, 0.1); }
    recv(tb);
    // чай: нажимаешь на самовар — он наливает чашку за чашкой; когда все полные, гости пьют
    let filled = 0, busy = false;
    fun(pot, 'stol', [1.8, 2.0, 1.8, 0, 0.9, 0], async () => {
      if (busy) return; busy = true;
      if (filled >= cups.length) { // все пьют
        SFX.good(); guests.forEach(a => happy(a, false)); for (const c of cups) { c.userData.tea.visible = false; hop(c, 0.25); tone(900 + Math.random() * 300, 0, 0.08, 'sine', 0.1); await wait(160); } filled = 0; busy = false; return; }
      const c = cups[filled], p0 = pot.position.clone(), to = c.position.clone(); to.x += to.x < pot.position.x ? 0.9 : -0.9; to.y += 0.5;
      const dir = c.position.x < pot.position.x ? 1 : -1; pot.rotation.y = dir > 0 ? Math.PI : 0;
      await arc(pot, to, 420, 0.5); if (!alive()) return; tw(pot.rotation, { z: -0.7 }, 200);
      noise(0, 0.7, 0.07, 1400); for (let i = 0; i < 5; i++) tone(520 + i * 70, i * 0.12, 0.1, 'sine', 0.06, 700 + i * 80);
      await wait(300); c.userData.tea.visible = true; c.userData.tea.scale.setScalar(0.4); tws(c.userData.tea, 1, 400);
      const s = ball(M('#ffffff', 1, { transparent: true, opacity: 0.6 }), 0.12, c.position.x, TY + 0.5, c.position.z, true); s.castShadow = false; world.add(s); tw(s.position, { y: TY + 1.6 }, 900, 'out'); twf(900, (e, k) => { s.scale.setScalar(0.12 + k * 0.3); s.material.opacity = 0.6 * (1 - k); }).then(() => world.remove(s));
      await wait(450); if (!alive()) return; tw(pot.rotation, { z: 0 }, 180); await arc(pot, p0, 380, 0.4); pot.rotation.y = 0;
      filled++; if (filled <= 5) say('chislo_' + filled); busy = false;
    }, { stand: () => ({ x: cx - 0.2, z: cz + 3.9 }), fh: 2.3, far: false });
    // торт: кусочек гостю
    let left = 6, cb = false;
    fun(cake, 'stol', [2.0, 1.6, 2.0, 0, 0.6, 0], async () => {
      if (cb || left <= 0) return; cb = true; const s = slices[--left], a = guests[left % 2], w = s.getWorldPosition(new T.Vector3()), q = s.getWorldQuaternion(new T.Quaternion());
      world.add(s); s.position.copy(w); s.quaternion.copy(q); const mp = a.position.clone(); mp.y += a.userData.h * a.scale.x * 0.55; mp.x += a.position.x < cx ? 0.8 : -0.8;
      SFX.plop(); await arc(s, mp, 520, 1.3); if (!alive()) return;
      for (let i = 0; i < 2; i++) { SFX.munch(); squash(a, 240); tws(s, 0.55 - i * 0.45, 200); await wait(230); }
      s.visible = false; happy(a, false); Voice.say('nyam', a); burst(mp, 10);
      if (left <= 0) { await wait(2600); if (!alive()) return; slices.forEach((sl, i) => { cake.add(sl); sl.position.set(0, 0.4, 0); sl.rotation.set(0, i * Math.PI / 3, 0); sl.visible = true; popIn(sl, 1, i * 90); }); left = 6; SFX.twinkle(); }
      cb = false;
    }, { stand: () => ({ x: cx + 1.1, z: cz + 3.9 }), fh: 1.9 });
    // буфет с посудой: дверцы открываются
    {
      const bf = grp(cx0 - 3.6, 0, cz - H + 0.85), m = M(DWOOD, 0.55), lt = M('#c58a55', 0.55);
      bf.add(rbox(m, 4.6, 2.0, 1.5, 0.08, 0, 1.0, 0)); bf.add(rbox(lt, 4.8, 0.16, 1.7, 0.06, 0, 2.08, 0.03));
      for (const s of [-1, 1]) { bf.add(rbox(lt, 1.9, 1.5, 0.08, 0.05, s * 1.1, 1.0, 0.77)); bf.add(ball(M('#ffd54f', 0.3), 0.08, s * 0.35, 1.2, 0.84, true)); }
      bf.add(rbox(m, 4.6, 3.2, 0.14, 0.06, 0, 3.76, -0.55)); for (const s of [-1, 1]) bf.add(rbox(m, 0.14, 3.2, 1.0, 0.05, s * 2.23, 3.76, -0.05)); bf.add(rbox(m, 4.8, 0.2, 1.2, 0.06, 0, 5.46, -0.02)); bf.add(rbox(lt, 4.3, 0.1, 0.9, 0.04, 0, 3.7, -0.05));
      const inn = new T.Mesh(new T.PlaneGeometry(4.3, 3.1), new T.MeshBasicMaterial({ color: C('#fff1dc') })); inn.position.set(0, 3.76, -0.46); bf.add(inn);
      for (const [x, y, c] of [[-1.5, 2.2, '#4fc3f7'], [-0.5, 2.2, '#ff8fb1'], [0.5, 2.2, '#ffd54f'], [1.5, 2.2, '#81c784'], [-1.2, 3.78, '#ffffff'], [0, 3.78, '#ffe0b2'], [1.2, 3.78, '#ffffff']]) { const pl = cyl(M(c, 0.35), 0.4, 0.4, 0.06, x, y + 0.42, -0.3, 22); pl.rotation.x = Math.PI / 2 - 0.2; bf.add(pl); }
      const doors = [-1, 1].map(s => { const d = grp(s * 2.16, 3.76, 0.45); const gm = new T.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }); const gl = new T.Mesh(new T.PlaneGeometry(1.8, 2.7), gm); gl.position.set(-s * 1.08, 0, 0.01); gl.renderOrder = 4; d.add(gl);
        for (const [w, h, x, y] of [[2.12, 0.16, -s * 1.08, 1.43], [2.12, 0.16, -s * 1.08, -1.43], [0.16, 3.0, -s * 0.08, 0], [0.16, 3.0, -s * 2.08, 0]]) d.add(rbox(lt, w, h, 0.1, 0.03, x, y, 0)); d.add(ball(M('#ffd54f', 0.3), 0.08, -s * 1.9, 0, 0.1, true)); bf.add(d); return d; });
      noSh(doors[0]); noSh(doors[1]); world.add(recv(bf)); obst('stol', cx0 - 3.6, cz - H + 0.85, 2.4, 0.85, 0.5); let op = false;
      fun(bf, 'stol', [4.8, 5.6, 1.8, 0, 2.8, 0.2], () => { op = !op; SFX.whoosh(); doors.forEach((d, i) => tw(d.rotation, { y: op ? (i ? 1.8 : -1.8) : 0 }, 420, 'inout')); if (op) [0, 1, 2].forEach(i => tone(1300 + i * 260, 0.3 + i * 0.09, 0.18, 'sine', 0.08)); else wait(430).then(() => SFX.thunk()); }, { stand: () => ({ x: cx0 - 3.6, z: cz - H + 3.9 }), fh: 6.0 });
    }
    // окна, картина, цветок, часы-тарелка
    { const w = mk.Window('#d9765a'); w.position.set(cx0 + H - 0.02, 4.3, cz - 1.0); w.rotation.y = -Math.PI / 2; world.add(w); const w2 = mk.Window('#d9765a'); w2.position.set(cx0 + 3.4, 4.3, cz - H + 0.02); world.add(w2); }
    { const pc = mk.Picture(1, '#e2a23f'); pc.position.set(cx0 + H - 0.1, 4.9, cz + 3.9); pc.rotation.y = -Math.PI / 2; pc.scale.setScalar(1.1); world.add(pc); }
    { const p = mk.Plant(); p.position.set(cx0 + H - 1.1, 0, cz + H - 1.1); world.add(p); obst('stol', cx0 + H - 1.1, cz + H - 1.1, 0.5, 0.5, 0.45); const p2 = mk.Plant(); p2.position.set(cx0 - H + 1.1, 0, cz + H - 1.1); world.add(p2); obst('stol', cx0 - H + 1.1, cz + H - 1.1, 0.5, 0.5, 0.45); }
    // люстра над столом: три тёплых плафона
    { const lg = grp(cx, 7.6 - 2.3, cz - 0.4); const br = M('#f2b84b', 0.3, { metalness: 0.4 }); lg.add(cyl(br, 0.04, 0.04, 1.0, 0, 0.9, 0, 6)); const ring = mesh(new T.TorusGeometry(1.1, 0.05, 6, 28), br); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; lg.add(ring);
      for (let i = 0; i < 3; i++) { const a = i * 2.094; lg.add(ball(M('#fff3c4', 0.5, { emissive: C('#ffdf8a'), emissiveIntensity: 0.9 }), 0.26, Math.cos(a) * 1.1, 0.2, Math.sin(a) * 1.1, true)); const r = cyl(br, 0.03, 0.03, 1.1, Math.cos(a) * 0.55, 0.4, Math.sin(a) * 0.55, 5); r.rotation.z = Math.PI / 2; r.rotation.y = -a; lg.add(r); } world.add(noSh(lg)); TICK.push(t => { lg.rotation.y = Math.sin(t * 0.4) * 0.15; }); }
  });
  function rr2(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  window.__rr2 = rr2;

  // =========================== СПАЛЬНЯ ЗАЙКИ: маленькая, ночная ===========================
  EX.push(X => {
    const { world, RM, st, alive, fun, obst, TICK, mk, say, ride, hemi, sun, ceilOf, toy } = X, R = RM.son, cx = R.cx, cz = R.cz, H = R.hs;
    const starGeo = (() => { const s = new T.Shape(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5, q = k % 2 ? 0.45 : 1; k ? s.lineTo(Math.sin(a) * q, Math.cos(a) * q) : s.moveTo(Math.sin(a) * q, Math.cos(a) * q); } return new T.ShapeGeometry(s); })();
    const glow = new T.MeshBasicMaterial({ color: C('#fff1a0'), side: T.DoubleSide });
    // кровать: изголовье у северной стены
    const bx = cx - 1.7, bz = cz - H + 2.9, bed = grp(bx, 0, bz), wh = M('#fff6ea', 0.7), pk = M('#ff9dbd', 0.95);
    bed.add(rbox(wh, 3.6, 0.9, 5.2, 0.14, 0, 0.6, 0)); bed.add(rbox(M('#ffffff', 0.95), 3.3, 0.5, 4.9, 0.2, 0, 1.2, 0));
    bed.add(rbox(wh, 3.6, 2.9, 0.34, 0.3, 0, 1.6, -2.55)); bed.add(rbox(wh, 3.6, 1.3, 0.3, 0.2, 0, 0.9, 2.55));
    { const hrt = ball(M('#ff8fb1', 0.6), [0.42, 0.42, 0.08], 0, 2.35, -2.36, true); bed.add(hrt); }
    bed.add(ball(M('#ffffff', 0.95), [1.1, 0.28, 0.62], 0, 1.62, -1.7)); // подушка
    const blanket = rbox(pk, 3.4, 0.34, 3.2, 0.16, 0, 1.52, 0.75); bed.add(blanket); bed.add(rbox(M('#fff6ea', 0.95), 3.42, 0.2, 0.7, 0.1, 0, 1.66, -0.6));
    [[-0.9, 0.2], [0.8, 0.5], [-0.2, 1.6], [1.0, 1.8], [-1.1, 1.3]].forEach(([x, z], i) => { const s = mesh(starGeo, M(['#ffe38a', '#ffffff', '#b9c6ff'][i % 3], 0.9), x, 1.705, z); s.rotation.x = -Math.PI / 2; s.rotation.z = i; s.scale.setScalar(0.26); s.castShadow = false; bed.add(s); });
    world.add(recv(bed)); obst('son', bx, bz, 1.8, 2.6, 0.45);
    { const t = mkToy('mishka'); t.scale.setScalar(0.8); t.position.set(bx + 0.9, 1.5, bz - 1.2); world.add(t); }
    // тумбочка с ночником-луной
    const nx = cx + 1.1, nz = cz - H + 0.95, ns = grp(nx, 0, nz); ns.add(rbox(wh, 1.5, 1.5, 1.3, 0.1, 0, 0.75, 0)); ns.add(rbox(M('#ffd9e6', 0.7), 1.2, 0.5, 0.08, 0.05, 0, 0.95, 0.66)); ns.add(ball(M('#ffd54f', 0.3), 0.07, 0, 0.95, 0.74, true)); world.add(recv(ns)); obst('son', nx, nz, 0.75, 0.65, 0.4);
    const moonM = M('#fff3c4', 0.5, { emissive: C('#ffe38a'), emissiveIntensity: 0.25 }), moon = grp(nx, 1.5, nz); moon.add(cyl(M('#b9a8e8', 0.5), 0.3, 0.36, 0.14, 0, 0.07, 0, 18)); moon.add(ball(moonM, 0.5, 0, 0.66, 0)); noSh(moon); world.add(moon);
    // окно в ночь
    const night = cnv(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1f2a6b'); g.addColorStop(1, '#5b6fc4'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff6c9'; x.beginPath(); x.arc(186, 66, 30, 0, 7); x.fill(); x.fillStyle = '#2b387d'; x.beginPath(); x.arc(172, 58, 26, 0, 7); x.fill();
      x.fillStyle = '#ffffff'; for (const [a, b, r] of [[40, 40, 3], [90, 70, 2], [60, 120, 2.5], [130, 30, 2], [220, 130, 2.5], [110, 150, 2], [24, 170, 2], [150, 110, 3]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
      x.fillStyle = '#2f3f7a'; x.beginPath(); x.ellipse(70, 262, 150, 80, 0, 0, 7); x.fill(); x.fillStyle = '#263468'; x.beginPath(); x.ellipse(220, 270, 120, 78, 0, 0, 7); x.fill(); });
    { const w = mk.Window('#8f7fd6', false, night); w.position.set(cx + H - 0.02, 4.3, cz + 0.6); w.rotation.y = -Math.PI / 2; world.add(w); }
    // коврик-облако, тапочки, полка с книгами
    { const t = clampT(cnv(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#f4f1ff'; for (const [a, b, r] of [[80, 140, 62], [150, 110, 76], [196, 156, 52], [120, 176, 60]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } x.fillStyle = '#d9d2ff'; for (const [a, b, r] of [[104, 140, 12], [160, 128, 14], [140, 172, 10]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } })); const r = decal(5.4, 5.4, t); r.position.set(cx + 2.0, 0.03, cz + 1.6); world.add(r); }
    for (const s of [-1, 1]) { const sl = grp(bx + 2.4 + s * 0.3, 0, bz + 0.8); sl.add(ball(M('#ff8fb1', 0.9), [0.2, 0.12, 0.36], 0, 0.12, 0, true)); sl.add(ball(M('#ffffff', 0.95), [0.17, 0.11, 0.17], 0, 0.2, 0.2, true)); sl.rotation.y = s * 0.15; world.add(noSh(sl)); }
    { const sh = mk.Shelf(false); sh.scale.setScalar(0.85); sh.position.set(cx - H + 0.7, 0, cz + 3.2); sh.rotation.y = Math.PI / 2; world.add(sh); obst('son', cx - H + 0.7, cz + 3.2, 0.6, 1.7, 0.45); }
    // звёзды на потолке и карусель-мобиль над кроватью
    const cst = []; for (let i = 0; i < 16; i++) { const s = mesh(starGeo, glow, cx + ((i * 37) % 100 / 100 - 0.5) * 10, 7.6 - 0.05, cz + ((i * 61) % 100 / 100 - 0.5) * 10); s.rotation.x = Math.PI / 2; s.rotation.z = i * 1.3; s.scale.setScalar(0.2 + (i % 3) * 0.08); s.castShadow = false; world.add(s); cst.push(s); }
    const mob = grp(bx, 7.6, bz + 0.2); mob.add(cyl(M('#ffffff', 0.6), 0.025, 0.025, 1.6, 0, -0.8, 0, 5)); { const r = mesh(new T.TorusGeometry(0.9, 0.04, 6, 24), M('#ffffff', 0.6)); r.rotation.x = Math.PI / 2; r.position.y = -1.6; mob.add(r); }
    for (let i = 0; i < 5; i++) { const a = i * 1.2566, L = 0.7 + (i % 2) * 0.5; mob.add(cyl(M('#ffffff', 0.6), 0.012, 0.012, L, Math.cos(a) * 0.9, -1.6 - L / 2, Math.sin(a) * 0.9, 4)); const s = i === 2 ? ball(M('#fff3c4', 0.5), 0.2, 0, 0, 0, true) : mesh(starGeo, M(['#ffe38a', '#ff9dbd', '#b9c6ff', '#9fe0c8'][i % 4], 0.6, { side: T.DoubleSide })); if (i !== 2) s.scale.setScalar(0.24); s.position.set(Math.cos(a) * 0.9, -1.6 - L - 0.2, Math.sin(a) * 0.9); mob.add(s); }
    noSh(mob); world.add(mob);
    // ночь: свет гаснет, звёзды светятся
    const cm = ceilOf('#dfe4ff'); let dark = false, kd = 0;
    const setDark = d => { if (dark === d) return; dark = d; tw(hemi, { intensity: d ? 0.3 : 0.7 }, 500); tw(sun, { intensity: d ? 0.06 : 0.36 }, 500); tw(cm, { emissiveIntensity: d ? 0.04 : 0.3 }, 500); tw(moonM, { emissiveIntensity: d ? 1.0 : 0.25 }, 400); hemi.color.copy(C(d ? '#aab8ff' : '#ffffff')); };
    TICK.push((t, dt) => { mob.rotation.y = t * 0.5; kd += ((dark ? 1 : 0) - kd) * Math.min(1, dt * 3); cst.forEach((s, i) => s.scale.setScalar((0.2 + (i % 3) * 0.08) * (1 + kd * (0.5 + Math.sin(t * 2.2 + i * 1.7) * 0.3)))); if (dark && st.room !== 'son' && !st.ride) setDark(false); });
    fun(moon, 'son', [1.4, 1.6, 1.4, 0, 0.6, 0], () => { setDark(!dark); tone(dark ? 700 : 1200, 0, 0.06, 'square', 0.05); if (dark) SFX.twinkle(); }, { stand: () => ({ x: nx + 0.6, z: nz + 3.0 }), fh: 1.7 });
    // лечь в кровать: колыбельная, звёзды на потолке
    const LUL = [[329.6, 0.5], [329.6, 0.5], [392, 1.5], [329.6, 0.5], [329.6, 0.5], [392, 1.5], [329.6, 0.5], [392, 0.5], [523.3, 1], [493.9, 1], [440, 1], [440, 1], [392, 1.5], [293.7, 0.5], [329.6, 0.5], [349.2, 1], [293.7, 1], [293.7, 0.5], [329.6, 0.5], [349.2, 1.5], [293.7, 0.5], [349.2, 0.5], [493.9, 0.5], [440, 0.5], [392, 1], [493.9, 1], [523.3, 2]];
    fun(bed, 'son', [3.6, 2.2, 5.2, 0, 1.2, 0], () => {
      if (st.ride) return; SFX.plop(); squash(bed, 320); const back = { x: st.x, z: st.z, yaw: st.yaw, pitch: st.pitch }; let k = 0, t = 0, n = 0, nt = 1.2, out = false; const was = dark;
      const p0 = cam.position.clone(), p1 = V(bx, 2.25, bz - 0.9), y0 = st.yaw, pch0 = st.pitch;
      setDark(true); say('spokoynoy'); zzz(V(bx + 0.8, 2.6, bz - 0.6));
      ride({ free: true, tick(dt) { t += dt; k = Math.min(1, k + dt * 0.9); const e = k * k * (3 - 2 * k);
          cam.position.lerpVectors(p0, p1, e); cam.position.y += Math.sin(t * 0.9) * 0.03 * e; const yaw = y0 + (Math.PI - y0) * e, pitch = pch0 + (1.22 - pch0) * e; cam.rotation.set(pitch, yaw, 0, 'YXZ');
          if (t > nt && n < LUL.length) { const [f, b] = LUL[n++]; tone(f, 0, b * 0.5 + 0.25, 'sine', 0.12); tone(f * 2, 0, b * 0.4, 'sine', 0.025); nt = t + b * 0.46; }
          if (n >= LUL.length && t > nt + 1.5 && !out) { out = true; this.exit(); } },
        exit() { st.x = back.x; st.z = back.z; st.yaw = back.yaw; st.pitch = back.pitch; if (!was) setDark(false); SFX.whoosh(); } });
    }, { stand: () => ({ x: bx + 3.2, z: bz + 1.2 }), fh: 2.6, d: 3.4 });
    // музыкальная шкатулка на полке у двери
    { const mb = grp(cx + H - 1.0, 0, cz + H - 1.4); mb.add(rbox(wh, 1.3, 1.3, 1.3, 0.1, 0, 0.65, 0)); const bxm = rbox(M('#b9a8e8', 0.5), 0.9, 0.5, 0.7, 0.08, 0, 1.55, 0); mb.add(bxm); const lid = grp(0, 1.8, -0.35); lid.add(rbox(M('#8f7fd6', 0.5), 0.94, 0.1, 0.74, 0.04, 0, 0.03, 0.35)); mb.add(lid);
      const dn = grp(0, 1.85, 0); dn.add(cyl(M('#ff9dbd', 0.6), 0.02, 0.16, 0.3, 0, 0.15, 0, 10)); dn.add(ball(M('#fff6ea', 0.8), 0.09, 0, 0.36, 0, true)); dn.visible = false; mb.add(dn); world.add(recv(mb)); obst('son', cx + H - 1.0, cz + H - 1.4, 0.65, 0.65, 0.4); let on = false, mt = 0, mi = 0;
      fun(mb, 'son', [1.4, 2.4, 1.4, 0, 1.2, 0], () => { on = !on; SFX.tap(); tw(lid.rotation, { x: on ? -1.2 : 0 }, 300, 'inout'); dn.visible = on; mi = 0; mt = 0; }, { fh: 2.6 });
      TICK.push((t, dt) => { if (!on) return; dn.rotation.y = t * 2; mt -= dt; if (mt <= 0 && st.room === 'son') { const [f, b] = LUL[mi++ % LUL.length]; tone(f * 2, 0, 0.5, 'sine', 0.07); tone(f * 4, 0, 0.2, 'sine', 0.02); mt = b * 0.4; } }); }
  });

  // =========================== УЛИЦА: небо, солнце, облака, трава, дом снаружи ===========================
  const GLASS = () => new T.MeshStandardMaterial({ color: 0xd7f1ff, transparent: true, opacity: 0.17, roughness: 0.05, side: T.DoubleSide, depthWrite: false });
  const SUNDIR = new T.Vector3(-34, 40, 30).normalize(); // откуда светит солнце на улице
  EX.push(X => {
    const { world, RM, TICK, SURF, K, st, stdM, wallTex } = X, O = RM.oran, D = RM.dvor, HX = O.cx + O.hs, oz = O.cz;
    const out = o => { o.userData.out = true; world.add(o); return o; };
    st.sunOut = { rooms: ['oran', 'dvor'], off: SUNDIR.clone().multiplyScalar(62) };
    // небо-купол ходит за камерой
    const sky = grp(); out(sky);
    { const t = cnv(16, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3f97ee'); g.addColorStop(0.36, '#8fcdfb'); g.addColorStop(0.495, '#e4f6ff'); g.addColorStop(0.505, '#a9dc8f'); g.addColorStop(1, '#8fce78'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
      const d = new T.Mesh(new T.SphereGeometry(200, 24, 14), new T.MeshBasicMaterial({ map: clampT(t), side: T.BackSide, depthWrite: false })); d.renderOrder = -10; sky.add(d);
      const sd = new T.Mesh(new T.CircleGeometry(11, 32), new T.MeshBasicMaterial({ color: C('#fff6c4'), depthWrite: false })); sd.position.copy(SUNDIR).multiplyScalar(185); sd.lookAt(0, 0, 0); sd.renderOrder = -8; sky.add(sd);
      const gt = clampT(cnv(128, 128, (x, w, h) => { const r = x.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, 'rgba(255,246,190,.9)'); r.addColorStop(0.35, 'rgba(255,240,170,.35)'); r.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = r; x.fillRect(0, 0, w, h); }));
      const gl = new T.Mesh(new T.PlaneGeometry(70, 70), new T.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); gl.position.copy(SUNDIR).multiplyScalar(186); gl.lookAt(0, 0, 0); gl.renderOrder = -9; sky.add(gl);
      const rays = new T.Mesh(new T.PlaneGeometry(52, 52), new T.MeshBasicMaterial({ map: clampT(cnv(128, 128, (x, w, h) => { x.translate(64, 64); for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); const r = x.createLinearGradient(0, 14, 0, 62); r.addColorStop(0, 'rgba(255,240,160,.55)'); r.addColorStop(1, 'rgba(255,240,160,0)'); x.fillStyle = r; x.beginPath(); x.moveTo(-3, 14); x.lineTo(3, 14); x.lineTo(7, 62); x.lineTo(-7, 62); x.closePath(); x.fill(); } })), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); rays.position.copy(SUNDIR).multiplyScalar(184); rays.lookAt(0, 0, 0); rays.renderOrder = -8; sky.add(rays);
      TICK.push(t2 => { sky.position.set(cam.position.x, 0, cam.position.z); rays.rotation.z = t2 * 0.1; }); }
    // облака плывут
    const clouds = []; const cm = new T.MeshBasicMaterial({ color: 0xffffff });
    for (let i = 0; i < 9; i++) { const c = grp(D.cx - 70 + ((i * 53) % 160), 44 + (i % 3) * 9, oz - 150 + i * 36); for (const [x, y, z, r] of [[0, 0, 0, 5], [4.6, -0.6, 0.6, 3.6], [-4.6, -0.8, -0.4, 3.9], [1.5, 1.8, -0.6, 3.4], [-2, 0.6, 1.2, 3]]) { const b = ball(cm, [r * 1.5, r * 0.62, r], x * 1.5, y, z, true); b.castShadow = false; c.add(b); } c.scale.setScalar(0.8 + (i % 4) * 0.25); out(c); clouds.push(c); }
    TICK.push((t, dt) => clouds.forEach((c, i) => { c.position.z += dt * (0.7 + (i % 3) * 0.3); if (c.position.z > oz + 170) c.position.z = oz - 170; }));
    // трава: три больших куска вокруг оранжереи, рисунок привязан к миру
    const gt = cnv(256, 256, (x, w, h) => { x.fillStyle = '#7fd163'; x.fillRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const px = rnd(w), py = rnd(h); x.strokeStyle = ['rgba(64,160,60,.5)', 'rgba(150,226,110,.6)', 'rgba(96,190,80,.55)'][i % 3]; x.lineWidth = 2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rr(-3, 3), py - rr(4, 9)); x.stroke(); } for (let i = 0; i < 14; i++) { x.fillStyle = ['#ffffff', '#ffe066', '#ff9dbd'][i % 3]; x.beginPath(); x.arc(rnd(w), rnd(h), 2.2, 0, 7); x.fill(); } });
    gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.anisotropy = 4; const gm = new T.MeshStandardMaterial({ map: gt, roughness: 1 });
    const ground = (x0, x1, z0, z1, room) => { const g = new T.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 9, (z0 + uv.getY(i) * (z1 - z0)) / 9); const m = new T.Mesh(g, gm); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; m.userData.wall = true; if (room) { m.userData.surf = { room, floor: true }; SURF.push(m); } return out(m); };
    ground(O.cx - O.hs - 230, O.cx - O.hs, oz - 190, oz + 190, 'dvor'); ground(O.cx - O.hs, HX, oz - 190, oz - O.hs); ground(O.cx - O.hs, HX, oz + O.hs, oz + 190);
    // стена дома: кирпич, окна со ставнями и цветами — всё нарисовано на одной плитке 16×8
    const bricks = (x, w, h) => { x.fillStyle = '#f0c7a0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(190,130,90,.55)'; x.lineWidth = 2; for (let j = 0; j * 16 <= h; j++) { x.beginPath(); x.moveTo(0, j * 16); x.lineTo(w, j * 16); x.stroke(); for (let i = 0; i <= w / 32; i++) { const bx = i * 32 + (j % 2 ? 16 : 0); x.beginPath(); x.moveTo(bx, j * 16); x.lineTo(bx, j * 16 + 16); x.stroke(); } } };
    const wt = cnv(512, 256, (x, w, h) => { bricks(x, w, h);
      const wx = 256, wy = 112; x.fillStyle = '#ffffff'; rr2(x, wx - 62, wy - 70, 124, 140, 10); x.fill(); const g = x.createLinearGradient(0, wy - 60, 0, wy + 60); g.addColorStop(0, '#8fd0ff'); g.addColorStop(1, '#d4efff'); x.fillStyle = g; x.fillRect(wx - 52, wy - 60, 104, 120); x.fillStyle = '#ffffff'; x.fillRect(wx - 4, wy - 60, 8, 120); x.fillRect(wx - 52, wy - 4, 104, 8); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(wx - 46, wy - 20); x.lineTo(wx - 20, wy - 54); x.lineTo(wx - 10, wy - 54); x.lineTo(wx - 46, wy - 8); x.fill();
      for (const s of [-1, 1]) { x.fillStyle = '#4fae7a'; rr2(x, wx + s * 66 - (s < 0 ? 44 : 0), wy - 70, 44, 140, 6); x.fill(); x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 3; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(wx + s * 66 - (s < 0 ? 38 : -6), wy - 54 + k * 22); x.lineTo(wx + s * 66 + (s < 0 ? -6 : 38), wy - 54 + k * 22); x.stroke(); } }
      x.fillStyle = '#b3733f'; rr2(x, wx - 70, wy + 70, 140, 22, 6); x.fill(); for (let k = 0; k < 6; k++) { x.fillStyle = '#4fae4d'; x.beginPath(); x.arc(wx - 56 + k * 22, wy + 66, 11, 0, 7); x.fill(); x.fillStyle = ['#ff6fae', '#ffd21f', '#f0352b'][k % 3]; x.beginPath(); x.arc(wx - 56 + k * 22, wy + 58, 6.5, 0, 7); x.fill(); } });
    wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.anisotropy = 4; const wm = new T.MeshStandardMaterial({ map: wt, roughness: 1 });
    const pt = cnv(256, 128, (x, w, h) => bricks(x, w, h)); pt.wrapS = pt.wrapT = T.RepeatWrapping; pt.anisotropy = 4; const pm = new T.MeshStandardMaterial({ map: pt, roughness: 1 });
    // кусок стены, смотрит на запад: u вдоль z (16 единиц на плитку с окном, 8 на простой кирпич), v вверх (8 единиц)
    const wallW = (z0, z1, y0, y1, mat, uw, surf) => { const g = new T.PlaneGeometry(z1 - z0, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (z0 + uv.getX(i) * (z1 - z0)) / uw + 0.5, (y0 + uv.getY(i) * (y1 - y0)) / 8); const m = new T.Mesh(g, mat); m.rotation.y = -Math.PI / 2; m.position.set(HX, (y0 + y1) / 2, (z0 + z1) / 2); if (surf) { m.userData.surf = { room: 'oran', nx: -1, nz: 0 }; SURF.push(m); } return out(m); };
    const TOP = 32, G = 16; // G — ширина полосы над оранжереей
    wallW(oz - 152, oz - G, 0, TOP, wm, 16); wallW(oz + G, oz + 152, 0, TOP, wm, 16); wallW(oz - G, oz + G, 16, TOP, wm, 16);
    wallW(oz - G, oz - K.DW / 2, 0, 16, pm, 8, 1); wallW(oz + K.DW / 2, oz + G, 0, 16, pm, 8, 1); wallW(oz - K.DW / 2, oz + K.DW / 2, K.DH, 16, pm, 8, 1);
    // крыша
    { const rm = M('#c0563f', 0.8), ev = mesh(new T.BoxGeometry(4.4, 0.9, 306), M('#ffffff', 0.7), HX - 0.9, TOP + 0.45, oz); ev.castShadow = false; out(ev); const rf = mesh(new T.BoxGeometry(38, 0.8, 310), rm, HX + 13, TOP + 9.6, oz); rf.rotation.z = 0.5; rf.castShadow = false; out(rf); }
    // деревья и холмы за забором
    const tree = (x, z, s, kind) => { const g = grp(x, 0, z), tr = M('#8b5a3c', 0.9); g.add(cyl(tr, 0.3 * s, 0.5 * s, 3 * s, 0, 1.5 * s, 0, 8)); const cs = ['#5fbf58', '#74d06a', '#4fae4d', '#69c45f'];
      if (kind) { for (let i = 0; i < 3; i++) g.add(cone(M(cs[(i + kind) % 4], 0.95), (2.4 - i * 0.55) * s, 2.6 * s, 0, (3.4 + i * 1.5) * s, 0, 10)); } else for (const [a, b, c, r] of [[0, 4.6, 0, 2.2], [-1.3, 3.8, 0.3, 1.5], [1.3, 3.9, -0.2, 1.6], [0.2, 5.9, 0.2, 1.4]]) g.add(ball(M(cs[Math.round(r * 10) % 4], 0.95), r * s, a * s, b * s, c * s, true)); return out(g); };
    const Hd = D.hs + 2.5;
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2 + 0.1, r = Hd * 1.42 + ((i * 7) % 5) * 3.6; let x = D.cx + Math.cos(a) * r, z = D.cz + Math.sin(a) * r * 1.05; if (x > O.cx - O.hs - 2.5) { x = O.cx - O.hs - 2.5 + ((i * 3) % 4) * 4.5; z = oz + (z < oz ? -1 : 1) * (O.hs + 6 + ((i * 5) % 6) * 5); } if (Math.abs(x - D.cx) < Hd && Math.abs(z - D.cz) < Hd) continue; if (x > HX - 2) continue; tree(x, z, 1.25 + ((i * 13) % 5) * 0.22, i % 3); }
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.5 + i / 8), r = 125, h = ball(M(['#7fce68', '#6cc257', '#8ad876'][i % 3], 1), [46 + (i % 3) * 14, 16 + (i % 2) * 9, 40], D.cx + Math.cos(a) * r, -3, D.cz + Math.sin(a) * r * 1.2, false); h.castShadow = false; out(h); }
    X.OUT = { out, HX, pm };
  });

  // =========================== ОРАНЖЕРЕЯ ===========================
  EX.push(X => {
    const { world, RM, st, alive, fun, toy, obst, TICK, SURF, K, say, wpos, floorTex, stdM, hq } = X, R = RM.oran, cx = R.cx, cz = R.cz, H = R.hs, { out } = X.OUT;
    const EH = 6.6, RH = 10.0, BH = 1.3, W2 = H + 0.2, wh = M('#ffffff', 0.6), gm = GLASS(), bk = M('#d98f6a', 0.9);
    const add = o => { o.userData.out = true; world.add(o); return o; }; // стены оранжереи видны и со двора
    // пол из светлого камня
    { const f = hq(cx - H, cx + H + 0.3, cz - H, cz + H, 0, stdM(floorTex({ kind: 'stone', a: '#e9dcc4', b: '#cdbb9c', c: '#dcc9a8', rep: 5 }), 0.9)); f.receiveShadow = true; f.userData.surf = { room: 'oran', floor: true }; SURF.push(f); }
    // цоколь, стойки, стекло, крыша
    const box = (w, h, d, x, y, z, m = wh) => { const b = mesh(new T.BoxGeometry(w, h, d), m, x, y, z); b.castShadow = false; b.receiveShadow = true; return b; };
    const sh = grp(); add(sh);
    for (const s of [-1, 1]) {
      sh.add(box(2 * H + 0.4, BH, 0.4, cx - 0.2, BH / 2, cz + s * W2, bk)); sh.add(box(2 * H + 0.6, 0.14, 0.62, cx - 0.2, BH + 0.07, cz + s * W2));
      for (let i = 0; i <= 6; i++) sh.add(box(0.22, EH - BH, 0.22, cx - H - 0.2 + i * (2 * H + 0.2) / 6 + (i === 6 ? -0.11 : 0), (EH + BH) / 2 + 0.14, cz + s * W2));
      sh.add(box(2 * H + 0.4, 0.22, 0.26, cx - 0.2, EH + 0.11, cz + s * W2)); sh.add(box(2 * H + 0.4, 0.12, 0.16, cx - 0.2, 3.95, cz + s * W2));
      const g = new T.Mesh(new T.PlaneGeometry(2 * H + 0.2, EH - BH), gm); g.position.set(cx - 0.1, (EH + BH) / 2, cz + s * W2); g.renderOrder = 6; sh.add(g);
      // западная стена по обе стороны от двери
      const L = H - K.DW / 2 - 0.3, zc = cz + s * (K.DW / 2 + 0.3 + L / 2);
      sh.add(box(0.4, BH, L, cx - W2, BH / 2, zc, bk)); sh.add(box(0.62, 0.14, L + 0.1, cx - W2, BH + 0.07, zc)); sh.add(box(0.16, 0.12, L, cx - W2, 3.95, zc));
      const gw = new T.Mesh(new T.PlaneGeometry(L, EH - BH), gm); gw.rotation.y = Math.PI / 2; gw.position.set(cx - W2, (EH + BH) / 2, zc); gw.renderOrder = 6; sh.add(gw);
      sh.add(box(0.26, EH, 0.3, cx - W2, EH / 2, cz + s * (K.DW / 2 + 0.15))); sh.add(box(0.22, EH - BH, 0.22, cx - W2, (EH + BH) / 2 + 0.14, cz + s * (K.DW / 2 + 0.3 + L / 2)));
      // скат крыши
      const SL = Math.hypot(W2, RH - EH), an = Math.atan2(RH - EH, W2);
      const rg = new T.Mesh(new T.PlaneGeometry(2 * H + 0.4, SL), gm); rg.rotation.order = 'YXZ'; rg.rotation.x = s * (Math.PI / 2 - an); rg.position.set(cx - 0.2, (EH + RH) / 2 + 0.06, cz + s * W2 / 2); rg.renderOrder = 6; sh.add(rg);
      for (let i = 0; i <= 6; i++) { const r = box(0.16, 0.16, SL, cx - H - 0.2 + i * (2 * H + 0.2) / 6 + (i === 6 ? -0.11 : 0), (EH + RH) / 2 + 0.1, cz + s * W2 / 2); r.rotation.x = s * an; sh.add(r); }
    }
    sh.add(box(0.3, 0.26, K.DW + 0.6, cx - W2, K.DH + 0.13, cz)); sh.add(box(0.26, 0.22, 2 * W2 + 0.2, cx - W2, EH + 0.11, cz)); sh.add(box(2 * H + 0.5, 0.26, 0.26, cx - 0.2, RH + 0.12, cz));
    { const g = new T.Mesh(new T.PlaneGeometry(K.DW, EH - K.DH - 0.26), gm); g.rotation.y = Math.PI / 2; g.position.set(cx - W2, (EH + K.DH + 0.26) / 2, cz); g.renderOrder = 6; sh.add(g);
      const tri = new T.Shape(); tri.moveTo(-W2, 0); tri.lineTo(W2, 0); tri.lineTo(0, RH - EH); tri.closePath(); const tg = new T.Mesh(new T.ShapeGeometry(tri), gm); tg.rotation.y = Math.PI / 2; tg.position.set(cx - W2, EH + 0.22, cz); tg.renderOrder = 6; sh.add(tg);
      sh.add(box(0.16, RH - EH, 0.16, cx - W2, (EH + RH) / 2 + 0.1, cz)); }
    // ступенька к двору
    { const stp = mesh(new T.BoxGeometry(1.5, 0.1, K.DW + 0.4), M('#d8c8ad', 0.9), cx - H - 0.65, 0.05, cz); stp.castShadow = false; stp.receiveShadow = true; add(stp); }

    // ---------- цветы ----------
    const flower = (kind, col, h) => { const g = grp(), gr = M('#4fae4d', 0.9);
      g.add(cyl(gr, 0.045, 0.06, h, 0, h / 2, 0, 6)); for (const s of [-1, 1]) { const l = ball(gr, [0.26, 0.05, 0.11], s * 0.24, h * 0.42, 0, true); l.rotation.z = s * 0.5; g.add(l); }
      if (kind === 0) { g.add(ball(M(col, 0.5), [0.2, 0.27, 0.2], 0, h + 0.2, 0, true)); }
      else { const hd = grp(0, h + 0.1, 0); hd.rotation.x = 0.5; hd.add(ball(M(kind === 2 ? '#7a4a22' : '#ffd21f', 0.6), [0.17, 0.08, 0.17], 0, 0.02, 0, true)); const n = kind === 2 ? 10 : 7; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, p = ball(M(col, 0.6), [0.14, 0.035, 0.09], Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26, true); p.rotation.y = -a; hd.add(p); } if (kind === 2) hd.scale.setScalar(1.5); g.add(hd); }
      return noSh(g); };
    const FC = ['#f0352b', '#ff6fae', '#ffd21f', '#ffffff', '#b25de0', '#ff8a1c'];
    const beds = [];
    const planter = (z, kinds) => {
      const g = grp(cx, 0, z), wd = M('#b3733f', 0.7); g.add(rbox(wd, 14.4, 1.05, 1.7, 0.08, 0, 0.53, 0)); const soil = rbox(M('#6b4a35', 1), 14.0, 0.2, 1.3, 0.06, 0, 1.03, 0); soil.castShadow = false; g.add(soil); for (const x of [-4.8, 0, 4.8]) g.add(rbox(M('#8a5a34', 0.7), 0.24, 1.22, 1.78, 0.05, x, 0.61, 0));
      const fl = []; for (let i = 0; i < 11; i++) { const k = kinds[i % kinds.length], f = flower(k, k === 2 ? '#ffc21f' : FC[(i * 5 + kinds.length) % FC.length], k === 2 ? 2.0 : 1.0 + (i % 3) * 0.22); f.position.set(-6.2 + i * 1.24, 1.1, (i % 2 ? 0.25 : -0.25)); f.rotation.y = i; f.scale.setScalar(0.45); g.add(f); fl.push(f); }
      world.add(recv(g)); obst('oran', cx, z, 7.3, 0.9, 0.45); const B = { g, fl, lv: 0, z }; beds.push(B);
      TICK.push(t => fl.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.2 + i * 0.9) * 0.05; }));
      fun(g, 'oran', [14.4, 2.6, 2.0, 0, 1.3, 0], () => water(B), { recv: true, fh: 3.6, stand: () => ({ x: Math.max(cx - 6, Math.min(cx + 6, st.x)), z: z + (z < cz ? 3.4 : -3.4) }), look: () => V(Math.max(cx - 6, Math.min(cx + 6, st.x)), 1.6, z) });
      return B;
    };
    planter(cz - H + 1.05, [0, 1]); planter(cz + H - 1.05, [2, 1, 0]);
    // лейка: возьми её и полей грядку — цветы подрастут
    const can = grp(cx + 6.6, 0, cz + 3.4); { const m = M('#4fa3f7', 0.4); const b = grp(0, 0.45, 0); b.add(cyl(m, 0.42, 0.46, 0.8, 0, 0, 0, 18)); const sp = cyl(m, 0.06, 0.1, 0.9, 0.62, 0.1, 0, 8); sp.rotation.z = -0.9; b.add(sp); b.add(cyl(M('#ffd54f', 0.4), 0.2, 0.08, 0.14, 0.98, 0.38, 0, 12).rotateZ(-0.9)); const hd = mesh(new T.TorusGeometry(0.34, 0.05, 6, 16, Math.PI), m, -0.4, 0.05, 0); hd.rotation.z = Math.PI / 2; b.add(hd); can.add(b); }
    world.add(can); const canIt = toy(can, 'oran', 0.8, 0, -0.2); canIt.hry = Math.PI / 2;
    let done = false, wb = false;
    async function water(B) {
      if (wb) return;
      if (st.held !== canIt) { SFX.soft(); B.fl.forEach((f, i) => { if (i % 3 === 0) wobble(f, 0.2); }); if (can.parent === world) nudge(can); return; }
      wb = true; tw(can.rotation, { x: -0.9 }, 220); noise(0, 1.1, 0.06, 2600); noise(0.3, 0.9, 0.05, 3200);
      const from = wpos(can); for (let i = 0; i < 16; i++) { const d = ball(M('#7fd0ff', 0.2), 0.07, from.x, from.y, from.z, true); d.castShadow = false; world.add(d); const to = V(st.x + rr(-2.6, 2.6), 1.6, B.z + rr(-0.4, 0.4)); wait(i * 55).then(() => arc(d, to, 420, 0.9).then(() => world.remove(d))); }
      await wait(900); if (!alive()) return; tw(can.rotation, { x: 0 }, 200);
      if (B.lv < 2) { B.lv++; const s = [0.45, 0.75, 1.0][B.lv]; B.fl.forEach((f, i) => tws(f, s, 600, 'back', i * 50)); [0, 2, 4, 5].forEach((n, i) => tone(NOTY[n], i * 0.09, 0.3, 'triangle', 0.1)); burst(V(st.x, 2.6, B.z), 10, ['#ff9dbd', '#ffe066', '#ffffff', '#9fe0c8']); }
      else { SFX.chirp(); B.fl.forEach((f, i) => { if (i % 2) hop(f, 0.2); }); }
      if (!done && beds.every(b => b.lv >= 2)) { done = true; await wait(500); if (alive()) { SFX.fanfare(); burst(V(st.x, 3.4, st.z - 1), 26); bfs.forEach(b => { b.r *= 1.0; b.sp *= 1.5; }); say(praise()); } }
      wb = false;
    }
    // лимонное дерево в кадке
    { const tx = cx + 4.0, tz = cz - 4.0, t = grp(tx, 0, tz); t.add(window.mkLathe([[0, 0], [0.75, 0], [1.0, 1.1], [0.9, 1.1], [0.7, 0.9], [0, 0.9]], M('#e07a4d', 0.7)));
      t.add(cyl(M('#8b5a3c', 0.9), 0.12, 0.17, 2.2, 0, 2.0, 0, 8)); const cr = grp(0, 3.6, 0); [[0, 0, 0, 1.15], [-0.75, -0.3, 0.2, 0.8], [0.75, -0.25, -0.1, 0.82], [0.1, 0.75, 0.1, 0.8]].forEach(([x, y, z, r], i) => cr.add(ball(M(i % 2 ? '#3f9a42' : '#4fae4d', 0.95), r, x, y, z))); t.add(cr);
      const lem = [[-0.9, 3.2, 0.7], [0.8, 3.0, 0.75], [0.1, 2.75, 1.0], [-0.4, 4.2, 0.85], [1.1, 3.7, 0.3], [-1.2, 3.6, -0.2]].map(([x, y, z]) => { const l = ball(M('#ffe14a', 0.45), [0.2, 0.26, 0.2], x, y, z, true); l.userData.home = V(x, y, z); t.add(l); return l; });
      world.add(recv(t)); obst('oran', tx, tz, 1.0, 1.0, 0.45); let li = 0;
      fun(t, 'oran', [2.6, 5.0, 2.6, 0, 2.5, 0], async () => { wobble(cr, 0.07); SFX.chirp(); const l = lem[li++ % lem.length]; if (l.userData.busy) return; l.userData.busy = true; const dst = V(l.position.x * 1.6, 0.26, 1.5 + Math.abs(l.position.z)); await arc(l, dst, 520, 0.2, 'in'); SFX.thunk(); hop(l, 0.5); await wait(1900); if (!alive()) return; l.position.copy(l.userData.home); popIn(l, 1); l.scale.set(0.2, 0.26, 0.2); l.userData.busy = false; }, { fh: 5.4 }); }
    // пруд с лягушкой, кувшинками и фонтанчиком
    { const px = cx - 4.0, pz = cz + 4.0, p = grp(px, 0, pz); const rim = mesh(new T.TorusGeometry(1.95, 0.32, 10, 30), M('#cdbb9c', 0.9)); rim.rotation.x = Math.PI / 2; rim.scale.z = 0.9; rim.position.y = 0.26; p.add(rim);
      const wtr = new T.Mesh(new T.CircleGeometry(1.92, 36), new T.MeshStandardMaterial({ color: C('#4fc3f7'), roughness: 0.15 })); wtr.rotation.x = -Math.PI / 2; wtr.position.y = 0.34; wtr.receiveShadow = true; p.add(wtr);
      const pads = [[-0.9, 0.5], [0.8, -0.7], [0.5, 1.0], [-0.6, -1.0]].map(([x, z], i) => { const d = cyl(M('#5fbf58', 0.8), 0.42, 0.42, 0.05, x, 0.385, z, 16); d.castShadow = false; p.add(d); if (i % 2) { const f = ball(M('#ff9dbd', 0.6), [0.14, 0.1, 0.14], x + 0.1, 0.48, z, true); p.add(f); } return d; });
      const frog = grp(pads[0].position.x, 0.41, pads[0].position.z), fm = M('#6cc24a', 0.6); frog.add(ball(fm, [0.26, 0.18, 0.3], 0, 0.18, 0)); for (const s of [-1, 1]) { frog.add(ball(fm, 0.09, s * 0.13, 0.36, 0.16, true)); frog.add(ball(MAT.eye, 0.045, s * 0.13, 0.39, 0.22, true)); frog.add(ball(fm, [0.12, 0.07, 0.16], s * 0.24, 0.06, -0.08, true)); } p.add(frog);
      const jets = []; for (let i = 0; i < 7; i++) { const d = ball(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }), 0.07, 0, 0, 0, true); d.castShadow = false; p.add(d); jets.push(d); } p.add(cyl(M('#cdbb9c', 0.9), 0.12, 0.2, 0.5, 0, 0.5, 0, 10));
      const fish = ball(M('#ff8a1c', 0.4), [0.24, 0.1, 0.12], 0, 0.3, 0, true); fish.castShadow = false; p.add(fish);
      world.add(p); obst('oran', px, pz, 1.9, 1.8, 0.45); let fi = 0, fb = false;
      TICK.push(t => { jets.forEach((d, i) => { const k = (t * 0.9 + i / 7) % 1; d.position.set(Math.sin(i * 2.4) * k * 0.5, 0.75 + Math.sin(k * Math.PI) * 1.5, Math.cos(i * 2.4) * k * 0.5); d.material.opacity = 0.9 - k * 0.5; }); fish.position.set(Math.cos(t * 0.8) * 1.3, 0.36, Math.sin(t * 0.8) * 1.3); fish.rotation.y = -t * 0.8; if (!fb) frog.scale.y = 1 + Math.sin(t * 3) * 0.05; });
      fun(p, 'oran', [4.4, 1.8, 4.2, 0, 0.7, 0], async () => { if (fb) return; fb = true; tone(190, 0, 0.14, 'square', 0.07, 120); tone(190, 0.2, 0.18, 'square', 0.07, 110); const d = pads[++fi % pads.length]; const to = V(d.position.x, 0.41, d.position.z); frog.rotation.y = Math.atan2(to.x - frog.position.x, to.z - frog.position.z); await wait(380); await arc(frog, to, 420, 0.9); SFX.plop(); squash(frog, 260); fb = false; }, { fh: 2.4 }); }
    // пальмы в кадках и подвесные кашпо
    for (const [x, z] of [[-7.2, -4.6], [7.4, 6.0]]) { const g = grp(cx + x, 0, cz + z); g.add(window.mkLathe([[0, 0], [0.5, 0], [0.66, 0.8], [0.58, 0.8], [0.46, 0.66], [0, 0.66]], M('#ffffff', 0.6))); g.add(cyl(M('#9a6a43', 0.9), 0.1, 0.16, 2.6, 0, 1.9, 0, 8));
      const lv = []; for (let i = 0; i < 7; i++) { const pv = grp(0, 3.2, 0); pv.rotation.y = i * 0.9; const l = ball(M(i % 2 ? '#4fae4d' : '#66c45c', 0.9), [1.25, 0.06, 0.3], 1.1, 0.1, 0, true); l.rotation.z = -0.45; pv.add(l); g.add(pv); lv.push(pv); } TICK.push(t => lv.forEach((pv, i) => { pv.rotation.z = Math.sin(t * 0.9 + i) * 0.05; }));
      world.add(noSh(g)); obst('oran', cx + x, cz + z, 0.6, 0.6, 0.4); }
    const hang = []; for (const [x, z] of [[-4.6, -3.4], [4.6, 3.4], [-4.6, 3.6], [1.0, -3.6]]) { const g = grp(cx + x, EH + 1.2, cz + z); g.add(cyl(wh, 0.015, 0.015, 1.5, 0, -0.75, 0, 4)); g.add(window.mkLathe([[0, -2.0], [0.34, -2.0], [0.46, -1.5], [0.4, -1.5], [0.3, -1.9], [0, -1.9]], M('#ff9dbd', 0.6), 14)); for (let i = 0; i < 6; i++) g.add(ball(M(i % 2 ? '#4fae4d' : '#74d06a', 0.9), 0.2, Math.cos(i * 1.05) * 0.3, -1.55 - (i % 3) * 0.28, Math.sin(i * 1.05) * 0.3, true)); g.add(ball(M(FC[hang.length], 0.5), 0.14, 0.12, -1.3, 0.2, true)); world.add(noSh(g)); hang.push(g); }
    TICK.push(t => hang.forEach((g, i) => { g.rotation.z = Math.sin(t * 0.8 + i * 1.7) * 0.04; }));
    // бабочки
    const bfs = X.bfly = []; const wingG = new T.CircleGeometry(0.2, 10);
    const bfly = (x, y, z, col, r, room) => { const g = grp(x, y, z), m = new T.MeshBasicMaterial({ color: C(col), side: T.DoubleSide }); g.add(ball(M('#3a2a20', 0.6), [0.035, 0.035, 0.16], 0, 0, 0, true)); const ws = [-1, 1].map(s => { const pv = grp(0, 0, 0), w = new T.Mesh(wingG, m); w.rotation.x = -Math.PI / 2; w.position.x = s * 0.2; w.scale.z = 1.25; pv.add(w); g.add(pv); return pv; }); g.userData.room = room; world.add(noSh(g)); const B = { g, ws, x, y, z, r, sp: 0.5 + Math.random() * 0.4, ph: Math.random() * 6 }; bfs.push(B); return B; };
    [['#ff9dbd', 2.6], ['#ffe066', 3.4], ['#9fd8ff', 2.2], ['#ffffff', 3.0], ['#ffb26b', 2.8]].forEach(([c, r], i) => bfly(cx + [-3, 4, 0, -5, 5][i], 3.0 + (i % 3) * 0.7, cz + [-5, 4.6, 0, 4, -5][i], c, r, 'oran'));
    TICK.push(t => bfs.forEach(b => { const a = t * b.sp + b.ph, px = b.x + Math.sin(a) * b.r, pz = b.z + Math.sin(a * 1.7 + 1) * b.r * 0.6; b.g.rotation.y = Math.atan2(px - b.g.position.x, pz - b.g.position.z); b.g.position.set(px, b.y + Math.sin(a * 2.3) * 0.5, pz); const f = Math.sin(t * 16 + b.ph) * 0.9; b.ws[0].rotation.z = f; b.ws[1].rotation.z = -f; }));
    X.bflyMake = bfly; X.flowerMake = flower; X.FC = FC;
  });

  // =========================== ДВОР: детская площадка ===========================
  EX.push(X => {
    const { world, RM, st, alive, fun, obst, TICK, K, say, ride, wpos } = X, R = RM.dvor, cx = R.cx, cz = R.cz, H = R.hs, EYE = K.EYE;
    const wh = M('#ffffff', 0.6), wd = M(WOOD, 0.7), dk = M(DWOOD, 0.7), RED = M('#f0352b', 0.45), BLU = M('#2a6df4', 0.45), YEL = M('#ffd21f', 0.45), GRN = M('#35b24a', 0.45);
    const add = o => { world.add(o); return o; };
    const S2 = { free: true }; // общий вид «я катаюсь»: плавно пересаживаем камеру
    const seat = (r, pose) => { const p0 = cam.position.clone(), q0 = cam.quaternion.clone(), e = new T.Euler(0, 0, 0, 'YXZ'), q1 = new T.Quaternion(), p1 = new T.Vector3(); let k = 0;
      return dt => { k = Math.min(1, k + dt * 1.6); const s = k * k * (3 - 2 * k), o = pose(dt, s); p1.set(o[0], o[1], o[2]); e.set(o[4], o[3], 0); q1.setFromEuler(e); cam.position.lerpVectors(p0, p1, s); cam.quaternion.copy(q0).slerp(q1, s); }; };
    // ---------- забор из штакетника: один общий объект ----------
    { const F = H - 0.3, sh = new T.Shape(); sh.moveTo(-0.17, 0); sh.lineTo(0.17, 0); sh.lineTo(0.17, 1.55); sh.lineTo(0, 1.85); sh.lineTo(-0.17, 1.55); sh.closePath();
      const g = new T.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); g.translate(0, 0.12, -0.04);
      const pos = []; const GW = K.DW / 2 + 0.55;
      for (let a = -F; a <= F + 0.01; a += 0.5) { pos.push([cx + a, cz - F, 0], [cx + a, cz + F, 0], [cx - F, cz + a, 1]); if (Math.abs(a) > GW) pos.push([cx + F, cz + a, 1]); }
      const im = new T.InstancedMesh(g, wh, pos.length), d = new T.Object3D(); pos.forEach(([x, z, r], i) => { d.position.set(x, 0, z); d.rotation.y = r ? Math.PI / 2 : 0; d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.userData.room = 'dvor'; add(im);
      const rail = (x, z, lx, lz) => { for (const y of [0.55, 1.3]) { const b = mesh(new T.BoxGeometry(lx || 0.07, 0.14, lz || 0.07), wh, x, y, z); b.castShadow = false; add(b); } };
      rail(cx, cz - F - 0.075, 2 * F + 0.3, 0); rail(cx, cz + F + 0.075, 2 * F + 0.3, 0); rail(cx - F - 0.075, cz, 0, 2 * F + 0.3);
      const L = F - GW; for (const s of [-1, 1]) { rail(cx + F + 0.075, cz + s * (GW + L / 2), 0, L + 0.2);
        const p = grp(cx + F, 0, cz + s * (GW + 0.02)); p.add(rbox(wh, 0.42, 2.5, 0.42, 0.06, 0, 1.25, 0)); p.add(ball(M('#ff8fb1', 0.5), 0.3, 0, 2.72, 0)); add(p); }
      for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const p = rbox(wh, 0.36, 2.2, 0.36, 0.06, cx + sx * F, 1.1, cz + sz * F); add(p); } }
    // ---------- дорожка из камней ----------
    { const t = clampT(cnv(512, 128, (x, w, h) => { for (let i = 0; i < 15; i++) { const px = 22 + i * 33.5, py = i % 2 ? 44 : 84; x.fillStyle = ['#e9dcc4', '#d8c8ad', '#f2e6cf'][i % 3]; x.beginPath(); x.ellipse(px, py, 22, 30, (i % 3 - 1) * 0.3, 0, 7); x.fill(); x.strokeStyle = 'rgba(150,130,100,.45)'; x.lineWidth = 3; x.stroke(); } }));
      const d = decal(15.5, 3.4, t, 0.035); d.position.set(cx + H - 6.0, 0.035, cz); add(d); }
    // ---------- качели ----------
    { const sx = cx - 2.5, sz = cz - 10.5, BY = 6.3, L = 4.75, g = grp(sx, 0, sz);
      for (const s of [-1, 1]) for (const f of [-1, 1]) { const leg = cyl(RED, 0.14, 0.14, 6.75, s * 3.3, BY / 2, f * 1.25, 10); leg.rotation.x = f * -0.38; g.add(leg); }
      const beam = cyl(BLU, 0.15, 0.15, 7.0, 0, BY, 0, 10); beam.rotation.z = Math.PI / 2; g.add(beam);
      const mkSeat = (x, col) => { const pv = grp(x, BY, 0); for (const s of [-1, 1]) { const r = cyl(M('#e8e2d6', 0.8), 0.03, 0.03, L, s * 0.62, -L / 2, 0, 5); r.castShadow = false; pv.add(r); } pv.add(rbox(col, 1.5, 0.14, 0.62, 0.06, 0, -L, 0)); g.add(pv); return pv; };
      const s1 = mkSeat(-1.5, YEL), s2 = mkSeat(1.5, GRN);
      const bear = actor(mkMishka()); bear.scale.setScalar(0.62); bear.position.set(0, -L + 0.07, 0); s1.add(bear);
      add(recv(g)); obst('dvor', sx - 3.3, sz, 0.3, 1.5, 0.5); obst('dvor', sx + 3.3, sz, 0.3, 1.5, 0.5);
      let ba = 0.32, a = 0, w = 0, mine = false, t0 = 0;
      TICK.push((t, dt) => { s1.rotation.x = -Math.sin(t * 1.9) * ba; ba += (0.32 - ba) * dt * 0.25; if (!mine) { a += w * dt; w += (-a * 3.6 - w * 0.8) * dt; s2.rotation.x = -a; } });
      fun(s1, 'dvor', [1.9, 2.6, 2.4, 0, -L + 1.0, 0], () => { ba = 0.75; SFX.whoosh(); happy(bear, false); }, { stand: () => ({ x: sx - 1.5, z: sz + 4.6 }), fh: 2.6, look: () => V(sx - 1.5, 2.2, sz) });
      fun(s2, 'dvor', [1.9, 2.4, 2.4, 0, -L + 0.9, 0], () => {
        if (st.ride) return; mine = true; t0 = 0; let amp = 0, last = 0; SFX.plop();
        const px = sx + 1.5, cam1 = seat(null, (dt, s) => { t0 += dt; amp = Math.min(0.62, amp + dt * 0.11); a = Math.sin(t0 * 1.9) * amp; s2.rotation.x = -a; const sg = Math.sign(Math.cos(t0 * 1.9)); if (sg !== last && amp > 0.2) { last = sg; tone(sg > 0 ? 260 : 220, 0, 0.5, 'sine', 0.05, sg > 0 ? 520 : 400); }
          const le = L - 1.55; return [px, BY - le * Math.cos(a), sz + le * Math.sin(a), Math.PI, 0.04 - a * 0.75]; });
        ride({ free: true, tick: cam1, exit() { mine = false; w = 0; SFX.plop(); } });
      }, { stand: () => ({ x: sx + 1.5, z: sz + 4.6 }), fh: 2.4, look: () => V(sx + 1.5, 2.0, sz) }); }
    // ---------- горка ----------
    { const gx = cx - 10.4, gz = cz + 1.0, PH = 3.7, RUN = 7.2, g = grp(gx, 0, gz), an = Math.atan2(PH - 0.35, RUN), SL = Math.hypot(PH - 0.35, RUN);
      for (const sx of [-1, 1]) for (const s of [-1, 1]) g.add(cyl(BLU, 0.13, 0.13, PH + 1.5, sx * 0.95, (PH + 1.5) / 2, s * 0.95, 8));
      g.add(rbox(YEL, 2.2, 0.2, 2.2, 0.06, 0, PH - 0.1, 0));
      { const rf = cone(RED, 1.9, 1.3, 0, PH + 2.1, 0, 4); rf.rotation.y = Math.PI / 4; g.add(rf); }
      for (const s of [-1, 1]) { const b = cyl(RED, 0.07, 0.07, 2.0, 0, PH + 1.1, s * 0.95, 6); b.rotation.z = Math.PI / 2; g.add(b); const bw = cyl(RED, 0.07, 0.07, 1.9, -0.95, PH + 1.1, 0, 6); bw.rotation.x = Math.PI / 2; if (s > 0) g.add(bw); }
      // лесенка с запада
      for (const s of [-1, 1]) { const r = cyl(GRN, 0.09, 0.09, 4.2, -1.75, PH / 2, s * 0.62, 6); r.rotation.z = -0.33; g.add(r); }
      for (let i = 0; i < 6; i++) { const y = 0.5 + i * 0.58, r = cyl(YEL, 0.07, 0.07, 1.24, -2.42 + (y / PH) * 1.33, y, 0, 6); r.rotation.x = Math.PI / 2; g.add(r); }
      // скат на восток
      { const ch = grp(1.1 + RUN / 2, (PH + 0.35) / 2 - 0.1, 0); ch.rotation.z = -an; ch.add(rbox(RED, SL, 0.14, 1.7, 0.05, 0, 0, 0)); for (const s of [-1, 1]) ch.add(rbox(YEL, SL, 0.5, 0.14, 0.05, 0, 0.25, s * 0.86)); g.add(ch);
        g.add(rbox(RED, 1.5, 0.14, 1.7, 0.05, 1.1 + RUN + 0.7, 0.28, 0)); g.add(cyl(BLU, 0.1, 0.1, 0.3, 1.1 + RUN + 1.2, 0.15, 0, 8)); }
      add(recv(g)); obst('dvor', gx - 0.6, gz, 2.0, 1.1, 0.5); obst('dvor', gx + 5.6, gz, 4.3, 0.95, 0.45);
      fun(g, 'dvor', [4.6, 6.2, 2.6, -0.8, 3.1, 0], () => {
        if (st.ride) return; SFX.tap(); const p0 = cam.position.clone(), y0 = st.yaw, pt0 = st.pitch; let t = 0, wz = false;
        const key = [[0, p0.x, p0.y, p0.z], [0.8, gx - 3.0, EYE, gz], [2.6, gx - 0.9, PH + EYE * 0.72, gz], [3.3, gx + 0.9, PH + EYE * 0.6, gz], [4.5, gx + 1.1 + RUN, 0.4 + EYE * 0.55, gz], [5.0, gx + RUN + 3.4, EYE * 0.8, gz], [5.4, gx + RUN + 4.0, EYE, gz]];
        const r = ride({ tick(dt) { t += dt; let i = 0; while (i < key.length - 2 && t > key[i + 1][0]) i++; const A = key[i], B = key[i + 1]; let k = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))); if (i === 3) k = k * k; else if (i !== 4) k = k * k * (3 - 2 * k);
            cam.position.set(A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k + (i === 1 ? Math.abs(Math.sin(t * 9)) * 0.1 : 0), A[3] + (B[3] - A[3]) * k);
            const e = Math.min(1, t / 0.8), yaw = y0 + angN(-Math.PI / 2 - y0) * (e * e * (3 - 2 * e)), pitch = i === 1 ? 0.35 : i === 3 ? -0.42 : i === 2 ? -0.15 : -0.05; cam.rotation.set(cam.rotation.x + (pitch - cam.rotation.x) * Math.min(1, dt * 5), yaw, 0, 'YXZ');
            if (i === 3 && !wz) { wz = true; tone(700, 0, 1.1, 'sine', 0.09, 200); noise(0, 1.1, 0.05, 900); } if (i === 1 && Math.sin(t * 9) * Math.sin((t - dt) * 9) < 0) tone(300 + t * 60, 0, 0.06, 'square', 0.03);
            if (t >= 5.4) r.exit(); },
          exit() { st.x = gx + RUN + 4.0; st.z = gz; st.yaw = -Math.PI / 2; st.pitch = -0.05; SFX.good(); } });
      }, { stand: () => ({ x: gx - 4.4, z: gz }), fh: 4.2, look: () => V(gx, 3.0, gz) }); }
    // ---------- песочница: куличики ----------
    { const px = cx + 8.5, pz = cz + 9.5, g = grp(px, 0, pz), W = 5.6;
      for (const s of [-1, 1]) { g.add(rbox(wd, W + 0.5, 0.6, 0.5, 0.08, 0, 0.3, s * W / 2)); g.add(rbox(wd, 0.5, 0.6, W - 0.5, 0.08, s * W / 2, 0.3, 0)); }
      for (const [a, b] of [[-1, -1], [1, 1]]) g.add(rbox(M(a < 0 ? '#ff8fb1' : '#4fc3f7', 0.5), 1.3, 0.12, 1.3, 0.05, a * (W / 2 - 0.3), 0.66, b * (W / 2 - 0.3)));
      const st2 = cnv(128, 128, (x, w, h) => { x.fillStyle = '#f3d892'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = ['rgba(214,180,105,.6)', 'rgba(255,240,190,.7)'][i % 2]; x.fillRect(rnd(w), rnd(h), 2, 2); } }); st2.wrapS = st2.wrapT = T.RepeatWrapping; st2.repeat.set(2, 2);
      const sand = mesh(new T.BoxGeometry(W - 0.5, 0.4, W - 0.5), new T.MeshStandardMaterial({ map: st2, roughness: 1 }), 0, 0.2, 0); sand.castShadow = false; sand.receiveShadow = true; g.add(sand);
      const SY = 0.4, bucket = grp(-1.7, SY, 1.5); bucket.add(window.mkLathe([[0, 0], [0.3, 0], [0.42, 0.6], [0.37, 0.6], [0.27, 0.05], [0, 0.05]], RED, 18)); g.add(bucket);
      const shov = grp(1.8, SY, 1.6); { const b = rbox(BLU, 0.3, 0.05, 0.42, 0.03, 0, 0.03, 0.2); shov.add(b); const hd = cyl(YEL, 0.04, 0.04, 0.7, 0, 0.05, -0.3, 6); hd.rotation.x = Math.PI / 2; shov.add(hd); shov.rotation.y = 0.5; } g.add(shov);
      const SP = [[-1.2, -1.2], [0, -1.5], [1.2, -1.2], [-0.6, -0.2], [0.6, -0.2]], pies = []; let n = 0, busy = false; const pm = M('#e3c276', 1);
      add(recv(g)); obst('dvor', px, pz, W / 2 + 0.2, W / 2 + 0.2, 0.45);
      fun(g, 'dvor', [W, 1.8, W, 0, 0.9, 0], async () => {
        if (busy) return; busy = true;
        if (n >= 5) { for (const p of pies) { tws(p, 0.01, 260, 'in'); noise(0, 0.12, 0.05, 700); await wait(120); } await wait(200); pies.forEach(p => g.remove(p)); pies.length = 0; n = 0; busy = false; return; }
        const [x, z] = SP[n], home = bucket.position.clone(); noise(0, 0.25, 0.06, 900); await arc(bucket, V(x, SY + 0.62, z), 380, 0.9); if (!alive()) return; bucket.rotation.x = Math.PI; SFX.thunk(); await wait(260);
        const p = window.mkLathe([[0, 0], [0.42, 0], [0.3, 0.55], [0, 0.6]], pm, 18); p.position.set(x, SY, z); g.add(p); pies.push(p); popIn(p, 1, 0, 300); bucket.rotation.x = 0; await arc(bucket, home, 360, 0.9); if (!alive()) return;
        n++; say('chislo_' + n); if (n === 5) { await wait(900); if (alive()) { SFX.fanfare(); burst(V(px, 2.2, pz), 20); } }
        busy = false;
      }, { stand: () => ({ x: px, z: pz - W / 2 - 2.2 }), fh: 1.9, look: () => V(px, 0.6, pz) }); }
    // ---------- карусель ----------
    { const kx = cx - 8.5, kz = cz + 10.0, RR = 2.7, g = grp(kx, 0, kz), sp = grp(0, 0, 0);
      g.add(cyl(dk, 0.5, 0.7, 0.3, 0, 0.15, 0, 16));
      const ct = cnv(256, 256, (x, w, h) => { const cs = ['#f0352b', '#ffd21f', '#2a6df4', '#35b24a']; for (let i = 0; i < 8; i++) { x.fillStyle = cs[i % 4]; x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 128, i * Math.PI / 4, (i + 1) * Math.PI / 4); x.closePath(); x.fill(); } x.fillStyle = '#ffffff'; x.beginPath(); x.arc(128, 128, 22, 0, 7); x.fill(); });
      const top = new T.MeshStandardMaterial({ map: clampT(ct), roughness: 0.6 }), sideM = M('#ffffff', 0.6); const disc = mesh(new T.CylinderGeometry(RR, RR, 0.22, 36), [sideM, top, sideM], 0, 0.45, 0); disc.receiveShadow = true; sp.add(disc);
      sp.add(cyl(YEL, 0.12, 0.12, 2.3, 0, 1.6, 0, 10)); sp.add(ball(RED, 0.26, 0, 2.85, 0));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, b = grp(Math.cos(a) * 1.75, 0.56, Math.sin(a) * 1.75); b.rotation.y = -a; const m = [RED, YEL, BLU, GRN][i]; b.add(rbox(m, 0.7, 0.14, 0.9, 0.05, 0, 0.55, 0)); b.add(cyl(sideM, 0.05, 0.05, 0.55, 0, 0.27, 0, 6)); const bar = cyl(m, 0.045, 0.045, 1.9, -0.9, 1.5, 0, 6); bar.rotation.z = 0.95; sp.add(b); b.add(bar); }
      g.add(sp); add(recv(g)); obst('dvor', kx, kz, RR, RR, 0.4);
      let w = 0, mine = false, nt = 0, ni = 0; const TUNE = [0, 2, 4, 2, 0, 4, 5, 4, 2, 4, 5, 7, 5, 4, 2, 0];
      TICK.push((t, dt) => { sp.rotation.y += w * dt; if (!mine) w *= Math.max(0, 1 - dt * 0.7); });
      fun(g, 'dvor', [2 * RR, 3.0, 2 * RR, 0, 1.5, 0], () => {
        if (st.ride) return; mine = true; SFX.plop(); let t = 0; const a0 = Math.atan2(st.z - kz, st.x - kx) + sp.rotation.y; nt = 0; ni = 0;
        const c1 = seat(null, dt => { t += dt; w = Math.min(1.5, w + dt * 0.35); if (t > 16) w = Math.max(0.3, w - dt * 0.9); const a = a0 - sp.rotation.y, x = kx + Math.cos(a) * 1.75, z = kz + Math.sin(a) * 1.75;
          nt -= dt; if (nt <= 0) { tone(NOTY[TUNE[ni++ % TUNE.length] % NOTY.length], 0, 0.3, 'triangle', 0.07); nt = 0.3; }
          return [x, 0.56 + EYE * 0.72, z, Math.atan2(-Math.cos(a), -Math.sin(a)) + 0.9, -0.06]; });
        const r = ride({ free: true, tick(dt) { c1(dt); if (t > 19) r.exit(); }, exit() { mine = false; SFX.whoosh(); } });
      }, { stand: () => ({ x: kx + 0.5, z: kz - RR - 2.0 }), fh: 2.4, look: () => V(kx, 1.4, kz) }); }
    // ---------- батут ----------
    { const bx = cx + 8.5, bz = cz - 9.5, RR = 2.5, TY = 1.0, g = grp(bx, 0, bz);
      const rim = mesh(new T.TorusGeometry(RR, 0.22, 10, 32), BLU, 0, TY, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(cyl(M('#c9d2dc', 0.4), 0.07, 0.07, TY, Math.cos(a) * RR, TY / 2, Math.sin(a) * RR, 6)); }
      const mt = cnv(128, 128, (x, w, h) => { x.fillStyle = '#39424e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd21f'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 26, 0, 7); x.stroke(); x.fillStyle = '#ffd21f'; x.beginPath(); x.arc(64, 64, 7, 0, 7); x.fill(); });
      const mat = mesh(new T.CircleGeometry(RR - 0.12, 32), new T.MeshStandardMaterial({ map: clampT(mt), roughness: 0.8, side: T.DoubleSide }), 0, TY, 0); mat.rotation.x = -Math.PI / 2; mat.castShadow = false; mat.receiveShadow = true; g.add(mat);
      add(g); obst('dvor', bx, bz, RR, RR, 0.4);
      fun(g, 'dvor', [2 * RR, 1.6, 2 * RR, 0, 0.8, 0], () => {
        if (st.ride) return; SFX.boing(); let t = 0, hmax = 0.8, ph = 0, n = 0;
        const c1 = seat(null, dt => { t += dt; const T2 = 0.42 + Math.sqrt(hmax) * 0.34; ph += dt / T2; if (ph >= 1) { ph -= 1; n++; hmax = Math.min(4.2, hmax + 0.55); tone(200 + hmax * 30, 0, 0.3, 'sine', 0.14, 480 + hmax * 60); mat.position.y = TY - 0.3; tw(mat.position, { y: TY }, 260, 'back'); }
          const y = 4 * hmax * ph * (1 - ph); return [bx, TY + EYE * 0.9 + y, bz, st.yaw, st.pitch - (ph - 0.5) * 0.12]; });
        const r = ride({ free: true, look: true, tick(dt) { c1(dt); if (n >= 16) r.exit(); }, exit() { SFX.plop(); } });
      }, { stand: () => ({ x: bx, z: bz + RR + 2.0 }), fh: 2.0, look: () => V(bx, 1.2, bz) }); }
    // ---------- большое дерево со скворечником ----------
    { const tx = cx - 12.5, tz = cz - 12.0, g = grp(tx, 0, tz), tr = M('#8b5a3c', 0.9);
      g.add(cyl(tr, 0.55, 0.85, 6.0, 0, 3.0, 0, 12)); const br = cyl(tr, 0.16, 0.24, 3.0, 1.3, 5.6, 0.6, 8); br.rotation.z = -0.9; g.add(br);
      const cr = grp(0, 8.2, 0); [[0, 0, 0, 3.3], [-2.3, -0.8, 0.6, 2.2], [2.4, -0.6, -0.3, 2.3], [0.4, 2.0, 0.3, 2.3], [0.2, -0.6, 2.2, 2.0], [-0.6, -0.4, -2.1, 2.1]].forEach(([x, y, z, r], i) => cr.add(ball(M(['#5fbf58', '#74d06a', '#4fae4d'][i % 3], 0.95), r, x, y, z))); g.add(cr);
      [[1.8, 6.6, 2.4], [-1.9, 6.9, 2.0], [0.2, 6.1, 3.0], [2.9, 7.6, 1.2]].forEach(([x, y, z]) => g.add(ball(M('#f0352b', 0.35), 0.24, x, y, z, true)));
      const hs = grp(0.2, 4.3, 0.86); hs.add(rbox(M('#ffd98a', 0.7), 0.9, 1.0, 0.7, 0.05, 0, 0.5, 0)); { const rf = cone(RED, 0.85, 0.55, 0, 1.27, 0, 4); rf.rotation.y = Math.PI / 4; hs.add(rf); } const hole = cyl(M('#3a2a20', 1), 0.17, 0.17, 0.04, 0, 0.6, 0.36, 14); hole.rotation.x = Math.PI / 2; hole.castShadow = false; hs.add(hole); hs.add(cyl(tr, 0.03, 0.03, 0.3, 0, 0.3, 0.5, 5).rotateX(Math.PI / 2)); g.add(hs);
      const bird = mkPtichka('#4fc3f7'); bird.scale.setScalar(0.7); bird.position.set(0.2, 4.72, 1.2); bird.visible = false; g.add(bird);
      add(recv(g)); obst('dvor', tx, tz, 0.9, 0.9, 0.5); let fb = false;
      TICK.push(t => { cr.rotation.z = Math.sin(t * 0.7) * 0.012; });
      fun(g, 'dvor', [2.6, 6.4, 2.6, 0, 3.2, 0], async () => { if (fb) return; fb = true; wobble(cr, 0.03); bird.visible = true; popIn(bird, 0.7, 0, 220); SFX.chirp(); await wait(350); const home = bird.position.clone();
        for (const [x, y, z] of [[2.6, 5.4, 3.4], [4.0, 3.2, 5.0], [0.5, 2.4, 5.6], [-2.2, 4.4, 3.4]]) { const to = V(x, y, z); bird.rotation.y = Math.atan2(to.x - bird.position.x, to.z - bird.position.z); await arc(bird, to, 620, 0.5); if (!alive()) return; SFX.chirp(); }
        bird.rotation.y = Math.PI; await arc(bird, home, 620, 0.6); bird.rotation.y = 0; await wait(500); tws(bird, 0.01, 200, 'in').then(() => { bird.visible = false; }); fb = false; }, { stand: () => ({ x: tx + 3.2, z: tz + 4.6 }), fh: 5.4, look: () => V(tx, 4.6, tz) }); }
    // ---------- будка и собака ----------
    { const kx = cx + 13.0, kz = cz - 3.6, g = grp(kx, 0, kz); g.rotation.y = -Math.PI / 2;
      g.add(rbox(M('#ffd98a', 0.75), 2.3, 1.8, 2.5, 0.06, 0, 0.9, 0)); for (const s of [-1, 1]) { const r = rbox(RED, 1.75, 0.14, 2.9, 0.04, s * 0.62, 2.25, 0); r.rotation.z = s * -0.72; g.add(r); }
      { const sh = new T.Shape(); sh.moveTo(-1.15, 0); sh.lineTo(1.15, 0); sh.lineTo(0, 1.0); sh.closePath(); for (const s of [-1, 1]) { const f = mesh(new T.ShapeGeometry(sh), new T.MeshStandardMaterial({ color: C('#ffd98a'), roughness: 0.75, side: T.DoubleSide }), 0, 1.8, s * 1.2); g.add(f); } }
      const door = mesh(new T.CircleGeometry(0.62, 20), M('#3a2a20', 1), 0, 0.72, 1.262); door.castShadow = false; g.add(door);
      add(recv(g)); obst('dvor', kx, kz, 1.3, 1.25, 0.45);
      const dog = actor(mkZver('sobaka')); dog.scale.setScalar(0.8); dog.position.set(kx - 2.6, 0, kz + 0.6); dog.rotation.y = -Math.PI / 2 + 0.5; add(dog);
      const bowl = grp(kx - 2.4, 0, kz - 1.4); bowl.add(window.mkLathe([[0, 0], [0.42, 0], [0.5, 0.26], [0.44, 0.26], [0.36, 0.06], [0, 0.06]], BLU, 16)); add(bowl);
      obst('dvor', kx - 2.6, kz + 0.6, 0.6, 0.8, 0.4); let db = false;
      fun(dog, 'dvor', [1.9 / 0.8, 2.6 / 0.8, 2.4 / 0.8, 0, 1.3 / 0.8, 0], async () => { if (db) return; db = true; Voice.say('zvuk_sobaka', dog); happy(dog, false); await wait(900); db = false; }, { stand: () => ({ x: kx - 6.0, z: kz + 1.6 }), fh: 2.6 }); }
    // ---------- скамейка, клумбы, кусты, бабочки ----------
    { const b = grp(cx + 13.2, 0, cz + 5.2); b.rotation.y = -Math.PI / 2; for (let i = 0; i < 3; i++) b.add(rbox(wd, 3.4, 0.12, 0.36, 0.04, 0, 1.0, -0.4 + i * 0.4)); for (let i = 0; i < 2; i++) b.add(rbox(wd, 3.4, 0.36, 0.12, 0.04, 0, 1.55 + i * 0.46, -0.66)); for (const s of [-1, 1]) { b.add(rbox(GRN, 0.16, 1.0, 1.2, 0.04, s * 1.5, 0.5, 0)); b.add(rbox(GRN, 0.16, 1.3, 0.16, 0.04, s * 1.5, 1.6, -0.62)); } add(recv(b)); obst('dvor', cx + 13.2, cz + 5.2, 0.8, 1.8, 0.4); }
    const FCc = X.FC, fl = [];
    for (let i = 0; i < 46; i++) { const side = i % 3, a = -H + 1.6 + ((i * 7.3) % (2 * H - 3.2)), k = i % 4 === 3 ? 2 : i % 2, f = X.flowerMake(k, k === 2 ? '#ffc21f' : FCc[i % FCc.length], k === 2 ? 2.2 : 0.8 + (i % 3) * 0.25);
      const off = H - 1.05 - (i % 2) * 0.45; if (side === 0) f.position.set(cx + a, 0, cz - off); else if (side === 1) f.position.set(cx + a, 0, cz + off); else f.position.set(cx - off, 0, cz + a); f.rotation.y = i * 1.3; add(f); fl.push(f); }
    TICK.push(t => { if (st.room !== 'dvor' && st.room !== 'oran') return; fl.forEach((f, i) => { f.rotation.z = Math.sin(t * 1.3 + i) * 0.06; }); });
    for (const [x, z, s] of [[-15.2, 6.4, 0.8], [15.2, -13.6, 0.7], [15.3, 14.6, 0.75], [-15.0, -5.0, 0.6], [3.0, 15.4, 0.6]]) { const k = mkKust(); k.scale.setScalar(s); k.position.set(cx + x, 0, cz + z); k.rotation.y = x; add(k); }
    [['#ff9dbd', 3.2, -4, 2.4, 3], ['#ffe066', 4.0, 6, 3.0, -4], ['#ffffff', 3.0, -9, 2.2, -6], ['#9fd8ff', 3.6, 3, 3.6, 9], ['#ffb26b', 2.6, 11, 2.0, 0], ['#d6a3ff', 3.4, -11, 2.8, 8]].forEach(([c, r, x, y, z]) => X.bflyMake(cx + x, y, cz + z, c, r, 'dvor'));
    // птички щебечут, пока гуляешь во дворе
    let ch = 2; TICK.push((t, dt) => { if (st.room !== 'dvor') return; ch -= dt; if (ch <= 0) { ch = rr(2.5, 6); SFX.chirp(); } });
  });
  const angN = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
})();
