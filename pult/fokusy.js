/* Пульт иллюзий 2.0 - раздел 07: фокусы, которые показывает сам компьютер.
   Подключается перед основным скриптом (после novoe.js). */
(function(){
'use strict';
const card = window.PultCard;
const env = (id,inner) => `<div class="env" id="${id}"><div class="env-paper">${inner||''}</div><div class="env-body"></div><div class="env-flap"></div><div class="env-seal">✦</div></div>`;

const cards = [

card({id:'c-1089', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Число судьбы', sub:'Фокус 1089',
  stage:`<div class="fk-box"><div class="fk-step" id="n1089Step"></div>${env('n1089Env','<b>1089</b>')}
    <div class="fk-check hidden" id="n1089Check"><input class="fk-in" id="n1089In" inputmode="numeric" maxlength="3" placeholder="ваше число"><button class="btn" id="n1089Calc">Показать расчёт</button><div class="fk-lines" id="n1089Lines"></div></div></div>`,
  hint:'Ответ уже лежит в запечатанном конверте. Возьмите бумагу и ручку (или калькулятор) и выполняйте шаги. <b>Число мне не говорите.</b>',
  ctl:'<button class="btn lime" id="n1089Next">Дальше</button><button class="btn" id="n1089Again">Заново</button>',
  secret:['Какое бы число вы ни взяли, получится <b>1089</b>. Всегда.',
    'Когда из числа вычитают его же задом наперёд, сотни и единицы "съедают" друг друга, и разность обязательно получается из списка: 198, 297, 396, 495, 594, 693, 792, 891. У всех в середине девятка, а крайние цифры в сумме дают 9.',
    'Сложив такое число с ним же перевёрнутым, получаем: 9 единиц, 18 десятков, 9 сотен. Это 900 + 180 + 9 = 1089.',
    'Вживую это показывают с книгой: заранее запомните 9-е слово на 108-й странице. "Откройте страницу по первым трём цифрам, найдите слово по последней" - и вы называете слово.']}),

card({id:'c-krus', cls:'wide', tc:'t-mind', tag:'КАРТЫ', t:'Все дороги ведут к одной карте', sub:'Счёт Крускала',
  stage:`<div class="fk-box"><div class="fk-step" id="krMsg"></div><div class="kr-grid" id="krGrid"></div></div>`,
  hint:'Тайно выберите число <b>от 1 до 10</b> и отсчитайте столько карт с начала (слева направо, ряд за рядом). Число на карте - сколько шагов делать дальше (туз - 1, валет, дама и король - 5). Прыгайте, пока хватает карт. Запомните <b>последнюю</b> карту.',
  ctl:'<button class="btn lime" id="krDone">Я дошёл до конца</button><button class="btn" id="krNew">Новая колода</button>',
  secret:['С какой бы карты вы ни начали, все пути <b>сливаются в один</b>. Стоит двум дорожкам хоть раз попасть на одну карту - дальше они идут вместе навсегда. За 52 карты дорожки почти наверняка встретятся.',
    'После разгадки нажмите на любую из первых десяти карт - увидите свой путь и место, где он влился в общий. Я просто прошёл по колоде от первой карты.',
    'Открыл это физик Мартин Крускал. С обычной перетасованной колодой фокус срабатывает примерно в 85 случаях из 100; картинки считают за 5, чтобы шагов было больше. Здесь я немного схитрил: беру только такие расклады, где сходятся все десять стартов.',
    'Вживую: разложите колоду рядами лицом вверх, пройдите свой путь от первой карты, пока зритель идёт свой, - и назовите его последнюю карту.']}),

card({id:'c-fc', cls:'wide', tc:'t-mind', tag:'КАРТЫ', t:'Пятая карта', sub:'Фокус Фитча Чейни, 1950',
  stage:`<div class="fk-box"><div class="fk-step" id="fcMsg"></div><div class="fc-pick" id="fcPick"></div><div class="fc-row hidden" id="fcRow"></div><div class="fk-lines" id="fcWhy"></div></div>`,
  hint:'Выберите <b>любые пять карт</b>. Мой помощник посмотрит на них, одну спрячет, а четыре выложит в ряд. Я увижу только эти четыре - и назову пятую. Никаких тайных знаков, только порядок карт.',
  ctl:'<button class="btn" id="fcRand">Случайные пять</button><button class="btn lime" id="fcGo">Отдать помощнику</button><button class="btn" id="fcAgain">Заново</button>',
  secret:['<b>Масть.</b> Мастей четыре, а карт пять - значит, две обязательно одной масти. Одну из них помощник прячет, вторую кладёт <b>первой</b>. Так я узнаю масть.',
    '<b>Значение.</b> Тринадцать значений стоят по кругу, как на циферблате (после короля снова туз). От одной карты до другой по кругу всегда не больше 6 шагов. Помощник прячет ту, до которой нужно шагать вперёд.',
    '<b>Шаги.</b> Три оставшиеся карты можно разложить шестью способами. Младшая-средняя-старшая значит 1, М-С-Ср - 2, Ср-М-С - 3, Ср-С-М - 4, С-М-Ср - 5, С-Ср-М - 6. Я прибавляю это число к первой карте.',
    'Фокус придумал математик Уильям Фитч Чейни. Его считают одним из лучших математических карточных фокусов в мире: показывать можно вдвоём с другом и обычной колодой.']}),

card({id:'c-msq', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Магический квадрат на заказ', sub:'Любое число за секунду',
  stage:`<div class="fk-box"><div class="fk-inrow"><span>Ваше число:</span><input class="fk-in" id="msqIn" inputmode="numeric" maxlength="3" value="50"></div>
    <div class="msq" id="msq"></div><div class="fk-step small" id="msqMsg">Назовите число от 22 до 999 - например, возраст бабушки.</div></div>`,
  hint:'Назовите число - и я мгновенно заполню квадрат так, что оно получится в сумме <b>двадцатью с лишним способами</b>: по строкам, столбцам, диагоналям, углам...',
  ctl:'<button class="btn lime" id="msqGo">Сотворить квадрат</button>',
  secret:['Я знаю наизусть один-единственный квадрат с суммой 34: числа от 1 до 16. Двенадцать клеток в нём никогда не меняются.',
    'Меняются только четыре клетки - там, где стояли 13, 14, 15 и 16. В каждой строке, столбце, диагонали и четвертинке ровно одна такая клетка. Поэтому, если прибавить к ним одно и то же число, все суммы вырастут одинаково.',
    'Рецепт для показа: от названного числа отнимите 21, 20, 19 и 18 - и впишите в четыре "плавающие" клетки. Остальные двенадцать чисел просто выучите.',
    'Так выступал знаменитый "человек-компьютер" Гарри Лорейн. Зрители уверены, что вы за секунду решили сложнейшую задачу.']}),

card({id:'c-gil', cls:'wide', tc:'t-mind', tag:'КАРТЫ', t:'Тасуйте как хотите', sub:'Принцип Гилбрейта',
  stage:`<div class="fk-box"><div class="fk-step" id="gilMsg"></div><div class="gil-rows" id="gilRows"></div></div>`,
  hint:'Колоду тасуете <b>вы сами</b>, как вам угодно. А потом карты всё равно лягут парами "красная - чёрная". Все двадцать шесть пар.',
  ctl:'<button class="btn lime" id="gilAuto">Дотасовать быстро</button><button class="btn" id="gilNew">Заново</button>',
  secret:['Перед началом колода сложена через одну: красная, чёрная, красная, чёрная. Когда вы сдаёте часть карт в стопку, их порядок переворачивается.',
    'А дальше работает теорема. Как бы ни сцепились две стопки при тасовке "врезкой", любая пара карт сверху - это две соседние карты старой колоды: либо обе из одной стопки подряд, либо по одной из каждой. А соседние всегда разного цвета.',
    'Принцип открыл в 1958 году американский математик и фокусник Норман Гилбрейт. Работает и с настоящей колодой: разложите цвета через один, дайте зрителю снять, сдать часть карт на стол и один раз врезать половинки друг в друга.']}),

card({id:'c-nine', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Зачёркнутая цифра', sub:'Тайна девятки',
  stage:`<div class="fk-box"><ol class="fk-ol"><li>Запишите любое число из 4-6 цифр.</li><li>Переставьте его цифры как угодно - получится второе число.</li><li>Из большего вычтите меньшее.</li><li>В ответе зачеркните любую цифру, <b>кроме нуля</b>.</li><li>Остальные цифры введите сюда в любом порядке:</li></ol>
    <div class="fk-inrow"><input class="fk-in wide" id="nineIn" inputmode="numeric" maxlength="7" placeholder="цифры"><button class="btn lime" id="nineGo">Угадать</button></div>
    <div class="fk-reveal" id="nineOut"></div></div>`,
  hint:'Я не знаю ни вашего числа, ни как вы переставили цифры. Но зачёркнутую цифру назову.',
  ctl:'',
  secret:['Любое число даёт при делении на 9 такой же остаток, как сумма его цифр. От перестановки цифр сумма не меняется - значит, у обоих ваших чисел остатки одинаковые.',
    'При вычитании остатки уничтожаются, и разность <b>всегда делится на 9</b>. А раз так, сумма её цифр тоже делится на 9.',
    'Я складываю цифры, которые вы ввели, и смотрю, сколько не хватает до ближайшего числа, кратного девяти. Это и есть зачёркнутая цифра. Ноль зачёркивать нельзя, потому что его не отличить от девятки.']}),

card({id:'c-fib', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Молниеносный счёт', sub:'Сумма Фибоначчи',
  stage:`<div class="fk-box"><div class="fk-inrow"><input class="fk-in" id="fibA" inputmode="numeric" maxlength="2" value="7"><span>и</span><input class="fk-in" id="fibB" inputmode="numeric" maxlength="2" value="12"></div>
    <div class="fib-col" id="fibCol"></div><div class="fk-reveal" id="fibOut"></div></div>`,
  hint:'Впишите два любых числа (до 99). Я буду строить столбик: каждое следующее число - сумма двух предыдущих. И назову сумму всех десяти раньше, чем столбик закончится.',
  ctl:'<button class="btn lime" id="fibGo">Строить столбик</button>',
  secret:['Сумма всех десяти чисел всегда равна <b>седьмому числу, умноженному на 11</b>.',
    'Если первые числа - a и b, то дальше идут a+b, a+2b, 2a+3b, 3a+5b, 5a+8b (это седьмое), 8a+13b, 13a+21b, 21a+34b. Сложите все десять: 55a+88b. А это ровно 11 раз по 5a+8b.',
    'Умножать на 11 в уме легко: 76 × 11 - раздвиньте цифры и вставьте их сумму: 7 (7+6) 6 = 836. Вживую попросите зрителя писать столбик самому, подгляните седьмую строчку - и называйте ответ, пока он возится с калькулятором.']}),

card({id:'c-matrix', cls:'', tc:'t-mind', tag:'МАТЕМАТИКА', t:'Таблица предсказаний', sub:'Свободный выбор, которого нет',
  stage:`<div class="fk-box"><div class="mx-top">${env('mxEnv','<b id="mxPred"></b>')}<div class="fk-step small" id="mxMsg"></div></div><div class="mx" id="mx"></div></div>`,
  hint:'Предсказание уже в конверте. Выбирайте любые числа: выбранное обводится, а его строка и столбец вычёркиваются. Четыре выбора - <b>и считаем сумму</b>.',
  ctl:'<button class="btn" id="mxNew">Новая таблица</button>',
  secret:['Таблица - это замаскированная таблица сложения. У каждого столбца и каждой строки есть своё тайное число, а в клетке стоит их сумма.',
    'Вы выбираете по одной клетке из каждой строки и каждого столбца. Значит, в вашу сумму каждое тайное число попадает <b>ровно один раз</b> - как бы вы ни выбирали. Сумма всех восьми тайных чисел и лежит в конверте.',
    'Сделайте такую таблицу сами: придумайте 8 чисел с нужной суммой (например, годом рождения друга), впишите их на полях, заполните клетки суммами, а поля отрежьте.']}),

card({id:'c-nim', cls:'', tc:'t-mind', tag:'ИГРА', t:'Непобедимые спички', sub:'Игра Баше',
  stage:`<div class="fk-box"><div class="fk-step" id="nimMsg"></div><div class="nim" id="nim"></div></div>`,
  hint:'На столе 21 спичка. Ходим по очереди, за ход можно взять <b>1, 2 или 3</b>. Кто заберёт последнюю - проиграл. Вы ходите первым, всё честно!',
  ctl:'<button class="btn lime" data-n="1">Взять 1</button><button class="btn lime" data-n="2">Взять 2</button><button class="btn lime" data-n="3">Взять 3</button><button class="btn" id="nimNew">Заново</button><button class="btn pink" id="nimWho">Первым ходит: вы</button>',
  secret:['Я всегда беру столько, чтобы <b>вместе с вашим ходом получилось 4</b>. Взяли 1 - беру 3, взяли 3 - беру 1.',
    'Тогда после каждой пары ходов спичек становится на 4 меньше: 21, 17, 13, 9, 5, 1. Последняя неизбежно достаётся вам. Проигрышные числа - те, что на 1 больше кратного четырём.',
    'Теперь переключите "Первым ходит: компьютер" и обыграйте меня: оставляйте мне 17, 13, 9, 5 и 1 спичку. Игру описал француз Баше де Мезириак ещё в 1612 году.']})
];

window.PultInsert(`<div class="section-title" id="avto"><b>08</b> Компьютер-фокусник - карты и числа</div><div class="grid">${cards.join('')}</div>`);

/* ===================================================================== */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const sayIt = t => { try{ if(window.say) window.say(t); }catch(e){} };
  const fx = (el,kind) => { try{ if(window.Magia) window.Magia.burstEl(el,kind); }catch(e){} };
  const chime = () => { try{ if(window.Magia) window.Magia.chime(); }catch(e){} };
  const safe = (name,fn) => { try{ fn(); }catch(e){ console.error('fokusy:'+name, e); } };
  const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'], SUITS=['♣','♦','♥','♠'];
  const RN=(typeof RANK_RU!=='undefined')?RANK_RU:{}, SN=(typeof SUIT_RU!=='undefined')?SUIT_RU:{};
  const isRed = s => s==='♥'||s==='♦';
  const deck = () => { const d=[]; SUITS.forEach(s=>RANKS.forEach((r,i)=>d.push({r,s,v:i+1}))); return d; };
  const shuffle = a => { for(let i=a.length-1;i>0;i--){ const j=Math.random()*(i+1)|0; [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const pc = (c,cls) => `<div class="pc ${isRed(c.s)?'red':'blk'} ${cls||''}"><span>${c.r}</span><span>${c.s}</span></div>`;
  const nameOf = c => (RN[c.r]||c.r)+' '+(SN[c.s]||c.s);
  const openEnv = el => { el.classList.add('open'); fx(el,'gold'); chime(); };

  /* ---------- 1089 ---------- */
  safe('1089', function(){
    const step=$('n1089Step'), envEl=$('n1089Env'), chk=$('n1089Check'), next=$('n1089Next');
    const T=['Задумайте <b>трёхзначное число</b>, у которого первая и последняя цифры отличаются хотя бы на 2. Например, 742. Запишите его.',
      'Запишите это число <b>задом наперёд</b> и вычтите из большего меньшее.<br><span class="fk-eg">742 − 247 = 495</span>',
      'Ответ тоже запишите задом наперёд и <b>сложите</b> эти два числа.<br><span class="fk-eg">495 + 594 = ...</span><br>Если после вычитания вышло двузначное число, допишите спереди ноль: 099.',
      'Готовы? Открываю конверт...'];
    let i=0;
    function show(){ step.innerHTML=`<i>Шаг ${Math.min(i+1,3)} из 3</i>`+T[i]; if(i===3) step.innerHTML=T[3]; }
    function reset(){ i=0; envEl.classList.remove('open'); chk.classList.add('hidden'); $('n1089Lines').innerHTML=''; next.disabled=false; next.textContent='Дальше'; show(); }
    next.onclick=()=>{
      if(i<2){ i++; show(); if(i===2) next.textContent='Открыть конверт'; return; }
      i=3; show(); next.disabled=true;
      setTimeout(()=>{ openEnv(envEl); step.innerHTML='У вас получилось <b>1089</b>. Я знал это заранее.'; sayIt('У вас получилось тысяча восемьдесят девять. Я знал это заранее.'); chk.classList.remove('hidden'); },700);
    };
    $('n1089Again').onclick=reset;
    $('n1089Calc').onclick=()=>{
      const s=$('n1089In').value.replace(/\D/g,''), out=$('n1089Lines');
      if(s.length!==3 || Math.abs(s[0]-s[2])<1){ out.innerHTML='Нужно трёхзначное число с разными первой и последней цифрами.'; return; }
      const rev=x=>x.split('').reverse().join(''), a=+s, b=+rev(s), d=String(Math.abs(a-b)).padStart(3,'0');
      out.innerHTML=`${Math.max(a,b)} − ${String(Math.min(a,b)).padStart(3,'0')} = ${d}<br>${d} + ${rev(d)} = <b>${+d + +rev(d)}</b>`;
    };
    reset();
  });

  /* ---------- Kruskal ---------- */
  safe('kruskal', function(){
    const grid=$('krGrid'), msg=$('krMsg'); let d=[], fin=0, shown=false;
    const val=c=>c.v>10?5:c.v;
    const path=s=>{ const p=[s]; let i=s; while(i+val(d[i])<52){ i+=val(d[i]); p.push(i); } return p; };
    function make(){
      for(let k=0;k<400;k++){ d=shuffle(deck()); const ends=new Set(); for(let s=0;s<10;s++) ends.add(path(s).pop()); if(ends.size===1){ fin=[...ends][0]; break; } fin=path(0).pop(); }
      shown=false; grid.classList.remove('done');
      grid.innerHTML=d.map((c,i)=>pc(c,'s'+(i<10?' kr-start':''))).join('');
      [...grid.children].forEach((el,i)=>{ el.dataset.i=i; if(i<10) el.title='Старт с числа '+(i+1); });
      msg.innerHTML='Колода перетасована. Первые десять карт (со светлой рамкой) - возможные точки старта. Прыгайте до конца и запомните последнюю карту.';
    }
    function mark(p,cls){ p.forEach((i,k)=>setTimeout(()=>{ if(grid.children[i]) grid.children[i].classList.add(cls); }, k*110)); }
    $('krDone').onclick=()=>{
      if(shown) return; shown=true; grid.classList.add('done');
      const el=grid.children[fin]; el.classList.add('kr-final'); fx(el,'gold'); chime();
      msg.innerHTML=`Вы остановились на карте <b>${d[fin].r}${d[fin].s}</b>. Теперь нажмите на любую из первых десяти карт - покажу путь.`;
      sayIt('Вы остановились на карте '+nameOf(d[fin])+'.');
    };
    grid.addEventListener('click',e=>{
      const el=e.target.closest('.pc'); if(!el||!shown) return; const i=+el.dataset.i; if(i>9) return;
      [...grid.children].forEach(c=>c.classList.remove('kr-a','kr-b'));
      mark(path(0),'kr-b'); mark(path(i),'kr-a');
      msg.innerHTML=`Золотой путь - от числа ${i+1}, голубой - от первой карты. Дальше они идут вместе до <b>${d[fin].r}${d[fin].s}</b>.`;
    });
    $('krNew').onclick=make; make();
  });

  /* ---------- Fitch Cheney ---------- */
  safe('cheney', function(){
    const pick=$('fcPick'), row=$('fcRow'), msg=$('fcMsg'), why=$('fcWhy'), D=deck(); let sel=[], hidden=null, stage=0;
    const ord=c=>c.v*4+SUITS.indexOf(c.s);
    const PERM=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]], PN=['младшая, средняя, старшая','младшая, старшая, средняя','средняя, младшая, старшая','средняя, старшая, младшая','старшая, младшая, средняя','старшая, средняя, младшая'];
    function draw(){
      pick.innerHTML=D.map((c,i)=>pc(c,'s'+(sel.includes(i)?' sel':''))).join('');
      [...pick.children].forEach((el,i)=>el.dataset.i=i);
      msg.innerHTML = stage===0 ? `Выберите пять карт: <b>${sel.length} из 5</b>` : msg.innerHTML;
      $('fcGo').disabled = sel.length!==5 || stage!==0;
    }
    function reset(){ sel=[]; stage=0; hidden=null; pick.classList.remove('hidden'); row.classList.add('hidden'); why.innerHTML=''; $('fcGo').textContent='Отдать помощнику'; draw(); }
    pick.addEventListener('click',e=>{ const el=e.target.closest('.pc'); if(!el||stage!==0) return; const i=+el.dataset.i, k=sel.indexOf(i);
      if(k>=0) sel.splice(k,1); else if(sel.length<5) sel.push(i); draw(); });
    $('fcRand').onclick=()=>{ if(stage!==0) reset(); sel=shuffle(D.map((_,i)=>i)).slice(0,5); draw(); };
    $('fcAgain').onclick=reset;
    $('fcGo').onclick=()=>{
      if(stage===0){
        const cs=sel.map(i=>D[i]); let base, hid;
        outer: for(let a=0;a<5;a++) for(let b=a+1;b<5;b++) if(cs[a].s===cs[b].s){
          const dist=(cs[b].v-cs[a].v+13)%13; if(dist<=6){ base=cs[a]; hid=cs[b]; } else { base=cs[b]; hid=cs[a]; } break outer; }
        const n=(hid.v-base.v+13)%13, rest=cs.filter(c=>c!==base&&c!==hid).sort((x,y)=>ord(x)-ord(y)), shown=[base].concat(PERM[n-1].map(k=>rest[k]));
        hidden={hid,base,n};
        pick.classList.add('hidden'); row.classList.remove('hidden');
        row.innerHTML=shown.map((c,i)=>pc(c,'big fc-in')).join('')+`<div class="pc big back fc-in" id="fcHid"><span>?</span></div>`;
        [...row.children].forEach((el,i)=>el.style.animationDelay=(i*.12)+'s');
        msg.innerHTML='Помощник спрятал одну карту и выложил четыре. Я вижу только их...'; sayIt('Помощник спрятал одну карту и выложил четыре.');
        stage=1; $('fcGo').disabled=false; $('fcGo').textContent='Назвать пятую карту';
      } else if(stage===1){
        const h=$('fcHid'), c=hidden.hid; h.className='pc big flip '+(isRed(c.s)?'red':'blk'); h.innerHTML=`<span>${c.r}</span><span>${c.s}</span>`;
        fx(h,'gold'); chime(); stage=2; $('fcGo').disabled=true;
        msg.innerHTML=`Спрятана карта <b>${c.r}${c.s}</b>!`; sayIt('Спрятана карта '+nameOf(c)+'!');
        why.innerHTML=`Как я узнал: первая карта - ${hidden.base.r}${hidden.base.s}, значит масть ${c.s}. Три следующие лежат в порядке "${PN[hidden.n-1]}" - это <b>+${hidden.n}</b>. От ${hidden.base.r} шагаю на ${hidden.n} вперёд по кругу: получается ${c.r}.`;
      }
    };
    reset();
  });

  /* ---------- Magic square ---------- */
  safe('msquare', function(){
    const box=$('msq'), msg=$('msqMsg'), BASE=[8,11,14,1,13,2,7,12,3,16,9,6,10,5,4,15]; let timer=null;
    const G=[['Строка 1',[0,1,2,3]],['Строка 2',[4,5,6,7]],['Строка 3',[8,9,10,11]],['Строка 4',[12,13,14,15]],
      ['Столбец 1',[0,4,8,12]],['Столбец 2',[1,5,9,13]],['Столбец 3',[2,6,10,14]],['Столбец 4',[3,7,11,15]],
      ['Диагональ',[0,5,10,15]],['Вторая диагональ',[3,6,9,12]],['Четыре угла',[0,3,12,15]],['Центр',[5,6,9,10]],
      ['Левая верхняя четвертинка',[0,1,4,5]],['Правая верхняя',[2,3,6,7]],['Левая нижняя',[8,9,12,13]],['Правая нижняя',[10,11,14,15]],
      ['Середины сторон',[1,2,13,14]],['Середины боков',[4,8,7,11]],['Ломаная диагональ',[1,4,11,14]],['Ещё одна',[2,7,8,13]]];
    box.innerHTML=BASE.map(()=>'<div></div>').join('');
    function go(){
      clearInterval(timer); let n=parseInt($('msqIn').value,10);
      if(!(n>=22&&n<=999)){ msg.textContent='Нужно число от 22 до 999.'; return; }
      const v=BASE.map(x=>x>12?n-34+x:x), cells=[...box.children];
      cells.forEach((c,i)=>{ c.className=''; c.textContent=''; setTimeout(()=>{ c.textContent=v[i]; c.classList.add('in'); if(BASE[i]>12) c.classList.add('key'); }, 60+i*55); });
      msg.textContent='Готово!'; let k=0;
      setTimeout(()=>{ fx(box,'gold'); chime(); sayIt('Готово! Сумма '+n+' получается двадцатью способами.');
        timer=setInterval(()=>{ const gr=G[k%G.length]; cells.forEach((c,i)=>c.classList.toggle('hl',gr[1].includes(i)));
          msg.innerHTML=`${gr[0]}: ${gr[1].map(i=>v[i]).join(' + ')} = <b>${n}</b>`; k++; },1500); },1000);
    }
    $('msqGo').onclick=go;
    $('msqIn').addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
  });

  /* ---------- Gilbreath ---------- */
  safe('gilbreath', function(){
    const rows=$('gilRows'), msg=$('gilMsg'); let D=[], A=[], B=[], M=[], stage=0;
    function make(){
      const reds=shuffle(deck().filter(c=>isRed(c.s))), blks=shuffle(deck().filter(c=>!isRed(c.s))); D=[];
      for(let i=0;i<26;i++){ D.push(reds[i]); D.push(blks[i]); }
      stage=0; A=[]; B=[]; M=[]; draw();
    }
    const strip=(a,cls,lim)=>a.slice(0,lim||99).map(c=>pc(c,'s '+(cls||''))).join('')+(lim&&a.length>lim?`<span class="gil-more">+${a.length-lim}</span>`:'');
    function draw(){
      $('gilAuto').disabled = stage!==1;
      if(stage===0){
        msg.innerHTML='Вот колода. <b>Нажмите на любую карту</b> - все карты до неё (включительно) я по одной сдам во вторую стопку.';
        rows.innerHTML=`<div class="gil-row pickable" id="gilDeck">${strip(D)}</div>`;
        [...$('gilDeck').children].forEach((el,i)=>el.dataset.i=i);
      } else if(stage===1){
        msg.innerHTML=`Две стопки. Тасуем врезкой: <b>нажимайте на стопки в любом порядке</b> - верхняя карта улетит в общую колоду. Или нажмите "Дотасовать быстро".`;
        rows.innerHTML=`<div class="gil-two"><div class="gil-pile" data-p="A"><i>Стопка 1: ${A.length}</i><div>${strip(A,'',9)}</div></div><div class="gil-pile" data-p="B"><i>Стопка 2: ${B.length}</i><div>${strip(B,'',9)}</div></div></div>
          <div class="gil-row"><i class="gil-cap">Общая колода: ${M.length}</i>${M.map(()=>'<div class="pc s back"></div>').join('')}</div>`;
      } else {
        rows.innerHTML=`<div class="gil-pairs">${Array.from({length:26},(_,k)=>`<div class="gil-pair" style="animation-delay:${k*.07}s">${pc(M[2*k],'s')}${pc(M[2*k+1],'s')}</div>`).join('')}</div>`;
        msg.innerHTML='Открываем парами. В каждой паре - <b>одна красная и одна чёрная</b>. Все 26 из 26!';
        setTimeout(()=>{ fx(rows,'gold'); chime(); },1900); sayIt('Открываем парами. В каждой паре одна красная и одна чёрная. Все двадцать шесть!');
      }
    }
    function drop(p){ const src=p==='A'?A:B; if(!src.length) return; M.push(src.shift()); if(!A.length&&!B.length) stage=2; draw(); }
    rows.addEventListener('click',e=>{
      if(stage===0){ const el=e.target.closest('.pc'); if(!el) return; let k=+el.dataset.i+1; k=Math.max(1,Math.min(51,k)); B=D.slice(0,k).reverse(); A=D.slice(k); stage=1; draw(); }
      else if(stage===1){ const p=e.target.closest('.gil-pile'); if(p) drop(p.dataset.p); }
    });
    $('gilAuto').onclick=()=>{ if(stage!==1) return; (function t(){ if(stage!==1) return; drop(Math.random()*(A.length+B.length)<A.length?'A':'B'); if(stage===1) setTimeout(t,45); })(); };
    $('gilNew').onclick=make; make();
  });

  /* ---------- Missing digit ---------- */
  safe('nine', function(){
    const out=$('nineOut');
    function go(){
      const s=$('nineIn').value.replace(/\D/g,'');
      if(s.length<2){ out.innerHTML='<span class="fk-eg">Введите оставшиеся цифры.</span>'; return; }
      const sum=s.split('').reduce((a,c)=>a+ +c,0), d=(9-sum%9)%9||9;
      out.innerHTML=`<span>Вы зачеркнули</span><b class="fk-digit">${d}</b>`; fx(out,'gold'); chime(); sayIt('Вы зачеркнули цифру '+d+'.');
    }
    $('nineGo').onclick=go; $('nineIn').addEventListener('keydown',e=>{ if(e.key==='Enter') go(); });
  });

  /* ---------- Fibonacci ---------- */
  safe('fib', function(){
    const col=$('fibCol'), out=$('fibOut'); let run=0;
    $('fibGo').onclick=()=>{
      const a=Math.max(1,Math.min(99,parseInt($('fibA').value,10)||1)), b=Math.max(1,Math.min(99,parseInt($('fibB').value,10)||1));
      $('fibA').value=a; $('fibB').value=b; const v=[a,b]; for(let i=2;i<10;i++) v.push(v[i-1]+v[i-2]);
      const total=v.reduce((x,y)=>x+y,0), id=++run; col.innerHTML=''; out.innerHTML='';
      v.forEach((x,i)=>setTimeout(()=>{ if(id!==run) return;
        col.insertAdjacentHTML('beforeend',`<div class="${i===6?'key':''}"><i>${i+1}</i>${x}</div>`);
        if(i===6){ out.innerHTML=`<span>Сумма всех десяти будет</span><b class="fk-digit sm">${total}</b>`; fx(out,'gold'); chime(); sayIt('Сумма всех десяти чисел будет '+total+'.'); }
        if(i===9) col.insertAdjacentHTML('beforeend',`<div class="sum"><i>Σ</i>${total} ✓</div>`);
      }, 250+i*(i>6?900:480)));
    };
  });

  /* ---------- Force matrix ---------- */
  safe('matrix', function(){
    const mx=$('mx'), msg=$('mxMsg'), envEl=$('mxEnv'); let cells=[], picks=[], pred=0;
    function make(){
      const r=shuffle([0,3,7,12,16,21,25,30]).slice(0,4), c=shuffle([1,2,4,5,6,8,9,11]).slice(0,4);
      pred=r.concat(c).reduce((a,b)=>a+b,0); cells=[]; picks=[]; envEl.classList.remove('open'); $('mxPred').textContent=pred;
      for(let j=0;j<4;j++) for(let i=0;i<4;i++) cells.push(r[j]+c[i]);
      mx.innerHTML=cells.map((v,i)=>`<button data-i="${i}">${v}</button>`).join('');
      msg.innerHTML='Выберите любое число в таблице.';
    }
    mx.addEventListener('click',e=>{
      const b=e.target.closest('button'); if(!b||b.classList.contains('x')||b.classList.contains('p')||picks.length>=4) return;
      const i=+b.dataset.i, row=i>>2, colI=i&3; picks.push(cells[i]); b.classList.add('p');
      [...mx.children].forEach((el,k)=>{ if(k!==i && ((k>>2)===row||(k&3)===colI) && !el.classList.contains('p')) el.classList.add('x'); });
      if(picks.length<4){ msg.innerHTML=`Выбрано: ${picks.join(' + ')}. Ещё ${4-picks.length}.`; return; }
      const s=picks.reduce((a,b)=>a+b,0); msg.innerHTML=`${picks.join(' + ')} = <b>${s}</b>. А что в конверте?`;
      setTimeout(()=>{ openEnv(envEl); sayIt('Сумма '+s+'. Это число лежало в конверте с самого начала.'); },900);
    });
    $('mxNew').onclick=make; make();
  });

  /* ---------- Nim ---------- */
  safe('nim', function(){
    const box=$('nim'), msg=$('nimMsg'), btns=[...document.querySelectorAll('#c-nim .controls [data-n]')]; let n=21, busy=false, first='you';
    function draw(){ box.innerHTML=Array.from({length:21},(_,i)=>`<i class="${i>=n?'gone':''}"></i>`).join(''); btns.forEach(b=>b.disabled=busy||n<=0||+b.dataset.n>n); }
    function over(youLose){ busy=true; draw(); msg.innerHTML=youLose?'Последняя спичка ваша. <b>Я выиграл!</b> Попробуете ещё?':'Последняя спичка досталась мне. <b>Вы победили!</b>';
      sayIt(youLose?'Последняя спичка ваша. Я выиграл!':'Вы победили!'); if(!youLose){ fx(box,'gold'); chime(); } }
    let gen=0;
    function cpu(){
      busy=true; draw(); const g=++gen;
      setTimeout(()=>{ if(g!==gen) return; let k=(n-1)%4; if(k===0) k=Math.min(n,1+(Math.random()*3|0)); k=Math.min(k,n); n-=k;
        if(n<=0){ over(false); return; }
        busy=false; msg.innerHTML=`Я беру ${k}. Осталось <b>${n}</b>. Ваш ход.`; draw(); },750);
    }
    function reset(){ gen++; n=21; busy=false; msg.innerHTML=first==='you'?'21 спичка. Ваш ход: возьмите 1, 2 или 3.':'21 спичка. Я хожу первым...'; draw(); if(first==='cpu') cpu(); }
    btns.forEach(b=>b.onclick=()=>{ if(busy) return; const k=+b.dataset.n; if(k>n) return; n-=k; if(n<=0){ over(true); return; } msg.innerHTML=`Вы взяли ${k}. Осталось ${n}. Думаю...`; cpu(); });
    $('nimNew').onclick=reset;
    $('nimWho').onclick=()=>{ first=first==='you'?'cpu':'you'; $('nimWho').textContent='Первым ходит: '+(first==='you'?'вы':'компьютер'); reset(); };
    reset();
  });
});
})();
