// «Ночная смена» — логика: ночь до 6 утра, энергия, двери, свет, камеры и повадки десяти аниматроников.
'use strict';
(() => {
  const VERSION = '0.4';
  const $ = (id) => document.getElementById(id);
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  $('ver').textContent = 'версия ' + VERSION + ' · тест';

  // ---------------- рендер и мир ----------------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: /[?&]shot/.test(location.search) });
  let quality = 1;
  try { const q = localStorage.getItem('smena_q'); if (q !== null) quality = +q; else if (/Android|iPhone|iPad/i.test(navigator.userAgent)) quality = 1; } catch (e) {}
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  $('game').appendChild(renderer.domElement);
  POST.init(renderer);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010102);
  scene.fog = new THREE.FogExp2(0x020203, 0.035);
  const M = MIR.build(scene, renderer);
  const eye = M.eye;
  function resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(window.devicePixelRatio || 1, quality ? 1.5 : 1);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    POST.setSize(w * pr, h * pr, quality);
    eye.aspect = w / h; eye.updateProjectionMatrix();
    M.cams.forEach(c => { c.cam.aspect = w / h; c.cam.updateProjectionMatrix(); });
  }
  addEventListener('resize', resize); resize();
  function setQuality(q) {
    quality = q; try { localStorage.setItem('smena_q', q); } catch (e) {}
    renderer.shadowMap.enabled = !!q;
    scene.traverse(o => { if (o.isMesh && o.material) o.material.needsUpdate = true; });
    resize();
  }
  // свет офиса: k = 1 — обычный, 0 — выключен
  function officeLight(k) {
    M.lamp.intensity = 2.8 * k; M.fill.intensity = 0.75 * k; M.mon.intensity = 0.5 * Math.min(1, k);
    M.bulbM.emissiveIntensity = 4 * k; M.lampCone.visible = false; M.motes.material.opacity = 0.4 * Math.min(1, k);
  }
  const shadowOn = (l) => { if (quality) l.shadow.needsUpdate = true; };

  // ---------------- аниматроники ----------------
  const DEF = {
    bear:    { name: 'Мистер Сбой', who: 'медведь с дёргающейся головой', start: 'stage', iv: 5.0, back: 'hall', col: '#c08a4a',
      route: { stage: ['hall'], hall: ['whall', 'ehall'], whall: ['wcorner'], wcorner: ['ldoor'], ehall: ['ecorner'], ecorner: ['rdoor'] },
      text: 'Голова всё время дёргается. Иногда замирает в углу или у двери и заводит искажённую колыбельную — пока она играет, чужих шагов почти не слышно.',
      hint: 'Когда играет колыбельная, шагов не слышно — чаще проверяй двери светом.' },
    fox:     { name: 'Лиса-Пиратка', who: 'лиса в треуголке, крюк вместо кисти', start: 'cove', iv: 6.5, back: 'cove', col: '#e0703a',
      route: { cove: ['whall'], whall: ['wcorner'], wcorner: ['ldoor'] },
      text: 'Не бегает — медленно идёт по левому коридору, волоча цепь. Выдают звон металла и скрип деревянной ноги слева.',
      hint: 'Слушай звон цепи и скрип ноги слева — и закрывай левую дверь.' },
    janitor: { name: 'Сова-Уборщица', who: 'сова в фартуке, с метёлкой', start: 'storage', iv: 6.0, back: 'storage', col: '#b8a68a',
      route: { storage: ['ventA'], ventA: ['ventB'], ventB: ['vent'] },
      text: 'Ползёт по вентиляции. Когда двигается, выдувает пыль в камеру — экран белеет, и в эту секунду кто-то другой успевает подойти ближе.',
      hint: 'Следи за камерой «Вентиляция» и вовремя закрывай заслонку (S).' },
    raccoon: { name: 'Клоун-Балансёр', who: 'енот на ходулях', start: 'stage', iv: 5.5, back: 'hall', col: '#c27bff',
      route: { stage: ['hall'], hall: ['ehall'], ehall: ['ecorner'], ecorner: ['rdoor'] },
      text: 'Ходит очень высоко — в камерах и у двери видно в основном ходули. Если смотреть на него в камеру 3 секунды, он помашет рукой и задержится.',
      hint: 'У правой двери при свете видны только ходули. Посмотри на него в камеру подольше — помашет и постоит.' },
    sheep:   { name: 'Бабушка-Вязальщица', who: 'овечка со спицами', start: 'stage', iv: 6.0, back: 'hall', col: '#bfff9a',
      route: { stage: ['hall'], hall: ['whall', 'ehall'], whall: ['wcorner'], wcorner: ['ldoor'], ehall: ['ecorner'], ecorner: ['rdoor'] },
      text: 'Пока она в коридоре, кнопки дверей залипают — иногда надо нажать дважды. Где прошла, там оставляет клубочки пряжи.',
      hint: 'Если кнопка залипла — жми ещё раз сразу. Клубки на камерах показывают, где она была.' },
    peacock: { name: 'Дирижёр-Скрипач', who: 'павлин со скрипкой', start: 'stage', iv: 6.0, back: 'hall', col: '#5aa8ff',
      route: { stage: ['hall'], hall: ['whall'], whall: ['wcorner'], wcorner: ['ldoor'] },
      text: 'Идёт к левой двери под тихую фальшивую скрипку. Пока музыка играет, свет мигает в такт и быстро садится.',
      hint: 'Услышал скрипку слева — закрой левую дверь заранее, светом там не проверишь.' },
    postman: { name: 'Почтальон Филин', who: 'филин с сумкой через плечо', start: 'mail', iv: 5.5, back: 'mail', col: '#ff9a3a',
      route: { mail: ['hall'], hall: ['wcorner', 'ecorner'], wcorner: ['ldoor'], ecorner: ['rdoor'] },
      text: 'Стучит в закрытую дверь и подсовывает письма. Откроешь — за дверью никого, а остальные уже подошли ближе. Если дверь открыта — зайдёт сам.',
      hint: 'После стука не открывай дверь, пока не пройдёт секунд десять.' },
    hippo:   { name: 'Садовник-Бегемот', who: 'бегемот в соломенной шляпе с ножницами', start: 'stage', iv: 6.5, back: 'hall', col: '#a6ff5a',
      route: { stage: ['hall'], hall: ['whall', 'ehall'], whall: ['wcorner'], wcorner: ['ldoor'], ehall: ['ecorner'], ecorner: ['rdoor'] },
      text: 'Перекусывает провода в коридоре: лампы гаснут, в темноте начинают двигаться тени. Свет можно починить на планшете с камерами.',
      hint: 'Тени в тёмном коридоре — обман. Чини свет кнопкой на планшете.' },
    monkey:  { name: 'Акробат-Обезьянка', who: 'обезьянка-акробат', start: 'back', iv: 5.5, back: 'back', col: '#ffe14a',
      route: { back: ['pipes'], pipes: ['above'], above: ['window'] },
      text: 'Прыгает по трубам над потолком — слышны глухие удары сверху. Потом висит вниз головой за окном и стучит по стеклу.',
      hint: 'Удары сверху — скоро окно. Включи свет в окне (W) и держи, пока она не убежит.' },
    shadow:  { name: 'Теневой Жонглёр', who: 'полупрозрачная обезьяна', start: null, iv: 8.0, back: null, col: '#b9a8ff',
      route: {},
      text: 'Появляется прямо в офисе, но виден только краем глаза или в отражении в окне. Если не щёлкнуть по нему, украдёт камеры, левую дверь или левый свет на полминуты.',
      hint: 'Заметил краем глаза или в окне — щёлкни по нему.' },
  };
  const IDS = MODELI.IDS;
  const NIGHTS = [
    null,
    [2, 2, 0, 2, 0, 0, 0, 0, 0, 0],
    [3, 3, 3, 3, 3, 2, 3, 0, 0, 0],
    [4, 4, 4, 4, 4, 4, 4, 4, 4, 0],
    [6, 5, 6, 5, 6, 5, 6, 6, 6, 5],
    [8, 7, 8, 7, 8, 8, 8, 8, 8, 8],
    [12, 11, 12, 11, 12, 12, 12, 12, 12, 12],
  ];
  const NOTES = [null,
    `Привет, новенький! Я работал тут сторожем до тебя.\n\nВсё просто: сиди в офисе до <b>6:00</b>. Двери (Q и E), свет у дверей (A и D) и камеры едят электричество — береги его.\n\n<b>Мистер Сбой</b> — мишка с дёргающейся головой. Если заиграла колыбельная — он рядом, и шагов других почти не слышно.\n<b>Лиса-Пиратка</b> ходит медленно, но упорно. Звенит цепь и скрипит нога — значит, идёт к левой двери.\n<b>Клоун-Балансёр</b>, енот на ходулях, ходит справа. У двери видно только ходули. Посмотри на него в камеру подольше — он помашет и постоит.\n\nУдачи. Это всего лишь первая ночь.`,
    `Ты справился! Сегодня проснутся ещё четверо.\n\n<b>Сова-Уборщица</b> ползёт по вентиляции. Когда она пылит в камеру, экран белеет — кто-то в это время шагает ближе. Как увидишь её близко — закрой заслонку (S).\n<b>Бабушка-Вязальщица</b>: пока она в коридоре, кнопки дверей залипают. Жми ещё раз.\n<b>Почтальон Филин</b> стучит в закрытую дверь. <b>Не открывай на стук!</b>\n<b>Дирижёр-Скрипач</b>: скрипка слева — свет мигает и садится. Закрывай левую дверь сразу.`,
    `Третья ночь. Ещё двое.\n\n<b>Садовник-Бегемот</b> режет провода — коридор темнеет, и тени там начинают ходить сами. Не верь теням. Почини свет кнопкой на планшете.\n<b>Акробат-Обезьянка</b> скачет по трубам над потолком. Слышишь удары сверху — смотри на окно. Когда повиснет за стеклом, свети в окно (W), пока не убежит.`,
    `Четвёртая ночь. Тут есть кое-кто, кого почти никто не видел.\n\n<b>Теневой Жонглёр</b>. Он приходит прямо в офис. Посмотришь прямо — пусто. Заметить можно только краем глаза, сбоку экрана, или в отражении в окне. Щёлкни по нему — исчезнет. Не успеешь — утащит камеры, левую дверь или левый свет на полминуты.`,
    `Пятая ночь. Сегодня проснутся все десять.\n\nЕсли ты это читаешь — значит, ты лучше меня. Я на пятой не досидел.\n\nСлушай. Смотри. Береги свет.`,
    `Шестая ночь. Кто-то оставил записку: «Они злее, чем раньше».`,
    `Своя ночь. Ты сам выбрал, кто сегодня злой.`,
  ];

  const CH = IDS.map(id => {
    const m = MODELI.make(id);
    scene.add(m.g);
    const bb = new THREE.Box3().setFromObject(m.g);
    return { id, d: DEF[id], m, node: DEF[id].start, ai: 0, timer: R(0, 3), st: {}, atT: 0, openT: 0, waitT: 8, h: bb.max.y - bb.min.y };
  });
  const C = Object.fromEntries(CH.map(c => [c.id, c]));
  // отражение Жонглёра в окне и невидимая «мишень» для щелчка
  const shRefl = MODELI.make('shadow'); scene.add(shRefl.g); shRefl.setOpacity(0);
  shRefl.trans.emissive.setHex(0x6a4ab0); shRefl.trans.emissiveIntensity = 1.0;
  const shHit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
  scene.add(shHit);

  // ---------------- состояние ----------------
  let G = null;
  let save = { best: 1 };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem('smena_save') || '{}')); } catch (e) {}
  const store = () => { try { localStorage.setItem('smena_save', JSON.stringify(save)); } catch (e) {} };
  let customAI = IDS.map(() => 5);

  function newNight(n, ai) {
    G = {
      night: n, t: 0, power: 100, state: 'play',
      door: { L: false, R: false, V: false }, light: { L: false, R: false, W: false },
      cams: false, cam: 1, yaw: 0, yawV: 0,
      stolen: null, wires: { L: false, R: false }, repair: null,
      inside: null, scareBy: null, dust: 0, glitch: 0, music: false, lull: null, lullT: 0,
      out: null, hourShown: 0, shadow: { on: false, t: 0, cd: 20, spot: 0 },
      knock: null, lightOnT: 0, thumpT: 2, foxT: 0, kT: 0, winT: 0,
    };
    const lv = ai || NIGHTS[Math.min(n, 6)];
    CH.forEach((c, i) => {
      c.ai = lv[i]; c.base = lv[i]; c.node = c.d.start; c.timer = R(0, c.d.iv); c.st = {}; c.atT = 0; c.openT = 0;
      c.stall = 0; c.watchT = 0; c.inside = false; c.lure = null; c.scareT = 0;
    });
    Object.values(M.yarn).forEach(y => y.visible = false);
    M.letters.L.concat(M.letters.R).forEach(l => l.visible = false);
    M.doorL.position.y = M.doorR.position.y = 3.6; M.flap.position.y = 1.35;
    setWires('L', false); setWires('R', false);
    if (ZV.ok()) { ZV.fan(true); ZV.mask(false); ZV.hush(false); }
    officeLight(1); M.screens.forEach(s => s.emissiveIntensity = 1.3);
    M.amb.intensity = 0.16;
    shRefl.setOpacity(0); C.shadow.m.setOpacity(0);
  }

  // ---------------- интерфейс: кнопки ----------------
  const btn = { doorL: $('bDoorL'), doorR: $('bDoorR'), lightL: $('bLightL'), lightR: $('bLightR'), lightW: $('bLightW'), vent: $('bVent') };
  let toastT = 0;
  function toast(s, sec = 2.6) { const t = $('toast'); t.textContent = s; t.classList.add('on'); toastT = sec; }
  const stolen = (w) => G && G.stolen && G.stolen.what === w;

  function sticky() {
    const s = C.sheep;
    return s.ai > 0 && ['whall', 'wcorner', 'ehall', 'ecorner', 'ldoor', 'rdoor'].includes(s.node);
  }
  function act(a) {
    if (!G || G.state !== 'play') return;
    ZV.init();
    if (G.out) { ZV.deny(); return; }
    const side = a.slice(-1);
    if (a.startsWith('door') || a === 'vent') {
      const k = a === 'vent' ? 'V' : side;
      if (a === 'doorL' && stolen('doorL')) { ZV.deny(); toast('Левую дверь украл Теневой Жонглёр!'); return; }
      if (G.inside && G.inside.side === k) { ZV.deny(); return; }
      if (a !== 'vent' && sticky() && Math.random() < 0.5) { ZV.deny(); toast('Кнопка залипла! Жми ещё раз'); return; }
      const was = G.door[k];
      G.door[k] = !was;
      ZV.door(k === 'L' ? -0.8 : k === 'R' ? 0.8 : 0.5, G.door[k]);
      if (was && G.knock && G.knock.side === k) lureSprung();
    } else if (a.startsWith('light')) {
      if (a === 'lightL' && stolen('lightL')) { ZV.deny(); toast('Левый свет украл Теневой Жонглёр!'); return; }
      if (G.cams) return;
      const on = !G.light[side];
      G.light.L = G.light.R = G.light.W = false;
      G.light[side] = on; G.lightOnT = 0;
      ZV.click();
      if (on && G.music) toast('Скрипка играет — свет мигает и садится!', 2);
    }
    refreshButtons();
  }
  function refreshButtons() {
    if (!G) return;
    btn.doorL.classList.toggle('on', G.door.L); btn.doorR.classList.toggle('on', G.door.R); btn.vent.classList.toggle('on', G.door.V);
    btn.lightL.classList.toggle('on', G.light.L); btn.lightR.classList.toggle('on', G.light.R); btn.lightW.classList.toggle('on', G.light.W);
    btn.doorL.classList.toggle('stolen', stolen('doorL')); btn.lightL.classList.toggle('stolen', stolen('lightL'));
    $('camBar').classList.toggle('stolen', stolen('cams'));
    $('camBar').firstChild.textContent = stolen('cams') ? '✕ КАМЕРЫ УКРАДЕНЫ ✕ ' : '▲ КАМЕРЫ ▲ ';
    M.buttons.forEach(b => {
      const a = b.userData.action;
      const on = a === 'doorL' ? G.door.L : a === 'doorR' ? G.door.R : a === 'vent' ? G.door.V : a === 'lightL' ? G.light.L : a === 'lightR' ? G.light.R : G.light.W;
      b.material.emissiveIntensity = on ? 2.6 : 0.12;
    });
  }
  Object.entries(btn).forEach(([a, el]) => el.addEventListener('pointerdown', (e) => { e.stopPropagation(); act(a); }));

  // ---------------- камеры ----------------
  function toggleCams(force) {
    if (!G || G.state !== 'play' || G.out) return;
    ZV.init();
    const want = force !== undefined ? force : !G.cams;
    if (want && stolen('cams')) { ZV.deny(); toast('Камеры украл Теневой Жонглёр!'); return; }
    if (want === G.cams) return;
    G.cams = want;
    if (want) { G.light.L = G.light.R = G.light.W = false; refreshButtons(); }
    ZV.camOpen(want);
    $('camUI').hidden = !want;
    ['sideL', 'sideR', 'mid'].forEach(id => $(id).hidden = want);
    G.glitch = 0.25;
    // кто-то уже зашёл, пока ты смотрел в планшет
    if (!want && G.inside) scare(G.inside.c);
    // кто у открытой двери — заходит, когда поднимаешь планшет
    if (want) CH.forEach(c => { if (threatSide(c) && !G.door[threatSide(c)] && c.atT > 2.5 && !c.st.frozen) enter(c, 'cams'); });
    buildMap();
  }
  $('camBar').addEventListener('pointerdown', (e) => { e.stopPropagation(); toggleCams(); });
  $('camBar').addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && G && !G.barLock) { toggleCams(); G.barLock = true; } });
  $('camBar').addEventListener('pointerleave', () => { if (G) G.barLock = false; });
  function setCam(id) {
    if (!G || !G.cams) return;
    if (G.cam !== id) { G.cam = id; G.glitch = 0.3; ZV.camSwitch(); }
    buildMap();
  }
  // карта: координаты в процентах
  const MAP = [
    { r: [30, 2, 40, 12] }, { r: [15, 14, 70, 26] }, { r: [1, 20, 14, 14] }, { r: [85, 20, 14, 14] },
    { r: [4, 44, 18, 14] }, { r: [24, 40, 10, 46] }, { r: [66, 40, 10, 46] }, { r: [34, 78, 32, 18] },
  ];
  const CAMPOS = { 1: [50, 8], 2: [64, 27], 3: [8, 27], 4: [92, 27], 5: [13, 51], 6: [29, 46], 7: [29, 70], 8: [71, 46], 9: [71, 70], 10: [50, 60], 11: [50, 70], 12: [50, 1.5] };
  let mapBuilt = false;
  function buildMap() {
    const map = $('map');
    if (!mapBuilt) {
      MAP.forEach(m => { const d = document.createElement('div'); d.className = 'rm'; Object.assign(d.style, { left: m.r[0] + '%', top: m.r[1] + '%', width: m.r[2] + '%', height: m.r[3] + '%' }); map.appendChild(d); });
      const you = document.createElement('div'); you.className = 'you'; you.textContent = 'ТЫ'; you.style.left = '50%'; you.style.top = '87%'; map.appendChild(you);
      M.cams.forEach(c => {
        const b = document.createElement('button'); b.textContent = 'К' + c.id; b.title = c.name; b.dataset.id = c.id;
        b.style.left = CAMPOS[c.id][0] + '%'; b.style.top = CAMPOS[c.id][1] + '%';
        b.addEventListener('pointerdown', (e) => { e.stopPropagation(); setCam(c.id); });
        map.appendChild(b);
      });
      mapBuilt = true;
    }
    map.querySelectorAll('button').forEach(b => {
      b.classList.toggle('on', +b.dataset.id === G.cam);
      const c = M.cams[b.dataset.id - 1];
      b.classList.toggle('dark', !!(c.side && G.wires[c.side]));
    });
    const cam = M.cams[G.cam - 1];
    $('camName').innerHTML = `<span class="rec">● REC</span> &nbsp;К${cam.id} · ${cam.name}`;
    const rp = $('repair'); rp.innerHTML = '';
    ['L', 'R'].forEach(s => {
      if (!G.wires[s]) return;
      const b = document.createElement('button');
      const busy = G.repair && G.repair.side === s;
      b.textContent = busy ? `Чиню ${s === 'L' ? 'левый' : 'правый'} свет… ${Math.ceil(G.repair.t)}` : `Починить ${s === 'L' ? 'левый' : 'правый'} коридор`;
      b.disabled = !!G.repair;
      b.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (!G.repair) { G.repair = { side: s, t: 8 }; G.power -= 2; ZV.click(); buildMap(); } });
      rp.appendChild(b);
    });
  }

  // ---------------- движение аниматроников ----------------
  const LEFT = ['whall', 'wcorner', 'ldoor'], RIGHT = ['ehall', 'ecorner', 'rdoor'];
  const sideOf = (node) => LEFT.includes(node) ? 'L' : RIGHT.includes(node) ? 'R' : null;
  const panOf = (node) => ({ whall: -0.5, wcorner: -0.75, ldoor: -0.95, ehall: 0.5, ecorner: 0.75, rdoor: 0.95, ventA: 0.2, ventB: 0.35, vent: 0.5 })[node] || 0;
  const volOf = (node) => ({ hall: 0.12, whall: 0.35, ehall: 0.35, wcorner: 0.6, ecorner: 0.6, ldoor: 1, rdoor: 1, ventA: 0.3, ventB: 0.6, vent: 1, pipes: 0.3, above: 0.9 })[node] || 0;
  function threatSide(c) { return c.node === 'ldoor' ? 'L' : c.node === 'rdoor' ? 'R' : c.node === 'vent' ? 'V' : null; }
  function camSees(node) { return G.cams && M.cams[G.cam - 1].sees.includes(node); }

  function moveTo(c, to) {
    const from = c.node;
    if (from === to) return;
    if (camSees(from) || camSees(to)) G.glitch = Math.max(G.glitch, 0.6);
    c.node = to; c.atT = 0; c.openT = 0; c.scareT = 0; c.waitT = R(6, 11);
    // Бабушка оставляет клубочек там, откуда ушла
    if (c.id === 'sheep' && M.yarn[from]) M.yarn[from].visible = true;
    cueSound(c, to);
    if (c.id === 'janitor' && G.cams && from !== to) dustBlow();
    if (c.id === 'hippo' && sideOf(to) && to !== 'ldoor' && to !== 'rdoor' && !G.wires[sideOf(to)] && Math.random() < 0.5) {
      setWires(sideOf(to), true); ZV.snip(panOf(to), 0.9);
      if (G.cams) buildMap();
    }
    if (c.id === 'bear' && ['wcorner', 'ecorner', 'ldoor', 'rdoor'].includes(to) && Math.random() < 0.45) startLullaby(c);
    if (c.id === 'postman' && (to === 'wcorner' || to === 'ecorner')) c.lure = null;
  }
  function cueSound(c, node) {
    const v = volOf(node), p = panOf(node);
    if (v <= 0) return;
    switch (c.id) {
      case 'fox': ZV.chain(p, v); setTimeout(() => ZV.creak(p, v), 500); break;
      case 'raccoon': ZV.stilt(p, v); break;
      case 'sheep': ZV.steps(p, v * 0.7, 3, 0.4); setTimeout(() => ZV.needles(p, v), 900); break;
      case 'janitor': ZV.vent(p, v); break;
      case 'hippo': ZV.steps(p, v, 3, 0.55, 1.6); break;
      case 'monkey': ZV.thump(v * 0.8); break;
      case 'peacock': ZV.steps(p, v * 0.5, 2, 0.5); break;
      default: ZV.steps(p, v, 3, 0.45);
    }
  }
  function opportunity(c) {
    if (c.ai <= 0 || c.id === 'shadow') return;
    if (c.stall > 0 || c.st.frozen || c.inside) return;
    if (threatSide(c) || c.node === 'window') return;
    if (Math.random() * 20 >= c.ai) return;
    advance(c);
  }
  function advance(c) {
    if (threatSide(c) || c.node === 'window' || c.inside || c.id === 'shadow') return false;
    // Филин в углу: если дверь закрыта — стучит и ждёт, что откроешь
    if (c.id === 'postman' && (c.node === 'wcorner' || c.node === 'ecorner')) {
      const s = c.node === 'wcorner' ? 'L' : 'R';
      if (G.door[s]) { if (!G.knock) startKnock(c, s); return false; }
    }
    const opts = c.d.route[c.node];
    if (!opts) return false;
    if (c.node === 'hall' && Math.random() < 0.12 && c.d.start !== 'cove') { moveTo(c, c.d.start); return true; }
    moveTo(c, pick(opts));
    return true;
  }
  function retreat(c) {
    const s = threatSide(c);
    moveTo(c, c.d.back);
    ZV.steps(s === 'L' ? -0.9 : s === 'R' ? 0.9 : 0.4, 0.5, 3, 0.4);
  }
  // ---- особые умения ----
  function dustBlow() {
    G.dust = 1.2; ZV.dust();
    const pool = CH.filter(o => o.ai > 0 && o.id !== 'janitor' && o.id !== 'shadow' && !threatSide(o) && o.node !== 'window' && o.d.route[o.node]);
    if (pool.length) advance(pick(pool));
  }
  function startLullaby(c) {
    if (G.lull) return;
    const p = panOf(c.node);
    G.lull = ZV.lullaby(p, 0.9); G.lullT = R(10, 15); c.st.frozen = true; ZV.mask(true);
  }
  function stopLullaby() {
    if (G.lull) G.lull.stop(); G.lull = null; C.bear.st.frozen = false; ZV.mask(false);
  }
  function startKnock(c, s) {
    G.knock = { c, side: s, t: 9 };
    ZV.knock(s === 'L' ? -0.95 : 0.95, 1); ZV.paper(s === 'L' ? -0.9 : 0.9, 0.9);
    const L = M.letters[s].find(l => !l.visible); if (L) L.visible = true;
    toast('Тук-тук-тук… ' + (s === 'L' ? 'в левую' : 'в правую') + ' дверь', 2.2);
  }
  function lureSprung() {
    const c = G.knock.c; G.knock = null;
    toast('За дверью никого… а остальные подошли ближе!', 3);
    ZV.whoosh(0, 0.6);
    CH.forEach(o => { if (o !== c && o.ai > 0) advance(o); });
    moveTo(c, 'mail');
  }
  function setWires(s, cut) {
    G && (G.wires[s] = cut);
    M.hallLamps[s].forEach(l => l.emissiveIntensity = cut ? 0 : 2.2);
    if (!cut) M.fakeShadows[s].forEach(f => f.visible = false);
  }
  function enter(c, why) {
    if (c.inside || G.inside) return;
    c.inside = true; G.inside = { c, side: threatSide(c), t: 0, why };
  }
  function shadowSteal() {
    const what = pick(['cams', 'doorL', 'lightL']);
    G.stolen = { what, t: 30 };
    ZV.whoosh(-0.3, 0.8); ZV.juggle(0, 1);
    const names = { cams: 'камеры', doorL: 'левую дверь', lightL: 'левый свет' };
    toast('Теневой Жонглёр утащил ' + names[what] + ' на 30 секунд!', 3.5);
    if (what === 'cams' && G.cams) toggleCams(false);
    if (what === 'doorL' && G.door.L) { G.door.L = false; ZV.door(-0.8, false); }
    if (what === 'lightL') G.light.L = false;
    refreshButtons();
  }

  // ---------------- скример, победа, отключение ----------------
  let scareModel = null, scareT = 0;
  function scare(c) {
    if (G.state !== 'play') return;
    G.state = 'scare'; G.scareBy = c; scareT = 0; scareModel = c;
    if (G.cams) { G.cams = false; $('camUI').hidden = true; }
    stopLullaby(); if (G.violin) { G.violin.stop(); G.violin = null; }
    ZV.hush(true); ZV.scream(); ZV.buzz('l', false); ZV.buzz('r', false); ZV.buzz('w', false);
    c.m.setGlow(2.6); c.st = { hang: c.id === 'monkey', snip: true, playing: true, knock: true, scare: true };
    $('hud').hidden = true;
  }
  function gameOver() {
    G.state = 'over'; M.camLight.intensity = 0; if (G.scareBy) G.scareBy.st = {};
    const c = G.scareBy;
    $('overWho').innerHTML = c ? `Тебя поймал <b style="color:${c.d.col}">${c.d.name}</b>` : 'Энергия закончилась…';
    $('overHint').textContent = c ? 'Совет: ' + c.d.hint : '';
    show('overS');
  }
  function win() {
    G.state = 'win'; stopLullaby(); if (G.violin) { G.violin.stop(); G.violin = null; }
    ZV.hush(true); ZV.chime();
    if (G.night < 7) save.best = Math.max(save.best, Math.min(6, G.night + 1)); store();
    $('hud').hidden = true; $('camUI').hidden = true;
    show('winS');
    $('bigclock').textContent = '5:59';
    setTimeout(() => { $('bigclock').textContent = '6:00'; }, 1400);
    $('winText').textContent = G.night === 5 ? 'Ты пережил все пять ночей! Открыта шестая — для самых смелых.' : G.night >= 6 ? 'Невероятно. Ты настоящий ночной сторож.' : `Ночь ${G.night} пройдена!`;
    $('bNext').hidden = G.night >= 6;
  }
  function powerOut() {
    G.out = { t: 0, phase: 0, next: R(5, 9) };
    G.power = 0; ZV.powerDown(); ZV.fan(false);
    if (G.cams) { G.cams = false; $('camUI').hidden = true; }
    ['L', 'R', 'V'].forEach(k => { if (G.door[k]) ZV.door(k === 'L' ? -0.8 : k === 'R' ? 0.8 : 0.5, false); G.door[k] = false; });
    G.light.L = G.light.R = G.light.W = false;
    officeLight(0); M.screens.forEach(s => s.emissiveIntensity = 0); M.amb.intensity = 0.05;
    stopLullaby(); if (G.violin) { G.violin.stop(); G.violin = null; }
    refreshButtons();
  }

  // ---------------- главный шаг логики ----------------
  function logic(dt) {
    if (G.state === 'scare') { scareT += dt; if (scareT > 1.5) gameOver(); return; }
    if (G.state !== 'play') return;
    G.t += dt;
    if (G.t >= 360) { win(); return; }
    const hour = Math.floor(G.t / 60);
    if (hour !== G.hourShown) {
      G.hourShown = hour;
      if (hour >= 2 && hour <= 4) CH.forEach(c => { if (c.base > 0) c.ai = Math.min(20, c.ai + 1); });
    }

    // ---- без света ----
    if (G.out) {
      const o = G.out; o.t += dt;
      if (o.phase === 0 && o.t > o.next) {
        o.phase = 1; o.t = 0; o.next = R(8, 16);
        const b = C.bear; b.node = 'ldoor'; b.st.frozen = true; b.m.setGlow(7);
        G.lull = ZV.lullaby(-0.9, 1);
      } else if (o.phase === 1 && o.t > o.next) {
        o.phase = 2; o.t = 0; if (G.lull) G.lull.stop(); G.lull = null;
      } else if (o.phase === 2 && o.t > R(1.5, 2.5)) {
        scare(C.bear);
      }
      return;
    }

    // ---- энергия ----
    const music = G.music;
    let use = 0;
    if (G.door.L) use++; if (G.door.R) use++; if (G.door.V) use++;
    if (G.light.L || G.light.R || G.light.W) use += music ? 4 : 1;
    if (G.cams) use++;
    G.usage = use;
    G.power -= dt * (0.06 + 0.007 * Math.min(G.night, 6) + 0.08 * use);
    if (G.power <= 0) { powerOut(); return; }

    // ---- украденное ----
    if (G.stolen) { G.stolen.t -= dt; if (G.stolen.t <= 0) { G.stolen = null; toast('Жонглёр вернул украденное', 2); refreshButtons(); } }
    // ---- ремонт проводки ----
    if (G.repair) {
      G.repair.t -= dt;
      if (G.repair.t <= 0) { setWires(G.repair.side, false); toast('Свет в коридоре починен', 2); G.repair = null; }
      if (G.cams) buildMap();
    }

    // ---- колыбельная ----
    if (G.lull) { G.lullT -= dt; if (G.lullT <= 0) stopLullaby(); }

    // ---- скрипка павлина ----
    const pc = C.peacock;
    const playing = pc.ai > 0 && ['whall', 'wcorner', 'ldoor'].includes(pc.node);
    if (playing && !G.violin) G.violin = ZV.violin(panOf(pc.node), 1);
    if (!playing && G.violin) { G.violin.stop(); G.violin = null; }
    G.music = playing; pc.st.playing = playing;
    if (G.light.L || G.light.R || G.light.W) {
      G.lightOnT += dt;
      if (G.music && G.lightOnT > 2.0) { G.light.L = G.light.R = G.light.W = false; ZV.deny(); toast('Фонарик сел — скрипка!', 1.6); refreshButtons(); }
    }

    // ---- ходы ----
    CH.forEach(c => {
      if (c.stall > 0) c.stall -= dt;
      if (c.st.wave > 0) c.st.wave -= dt;
      c.timer += dt;
      if (c.timer >= c.d.iv) { c.timer = 0; opportunity(c); }
    });

    // ---- у дверей ----
    CH.forEach(c => {
      const s = threatSide(c);
      if (!s) return;
      c.atT += dt;
      if (c.inside) return;
      if (G.door[s]) {
        if (c.atT > c.waitT && !c.st.frozen) retreat(c);
      } else if (!c.st.frozen) {
        c.openT += dt;
        if (c.openT > Math.max(2.8, 8.5 - c.ai * 0.25)) enter(c, 'wait');
      }
    });
    if (G.inside) {
      G.inside.t += dt;
      if (!G.cams && G.inside.t > 0.7) scare(G.inside.c);
      if (G.cams && G.inside.t > 12) scare(G.inside.c);
    }

    // ---- лиса: звенит цепью, пока идёт ----
    const fx = C.fox;
    if (fx.ai > 0 && LEFT.includes(fx.node)) {
      G.foxT -= dt;
      if (G.foxT <= 0) { G.foxT = R(2.2, 3.8); ZV.chain(panOf(fx.node), volOf(fx.node) * 0.7); setTimeout(() => ZV.creak(panOf(fx.node), volOf(fx.node) * 0.6), 400); }
    }
    // ---- обезьянка над потолком и у окна ----
    const mk = C.monkey;
    if (mk.node === 'above' || mk.node === 'pipes') {
      G.thumpT -= dt;
      if (G.thumpT <= 0) { G.thumpT = R(1.8, 3.5); ZV.thump(mk.node === 'above' ? 1 : 0.35); }
    }
    if (mk.node === 'window') {
      mk.atT += dt; G.kT -= dt;
      if (G.kT <= 0) { G.kT = 1.1; ZV.glass(0.9); }
      const lit = G.light.W && !G.cams && (!G.music || Math.sin(G.t * Math.PI * 4) > 0);
      if (lit) mk.scareT += dt;
      if (mk.scareT > 1.5) { moveTo(mk, 'back'); ZV.whoosh(0, 0.8); ZV.thump(0.8); }
      else if (mk.atT > Math.max(6, 11 - mk.ai * 0.25)) scare(mk);
    }
    // ---- Филин ждёт за дверью ----
    if (G.knock) {
      G.knock.t -= dt;
      if (G.knock.t <= 0) { const c = G.knock.c; G.knock = null; moveTo(c, 'mail'); }
    }
    // ---- енот машет, если долго смотреть ----
    const rc = C.raccoon;
    if (rc.ai > 0 && camSees(rc.node) && !threatSide(rc) && G.dust <= 0) {
      rc.watchT += dt;
      if (rc.watchT > 3 && !(rc.st.wave > 0)) { rc.st.wave = 2.5; rc.stall = 15; rc.watchT = 0; toast('Клоун-Балансёр машет тебе рукой…', 2); }
    } else rc.watchT = Math.max(0, rc.watchT - dt * 0.5);
    // ---- Теневой Жонглёр ----
    const sh = G.shadow, sc = C.shadow;
    if (sc.ai > 0) {
      if (!sh.on) {
        sh.cd -= dt;
        if (sh.cd <= 0) {
          sh.cd = R(6, 10);
          if (Math.random() * 20 < sc.ai && !G.stolen) { sh.on = true; sh.t = 0; sh.spot = Math.floor(Math.random() * 4); ZV.juggle(sh.spot % 2 ? 0.6 : -0.6, 0.35); }
        }
      } else {
        sh.t += dt;
        if (sh.t > 8.5) { sh.on = false; sh.cd = R(20, 30); shadowSteal(); }
      }
    }
    // ---- садовник: тени шевелятся ----
    if (G.dust > 0) G.dust -= dt;
    if (G.glitch > 0) G.glitch -= dt;
  }

  // ---------------- расстановка моделей ----------------
  const tmpV = new THREE.Vector3();
  function place(time) {
    const occ = {};
    CH.forEach(c => {
      if (c === scareModel && G && G.state === 'scare') return;
      if (c.id === 'shadow') return;
      const n = M.nodes[c.node]; if (!n) return;
      const i = occ[c.node] = (occ[c.node] || 0); occ[c.node]++;
      const sp = n.spots[i % n.spots.length];
      c.m.g.position.copy(sp);
      c.m.g.rotation.set(0, Math.atan2(n.face.x - sp.x, n.face.z - sp.z), 0);
      c.st.crawl = (c.id === 'janitor' && ['ventA', 'ventB', 'vent'].includes(c.node)) || (c.id === 'monkey' && ['pipes', 'above'].includes(c.node));
      c.st.hang = c.id === 'monkey' && c.node === 'window';
      c.st.knock = c.id === 'postman' && G && G.knock && G.knock.c === c;
      c.st.snip = c.id === 'hippo';
      c.m.anim(time, c.st);
    });
    // Жонглёр
    const sc = C.shadow;
    if (G && G.shadow.on && G.state === 'play') {
      const sp = M.nodes.office.spots[G.shadow.spot];
      sc.m.g.position.copy(sp); sc.m.g.rotation.set(0, Math.atan2(0 - sp.x, 1.4 - sp.z) + 0.5, 0);
      shRefl.g.position.set(sp.x, sp.y, -6 - sp.z); shRefl.g.rotation.set(0, Math.PI - sc.m.g.rotation.y, 0);
      shHit.position.set(sp.x, 0.85, sp.z); shHit.visible = true;
      sc.m.anim(time, {}); shRefl.anim(time, {});
    } else { shHit.visible = false; }
  }

  // ---------------- кадр ----------------
  const ray = new THREE.Raycaster(), mouse = { x: 0.5, y: 0.5, inside: false };
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    const time = now / 1000;
    if (G && !paused) logic(dt);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    place(time);
    if (!G) { menuView(time); return; }

    // дверь и заслонка — плавно
    M.doorL.position.y += ((G.door.L ? 1.2 : 3.6) - M.doorL.position.y) * Math.min(1, dt * 12);
    M.doorR.position.y += ((G.door.R ? 1.2 : 3.6) - M.doorR.position.y) * Math.min(1, dt * 12);
    M.flap.position.y += ((G.door.V ? 0.52 : 1.35) - M.flap.position.y) * Math.min(1, dt * 12);
    if (!G.out) M.fanBlades.rotation.z += dt * 18;
    M.motes.rotation.y = time * 0.04; M.motes.position.y = 0.05 + Math.sin(time * 0.23) * 0.06;

    // часы и энергия
    const hr = Math.floor(G.t / 60);
    $('clock').firstChild.textContent = (hr === 0 ? '00' : '0' + hr) + ':00';
    $('clock').lastChild.textContent = G.night >= 7 ? 'Своя ночь' : 'Ночь ' + G.night;
    $('pw').textContent = Math.max(0, Math.ceil(G.power)) + '%';
    const us = $('usage').children;
    for (let i = 0; i < 5; i++) { us[i].className = i < (G.usage || 0) ? 'on' + (i >= 3 ? ' d' : i >= 2 ? ' w' : '') : ''; }

    // свет у дверей
    const flick = G.music ? (Math.sin(time * Math.PI * 4) > 0 ? 1 : 0.05) : 1;
    const lamp = (s) => G.light[s] && !G.cams && G.state === 'play' ? flick : 0;
    M.lightL.intensity = lamp('L') * (G.wires.L ? 0.9 : 3.4);
    M.lightR.intensity = lamp('R') * (G.wires.R ? 0.9 : 3.4);
    M.lightW.intensity = lamp('W') * 2.4;
    if (M.lightL.intensity > 0) shadowOn(M.lightL); if (M.lightR.intensity > 0) shadowOn(M.lightR); if (M.lightW.intensity > 0) shadowOn(M.lightW);
    ZV.buzz('l', lamp('L') > 0); ZV.buzz('r', lamp('R') > 0); ZV.buzz('w', lamp('W') > 0);
    // ложные тени у двери, когда провода перекушены
    ['L', 'R'].forEach(s => {
      const [hallSh, doorSh] = M.fakeShadows[s];
      if (G.wires[s]) {
        hallSh.visible = true; hallSh.position.z = -8 + Math.sin(time * 0.7 + (s === 'L' ? 0 : 2)) * 3.5;
        doorSh.visible = G.light[s] && Math.sin(time * 1.3 + (s === 'L' ? 1 : 0)) > 0.3;
        doorSh.position.z = -1.2 + Math.sin(time * 2.1) * 0.4;
      }
    });
    // лампа в офисе чуть мерцает
    if (!G.out) officeLight(Math.random() < 0.015 ? 0.35 : 1);
    else officeLight(G.out.phase === 2 && Math.random() < 0.3 ? 0.7 : 0);

    if (G.state === 'scare' && scareModel) {
      renderScare(time);
      return;
    }

    if (G.cams) renderCam(time, dt);
    else renderOffice(time, dt);
  }

  function hideForCams(on) {
    CH.forEach(c => { if (c.id === 'shadow') return; if (threatSide(c) || c.node === 'window') c.m.g.visible = !on; });
    C.shadow.m.g.visible = !on && C.shadow.m.g.visible; shRefl.g.visible = !on && shRefl.g.visible;
  }
  const tmpL = new THREE.Vector3();
  function accents(list, k = 1) {
    M.acc.forEach((l, i) => {
      const a = list && list[i];
      if (!a) { l.intensity = 0; return; }
      l.color.setHex(a[0]); l.position.set(a[1], a[2], a[3]); l.intensity = a[4] * k; l.distance = a[5];
    });
  }
  function aimCamLight(pos, look, dist, k) {
    M.camLight.position.copy(pos); M.camLight.target.position.copy(look); M.camLight.target.updateMatrixWorld();
    M.camLight.distance = dist; M.camLight.intensity = k; shadowOn(M.camLight);
  }
  function renderCam(time, dt) {
    const cam = M.cams[G.cam - 1];
    const dark = cam.side && G.wires[cam.side];
    tmpL.copy(cam.pos); tmpL.x += cam.lo[0]; tmpL.y += cam.lo[1]; tmpL.z += cam.lo[2];
    aimCamLight(tmpL, cam.look, cam.dist * 1.6, (dark ? 0.12 : 1.9) * (Math.random() < 0.02 ? 0.5 : 1));
    officeLight(0); accents(dark ? null : cam.acc, 0.9 + Math.sin(time * 1.7) * 0.1);
    hideForCams(true);
    const rm = C.raccoon.m, rw = C.raccoon.st.wave > 0; rm.upper.forEach(o => o.visible = rw);
    CH.forEach(c => { if (c.id !== 'shadow') c.m.setGlow(c.id === 'raccoon' && !rw ? 0.2 : 1.5); });
    C.shadow.m.setOpacity(0); shRefl.setOpacity(0);
    scene.fog.density = 0.022;
    POST.render(scene, cam.cam, { mode: 1, time, grain: 0.08, glitch: G.glitch > 0 ? 1 : 0.025, dust: G.dust > 0 ? Math.min(1, G.dust * 4) * 0.97 : 0, dark: dark ? 1 : 0, exposure: 0.95, roll: G.glitch > 0 ? time * 3 : 0 });
    hideForCams(false);
    rm.upper.forEach(o => o.visible = true);
    M.camLight.intensity = 0; accents(null);
    const ns = $('nosig');
    if (dark) { ns.hidden = false; ns.textContent = 'Свет в коридоре отключён'; }
    else ns.hidden = true;
  }

  function renderOffice(time, dt) {
    // поворот
    let v = 0;
    if (mouse.inside && !touchMode) {
      if (mouse.x < 0.28) v = -(0.28 - mouse.x) / 0.28;
      else if (mouse.x > 0.72) v = (mouse.x - 0.72) / 0.28;
    }
    if (keys.ArrowLeft) v = -1; if (keys.ArrowRight) v = 1;
    G.yaw = clamp(G.yaw + v * 1.9 * dt + G.yawV, -1.0, 1.0); G.yawV = 0;
    eye.rotation.set(-0.06, -G.yaw, 0, 'YXZ');
    scene.fog.density = 0.045;
    CH.forEach(c => { if (c.id !== 'shadow' && !(G.out && c.id === 'bear')) c.m.setGlow(c.node === 'vent' ? 3 : 0.9); });
    // Жонглёр: виден только краем глаза
    const sc = C.shadow;
    if (G.shadow.on) {
      sc.m.g.visible = true;
      eye.updateMatrixWorld();
      tmpV.copy(sc.m.g.position); tmpV.y = 1.2; tmpV.project(eye);
      const ax = Math.abs(tmpV.x);
      const inFront = tmpV.z < 1;
      const k = inFront ? clamp((ax - 0.5) / 0.35, 0, 1) * (ax < 1.15 ? 1 : 0) : 0;
      sc.m.setOpacity(0.6 * k);
      shRefl.setOpacity(0.42);
    } else { sc.m.setOpacity(0); shRefl.setOpacity(0); }
    shadowOn(M.lamp);
    POST.render(scene, eye, { mode: 0, time, grain: 0.055, exposure: 1 });
  }

  const SCARE_D = { hippo: 0.92, janitor: 0.76, peacock: 0.7, sheep: 0.66, postman: 0.74, monkey: 0.62 };
  const headP = new THREE.Vector3();
  function renderScare(time) {
    const c = scareModel, g = c.m.g;
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(eye.rotation.set(-0.06, -G.yaw, 0, 'YXZ'));
    const d = (SCARE_D[c.id] || 0.62) + Math.max(0, 0.45 - scareT) * 1.6;
    if (c.id === 'janitor') c.st.crawl = false;
    c.st.hang = c.id === 'monkey';
    if (c.id === 'shadow') c.m.setOpacity(0.9);
    g.visible = true;
    c.m.anim(time * 3, c.st);
    // ставим так, чтобы в кадре была именно голова — нос к носу
    g.position.set(0, 0, 0); g.rotation.set(0, -G.yaw, 0); g.updateMatrixWorld(true);
    (c.m.head || g).getWorldPosition(headP);
    const sh = 0.035;
    g.position.set(eye.position.x + fwd.x * d - headP.x + R(-sh, sh), eye.position.y - 0.1 - headP.y + R(-sh, sh), eye.position.z + fwd.z * d - headP.z);
    const p = tmpV.set(eye.position.x + fwd.x * d, eye.position.y - 0.1, eye.position.z + fwd.z * d);
    c.m.setGlow && c.id !== 'shadow' && c.m.setGlow(2.6 + Math.random() * 1.2);
    officeLight(Math.random() < 0.5 ? 1.2 : 0.12);
    tmpL.copy(eye.position).addScaledVector(fwd, -0.15); tmpL.y -= 0.85;
    aimCamLight(tmpL, p, 5, Math.random() < 0.65 ? 2.0 : 0.45);   // свет снизу — самый жуткий
    shadowOn(M.lamp);
    eye.rotation.set(-0.06 + R(-0.03, 0.03), -G.yaw + R(-0.03, 0.03), R(-0.05, 0.05), 'YXZ');
    POST.render(scene, eye, { mode: 0, time, grain: 0.12, red: 0.22 + Math.random() * 0.3, exposure: 1.1, punch: 1 });
  }

  // меню: камера медленно плывёт по сцене
  function menuView(time) {
    officeLight(0); accents(M.cams[0].acc, 1.2);
    aimCamLight(tmpL.set(2.8, 3.7, -24.5), tmpV.set(0, 1.6, -32.5), 22, 2.2 * (Math.random() < 0.03 ? 0.4 : 1));
    eye.position.set(Math.sin(time * 0.15) * 1.2, 2.4, -24.5);
    eye.rotation.set(-0.08, Math.sin(time * 0.1) * 0.12, 0, 'YXZ');
    CH.forEach(c => c.m.setGlow(1.6 + Math.sin(time * 2) * 0.6));
    scene.fog.density = 0.03;
    POST.render(scene, eye, { mode: 0, time, grain: 0.07, exposure: 1 });
  }

  // ---------------- ввод ----------------
  const keys = {};
  let touchMode = false, paused = false, drag = null;
  addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'з') { if (window.smenaBack()) return; }
    if (!G || G.state !== 'play' || userPause) return;
    const k = e.key.toLowerCase();
    const map = { q: 'doorL', 'й': 'doorL', e: 'doorR', 'у': 'doorR', a: 'lightL', 'ф': 'lightL', d: 'lightR', 'в': 'lightR', w: 'lightW', 'ц': 'lightW', s: 'vent', 'ы': 'vent' };
    if (map[k] && !e.repeat) act(map[k]);
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); toggleCams(); }
    const camKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
    const ci = camKeys.indexOf(e.key);
    if (ci >= 0) { if (!G.cams) toggleCams(true); setCam(ci + 1); }
  });
  addEventListener('keyup', (e) => { keys[e.key] = false; });
  const cv = renderer.domElement;
  cv.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX / innerWidth; mouse.y = e.clientY / innerHeight; mouse.inside = true;
    if (drag && G && !G.cams) { G.yawV += (e.clientX - drag.x) * 0.0045; drag.moved += Math.abs(e.clientX - drag.x); drag.x = e.clientX; }
  });
  cv.addEventListener('pointerleave', () => { mouse.inside = false; });
  cv.addEventListener('pointerdown', (e) => {
    ZV.init();
    if (e.pointerType !== 'mouse') touchMode = true;
    drag = { x: e.clientX, moved: 0 };
    if (e.pointerType === 'mouse') clickOffice(e);
  });
  addEventListener('pointerup', (e) => {
    if (drag && e.pointerType !== 'mouse' && drag.moved < 12) clickOffice(e);
    drag = null;
  });
  function clickOffice(e) {
    if (!G || G.state !== 'play' || G.cams) return;
    const p = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(p, eye);
    if (G.shadow.on) {
      const h = ray.intersectObject(shHit);
      if (h.length) {
        G.shadow.on = false; G.shadow.cd = R(18, 26);
        ZV.whoosh(0, 0.9); toast('Попался! Теневой Жонглёр исчез', 2);
        return;
      }
    }
    const hits = ray.intersectObjects(M.buttons);
    if (hits.length && hits[0].distance < 4.5) act(hits[0].object.userData.action);
  }
  document.addEventListener('visibilitychange', () => {
    // свернули вкладку или приложение посреди ночи — встаём на паузу, чтобы при возвращении не съели сразу
    if (document.hidden && G && G.state === 'play') setPause(true);
    paused = document.hidden || userPause; last = performance.now();
  });
  let userPause = false;
  function setPause(on) {
    userPause = on; paused = on || document.hidden; last = performance.now();
    $('pauseS').hidden = !on;
    if (ZV.sleep) ZV.sleep(on);
  }
  $('bResume').onclick = () => setPause(false);
  $('bPauseMenu').onclick = () => { setPause(false); toMenu(); };
  // кнопка «Назад» на телефоне (её зовёт Android-приложение): true — обработано, false — можно выходить
  window.smenaBack = function () {
    const vis = (id) => !$(id).hidden;
    if (userPause) { setPause(false); return true; }
    if (G && G.state === 'play') { if (G.cams) toggleCams(false); else setPause(true); return true; }
    if (G && G.state === 'scare') return true;
    if (vis('keys') || vis('guideS') || vis('customS')) { show('menu'); return true; }
    if (vis('noteS') || vis('overS') || vis('winS')) { toMenu(); return true; }
    return false;
  };
  window.smenaPause = function (on) {
    if (on) { if (G && G.state === 'play') setPause(true); if (ZV.sleep) ZV.sleep(true); }
    else if (!userPause && ZV.sleep) ZV.sleep(false);
  };

  // ---------------- экраны ----------------
  const SCREENS = ['menu', 'keys', 'guideS', 'customS', 'noteS', 'overS', 'winS', 'pauseS'];
  function show(id) { SCREENS.forEach(s => $(s).hidden = s !== id); }
  function hideAll() { SCREENS.forEach(s => $(s).hidden = true); }
  function buildMenu() {
    const nw = $('nights'); nw.innerHTML = '';
    for (let n = 1; n <= 6; n++) {
      const b = document.createElement('button');
      b.innerHTML = `Ночь ${n}<small>${n === 6 ? 'кошмар' : n === 1 ? '3 аниматроника' : n === 2 ? '+4 новых' : n === 3 ? '+2 новых' : n === 4 ? 'тень в офисе' : 'все десять'}</small>`;
      b.disabled = n > save.best;
      if (n > save.best) b.className = 'dark';
      b.addEventListener('click', () => openNote(n));
      nw.appendChild(b);
    }
  }
  let pendingNight = 1, pendingAI = null;
  function openNote(n, ai) {
    ZV.init();
    pendingNight = n; pendingAI = ai || null;
    $('noteTitle').textContent = n >= 7 ? 'Своя ночь' : 'Ночь ' + n;
    $('noteText').innerHTML = NOTES[Math.min(n, 7)];
    show('noteS');
  }
  function begin() {
    hideAll(); accents(null);
    newNight(pendingNight, pendingAI);
    eye.position.set(0, 1.32, 1.4);
    $('hud').hidden = false; $('camUI').hidden = true;
    ['sideL', 'sideR', 'mid'].forEach(id => $(id).hidden = false);
    M.camLight.intensity = 0;
    refreshButtons();
    const bl = $('black'); bl.style.transition = 'none'; bl.style.opacity = 1;
    requestAnimationFrame(() => { bl.style.transition = 'opacity 1.6s'; bl.style.opacity = 0; });
    toast(pendingNight >= 7 ? 'Своя ночь · 00:00' : 'Ночь ' + pendingNight + ' · 00:00', 2.5);
  }
  function toMenu() {
    if (G) { stopLullaby(); if (G.violin) G.violin.stop(); }
    G = null; scareModel = null;
    $('hud').hidden = true; $('camUI').hidden = true;
    CH.forEach(c => { c.node = c.d.start; c.st = {}; });
    C.shadow.m.setOpacity(0); shRefl.setOpacity(0);
    if (ZV.ok()) { ZV.hush(false); ZV.buzz('l', false); ZV.buzz('r', false); ZV.buzz('w', false); }
    buildMenu(); show('menu');
  }
  $('bStart').onclick = begin;
  $('bNoteBack').onclick = toMenu;
  $('bRetry').onclick = () => openNote(G ? G.night : 1, G && G.night >= 7 ? customAI.slice() : null);
  $('bOverMenu').onclick = toMenu; $('bWinMenu').onclick = toMenu;
  $('bNext').onclick = () => openNote(Math.min(6, G.night + 1));
  $('bKeys').onclick = () => show('keys'); $('bKeysBack').onclick = () => show('menu');
  $('bGuide').onclick = () => show('guideS'); $('bGuideBack').onclick = () => show('menu');
  $('guideList').innerHTML = IDS.map((id, i) => `<div><b style="color:${DEF[id].col}">${i + 1}. ${DEF[id].name}</b><i>${DEF[id].who}.</i> ${DEF[id].text}</div>`).join('');
  $('bCustom').onclick = () => { buildSliders(); show('customS'); };
  $('bCustomBack').onclick = () => show('menu');
  $('bCustomAll').onclick = () => { customAI = IDS.map(() => 20); buildSliders(); };
  $('bCustomGo').onclick = () => openNote(7, customAI.slice());
  function buildSliders() {
    const s = $('sliders'); s.innerHTML = '';
    IDS.forEach((id, i) => {
      const r = document.createElement('div'); r.className = 'row';
      r.innerHTML = `<span style="color:${DEF[id].col}">${DEF[id].name}</span><input type="range" min="0" max="20" value="${customAI[i]}"><span>${customAI[i]}</span>`;
      const inp = r.querySelector('input');
      inp.oninput = () => { customAI[i] = +inp.value; r.lastChild.textContent = inp.value; };
      s.appendChild(r);
    });
  }
  const qb = $('bQual'); const qText = () => qb.textContent = 'Графика: ' + (quality ? 'красивая' : 'быстрая');
  qb.onclick = () => { setQuality(quality ? 0 : 1); qText(); }; qText();
  if (!quality) setQuality(0);
  $('vol').oninput = (e) => { $('volv').textContent = e.target.value; ZV.setVolume(e.target.value / 100); };
  buildMenu();
  requestAnimationFrame(frame);

  // ---------------- для автотестов ----------------
  window.__S = {
    get G() { return G; }, CH, C, M, DEF,
    start(n, ai) { pendingNight = n; pendingAI = ai || null; begin(); },
    force(id, node) { const c = C[id]; c.node = node; c.atT = 0; c.openT = 0; },
    act, toggleCams, setCam,
    yaw(y) { G.yaw = y; },
    sim(sec, dt = 0.05) { for (let t = 0; t < sec && G && (G.state === 'play' || G.state === 'scare'); t += dt) logic(dt); },
    shadowAt(spot) { G.shadow.on = true; G.shadow.t = 0; G.shadow.spot = spot; },
    win, powerOut, scare: (id) => scare(C[id]),
  };
})();
