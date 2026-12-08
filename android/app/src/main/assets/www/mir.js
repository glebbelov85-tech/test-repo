// «Ночная смена» — здание кафе «Карусель»: офис сторожа, коридоры, зал, сцена, вентиляция, камеры.
'use strict';
const MIR = (() => {
  const { mat, box, sph, cyl, cone, tor, grp, canvasTex } = U;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- текстуры ----------
  const rep = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const lin = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return rep(t); };
  const col = (c) => { const t = lin(c); t.encoding = THREE.sRGBEncoding; return t; };
  function speck(g, w, h, n, rgb, aMax, sMin, sMax) {
    for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${rgb},${Math.random() * aMax})`; const s = sMin + Math.random() * (sMax - sMin); g.fillRect(Math.random() * w, Math.random() * h, s, s); }
  }
  function blot(g, w, h, n, rgb, aMax, rMin, rMax) {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = rMin + Math.random() * (rMax - rMin);
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${rgb},${Math.random() * aMax})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  // кафельный пол в шашечку: цвет, рельеф швов, глянец плиток
  function tiles(n = 8, a = '#b9b3a3', b = '#17171a') {
    const S = 512, t = S / n;
    const cc = U.canvas(S, S, (g) => {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * t, y * t, t, t);
        g.fillStyle = `rgba(${(x + y) % 2 ? '0,0,0' : '255,255,255'},${Math.random() * 0.07})`; g.fillRect(x * t, y * t, t, t);
      }
      blot(g, S, S, 60, '45,34,24', 0.3, 10, 70);
      speck(g, S, S, 1500, '40,32,24', 0.14, 1, 4);
      g.strokeStyle = 'rgba(22,18,14,0.95)'; g.lineWidth = 3;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, S); g.moveTo(0, i * t); g.lineTo(S, i * t); g.stroke(); }
    });
    const hc = U.canvas(S, S, (g) => {
      g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, S, S);
      speck(g, S, S, 2500, '255,255,255', 0.06, 1, 3); speck(g, S, S, 500, '0,0,0', 0.25, 1, 3);
      g.strokeStyle = '#202020'; g.lineWidth = 4;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, S); g.moveTo(0, i * t); g.lineTo(S, i * t); g.stroke(); }
      for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(40,40,40,0.8)'; g.lineWidth = 1; const x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 60, y + (Math.random() - 0.5) * 60); g.stroke(); }
    });
    const rc = U.canvas(S, S, (g) => {
      g.fillStyle = '#4a4a4a'; g.fillRect(0, 0, S, S);              // плитка блестит
      blot(g, S, S, 80, '235,235,235', 0.6, 12, 80);                  // затёртые места
      speck(g, S, S, 1200, '255,255,255', 0.25, 1, 4);
      g.strokeStyle = '#f0f0f0'; g.lineWidth = 4;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, S); g.moveTo(0, i * t); g.lineTo(S, i * t); g.stroke(); }
    });
    return { map: col(cc), normalMap: rep(U.normalMap(hc, 2.2)), roughnessMap: lin(rc), roughness: 1, metalness: 0.0 };
  }
  // стена: штукатурка, кафельный поясок в шашечку, деревянная панель и плинтус
  function wallSet(top = '#6d6a62', band1 = '#8c1f22', band2 = '#151515', panel = '#3b2a20') {
    const S = 512, y0 = S * 0.62, q = S / 16;
    const cc = U.canvas(S, S, (g) => {
      g.fillStyle = top; g.fillRect(0, 0, S, S);
      blot(g, S, S, 50, '0,0,0', 0.16, 20, 110); blot(g, S, S, 25, '255,245,225', 0.08, 20, 90);
      speck(g, S, S, 5000, '0,0,0', 0.09, 1, 3);
      for (let i = 0; i < 14; i++) {      // подтёки с потолка
        const x = Math.random() * S, L = S * (0.15 + Math.random() * 0.45), gr = g.createLinearGradient(0, 0, 0, L);
        gr.addColorStop(0, 'rgba(38,28,18,0.4)'); gr.addColorStop(1, 'rgba(38,28,18,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3 + Math.random() * 7, L);
      }
      for (let i = 0; i < 5; i++) {       // трещины
        g.strokeStyle = 'rgba(25,20,16,0.55)'; g.lineWidth = 1; let x = Math.random() * S, y = Math.random() * y0 * 0.8; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 7; k++) { x += (Math.random() - 0.5) * 34; y += 8 + Math.random() * 22; g.lineTo(x, Math.min(y, y0)); } g.stroke();
      }
      for (let x = 0; x < 16; x++) for (let r = 0; r < 2; r++) { g.fillStyle = (x + r) % 2 ? band1 : band2; g.fillRect(x * q + 1, y0 + r * q + 1, q - 2, q - 2); }
      g.fillStyle = panel; g.fillRect(0, y0 + q * 2, S, S - y0 - q * 2);
      for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(0,0,0,${0.1 + Math.random() * 0.25})`; g.fillRect(x * q * 2, y0 + q * 2, 2, S); g.fillStyle = `rgba(255,220,180,${Math.random() * 0.05})`; g.fillRect(x * q * 2 + 2, y0 + q * 2, q * 2 - 2, S); }
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, S - 26, S, 26); g.fillStyle = 'rgba(255,230,200,0.1)'; g.fillRect(0, S - 26, S, 2);
      blot(g, S, S, 25, '20,14,10', 0.3, 10, 50);
      // детские каракули мелками
      const cr = ['#d8402a', '#2a63ad', '#e8c23a', '#2a8a4a'];
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = cr[i % 4]; g.globalAlpha = 0.5; g.lineWidth = 2; let x = Math.random() * S, y = y0 - 20 - Math.random() * 70; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { x += (Math.random() - 0.5) * 36; y += (Math.random() - 0.5) * 26; g.lineTo(x, y); } g.stroke(); g.globalAlpha = 1;
      }
    });
    const hc = U.canvas(S, S, (g) => {
      g.fillStyle = '#909090'; g.fillRect(0, 0, S, S);
      blot(g, S, S, 120, '255,255,255', 0.2, 6, 40); blot(g, S, S, 120, '0,0,0', 0.2, 6, 40);
      speck(g, S, S, 4000, '0,0,0', 0.15, 1, 3);
      g.fillStyle = '#404040'; g.fillRect(0, y0, S, q * 2);
      for (let x = 0; x < 16; x++) for (let r = 0; r < 2; r++) { g.fillStyle = '#d0d0d0'; g.fillRect(x * q + 2, y0 + r * q + 2, q - 4, q - 4); }
      g.fillStyle = '#a0a0a0'; g.fillRect(0, y0 + q * 2, S, S);
      for (let x = 0; x < 8; x++) { g.fillStyle = '#303030'; g.fillRect(x * q * 2, y0 + q * 2, 3, S); }
      g.fillStyle = '#e0e0e0'; g.fillRect(0, S - 26, S, 26);
    });
    const rc = U.canvas(S, S, (g) => {
      g.fillStyle = '#eeeeee'; g.fillRect(0, 0, S, S);
      g.fillStyle = '#555555'; g.fillRect(0, y0, S, q * 2);
      g.fillStyle = '#9a9a9a'; g.fillRect(0, y0 + q * 2, S, S);
      blot(g, S, S, 40, '255,255,255', 0.5, 10, 60);
    });
    return { map: col(cc), normalMap: rep(U.normalMap(hc, 1.6)), roughnessMap: lin(rc), roughness: 1 };
  }
  function brickSet() {
    const S = 256;
    const hc = U.canvas(S, S, (g) => {
      g.fillStyle = '#303030'; g.fillRect(0, 0, S, S);
      for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const v = 150 + Math.random() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x * 34 + (y % 2) * 17 + 2, y * 16 + 2, 30, 12); }
      speck(g, S, S, 1500, '0,0,0', 0.3, 1, 3);
    });
    const cc = U.canvas(S, S, (g) => {
      g.fillStyle = '#2a1c18'; g.fillRect(0, 0, S, S);
      for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { const c = 62 + Math.random() * 40; g.fillStyle = `rgb(${c | 0},${c * 0.45 | 0},${c * 0.36 | 0})`; g.fillRect(x * 34 + (y % 2) * 17 + 2, y * 16 + 2, 30, 12); }
      blot(g, S, S, 30, '10,10,12', 0.5, 10, 60); speck(g, S, S, 1200, '0,0,0', 0.25, 1, 3);
    });
    return { map: col(cc), normalMap: rep(U.normalMap(hc, 2.5)), roughness: 0.95 };
  }
  // листовой металл; ribs > 0 — гофра (ставни дверей)
  function metalSet(ribs = 0, base = '#5b6066') {
    const S = 256;
    const hc = U.canvas(S, S, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
      if (ribs) for (let y = 0; y < S; y++) { const v = 128 + Math.sin(y / S * Math.PI * 2 * ribs) * 110 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, S, 1); }
      else { for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.12})`; g.fillRect(0, Math.random() * S, S, 1); } }
      g.fillStyle = '#f0f0f0'; [[14, 14], [S - 14, 14], [14, S - 14], [S - 14, S - 14]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); });
      blot(g, S, S, 12, '0,0,0', 0.5, 5, 22);
    });
    const cc = U.canvas(S, S, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(0, Math.random() * S, S, 1); }
      blot(g, S, S, 30, '70,38,16', 0.45, 6, 44);       // ржавчина
      for (let i = 0; i < 10; i++) { const x = Math.random() * S, L = 30 + Math.random() * 120, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, 'rgba(60,30,12,0.5)'); gr.addColorStop(1, 'rgba(60,30,12,0)'); g.fillStyle = gr; g.fillRect(x, Math.random() * S * 0.5, 2 + Math.random() * 4, L); }
      speck(g, S, S, 1200, '0,0,0', 0.18, 1, 3);
    });
    const rc = U.canvas(S, S, (g) => { g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, S, S); blot(g, S, S, 40, '255,255,255', 0.7, 6, 44); speck(g, S, S, 800, '255,255,255', 0.3, 1, 3); });
    return { map: col(cc), normalMap: rep(U.normalMap(hc, ribs ? 3 : 1.5)), roughnessMap: lin(rc), roughness: 1, metalness: 0.75 };
  }
  // потолочные плиты с дырочками и пятнами протечек
  function ceilSet() {
    const S = 256;
    const cc = U.canvas(S, S, (g) => {
      g.fillStyle = '#3a3a3c'; g.fillRect(0, 0, S, S);
      speck(g, S, S, 2600, '0,0,0', 0.35, 1, 2);
      blot(g, S, S, 6, '60,42,20', 0.55, 20, 70);
      g.strokeStyle = '#141416'; g.lineWidth = 4; g.strokeRect(0, 0, S, S); g.beginPath(); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
    });
    const hc = U.canvas(S, S, (g) => {
      g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, S, S); speck(g, S, S, 2600, '0,0,0', 0.6, 1, 2);
      g.strokeStyle = '#202020'; g.lineWidth = 5; g.strokeRect(0, 0, S, S); g.beginPath(); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
    });
    return { map: col(cc), normalMap: rep(U.normalMap(hc, 2)), roughness: 1 };
  }
  function woodSet(base = '#5a3d26') {
    const S = 256;
    const cc = U.canvas(S, S, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '20,10,4' : '255,210,160'},${Math.random() * 0.16})`; g.lineWidth = 1 + Math.random() * 2; const y = Math.random() * S; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(S * 0.3, y + (Math.random() - 0.5) * 12, S * 0.6, y + (Math.random() - 0.5) * 12, S, y + (Math.random() - 0.5) * 6); g.stroke(); }
      blot(g, S, S, 14, '10,6,2', 0.4, 8, 40);
      for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(20,12,6,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(Math.random() * S, Math.random() * S, 12 + Math.random() * 8, 0, 7); g.stroke(); }   // следы от кружек
    });
    return { map: col(cc), roughness: 0.55 };
  }
  function checker(n = 6, a = '#f2efe6', b = '#c03030') {
    return canvasTex(256, 256, (g, w) => {
      const s = w / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * s, y * s, s, s); }
      blot(g, w, w, 20, '60,40,20', 0.3, 8, 40);
    });
  }
  const hazardTex = () => canvasTex(128, 32, (g, w, h) => {
    for (let i = -2; i < 10; i++) { g.fillStyle = i % 2 ? '#d8a818' : '#111'; g.beginPath(); g.moveTo(i * 16, h); g.lineTo(i * 16 + 16, h); g.lineTo(i * 16 + 32, 0); g.lineTo(i * 16 + 16, 0); g.fill(); }
    blot(g, w, h, 14, '20,14,8', 0.6, 3, 14);
  });
  const curtainTex = (c1 = '#4b1d63', c2 = '#2d0f3d') => canvasTex(128, 256, (g, w, h) => {
    for (let x = 0; x < w; x++) { const k = (Math.sin(x / 6) + 1) / 2; g.fillStyle = k > 0.5 ? c1 : c2; g.fillRect(x, 0, 1, h); g.fillStyle = `rgba(0,0,0,${0.35 * (1 - Math.abs(Math.sin(x / 6)))})`; g.fillRect(x, 0, 1, h); }
    g.fillStyle = '#e8c33a';
    for (let i = 0; i < 18; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 7, a = k * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(0.3, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  // картинка на старых мониторах: зелёный текст охранной системы
  const screenTex = (k) => canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#041008'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#39d877'; g.font = '15px "PT Mono", monospace';
    const L = k ? ['КАРУСЕЛЬ-ОХРАНА v2.1', '', 'КАМ 01 .... НОРМА', 'КАМ 02 .... НОРМА', 'КАМ 06 .... НОРМА', 'КАМ 10 .... ??????', 'ДВЕРИ ..... ОТКРЫТЫ', '', '> _'] : ['ЖУРНАЛ СМЕНЫ', '', '00:00 смена принята', '00:14 шум в зале', '01:30 движение К3', '02:02 ОШИБКА ДАТЧИКА', '02:03 ОШИБКА ДАТЧИКА', '02:03 ОШИБКА ДАТЧ'];
    L.forEach((t, i) => g.fillText(t, 12, 24 + i * 20));
    for (let y = 0; y < h; y += 3) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, w, 1); }
    const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.7); gr.addColorStop(0, 'rgba(60,255,140,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const cobwebTex = () => { const t = canvasTex(256, 256, (g, w, h) => {
    g.strokeStyle = 'rgba(225,225,225,0.55)'; g.lineWidth = 1;
    for (let i = 0; i <= 7; i++) { const a = i / 7 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); }
    for (let r = 30; r < 250; r += 22 + Math.random() * 16) { g.beginPath(); for (let i = 0; i <= 7; i++) { const a = i / 7 * Math.PI / 2, rr = r * (0.9 + Math.random() * 0.12); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (i) g.quadraticCurveTo(Math.cos(a - 0.11) * rr * 0.9, Math.sin(a - 0.11) * rr * 0.9, x, y); else g.moveTo(x, y); } g.stroke(); }
  }); return t; };
  const glowTex = () => canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  // детский рисунок: кружочки-звери и подпись
  function drawing(title, col) {
    return canvasTex(256, 200, (g, w, h) => {
      g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, h);
      g.lineWidth = 5; g.strokeStyle = col; g.fillStyle = col;
      g.beginPath(); g.arc(128, 80, 40, 0, 7); g.stroke();
      g.beginPath(); g.arc(112, 72, 6, 0, 7); g.arc(144, 72, 6, 0, 7); g.fill();
      g.beginPath(); g.arc(128, 92, 16, 0.2, Math.PI - 0.2); g.stroke();
      g.beginPath(); g.moveTo(128, 120); g.lineTo(128, 170); g.moveTo(100, 140); g.lineTo(156, 140); g.moveTo(128, 170); g.lineTo(108, 196); g.moveTo(128, 170); g.lineTo(148, 196); g.stroke();
      g.fillStyle = '#2a4fbf'; g.font = 'bold 22px Rubik, Arial'; g.fillText(title, 10, 28);
    });
  }
  function poster(lines, bg = '#c9a227', fg = '#1a1a1a') {
    return canvasTex(256, 360, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = fg; g.textAlign = 'center';
      lines.forEach((l, i) => { g.font = (i === 0 ? 'bold 40px' : '24px') + ' "Russo One", Rubik, Arial'; g.fillText(l, w / 2, 70 + i * 50); });
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.1})`; g.fillRect(Math.random() * w, Math.random() * h, 4, 4); }
    });
  }
  const silhouetteTex = () => canvasTex(128, 256, (g, w, h) => {
    const gr = g.createRadialGradient(64, 128, 10, 64, 128, 120);
    gr.addColorStop(0, 'rgba(0,0,0,0.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(64, 50, 30, 0, 7); g.fill();
    g.beginPath(); g.ellipse(64, 140, 42, 70, 0, 0, 7); g.fill();
    g.fillRect(38, 190, 20, 66); g.fillRect(70, 190, 20, 66);
    g.beginPath(); g.arc(40, 24, 12, 0, 7); g.arc(88, 24, 12, 0, 7); g.fill();
  });

  // ---------- стены с проёмами ----------
  // раскладка текстуры по настоящим размерам коробки (без клонов материала)
  function tileBox(me, tu, tv, uo = 0, vo = 0) {
    const p = me.geometry.parameters, uv = me.geometry.attributes.uv;
    for (let f = 0; f < 6; f++) {
      const ul = f < 2 ? p.depth : p.width, vl = f < 2 || f > 3 ? p.height : p.depth;
      for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * ul / tu + uo, uv.getY(i) * vl / tv + vo); }
    }
    uv.needsUpdate = true; return me;
  }
  // стена вдоль X (axis='x') или вдоль Z; holes: [{a,b,y0,y1}] — отрезки вдоль стены от её начала
  function wall(p, axis, c, from, to, h, m, holes = [], y0 = 0, t = 0.16) {
    const L = to - from;
    const seg = (a, b, ya, yb) => {
      if (b - a < 0.001 || yb - ya < 0.001) return;
      const mid = from + (a + b) / 2, w = b - a, hh = yb - ya;
      const me = axis === 'x' ? box(p, w, hh, t, m, mid, y0 + (ya + yb) / 2, c) : box(p, t, hh, w, m, c, y0 + (ya + yb) / 2, mid);
      if (m.map && m.userData.tile) tileBox(me, m.userData.tile, h, a / m.userData.tile, ya / h);
    };
    holes = holes.slice().sort((p1, p2) => p1.a - p2.a);
    let x = 0;
    holes.forEach(H => { seg(x, H.a, 0, h); seg(H.a, H.b, 0, H.y0); seg(H.a, H.b, H.y1, h); x = H.b; });
    seg(x, L, 0, h);
  }
  function floor(p, x0, x1, z0, z1, y, m, tile) {
    const me = box(p, x1 - x0, 0.1, z1 - z0, m, (x0 + x1) / 2, y - 0.05, (z0 + z1) / 2);
    if (tile && m.map) tileBox(me, tile, tile);
    return me;
  }
  function plane(p, w, h, m, x, y, z, ry = 0) {
    const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(x, y, z); me.rotation.y = ry; p.add(me); return me;
  }
  const tm = (tex, o = {}) => new THREE.MeshStandardMaterial(Object.assign(tex && tex.isTexture ? { map: tex, roughness: 0.85 } : Object.assign({}, tex), o));

  function build(scene, renderer) {
    const W = grp(scene);
    const M = { scene, root: W };
    // маленькое «окружение» для бликов на кафеле и металле
    let env = null;
    if (renderer) {
      const es = new THREE.Scene();
      es.add(new THREE.Mesh(new THREE.BoxGeometry(8, 4, 8), new THREE.MeshBasicMaterial({ color: 0x08090b, side: THREE.BackSide })));
      const eb = (w, h, c, x, y, z, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); es.add(m); };
      eb(1.6, 1.6, 0xffe0b0, 0, 1.9, 0, 0, Math.PI / 2); eb(2.6, 1.2, 0x14261c, 0, 0.2, -3.9); eb(1.2, 2.2, 0x090b10, -3.9, 0, 0, Math.PI / 2); eb(1.2, 2.2, 0x090b10, 3.9, 0, 0, Math.PI / 2);
      const pg = new THREE.PMREMGenerator(renderer); env = pg.fromScene(es, 0.04).texture; pg.dispose();
    }
    M.env = env;
    const fl = tm(tiles(), { envMap: env, envMapIntensity: 0.9 }); fl.userData.tile = 2.4;
    const wl = tm(wallSet()); wl.userData.tile = 3;
    const wlBlue = tm(wallSet('#4c5a63', '#1d4f8a', '#d8d4c7', '#27323a')); wlBlue.userData.tile = 3;
    const ceil = tm(ceilSet());
    const metal = tm(metalSet(), { envMap: env, envMapIntensity: 0.7 });
    const haz = tm(hazardTex(), { roughness: 0.6 });

    // ================= ОФИС =================
    // x[-3,3] z[-3,3.5] высота 3
    wall(W, 'z', -3, -3, 3.5, 3, wl, [{ a: 1.4, b: 2.6, y0: 0, y1: 2.3 }]);
    wall(W, 'z', 3, -3, 3.5, 3, wl, [{ a: 1.4, b: 2.6, y0: 0, y1: 2.3 }]);
    wall(W, 'x', -3, -3, 3, 3, wlBlue, [{ a: 1.4, b: 4.6, y0: 1.0, y1: 2.3 }, { a: 4.9, b: 5.6, y0: 0.2, y1: 0.8 }]);
    wall(W, 'x', 3.5, -3, 3, 3, wlBlue);
    floor(W, -3, 3, -3, 3.5, 0, fl, 1.2);
    box(W, 6, 0.1, 6.5, ceil, 0, 3.05, 0.25);
    // трубы под потолком
    const pipeM = mat(0x4a4e53, { metalness: 0.35, roughness: 0.75 });
    [-1.2, -0.4, 0.9].forEach((x, i) => { const pp = cyl(W, 0.07 + i * 0.02, 0.07 + i * 0.02, 6.4, pipeM, x, 2.82 - i * 0.05, 0.25, 10); pp.rotation.x = Math.PI / 2; });
    // дверные рамы в жёлто-чёрную полоску
    [-1, 1].forEach(sd => {
      const x = sd * 2.9;
      box(W, 0.08, 0.12, 1.4, haz, x, 2.36, -1.0);
      box(W, 0.08, 2.4, 0.1, haz, x, 1.2, -1.66); box(W, 0.08, 2.4, 0.1, haz, x, 1.2, -0.34);
    });
    // двери-ставни
    const doorM = tm(metalSet(9, '#878d93'), { envMap: env, envMapIntensity: 0.8 });
    const mkDoor = (sd) => {
      const d = grp(W, sd * 2.98, 3.6, -1.0);
      box(d, 0.1, 2.4, 1.3, doorM, 0, 0, 0);
      for (let i = 0; i < 5; i++) box(d, 0.12, 0.04, 1.3, mat(0x40444a), 0, -1 + i * 0.5, 0);
      box(d, 0.12, 0.2, 1.3, haz, 0, -1.1, 0);
      return d;
    };
    M.doorL = mkDoor(-1); M.doorR = mkDoor(1); M.doorL.userData.dyn = M.doorR.userData.dyn = true;
    // окно: рама и стекло
    const frameM = mat(0x2c2f33, { metalness: 0.5 });
    box(W, 3.3, 0.08, 0.2, frameM, 0, 1.0, -3); box(W, 3.3, 0.08, 0.2, frameM, 0, 2.3, -3);
    box(W, 0.08, 1.3, 0.2, frameM, -1.6, 1.65, -3); box(W, 0.08, 1.3, 0.2, frameM, 1.6, 1.65, -3); box(W, 0.05, 1.3, 0.12, frameM, 0, 1.65, -3);
    const glassM = new THREE.MeshStandardMaterial({ color: 0x8fb4c8, transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0.9, depthWrite: false, envMap: env, envMapIntensity: 1.4 });
    M.glass = plane(W, 3.2, 1.3, glassM, 0, 1.65, -3.0);
    M.glassM = glassM;
    // решётка вентиляции и заслонка
    const grate = grp(W, 2.25, 0.5, -3.0);
    for (let i = 0; i < 6; i++) box(grate, 0.7, 0.03, 0.04, metal, 0, -0.25 + i * 0.1, 0);
    box(grate, 0.76, 0.04, 0.06, metal, 0, 0.32, 0); box(grate, 0.76, 0.04, 0.06, metal, 0, -0.32, 0);
    M.flap = grp(W, 2.25, 1.35, -2.9); M.flap.userData.dyn = true;
    box(M.flap, 0.8, 0.66, 0.05, doorM, 0, 0, 0); box(M.flap, 0.8, 0.1, 0.06, haz, 0, -0.28, 0);
    // короб вентиляции за решёткой
    const duct = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 2.2), new THREE.MeshStandardMaterial({ color: 0x3c4046, side: THREE.BackSide, metalness: 0.5, roughness: 0.6 }));
    duct.position.set(2.25, 0.5, -4.15); W.add(duct);

    // стол
    const wood = tm(woodSet());
    box(W, 3.2, 0.08, 1.0, wood, 0, 0.8, -1.95);
    box(W, 0.08, 0.8, 0.9, wood, -1.5, 0.4, -1.95); box(W, 0.08, 0.8, 0.9, wood, 1.5, 0.4, -1.95);
    box(W, 3.0, 0.5, 0.05, wood, 0, 0.5, -2.4);
    // старые мониторы
    const casing = mat(0xbdb7a6, { roughness: 0.6 });
    M.screens = [];
    [[-0.85, -2.05, 0.25], [0.15, -2.15, -0.1], [-0.3, -1.95, 0.05]].forEach(([x, z, ry], i) => {
      if (i === 2) return;
      const m = grp(W, x, 0.84, z); m.rotation.y = ry;
      box(m, 0.6, 0.5, 0.5, casing, 0, 0.3, 0);
      const sm = new THREE.MeshStandardMaterial({ color: 0x050a07, emissive: 0xffffff, emissiveMap: screenTex(i), emissiveIntensity: 1.3, roughness: 0.15 });
      M.screens.push(sm);
      box(m, 0.48, 0.38, 0.02, sm, 0, 0.32, 0.255);
      box(m, 0.3, 0.05, 0.3, casing, 0, 0.02, 0);
    });
    // вентилятор
    const fan = grp(W, 1.05, 0.84, -1.85);
    cyl(fan, 0.12, 0.15, 0.04, mat(0x2b2d30), 0, 0.02, 0); cyl(fan, 0.02, 0.02, 0.35, mat(0x2b2d30), 0, 0.2, 0);
    M.fanBlades = grp(fan, 0, 0.42, 0.04); M.fanBlades.userData.dyn = true;
    for (let i = 0; i < 3; i++) { const bl = box(M.fanBlades, 0.06, 0.2, 0.01, mat(0x3a3d41), 0, 0.1, 0); bl.parent.remove(bl); const pv = grp(M.fanBlades); pv.rotation.z = i * 2.094; pv.add(bl); }
    tor(fan, 0.22, 0.008, mat(0x77797c, { metalness: 0.8 }), 0, 0.42, 0.06);
    // мелочи: кружка, бумаги, телефон, игрушка
    cyl(W, 0.05, 0.045, 0.11, mat(0xb52f2f), 0.6, 0.9, -1.65);
    box(W, 0.3, 0.005, 0.22, mat(0xeae4d2), -0.2, 0.845, -1.6).rotation.y = 0.3;
    box(W, 0.3, 0.005, 0.22, mat(0xdcd5c0), -0.12, 0.85, -1.55).rotation.y = -0.2;
    box(W, 0.26, 0.08, 0.2, mat(0x202020), -1.25, 0.88, -1.7);
    const plush = MODELI.make('bear'); plush.g.scale.setScalar(0.12); plush.g.position.set(1.35, 0.84, -1.9); plush.g.rotation.y = -0.4; W.add(plush.g);
    plush.setGlow(0.1);
    // лампа над столом
    const lampG = grp(W, 0, 2.95, -1.0);
    cyl(lampG, 0.005, 0.005, 0.4, mat(0x111111), 0, -0.2, 0);
    const shade = cone(lampG, 0.22, 0.18, mat(0x2d4a2d, { side: THREE.DoubleSide }), 0, -0.45, 0); shade.geometry = new THREE.ConeGeometry(0.22, 0.18, 16, 1, true);
    M.bulbM = new THREE.MeshStandardMaterial({ color: 0xffe2a8, emissive: 0xffd28a, emissiveIntensity: 4 });
    sph(lampG, 0.05, M.bulbM, 0, -0.52, 0, 10);
    // рисунки и плакаты
    const drawings = [['Мистер Сбой', '#7a4a20'], ['Лиса', '#c0531f'], ['Сова', '#6b6b6b'], ['Енотик', '#7b3fc4'], ['Бабушка', '#2a8a4a'], ['Павлин', '#1d5aa6']];
    drawings.forEach(([t, c], i) => plane(W, 0.42, 0.33, tm(drawing(t, c)), -2.5 + (i % 3) * 0.55 + (i > 2 ? 3.5 : 0), 2.05 + (i % 2) * 0.38, 3.41, Math.PI));
    plane(W, 0.7, 1.0, tm(poster(['УЛЫБАЙСЯ!', 'кафе «Карусель»', 'где детям', 'всегда весело'])), -2.91, 1.75, 1.6, Math.PI / 2);
    plane(W, 0.7, 1.0, tm(poster(['ПРАВИЛА', '1. Не спать', '2. Беречь свет', '3. Не открывать', 'на стук'], '#d8d2c0')), 2.91, 1.75, 1.6, -Math.PI / 2);
    plane(W, 0.9, 0.6, tm(drawing('С днём рождения!', '#d23b2c')), -2.2, 1.95, -2.92);
    // кнопки у дверей и на столе (по ним можно щёлкать)
    M.buttons = [];
    const btn = (p, x, y, z, ry, col, action) => {
      const bm = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.1 });
      const b = cyl(p, 0.07, 0.07, 0.05, bm, x, y, z, 16); b.rotation.z = Math.PI / 2; b.rotation.y = ry;
      b.userData.action = action; b.userData.baseCol = col; b.userData.dyn = true; M.buttons.push(b); return b;
    };
    [-1, 1].forEach(sd => {
      const px = sd * 2.93;
      box(W, 0.04, 0.6, 0.3, mat(0x2a2c30, { metalness: 0.4 }), px, 1.35, 0.15);
      const s = sd < 0 ? 'L' : 'R';
      btn(W, px - sd * 0.03, 1.5, 0.15, 0, 0xd52a2a, 'door' + s);
      btn(W, px - sd * 0.03, 1.2, 0.15, 0, 0xf2efe6, 'light' + s);
    });
    const dp = grp(W, 0.85, 0.86, -1.55);
    box(dp, 0.45, 0.06, 0.2, mat(0x2a2c30, { metalness: 0.4 }), 0, 0, 0);
    const bw = btn(dp, -0.1, 0.05, 0, 0, 0x7fd6ff, 'lightW'); bw.rotation.set(0, 0, 0);
    const bv = btn(dp, 0.1, 0.05, 0, 0, 0xe8b51c, 'vent'); bv.rotation.set(0, 0, 0);
    // письма под дверями (Почтальон Филин)
    const letterM = tm(canvasTex(64, 44, (g) => { g.fillStyle = '#e6dcc0'; g.fillRect(0, 0, 64, 44); g.strokeStyle = '#7a6a4a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 24); g.lineTo(64, 0); g.stroke(); g.fillStyle = '#a3322a'; g.beginPath(); g.arc(32, 26, 5, 0, 7); g.fill(); }));
    M.letters = { L: [], R: [] };
    [-1, 1].forEach(sd => {
      for (let i = 0; i < 4; i++) {
        const l = box(W, 0.28, 0.006, 0.2, letterM, sd * (2.5 - i * 0.12), 0.01, -1.0 + (i - 1.5) * 0.18);
        l.rotation.y = Math.random() * 1.5; l.visible = false; l.userData.dyn = true; M.letters[sd < 0 ? 'L' : 'R'].push(l);
      }
    });

    // ================= ДВОР ЗА ОКНОМ =================
    const brick = tm(brickSet()); brick.userData.tile = 3;
    floor(W, -3, 3, -9, -3, -0.2, mat(0x1c1c1e, { roughness: 1 }));
    const conc = tm(REKVIZIT.concrete()), concD = tm(REKVIZIT.concrete('#38342f'));
    wall(W, 'x', -9, -3, 3, 4.5, brick);
    for (let i = 0; i < 9; i++) cyl(W, 0.03, 0.03, 1.6, mat(0x3b3f44, { metalness: 0.6 }), -2.6 + i * 0.65, 0.6, -6.5, 6);
    box(W, 5.6, 0.05, 0.05, mat(0x3b3f44), 0, 1.35, -6.5); box(W, 5.6, 0.05, 0.05, mat(0x3b3f44), 0, 0.3, -6.5);
    cyl(W, 0.35, 0.3, 0.9, mat(0x2d4a3a, { metalness: 0.5 }), -1.9, 0.25, -7.8);
    cyl(W, 0.05, 0.05, 3.5, mat(0x222222), 2.4, 1.55, -8.5, 8);
    M.yardLampM = new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffd88a, emissiveIntensity: 3 });
    sph(W, 0.12, M.yardLampM, 2.4, 3.3, -8.4, 10);
    // трубы над окном, где висит обезьянка
    const yp = cyl(W, 0.09, 0.09, 6, pipeM, 0, 3.25, -3.35, 10); yp.rotation.z = Math.PI / 2;

    // ================= КОРИДОРЫ =================
    [-1, 1].forEach(sd => {
      const xo = sd * 5.2, xi = sd * 3;
      const holes = sd < 0 ? [{ a: 6, b: 7.4, y0: 0, y1: 2.5 }] : [];
      wall(W, 'z', xo, -16, 3.5, 3.6, wl, holes);
      wall(W, 'z', xi, -16, -3, 3.6, wl);
      wall(W, 'z', xi, -3, 3.5, 0.6, wl, [], 3);   // над офисом
      wall(W, 'x', 3.5, Math.min(xo, xi), Math.max(xo, xi), 3.6, wl);
      floor(W, Math.min(xo, xi), Math.max(xo, xi), -16, 3.5, 0, fl, 1.2);
      box(W, 2.2, 0.1, 19.5, ceil, sd * 4.1, 3.65, -6.25);
      // плакаты в коридоре
      plane(W, 0.8, 1.1, tm(poster(sd < 0 ? ['НЕ БЕГАТЬ', 'по коридорам!'] : ['ВЕСЕЛЬЕ', 'каждый день', 'с 10 до 21'], sd < 0 ? '#3a7bd5' : '#d23b2c', '#fff')), xi + sd * 0.09, 1.7, -7, sd < 0 ? -Math.PI / 2 : Math.PI / 2);
      plane(W, 0.6, 0.45, tm(drawing(sd < 0 ? 'Мама' : 'Филин', '#333')), xo + sd * -0.09, 1.6, -12, sd < 0 ? Math.PI / 2 : -Math.PI / 2);
    });
    // лампы коридоров (их гасит Садовник-Бегемот)
    M.hallLamps = { L: [], R: [] };
    [-1, 1].forEach(sd => {
      for (let i = 0; i < 4; i++) {
        const lm = new THREE.MeshStandardMaterial({ color: 0xf6f2df, emissive: 0xfff3cf, emissiveIntensity: 2.2 });
        box(W, 0.3, 0.05, 1.0, lm, sd * 4.1, 3.58, 1 - i * 4.4);
        M.hallLamps[sd < 0 ? 'L' : 'R'].push(lm);
      }
    });

    // ================= ПОДСОБКА =================
    wall(W, 'x', -12, -10, -5.2, 3, wl); wall(W, 'x', -6, -10, -5.2, 3, wl); wall(W, 'z', -10, -12, -6, 3, wl);
    floor(W, -10, -5.2, -12, -6, 0, conc, 2.5);
    box(W, 4.8, 0.1, 6, ceil, -7.6, 3.05, -9);
    for (let i = 0; i < 3; i++) { cyl(W, 0.22, 0.2, 0.35, mat(0x2d5fa8), -9.3 + i * 0.55, 0.18, -11.4); cyl(W, 0.015, 0.015, 1.4, mat(0x8a6a3a), -9.2 + i * 0.55, 0.9, -11.3, 6).rotation.z = 0.15; }
    box(W, 0.5, 2.2, 1.8, mat(0x4a4a4a, { metalness: 0.5 }), -9.7, 1.1, -8.2);
    box(W, 0.9, 0.9, 0.06, metal, -10 + 0.1, 2.3, -10.5).rotation.y = Math.PI / 2;   // вход в вентиляцию

    // ================= ЗАЛ =================
    const wl2 = tm(wallSet('#5a4f63', '#c4941a', '#4e1a57', '#2c2030')); wl2.userData.tile = 3;
    floor(W, -10, 10, -30, -16, 0, fl, 1.2);
    box(W, 20, 0.1, 14, ceil, 0, 4.05, -23);
    wall(W, 'x', -16, -10, 10, 4, wl2, [{ a: 4.8, b: 7, y0: 0, y1: 3.4 }, { a: 13, b: 15.2, y0: 0, y1: 3.4 }]);
    wall(W, 'z', -10, -30, -16, 4, wl2, [{ a: 5, b: 11, y0: 0, y1: 3 }]);
    wall(W, 'z', 10, -30, -16, 4, wl2, [{ a: 5, b: 11, y0: 0, y1: 3 }]);
    wall(W, 'x', -30, -10, 10, 4, wl2, [{ a: 5, b: 15, y0: 0, y1: 3.6 }]);
    // столы с колпачками и шариками
    const cloth = tm(checker(6, '#f2efe6', '#c03030'), { roughness: 0.9 });
    const hatCols = [0xd23b2c, 0x2d7bd0, 0xf4d03f, 0x2a8a4a, 0x7b3fc4];
    for (let r = 0; r < 3; r++) {
      const z = -18.5 - r * 3.4;
      box(W, 6.5, 0.06, 1.2, cloth, -4, 0.78, z); box(W, 6.5, 0.06, 1.2, cloth, 4, 0.78, z);
      [-4, 4].forEach(cx => {
        box(W, 0.1, 0.75, 0.1, mat(0x333333), cx - 3, 0.38, z); box(W, 0.1, 0.75, 0.1, mat(0x333333), cx + 3, 0.38, z);
        for (let k = 0; k < 5; k++) {
          const hx = cx - 2.6 + k * 1.3;
          const hc = cone(W, 0.08, 0.22, mat(hatCols[(k + r) % 5]), hx, 0.92, z + 0.35, 10); hc.rotation.z = (Math.random() - 0.5) * 0.6;
          box(W, 0.2, 0.01, 0.2, mat(0xf2f2f2), hx, 0.815, z - 0.25);
        }
      });
    }
    [[-8.5, -17.5], [-9, -28], [8.8, -28.5], [-4.2, -29.2], [4.5, -28.8], [9.2, -20.5], [-9.2, -22.5], [-6.5, -16.8]].forEach(([bx, bz], i) => {
      sph(W, 0.22, mat(hatCols[i % 5], { roughness: 0.3 }), bx, 3.3 + (i % 3) * 0.15, bz, 12).scale.set(1, 1.2, 1);
    });
    // гирлянда флажков
    for (let i = 0; i < 24; i++) {
      const f = cone(W, 0.12, 0.25, mat(hatCols[i % 5], { side: THREE.DoubleSide }), -9.5 + i * 0.83, 3.55, -16.3, 3);
      f.rotation.x = Math.PI; f.scale.z = 0.1;
    }
    plane(W, 2.4, 1.0, tm(canvasTex(512, 200, (g, w, h) => { g.fillStyle = '#1d2b4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4d03f'; g.font = 'bold 84px "Russo One", Arial'; g.textAlign = 'center'; g.fillText('КАРУСЕЛЬ', w / 2, 125); g.fillStyle = '#e44'; g.font = '30px Rubik, Arial'; g.fillText('детское кафе', w / 2, 175); })), 0, 3.35, -29.9);

    // ================= СЦЕНА =================
    box(W, 10, 0.6, 5, mat(0x5a2a1a, { roughness: 0.6 }), 0, 0.3, -32.5);
    box(W, 10, 0.08, 0.2, mat(0xd6a21c, { metalness: 0.6 }), 0, 0.62, -30.05);
    wall(W, 'z', -5, -35, -30, 4.5, wl2); wall(W, 'z', 5, -35, -30, 4.5, wl2);
    wall(W, 'x', -35, -5, 5, 4.5, wl2, [{ a: 4, b: 6, y0: 0.6, y1: 2.8 }]);
    box(W, 10, 0.1, 5, ceil, 0, 4.55, -32.5);
    const cur = tm(curtainTex('#8a1d22', '#4d0c10'));
    plane(W, 2.2, 3.9, cur, -3.9, 2.55, -30.3); plane(W, 2.2, 3.9, cur, 3.9, 2.55, -30.3);
    plane(W, 4, 3.6, tm(curtainTex()), -3, 2.5, -34.85); plane(W, 4, 3.6, tm(curtainTex()), 3, 2.5, -34.85);
    for (let i = 0; i < 5; i++) {
      const st = cone(W, 0.18, 0.06, mat(0xf4d03f, { emissive: 0xf4c030, emissiveIntensity: 1.6 }), -4 + i * 2, 4.1, -34.6, 5);
      st.rotation.x = Math.PI / 2;
    }

    // ================= ЗА КУЛИСАМИ =================
    floor(W, -3, 3, -41, -35, 0.6, concD, 2.5);
    wall(W, 'z', -3, -41, -35, 3, wl, [], 0.6); wall(W, 'z', 3, -41, -35, 3, wl, [], 0.6); wall(W, 'x', -41, -3, 3, 3, wl, [], 0.6);
    box(W, 6, 0.1, 6, ceil, 0, 3.65, -38);
    // полки с запасными головами — жутковато
    box(W, 5, 0.06, 0.5, wood, 0, 2.0, -40.6); box(W, 5, 0.06, 0.5, wood, 0, 1.3, -40.6);
    const spareCols = [0x6e4527, 0xc0531f, 0x85847d, 0x8a7a94, 0x1d5aa6];
    spareCols.forEach((c, i) => {
      const hd = sph(W, 0.2, mat(c), -2 + i * 1, 2.25, -40.6, 12);
      sph(W, 0.04, mat(0x111111), -2.07 + i, 2.29, -40.42, 6); sph(W, 0.04, mat(0x111111), -1.93 + i, 2.29, -40.42, 6);
      if (i % 2) sph(W, 0.17, mat(spareCols[(i + 2) % 5]), -2 + i, 1.52, -40.6, 12);
    });
    box(W, 1.2, 0.8, 0.8, mat(0x4a3a2a), 2, 1.0, -36.5);

    // ================= ПИРАТСКАЯ БУХТА / ПОЧТА =================
    const plankM = tm(REKVIZIT.planks());
    [-1, 1].forEach(sd => {
      const x0 = sd * 10, x1 = sd * 17;
      wall(W, 'x', -25, Math.min(x0, x1), Math.max(x0, x1), 3.2, sd < 0 ? wl2 : wlBlue);
      wall(W, 'x', -19, Math.min(x0, x1), Math.max(x0, x1), 3.2, sd < 0 ? wl2 : wlBlue);
      wall(W, 'z', x1, -25, -19, 3.2, sd < 0 ? wl2 : wlBlue);
      floor(W, Math.min(x0, x1), Math.max(x0, x1), -25, -19, 0, sd < 0 ? plankM : fl, sd < 0 ? 2.2 : 1.2);
      box(W, 7, 0.1, 6, ceil, sd * 13.5, 3.25, -22);
    });
    // бухта: занавес, сундук, штурвал, бочки
    const cv = tm(curtainTex());
    plane(W, 2.2, 3, cv, -10.15, 1.5, -24, Math.PI / 2); plane(W, 2.2, 3, cv, -10.15, 1.5, -20, Math.PI / 2);
    box(W, 0.8, 0.5, 0.5, mat(0x6b4322), -16.2, 0.25, -24.2);
    const wheel = tor(W, 0.45, 0.04, mat(0x6b4322), -16.9, 1.8, -22, Math.PI * 2); wheel.rotation.y = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const sp = box(W, 0.04, 1.1, 0.04, mat(0x6b4322), -16.88, 1.8, -22); sp.rotation.x = i * Math.PI / 4; }
    cyl(W, 0.3, 0.3, 0.8, mat(0x5a3d26), -11, 0.4, -24.3); cyl(W, 0.3, 0.3, 0.8, mat(0x5a3d26), -11.6, 0.4, -24.4);
    plane(W, 1.0, 0.7, tm(poster(['ПИРАТСКАЯ', 'БУХТА', 'закрыто'], '#2a1c10', '#e8c33a')), -10.08, 3.0, -22, -Math.PI / 2);
    // почтовая: стеллаж с ячейками и письмами
    const shelf = grp(W, 16.7, 0, -22);
    box(shelf, 0.5, 2.4, 4, wood, 0, 1.2, 0);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) if (Math.random() < 0.6) box(shelf, 0.02, 0.18, 0.3, letterM, -0.26, 0.35 + r * 0.45, -1.75 + c * 0.5);
    box(W, 1.6, 0.8, 0.8, wood, 13.5, 0.4, -24.3);
    for (let i = 0; i < 8; i++) box(W, 0.3, 0.01, 0.2, letterM, 11 + Math.random() * 5, 0.01, -20 - Math.random() * 4.5).rotation.y = Math.random() * 3;

    // ================= ВЕНТИЛЯЦИЯ (отдельный короб) =================
    const vm = tm(metalSet(0, '#4c5157'), { side: THREE.BackSide });
    vm.map = vm.map.clone(); vm.map.needsUpdate = true; vm.map.repeat.set(1, 10);
    const vduct = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 14), vm); vduct.position.set(30, 0.5, -6); W.add(vduct);
    for (let i = 0; i < 7; i++) { const rib = tor(W, 0.72, 0.03, mat(0x2b2e33, { metalness: 0.6 }), 30, 0.5, -i * 2); }
    // ================= ТРУБЫ НАД ПОТОЛКОМ =================
    floor(W, 42, 48, -8, 0, 0, concD, 2.5);
    box(W, 6, 0.1, 8, ceil, 45, 1.45, -4);
    wall(W, 'x', -8, 42, 48, 1.4, wl); wall(W, 'x', 0, 42, 48, 1.4, wl); wall(W, 'z', 42, -8, 0, 1.4, wl); wall(W, 'z', 48, -8, 0, 1.4, wl);
    for (let i = 0; i < 4; i++) { const pp = cyl(W, 0.06 + i * 0.02, 0.06 + i * 0.02, 8, pipeM, 42.6 + i * 0.5, 1.3 - i * 0.04, -4, 10); pp.rotation.x = Math.PI / 2; }
    for (let i = 0; i < 6; i++) box(W, 0.2, 0.2, 0.2, mat(0x6e6a60), 43 + Math.random() * 4, 0.1, -1 - Math.random() * 6);

    // ================= СВЕТ =================
    M.amb = new THREE.AmbientLight(0x2c3650, 0.16); scene.add(M.amb);
    const spot = (colr, x, y, z, tx, ty, tz, ang, pen, dist, decay) => {
      const s = new THREE.SpotLight(colr, 0, dist, ang, pen, decay); s.position.set(x, y, z);
      s.target.position.set(tx, ty, tz); scene.add(s); scene.add(s.target);
      s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0012; s.shadow.normalBias = 0.02;
      s.shadow.camera.near = 0.15; s.shadow.camera.far = dist; s.shadow.autoUpdate = false;
      return s;
    };
    // лампа над столом: пятно света, углы комнаты тонут в темноте
    M.lamp = spot(0xffd29a, 0, 2.38, -1.0, 0, 0, -0.9, 1.2, 0.9, 9, 1.5);
    M.fill = new THREE.PointLight(0xffc890, 0, 7, 1.7); M.fill.position.set(0, 2.25, -0.6); scene.add(M.fill);
    M.mon = new THREE.PointLight(0x58ffa0, 0, 3.4, 1.8); M.mon.position.set(-0.35, 1.25, -1.55); scene.add(M.mon);
    M.yard = new THREE.PointLight(0xffd08a, 0.9, 10, 1.6); M.yard.position.set(2.2, 3.0, -8.0); scene.add(M.yard);
    M.lightL = spot(0xfff0cc, -2.55, 2.55, -0.4, -4.6, 0.5, -1.5, 0.8, 0.5, 9, 1.2);
    M.lightR = spot(0xfff0cc, 2.55, 2.55, -0.4, 4.6, 0.5, -1.5, 0.8, 0.5, 9, 1.2);
    M.lightW = spot(0xe8f0ff, 0, 0.95, -2.3, 0, 2.6, -5.5, 0.8, 0.6, 9, 1.2);
    M.camLight = spot(0xdfe8ff, 0, 3, 0, 0, 0, -1, 1.05, 0.65, 24, 1.1);
    // два «кочующих» цветных огонька: для каждой камеры свои (прожекторы сцены, фонарь бухты…)
    M.acc = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 10, 1.6); scene.add(l); return l; });
    // конус света под лампой и пылинки в нём
    const coneM = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, color: 0xffd9a8, fog: false });
    M.lampCone = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.9, 2.4, 28, 1, true), coneM); M.lampCone.position.set(0, 1.22, -1.0); W.add(M.lampCone);
    const mg = new THREE.BufferGeometry(), mp = [];
    for (let i = 0; i < 130; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 1.7, y = Math.random() * 2.3; mp.push(Math.cos(a) * r * (1.1 - y / 2.6), y, Math.sin(a) * r * (1.1 - y / 2.6)); }
    mg.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3));
    M.motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: 0xffe2b8, size: 0.007, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    M.motes.position.set(0, 0.05, -1.0); W.add(M.motes);

    // ================= КАМЕРЫ =================
    M.cams = [
      { id: 1, acc: [[0xffa050, -3.2, 3.3, -31.2, 1.3, 11], [0xc050ff, 3.2, 3.3, -31.2, 1.1, 11]], name: 'Сцена', lo: [2.6, 0, 0.5], pos: V(0, 3.7, -23.5), look: V(0, 1.7, -32.5), fov: 58, dist: 16, sees: ['stage'] },
      { id: 2, acc: [[0xffc070, 0, 3.0, -22.5, 0.9, 16], [0x40ff80, 0, 3.3, -16.8, 0.5, 8]], name: 'Зал', lo: [-2.5, 0, -2], pos: V(8.6, 3.8, -16.6), look: V(-2, 0.4, -24), fov: 72, dist: 26, sees: ['hall'] },
      { id: 3, acc: [[0xff8a2a, -13.6, 2.5, -22.2, 1.3, 8]], name: 'Пиратская бухта', lo: [-1.2, 0, -1.6], pos: V(-10.6, 2.9, -19.4), look: V(-15, 0.9, -22.6), fov: 66, dist: 11, sees: ['cove'] },
      { id: 4, acc: [[0xffd9a0, 13.5, 2.6, -22, 0.9, 8]], name: 'Почта', lo: [1.2, 0, -1.6], pos: V(10.6, 2.9, -19.4), look: V(15, 0.9, -22.6), fov: 66, dist: 11, sees: ['mail'] },
      { id: 5, acc: [[0xffc878, -7.6, 2.3, -9.2, 1.0, 7]], name: 'Подсобка', lo: [-1.6, 0, -0.6], pos: V(-5.7, 2.8, -6.5), look: V(-8.6, 0.8, -10.6), fov: 68, dist: 10, sees: ['storage'] },
      { id: 6, name: 'Левый коридор', lo: [-1.3, 0, 0.6], pos: V(-3.35, 3.4, -15.6), look: V(-4.3, 1.0, -8.5), fov: 60, dist: 14, sees: ['whall', 'wcorner'], side: 'L' },
      { id: 7, name: 'Левый угол', lo: [-1.3, 0, 0.6], pos: V(-3.35, 3.4, -9.5), look: V(-4.3, 0.9, -3.8), fov: 55, dist: 11, sees: ['wcorner'], side: 'L' },
      { id: 8, name: 'Правый коридор', lo: [1.3, 0, 0.6], pos: V(3.35, 3.4, -15.6), look: V(4.3, 1.0, -8.5), fov: 60, dist: 14, sees: ['ehall', 'ecorner'], side: 'R' },
      { id: 9, name: 'Правый угол', lo: [1.3, 0, 0.6], pos: V(3.35, 3.4, -9.5), look: V(4.3, 0.9, -3.8), fov: 55, dist: 11, sees: ['ecorner'], side: 'R' },
      { id: 10, name: 'Вентиляция', lo: [0.38, -0.25, -0.6], pos: V(30, 0.85, 0.6), look: V(30, 0.35, -12), fov: 62, dist: 15, sees: ['ventA', 'ventB'] },
      { id: 11, name: 'Трубы над офисом', lo: [-1.6, -0.1, -0.4], pos: V(47.6, 1.3, -0.2), look: V(43.5, 0.3, -6.5), fov: 70, dist: 12, sees: ['pipes', 'above'] },
      { id: 12, acc: [[0xff4030, 0, 3.0, -38.2, 0.9, 7]], name: 'За кулисами', lo: [-2.2, 0, -0.6], pos: V(2.6, 3.2, -35.4), look: V(-0.8, 1.2, -39.8), fov: 70, dist: 10, sees: ['back'] },
    ];
    M.cams.forEach(c => {
      c.cam = new THREE.PerspectiveCamera(c.fov, 16 / 9, 0.05, 80);
      c.cam.position.copy(c.pos); c.cam.lookAt(c.look);
    });

    // ================= ТОЧКИ ДЛЯ АНИМАТРОНИКОВ =================
    const N = (spots, face) => ({ spots: spots.map(s => V(s[0], s[1] || 0, s[2])), face });
    M.nodes = {
      stage: N([[-3.4, 0.6, -32.6], [-1.7, 0.6, -33], [0, 0.6, -32.4], [1.7, 0.6, -33], [3.4, 0.6, -32.6]], V(0, 0, -20)),
      hall: N([[-5.5, 0, -21], [-1.8, 0, -20.2], [2.2, 0, -23.8], [5.6, 0, -21.3], [-0.2, 0, -27], [-6.5, 0, -26.5], [6.8, 0, -27.2], [0.5, 0, -17.2]], V(8.6, 0, -16.6)),
      cove: N([[-14.8, 0, -22.3], [-13.5, 0, -23.5]], V(-10.6, 0, -19.4)),
      mail: N([[14.6, 0, -22.4], [13.2, 0, -23.4]], V(10.6, 0, -19.4)),
      storage: N([[-8.3, 0, -10.6], [-7.0, 0, -10.3]], V(-5.7, 0, -6.5)),
      back: N([[-0.6, 0.6, -39.4], [1.0, 0.6, -39.6]], V(2.6, 0, -35.4)),
      whall: N([[-4.2, 0, -11.2], [-4.55, 0, -12.6], [-3.8, 0, -13.6], [-4.4, 0, -10]], V(-4, 0, -16)),
      wcorner: N([[-4.25, 0, -4.4], [-4.6, 0, -5.5], [-3.75, 0, -6.2], [-4.5, 0, -3.5]], V(-4, 0, -9.5)),
      ehall: N([[4.2, 0, -11.2], [4.55, 0, -12.6], [3.8, 0, -13.6], [4.4, 0, -10]], V(4, 0, -16)),
      ecorner: N([[4.25, 0, -4.4], [4.6, 0, -5.5], [3.75, 0, -6.2], [4.5, 0, -3.5]], V(4, 0, -9.5)),
      ldoor: N([[-3.85, 0, -1.0], [-4.45, 0, -1.9], [-4.5, 0, -0.1]], V(0, 0, -1)),
      rdoor: N([[3.85, 0, -1.0], [4.45, 0, -1.9], [4.5, 0, -0.1]], V(0, 0, -1)),
      ventA: N([[30, -0.3, -8.5]], V(30, 0, 5)),
      ventB: N([[30, -0.3, -3.5]], V(30, 0, 5)),
      vent: N([[2.25, -0.3, -4.3]], V(2.25, 0, 5)),
      pipes: N([[43.8, 0, -6.2]], V(47.6, 0, 0)),
      above: N([[46.2, 0, -2.6]], V(47.6, 0, 0)),
      window: N([[0, 3.12, -3.35]], V(0, 0, 5)),
      office: N([[-2.4, 0, 0.6], [2.4, 0, 0.6], [-2.45, 0, 1.4], [2.45, 0, 1.4]], V(0, 0, 1.4)),
    };

    // клубочки пряжи — по одному на точку
    M.yarn = {};
    const yarnCols = [0xd94b5c, 0x4bb3d9, 0xf4d03f, 0x8ad94b];
    Object.keys(M.nodes).forEach((k, i) => {
      if (['ventA', 'ventB', 'vent', 'pipes', 'above', 'window', 'office', 'ldoor', 'rdoor'].includes(k)) return;
      const s = M.nodes[k].spots[0];
      const y = grp(W, s.x + 0.55, s.y + 0.1, s.z + 0.5);
      sph(y, 0.1, mat(yarnCols[i % 4], { roughness: 1 }), 0, 0, 0, 10);
      tor(y, 0.1, 0.012, mat(yarnCols[(i + 1) % 4]), 0, 0, 0).rotation.x = 1.2;
      const tail = box(y, 0.4, 0.01, 0.015, mat(yarnCols[i % 4]), 0.25, -0.09, 0.1); tail.rotation.y = 0.5;
      y.visible = false; y.userData.dyn = true; M.yarn[k] = y;
    });
    // ложные тени (провода перекушены)
    const silM = new THREE.MeshBasicMaterial({ map: silhouetteTex(), transparent: true, depthWrite: false, opacity: 0.85 });
    M.fakeShadows = { L: [], R: [] };
    [-1, 1].forEach(sd => {
      const s = sd < 0 ? 'L' : 'R';
      const a = plane(W, 1.0, 2.1, silM, sd * 4.2, 1.05, -8, sd < 0 ? Math.PI / 2 : -Math.PI / 2);
      const b = plane(W, 1.0, 2.1, silM, sd * 4.0, 1.05, -1.2, sd < 0 ? Math.PI / 2 : -Math.PI / 2);
      a.visible = b.visible = false; a.userData.dyn = b.userData.dyn = true; M.fakeShadows[s] = [a, b];
    });

    // ================= МЕЛОЧИ ДЛЯ АТМОСФЕРЫ =================
    // светящиеся таблички «ВЫХОД»
    const exitM = new THREE.MeshStandardMaterial({ color: 0x031a08, emissive: 0xffffff, emissiveIntensity: 2.4, emissiveMap: canvasTex(128, 48, (g, w, h) => { g.fillStyle = '#04260c'; g.fillRect(0, 0, w, h); g.fillStyle = '#3dff7a'; g.font = 'bold 30px "Russo One", Arial'; g.textAlign = 'center'; g.fillText('ВЫХОД', w / 2, 35); }) });
    [[-4.1, 3.05, 3.4, Math.PI], [4.1, 3.05, 3.4, Math.PI], [-4.1, 3.1, -16.12, Math.PI], [4.1, 3.1, -16.12, Math.PI], [0, 3.55, -16.12, Math.PI]].forEach(([x, y, z, ry]) => { box(W, 0.74, 0.3, 0.05, mat(0x101412), x, y, z + 0.03); plane(W, 0.7, 0.26, exitM, x, y, z, ry); });
    // паутина по углам
    const webM = new THREE.MeshBasicMaterial({ map: cobwebTex(), transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
    const web = (x, y, z, ry, sx, sz = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), webM); m.position.set(x, y, z); m.rotation.set(0, ry, 0); m.scale.set(sx, -1, sz); W.add(m); };
    web(-2.42, 2.45, -2.9, 0, 1); web(2.42, 2.45, -2.9, 0, -1); web(-2.9, 2.45, 2.9, Math.PI / 2, -1); web(2.9, 2.45, 2.9, -Math.PI / 2, 1);
    web(-4.62, 3.02, -15.9, 0, 1); web(4.62, 3.02, -15.9, 0, -1); web(-9.42, 2.45, -11.9, 0, 1); web(-2.42, 3.05, -40.9, 0, 1); web(16.4, 2.6, -24.9, 0, -1);
    // провисшие провода под потолком офиса
    const cab = mat(0x0c0c0e, { roughness: 0.5 });
    const cable = (pts, r = 0.012) => W.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), 20, r, 5), cab));
    cable([[-2.9, 2.75, 0.15], [-2.2, 2.45, 1.2], [-0.8, 2.6, 2.6], [0.6, 2.5, 3.3], [2.2, 2.7, 3.38]]);
    cable([[-2.92, 1.65, 0.15], [-2.92, 2.2, 0.2], [-2.9, 2.75, 0.15]]); cable([[2.92, 1.65, 0.15], [2.92, 2.3, 0.1], [2.9, 2.8, -0.2], [2.9, 2.6, -2.2], [2.6, 2.9, -2.92]]);
    cable([[0.85, 0.86, -1.7], [1.0, 0.5, -2.3], [1.6, 0.05, -2.6], [2.7, 0.04, -2.2], [2.92, 0.5, -0.2], [2.92, 1.1, 0.15]], 0.009);
    cable([[-1.4, 2.95, -2.9], [-0.6, 2.6, -2.85], [0.5, 2.72, -2.9], [1.5, 2.5, -2.88], [2.9, 2.85, -2.7]], 0.016);
    // клавиатура, корзина с бумагой, огрызки мелков
    const kb = grp(W, -0.35, 0.845, -1.62); kb.rotation.y = 0.08;
    box(kb, 0.46, 0.025, 0.17, mat(0xb5af9e, { roughness: 0.6 }), 0, 0.012, 0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) box(kb, 0.03, 0.012, 0.03, mat(0x8f8a7c, { roughness: 0.5 }), -0.2 + c * 0.0365, 0.03, -0.058 + r * 0.038);
    const bin = grp(W, -2.25, 0, -2.2);
    const binM = mat(0x3a3f45, { metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide });
    bin.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.42, 14, 1, true), binM)); bin.children[0].position.y = 0.21;
    for (let i = 0; i < 6; i++) sph(bin, 0.06 + Math.random() * 0.03, mat(0xd8d2c0, { roughness: 1 }), (Math.random() - 0.5) * 0.2, 0.3 + Math.random() * 0.12, (Math.random() - 0.5) * 0.2, 5);
    sph(W, 0.06, mat(0xd8d2c0, { roughness: 1 }), -1.85, 0.06, -1.5, 5); sph(W, 0.05, mat(0xd8d2c0, { roughness: 1 }), -2.5, 0.05, -1.3, 5);
    REKVIZIT.add({ W, M, tm, plane, poster, drawing, wood, metal, env, tileBox, metalSet, letterM });
    // потолочные плиты — по настоящим размерам
    W.traverse(o => { if (o.isMesh && o.material === ceil && o.geometry.parameters && o.geometry.parameters.width) tileBox(o, 1.2, 1.2); });
    // тени: всё плотное отбрасывает и принимает
    W.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material, thin = o.geometry.type === 'PlaneGeometry' || m.transparent || m.side === THREE.BackSide || m.isMeshBasicMaterial;
      if (o.userData.ch) return;
      o.castShadow = !thin; o.receiveShadow = !m.transparent && !m.isMeshBasicMaterial;
    });
    M.lampCone.userData.dyn = true; M.glass.userData.dyn = true;
    const st = REKVIZIT.bake(W); M.bakeStat = st;
    // камера сторожа
    M.eye = new THREE.PerspectiveCamera(72, 16 / 9, 0.03, 90);
    M.eye.position.set(0, 1.32, 1.4);
    return M;
  }
  return { build };
})();
