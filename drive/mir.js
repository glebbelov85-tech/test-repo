// Мир за окном: зимний посёлок с сеткой улиц и объездной дорогой. Пока «любая локация»:
// когда появится свой фон, панораму можно положить в fon/nebo.jpg (см. fon/ЧИТАЙ.txt).
(function () {
  'use strict';
  const T = THREE, K = window.KABINA;
  const W = (window.MIR = {});
  const rnd = K.rnd;
  const PITCH = 120, LINES = [-240, -120, 0, 120, 240], HW = 3.6, RING = 430, RHW = 4.6, SHOULDER = 2.4;
  W.FOG = 0xcfd6dc;

  function merge(parts) {
    // parts: [geometry, Matrix4, [r,g,b]?]
    let n = 0; const gs = parts.map((p) => { const g = p[0].index ? p[0].toNonIndexed() : p[0].clone(); g.applyMatrix4(p[1]); n += g.attributes.position.count; return g; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
    let o = 0;
    gs.forEach((g, i) => {
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      const c = (parts[i][2] || [1, 1, 1]).map((v) => Math.pow(v, 2.2));
      for (let k = 0; k < g.attributes.position.count; k++) { col[(o + k) * 3] = c[0]; col[(o + k) * 3 + 1] = c[1]; col[(o + k) * 3 + 2] = c[2]; }
      o += g.attributes.position.count;
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.BufferAttribute(uv, 2)); out.setAttribute('color', new T.BufferAttribute(col, 3));
    return out;
  }
  const M4 = (x, y, z, ry, sx, sy, sz, rx, rz) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || 1, sz || 1));

  // ---------- drivable area ----------
  const rects = [];
  for (const l of LINES) {
    const far = l === 0 ? RING : 240 + HW;
    rects.push({ x0: l - HW, x1: l + HW, z0: -far, z1: far, kind: 'street', ns: true });
    rects.push({ x0: -far, x1: far, z0: l - HW, z1: l + HW, kind: 'street', ns: false });
  }
  rects.push({ x0: -RING - RHW, x1: RING + RHW, z0: -RING - RHW, z1: -RING + RHW, kind: 'asphalt', ns: false });
  rects.push({ x0: -RING - RHW, x1: RING + RHW, z0: RING - RHW, z1: RING + RHW, kind: 'asphalt', ns: false });
  rects.push({ x0: -RING - RHW, x1: -RING + RHW, z0: -RING - RHW, z1: RING + RHW, kind: 'asphalt', ns: true });
  rects.push({ x0: RING - RHW, x1: RING + RHW, z0: -RING - RHW, z1: RING + RHW, kind: 'asphalt', ns: true });
  W.rects = rects;
  // на перекрёстках углы срезаны, чтобы поворот вписывался
  const cross = [];
  for (const a of LINES) for (const b of LINES) cross.push({ x0: a - HW - 1.0, x1: a + HW + 1.0, z0: b - HW - 1.0, z1: b + HW + 1.0 });
  // дом и гараж: машина стоит носом к дому, ворота сзади, выезд задом на улицу
  const HOME = { gx: 6.2, x1: 17.0, z0: 97.0, z1: 103.0 };
  W.HOME = HOME;
  W.gate = { k: 0, target: 0 };
  W.homeArea = (x, z) => x > -1 && x < 40 && z > 86 && z < 120;
  function inGarage(x, z) {
    const x0 = W.gate.k > 0.92 ? 3.0 : HOME.gx + 0.4;
    return x > x0 && x < HOME.x1 - 0.4 && z > HOME.z0 + 0.65 && z < HOME.z1 - 0.65;
  }
  W.inside = function (x, z, m) {
    if (inGarage(x, z)) return true;
    for (const r of rects) if (x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m) return true;
    for (const r of cross) if (x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m) return true;
    return false;
  };
  W.surface = function (x, z) {
    if (x > HOME.gx - 3 && x < HOME.x1 && z > HOME.z0 && z < HOME.z1) return 'asphalt';
    let s = 'snow';
    for (const r of rects) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) { if (r.kind === 'asphalt') return 'asphalt'; s = 'street'; }
    return s;
  };
  W.DRIVE_MARGIN = 1.15;
  // глубина заезда в снег за краем дороги, м (0 на дороге)
  W.offRoad = function (x, z) {
    if (inGarage(x, z) || (x > HOME.gx - 3 && x < HOME.x1 && z > HOME.z0 && z < HOME.z1)) return 0;
    let best = 1e9;
    for (const r of rects) { const d = Math.max(r.x0 - x, x - r.x1, r.z0 - z, z - r.z1); if (d < best) best = d; }
    return Math.max(0, best);
  };

  W.build = function (scene, renderer) {
    const world = new T.Group(); scene.add(world);
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    // ---------- sky ----------
    const skyMat = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, fog: false,
      uniforms: {
        sun: { value: new T.Vector3() }, hor: { value: new T.Color() }, horW: { value: new T.Color() }, zen: { value: new T.Color() },
        sunC: { value: new T.Color() }, cloudC: { value: new T.Color() }, cloudS: { value: new T.Color() }, disk: { value: 1 }, stars: { value: 0 },
      },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'varying vec3 d; uniform vec3 sun; uniform vec3 hor; uniform vec3 horW; uniform vec3 zen; uniform vec3 sunC; uniform vec3 cloudC; uniform vec3 cloudS; uniform float disk; uniform float stars;',
        'float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }',
        'float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }',
        'float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.03+vec2(7.1,3.7); a *= 0.5; } return s; }',
        'void main(){ vec3 n = normalize(d); float h = clamp(n.y,0.0,1.0); vec3 sd = normalize(sun);',
        ' float az = max(dot(normalize(n.xz+vec2(1e-5)), normalize(sd.xz)),0.0);',
        ' vec3 hz = mix(hor, horW, pow(az,3.0)*(1.0-pow(h,0.5)));',
        ' vec3 c = mix(hz, zen, pow(h,0.48));',
        ' float s = max(dot(n, sd),0.0);',
        ' c += sunC * (pow(s,5.0)*0.10 + pow(s,40.0)*0.22 + disk*(pow(s,700.0)*1.6 + smoothstep(0.9994,0.9998,s)*6.0));',
        ' vec2 cp = n.xz/(n.y+0.16)*1.15;',
        ' float cl = fbm(cp*1.3+vec2(3.0,1.0)); float wisp = fbm(cp*vec2(0.5,2.6)+11.0);',
        ' float cov = smoothstep(0.50,0.80,cl*0.72+wisp*0.38) * smoothstep(0.0,0.16,n.y);',
        ' float lit = smoothstep(0.35,0.9,fbm(cp*1.3+vec2(3.0,1.0)+sd.xz*0.22));',
        ' vec3 cc = mix(cloudS, cloudC, 1.0-lit*0.75) + sunC*pow(s,8.0)*0.35;',
        ' c = mix(c, cc, cov*0.82);',
        ' if(stars>0.0){ vec2 sp = n.xz/(abs(n.y)+0.35)*90.0; float st = step(0.9965,hash(floor(sp)))*smoothstep(0.1,0.5,n.y)*(1.0-cov); c += vec3(0.8,0.85,1.0)*st*stars; }',
        ' c = mix(c, hz, smoothstep(0.07,0.0,n.y));',
        ' gl_FragColor = vec4(c,1.0);', '#include <tonemapping_fragment>', '#include <encodings_fragment>', '}'].join('\n'),
    });
    const sky = new T.Mesh(new T.SphereGeometry(1800, 32, 16), skyMat); sky.frustumCulled = false; world.add(sky);
    W.sky = sky;
    scene.fog = new T.FogExp2(W.FOG, 0.0030);
    scene.background = new T.Color(W.FOG);

    // ---------- lights ----------
    const sunDir = new T.Vector3(-0.55, 0.36, -0.75).normalize();
    skyMat.uniforms.sun.value.copy(sunDir);
    const hemi = new T.HemisphereLight(0xdfe9f5, 0xb9b3ab, 0.4); scene.add(hemi);
    const sun = new T.DirectionalLight(0xffe7c8, 1.5); scene.add(sun); scene.add(sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096);
    const sc = sun.shadow.camera; sc.left = -42; sc.right = 42; sc.top = 42; sc.bottom = -42; sc.near = 10; sc.far = 400;
    sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.2;
    W.sun = sun; W.sunDir = sunDir; W.hemi = hemi; W.skyMat = skyMat; W.scene = scene;
    W.follow = function (p) {
      const g = 2, x = Math.round(p.x / g) * g, z = Math.round(p.z / g) * g;
      sun.target.position.set(x, 0, z); sun.position.set(x, 0, z).addScaledVector(sunDir, 200);
      sky.position.set(p.x, 0, p.z);
    };

    // ---------- ground ----------
    const snowTex = K.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#eef2f6'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const r = 12 + rnd() * 50; const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); const a = rnd() < 0.5 ? '205,216,230' : '255,255,255'; gr.addColorStop(0, 'rgba(' + a + ',0.22)'); gr.addColorStop(1, 'rgba(' + a + ',0)'); g.save(); g.translate(rnd() * w, rnd() * h); g.scale(1 + rnd() * 2, 0.6); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
      for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(70,66,60,' + (0.12 + rnd() * 0.25) + ')'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 9, 1 + rnd() * 4, rnd() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 2500; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + rnd() * 0.5) + ')'; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
    }, { repeat: [220, 220] });
    snowTex.anisotropy = aniso;
    const ground = new T.Mesh(new T.PlaneGeometry(2600, 2600), new T.MeshStandardMaterial({ map: snowTex, roughness: 0.86, color: 0xf4f6f8, bumpMap: snowTex, bumpScale: 0.02 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; world.add(ground);
    ground.renderOrder = -2; ground.material.polygonOffset = true; ground.material.polygonOffsetFactor = 2; ground.material.polygonOffsetUnits = 8;

    // ---------- roads ----------
    const streetTex = K.canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#55575b'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14000; i++) { const v = 60 + rnd() * 70; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 3) + ',0.4)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      // darker wet wheel tracks
      for (const cx of [62, 106, 150, 194]) { const gr = g.createLinearGradient(cx - 18, 0, cx + 18, 0); gr.addColorStop(0, 'rgba(28,29,33,0)'); gr.addColorStop(0.5, 'rgba(28,29,33,0.5)'); gr.addColorStop(1, 'rgba(28,29,33,0)'); g.fillStyle = gr; g.fillRect(cx - 18, 0, 36, h); }
      // cracks and patches
      g.strokeStyle = 'rgba(20,20,22,0.5)'; g.lineWidth = 1;
      for (let i = 0; i < 9; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rnd() - 0.5) * 30; y += rnd() * 30; g.lineTo(x, y); } g.stroke(); }
      for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(40,41,45,0.6)'; g.fillRect(40 + rnd() * 150, rnd() * h, 20 + rnd() * 40, 14 + rnd() * 30); }
      // thin snow along the edges, trampled patches further in
      for (const e of [0, 1]) { const gr = g.createLinearGradient(e ? w : 0, 0, e ? w - 30 : 30, 0); gr.addColorStop(0, 'rgba(240,244,248,1)'); gr.addColorStop(0.6, 'rgba(236,240,244,0.6)'); gr.addColorStop(1, 'rgba(236,240,244,0)'); g.fillStyle = gr; g.fillRect(e ? w - 30 : 0, 0, 30, h); }
      for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(238,242,246,' + (0.25 + rnd() * 0.5) + ')'; g.beginPath(); const ed = rnd() < 0.5; g.ellipse(ed ? 14 + rnd() * 30 : 212 + rnd() * 30, rnd() * h, 2 + rnd() * 7, 4 + rnd() * 14, 0, 0, 7); g.fill(); }
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(238,242,246,0.3)'; g.beginPath(); g.ellipse(128 + (rnd() - 0.5) * 16, rnd() * h, 2 + rnd() * 4, 5 + rnd() * 12, 0, 0, 7); g.fill(); }
    });
    const asphTex = K.canvasTex(256, 512, (g, w, h) => {
      g.fillStyle = '#4a4c50'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 12000; i++) { const v = 50 + rnd() * 60; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 4) + ',0.4)'; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
      for (const cx of [62, 104, 152, 194]) { const gr = g.createLinearGradient(cx - 16, 0, cx + 16, 0); gr.addColorStop(0, 'rgba(25,26,30,0)'); gr.addColorStop(0.5, 'rgba(25,26,30,0.45)'); gr.addColorStop(1, 'rgba(25,26,30,0)'); g.fillStyle = gr; g.fillRect(cx - 16, 0, 32, h); }
      g.fillStyle = 'rgba(235,235,225,0.85)'; g.fillRect(125, 40, 6, 190); g.fillRect(125, 296, 6, 190);
      g.fillStyle = 'rgba(235,235,225,0.7)'; g.fillRect(22, 0, 5, h); g.fillRect(229, 0, 5, h);
      for (const e of [0, 1]) { const gr = g.createLinearGradient(e ? w : 0, 0, e ? w - 24 : 24, 0); gr.addColorStop(0, 'rgba(240,244,248,1)'); gr.addColorStop(1, 'rgba(236,240,244,0)'); g.fillStyle = gr; g.fillRect(e ? w - 24 : 0, 0, 24, h); }
    });
    for (const tx of [streetTex, asphTex]) { tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = aniso; }
    const mats = {
      street: new T.MeshStandardMaterial({ map: streetTex, roughness: 0.85, envMapIntensity: 0.35 }),
      asphalt: new T.MeshStandardMaterial({ map: asphTex, roughness: 0.75, envMapIntensity: 0.4 }),
    };
    // без слепящего блика против низкого солнца: асфальт остаётся асфальтом
    for (const k in mats) mats[k].onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular *= 0.22;'); };
    rects.forEach((r, i) => {
      const lx = r.x1 - r.x0, lz = r.z1 - r.z0, len = r.ns ? lz : lx, wid = r.ns ? lx : lz;
      const g = new T.PlaneGeometry(wid, len);
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * (len / (r.kind === 'asphalt' ? 12 : 14)));
      const m = new T.Mesh(g, mats[r.kind]);
      m.rotation.x = -Math.PI / 2; if (!r.ns) m.rotation.z = Math.PI / 2;
      m.position.set((r.x0 + r.x1) / 2, r.kind === 'asphalt' ? 0.06 : 0.04 + (r.ns ? 0 : 0.008), (r.z0 + r.z1) / 2);
      m.receiveShadow = true; m.renderOrder = -1; world.add(m);
    });

    // ---------- houses, fences ----------
    const houseTex = [['#6b4a32', '#55381f', 'log'], ['#3f7a5a', '#2f5f47', 'plank'], ['#3b6c9c', '#2c5480', 'plank'], ['#8a3b30', '#74302a', 'brick'], ['#b9a37a', '#a08a62', 'plank']].map((v) => K.canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = v[0]; g.fillRect(0, 0, w, h);
      if (v[2] === 'log') for (let y = 0; y < h; y += 26) { const gr = g.createLinearGradient(0, y, 0, y + 26); gr.addColorStop(0, 'rgba(255,220,170,0.16)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = gr; g.fillRect(0, y, w, 26); }
      else if (v[2] === 'plank') for (let y = 0; y < h; y += 14) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(0, y + 2, w, 3); }
      else for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 ? 0 : 12; x < w; x += 24) { g.strokeStyle = 'rgba(225,205,190,0.35)'; g.lineWidth = 1; g.strokeRect(x, y, 24, 10); }
      for (let i = 0; i < 3000; i++) { g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 20, 1); }
      // three windows with white carved frames in the lower 60 % of the texture
      for (let i = 0; i < 3; i++) {
        const cx = 96 + i * 160, cy = 330;
        g.fillStyle = '#f1f3f5'; g.fillRect(cx - 46, cy - 62, 92, 124);
        g.beginPath(); g.moveTo(cx - 54, cy - 62); g.lineTo(cx, cy - 92); g.lineTo(cx + 54, cy - 62); g.fill();
        g.fillRect(cx - 52, cy + 60, 104, 12);
        g.fillStyle = v[1]; for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(cx + k * 16, cy - 68, 3, 0, 7); g.fill(); }
        const gl = g.createLinearGradient(0, cy - 48, 0, cy + 48); gl.addColorStop(0, '#39485a'); gl.addColorStop(1, '#1b232d'); g.fillStyle = gl; g.fillRect(cx - 34, cy - 48, 68, 96);
        g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(cx - 34, cy - 48); g.lineTo(cx + 6, cy - 48); g.lineTo(cx - 34, cy + 20); g.fill();
        g.fillStyle = '#f1f3f5'; g.fillRect(cx - 2, cy - 48, 4, 96); g.fillRect(cx - 34, cy - 14, 68, 4);
      }
      // attic window in the gable part
      g.fillStyle = '#f1f3f5'; g.fillRect(226, 96, 60, 56); g.fillStyle = '#232c36'; g.fillRect(234, 104, 44, 40); g.fillStyle = '#f1f3f5'; g.fillRect(254, 104, 4, 40);
      // snow line and dark base at the ground
      g.fillStyle = 'rgba(30,25,22,0.5)'; g.fillRect(0, h - 26, w, 26); g.fillStyle = 'rgba(240,244,248,0.9)'; g.fillRect(0, h - 9, w, 9);
    }));
    const LIT = [[1, 0, 1, 1], [1, 1, 0, 0], [0, 1, 1, 1], [1, 1, 1, 0], [0, 1, 0, 1]];
    const winTex = LIT.map((lit) => K.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.scale(0.5, 0.5);
      const pane = (x, y, pw, ph, hue) => {
        const gr = g.createLinearGradient(0, y, 0, y + ph); gr.addColorStop(0, hue ? '#ffd28a' : '#ffe2a8'); gr.addColorStop(1, hue ? '#f0a050' : '#ffc070'); g.fillStyle = gr; g.fillRect(x, y, pw, ph);
        g.fillStyle = 'rgba(120,60,30,0.45)'; g.fillRect(x, y, pw * 0.22, ph); g.fillRect(x + pw * 0.78, y, pw * 0.22, ph);     // curtains
        g.fillStyle = '#000'; g.fillRect(x + pw / 2 - 2, y, 4, ph); g.fillRect(x, y + ph * 0.36, pw, 4);
      };
      for (let i = 0; i < 3; i++) if (lit[i]) pane(96 + i * 160 - 34, 330 - 48, 68, 96, i % 2);
      if (lit[3]) pane(234, 104, 44, 40, 1);
    }));
    function houseGeo() {
      // unit house: x ±0.5 (length), z ±0.5 (depth), walls 0..1, gable up to 1.55
      const pos = [], uv = [], nor = [];
      const quad = (a, b, c, d, n, uvs) => { [a, b, c, a, c, d].forEach((p) => pos.push(p[0], p[1], p[2])); [0, 1, 2, 0, 2, 3].forEach((i) => uv.push(uvs[i][0], uvs[i][1])); for (let i = 0; i < 6; i++) nor.push(n[0], n[1], n[2]); };
      const U = [[0, 0], [1, 0], [1, 0.6], [0, 0.6]];
      quad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5], [0, 0, 1], U);
      quad([0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5], [0, 0, -1], U);
      for (const s of [1, -1]) {
        const x = 0.5 * s, n = [s, 0, 0];
        quad([x, 0, 0.5 * s], [x, 0, -0.5 * s], [x, 1, -0.5 * s], [x, 1, 0.5 * s], n, [[0.02, 0], [0.98, 0], [0.98, 0.6], [0.02, 0.6]]);
        [[x, 1, 0.5 * s], [x, 1, -0.5 * s], [x, 1.55, 0]].forEach((p) => pos.push(p[0], p[1], p[2]));
        uv.push(0.02, 0.6, 0.98, 0.6, 0.5, 0.93); for (let i = 0; i < 3; i++) nor.push(n[0], n[1], n[2]);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      return g;
    }
    const roofGeo = (function () {
      const slope = Math.atan2(0.55, 0.5), L = Math.hypot(0.55, 0.5) * 1.16;
      const b = new T.BoxGeometry(1.12, 0.09, L);
      return merge([
        [b, M4(0, 1.3, 0.27, 0, 1, 1, 1, slope), [0.97, 0.98, 1]], [b, M4(0, 1.3, -0.27, 0, 1, 1, 1, -slope), [0.97, 0.98, 1]],
        [new T.BoxGeometry(0.09, 0.5, 0.14), M4(0.2, 1.55, 0.08), [0.55, 0.3, 0.25]], [new T.BoxGeometry(0.11, 0.05, 0.17), M4(0.2, 1.82, 0.08), [0.97, 0.98, 1]],
      ]);
    })();
    const lots = [];
    const edge = HW + SHOULDER;
    for (let bi = 0; bi < 4; bi++) for (let bj = 0; bj < 4; bj++) {
      const x0 = LINES[bi] + edge, x1 = LINES[bi + 1] - edge, z0 = LINES[bj] + edge, z1 = LINES[bj + 1] - edge;
      const n = 5, span = (x1 - x0) / n;
      for (let k = 0; k < n; k++) {
        const c = x0 + (k + 0.5) * span;
        lots.push({ x: c, z: z0, dx: 0, dz: 1, w: span }); lots.push({ x: c, z: z1, dx: 0, dz: -1, w: span });
        if (k > 0 && k < n - 1) { const cz = z0 + (k + 0.5) * span; lots.push({ x: x0, z: cz, dx: 1, dz: 0, w: span }); lots.push({ x: x1, z: cz, dx: -1, dz: 0, w: span }); }
      }
    }
    const hG = houseGeo(), dummy = new T.Object3D();
    const perTex = houseTex.map(() => []), houseMats = [], chimneys = [];
    const roofs = [], fences = [], trees = [], firs = [];
    const fenceCols = [0x6d2f2f, 0x2f6b4f, 0x2c5f9e, 0x7a7168, 0x5b4030, 0x1f7f7a, 0x8d8f92, 0x4a5a35];
    for (const l of lots) {
      if (W.homeArea(l.x, l.z) || W.homeArea(l.x + l.dx * 12, l.z + l.dz * 12)) continue;
      const ry = Math.atan2(l.dx, l.dz);       // house front (+z of the unit house) faces the street
      const along = [l.dz, -l.dx];
      // fence with a gap for the gate
      const col = fenceCols[Math.floor(rnd() * fenceCols.length)], fh = 1.5 + rnd() * 0.5;
      const gate = (rnd() - 0.5) * (l.w - 8);
      for (const seg of [[-l.w / 2, gate - 1.7], [gate + 1.7, l.w / 2]]) {
        const c = (seg[0] + seg[1]) / 2, len = seg[1] - seg[0];
        fences.push({ x: l.x + along[0] * c, z: l.z + along[1] * c, ry: ry, len: len, h: fh, col: col });
      }
      fences.push({ x: l.x + along[0] * gate, z: l.z + along[1] * gate, ry: ry, len: 3.4, h: fh + 0.25, col: 0x3a3230, gate: true });
      if (rnd() < 0.88) {
        const hw = 7 + rnd() * 3.5, hd = 6 + rnd() * 2, hh = 2.9 + rnd() * 0.6, back = 5.5 + rnd() * 5, sh = (rnd() - 0.5) * (l.w - hw - 3);
        const hx = l.x + l.dx * (back + hd / 2) + along[0] * sh, hz = l.z + l.dz * (back + hd / 2) + along[1] * sh;
        dummy.position.set(hx, 0, hz); dummy.rotation.set(0, ry, 0); dummy.scale.set(hw, hh, hd); dummy.updateMatrix();
        perTex[Math.floor(rnd() * houseTex.length)].push(dummy.matrix.clone()); roofs.push(dummy.matrix.clone());
        if (rnd() < 0.6) chimneys.push(new T.Vector3(0.2, 1.86, 0.08).applyMatrix4(dummy.matrix));
      }
      const nt = Math.floor(rnd() * 3);
      for (let i = 0; i < nt; i++) {
        const d = 3 + rnd() * 30, s = (rnd() - 0.5) * l.w;
        (rnd() < 0.3 ? firs : trees).push({ x: l.x + l.dx * d + along[0] * s, z: l.z + l.dz * d + along[1] * s, s: 0.8 + rnd() * 0.7 });
      }
    }
    perTex.forEach((list, i) => {
      if (!list.length) return;
      const hm = new T.MeshStandardMaterial({ map: houseTex[i], roughness: 0.9, emissive: 0xffffff, emissiveMap: winTex[i], emissiveIntensity: 0 }); houseMats.push(hm);
      const im = new T.InstancedMesh(hG, hm, list.length);
      list.forEach((m, k) => im.setMatrixAt(k, m)); im.castShadow = true; im.receiveShadow = true; world.add(im);
    });
    const roofM = new T.InstancedMesh(roofGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), roofs.length);
    roofs.forEach((m, k) => roofM.setMatrixAt(k, m)); roofM.castShadow = true; world.add(roofM);
    const fenceTex = K.canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,' + rnd() * 0.25 + ')'; g.fillRect(x + 2, 0, 14, h); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 14, w, 3); g.fillRect(0, 46, w, 3);
      g.fillStyle = '#f2f5f8'; g.fillRect(0, 0, w, 4);
    });
    fenceTex.wrapS = T.RepeatWrapping;
    const fG = new T.BoxGeometry(1, 1, 0.07); fG.translate(0, 0.5, 0);
    const fM = new T.InstancedMesh(fG, new T.MeshStandardMaterial({ map: fenceTex, roughness: 0.85 }), fences.length);
    const cc = new T.Color();
    fences.forEach((f, k) => { dummy.position.set(f.x, 0, f.z); dummy.rotation.set(0, f.ry, 0); dummy.scale.set(f.len, f.h, f.gate ? 1.6 : 1); dummy.updateMatrix(); fM.setMatrixAt(k, dummy.matrix); fM.setColorAt(k, cc.setHex(f.col).convertSRGBToLinear()); });
    fM.castShadow = true; fM.receiveShadow = true; world.add(fM);

    // ---------- snow banks along the streets ----------
    const snowBump = K.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 500; i++) { const r = 4 + rnd() * 18, v = rnd() < 0.5 ? 255 : 0; const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',0.35)'); gr.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)'); g.save(); g.translate(rnd() * w, rnd() * h); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); }
    }, { data: true, repeat: [1, 1] });
    const snowMat = new T.MeshStandardMaterial({ color: 0xf3f6f9, roughness: 0.88, bumpMap: snowBump, bumpScale: 0.03 });
    // сплошной отвал снега вдоль дорог: лента с профилем, высота гуляет
    (function () {
      const O = [0.95, 1.35, 1.9, 2.6, 3.4], Hh = [0.0, 0.3, 0.46, 0.34, 0.03], pos = [], uv = [], idx = [];
      for (const r of rects) {
        const len = r.ns ? r.z1 - r.z0 : r.x1 - r.x0, mid = r.ns ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2, hw = (r.ns ? r.x1 - r.x0 : r.z1 - r.z0) / 2, a0 = r.ns ? r.z0 : r.x0;
        const n = Math.ceil(len / 2.4), st = len / n;
        for (const s of [1, -1]) {
          let f = [];
          for (let i = 0; i <= n; i++) {
            const a = a0 + i * st, c = mid + s * (hw + 2.0), x = r.ns ? c : a, z = r.ns ? a : c;
            let ok = 1; for (const q of rects) if (q !== r && x > q.x0 - 2.2 && x < q.x1 + 2.2 && z > q.z0 - 2.2 && z < q.z1 + 2.2) { ok = 0; break; }
            if (x > 1 && x < 9 && z > 93.5 && z < 106.5) ok = 0;
            f.push(ok);
          }
          for (let k = 0; k < 2; k++) f = f.map((v, i) => (v === 0 ? 0 : Math.min(v, ((f[i - 1] === undefined ? v : f[i - 1]) + v + (f[i + 1] === undefined ? v : f[i + 1])) / 3)));
          const base = pos.length / 3;
          for (let i = 0; i <= n; i++) {
            const a = a0 + i * st, k = f[i] * (0.7 + rnd() * 0.6), j = (rnd() - 0.5) * 0.3;
            for (let p = 0; p < O.length; p++) {
              const c = mid + s * (hw + O[p] + (p > 0 && p < 4 ? j : 0)), y = Hh[p] * k * (p === 2 ? 0.85 + rnd() * 0.4 : 1) - (p === 0 ? 0.01 : 0);
              pos.push(r.ns ? c : a, y, r.ns ? a : c); uv.push(a / 3, p / 2);
            }
          }
          for (let i = 0; i < n; i++) for (let p = 0; p < O.length - 1; p++) {
            const A = base + i * O.length + p, B = A + O.length, flip = (s > 0) === r.ns;
            if (flip) idx.push(A, A + 1, B, B, A + 1, B + 1); else idx.push(A, B, A + 1, B, B + 1, A + 1);
          }
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      const m = new T.Mesh(g, snowMat); m.receiveShadow = true; m.castShadow = true; world.add(m);
    })();
    const banks = [];
    for (const r of rects) {
      const len = r.ns ? r.z1 - r.z0 : r.x1 - r.x0, half = (r.ns ? r.x1 - r.x0 : r.z1 - r.z0) / 2 + 2.1;
      for (let d = 0; d < len; d += 3.2) for (const s of [1, -1]) {
        const a = (r.ns ? r.z0 : r.x0) + d + rnd() * 2, c = (r.ns ? (r.x0 + r.x1) / 2 : (r.z0 + r.z1) / 2) + s * (half + rnd() * 0.6);
        const x = r.ns ? c : a, z = r.ns ? a : c;
        // no banks where another road crosses
        let cross = false; for (const q of rects) if (q !== r && x > q.x0 - 1 && x < q.x1 + 1 && z > q.z0 - 1 && z < q.z1 + 1) { cross = true; break; }
        if (!cross && !(x > 2 && x < 9 && z > 95 && z < 105)) banks.push({ x: x, z: z, sx: r.ns ? 1.1 + rnd() : 2.2 + rnd() * 1.5, sz: r.ns ? 2.2 + rnd() * 1.5 : 1.1 + rnd(), sy: 0.3 + rnd() * 0.3 });
      }
    }
    const bM = new T.InstancedMesh(new T.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), snowMat, banks.length);
    banks.forEach((b, k) => { dummy.position.set(b.x, -0.02, b.z); dummy.rotation.set(0, rnd() * 3, 0); dummy.scale.set(b.sx, b.sy, b.sz); dummy.updateMatrix(); bM.setMatrixAt(k, dummy.matrix); });
    bM.receiveShadow = true; world.add(bM);

    // ---------- utility poles and wires ----------
    const poleGeo = merge([
      [new T.CylinderGeometry(0.09, 0.12, 8, 8), M4(0, 4, 0), [0.36, 0.3, 0.25]],
      [new T.BoxGeometry(1.5, 0.1, 0.1), M4(0, 7.4, 0), [0.3, 0.25, 0.2]],
      [new T.BoxGeometry(1.52, 0.04, 0.12), M4(0, 7.47, 0), [0.95, 0.96, 0.98]],
      [new T.CylinderGeometry(0.03, 0.03, 0.14, 6), M4(-0.6, 7.52, 0), [0.8, 0.82, 0.8]], [new T.CylinderGeometry(0.03, 0.03, 0.14, 6), M4(0.6, 7.52, 0), [0.8, 0.82, 0.8]],
      [new T.CylinderGeometry(0.025, 0.025, 1.7, 6), M4(-0.85, 6.72, 0, 0, 1, 1, 1, 0, Math.PI / 2 - 0.12), [0.5, 0.52, 0.55]],
      [new T.BoxGeometry(0.5, 0.09, 0.2), M4(-1.75, 6.6, 0), [0.45, 0.47, 0.5]],
    ]);
    const poles = [], wire = [];
    for (const l of LINES) for (const ns of [true, false]) {
      let prev = null;
      for (let d = -220; d <= 220; d += 40) {
        if (LINES.some((q) => Math.abs(d - q) < 8)) { prev = null; continue; }
        const off = l + HW + 1.4, x = ns ? off : d, z = ns ? d : off;
        if (W.homeArea(x, z)) { prev = null; continue; }
        poles.push({ x: x, z: z, ry: ns ? 0 : -Math.PI / 2, ns: ns });
        if (prev) for (const s of [-0.6, 0.6]) {
          const ax = ns ? prev.x + s : prev.x, az = ns ? prev.z : prev.z + s, bx = ns ? x + s : x, bz = ns ? z : z + s;
          wire.push(ax, 7.55, az, (ax + bx) / 2, 7.05, (az + bz) / 2, (ax + bx) / 2, 7.05, (az + bz) / 2, bx, 7.55, bz);
        }
        prev = { x: x, z: z };
      }
    }
    const pM = new T.InstancedMesh(poleGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), poles.length);
    poles.forEach((p, k) => { dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.ry, (rnd() - 0.5) * 0.04); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); pM.setMatrixAt(k, dummy.matrix); });
    pM.castShadow = true; world.add(pM);
    // фонари на столбах: плафон и пятно света на дороге (горят вечером)
    const bulbMat = new T.MeshBasicMaterial({ color: 0x30302e });
    const bulbs = new T.InstancedMesh(new T.BoxGeometry(0.34, 0.05, 0.14), bulbMat, poles.length);
    const poolTex = K.canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,214,150,0.75)'); gr.addColorStop(0.35, 'rgba(255,200,130,0.32)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const poolMat = new T.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 });
    const pg = new T.PlaneGeometry(1, 1); pg.rotateX(-Math.PI / 2);
    const pools = new T.InstancedMesh(pg, poolMat, poles.length);
    poles.forEach((p, k) => {
      const tx = p.ns ? -1 : 0, tz = p.ns ? 0 : -1;
      dummy.position.set(p.x + tx * 1.75, 6.54, p.z + tz * 1.75); dummy.rotation.set(0, p.ry, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); bulbs.setMatrixAt(k, dummy.matrix);
      dummy.position.set(p.x + tx * 3.4, 0.1, p.z + tz * 3.4); dummy.rotation.set(0, 0, 0); dummy.scale.set(17, 1, 17); dummy.updateMatrix(); pools.setMatrixAt(k, dummy.matrix);
    });
    pools.visible = false; pools.renderOrder = 2; world.add(bulbs); world.add(pools);

    // ---------- дорожные знаки на перекрёстках ----------
    (function () {
      const sign = (draw) => K.canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); draw(g); });
      const yT = sign((g) => { g.fillStyle = '#d6201c'; g.beginPath(); g.moveTo(4, 12); g.lineTo(124, 12); g.lineTo(64, 120); g.closePath(); g.fill(); g.fillStyle = '#f7f7f5'; g.beginPath(); g.moveTo(30, 28); g.lineTo(98, 28); g.lineTo(64, 90); g.closePath(); g.fill(); });
      const pT = sign((g) => { g.save(); g.translate(64, 64); g.rotate(Math.PI / 4); g.fillStyle = '#f7f7f5'; g.fillRect(-42, -42, 84, 84); g.fillStyle = '#f2b90f'; g.fillRect(-30, -30, 60, 60); g.restore(); });
      const ys = [], ps = [];
      for (const lx of LINES) for (const lz of LINES) {
        const e = HW + 2.25;
        const put = (arr, x, z, ry) => { if (!W.homeArea(x, z)) arr.push({ x: x, z: z, ry: ry }); };
        put(ys, lx + e, lz + e + 0.8, 0); put(ys, lx - e, lz - e - 0.8, Math.PI);
        put(ps, lx - e - 0.8, lz + e, -Math.PI / 2); put(ps, lx + e + 0.8, lz - e, Math.PI / 2);
      }
      const postG = merge([[new T.CylinderGeometry(0.03, 0.03, 2.5, 6), M4(0, 1.25, 0), [0.6, 0.62, 0.64]], [new T.CylinderGeometry(0.3, 0.3, 0.012, 12), M4(0, 2.25, -0.012, 0, 1, 1, 1, Math.PI / 2), [0.55, 0.57, 0.6]]]);
      const all = ys.concat(ps), post = new T.InstancedMesh(postG, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4 }), all.length);
      all.forEach((q, k) => { dummy.position.set(q.x, 0, q.z); dummy.rotation.set(0, q.ry, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); post.setMatrixAt(k, dummy.matrix); });
      post.castShadow = true; world.add(post);
      [[ys, yT], [ps, pT]].forEach((v) => {
        const m = new T.InstancedMesh(new T.PlaneGeometry(0.74, 0.74), new T.MeshStandardMaterial({ map: v[1], alphaTest: 0.5, roughness: 0.45 }), v[0].length);
        v[0].forEach((q, k) => { dummy.position.set(q.x, 2.25, q.z); dummy.rotation.set(0, q.ry, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); m.setMatrixAt(k, dummy.matrix); });
        world.add(m);
      });
    })();

    // ---------- дым из труб ----------
    const SM = 7, smN = chimneys.length * SM, smP = new Float32Array(smN * 3), smA = new Float32Array(smN);
    const smG = new T.BufferGeometry(); smG.setAttribute('position', new T.BufferAttribute(smP, 3)); smG.setAttribute('age', new T.BufferAttribute(smA, 1));
    const smokeMat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { col: { value: new T.Color(0xffffff) }, dens: { value: 0.003 } },
      vertexShader: 'attribute float age; varying float a; uniform float dens; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; float d = -mv.z; gl_PointSize = (0.9+age*3.6)*520.0/max(d,1.0); a = sin(3.1416*pow(age,0.6))*0.34*exp(-d*d*dens*dens); }',
      fragmentShader: 'varying float a; uniform vec3 col; void main(){ vec2 p = gl_PointCoord-0.5; float r = 1.0-smoothstep(0.1,0.5,length(p)); gl_FragColor = vec4(col, a*r); }',
    });
    const smoke = new T.Points(smG, smokeMat); smoke.frustumCulled = false; world.add(smoke);
    let smT = 0;
    W.smokeUpdate = function (dt) {
      smT += dt;
      for (let c = 0; c < chimneys.length; c++) for (let k = 0; k < SM; k++) {
        const i = c * SM + k, age = (smT * 0.11 + k / SM + c * 0.37) % 1, p = chimneys[c];
        smA[i] = age; smP[i * 3] = p.x + age * age * 5.5 + Math.sin(c + age * 7) * 0.25 * age; smP[i * 3 + 1] = p.y + age * 5.2; smP[i * 3 + 2] = p.z + age * 1.6;
      }
      smG.attributes.position.needsUpdate = true; smG.attributes.age.needsUpdate = true;
    };

    // ---------- время суток ----------
    const TIMES = {
      day: { zen: 0x3d72b4, hor: 0xbdd2e6, horW: 0xf6e6cc, sunC: 0xfff0d2, cloudC: 0xffffff, cloudS: 0x9db0c8, disk: 1, stars: 0, fog: 0xc6d5e5, fogD: 0.0028, sun: 0xffe2bc, sunI: 2.0, hemiS: 0xb4cef2, hemiG: 0xdad7d0, hemiI: 0.6, expo: 0.84, glow: 0, lamp: 0x30302e, pool: 0, skySun: [-0.55, 0.36, -0.75], light: [-0.55, 0.36, -0.75], smoke: 0xf2f4f7, flake: 0.85 },
      eve: { zen: 0x0d1933, hor: 0x33435f, horW: 0xf08a3c, sunC: 0xff7b33, cloudC: 0x54506a, cloudS: 0x1a2036, disk: 0, stars: 1, fog: 0x27324a, fogD: 0.0034, sun: 0x8ea6dc, sunI: 0.34, hemiS: 0x5d76ac, hemiG: 0x2b3040, hemiI: 0.6, expo: 1.08, glow: 1.5, lamp: 0xffdca6, pool: 0.5, skySun: [-0.6, -0.035, -0.8], light: [-0.35, 0.72, -0.3], smoke: 0x6b7388, flake: 0.5 },
    };
    const lin = (h) => new T.Color(h).convertSRGBToLinear();
    W.time = 'day';
    W.setTime = function (name) {
      const t = TIMES[name] || TIMES.day, u = skyMat.uniforms; W.time = name; W.T = t;
      u.zen.value.copy(lin(t.zen)); u.hor.value.copy(lin(t.hor)); u.horW.value.copy(lin(t.horW)); u.sunC.value.copy(lin(t.sunC)); u.cloudC.value.copy(lin(t.cloudC)); u.cloudS.value.copy(lin(t.cloudS));
      u.disk.value = t.disk; u.stars.value = t.stars; u.sun.value.set(t.skySun[0], t.skySun[1], t.skySun[2]).normalize();
      sunDir.set(t.light[0], t.light[1], t.light[2]).normalize();
      scene.fog.color.copy(lin(t.fog)); scene.fog.density = t.fogD; scene.background = scene.fog.color;
      sun.color.copy(lin(t.sun)); sun.intensity = t.sunI; hemi.color.copy(lin(t.hemiS)); hemi.groundColor.copy(lin(t.hemiG)); hemi.intensity = t.hemiI;
      for (const m of houseMats) m.emissiveIntensity = t.glow;
      bulbMat.color.copy(lin(t.lamp)); poolMat.opacity = t.pool; pools.visible = t.pool > 0;
      smokeMat.uniforms.col.value.copy(lin(t.smoke)); smokeMat.uniforms.dens.value = t.fogD;
      snow.material.opacity = t.flake;
      if (W.homeLamp) W.homeLamp.intensity = name === 'eve' ? 2.2 : 1.4;
      if (W.onTime) W.onTime(t, name);
    };
    const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wire, 3));
    world.add(new T.LineSegments(wg, new T.LineBasicMaterial({ color: 0x2a2c30, transparent: true, opacity: 0.7 })));

    // ---------- trees ----------
    const treeTex = K.canvasTex(256, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.lineCap = 'round';
      const br = (x, y, a, len, wd, dep) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        g.strokeStyle = dep > 3 ? '#3a3230' : dep > 1 ? '#5a5250' : '#dfe6ee'; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        if (dep > 3) { g.strokeStyle = 'rgba(240,244,250,0.75)'; g.lineWidth = Math.max(1, wd * 0.3); g.beginPath(); g.moveTo(x - wd * 0.2, y); g.lineTo(x2 - wd * 0.2, y2); g.stroke(); }
        if (dep <= 0) return;
        const n = dep > 4 ? 3 : 2 + (rnd() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) br(x2, y2, a + (rnd() - 0.5) * 1.3, len * (0.62 + rnd() * 0.2), Math.max(0.7, wd * 0.62), dep - 1);
      };
      br(128, 256, -Math.PI / 2, 62, 11, 6);
    });
    const tp = new T.PlaneGeometry(7, 9); tp.translate(0, 4.5, 0);
    const treeGeo = merge([[tp, M4(0, 0, 0)], [tp, M4(0, 0, 0, Math.PI / 2)]]);
    for (let i = 0; i < 420; i++) {            // fields between the village and the ring road, and beyond
      const a = rnd() * 6.283, far = rnd() < 0.5, d = far ? RING + 14 + rnd() * 160 : 262 + rnd() * (RING - 280);
      let x = Math.cos(a) * d * 1.3, z = Math.sin(a) * d * 1.3;
      x = Math.max(-RING - 170, Math.min(RING + 170, x)); z = Math.max(-RING - 170, Math.min(RING + 170, z));
      if (W.inside(x, z, 7) || (Math.abs(x) < 256 && Math.abs(z) < 256)) continue;
      (rnd() < (far ? 0.7 : 0.35) ? firs : trees).push({ x: x, z: z, s: 0.9 + rnd() * 0.9 });
    }
    for (let i = 0; i < 700; i++) {            // forest wall behind the ring road
      const side = Math.floor(rnd() * 4), t = (rnd() * 2 - 1) * (RING + 150), d = RING + 12 + rnd() * rnd() * 150;
      const x = side === 0 ? t : side === 1 ? t : side === 2 ? d : -d, z = side === 0 ? d : side === 1 ? -d : t;
      firs.push({ x: x, z: z, s: 1 + rnd() * 1.1 });
    }
    const tM = new T.InstancedMesh(treeGeo, new T.MeshStandardMaterial({ map: treeTex, alphaTest: 0.35, side: T.DoubleSide, roughness: 1 }), trees.length);
    trees.forEach((t, k) => { dummy.position.set(t.x, 0, t.z); dummy.rotation.set(0, rnd() * 3, 0); dummy.scale.set(t.s, t.s, t.s); dummy.updateMatrix(); tM.setMatrixAt(k, dummy.matrix); });
    tM.castShadow = true; world.add(tM);
    tM.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: treeTex, alphaTest: 0.35 });
    const firGeo = merge([
      [new T.CylinderGeometry(0.12, 0.16, 1.2, 6), M4(0, 0.6, 0), [0.25, 0.2, 0.16]],
      [new T.ConeGeometry(1.7, 2.6, 9), M4(0, 2.1, 0), [0.16, 0.27, 0.2]], [new T.ConeGeometry(1.75, 0.5, 9), M4(0, 2.62, 0, 0, 0.8, 1, 0.8), [0.93, 0.95, 0.98]],
      [new T.ConeGeometry(1.3, 2.3, 9), M4(0, 3.5, 0), [0.17, 0.29, 0.21]], [new T.ConeGeometry(1.35, 0.45, 9), M4(0, 3.95, 0, 0, 0.8, 1, 0.8), [0.93, 0.95, 0.98]],
      [new T.ConeGeometry(0.85, 2.0, 9), M4(0, 4.9, 0), [0.19, 0.31, 0.23]], [new T.ConeGeometry(0.6, 1.2, 9), M4(0, 5.45, 0), [0.93, 0.95, 0.98]],
    ]);
    const fiM = new T.InstancedMesh(firGeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), firs.length);
    firs.forEach((t, k) => { dummy.position.set(t.x, 0, t.z); dummy.rotation.set(0, rnd() * 3, 0); dummy.scale.set(t.s, t.s * (0.9 + rnd() * 0.4), t.s); dummy.updateMatrix(); fiM.setMatrixAt(k, dummy.matrix); });
    fiM.castShadow = true; world.add(fiM);

    // ---------- falling snow ----------
    const NS = 1600, sp = new Float32Array(NS * 3);
    for (let i = 0; i < NS; i++) { sp[i * 3] = (rnd() - 0.5) * 60; sp[i * 3 + 1] = rnd() * 22; sp[i * 3 + 2] = (rnd() - 0.5) * 60; }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3));
    const flake = K.canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); });
    var snow = new T.Points(sg, new T.PointsMaterial({ map: flake, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false, color: 0xffffff }));
    snow.frustumCulled = false; world.add(snow);
    W.snowUpdate = function (dt, cam, vx, vz) {
      for (let i = 0; i < NS; i++) {
        let x = sp[i * 3], y = sp[i * 3 + 1] - dt * (0.9 + (i % 7) * 0.08), z = sp[i * 3 + 2];
        x += dt * 0.4 * Math.sin(i + y);
        if (y < 0) y += 22;
        const dx = x - cam.x, dz = z - cam.z;
        if (dx > 30) x -= 60; else if (dx < -30) x += 60;
        if (dz > 30) z -= 60; else if (dz < -30) z += 60;
        sp[i * 3] = x; sp[i * 3 + 1] = y; sp[i * 3 + 2] = z;
      }
      sg.attributes.position.needsUpdate = true;
    };

    // ---------- own backdrop: fon/nebo.jpg (equirectangular panorama) ----------
    W.tryPanorama = function (url) {
      const img = new Image();
      img.onload = function () {
        const tx = new T.Texture(img); tx.encoding = T.sRGBEncoding; tx.needsUpdate = true;
        sky.material = new T.MeshBasicMaterial({ map: tx, side: T.BackSide, fog: false, depthWrite: false });
        sky.scale.x = -1;
      };
      img.src = url;
    };
    buildHome(world, aniso);
    return world;
  };

  // ---------- свой двор: гараж из бордового профлиста, кирпичный дом, ворота на улицу ----------
  function buildHome(world, aniso) {
    const H = W.HOME, add = (geo, mat, x, y, z, ry) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; world.add(m); return m; };
    const prof = (base, dark) => K.canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, 'rgba(0,0,0,0.28)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.32, 'rgba(0,0,0,0.05)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.0)'); gr.addColorStop(0.85, 'rgba(0,0,0,0.18)'); g.fillStyle = gr; g.fillRect(x, 0, 32, h); }
      for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(' + (dark ? '0,0,0' : '255,255,255') + ',0.04)'; g.fillRect(K.rnd() * w, K.rnd() * h, 1 + K.rnd() * 3, 1); }
    }, { repeat: [1, 1] });
    const profMat = (len, hgt, base) => { const t = prof(base, true); t.repeat.set(len / 1.15, 1); t.anisotropy = aniso; return new T.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.35, side: T.DoubleSide }); };
    const brickTex = K.canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#a89c90'; g.fillRect(0, 0, w, h);
      for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = (r % 2) * -16; x < w; x += 32) {
        const v = K.rnd(); g.fillStyle = 'rgb(' + (138 + v * 34 | 0) + ',' + (58 + v * 20 | 0) + ',' + (42 + v * 14 | 0) + ')'; g.fillRect(x + 1, y + 1, 30, 14);
      }
    });
    brickTex.wrapS = brickTex.wrapT = T.RepeatWrapping; brickTex.anisotropy = aniso;
    const brick = (u, v) => { const t = brickTex.clone(); t.needsUpdate = true; t.repeat.set(u / 1.0, v / 1.0); return new T.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
    const white = new T.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 });
    const glassM = new T.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.08, metalness: 0.4 });
    function windowAt(x, y, z, w, h, ry, panes) {
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; world.add(g);
      const fr = new T.Mesh(new T.BoxGeometry(w, h, 0.1), white); g.add(fr);
      const n = panes || 2;
      for (let i = 0; i < n; i++) { const p = new T.Mesh(new T.BoxGeometry(w / n - 0.1, h - 0.12, 0.02), glassM); p.position.set(-w / 2 + (i + 0.5) * (w / n), 0, 0.045); g.add(p); }
      const sill = new T.Mesh(new T.BoxGeometry(w + 0.1, 0.04, 0.2), white); sill.position.set(0, -h / 2 - 0.02, 0.08); g.add(sill);
      return g;
    }
    const W6 = H.z1 - H.z0, L = H.x1 - H.gx, zc = (H.z0 + H.z1) / 2, RH = 2.9;
    // floor: concrete with a rug in front of the car
    const conc = K.canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8e8a84'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { const v = 110 + K.rnd() * 60; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 5) + ',0.3)'; g.fillRect(K.rnd() * w, K.rnd() * h, 2, 2); } });
    conc.wrapS = conc.wrapT = T.RepeatWrapping; conc.repeat.set(4, 2);
    const fl = add(new T.PlaneGeometry(L + 3, W6), new T.MeshStandardMaterial({ map: conc, roughness: 0.95 }), H.gx + L / 2 - 1.5, 0.075, zc); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
    const rug = K.canvasTex(256, 384, (g, w, h) => {
      g.fillStyle = '#6b2a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9b48a'; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
      g.fillStyle = '#2f3b5a'; g.fillRect(30, 30, w - 60, h - 60);
      for (let i = 0; i < 9; i++) { g.strokeStyle = i % 2 ? '#c9b48a' : '#8c3a32'; g.lineWidth = 4; g.beginPath(); g.ellipse(w / 2, h / 2, 20 + i * 11, 30 + i * 16, 0, 0, 7); g.stroke(); }
    });
    const rg = add(new T.PlaneGeometry(2.2, 3.2), new T.MeshStandardMaterial({ map: rug, roughness: 1 }), H.x1 - 1.4, 0.09, zc); rg.rotation.x = -Math.PI / 2; rg.rotation.z = Math.PI / 2; rg.castShadow = false;
    // walls
    add(new T.BoxGeometry(L, RH, 0.06), profMat(L, RH, '#7b1f2b'), H.gx + L / 2, RH / 2, H.z1);                 // right side: profile sheet
    add(new T.BoxGeometry(L, RH, 0.25), brick(L, RH), H.gx + L / 2, RH / 2, H.z0 - 0.1);                      // left side: brick of the house
    windowAt(H.gx + L - 4.5, 1.55, H.z0 + 0.04, 1.6, 1.3, 0, 3);
    add(new T.BoxGeometry(0.3, RH + 3.2, W6 + 0.4), brick(W6, RH + 3), H.x1 + 0.15, (RH + 3.2) / 2, zc);       // the house wall in front of the car
    windowAt(H.x1 - 0.02, 1.55, zc - 1.3, 1.9, 1.4, -Math.PI / 2, 3);
    const door = windowAt(H.x1 - 0.02, 1.08, zc + 1.6, 0.9, 2.1, -Math.PI / 2, 1);
    // lamp over the door
    const lampM = new T.MeshBasicMaterial({ color: 0xfff4dc });
    add(new T.SphereGeometry(0.08, 12, 8), lampM, H.x1 - 0.12, 2.35, zc + 0.6).castShadow = false;
    const pl = new T.PointLight(0xffe6c0, 1.4, 11, 1.6); pl.position.set(H.x1 - 0.4, 2.3, zc + 0.6); world.add(pl); W.homeLamp = pl;
    // roof (profile sheet, seen from inside), white trim and a support beam
    const roofT = prof('#9a9da0', false); roofT.repeat.set(L / 1.15, 1); roofT.rotation = Math.PI / 2;
    const rf = add(new T.BoxGeometry(L + 0.6, 0.05, W6 + 0.6), new T.MeshStandardMaterial({ map: roofT, roughness: 0.5, metalness: 0.4 }), H.gx + L / 2, RH, zc);
    add(new T.BoxGeometry(0.12, 0.16, W6), white, H.gx + L / 2, RH - 0.1, zc);
    add(new T.CylinderGeometry(0.05, 0.05, RH, 10), white, H.gx + L * 0.55, RH / 2, H.z1 - 0.25);
    // front wall above the gate + gate leaves (swing out onto the street)
    add(new T.BoxGeometry(0.06, 0.5, W6), profMat(W6, 0.5, '#7b1f2b'), H.gx, RH - 0.25, zc);
    const leafMat = profMat(W6 / 2, 2.4, '#7b1f2b');
    W.gateLeaves = [];
    for (const s of [-1, 1]) {
      const hinge = new T.Group(); hinge.position.set(H.gx, 0, s < 0 ? H.z0 : H.z1); world.add(hinge);
      const leaf = new T.Mesh(new T.BoxGeometry(0.05, 2.35, W6 / 2 - 0.03), leafMat); leaf.position.set(0, 1.22, -s * (W6 / 4)); leaf.castShadow = true; hinge.add(leaf);
      const fr = new T.Mesh(new T.BoxGeometry(0.07, 2.35, 0.06), new T.MeshStandardMaterial({ color: 0x3a1218, roughness: 0.6 })); fr.position.set(0, 1.22, -s * (W6 / 2 - 0.05)); hinge.add(fr);
      W.gateLeaves.push({ g: hinge, s: s });
    }
    // outside: the garage front with white windows, the brick house with a gable roof behind it
    for (const s of [-1, 1]) add(new T.BoxGeometry(0.06, RH, 3.5), profMat(3.5, RH, '#7b1f2b'), H.gx, RH / 2, s < 0 ? H.z0 - 1.75 : H.z1 + 1.75);
    windowAt(H.gx - 0.05, 2.0, H.z1 + 1.75, 1.4, 0.7, -Math.PI / 2, 2);
    windowAt(H.gx - 0.05, 2.0, H.z0 - 1.75, 1.4, 0.7, -Math.PI / 2, 2);
    add(new T.BoxGeometry(L + 0.4, 0.06, 3.6), new T.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.6, metalness: 0.3 }), H.gx + L / 2, RH, H.z0 - 1.8);
    add(new T.BoxGeometry(L + 0.4, 0.06, 3.6), new T.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.6, metalness: 0.3 }), H.gx + L / 2, RH, H.z1 + 1.8);
    const hx0 = H.x1 + 0.3, hw = 9, hd = 12, hh = 6;
    add(new T.BoxGeometry(hw, hh, hd), brick(hw * 1.5, hh), hx0 + hw / 2, hh / 2, zc);
    const gab = new T.Shape(); gab.moveTo(-hd / 2, 0); gab.lineTo(hd / 2, 0); gab.lineTo(0, 2.6); gab.lineTo(-hd / 2, 0);
    for (const x of [hx0 + 0.02, hx0 + hw - 0.02]) { const m = add(new T.ShapeGeometry(gab), brick(hd, 2.6), x, hh, zc, Math.PI / 2); m.material.side = T.DoubleSide; }
    const slope = Math.atan2(2.6, hd / 2), rl = Math.hypot(2.6, hd / 2) + 0.4;
    for (const s of [-1, 1]) { const r = add(new T.BoxGeometry(hw + 0.6, 0.1, rl), new T.MeshStandardMaterial({ color: 0xeef1f4, roughness: 0.8 }), hx0 + hw / 2, hh + 1.3, zc + s * (hd / 4)); r.rotation.x = s * slope; }
    windowAt(hx0 - 0.03, hh + 0.9, zc, 1.3, 1.1, -Math.PI / 2, 2);
    // street fence of profile sheet beside the gate
    for (const seg of [[88, H.z0 - 3.5], [H.z1 + 3.5, 116]]) { const len = seg[1] - seg[0]; add(new T.BoxGeometry(0.06, 2.0, len), profMat(len, 2, '#6d1b26'), H.gx, 1.0, (seg[0] + seg[1]) / 2); }
    // things inside: a moped, a pink plastic chair, a small table, firewood
    const mp = new T.Group(); mp.position.set(H.x1 - 1.1, 0, zc + 2.1); mp.rotation.y = 0.2; world.add(mp);
    const blk = new T.MeshStandardMaterial({ color: 0x15161a, roughness: 0.5 }), seatM = new T.MeshStandardMaterial({ color: 0xb98a5a, roughness: 0.7 });
    for (const x of [-0.55, 0.55]) { const wl = new T.Mesh(new T.TorusGeometry(0.22, 0.07, 10, 20), blk); wl.position.set(x, 0.29, 0); mp.add(wl); }
    const bd = new T.Mesh(K.sbox(1.1, 0.35, 0.36, 0.12, 4), new T.MeshStandardMaterial({ color: 0x1d2a44, roughness: 0.35, metalness: 0.3 })); bd.position.set(0, 0.55, 0); mp.add(bd);
    const st = new T.Mesh(K.sbox(0.6, 0.12, 0.34, 0.06, 4), seatM); st.position.set(-0.15, 0.8, 0); mp.add(st);
    const bk = new T.Mesh(K.sbox(0.12, 0.35, 0.36, 0.05, 3), seatM); bk.position.set(-0.48, 0.98, 0); mp.add(bk);
    const fk = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.8, 8), blk); fk.position.set(0.5, 0.75, 0); fk.rotation.z = 0.35; mp.add(fk);
    const hb = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.62, 8), blk); hb.position.set(0.38, 1.12, 0); hb.rotation.x = Math.PI / 2; mp.add(hb);
    const ch = new T.Group(); ch.position.set(H.x1 - 0.7, 0, zc + 0.6); ch.rotation.y = -0.4; world.add(ch);
    const pink = new T.MeshStandardMaterial({ color: 0xe8588a, roughness: 0.45 });
    const cs = new T.Mesh(K.sbox(0.45, 0.04, 0.45, 0.02, 2), pink); cs.position.y = 0.45; ch.add(cs);
    const cb = new T.Mesh(K.sbox(0.04, 0.45, 0.45, 0.02, 2), pink); cb.position.set(0.22, 0.7, 0); ch.add(cb);
    for (const a of [[-0.2, -0.2], [-0.2, 0.2], [0.2, -0.2], [0.2, 0.2]]) { const l = new T.Mesh(new T.CylinderGeometry(0.02, 0.025, 0.45, 6), pink); l.position.set(a[0], 0.22, a[1]); ch.add(l); }
    const tb = add(new T.CylinderGeometry(0.35, 0.35, 0.04, 20), new T.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.6 }), H.x1 - 3.2, 0.72, H.z0 + 0.5);
    add(new T.CylinderGeometry(0.04, 0.06, 0.7, 8), tb.material, H.x1 - 3.2, 0.36, H.z0 + 0.5);
    const wood = new T.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.9 });
    for (let i = 0; i < 18; i++) { const lg = add(new T.CylinderGeometry(0.07, 0.07, 0.45, 7), wood, H.gx + 1.2 + (i % 6) * 0.16, 0.08 + Math.floor(i / 6) * 0.14, H.z1 - 0.35); lg.rotation.x = Math.PI / 2; }
  }
  W.update = function (dt) {
    if (W.smokeUpdate) W.smokeUpdate(dt);
    const g = W.gate; g.k += Math.sign(g.target - g.k) * Math.min(Math.abs(g.target - g.k), dt / 3.2);
    const e = g.k * g.k * (3 - 2 * g.k);
    if (W.gateLeaves) for (const l of W.gateLeaves) l.g.rotation.y = l.s * e * 1.75;
  };
})();
