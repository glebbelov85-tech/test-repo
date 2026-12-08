/* Пульт иллюзий 2.1 - ещё семь фокусов компьютера (добавляются в раздел "Компьютер-фокусник").
   Подключается перед основным скриптом, после fokusy.js. */
(function(){
'use strict';
const card = window.PultCard;
const cards = [

card({id:'c-walk', cls:'', tc:'t-mind', tag:'ЛЕГЕНДА', t:'Я вижу, где ваш палец', sub:'Фокус Копперфильда сквозь экран',
  stage:'<div class="fk-box"><div class="fk-step" id="wkMsg"></div><div class="wk" id="wk"></div></div>',
  hint:'Поставьте палец на экран и ходите по картинкам, как я скажу. Я не вижу ваш палец - но <b>уберу все картинки, кроме той, на которой вы стоите</b>.',
  ctl:'<button class="btn lime" id="wkNext">Готово, дальше</button><button class="btn" id="wkNew">Заново</button>',
  secret:['Картинки лежат как клетки шахматной доски. Звери занимают "белые" клетки (углы и центр), вещи - "чёрные". Каждый шаг меняет цвет клетки.',
    'Вы начали со зверя. Значит, после нечётного числа шагов вы точно на вещи, после чётного - на звере. Я каждый раз убираю картинки того цвета, на котором вас <b>сейчас нет</b>.',
    'Картинок остаётся всё меньше, дорожка сужается, и последний шаг можно сделать только в центр.',
    'В 1990-е Дэвид Копперфильд показывал этот фокус по телевизору: миллионы зрителей водили пальцем по экрану, и у всех он "угадал".']}),

card({id:'c-27', cls:'wide', tc:'t-mind', tag:'КАРТЫ', t:'Карта на любимом месте', sub:'Фокус 27 карт Жергонна',
  stage:'<div class="fk-box"><div class="fk-inrow" id="c27Ask"><span>Ваше любимое число от 1 до 27:</span><input class="fk-in" id="c27In" inputmode="numeric" maxlength="2" value="7"><button class="btn lime" id="c27Start">Начать</button></div><div class="fk-step" id="c27Msg"></div><div class="c27" id="c27"></div></div>',
  hint:'Назовите любимое число и запомните любую карту. Три раза покажите, в каком она ряду, - и карта окажется в колоде <b>ровно на вашем месте</b>.',
  ctl:'<button class="btn" id="c27Again">Заново</button>',
  secret:['Это старший брат "Фокуса 21 карты". Каждый раз, собирая ряды, я кладу ваш ряд сверху, в середину или вниз - и этим двигаю карту.',
    'Ваше число минус один я перевожу в <b>троичную систему</b>: три цифры из нулей, единиц и двоек. Цифра 0 значит "ваш ряд сверху", 1 - "в середину", 2 - "вниз". Начинаю с последней цифры.',
    'Например, место 17: это 16, в троичной записи 121. Собираю ряды: в середину, вниз, в середину.',
    'Фокус разобрал французский математик Жозеф Жергонн ещё в 1813 году. С настоящей колодой он производит сильнейшее впечатление.']}),

card({id:'c-clock', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Волшебные часы', sub:'Стук по циферблату',
  stage:'<div class="fk-box"><div class="fk-step" id="ckMsg"></div><svg id="ckSvg" class="ck" viewBox="0 0 220 220"></svg></div>',
  hint:'Задумайте любой час от 1 до 12. При каждом моём стуке <b>считайте про себя</b>, начиная со следующего числа: задумали 5 - первый стук это "шесть". Когда дойдёте до 20 - жмите "Стоп".',
  ctl:'<button class="btn lime" id="ckTap">Стук</button><button class="btn pink" id="ckStop">Стоп! Двадцать</button><button class="btn" id="ckNew">Заново</button>',
  secret:['Первые семь стуков я делаю куда попало. Восьмой - всегда по числу 12, а дальше иду назад: 11, 10, 9...',
    'Если вы задумали, например, 5, то до двадцати вам нужно 15 стуков. Пятнадцатый стук - это семь шагов назад от 12, то есть как раз 5. Сумма задуманного числа и номера стука всегда равна 20.',
    'Вживую стучите карандашом по настоящим часам или по нарисованному циферблату.']}),

card({id:'c-kap', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Чёрная дыра чисел', sub:'Постоянная Капрекара 6174',
  stage:'<div class="fk-box"><div class="fk-inrow"><input class="fk-in wide" id="kapIn" inputmode="numeric" maxlength="4" value="2026"><button class="btn lime" id="kapGo">Бросить в дыру</button></div><div class="fk-lines kap" id="kapOut"></div></div>',
  hint:'Впишите любое четырёхзначное число (только не из одинаковых цифр). Расставим цифры по убыванию и по возрастанию, вычтем - и так несколько раз. Куда бы вы ни целились, попадёте в <b>одно и то же число</b>.',
  ctl:'<button class="btn" id="kapRnd">Случайное число</button>',
  secret:['Любое четырёхзначное число не больше чем за 7 шагов превращается в <b>6174</b> - и застревает там навсегда: 7641 − 1467 = 6174.',
    'Это открыл индийский учитель математики Даттатрея Капрекар в 1949 году. Почему именно 6174 - красивого объяснения нет: просто так устроены числа.',
    'У трёхзначных чисел своя "чёрная дыра" - 495. Проверьте на бумаге.']}),

card({id:'c-think', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Задумай число', sub:'Я знаю ответ',
  stage:'<div class="fk-box"><div class="fk-step" id="thMsg"></div><div class="fk-reveal" id="thOut"></div></div>',
  hint:'Задумайте любое число и считайте в уме. Число у каждого своё, а ответ я назову <b>один на всех</b>. Каждый раз фокус новый.',
  ctl:'<button class="btn lime" id="thNext">Дальше</button><button class="btn" id="thNew">Другой фокус</button>',
  secret:['Задуманное число в конце всегда вычитается и исчезает. Остаётся только то, что добавил я.',
    'Запишите задуманное число буквой x и проделайте шаги: например, (2x + 10) : 2 − x = x + 5 − x = 5. Какой x ни возьми, ответ 5.',
    'Придумайте свою цепочку: главное - в конце убрать x столько раз, сколько вы его взяли.']}),

card({id:'c-coins', cls:'', tc:'t-mind', tag:'ЛОГИКА', t:'Монеты и повязка', sub:'Чётность',
  stage:'<div class="fk-box"><div class="fk-step" id="cnMsg"></div><div class="cn" id="cn"></div></div>',
  hint:'Я "завяжу глаза". Переворачивайте любые монеты сколько хотите, только каждый раз говорите "Оп!". Потом накройте одну монету рукой - и я скажу, <b>орёл под рукой или решка</b>.',
  ctl:'<button class="btn lime" id="cnGo">Завязать глаза</button><button class="btn pink" id="cnCover">Накрываю монету</button><button class="btn" id="cnNew">Заново</button>',
  secret:['До повязки я запоминаю одно: чётное или нечётное число орлов лежит на столе.',
    'Каждый переворот меняет число орлов ровно на один - чётное становится нечётным и наоборот. Я считаю ваши "Оп!" и знаю, какой стала чётность.',
    'Сняв повязку, я считаю орлов среди открытых монет. Если чётность не сходится - под рукой орёл, если сходится - решка.',
    'Вживую фокусник отворачивается по-настоящему. Монеты, спички, игральные карты - подойдёт всё, у чего две стороны.']}),

card({id:'c-dice', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Башня из кубиков', sub:'Рентгеновский взгляд',
  stage:'<div class="fk-box"><div class="fk-step" id="dcMsg"></div><div class="dc" id="dc"></div></div>',
  hint:'Три кубика стоят башней. Пять граней спрятаны: низ каждого кубика и верх двух нижних. Я вижу только верхушку - и назову <b>сумму всех спрятанных граней</b>.',
  ctl:'<button class="btn lime" id="dcRoll">Бросить кубики</button><button class="btn pink" id="dcShow">Сумма спрятанных?</button>',
  secret:['У любого игрального кубика числа на противоположных гранях в сумме дают <b>7</b>: 1 и 6, 2 и 5, 3 и 4.',
    'Значит, верх и низ трёх кубиков вместе - это 7 + 7 + 7 = 21. Единственная грань, которая не спрятана, - самая верхняя. Вычитаю её из 21.',
    'Вживую отвернитесь, пусть зритель сам построит башню. Потом взгляните на верхушку и объявите сумму.']})
];
document.querySelector('#avto + .grid').insertAdjacentHTML('beforeend', cards.join(''));

document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const sayIt = t => { try{ if(window.say) window.say(t); }catch(e){} };
  const fx = (el,kind) => { try{ if(window.Magia) window.Magia.burstEl(el,kind); }catch(e){} };
  const chime = () => { try{ if(window.Magia) window.Magia.chime(); }catch(e){} };
  const safe = (name,fn) => { try{ fn(); }catch(e){ console.error('fokusy2:'+name, e); } };
  const shuffle = a => { for(let i=a.length-1;i>0;i--){ const j=Math.random()*(i+1)|0; [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const isRed = s => s==='♥'||s==='♦';
  const pc = (c,cls) => `<div class="pc ${isRed(c.s)?'red':'blk'} ${cls||''}"><span>${c.r}</span><span>${c.s}</span></div>`;
  const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'], SUITS=['♣','♦','♥','♠'];

  /* ---------- Copperfield walk ---------- */
  safe('walk', function(){
    const box=$('wk'), msg=$('wkMsg'), next=$('wkNext');
    const AN='🐱 🐶 🦊 🐼 🐸 🦁 🐵 🐰 🦉 🐷'.split(' '), TH='🚗 🎩 ⚽ 🔑 🎈 ⏰ 📕 🍎 🎺 🧲'.split(' ');
    const PLAN=[[5,[0,8]],[3,[1,7]],[3,[2,6]],[1,[3,5]]]; let st=0, em=[];
    function make(){ const a=shuffle(AN.slice()), t=shuffle(TH.slice()); em=[]; for(let i=0;i<9;i++) em.push(i%2===0?a.pop():t.pop());
      box.innerHTML=em.map(e=>`<div>${e}</div>`).join(''); st=0; next.disabled=false; next.textContent='Готово, дальше';
      msg.innerHTML='Поставьте палец на любого <b>зверя</b>. Шаг - это переход на соседнюю картинку вверх, вниз, влево или вправо (не наискосок).'; }
    function ask(){ const p=PLAN[st-1]; msg.innerHTML=`Сделайте <b>${p[0]} ${p[0]===1?'шаг':p[0]<5?'шага':'шагов'}</b> в любую сторону. На убранные клетки ходить нельзя.`; sayIt(msg.textContent); }
    next.onclick=()=>{
      if(st>0 && st<=PLAN.length){ PLAN[st-1][1].forEach(i=>box.children[i].classList.add('gone')); }
      if(st===PLAN.length){ const c=box.children[4]; c.classList.add('win'); next.disabled=true; fx(c,'gold'); chime();
        msg.innerHTML=`Я убрал лишнее - вас там не было. Ваш палец стоит на картинке <b>${em[4]}</b>!`; sayIt('Ваш палец стоит в самом центре!'); st++; return; }
      st++; ask();
    };
    $('wkNew').onclick=make; make();
  });

  /* ---------- 27 cards ---------- */
  safe('c27', function(){
    const box=$('c27'), msg=$('c27Msg'), ask=$('c27Ask'); let D=[], n=1, round=0, dig=[];
    function deal(){ box.innerHTML=[0,1,2].map(r=>`<div class="c27-row" data-r="${r}"><i>${r+1}</i>${D.filter((_,i)=>i%3===r).map((c,k)=>pc(c,'s c27-in" style="animation-delay:'+((k*3+r)*.02)+'s')).join('')}</div>`).join(''); }
    function reset(){ box.innerHTML=''; ask.classList.remove('hidden'); msg.innerHTML=''; round=0; }
    $('c27Start').onclick=()=>{
      n=parseInt($('c27In').value,10); if(!(n>=1&&n<=27)){ msg.textContent='Нужно число от 1 до 27.'; return; }
      const d=[]; SUITS.forEach(s=>RANKS.forEach(r=>d.push({r,s}))); D=shuffle(d).slice(0,27);
      let m=n-1; dig=[m%3,(m/3|0)%3,(m/9|0)%3]; round=1; ask.classList.add('hidden'); deal();
      msg.innerHTML='Запомните любую карту. В каком она ряду? <b>Нажмите на этот ряд.</b> (Раз первый из трёх.)';
    };
    box.addEventListener('click',e=>{
      const row=e.target.closest('.c27-row'); if(!row||round<1||round>3) return;
      const r=+row.dataset.r, piles=[0,1,2].map(q=>D.filter((_,i)=>i%3===q)), others=[0,1,2].filter(q=>q!==r), order=[];
      const pos=dig[round-1]; let o=0; for(let p=0;p<3;p++) order.push(p===pos?r:others[o++]);
      D=[].concat(...order.map(q=>piles[q])); round++;
      if(round<=3){ deal(); msg.innerHTML=`Собрал и разложил заново. В каком ряду карта теперь? (Раз ${round===2?'второй':'третий'}.)`; return; }
      const c=D[n-1];
      box.innerHTML=`<div class="c27-fin">${D.map((x,i)=>i===n-1?pc(x,'s win'):`<div class="pc s back${i<n-1?' cnt':''}" style="animation-delay:${i*.06}s"></div>`).join('')}</div>`;
      msg.innerHTML=`Считаю сверху... Карта номер <b>${n}</b> - это <b>${c.r}${c.s}</b>. Ваша?`;
      setTimeout(()=>{ const w=box.querySelector('.win'); if(w){ fx(w,'gold'); chime(); } }, n*60+200); sayIt('Ваша карта лежит на месте номер '+n+'.');
    });
    $('c27Again').onclick=reset; reset();
  });

  /* ---------- clock ---------- */
  safe('clock', function(){
    const svg=$('ckSvg'), msg=$('ckMsg'); let tap=0, cur=0, done=false;
    function draw(){
      let h='<circle cx="110" cy="110" r="104" class="ck-face"/>';
      for(let i=1;i<=12;i++){ const a=i*Math.PI/6, x=110+Math.sin(a)*82, y=110-Math.cos(a)*82;
        h+=`<g class="ck-n${cur===i?' on':''}${done&&cur===i?' win':''}"><circle cx="${x}" cy="${y}" r="16"/><text x="${x}" y="${y+6}" text-anchor="middle">${i}</text></g>`; }
      if(cur){ const a=cur*Math.PI/6; h+=`<line x1="110" y1="110" x2="${110+Math.sin(a)*58}" y2="${110-Math.cos(a)*58}" class="ck-hand"/>`; }
      h+='<circle cx="110" cy="110" r="6" fill="#ffd66b"/>'; svg.innerHTML=h;
    }
    function reset(){ tap=0; cur=0; done=false; msg.innerHTML='Задумали час? Жмите "Стук" и считайте про себя.'; draw(); }
    $('ckTap').onclick=()=>{ if(done) return; tap++; if(tap<8){ let k; do{ k=1+(Math.random()*12|0); }while(k===cur); cur=k; } else cur=12-(tap-8);
      if(cur<1){ msg.innerHTML='Вы уже должны были дойти до двадцати. Давайте заново.'; done=true; draw(); return; }
      msg.innerHTML=`Стук номер ${tap}...`; draw(); };
    $('ckStop').onclick=()=>{ if(done||!tap) return; done=true;
      if(tap<8){ msg.innerHTML='Слишком рано: так получилось бы число больше 12. Попробуйте заново и считайте внимательно.'; draw(); return; }
      draw(); msg.innerHTML=`Вы задумали <b>${cur}</b>!`; const w=svg.querySelector('.win'); if(w) fx(w,'gold'); chime(); sayIt('Вы задумали '+cur+'!'); };
    $('ckNew').onclick=reset; reset();
  });

  /* ---------- Kaprekar ---------- */
  safe('kaprekar', function(){
    const out=$('kapOut'); let run=0;
    function go(){
      let s=$('kapIn').value.replace(/\D/g,'').padStart(4,'0').slice(-4); const id=++run; out.innerHTML='';
      if(new Set(s).size<2){ out.textContent='Нужны хотя бы две разные цифры.'; return; }
      const rows=[]; let x=s, guard=0;
      while(x!=='6174' && guard++<8){ const hi=x.split('').sort().reverse().join(''), lo=x.split('').sort().join(''); const y=String(+hi-+lo).padStart(4,'0'); rows.push(`${hi} − ${lo} = <b>${y}</b>`); x=y; }
      if(!rows.length) rows.push('7641 − 1467 = <b>6174</b>');
      rows.forEach((r,i)=>setTimeout(()=>{ if(id!==run) return; out.insertAdjacentHTML('beforeend',`<div><i>${i+1}</i>${r}</div>`);
        if(i===rows.length-1){ out.insertAdjacentHTML('beforeend',`<div class="fin">Попали в 6174 за ${rows.length} ${rows.length===1?'шаг':rows.length<5?'шага':'шагов'}. Дальше оно не меняется.</div>`); fx(out,'gold'); chime(); sayIt('Шесть тысяч сто семьдесят четыре. Отсюда не выбраться.'); } }, 200+i*650));
    }
    $('kapGo').onclick=go; $('kapIn').addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
    $('kapRnd').onclick=()=>{ let v; do{ v=String(1000+(Math.random()*9000|0)); }while(new Set(v).size<2); $('kapIn').value=v; go(); };
  });

  /* ---------- think of a number ---------- */
  safe('think', function(){
    const msg=$('thMsg'), out=$('thOut'), next=$('thNext'); let steps=[], ans=0, i=0;
    function make(){
      const k=Math.random()*3|0; let a, b;
      if(k===0){ a=2*(3+(Math.random()*8|0)); steps=['Умножьте его на 2.',`Прибавьте ${a}.`,'Разделите на 2.','Вычтите число, которое задумали.']; ans=a/2; }
      else if(k===1){ a=3*(2+(Math.random()*6|0)); steps=['Умножьте его на 3.',`Прибавьте ${a}.`,'Разделите на 3.','Вычтите число, которое задумали.']; ans=a/3; }
      else { a=6+(Math.random()*9|0); b=2*(1+(Math.random()*4|0)); steps=[`Прибавьте к нему ${a}.`,'Умножьте на 2.',`Вычтите ${b}.`,'Разделите на 2.','Вычтите число, которое задумали.']; ans=a-b/2; }
      steps.unshift('Задумайте любое число. Можно большое.'); i=0; out.innerHTML=''; next.disabled=false; next.textContent='Дальше'; show();
    }
    function show(){ msg.innerHTML=`<i>Шаг ${i+1} из ${steps.length}</i>${steps[i]}`; sayIt(steps[i]); }
    next.onclick=()=>{ if(i<steps.length-1){ i++; show(); if(i===steps.length-1) next.textContent='Узнать ответ'; return; }
      next.disabled=true; msg.innerHTML='У вас получилось...'; out.innerHTML=`<b class="fk-digit">${ans}</b>`; fx(out,'gold'); chime(); sayIt('У вас получилось '+ans+'.'); };
    $('thNew').onclick=make; make();
  });

  /* ---------- coins ---------- */
  safe('coins', function(){
    const box=$('cn'), msg=$('cnMsg'); let c=[], par=0, flips=0, st=0, covered=-1;
    function draw(){ box.innerHTML=c.map((h,i)=>`<button class="${h?'h':'t'}${i===covered?' cov':''}" data-i="${i}"><span>${i===covered?'✋':(h?'О':'Р')}</span></button>`).join('');
      $('cnGo').disabled=st!==0; $('cnCover').disabled=st!==1; box.classList.toggle('blind',st===1||st===2); }
    function reset(){ c=Array.from({length:8},()=>Math.random()<.5?1:0); st=0; flips=0; covered=-1; msg.innerHTML='Вот восемь монет: О - орёл, Р - решка. Я посмотрел и готов завязать глаза.'; draw(); }
    $('cnGo').onclick=()=>{ par=c.reduce((a,b)=>a+b,0)%2; st=1; msg.innerHTML='🙈 Глаза завязаны. Нажимайте на монеты - они переворачиваются. Я слышу только "Оп!".'; draw(); };
    $('cnCover').onclick=()=>{ st=2; msg.innerHTML=`Вы сказали "Оп!" ${flips} раз. Теперь нажмите на монету, которую накрываете рукой.`; draw(); };
    box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const i=+b.dataset.i;
      if(st===1){ c[i]^=1; flips++; draw(); box.children[i].classList.add('flip'); msg.innerHTML=`🙈 Оп! (уже ${flips})`; }
      else if(st===2){ covered=i; st=3; draw();
        const seen=c.reduce((a,b,k)=>a+(k===i?0:b),0)%2, now=(par+flips)%2, head=seen!==now;
        msg.innerHTML=`Снимаю повязку... Под рукой <b>${head?'орёл':'решка'}</b>!`; sayIt('Под рукой '+(head?'орёл':'решка')+'!');
        setTimeout(()=>{ covered=-1; draw(); const el=box.children[i]; el.classList.add('win'); fx(el,'gold'); chime(); },1500); }
    });
    $('cnNew').onclick=reset; reset();
  });

  /* ---------- dice tower ---------- */
  safe('dice', function(){
    const box=$('dc'), msg=$('dcMsg'); let d=[], shown=false;
    const PIP={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
    const face=(n,cls)=>`<div class="die ${cls||''}">${Array.from({length:9},(_,i)=>`<i class="${PIP[n].includes(i)?'on':''}"></i>`).join('')}</div>`;
    function draw(){
      box.classList.toggle('open',shown);
      box.innerHTML=d.map((t,k)=>`<div class="dc-lvl"><span class="dc-cap">${shown||k===0?'верх':''}</span>${shown||k===0?face(t):'<div class="die q">?</div>'}<span class="dc-plus">${shown?'+':''}</span>${shown?face(7-t,'low'):'<div class="die q low">?</div>'}<span class="dc-cap">${shown?'низ = 7':''}</span></div>`).join('');
    }
    function roll(){ d=[1,2,3].map(()=>1+(Math.random()*6|0)); shown=false; draw(); msg.innerHTML='Башня построена. Я вижу только верхнюю грань верхнего кубика. Знак "?" - спрятанные грани.'; $('dcShow').disabled=false; }
    $('dcRoll').onclick=roll;
    $('dcShow').onclick=()=>{ if(shown) return; const s=21-d[0]; shown=true; draw(); $('dcShow').disabled=true;
      msg.innerHTML=`Сумма пяти спрятанных граней - <b>${s}</b>. Проверяйте: 21 − ${d[0]} = ${s}.`; fx(box,'gold'); chime(); sayIt('Сумма спрятанных граней '+s+'.'); };
    roll();
  });
});
})();
