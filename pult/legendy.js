/* Пульт иллюзий 2.1 - раздел 07: легендарные иллюзии (классика, которую знает весь мир).
   Подключается перед основным скриптом, после novoe.js. */
(function(){
'use strict';
const card = window.PultCard;
const cards = [

card({id:'c-shep', cls:'fs wide', t:'Столы Шепарда', sub:'Самая сильная иллюзия размера', tag:'ЛЕГЕНДА',
  st:'style="background:#f3efe4"', stage:'<svg id="shepSvg" class="lg-svg" viewBox="0 0 440 250"></svg>',
  hint:'Левый стол длинный и узкий, правый - почти квадратный. Правда? Нажмите "Проверить": я сниму столешницу с левого стола и положу на правый.',
  ctl:'<button class="btn lime" id="shepGo">Проверить</button><button class="btn" id="shepLegs">Убрать ножки</button>',
  secret:['Столешницы <b>абсолютно одинаковые</b> - это одна и та же фигура, повёрнутая на четверть оборота.',
    'Мозг не верит плоской картинке: он видит столы в комнате. Левый стол "уходит вдаль", а всё, что уходит вдаль, на картинке сжимается - значит, решает мозг, на самом деле он длиннее. Правый стол повёрнут боком, и его мозг "растягивает" в ширину.',
    'Иллюзию опубликовал американский психолог Роджер Шепард в 1990 году. Даже зная секрет, увидеть столы одинаковыми невозможно - попробуйте убрать ножки.']}),

card({id:'c-jas', t:'Иллюзия Ястрова', sub:'Какая дуга длиннее?', tag:'ЛЕГЕНДА',
  st:'style="background:#1b1d2b"', stage:'<svg id="jasSvg" class="lg-svg" viewBox="0 0 300 240"></svg>',
  hint:'Нижняя дуга заметно длиннее верхней. Нажмите "Поменять местами" - и длинной вдруг станет другая.',
  ctl:'<button class="btn lime" id="jasSwap">Поменять местами</button><button class="btn pink" id="jasLay">Наложить</button>',
  secret:['Дуги одинаковые до миллиметра. Какая бы ни оказалась снизу, она кажется больше.',
    'Мозг сравнивает не дуги целиком, а соседние края: короткий нижний край верхней дуги лежит рядом с длинным верхним краем нижней. Разница краёв и превращается в "разницу размеров".',
    'Иллюзию описал американский психолог Джозеф Ястров в 1892 году. Фокусники продают её как трюк "Бумеранги": артист "растягивает" бумеранг руками.']}),

card({id:'c-neck', t:'Куб Неккера', sub:'Один рисунок - два куба', tag:'ЛЕГЕНДА',
  st:'style="background:#f4f4f4"', stage:'<svg id="neckSvg" class="lg-svg" viewBox="0 0 300 260"></svg>',
  hint:'Смотрите на куб 10-20 секунд. Он сам <b>перевернётся</b>: то вы видите его сверху, то снизу. Кнопки подкрасят переднюю грань и помогут переключиться.',
  ctl:'<button class="btn" id="neckA">Вид сверху</button><button class="btn pink" id="neckB">Вид снизу</button><button class="btn lime" id="neckSpin">Вращать</button>',
  secret:['На бумаге нет никакой глубины - только 12 линий. У рисунка два одинаково правильных объёмных толкования, и мозг не может выбрать.',
    'Он берёт одно, а когда нейроны, которые его "держат", устают - перепрыгивает на второе. Увидеть оба сразу нельзя. Включите вращение: куб будет крутиться то в одну сторону, то в другую.',
    'Рисунок опубликовал швейцарский кристаллограф Луи Неккер в 1832 году - он заметил, что нарисованные кристаллы "выворачиваются" у него на глазах.']}),

card({id:'c-rubin', t:'Ваза или лица?', sub:'Ваза Рубина', tag:'ЛЕГЕНДА',
  st:'style="background:#111"', stage:'<svg id="rubSvg" class="lg-svg" viewBox="0 0 300 240"></svg>',
  hint:'Что на картинке: ваза или два человека, которые смотрят друг на друга? Попробуйте увидеть и то, и другое <b>одновременно</b>.',
  ctl:'<button class="btn" id="rubV">Подсветить вазу</button><button class="btn pink" id="rubF">Подсветить лица</button>',
  secret:['Увидеть вазу и лица одновременно не получится. Мозг каждую секунду решает, что в картинке "предмет", а что "фон". Граница может принадлежать только чему-то одному.',
    'Когда предмет - ваза, чёрное превращается в пустоту позади неё. Когда предмет - лица, пустотой становится белое.',
    'Картинку придумал датский психолог Эдгар Рубин в 1915 году. С неё начинаются все учебники о том, как мы видим.']}),

card({id:'c-kan', t:'Треугольник, которого нет', sub:'Треугольник Канижа', tag:'ЛЕГЕНДА',
  st:'style="background:#f4f4f4"', stage:'<svg id="kanSvg" class="lg-svg" viewBox="0 0 300 260"></svg>',
  hint:'Поверх трёх кружков лежит белый треугольник. Он даже <b>белее</b> бумаги вокруг. Нажмите "Повернуть кружки" - куда он денется?',
  ctl:'<button class="btn lime" id="kanTurn">Повернуть кружки</button><button class="btn" id="kanAuto">Крутить</button>',
  secret:['Треугольника нет. Есть три кружка с вырезами и три уголка. Вся "белая фигура" нарисована вашим мозгом.',
    'Мозгу проще объяснить картинку так: на кружках лежит треугольник и заслоняет их. Он достраивает края и даже добавляет яркости, чтобы фигура отделялась от фона. Стоит повернуть кружки - объяснение рушится, и треугольник гаснет.',
    'Фигуру придумал итальянский психолог Гаэтано Канижа в 1955 году.']}),

card({id:'c-white', t:'Два серых', sub:'Иллюзия Уайта', tag:'ЛЕГЕНДА',
  st:'style="background:#808080"', stage:'<canvas id="whCanvas" class="zoomable" width="300" height="240"></canvas>',
  hint:'Слева серые бруски светлые, справа - тёмные. Нажмите "Убрать полосы" и посмотрите, какого они цвета на самом деле.',
  ctl:'<button class="btn lime" id="whBtn">Убрать полосы</button>',
  secret:['Все серые бруски <b>одного и того же цвета</b>.',
    'Левые бруски лежат "на" чёрных полосах, и мозг сравнивает их с чёрным - они кажутся светлыми. Правые лежат на белых полосах и рядом с белым темнеют.',
    'Иллюзию открыл австралиец Майкл Уайт в 1979 году. Она поставила в тупик учёных: по старым теориям всё должно было быть наоборот.']}),

card({id:'c-pogg', t:'Сломанная линия', sub:'Иллюзия Поггендорфа', tag:'ЛЕГЕНДА',
  st:'style="background:#f4f4f4"', stage:'<svg id="poggSvg" class="lg-svg" viewBox="0 0 300 240"></svg>',
  hint:'Чёрная линия уходит за серую полосу. Какая линия справа - её продолжение: <b>красная или синяя</b>? Решите - и сделайте полосу прозрачной.',
  ctl:'<button class="btn lime" id="poggBtn">Сделать полосу прозрачной</button>',
  secret:['Продолжение - красная линия, хотя почти все выбирают синюю.',
    'Мозг плохо оценивает острые углы: он "расправляет" их, делает чуть больше. Из-за этого кажется, что линия подходит к полосе круче, чем на самом деле, и её продолжение хочется искать ниже.',
    'Иллюзию в 1860 году заметил немецкий физик Иоганн Поггендорф. Из-за неё хирурги и чертёжники иногда ошибаются на миллиметры.']}),

card({id:'c-van', cls:'fs wide', t:'Исчезающая линия', sub:'Геометрическое исчезновение', tag:'ЛЕГЕНДА',
  st:'style="background:#f4efe1"', stage:'<canvas id="vanCanvas" class="zoomable" width="440" height="230"></canvas>',
  hint:'Сосчитайте линии: их <b>десять</b>. Теперь я разрежу лист по косой и сдвину половинки. Сосчитайте снова. Какая линия пропала?',
  ctl:'<button class="btn lime" id="vanGo">Сдвинуть</button><button class="btn" id="vanCut">Показать разрез</button>',
  secret:['Не пропала ни одна. Косой разрез делит каждую линию на два куска разной длины. После сдвига верхний кусок каждой линии пристыковывается к нижнему куску соседней.',
    'Получается девять линий, но каждая <b>чуть длиннее</b> прежних - на одну девятую. Пропавшая линия "размазана" по остальным.',
    'На этом принципе американец Сэм Лойд в 1896 году построил головоломку "Прочь с Земли": китайских воинов было 13, а стало 12. Продано больше десяти миллионов штук. Так же устроен и "Исчезающий лепрекон".']}),

card({id:'c-wheel', t:'Колесо едет назад', sub:'Стробоскопический эффект', tag:'ЛЕГЕНДА',
  st:'style="background:#10121b"', stage:'<canvas id="whlCanvas" class="zoomable" width="260" height="260"></canvas><div class="n-msg" id="whlMsg"></div>',
  hint:'Колесо разгоняется всё время в одну сторону. Но в какой-то момент оно <b>остановится</b>, а потом закрутится назад. Включите красную спицу, чтобы увидеть правду.',
  ctl:'<button class="btn lime" id="whlGo">▶ Разгон</button><button class="btn pink" id="whlMark">Красная спица</button><input type="range" id="whlSp" min="0" max="6" step="0.02" value="1" title="Оборотов в секунду" style="flex:1;min-width:80px;accent-color:#2ff3ff">',
  secret:['Экран показывает не движение, а 60 отдельных картинок в секунду. Все спицы одинаковые, и мозг соединяет каждую спицу с <b>ближайшей</b> спицей на следующей картинке.',
    'Если за один кадр колесо поворачивается ровно на расстояние между спицами, каждая встаёт на место соседки - колесо "замирает". Если чуть меньше - ближайшей оказывается спица позади, и колесо "едет назад".',
    'Поэтому в кино колёса карет и винты вертолётов крутятся не в ту сторону. Красная спица ломает обман: её ни с чем не спутать.']})
];
window.PultInsert(`<div class="section-title" id="legendy"><b>07</b> Легендарные иллюзии - классика, которую знает весь мир</div><div class="grid">${cards.join('')}</div>`);

document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const sayIt = t => { try{ if(window.say) window.say(t); }catch(e){} };
  const safe = (name,fn) => { try{ fn(); }catch(e){ console.error('legendy:'+name, e); } };

  safe('shepard', function(){
    const svg=$('shepSvg'), P=[[0,0],[62,0],[110,-140],[48,-140]], A=[60,200], B=[232,96];
    const rot=p=>[-p[1],p[0]];                      // quarter turn
    const at=(o,p)=>(o[0]+p[0])+','+(o[1]+p[1]);
    const t1=P.map(p=>at(A,p)).join(' '), R=P.map(rot), t2=R.map(p=>at(B,p)).join(' ');
    const leg=(o,p,l)=>`<line class="lg-leg" x1="${o[0]+p[0]}" y1="${o[1]+p[1]}" x2="${o[0]+p[0]}" y2="${o[1]+p[1]+l}"/>`;
    svg.innerHTML=`<g id="shepLegG">${leg(A,P[0],40)+leg(A,P[1],40)+leg(A,P[2],40)+leg(B,R[1],40)+leg(B,R[2],40)+leg(B,R[3],40)}</g>
      <polygon points="${t1}" class="lg-top"/><polygon points="${t2}" class="lg-top"/>
      <polygon id="shepFly" points="${t1}" class="lg-fly" style="transform-origin:${A[0]}px ${A[1]}px"/>`;
    let on=false; const fly=$('shepFly');
    $('shepGo').onclick=()=>{ on=!on; fly.classList.add('show'); fly.style.transform=on?`translate(${B[0]-A[0]}px,${B[1]-A[1]}px) rotate(90deg)`:''; $('shepGo').textContent=on?'Вернуть':'Проверить'; if(on) sayIt('Столешницы совершенно одинаковые.'); };
    $('shepLegs').onclick=()=>{ const g=$('shepLegG'); g.classList.toggle('off'); $('shepLegs').textContent=g.classList.contains('off')?'Вернуть ножки':'Убрать ножки'; };
  });

  safe('jastrow', function(){
    const svg=$('jasSvg'), cx=150, cy=420, r1=250, r2=305, a=.33;
    const pt=(r,t)=>(cx+Math.sin(t)*r).toFixed(1)+','+(cy-Math.cos(t)*r).toFixed(1);
    const d=`M${pt(r2,-a)} A${r2},${r2} 0 0 1 ${pt(r2,a)} L${pt(r1,a)} A${r1},${r1} 0 0 0 ${pt(r1,-a)} Z`;
    svg.innerHTML=`<path id="jasA" class="lg-arc" d="${d}" fill="#ffc23b"/><path id="jasB" class="lg-arc" d="${d}" fill="#2ff3ff"/>`;
    let sw=false, lay=false; const A=$('jasA'), B=$('jasB');
    function apply(){ const lo=62; A.style.transform=`translateY(${lay?30:(sw?lo:0)}px)`; B.style.transform=`translateY(${lay?30:(sw?0:lo)}px)`; B.style.opacity=lay?.55:1; }
    $('jasSwap').onclick=()=>{ sw=!sw; lay=false; $('jasLay').textContent='Наложить'; apply(); };
    $('jasLay').onclick=()=>{ lay=!lay; $('jasLay').textContent=lay?'Разложить':'Наложить'; apply(); };
    apply();
  });

  safe('necker', function(){
    const svg=$('neckSvg'); let mode=0, spin=false, ang=.5, raf=0, last=0;
    function draw(){
      const c=Math.cos(ang), s=Math.sin(ang), V=[];
      for(let i=0;i<8;i++){ const x=(i&1?1:-1), y=(i&2?1:-1), z=(i&4?1:-1); const X=x*c+z*s, Z=-x*s+z*c; V.push([150+X*62+Z*26, 130+y*62-Z*22, Z]); }
      const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
      const F={1:[4,5,7,6],2:[0,1,3,2]};
      let h='';
      if(mode && !spin) h+=`<polygon points="${F[mode].map(i=>V[i][0].toFixed(1)+','+V[i][1].toFixed(1)).join(' ')}" fill="${mode===1?'#2ff3ff66':'#ff3fd866'}"/>`;
      E.forEach(e=>{ h+=`<line x1="${V[e[0]][0].toFixed(1)}" y1="${V[e[0]][1].toFixed(1)}" x2="${V[e[1]][0].toFixed(1)}" y2="${V[e[1]][1].toFixed(1)}" stroke="#111" stroke-width="3" stroke-linecap="round"/>`; });
      svg.innerHTML=h;
    }
    function frame(now){ if(!spin) return; ang+=Math.min(.05,(now-last)/1000)*.8; last=now; draw(); raf=requestAnimationFrame(frame); }
    $('neckA').onclick=()=>{ mode=mode===1?0:1; draw(); };
    $('neckB').onclick=()=>{ mode=mode===2?0:2; draw(); };
    $('neckSpin').onclick=()=>{ spin=!spin; $('neckSpin').textContent=spin?'■ Стоп':'Вращать'; if(spin){ last=performance.now(); raf=requestAnimationFrame(frame); } else { cancelAnimationFrame(raf); ang=.5; draw(); } };
    draw();
  });

  safe('rubin', function(){
    const svg=$('rubSvg'), cx=150;
    const prof=[[46,14],[40,44],[36,64],[15,86],[30,98],[23,108],[29,117],[22,127],[32,139],[27,158],[44,178],[52,226]];
    function side(sg){ let d=''; prof.forEach((p,i)=>{ const x=cx+sg*p[0]; if(!i){ d+=`${x},${p[1]}`; return; } const q=prof[i-1], mx=cx+sg*(q[0]+p[0])/2, my=(q[1]+p[1])/2; d+=` Q${cx+sg*q[0]},${q[1]} ${mx},${my}`; }); const l=prof[prof.length-1]; return d+` L${cx+sg*l[0]},${l[1]}`; }
    const L=side(-1), R=side(1);
    svg.innerHTML=`<rect width="300" height="240" id="rubBg" class="lg-fade" fill="#111"/>
      <path id="rubVase" class="lg-fade" fill="#f4f4f4" d="M0,0"/>`;
    // simpler and exact: build the vase from mirrored polylines
    const pts=[]; for(let i=0;i<=prof.length-1;i++){ pts.push([cx-prof[i][0],prof[i][1]]); }
    const pr=prof.slice().reverse().map(p=>[cx+p[0],p[1]]);
    const smooth=a=>{ let d=`M${a[0][0]},${a[0][1]}`; for(let i=1;i<a.length-1;i++){ const mx=(a[i][0]+a[i+1][0])/2, my=(a[i][1]+a[i+1][1])/2; d+=` Q${a[i][0]},${a[i][1]} ${mx},${my}`; } const l=a[a.length-1]; return d+` L${l[0]},${l[1]}`; };
    $('rubVase').setAttribute('d', smooth(pts)+' '+smooth(pr).replace('M','L')+' Z');
    const bg=$('rubBg'), v=$('rubVase');
    $('rubV').onclick=()=>{ bg.style.fill='#141627'; v.style.fill='#ffc23b'; };
    $('rubF').onclick=()=>{ bg.style.fill='#ff8bd8'; v.style.fill='#141627'; };
    svg.addEventListener('click',()=>{ bg.style.fill=''; v.style.fill=''; });
  });

  safe('kanizsa', function(){
    const svg=$('kanSvg'), C=[150,140], R=92, r=30; let h='', turned=false, auto=false, t=0, raf=0, last=0;
    const vx=k=>{ const a=-Math.PI/2+k*2*Math.PI/3; return [C[0]+Math.cos(a)*R, C[1]+Math.sin(a)*R]; };
    for(let k=0;k<3;k++){ const p=vx(k), a=Math.atan2(C[1]-p[1],C[0]-p[0])*180/Math.PI;
      // pac-man with a 60-degree mouth that looks at the centre
      const m=30*Math.PI/180, x1=p[0]+r*Math.cos(m), y1=p[1]+r*Math.sin(m), x2=p[0]+r*Math.cos(-m), y2=p[1]+r*Math.sin(-m);
      h+=`<g class="kan-p" data-a="${a}" style="transform-origin:${p[0]}px ${p[1]}px;transform:rotate(${a}deg)"><path d="M${p[0]},${p[1]} L${x1},${y1} A${r},${r} 0 1 1 ${x2},${y2} Z" fill="#111"/></g>`; }
    for(let k=0;k<3;k++){ const a=Math.PI/2+k*2*Math.PI/3, p=[C[0]+Math.cos(a)*R, C[1]+Math.sin(a)*R];
      const u=q=>{ const b=Math.atan2(C[1]-p[1],C[0]-p[0])+q; return (p[0]+Math.cos(b)*34)+','+(p[1]+Math.sin(b)*34); };
      h+=`<polyline points="${u(.52)} ${p[0]},${p[1]} ${u(-.52)}" fill="none" stroke="#111" stroke-width="2.5"/>`; }
    svg.innerHTML=h;
    const ps=[...svg.querySelectorAll('.kan-p')];
    const set=d=>ps.forEach((g,i)=>g.style.transform=`rotate(${+g.dataset.a+d*(i%2?-1:1)}deg)`);
    function frame(now){ if(!auto) return; t+=Math.min(.05,(now-last)/1000); last=now; set(Math.sin(t*1.2)*70+70); raf=requestAnimationFrame(frame); }
    $('kanTurn').onclick=()=>{ auto=false; cancelAnimationFrame(raf); $('kanAuto').textContent='Крутить'; svg.classList.remove('live'); turned=!turned; set(turned?75:0); };
    $('kanAuto').onclick=()=>{ auto=!auto; $('kanAuto').textContent=auto?'■ Стоп':'Крутить'; svg.classList.toggle('live',auto); if(auto){ last=performance.now(); raf=requestAnimationFrame(frame); } else { turned=false; set(0); } };
  });

  safe('white', function(){
    const cv=$('whCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height; window.hiDPI(cv);
    let k=1, target=1; const S=20;
    function draw(){
      const b=Math.round(128-128*k), w=Math.round(128+127*k);
      for(let i=0;i<H/S;i++){ g.fillStyle=i%2?`rgb(${w},${w},${w})`:`rgb(${b},${b},${b})`; g.fillRect(0,i*S,W,S); }
      g.fillStyle='#808080';
      for(let i=1;i<H/S-1;i++){ if(i%2===0) g.fillRect(52,i*S,70,S); else g.fillRect(178,i*S,70,S); }
    }
    function anim(){ k+=(target-k)*.12; if(Math.abs(target-k)<.004) k=target; draw(); if(k!==target) requestAnimationFrame(anim); }
    $('whBtn').onclick=()=>{ target=target?0:1; $('whBtn').textContent=target?'Убрать полосы':'Вернуть полосы'; anim(); };
    draw();
  });

  safe('poggendorff', function(){
    const svg=$('poggSvg'), k=1.05, x0=118, x1=182, y0=40;         // real line: y = y0 + k*(x-40)
    const Y=x=>y0+k*(x-40);
    svg.innerHTML=`<line x1="40" y1="${Y(40)}" x2="${x0}" y2="${Y(x0)}" stroke="#111" stroke-width="3"/>
      <line id="poggMid" x1="${x0}" y1="${Y(x0)}" x2="${x1}" y2="${Y(x1)}" stroke="#111" stroke-width="3" stroke-dasharray="5 4" opacity="0"/>
      <line x1="${x1}" y1="${Y(x1)}" x2="262" y2="${Y(262)}" stroke="#e0002d" stroke-width="3"/>
      <line x1="${x1}" y1="${Y(x1)-26}" x2="262" y2="${Y(262)-26}" stroke="#1f5fe0" stroke-width="3"/>
      <rect id="poggBar" class="lg-fade" x="${x0}" y="0" width="${x1-x0}" height="240" fill="#9a9a9a"/>`;
    let on=false;
    $('poggBtn').onclick=()=>{ on=!on; $('poggBar').style.opacity=on?.18:1; $('poggMid').style.opacity=on?1:0; $('poggBtn').textContent=on?'Вернуть полосу':'Сделать полосу прозрачной'; if(on) sayIt('Продолжение - красная линия.'); };
  });

  safe('vanish', function(){
    const cv=$('vanCanvas'), g=cv.getContext('2d'), W=cv.width, H=cv.height; window.hiDPI(cv);
    const N=10, s=36, x0=58, yt=62, yb=176, d=(yb-yt)/(N-1); let t=0, target=0, cut=false;
    const yc=k=>yb-k*d;
    function draw(){
      g.fillStyle='#f4efe1'; g.fillRect(0,0,W,H);
      const e=t*t*(3-2*t), sx=e*s, sy=-e*d;
      if(cut||e>0){ g.strokeStyle='#c9bfa0'; g.lineWidth=1; g.setLineDash([4,4]); g.beginPath(); g.moveTo(x0-22,yc(0)+d*22/s); g.lineTo(x0+(N-1)*s+22,yc(N-1)-d*22/s); g.stroke(); g.setLineDash([]); }
      g.lineCap='butt'; g.lineWidth=5;
      for(let k=0;k<N;k++){
        const x=x0+k*s;
        g.strokeStyle='#22306e'; g.beginPath(); g.moveTo(x,yc(k)); g.lineTo(x,yb); g.stroke();              // lower pieces stay
        g.strokeStyle=e>0&&e<1?'#b3261e':'#22306e'; g.beginPath(); g.moveTo(x+sx,yt+sy); g.lineTo(x+sx,yc(k)+sy); g.stroke();   // upper pieces slide along the cut
      }
      g.fillStyle='#22306e'; g.font='600 15px sans-serif'; g.textAlign='center';
      g.fillText(e<.5?'Линий: 10':'Линий: 9', W/2, H-14);
    }
    function anim(){ t+=(target>t?1:-1)*.02; if((target>t?target-t:t-target)<.021) t=target; draw(); if(t!==target) requestAnimationFrame(anim); }
    $('vanGo').onclick=()=>{ target=target?0:1; $('vanGo').textContent=target?'Вернуть':'Сдвинуть'; anim(); if(target) sayIt('Сосчитайте линии ещё раз.'); };
    $('vanCut').onclick=()=>{ cut=!cut; $('vanCut').textContent=cut?'Спрятать разрез':'Показать разрез'; draw(); };
    draw();
  });

  safe('wheel', function(){
    const cv=$('whlCanvas'), g=cv.getContext('2d'), W=cv.width; window.hiDPI(cv);
    const vis=window.watchVisible(cv), msg=$('whlMsg'), sp=$('whlSp'), N=12; let ang=0, run=false, mark=false, last=performance.now();
    function draw(){
      g.fillStyle='#10121b'; g.fillRect(0,0,W,W); g.save(); g.translate(W/2,W/2); g.rotate(ang);
      g.strokeStyle='#d9c27a'; g.lineWidth=9; g.beginPath(); g.arc(0,0,108,0,7); g.stroke();
      for(let i=0;i<N;i++){ g.rotate(2*Math.PI/N); g.strokeStyle=(mark&&i===0)?'#ff2d4f':'#efe6c8'; g.lineWidth=(mark&&i===0)?6:4; g.beginPath(); g.moveTo(14,0); g.lineTo(104,0); g.stroke(); }
      g.fillStyle='#d9c27a'; g.beginPath(); g.arc(0,0,15,0,7); g.fill(); g.restore();
    }
    function frame(now){
      const dt=Math.min(.05,(now-last)/1000); last=now;
      if(vis()){
        if(run){ let v=+sp.value+dt*.22; if(v>6) v=0; sp.value=v; }
        const v=+sp.value; ang+=dt*v*2*Math.PI; draw();
        const per=v*N/60, near=Math.round(per), off=per-near;       // spokes per frame on a 60 Hz screen
        msg.textContent=v.toFixed(1).replace('.',',')+' об/с'+(near>0&&Math.abs(off)<.035?' - замерло':(near>0&&off<0&&off>-.3?' - едет назад':''));
      }
      requestAnimationFrame(frame);
    }
    $('whlGo').onclick=()=>{ run=!run; $('whlGo').textContent=run?'■ Стоп':'▶ Разгон'; };
    $('whlMark').onclick=()=>{ mark=!mark; };
    requestAnimationFrame(frame);
  });
});
})();
