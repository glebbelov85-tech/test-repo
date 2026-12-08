/* Пульт иллюзий 2.0 - раздел 06: новые иллюзии.
   Файл подключается ПЕРЕД основным скриптом страницы: разметка вставляется сразу,
   поэтому общие механизмы (секрет, голос, проектор, оглавление) подхватывают новые карточки сами.
   Логика запускается после загрузки страницы. */
(function(){
'use strict';

/* ---------- общий шаблон карточки (им же пользуется fokusy.js) ---------- */
function card(o){
  return `<div class="card ${o.cls==null?'fs':o.cls}" id="${o.id}">
    <div class="card-head"><div><h2>${o.t}</h2><div class="sub">${o.sub}</div></div><span class="tag ${o.tc||'t-opt'}">${o.tag}</span></div>
    <div class="stage" ${o.st||''}>${o.stage}</div>
    <div class="hint">${o.hint}</div>
    <div class="controls">${o.ctl||''}<button class="btn secret">Секрет</button></div>
    <div class="secret-panel"><h3>${o.sh||'Как это работает'}</h3>${o.secret.map(p=>`<p>${p}</p>`).join('')}<button class="btn">Понятно</button></div>
  </div>`;
}
window.PultCard = card;
window.PultInsert = function(html){ document.getElementById('presBg').insertAdjacentHTML('beforebegin', html); };

const cards = [

card({id:'c-stereo', cls:'fs wide', t:'Волшебный глаз', sub:'Стереограмма - картинка внутри картинки', tag:'3D',
  st:'style="background:#05060a"',
  stage:'<canvas id="stCanvas" class="zoomable" width="440" height="260"></canvas>',
  hint:'В этом шуме спрятана <b>объёмная фигура</b>. Поднесите лицо близко к экрану, смотрите "сквозь" него, как в окно, и медленно отодвигайтесь. Когда две белые точки сверху превратятся в <b>три</b> - замрите: фигура всплывёт.',
  ctl:'<button class="btn lime" id="stNext">Другая фигура</button><button class="btn pink" id="stShow">Подсмотреть</button>',
  secret:['У каждого глаза своя точка зрения, и мозг вычисляет глубину по маленьким различиям двух картинок. Стереограмма подсовывает ему эти различия специально.',
    'Узор повторяется слева направо с шагом около 7 сантиметров. Там, где спрятана фигура, шаг повтора <b>чуть-чуть меньше</b>. Когда глаза расслаблены и смотрят вдаль, левый глаз видит один повтор, а правый - соседний. Мозг склеивает их и решает: раз шаг меньше, значит это место ближе.',
    'Такие картинки придумал в 1979 году Кристофер Тайлер, а в 90-е ими были завешаны все киоски. Если не получается - не страшно: примерно каждый десятый человек стереограммы не видит.']}),

card({id:'c-holo', t:'Голограмма в пирамидке', sub:"Pepper's ghost для телефона", tag:'3D',
  st:'style="background:#000"',
  stage:'<canvas id="holoCanvas" class="zoomable" width="300" height="300"></canvas>',
  hint:'Нужна <b>пирамидка из прозрачного пластика</b> (как сделать - под кнопкой "Секрет"). Разверните карточку на весь экран (⛶), положите телефон на стол, поставьте пирамидку узким концом в центр и погасите свет. Смотрите сбоку.',
  ctl:'<button class="btn lime" id="holoNext">Другая фигура</button><button class="btn" id="holoFlip">Перевернуть</button>',
  sh:'Как сделать и почему работает',
  secret:['<b>Пирамидка.</b> Из прозрачного пластика (упаковка, бутылка, коробка от диска) вырежьте четыре одинаковые трапеции: верх 1 см, низ 6 см, высота 3,5 см. Склейте скотчем в пирамидку без верхушки и поставьте узкой стороной на экран.',
    'Каждая наклонная стенка работает как полупрозрачное зеркало: вы видите отражение картинки с экрана, а мозг помещает его <b>за стекло</b> - в середину пирамидки. Четыре картинки нужны, чтобы фигурку было видно с четырёх сторон.',
    'Если фигурка висит вверх ногами - нажмите "Перевернуть". Этот трюк называется "призрак Пеппера": в 1862 году так впервые показали привидение на сцене лондонского театра, а сегодня так делают "голограммы" артистов на концертах.']}),

card({id:'c-gor', cls:'fs wide', t:'Сосчитай удары', sub:'Тест на внимание', tag:'ВНИМАНИЕ',
  st:'style="background:#05060a"',
  stage:'<canvas id="gorCanvas" class="zoomable" width="440" height="260"></canvas><div class="n-over" id="gorOver"></div>',
  hint:'Задание простое, но нужно сосредоточиться: сосчитайте, сколько раз <b>белые</b> шары ударятся о стенки за 25 секунд. На чёрные не отвлекайтесь!',
  ctl:'<button class="btn lime" id="gorStart">▶ Начать</button>',
  secret:['Пока вы считали, по полю прошла <b>горилла</b>, остановилась, постучала себя в грудь и ушла. А ещё поле сменило цвет. Примерно половина людей не замечает ни того, ни другого.',
    'Это "слепота невнимания". Мы видим не глазами, а вниманием: всё, что не относится к задаче, мозг выбрасывает ещё до того, как мы это осознаем. Чёрная горилла похожа на чёрные шары, которые вы старательно пропускали, - вот она и пропала вместе с ними.',
    'Оригинальный опыт поставили в 1999 году психологи Дэниел Саймонс и Кристофер Шабри в Гарварде - там горилла шла между баскетболистами. Именно на этом держатся фокусы: пока вы следите за одной рукой, вторая делает что угодно.']}),

card({id:'c-chg', cls:'fs wide', t:'Найди перемену', sub:'Change blindness', tag:'ВНИМАНИЕ',
  st:'style="background:#05060a"',
  stage:'<canvas id="chgCanvas" class="zoomable" width="440" height="260" style="cursor:crosshair"></canvas><div class="n-msg" id="chgMsg">Две картинки мигают по очереди. Чем они отличаются?</div>',
  hint:'Картинки отличаются <b>одной деталью</b>. Найдите её и ткните в это место. Кажется, что это легко? Засекаем время.',
  ctl:'<button class="btn lime" id="chgNew">Новая картинка</button><button class="btn pink" id="chgFlick">Убрать мигание</button>',
  secret:['Нажмите "Убрать мигание" - и перемена бросится в глаза мгновенно: предмет запрыгает на месте. С миганием её можно искать полминуты.',
    'Обычно перемену выдаёт движение - его замечают особые клетки зрения. Серая вспышка между картинками заполняет движением весь экран, и подсказка тонет. Остаётся сравнивать по памяти, а зрительная память хранит всего 3-4 предмета.',
    'Нам кажется, что мы видим всю картину целиком и в деталях. На самом деле чётко видно только то, на что прямо сейчас направлено внимание. Этим пользуются и фокусники, и монтажёры кино: ляпы между кадрами почти никто не замечает.']}),

card({id:'c-blind', cls:'fs wide', t:'Дырка в глазу', sub:'Слепое пятно', tag:'ГЛАЗА',
  st:'style="background:#f2f2f2"',
  stage:'<canvas id="bsCanvas" class="zoomable" width="440" height="200"></canvas>',
  hint:'Закройте <b>левый</b> глаз. Правым смотрите на крестик и медленно двигайте лицо ближе и дальше от экрана (расстояние примерно втрое больше, чем от крестика до кружка). В какой-то момент кружок <b>исчезнет</b>.',
  ctl:'<button class="btn" id="bsMode">Дальше: линия с разрывом</button><button class="btn pink" id="bsEye">Для левого глаза</button><input type="range" id="bsDist" min="180" max="340" value="280" title="Расстояние до кружка" style="flex:1;min-width:90px;accent-color:#2ff3ff">',
  secret:['В каждом глазу есть место, где зрительный нерв уходит в мозг. Там нет светочувствительных клеток - это настоящая дырка в картинке размером с десяток полных лун.',
    'Вы не замечаете её никогда, потому что мозг <b>дорисовывает</b> пропавший кусок по соседним областям. Включите "линию с разрывом": разрыв попадает в слепое пятно, и мозг чертит линию сплошной. На цветном фоне пятно закрашивается цветом фона.',
    'Слепое пятно открыл французский физик Эдм Мариотт в 1660 году. При дворе это был любимый фокус: король Карл II "отрубал головы" придворным, просто глядя мимо них одним глазом.']}),

card({id:'c-sil', t:'Замри, цвет', sub:'Silencing - тишина перемен', tag:'ЦВЕТ',
  st:'style="background:#808080"',
  stage:'<canvas id="silCanvas" class="zoomable" width="300" height="300"></canvas><div class="n-msg dark" id="silMsg">Точки стоят и меняют цвет</div>',
  hint:'Смотрите на белую точку в центре. Все кружки всё время <b>меняют цвет</b>. Но стоит кольцу закрутиться - и цвета будто застывают.',
  ctl:'<button class="btn lime" id="silSpin">Крутить</button><button class="btn" id="silAuto">Авто: вкл</button>',
  secret:['Цвета меняются <b>всегда с одной и той же скоростью</b> - и когда кольцо стоит, и когда вращается. Проследите за одним кружком во время вращения - и убедитесь.',
    'Чтобы заметить перемену, мозг сравнивает "что было в этом месте" и "что стало". Когда кружок убегает, на его месте оказывается уже другой, и сравнивать не с чем. Движение буквально "заглушает" изменение цвета.',
    'Иллюзию открыли в Гарварде Джордан Сачоу и Джордж Альварес - в 2011 году она выиграла мировой конкурс "Лучшая иллюзия года".']}),

card({id:'c-ebb', t:'Дышащий шар', sub:'Dynamic Ebbinghaus', tag:'РАЗМЕР',
  st:'style="background:#3d4250"',
  stage:'<canvas id="ebbCanvas" class="zoomable" width="300" height="260"></canvas>',
  hint:'Оранжевый шар в центре то раздувается, то сжимается. Или нет? Нажмите "Убрать соседей" и проверьте. Иллюзия сильнее, если смотреть чуть <b>в сторону</b> от шара.',
  ctl:'<button class="btn pink" id="ebbSur">Убрать соседей</button><button class="btn" id="ebbRule">Линейка</button>',
  secret:['Оранжевый шар <b>не меняется вообще</b>. Меняются только серо-голубые соседи: когда они маленькие, шар рядом с ними кажется великаном, когда большие - малышом.',
    'Размер мозг оценивает не по линейке, а в сравнении с окружением. Неподвижная версия известна с XIX века (круги Эббингауза), но когда всё движется, эффект вырастает в несколько раз: на бегу глаз не успевает "измерить" шар точно.',
    'Автор - Кристофер Блэр с коллегами, финал конкурса "Лучшая иллюзия года" в 2014-м.']}),

card({id:'c-bulge', t:'Выпуклая доска', sub:'Иллюзия Китаоки', tag:'ГЕОМЕТРИЯ',
  st:'style="background:#111320"',
  stage:'<canvas id="bulCanvas" class="zoomable" width="300" height="300"></canvas>',
  hint:'Шахматная доска вздулась пузырём, линии выгнулись дугой. Наведите курсор (или нажмите кнопку) - и посмотрите, что останется от пузыря.',
  ctl:'<button class="btn pink" id="bulBtn">Убрать квадратики</button><button class="btn" id="bulMove">Перекатить пузырь</button>',
  secret:['Все клетки - ровные одинаковые квадраты, все линии - идеально прямые. Пузырь создают только <b>крошечные квадратики</b> в углах клеток.',
    'Каждый квадратик чуть "откусывает" угол клетки и делает её границу для мозга слегка наклонной. Квадратики расставлены так, что наклоны складываются в дуги вокруг центра - и мозг честно достраивает выпуклость.',
    'Автор - японский профессор Акиёси Китаока, главный в мире изобретатель обманов зрения.']}),

card({id:'c-ben', t:'Цвет из ничего', sub:'Волчок Бенхэма', tag:'ЦВЕТ',
  st:'style="background:#e9e9e9"',
  stage:'<canvas id="benCanvas" class="zoomable" width="260" height="260"></canvas>',
  hint:'Диск только <b>чёрно-белый</b>. Раскрутите его и смотрите на дуги: они окрасятся. Попробуйте разную скорость и обратное вращение - цвета поменяются местами. <b>Диск быстро мелькает</b> - не смотрите, если мелькание вам вредно.',
  ctl:'<button class="btn lime" id="benGo">▶ Раскрутить</button><button class="btn" id="benDir">В другую сторону</button><input type="range" id="benSp" min="2" max="9" step="0.5" value="5" title="Скорость" style="flex:1;min-width:80px;accent-color:#2ff3ff">',
  secret:['На экране нет ни одного цветного пикселя - это легко проверить, остановив диск. Цвета рождаются прямо в глазу.',
    'В сетчатке три вида колбочек - для красного, зелёного и синего. Они включаются и выключаются с <b>разной скоростью</b>. Когда чёрное и белое быстро сменяют друг друга, колбочки не успевают сработать одинаково, и мозг получает перекошенный сигнал - как от цветного предмета. Разные дуги мелькают в разном ритме, поэтому и цвета разные.',
    'Игрушку-волчок с таким рисунком в 1895 году начал продавать англичанин Чарльз Бенхэм. У каждого человека цвета свои - сравните с соседом. На экране эффект слабее, чем у настоящего волчка: экран показывает только 60 кадров в секунду.']}),

card({id:'c-miss', cls:'fs wide', t:'Пропавший квадрат', sub:'Парадокс Карри', tag:'ГЕОМЕТРИЯ',
  st:'style="background:#f4efe1"',
  stage:'<svg id="missSvg" class="miss-svg" viewBox="0 0 280 130"></svg>',
  hint:'Треугольник сложен из четырёх кусочков. Переставим <b>те же самые</b> кусочки по-другому - и в треугольнике появится дырка. Куда делась целая клетка?',
  ctl:'<button class="btn lime" id="missGo">Переставить</button><button class="btn pink" id="missShow">Показать обман</button>',
  secret:['Никакого треугольника здесь нет. У красного кусочка наклон 3 клетки на 8, у синего - 2 на 5. Это <b>разные наклоны</b>: 0,375 и 0,4.',
    'Поэтому "длинная сторона" на самом деле - ломаная. В первой раскладке она чуть прогнута внутрь, во второй - чуть выгнута наружу. Нажмите "Показать обман": тонкая щель между двумя ломаными по площади равна ровно одной клетке. Вот она и "пропала".',
    'Числа 2, 3, 5, 8, 13 - соседи из ряда Фибоначчи, поэтому наклоны так похожи. Головоломку придумал в 1953 году нью-йоркский фокусник-любитель Пол Карри - тот самый, что сочинил карточный фокус "Вне этого мира" (он есть в Школе фокусов ниже).']}),

card({id:'c-her', t:'Гнутые прямые', sub:'Иллюзия Геринга', tag:'ГЕОМЕТРИЯ',
  st:'style="background:#f4f4f4"',
  stage:'<canvas id="herCanvas" class="zoomable" width="300" height="260"></canvas>',
  hint:'Две красные линии выгнуты наружу, как бока бочки. Уберите лучи - и линии <b>выпрямятся</b>. Включите полёт: чем быстрее "летим", тем сильнее гнёт.',
  ctl:'<button class="btn pink" id="herRays">Убрать лучи</button><button class="btn" id="herFly">Полёт: вкл</button>',
  secret:['Красные линии совершенно прямые и параллельные - приложите к экрану линейку.',
    'Лучи, расходящиеся из одной точки, мозг понимает как картину при движении вперёд: так разбегаются предметы, когда едешь по дороге. По одной из гипотез, мозг заглядывает на долю секунды в будущее, чтобы успевать реагировать, и "сдвигает" линии туда, где они окажутся через мгновение, - поэтому они выгибаются.',
    'Иллюзию описал немецкий физиолог Эвальд Геринг в 1861 году.']})
];

window.PultInsert(`<div class="section-title" id="novoe"><b>06</b> Новые иллюзии - внимание, цвет и 3D</div><div class="grid">${cards.join('')}</div>`);

/* =====================================================================
   Логика
   ===================================================================== */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const sayIt = t => { try{ if(window.say) window.say(t); }catch(e){} };
  const fx = (el,kind) => { try{ if(window.Magia) window.Magia.burstEl(el,kind); }catch(e){} };
  const safe = (name,fn) => { try{ fn(); }catch(e){ console.error('novoe:'+name, e); } };

  /* ---------- 1. Стереограмма ---------- */
  safe('stereo', function(){
    const cv=$('stCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height, w=W/2, h=H/2;
    const dc=document.createElement('canvas'); dc.width=w; dc.height=h; const dg=dc.getContext('2d');
    const bc=document.createElement('canvas'); bc.width=w; bc.height=h; const bg=bc.getContext('2d');
    const lv = v => `rgb(${v},${v},${v})`;
    const shapes=[
      ['звезда', d=>{ d.fillStyle=lv(110); d.beginPath(); d.arc(w/2,h/2+2,56,0,7); d.fill();
        d.fillStyle=lv(255); d.beginPath();
        for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?19:46; d.lineTo(w/2+Math.cos(a)*r,h/2+4+Math.sin(a)*r); }
        d.closePath(); d.fill(); }],
      ['сердце', d=>{ d.fillStyle=lv(255); const x=w/2, y=h/2-6, s=2.6; d.beginPath(); d.moveTo(x,y+s*18);
        d.bezierCurveTo(x-s*28,y,x-s*14,y-s*20,x,y-s*7); d.bezierCurveTo(x+s*14,y-s*20,x+s*28,y,x,y+s*18); d.fill(); }],
      ['шляпа фокусника', d=>{ d.fillStyle=lv(130); d.beginPath(); d.ellipse(w/2,h/2+34,74,13,0,0,7); d.fill();
        d.fillStyle=lv(255); d.fillRect(w/2-40,h/2-44,80,78); d.beginPath(); d.ellipse(w/2,h/2-44,40,9,0,0,7); d.fill();
        d.fillStyle=lv(190); d.fillRect(w/2-40,h/2+14,80,12); }],
      ['слово "ФОКУС"', d=>{ d.fillStyle=lv(255); d.font='900 52px Arial, sans-serif'; d.textAlign='center'; d.textBaseline='middle'; d.fillText('ФОКУС',w/2,h/2+6,196); }],
      ['кольца', d=>{ d.lineWidth=13; d.strokeStyle=lv(255); d.beginPath(); d.arc(w/2-26,h/2+2,34,0,7); d.stroke();
        d.strokeStyle=lv(150); d.beginPath(); d.arc(w/2+26,h/2+2,34,0,7); d.stroke(); }]
    ];
    const PAL=[[18,10,48],[70,30,140],[255,200,70],[47,243,255],[255,63,216],[10,8,20],[120,80,220]];
    let si=0, show=false;
    const P=36, MAXD=9;
    function render(){
      dg.fillStyle='#000'; dg.fillRect(0,0,w,h); shapes[si][1](dg);
      const d=dg.getImageData(0,0,w,h).data, img=bg.createImageData(w,h), p=img.data, row=new Uint8Array(w);
      for(let y=0;y<h;y++){
        for(let x=0;x<w;x++){
          const sep=P-Math.round(d[(y*w+x)*4]/255*MAXD);
          row[x] = x<sep ? (Math.random()*PAL.length|0) : row[x-sep];
          const c=PAL[row[x]], o=(y*w+x)*4; p[o]=c[0]; p[o+1]=c[1]; p[o+2]=c[2]; p[o+3]=255;
        }
      }
      bg.putImageData(img,0,0);
      g.imageSmoothingEnabled=false; g.drawImage(bc,0,0,W,H);
      if(show){ g.globalAlpha=.8; g.drawImage(dc,0,0,W,H); g.globalAlpha=1;
        g.fillStyle='#ffc23b'; g.font='600 15px sans-serif'; g.textAlign='center'; g.fillText('Здесь спрятано: '+shapes[si][0],W/2,H-12); }
      g.fillStyle='#000'; g.fillRect(W/2-P-9,4,2*P+18,18);
      g.fillStyle='#fff'; [-P,P].forEach(dx=>{ g.beginPath(); g.arc(W/2+dx,13,5,0,7); g.fill(); });
    }
    render();
    $('stNext').onclick=()=>{ si=(si+1)%shapes.length; show=false; $('stShow').textContent='Подсмотреть'; render(); };
    $('stShow').onclick=()=>{ show=!show; $('stShow').textContent=show?'Спрятать':'Подсмотреть'; render(); if(show) sayIt('Здесь спрятано: '+shapes[si][0]); };
  });

  /* ---------- Голограмма ---------- */
  safe('holo', function(){
    const cv=$('holoCanvas'), g=cv.getContext('2d'), W=cv.width; window.hiDPI(cv);
    const vis=window.watchVisible(cv); let kind=0, flip=false, t0=performance.now();
    function glow(c){ g.strokeStyle=c; g.shadowColor=c; g.shadowBlur=10; g.lineWidth=2; g.lineJoin='round'; }
    const objs=[
      function crystal(t){ const a=t*1.2, P=[[0,-34,0],[0,34,0]]; for(let i=0;i<4;i++){ const b=a+i*Math.PI/2; P.push([Math.cos(b)*24,0,Math.sin(b)*24]); }
        glow('#2ff3ff'); g.beginPath();
        for(let i=0;i<4;i++){ const p=P[2+i], q=P[2+(i+1)%4]; g.moveTo(P[0][0],P[0][1]); g.lineTo(p[0],p[1]+p[2]*.25); g.lineTo(P[1][0],P[1][1]); g.moveTo(p[0],p[1]+p[2]*.25); g.lineTo(q[0],q[1]+q[2]*.25); }
        g.stroke(); g.fillStyle='#fff'; for(let i=0;i<3;i++){ const b=-a*1.6+i*2.09; g.beginPath(); g.arc(Math.cos(b)*34,Math.sin(b*1.3)*26,1.8,0,7); g.fill(); } },
      function heart(t){ const sx=Math.cos(t*1.5), s=1.9+Math.sin(t*5)*.12; glow('#ff3fd8'); g.save(); g.scale(sx*s,s); g.lineWidth=2/s; g.beginPath(); g.moveTo(0,14);
        g.bezierCurveTo(-26,-2,-13,-22,0,-9); g.bezierCurveTo(13,-22,26,-2,0,14); g.stroke(); g.restore(); },
      function butterfly(t){ const f=.25+.75*Math.abs(Math.sin(t*5)); glow('#ffc23b'); [-1,1].forEach(sd=>{ g.save(); g.scale(sd*f,1); g.beginPath();
          g.moveTo(1,-2); g.bezierCurveTo(14,-34,40,-26,30,-4); g.bezierCurveTo(26,4,10,2,1,0); g.bezierCurveTo(12,6,26,22,14,28); g.bezierCurveTo(6,30,2,14,1,4); g.stroke(); g.restore(); });
        g.beginPath(); g.moveTo(0,-10); g.lineTo(0,18); g.moveTo(0,-10); g.lineTo(-5,-20); g.moveTo(0,-10); g.lineTo(5,-20); g.stroke(); },
      function star(t){ const sx=Math.cos(t*1.3); glow('#b6ff3b'); g.save(); g.scale(sx,1); g.beginPath();
        for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=i%2?13:32; g.lineTo(Math.cos(a)*r,Math.sin(a)*r); } g.closePath(); g.stroke(); g.restore(); }
    ];
    function frame(now){
      if(vis()){
        const t=(now-t0)/1000; g.shadowBlur=0; g.fillStyle='#000'; g.fillRect(0,0,W,W);
        for(let k=0;k<4;k++){ g.save(); g.translate(W/2,W/2); g.rotate(k*Math.PI/2); g.translate(0,-92); if(flip) g.rotate(Math.PI); objs[kind](t); g.restore(); }
        g.shadowBlur=0; g.strokeStyle='#222'; g.lineWidth=1; g.strokeRect(W/2-16,W/2-16,32,32);
      }
      requestAnimationFrame(frame);
    }
    $('holoNext').onclick=()=>{ kind=(kind+1)%objs.length; };
    $('holoFlip').onclick=()=>{ flip=!flip; };
    requestAnimationFrame(frame);
  });

  /* ---------- 2. Горилла ---------- */
  safe('gorilla', function(){
    const cv=$('gorCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height; window.hiDPI(cv);
    const over=$('gorOver'), btn=$('gorStart'), DUR=25;
    let balls=[], t=0, last=0, run=false, hits=0, count=true, raf=0;
    function reset(){
      balls=[]; for(let i=0;i<6;i++){ const a=Math.random()*6.28, v=105+Math.random()*50;
        balls.push({x:40+Math.random()*(W-80), y:30+Math.random()*(H-60), vx:Math.cos(a)*v, vy:Math.sin(a)*v, w:i<3}); }
      t=0; hits=0;
    }
    function mix(a,b,k){ return a.map((v,i)=>Math.round(v+(b[i]-v)*k)); }
    function draw(){
      const k=Math.max(0,Math.min(1,(t-6)/13)), c=mix([20,83,45],[104,38,128],k);
      g.fillStyle=`rgb(${c})`; g.fillRect(0,0,W,H);
      g.strokeStyle='rgba(255,255,255,.25)'; g.lineWidth=2; g.strokeRect(6,6,W-12,H-12);
      g.beginPath(); g.arc(W/2,H/2,34,0,7); g.stroke();
      // gorilla: enters at 8 s, thumps the chest in the middle, leaves by 18 s
      if(t>8 && t<18){
        const u=(t-8)/10; let x;
        const ez=v=>v*v*(3-2*v); if(u<.4) x=W+40-(W/2+40)*ez(u/.4); else if(u<.6) x=W/2; else x=W/2-(W/2+40)*ez((u-.6)/.4);
        const thump=(u>=.4&&u<.6)?Math.sin(t*22)*4:0, bob=Math.abs(Math.sin(t*7))*4;
        g.font='58px serif'; g.textAlign='center'; g.textBaseline='middle';
        g.fillText('🦍', x+thump, H*0.55-bob);
      }
      balls.forEach(b=>{ g.beginPath(); g.arc(b.x,b.y,11,0,7); g.fillStyle=b.w?'#fff':'#0a0a0a'; g.fill();
        g.lineWidth=1.5; g.strokeStyle=b.w?'#bbb':'#444'; g.stroke(); });
      if(run){ g.fillStyle='rgba(0,0,0,.55)'; g.fillRect(W-58,8,50,22); g.fillStyle='#fff'; g.font='600 13px monospace'; g.textAlign='center'; g.textBaseline='middle';
        g.fillText(Math.max(0,Math.ceil(DUR-t))+' с', W-33, 20); }
    }
    function step(now){
      if(!run) return;
      const dt=Math.min(.05,(now-last)/1000); last=now; t+=dt;
      balls.forEach(b=>{ b.x+=b.vx*dt; b.y+=b.vy*dt;
        if(b.x<17){ b.x=17; b.vx=Math.abs(b.vx); if(b.w) hits++; } if(b.x>W-17){ b.x=W-17; b.vx=-Math.abs(b.vx); if(b.w) hits++; }
        if(b.y<17){ b.y=17; b.vy=Math.abs(b.vy); if(b.w) hits++; } if(b.y>H-17){ b.y=H-17; b.vy=-Math.abs(b.vy); if(b.w) hits++; } });
      draw();
      if(t>=DUR){ finish(); return; }
      raf=requestAnimationFrame(step);
    }
    function finish(){
      run=false; btn.textContent='▶ Начать'; draw();
      if(!count){ over.innerHTML='<div class="n-big">Теперь видно? 🦍</div><div>Она была там и в первый раз. И поле зелёное стало фиолетовым.</div>'; over.classList.add('on'); return; }
      over.innerHTML=`<div>Белые шары ударились о стенки</div><div class="n-big">${hits} раз</div><div>Сошлось? А теперь главный вопрос:<br><b>вы заметили гориллу?</b></div>
        <div class="n-row"><button class="btn lime" data-a="1">Да, видел</button><button class="btn pink" data-a="0">Какую гориллу?!</button></div>`;
      over.classList.add('on'); sayIt(`Белые шары ударились ${hits} раз. А теперь главный вопрос: вы заметили гориллу?`);
      over.querySelectorAll('button').forEach(b=>b.onclick=()=>{
        const saw=b.dataset.a==='1';
        over.innerHTML=`<div class="n-big">${saw?'Глаз-алмаз!':'Она там была!'}</div><div>${saw?'Гориллу замечает примерно половина людей. А что поле из зелёного стало фиолетовым - заметили?':'По полю прошла горилла и постучала себя в грудь. А ещё поле сменило цвет.'}</div>
          <div class="n-row"><button class="btn lime">Посмотреть ещё раз, не считая</button></div>`;
        fx(over, saw?'gold':'pink'); sayIt(saw?'Глаз-алмаз!':'Она там была! Посмотрите ещё раз.');
        over.querySelector('button').onclick=()=>start(false);
      });
    }
    function start(c){ cancelAnimationFrame(raf); count=c; reset(); over.classList.remove('on'); run=true; btn.textContent='■ Стоп'; last=performance.now(); raf=requestAnimationFrame(step); }
    btn.onclick=()=>{ if(run){ run=false; cancelAnimationFrame(raf); btn.textContent='▶ Начать'; reset(); draw(); } else start(true); };
    reset(); draw();
  });

  /* ---------- 3. Слепота к переменам ---------- */
  safe('change', function(){
    const cv=$('chgCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height; window.hiDPI(cv);
    const msg=$('chgMsg'), vis=window.watchVisible(cv);
    const EMO='🍎 🍋 🍇 🍓 🥕 🧀 🎩 🪄 🎲 🃏 🔑 ⏰ 🎈 🧸 ⚽ 🚗 🌵 🕯️ 📕 ✂️ 🧲 🔔 🪙 🎺 🧩 🍄 🐟 🦋 ⭐ 🥁'.split(' ');
    let items=[], tgt=null, flick=true, found=false, t0=0, phase=0, phT=0;
    function make(){
      const pool=EMO.slice().sort(()=>Math.random()-.5), cells=[];
      for(let r=0;r<4;r++) for(let c=0;c<6;c++) cells.push([c,r]);
      cells.sort(()=>Math.random()-.5);
      items=cells.slice(0,19).map((c,i)=>({e:pool[i], x:36+c[0]*73.5+(Math.random()*24-12), y:38+c[1]*62+(Math.random()*18-9), s:26+Math.random()*8, r:(Math.random()-.5)*.5}));
      const i=Math.random()*items.length|0, kind=['gone','swap','move'][Math.random()*3|0], it=items[i];
      tgt={i, kind, e2:pool[25], dx:(it.x>W/2?-1:1)*30, dy:(it.y>H/2?-1:1)*8};
      found=false; t0=performance.now(); phase=0; phT=t0;
      msg.textContent='Две картинки мигают по очереди. Чем они отличаются?'; msg.classList.remove('ok');
    }
    function scene(b){
      const gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#d9c8a3'); gr.addColorStop(1,'#b99a69'); g.fillStyle=gr; g.fillRect(0,0,W,H);
      g.textAlign='center'; g.textBaseline='middle';
      items.forEach((it,i)=>{
        let e=it.e, x=it.x, y=it.y;
        if(b && i===tgt.i){ if(tgt.kind==='gone') return; if(tgt.kind==='swap') e=tgt.e2; if(tgt.kind==='move'){ x+=tgt.dx; y+=tgt.dy; } }
        g.save(); g.translate(x,y); g.rotate(it.r); g.font=it.s+'px serif'; g.fillText(e,0,0); g.restore();
      });
      if(found){ const it=items[tgt.i]; g.strokeStyle='#ff2d6f'; g.lineWidth=4; g.beginPath(); g.arc(it.x+(tgt.kind==='move'?tgt.dx/2:0),it.y,30,0,7); g.stroke(); }
    }
    function frame(now){
      if(vis()){
        // phases: 0 = A, 1 = blank, 2 = B, 3 = blank
        const dur=(phase%2===0)?650:(flick&&!found?140:0);
        if(now-phT>=dur){ phase=(phase+1)%4; phT=now; }
        if(phase%2===1 && flick && !found){ g.fillStyle='#8c8c8c'; g.fillRect(0,0,W,H); } else scene(phase>=2);
      }
      requestAnimationFrame(frame);
    }
    cv.addEventListener('click',e=>{
      if(found) return;
      const r=cv.getBoundingClientRect(), x=(e.clientX-r.left)*W/r.width, y=(e.clientY-r.top)*H/r.height, it=items[tgt.i];
      const hit=Math.hypot(x-it.x,y-it.y)<40 || (tgt.kind==='move' && Math.hypot(x-it.x-tgt.dx,y-it.y-tgt.dy)<40);
      if(hit){ found=true; const s=((performance.now()-t0)/1000).toFixed(1).replace('.',',');
        const what=tgt.kind==='gone'?'предмет исчезал':tgt.kind==='swap'?'предмет подменяли':'предмет прыгал';
        msg.textContent=`Есть! Нашли за ${s} с: ${what}.`; msg.classList.add('ok'); fx(msg,'gold'); sayIt(`Есть! Нашли за ${s} секунды.`); }
      else { msg.textContent='Мимо. Ищите дальше!'; }
    });
    $('chgNew').onclick=make;
    $('chgFlick').onclick=()=>{ flick=!flick; $('chgFlick').textContent=flick?'Убрать мигание':'Вернуть мигание'; };
    make(); requestAnimationFrame(frame);
  });

  /* ---------- 4. Слепое пятно ---------- */
  safe('blind', function(){
    const cv=$('bsCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height; window.hiDPI(cv);
    const names=['точка','линия с разрывом','цветной фон']; let mode=0, left=false;
    function draw(){
      const d=+$('bsDist').value, cx=left?W-60:60, tx=left?cx-d:cx+d, y=H/2;
      g.fillStyle=mode===2?'#ffb300':'#f2f2f2'; g.fillRect(0,0,W,H);
      if(mode===1){ g.fillStyle='#d6002f'; g.fillRect(Math.min(cx,tx)+26,y-5,Math.abs(tx-cx)+60,10); g.fillStyle='#f2f2f2'; g.fillRect(tx-19,y-7,38,14); }
      else { g.fillStyle=mode===2?'#f2f2f2':'#111'; g.beginPath(); g.arc(tx,y,14,0,7); g.fill(); }
      g.strokeStyle='#111'; g.lineWidth=4; g.beginPath(); g.moveTo(cx-11,y); g.lineTo(cx+11,y); g.moveTo(cx,y-11); g.lineTo(cx,y+11); g.stroke();
      g.fillStyle=mode===2?'#5a3b00':'#777'; g.font='12px sans-serif'; g.textAlign=left?'right':'left'; g.textBaseline='alphabetic';
      g.fillText(left?'смотрите сюда левым глазом →':'← смотрите сюда правым глазом', left?cx-18:cx+18, y+34);
    }
    $('bsMode').onclick=()=>{ mode=(mode+1)%3; $('bsMode').textContent='Дальше: '+names[(mode+1)%3]; draw(); };
    $('bsEye').onclick=()=>{ left=!left; $('bsEye').textContent=left?'Для правого глаза':'Для левого глаза'; draw(); };
    $('bsDist').oninput=draw; draw();
  });

  /* ---------- 5. Silencing ---------- */
  safe('silencing', function(){
    const cv=$('silCanvas'), g=cv.getContext('2d'), W=cv.width; window.hiDPI(cv);
    const vis=window.watchVisible(cv), msg=$('silMsg'), dots=[];
    for(let i=0;i<120;i++){ let ok=false, d; for(let k=0;k<40&&!ok;k++){ const a=Math.random()*6.283, r=62+Math.random()*78; d={a,r,h:Math.random()*360,w:70+Math.random()*50};
        ok=dots.every(o=>{ const dx=Math.cos(o.a)*o.r-Math.cos(a)*r, dy=Math.sin(o.a)*o.r-Math.sin(a)*r; return dx*dx+dy*dy>15*15; }); }
      if(ok) dots.push(d); }
    let spin=false, auto=true, ang=0, last=performance.now(), sw=last, T=0;
    function label(){ msg.textContent=spin?'Кольцо крутится. Цвета ещё меняются?':'Точки стоят и меняют цвет'; $('silSpin').textContent=spin?'Остановить':'Крутить'; }
    function frame(now){
      const dt=Math.min(.05,(now-last)/1000); last=now;
      if(vis()){
        T+=dt; if(auto && now-sw>3600){ spin=!spin; sw=now; label(); }
        if(spin) ang+=dt*1.5;
        g.fillStyle='#808080'; g.fillRect(0,0,W,W);
        dots.forEach(d=>{ g.fillStyle=`hsl(${(d.h+T*d.w)%360},85%,55%)`; g.beginPath(); g.arc(W/2+Math.cos(d.a+ang)*d.r,W/2+Math.sin(d.a+ang)*d.r,6.5,0,7); g.fill(); });
        g.fillStyle='#fff'; g.beginPath(); g.arc(W/2,W/2,4,0,7); g.fill();
      } else sw=now;
      requestAnimationFrame(frame);
    }
    $('silSpin').onclick=()=>{ spin=!spin; auto=false; $('silAuto').textContent='Авто: выкл'; label(); };
    $('silAuto').onclick=()=>{ auto=!auto; sw=performance.now(); $('silAuto').textContent=auto?'Авто: вкл':'Авто: выкл'; };
    label(); requestAnimationFrame(frame);
  });

  /* ---------- 6. Dynamic Ebbinghaus ---------- */
  safe('ebbinghaus', function(){
    const cv=$('ebbCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height; window.hiDPI(cv);
    const vis=window.watchVisible(cv); let sur=true, rule=false, t0=performance.now();
    function frame(now){
      if(vis()){
        const t=(now-t0)/1000, ph=t*2*Math.PI/3.2, k=(Math.sin(ph)+1)/2;
        const cx=W/2+Math.sin(ph)*62, cy=H/2-Math.sin(ph)*38, R=21, r=7+k*27, orbit=R+9+r;
        g.fillStyle='#3d4250'; g.fillRect(0,0,W,H);
        if(sur){ g.fillStyle='#8fa6c4'; for(let i=0;i<7;i++){ const a=i*2*Math.PI/7+t*.25; g.beginPath(); g.arc(cx+Math.cos(a)*orbit,cy+Math.sin(a)*orbit,r,0,7); g.fill(); } }
        g.fillStyle='#ff8a1f'; g.beginPath(); g.arc(cx,cy,R,0,7); g.fill();
        if(rule){ g.strokeStyle='#fff'; g.lineWidth=1; g.setLineDash([4,3]); g.beginPath(); g.moveTo(cx-60,cy-R); g.lineTo(cx+60,cy-R); g.moveTo(cx-60,cy+R); g.lineTo(cx+60,cy+R); g.stroke(); g.setLineDash([]); }
      }
      requestAnimationFrame(frame);
    }
    $('ebbSur').onclick=()=>{ sur=!sur; $('ebbSur').textContent=sur?'Убрать соседей':'Вернуть соседей'; };
    $('ebbRule').onclick=()=>{ rule=!rule; $('ebbRule').textContent=rule?'Убрать линейку':'Линейка'; };
    requestAnimationFrame(frame);
  });

  /* ---------- 7. Bulge ---------- */
  safe('bulge', function(){
    const cv=$('bulCanvas'), g=cv.getContext('2d'), W=cv.width; window.hiDPI(cv);
    const N=15, S=W/N; let clean=false, hover=false, bx=7, by=7;
    function draw(){
      const off=clean||hover;
      for(let j=0;j<N;j++) for(let i=0;i<N;i++){
        const dark=(i+j)%2===0; g.fillStyle=dark?'#3b2d7a':'#efe6c8'; g.fillRect(i*S,j*S,S+.5,S+.5);
      }
      if(off) return;
      const q=5.2, m=1.3;
      for(let j=0;j<N;j++) for(let i=0;i<N;i++){
        const dx=i-bx, dy=j-by; if((dx===0&&dy===0)||dx*dx+dy*dy>42) continue;
        const dark=(i+j)%2===0; g.fillStyle=dark?'#efe6c8':'#3b2d7a';
        const x0=i*S+m, x1=(i+1)*S-m-q, y0=j*S+m, y1=(j+1)*S-m-q;
        let c;                                   // which two corners carry the small squares
        if(dx===0) c = dy<0 ? (dark?[[x0,y1],[x1,y1]]:[[x0,y1],[x1,y1]]) : [[x0,y0],[x1,y0]];
        else if(dy===0) c = dx<0 ? [[x1,y0],[x1,y1]] : [[x0,y0],[x0,y1]];
        else c = (dx*dy>0) ? [[x1,y0],[x0,y1]] : [[x0,y0],[x1,y1]];
        c.forEach(p=>g.fillRect(p[0],p[1],q,q));
      }
    }
    $('bulBtn').onclick=()=>{ clean=!clean; $('bulBtn').textContent=clean?'Вернуть квадратики':'Убрать квадратики'; draw(); };
    $('bulMove').onclick=()=>{ const P=[[7,7],[4,4],[10,5],[9,10],[5,10]]; let k=P.findIndex(p=>p[0]===bx&&p[1]===by); k=(k+1)%P.length; bx=P[k][0]; by=P[k][1]; draw(); };
    if(window.matchMedia && matchMedia('(hover:hover)').matches){
      cv.addEventListener('mouseenter',()=>{ if(cv.closest('.card').classList.contains('full')) return; hover=true; draw(); });
      cv.addEventListener('mouseleave',()=>{ hover=false; draw(); });
    }
    draw();
  });

  /* ---------- 8. Benham ---------- */
  safe('benham', function(){
    const cv=$('benCanvas'), g=cv.getContext('2d'), W=cv.width; window.hiDPI(cv);
    const vis=window.watchVisible(cv), R=118, K=3;
    const dc=document.createElement('canvas'); dc.width=dc.height=W*K; const d=dc.getContext('2d');
    d.scale(K,K); d.translate(W/2,W/2);
    d.fillStyle='#fff'; d.beginPath(); d.arc(0,0,R,0,7); d.fill();
    d.fillStyle='#000'; d.beginPath(); d.moveTo(0,0); d.arc(0,0,R,0,Math.PI); d.closePath(); d.fill();
    d.strokeStyle='#000'; d.lineWidth=3.2;
    for(let k=0;k<4;k++) for(let m=0;m<3;m++){ const r=R-12-k*26-m*7; d.beginPath(); d.arc(0,0,r,Math.PI+k*Math.PI/4,Math.PI+(k+1)*Math.PI/4); d.stroke(); }
    d.lineWidth=2; d.beginPath(); d.arc(0,0,R,0,7); d.stroke();
    let on=false, dir=1, ang=0, last=performance.now();
    function draw(){ g.fillStyle='#e9e9e9'; g.fillRect(0,0,W,W); g.save(); g.translate(W/2,W/2); g.rotate(ang); g.drawImage(dc,-W/2,-W/2,W,W); g.restore(); }
    function frame(now){
      const dt=Math.min(.05,(now-last)/1000); last=now;
      if(on && vis()){ ang+=dir*dt*2*Math.PI*(+$('benSp').value); draw(); }
      requestAnimationFrame(frame);
    }
    $('benGo').onclick=()=>{ on=!on; $('benGo').textContent=on?'■ Остановить':'▶ Раскрутить'; if(!on) draw(); };
    $('benDir').onclick=()=>{ dir=-dir; };
    draw(); requestAnimationFrame(frame);
  });

  /* ---------- 9. Missing square ---------- */
  safe('missing', function(){
    const svg=$('missSvg'), U=20, X=x=>10+x*U, Y=y=>15+(5-y)*U;
    const pts=a=>a.map(p=>X(p[0])+','+Y(p[1])).join(' ');
    let h='';
    for(let x=0;x<=13;x++) h+=`<line x1="${X(x)}" y1="${Y(0)}" x2="${X(x)}" y2="${Y(5)}" class="miss-grid"/>`;
    for(let y=0;y<=5;y++) h+=`<line x1="${X(0)}" y1="${Y(y)}" x2="${X(13)}" y2="${Y(y)}" class="miss-grid"/>`;
    h+=`<text id="missQ" x="${X(10.5)}" y="${Y(1.5)+5}" text-anchor="middle" class="miss-q">?</text>`;
    const P=[
      ['#e63946',[[0,0],[8,0],[8,3]],[5,2]],
      ['#2a6fdb',[[8,3],[13,3],[13,5]],[-8,-3]],
      ['#2aa84a',[[8,1],[11,1],[11,2],[13,2],[13,3],[8,3]],[-3,-1]],
      ['#f4a020',[[8,0],[13,0],[13,2],[11,2],[11,1],[8,1]],[0,0]]
    ];
    P.forEach((p,i)=>{ h+=`<polygon class="miss-p" data-i="${i}" points="${pts(p[1])}" fill="${p[0]}"/>`; });
    h+=`<g id="missTruth" class="miss-truth"><polygon points="${pts([[0,0],[8,3],[13,5],[5,2]])}"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(13)}" y2="${Y(5)}"/></g>`;
    svg.innerHTML=h;
    let b=false, truth=false;
    function apply(){
      svg.querySelectorAll('.miss-p').forEach(el=>{ const s=P[+el.dataset.i][2]; el.style.transform=b?`translate(${s[0]*U}px,${-s[1]*U}px)`:''; });
      svg.classList.toggle('b',b); svg.classList.toggle('truth',truth);
    }
    $('missGo').onclick=()=>{ b=!b; apply(); if(b) sayIt('Те же самые кусочки. Откуда дырка?'); };
    $('missShow').onclick=()=>{ truth=!truth; $('missShow').textContent=truth?'Спрятать обман':'Показать обман'; apply(); };
  });

  /* ---------- 10. Hering ---------- */
  safe('hering', function(){
    const cv=$('herCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height; window.hiDPI(cv);
    const vis=window.watchVisible(cv); let rays=true, fly=true, t0=performance.now(), T=0, last=t0;
    function frame(now){
      const dt=Math.min(.05,(now-last)/1000); last=now;
      if(vis()){
        if(fly) T+=dt;
        g.fillStyle='#f4f4f4'; g.fillRect(0,0,W,H);
        if(rays){
          g.strokeStyle='#111'; g.lineWidth=1.3;
          for(let i=0;i<40;i++){ const a=i*Math.PI/40; g.beginPath(); g.moveTo(W/2-Math.cos(a)*260,H/2-Math.sin(a)*260); g.lineTo(W/2+Math.cos(a)*260,H/2+Math.sin(a)*260); g.stroke(); }
          // "flying" dots that run from the centre outwards
          g.fillStyle='#111';
          for(let i=0;i<70;i++){ const a=i*2.399963, ph=((i*0.137+T*0.45)%1), r=ph*ph*210; g.beginPath(); g.arc(W/2+Math.cos(a)*r,H/2+Math.sin(a)*r,.6+ph*2.6,0,7); g.fill(); }
        }
        g.strokeStyle='#e0002d'; g.lineWidth=3.5;
        [-40,40].forEach(dx=>{ g.beginPath(); g.moveTo(W/2+dx,6); g.lineTo(W/2+dx,H-6); g.stroke(); });
      }
      requestAnimationFrame(frame);
    }
    $('herRays').onclick=()=>{ rays=!rays; $('herRays').textContent=rays?'Убрать лучи':'Вернуть лучи'; };
    $('herFly').onclick=()=>{ fly=!fly; $('herFly').textContent=fly?'Полёт: вкл':'Полёт: выкл'; };
    requestAnimationFrame(frame);
  });
});
})();
