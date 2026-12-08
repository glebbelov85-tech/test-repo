/* Пульт иллюзий 2.1 - раздел 09: загадки, парадоксы и головоломки.
   Подключается перед основным скриптом, после fokusy2.js. */
(function(){
'use strict';
const card = window.PultCard;
const cards = [

card({id:'c-monty', cls:'wide', tc:'t-mind', tag:'ПАРАДОКС', t:'Три двери', sub:'Парадокс Монти Холла',
  stage:'<div class="fk-box"><div class="fk-step" id="mhMsg"></div><div class="mh" id="mh"></div><div class="mh-stat" id="mhStat"></div></div>',
  hint:'За одной дверью приз, за двумя - козы. Выберите дверь. Ведущий, который знает, где приз, откроет одну из оставшихся с козой и предложит <b>поменять выбор</b>. Менять или нет?',
  ctl:'<button class="btn lime" id="mhSwap">Меняю дверь</button><button class="btn pink" id="mhStay">Остаюсь</button><button class="btn" id="mhAuto">Сыграть 1000 раз</button>',
  secret:['Менять выгодно: кто меняет дверь, выигрывает в <b>двух случаях из трёх</b>. Кто остаётся - только в одном из трёх.',
    'Ваш первый выбор верен с шансом 1/3. Значит, с шансом 2/3 приз за одной из двух других дверей. Ведущий любезно убирает из них пустую - и все эти 2/3 достаются оставшейся двери.',
    'Представьте 100 дверей: вы выбрали одну, ведущий открыл 98 пустых и оставил одну закрытую. Теперь поменяли бы?',
    'В 1990 году эту задачу напечатал американский журнал. В редакцию пришло десять тысяч писем - в том числе от профессоров математики - с требованием исправить "ошибку". Ошибались профессора.']}),

card({id:'c-bday', cls:'', tc:'t-mind', tag:'ПАРАДОКС', t:'Дни рождения', sub:'Парадокс 23 человек',
  stage:'<div class="fk-box"><div class="fk-inrow"><span>В компании</span><input type="range" id="bdN" min="2" max="70" value="23" style="width:130px;accent-color:#ffd66b"><b id="bdNum">23</b></div><div class="fk-reveal" id="bdP"></div><div class="bd" id="bd"></div><div class="fk-step small" id="bdMsg"></div></div>',
  hint:'Сколько человек нужно собрать, чтобы у двоих из них скорее всего совпал день рождения? Сто? Двести? Подвигайте ползунок и соберите пару компаний.',
  ctl:'<button class="btn lime" id="bdGo">Собрать компанию</button><button class="btn" id="bdMany">Собрать 1000 компаний</button>',
  secret:['Достаточно <b>23 человек</b> - и шанс совпадения уже больше половины. В классе из 30 учеников - 70 процентов, а среди 60 человек совпадение есть почти наверняка.',
    'Мы невольно думаем: "совпадёт ли кто-то со мной?" Но совпасть могут любые двое. Среди 23 человек целых 253 разные пары - и у каждой свой шанс.',
    'Проверьте в своём классе или среди друзей в соцсети. Из-за этого же эффекта "невероятные совпадения" случаются гораздо чаще, чем кажется.']}),

card({id:'c-hanoi', cls:'', tc:'t-mind', tag:'ГОЛОВОЛОМКА', t:'Ханойская башня', sub:'Легенда о конце света',
  stage:'<div class="fk-box"><div class="fk-step small" id="hnMsg"></div><div class="hn" id="hn"></div></div>',
  hint:'Перенесите башню на правый стержень. Брать можно только <b>верхний диск</b>, и нельзя класть большой на маленький. Нажмите на стержень, чтобы взять диск, потом - куда положить.',
  ctl:'<button class="btn" id="hnLess">Дисков меньше</button><button class="btn" id="hnMore">Дисков больше</button><button class="btn lime" id="hnSolve">Показать решение</button>',
  secret:['Самое короткое решение для 3 дисков - 7 ходов, для 4 - 15, для 5 - 31. Каждый новый диск удваивает работу: ходов нужно 2 в степени "число дисков" минус один.',
    'Правило: чтобы перенести башню, перенесите всё, кроме нижнего диска, на запасной стержень, затем переложите нижний диск и верните остальное на него. Самый маленький диск ходит через раз и всегда по кругу в одну сторону.',
    'По легенде, монахи в храме перекладывают башню из 64 золотых дисков, и когда закончат - наступит конец света. Даже по ходу в секунду им нужно 585 миллиардов лет. Головоломку и легенду придумал французский математик Эдуард Люка в 1883 году.']}),

card({id:'c-river', cls:'', tc:'t-mind', tag:'ГОЛОВОЛОМКА', t:'Волк, коза и капуста', sub:'Загадке больше тысячи лет',
  stage:'<div class="fk-box"><div class="fk-step small" id="rvMsg"></div><div class="rv" id="rv"></div></div>',
  hint:'Перевезите всех на правый берег. В лодку, кроме крестьянина, помещается только <b>один</b> пассажир. Без присмотра волк съест козу, а коза - капусту. Нажимайте на пассажира, чтобы посадить или высадить.',
  ctl:'<button class="btn lime" id="rvGo">Плыть ⛵</button><button class="btn" id="rvNew">Заново</button>',
  secret:['Решение в 7 рейсов: везём козу. Возвращаемся пустыми. Везём волка - и <b>забираем козу обратно</b>. Оставляем козу, везём капусту. Возвращаемся пустыми. Везём козу.',
    'Хитрость в том, что козу приходится везти назад. Нам кажется, что двигаться можно только вперёд, - поэтому загадка и трудна.',
    'Задача записана в сборнике "Задачи для оттачивания ума юношей" монаха Алкуина - учителя при дворе Карла Великого, около 800 года.']}),

card({id:'c-rid', cls:'wide', tc:'t-mind', tag:'ЛОВУШКИ', t:'Загадки с подвохом', sub:'Первый ответ почти всегда неверный',
  stage:'<div class="fk-box"><div class="rd" id="rd"><div class="rd-in"><div class="rd-q" id="rdQ"></div><div class="rd-a" id="rdA"></div></div></div><div class="fk-step small" id="rdN"></div></div>',
  hint:'Не спешите. Сначала ответьте вслух, потом переворачивайте карточку. Сколько раз вы попадётесь?',
  ctl:'<button class="btn" id="rdPrev">◀</button><button class="btn lime" id="rdFlip">Перевернуть</button><button class="btn" id="rdNext">▶</button>',
  secret:['В мозге работают две системы. Быстрая отвечает мгновенно и без усилий - по привычке и по ассоциации. Медленная считает и проверяет, но ленится включаться.',
    'Эти загадки устроены так, что у быстрой системы уже есть готовый "очевидный" ответ - и он неверный. Чтобы не попасться, нужно на секунду остановиться и включить медленную.',
    'За исследование таких ошибок психолог Даниэль Канеман получил Нобелевскую премию. На той же слабости - "и так всё ясно" - держится каждый фокус.']})
];
window.PultInsert(`<div class="section-title" id="zagadki"><b>09</b> Загадки, парадоксы и головоломки</div><div class="grid">${cards.join('')}</div>`);

document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const sayIt = t => { try{ if(window.say) window.say(t); }catch(e){} };
  const fx = (el,kind) => { try{ if(window.Magia) window.Magia.burstEl(el,kind); }catch(e){} };
  const chime = () => { try{ if(window.Magia) window.Magia.chime(); }catch(e){} };
  const safe = (name,fn) => { try{ fn(); }catch(e){ console.error('zagadki:'+name, e); } };

  /* ---------- Monty Hall ---------- */
  safe('monty', function(){
    const box=$('mh'), msg=$('mhMsg'), stat=$('mhStat'); let prize=0, pick=-1, open=-1, st=0;
    const S={sw:[0,0], st:[0,0]};                                  // [wins, games]
    function stats(){ const p=a=>a[1]?Math.round(a[0]/a[1]*100):0;
      stat.innerHTML=`<div><span>Меняли дверь: ${S.sw[0]} из ${S.sw[1]}</span><i><b style="width:${p(S.sw)}%;background:var(--lime)"></b></i><em>${p(S.sw)}%</em></div>
        <div><span>Оставались: ${S.st[0]} из ${S.st[1]}</span><i><b style="width:${p(S.st)}%;background:var(--pink)"></b></i><em>${p(S.st)}%</em></div>`; }
    function draw(all){ box.innerHTML=[0,1,2].map(i=>{ const op=all||i===open; return `<button class="mh-d${op?' open':''}${i===pick?' pick':''}" data-i="${i}"><span class="mh-in">${i===prize?'🏆':'🐐'}</span><span class="mh-door">${i+1}</span></button>`; }).join('');
      $('mhSwap').disabled=$('mhStay').disabled=st!==1; }
    function reset(){ prize=Math.random()*3|0; pick=-1; open=-1; st=0; msg.innerHTML='Выберите дверь.'; draw(); }
    box.addEventListener('click',e=>{ const b=e.target.closest('.mh-d'); if(!b) return; if(st>=2){ reset(); return; } if(st!==0) return;
      pick=+b.dataset.i; const c=[0,1,2].filter(i=>i!==pick&&i!==prize); open=c[Math.random()*c.length|0]; st=1; draw();
      msg.innerHTML=`Вы выбрали дверь ${pick+1}. Ведущий открыл дверь ${open+1} - там коза. <b>Поменяете выбор?</b>`; sayIt('Ведущий открыл дверь с козой. Поменяете выбор?'); });
    function end(sw){ if(st!==1) return; if(sw) pick=[0,1,2].find(i=>i!==pick&&i!==open); const win=pick===prize; const a=sw?S.sw:S.st; a[1]++; if(win) a[0]++;
      st=2; draw(true); stats(); msg.innerHTML=(win?'<b>Приз ваш!</b> ':'<b>Коза.</b> ')+'Нажмите на любую дверь, чтобы сыграть ещё.'; if(win){ fx(box,'gold'); chime(); } sayIt(win?'Приз ваш!':'Там коза.'); }
    $('mhSwap').onclick=()=>end(true); $('mhStay').onclick=()=>end(false);
    $('mhAuto').onclick=()=>{ for(let k=0;k<1000;k++){ const pr=Math.random()*3|0, pk=Math.random()*3|0, sw=k%2===0; const win=sw?(pk!==pr):(pk===pr); const a=sw?S.sw:S.st; a[1]++; if(win) a[0]++; } stats(); fx(stat,'mix'); };
    reset(); stats();
  });

  /* ---------- birthdays ---------- */
  safe('bday', function(){
    const N=$('bdN'), box=$('bd'), msg=$('bdMsg'), P=$('bdP');
    const MON=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'], LEN=[31,28,31,30,31,30,31,31,30,31,30,31];
    const fmt=d=>{ let m=0; while(d>=LEN[m]){ d-=LEN[m]; m++; } return (d+1)+' '+MON[m]; };
    const prob=n=>{ let p=1; for(let i=0;i<n;i++) p*=(365-i)/365; return 1-p; };
    function upd(){ const n=+N.value; $('bdNum').textContent=n+' чел.'; P.innerHTML=`<span>Шанс, что у двоих совпадёт день рождения</span><b class="fk-digit sm">${Math.round(prob(n)*100)}%</b>`; }
    function group(n){ return Array.from({length:n},()=>Math.random()*365|0); }
    $('bdGo').onclick=()=>{ const n=+N.value, g=group(n), cnt={}; g.forEach(d=>cnt[d]=(cnt[d]||0)+1);
      box.innerHTML=g.map((d,i)=>`<span class="${cnt[d]>1?'hit':''}" style="animation-delay:${i*.015}s">${fmt(d)}</span>`).join('');
      const dup=Object.keys(cnt).filter(d=>cnt[d]>1);
      msg.innerHTML=dup.length?`Есть совпадение: <b>${dup.map(d=>fmt(+d)).join(', ')}</b>.`:'В этой компании совпадений нет. Соберите ещё одну.'; if(dup.length){ fx(box,'gold'); chime(); } };
    $('bdMany').onclick=()=>{ const n=+N.value; let hit=0; for(let k=0;k<1000;k++){ const s=new Set(group(n)); if(s.size<n) hit++; } box.innerHTML='';
      msg.innerHTML=`Из 1000 компаний по ${n} человек совпадение нашлось в <b>${hit}</b>. Формула обещала ${Math.round(prob(n)*1000)}.`; };
    N.oninput=upd; upd();
  });

  /* ---------- Hanoi ---------- */
  safe('hanoi', function(){
    const box=$('hn'), msg=$('hnMsg'); let n=4, pegs=[[],[],[]], hand=-1, moves=0, solving=0;
    const COL=['#ff5fd0','#ffc23b','#2ff3ff','#b6ff3b','#a98bff','#ff7a59'];
    function draw(){ box.innerHTML=pegs.map((p,i)=>`<button class="hn-peg${hand===i?' sel':''}" data-i="${i}">${p.map(d=>`<i style="width:${26+d*12}%;background:${COL[d-1]}"></i>`).join('')}</button>`).join('');
      const best=Math.pow(2,n)-1; if(pegs[2].length===n){ msg.innerHTML=`Готово за <b>${moves}</b> ходов. ${moves===best?'Это идеальное решение!':'Лучший результат - '+best+'.'}`; }
      else msg.innerHTML=`Ходов: <b>${moves}</b>. Лучший результат для ${n} дисков - ${best}.`; }
    function reset(){ solving++; pegs=[[],[],[]]; for(let d=n;d>=1;d--) pegs[0].push(d); hand=-1; moves=0; draw(); }
    function move(a,b){ const d=pegs[a][pegs[a].length-1], t=pegs[b][pegs[b].length-1]; if(!d||(t&&t<d)) return false; pegs[b].push(pegs[a].pop()); moves++; return true; }
    box.addEventListener('click',e=>{ const p=e.target.closest('.hn-peg'); if(!p) return; const i=+p.dataset.i;
      if(hand<0){ if(pegs[i].length){ hand=i; draw(); } return; }
      const from=hand; hand=-1; const ok=from===i||move(from,i); draw(); if(!ok) msg.innerHTML='Нельзя класть большой диск на маленький.';
      if(pegs[2].length===n){ fx(box,'gold'); chime(); } });
    $('hnLess').onclick=()=>{ n=Math.max(3,n-1); reset(); }; $('hnMore').onclick=()=>{ n=Math.min(6,n+1); reset(); };
    $('hnSolve').onclick=()=>{ reset(); const id=solving, seq=[]; (function h(k,a,b,c){ if(!k) return; h(k-1,a,c,b); seq.push([a,b]); h(k-1,c,b,a); })(n,0,2,1);
      seq.forEach((m,i)=>setTimeout(()=>{ if(id!==solving) return; move(m[0],m[1]); draw(); }, 350+i*Math.max(120,420-n*50))); };
    reset();
  });

  /* ---------- river ---------- */
  safe('river', function(){
    const box=$('rv'), msg=$('rvMsg'), IT=[['wolf','🐺','волк'],['goat','🐐','коза'],['cab','🥬','капуста']];
    let side={}, boat=0, load=null, trips=0, over=false;                // side: 0 left, 1 right
    function draw(){
      const bank=s=>IT.filter(x=>side[x[0]]===s&&load!==x[0]).map(x=>`<button data-k="${x[0]}">${x[1]}</button>`).join('');
      box.className='rv'+(boat?' right':''); const l=load?IT.find(x=>x[0]===load):null;
      box.innerHTML=`<div class="rv-bank">${bank(0)}</div><div class="rv-water"><div class="rv-boat"><span>🧑‍🌾</span>${l?`<button data-k="${l[0]}">${l[1]}</button>`:''}</div></div><div class="rv-bank">${bank(1)}</div>`;
    }
    function reset(){ side={wolf:0,goat:0,cab:0}; boat=0; load=null; trips=0; over=false; msg.innerHTML='Все на левом берегу. Кого везём первым?'; draw(); }
    box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||over) return; const k=b.dataset.k;
      if(load===k){ load=null; side[k]=boat; } else if(side[k]===boat && !load){ load=k; } else if(side[k]===boat){ load=k; } else { msg.innerHTML='Этот пассажир на другом берегу.'; return; } draw(); });
    $('rvGo').onclick=()=>{ if(over) return; const from=boat; boat=1-boat; if(load) side[load]=boat; trips++;
      const left=IT.filter(x=>side[x[0]]===from&&load!==x[0]).map(x=>x[0]);
      draw();
      if(left.includes('wolf')&&left.includes('goat')){ over=true; msg.innerHTML='Пока вы плыли, <b>волк съел козу</b>. Попробуйте заново.'; sayIt('Волк съел козу.'); return; }
      if(left.includes('goat')&&left.includes('cab')){ over=true; msg.innerHTML='Пока вы плыли, <b>коза съела капусту</b>. Попробуйте заново.'; sayIt('Коза съела капусту.'); return; }
      if(boat===1 && IT.every(x=>side[x[0]]===1)){ over=true; load=null; draw(); msg.innerHTML=`Все переправились за <b>${trips}</b> рейсов! ${trips===7?'Быстрее невозможно.':'Лучший результат - 7.'}`; fx(box,'gold'); chime(); sayIt('Все переправились!'); return; }
      msg.innerHTML=`Рейсов: ${trips}. Нажмите на пассажира в лодке, чтобы высадить, или на берегу - чтобы взять.`; };
    $('rvNew').onclick=reset; reset();
  });

  /* ---------- trick riddles ---------- */
  safe('riddles', function(){
    const R=[
      ['Ракетка и мячик вместе стоят 110 рублей. Ракетка дороже мячика на 100 рублей. Сколько стоит мячик?','5 рублей. Тогда ракетка стоит 105, а вместе 110. Ответ "10 рублей" называют почти все - и он неверный.'],
      ['Кувшинка в пруду каждый день вырастает вдвое. Весь пруд она закрыла за 30 дней. За сколько дней она закрыла половину пруда?','За 29 дней. На следующий день она удвоилась и закрыла весь пруд.'],
      ['Что тяжелее: килограмм ваты или килограмм железа?','Одинаково: килограмм и есть килограмм.'],
      ['У отца Маши пять дочерей: Чача, Чече, Чичи, Чочо. Как зовут пятую?','Маша. Это же её отец.'],
      ['В каком месяце 28 дней?','В каждом. 28 дней есть во всех двенадцати месяцах.'],
      ['Вы участвуете в забеге и обгоняете бегуна, который шёл вторым. Каким вы теперь бежите?','Вторым. Вы заняли его место, а первый всё ещё впереди.'],
      ['Пять машин делают пять деталей за пять минут. За сколько минут сто машин сделают сто деталей?','За пять минут. Одна машина делает одну деталь за пять минут.'],
      ['Электричка едет на восток со скоростью 80 километров в час. Ветер дует на запад. Куда летит дым?','Никуда. У электрички нет дыма.'],
      ['Сколько животных каждого вида взял на свой ковчег Моисей?','Ни одного. Ковчег строил Ной, а не Моисей. Большинство отвечает "по паре" и подмены не замечает.'],
      ['На столе горело семь свечей. Три погасли. Сколько свечей останется к утру?','Три. Те, что погасли, останутся, а четыре горящие сгорят дотла.'],
      ['Врач дал вам три таблетки и велел принимать по одной каждые полчаса. На сколько времени их хватит?','На один час. Первая сразу, вторая через полчаса, третья ещё через полчаса.'],
      ['У палки два конца. Сколько концов у двух с половиной палок?','Шесть. У половинки палки тоже два конца.'],
      ['Петух сидит на самом коньке крыши. Один скат крутой, другой пологий. Куда скатится яйцо?','Никуда. Петухи не несут яиц.'],
      ['Скажите быстро вслух пять раз: "белое, белое, белое, белое, белое". Что пьёт корова?','Воду. Молоко корова даёт. А сказать хотелось "молоко", правда?'],
      ['Сколько яиц можно съесть натощак?','Одно. Второе будет уже не натощак.'],
      ['Сколько раз можно вычесть 10 из 100?','Один раз. После этого вы вычитаете уже из 90.']
    ];
    const box=$('rd'); let i=0, fl=false;
    function show(){ $('rdQ').textContent=R[i][0]; $('rdA').textContent=R[i][1]; box.classList.toggle('fl',fl); $('rdN').textContent=`Загадка ${i+1} из ${R.length}`; $('rdFlip').textContent=fl?'Вопрос':'Перевернуть'; }
    const go=d=>{ fl=false; box.classList.remove('fl'); i=(i+d+R.length)%R.length; box.classList.remove('sw'); void box.offsetWidth; box.classList.add('sw'); show(); sayIt(R[i][0]); };
    $('rdPrev').onclick=()=>go(-1); $('rdNext').onclick=()=>go(1);
    $('rdFlip').onclick=()=>{ fl=!fl; show(); if(fl) sayIt(R[i][1]); };
    box.addEventListener('click',()=>$('rdFlip').click());
    show();
  });
});
})();
