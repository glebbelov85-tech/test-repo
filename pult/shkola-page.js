/* Школа фокусов 2.1 - логика отдельной страницы shkola.html:
   курс из уроков, каталог, книга фокуса, репетиция по шагам, "Моё выступление", кодекс, экзамен и диплом. */
(function(){
'use strict';
const S=window.SHKOLA, T=S.T, CATS=S.CATS, LVL=S.LVL, COURSE=S.COURSE;
const byId={}; T.forEach(t=>byId[t.id]=t);
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)); return v==null?d:v; }catch(e){ return d; } };
const store=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
let done=load('pult_shkola_done',{})||{}, show=(load('pult_shkola_show',[])||[]).filter(id=>byId[id]), reps=load('pult_shkola_rep',{})||{}, exam=load('pult_shkola_exam',null);
const fx=(el,k)=>{ try{ if(window.Magia) window.Magia.burstEl(el,k); }catch(e){} };
const chime=()=>{ try{ if(window.Magia) window.Magia.chime(); }catch(e){} };
const stars=n=>'★'.repeat(n)+'<s>'+'★'.repeat(5-n)+'</s>';
const mins=t=>t.l+1;                       // сколько минут фокус идёт на выступлении
const plural=(n,a,b,c)=>{ const m=n%100, k=n%10; return (m>10&&m<20)?c:k===1?a:(k>1&&k<5)?b:c; };

/* ---------- голос ---------- */
const Speak=(function(){
  let on=load('pult_shkola_voice',false)===true; const ok='speechSynthesis' in window; let ru=null;
  function pick(){ try{ const v=speechSynthesis.getVoices(); ru=v.find(x=>/ru/i.test(x.lang)&&/milena|yuri|google|irina|pavel/i.test(x.name))||v.find(x=>/^ru/i.test(x.lang))||null; }catch(e){} }
  if(ok){ pick(); try{ speechSynthesis.addEventListener('voiceschanged',pick); }catch(e){} }
  function stop(){ if(ok) try{ speechSynthesis.cancel(); }catch(e){} }
  function say(text,force){ if(!ok||(!on&&!force)) return; stop();
    const u=new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g,'')); u.lang='ru-RU'; if(ru) u.voice=ru; u.rate=.95; try{ speechSynthesis.speak(u); }catch(e){} }
  function label(){ const b=$('voiceBtn'); if(!b) return; if(!ok){ b.style.display='none'; return; } b.textContent=on?'🔈 Голос: вкл':'🔈 Голос: выкл'; b.classList.toggle('cur',on); }
  function toggle(){ on=!on; store('pult_shkola_voice',on); label(); if(on) say('Голос включён. Я буду читать шаги вслух.'); else stop(); }
  return {say,stop,toggle,label,get on(){return on;}};
})();

/* ---------- ранг ---------- */
const RANKS=[[0,'Зритель'],[1,'Ученик фокусника'],[6,'Фокусник'],[15,'Иллюзионист'],[28,'Маг'],[T.length,'Великий маг']];
const lessonDone=l=>l.ids.every(id=>done[id]);
function rank(){
  const n=T.filter(t=>done[t.id]).length; let r=RANKS[0][1], next=RANKS[1][0];
  RANKS.forEach((x,i)=>{ if(n>=x[0]){ r=x[1]; next=(RANKS[i+1]||x)[0]; } });
  $('skRank').textContent=r; $('skBar').style.width=(n/T.length*100)+'%';
  $('skCount').textContent = n>=T.length ? 'Вы знаете все фокусы школы!' : `Выучено ${n} из ${T.length}. До следующего ранга: ${Math.max(0,next-n)}`;
  $('skMedals').innerHTML=COURSE.map(l=>`<span class="${lessonDone(l)?'on':''}" title="Урок ${l.n}: ${esc(l.t)}">${l.i}</span>`).join('')+`<span class="${exam?'on':''}" title="Экзамен">🎓</span>`;
}
function setDone(id,v){ if(v) done[id]=1; else delete done[id]; store('pult_shkola_done',done); rank(); }

/* ---------- плитка ---------- */
function tile(t,k,extra){
  return `<button class="sk-tile c-${t.c} ${done[t.id]?'done':''}" data-id="${t.id}" style="animation-delay:${Math.min(k,14)*.035}s">
    <span class="sk-ic">${t.i}</span><span class="sk-t">${t.t}</span><span class="sk-en">${t.en}</span>
    <span class="sk-meta"><em class="l${t.l}">${LVL[t.l]}</em>${t.a?`<em class="ag">${t.a}+</em>`:''}<em class="st">${stars(t.w)}</em></span><span class="sk-ok">✓</span>${extra||''}</button>`;
}

/* ====================== КУРС ====================== */
let openLesson=-1;
function renderKurs(){
  if(openLesson<0){ openLesson=COURSE.findIndex(l=>!lessonDone(l)); if(openLesson<0) openLesson=0; }
  const all=COURSE.every(lessonDone);
  $('v-kurs').innerHTML=`<h2 class="shk-h">Курс юного фокусника</h2>
    <p class="shk-sub">Восемь уроков, в каждом одно правило и несколько фокусов. Идите по порядку: первые получаются сразу, последние нужно репетировать. Урок пройден, когда все его фокусы отмечены как выученные. Подходит <b>с 5-7 лет</b> вместе со взрослым и с 9 лет самостоятельно.</p>
    <div class="ls-list">${COURSE.map((l,i)=>{ const d=lessonDone(l);
      return `<div class="ls ${i===openLesson?'open':''} ${d?'done':''}" data-l="${i}">
        <button class="ls-head"><span class="ls-n">${d?'✅':l.i}</span>
          <span class="ls-tt"><small>Урок ${l.n}${d?' · пройден':''}</small><b>${l.t}</b></span>
          <span class="ls-pr">${l.ids.map(id=>`<i class="${done[id]?'on':''}"></i>`).join('')}</span><span class="ls-arrow">▼</span></button>
        <div class="ls-body"><div class="ls-in"><div class="ls-pad">
          <p class="ls-about">${l.about}</p>
          <div class="ls-rule"><b>Правило ${l.n}.</b><span>${l.rule}</span></div>
          <div class="sk-grid">${l.ids.map((id,k)=>tile(byId[id],k)).join('')}</div>
        </div></div></div></div>`; }).join('')}</div>
    <p class="shk-sub" style="margin-top:20px">${all?'Все уроки пройдены! Осталось сдать экзамен и получить диплом.':'После восьмого урока вас ждёт экзамен и диплом фокусника.'}
      <button class="btn ${all?'gold':''}" data-goto="exam" style="margin-left:8px">📜 К экзамену</button></p>`;
}
$('v-kurs').addEventListener('click',e=>{
  const g=e.target.closest('[data-goto]'); if(g){ go(g.dataset.goto); return; }
  const t=e.target.closest('.sk-tile'); if(t){ const l=COURSE[+t.closest('.ls').dataset.l]; openTrick(t.dataset.id,l.ids); return; }
  const h=e.target.closest('.ls-head'); if(h){ const el=h.parentNode, i=+el.dataset.l; openLesson=(openLesson===i)?-2:i;
    document.querySelectorAll('#v-kurs .ls').forEach(x=>x.classList.toggle('open',+x.dataset.l===openLesson)); }
});

/* ====================== КАТАЛОГ ====================== */
let cat='all', easy=false, age=0, q='';
function listAll(){
  const s=q.trim().toLowerCase();
  return T.filter(t=>(cat==='all'||t.c===cat)&&(!easy||t.l===1)&&(!age||(t.a&&t.a<=age))&&(!s||(t.t+' '+t.en+' '+t.need).toLowerCase().includes(s)));
}
function renderVseShell(){
  $('v-vse').innerHTML=`<h2 class="shk-h">Все фокусы школы</h2>
    <p class="shk-sub">Полная библиотека: ${T.length} ${plural(T.length,'фокус','фокуса','фокусов')}, от простых до тех, что показывали Гудини и Копперфильд. У каждого - что видит зритель, шаги, секрет, что говорить и главная ошибка новичков.</p>
    <div class="sk-tools"><input class="sk-search" id="skQ" type="search" placeholder="🔍 Найти: монета, карты, стакан..." autocomplete="off"><span class="sk-count" id="skN"></span></div>
    <div class="sk-chips" id="skChips">${CATS.map((c,i)=>`<button data-c="${c[0]}" class="${i?'':'on'}">${c[1]}</button>`).join('')}<button data-c="easy" class="alt">Только лёгкие</button></div>
    <div class="sk-chips" id="skAge"><button data-a="0" class="on">Любой возраст</button><button data-a="5">с 5 лет</button><button data-a="7">с 7 лет</button><button data-a="9">с 9 лет</button></div>
    <div class="sk-grid" id="skGrid"></div>`;
  $('skQ').addEventListener('input',e=>{ q=e.target.value; renderGrid(); });
  $('skChips').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.c==='easy'){ easy=!easy; b.classList.toggle('on',easy); }
    else { cat=b.dataset.c; $('skChips').querySelectorAll('button:not(.alt)').forEach(x=>x.classList.toggle('on',x===b)); }
    renderGrid(); });
  $('skAge').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; age=+b.dataset.a;
    $('skAge').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); renderGrid(); });
  $('skGrid').addEventListener('click',e=>{ const b=e.target.closest('.sk-tile'); if(b) openTrick(b.dataset.id, listAll().map(t=>t.id)); });
  renderGrid();
}
function renderGrid(){
  const g=$('skGrid'); if(!g) return; const list=listAll();
  g.innerHTML=list.map((t,k)=>tile(t,k)).join('') || '<div class="sk-empty">Ничего не нашлось. Попробуйте снять фильтры.</div>';
  $('skN').textContent=`Показано: ${list.length} из ${T.length}`;
}

/* ====================== КНИГА ФОКУСА ====================== */
const modal=$('skModal'), book=$('skBook');
let cur=null, curList=[], mode='read', rp=0;
function openTrick(id,list){
  const t=byId[id]; if(!t) return; cur=t; curList=(list&&list.length)?list:T.map(x=>x.id); mode='read';
  modal.classList.add('on'); document.body.classList.add('sk-open'); drawBook();
  try{ history.replaceState(null,'','#'+id); }catch(e){}
}
function closeBook(){ modal.classList.remove('on'); document.body.classList.remove('sk-open'); Speak.stop(); cur=null;
  try{ history.replaceState(null,'','#'+tab); }catch(e){} refresh(); }
function step(d){ const i=curList.indexOf(cur.id), n=curList.length; cur=byId[curList[(i+d+n)%n]]; mode='read'; Speak.stop(); drawBook(); try{ history.replaceState(null,'','#'+cur.id); }catch(e){} }
function drawBook(){ book.className='sk-book c-'+cur.c; book.scrollTop=0; if(mode==='rep') drawRep(); else drawRead(); }
function drawRead(){
  const t=cur, legend=t.c==='legend', catName=(CATS.find(c=>c[0]===t.c)||[])[1]||'', inShow=show.includes(t.id);
  book.innerHTML=`<button class="sk-x" data-act="x" title="Закрыть">✕</button>
    <div class="sk-b-head"><div class="sk-b-ic">${t.i}</div><div><h2>${t.t}</h2><div class="sk-b-en">${t.en}</div>
      <div class="sk-meta"><em>${catName}</em><em class="l${t.l}">${LVL[t.l]}</em><em class="st">${stars(t.w)}</em></div></div></div>
    ${legend?'':`<div class="sk-facts"><span>Возраст: <b>с ${t.a} лет</b></span><span>Выучить: <b>${t.m} мин</b></span><span>На выступлении: <b>${mins(t)} мин</b></span>${reps[t.id]?`<span>Репетиций: <b>${reps[t.id]}</b></span>`:''}<button class="btn gold sk-rep-top" data-act="rep">🎬 Репетиция</button></div>`}
    <div class="sk-sec see"><h3>Что видит зритель</h3><p>${t.see}</p></div>
    <div class="sk-sec"><h3>Что нужно</h3><p>${t.need}</p></div>
    <div class="sk-sec"><h3>${legend?'Как это устроено':'Что делать'}</h3><ol class="sk-steps">${t.steps.map((s,i)=>`<li style="animation-delay:${.12+i*.07}s"><span>${s}</span></li>`).join('')}</ol></div>
    <div class="sk-sec sk-secret" id="skSecret"><h3>В чём секрет</h3><button class="btn secret" data-act="secret">Раскрыть секрет</button><p>${t.secret}</p></div>
    ${t.say?`<div class="sk-sec say"><h3>Что говорить</h3><p>${t.say}</p></div>`:''}
    ${t.err?`<div class="sk-sec err"><h3>Главная ошибка новичков</h3><p>${t.err}</p></div>`:''}
    <div class="sk-sec tip"><h3>Совет артиста</h3><p>${t.tip}</p></div>
    <div class="sk-b-foot"><button class="btn" data-act="prev" title="Предыдущий">◀</button>
      ${legend?'':'<button class="btn gold" data-act="rep">🎬 Репетиция по шагам</button>'}
      <button class="btn" data-act="say">🔈 Прочитать</button>
      ${legend?'':`<button class="btn pink" data-act="show">${inShow?'✓ В выступлении':'＋ В выступление'}</button>`}
      <button class="btn lime" data-act="done">${done[t.id]?'✓ Выучено':(legend?'Отметить: изучил':'Отметить: выучил')}</button>
      <button class="btn" data-act="next" title="Следующий">▶</button></div>`;
}
/* репетиция: приготовь - шаги - слова - ошибка - три прогона перед зеркалом */
function repScreens(t){
  const a=[{k:'Приготовь',n:'🎒',x:t.need}];
  t.steps.forEach((s,i)=>a.push({k:'Шаг '+(i+1)+' из '+t.steps.length,n:String(i+1),x:s}));
  if(t.say) a.push({k:'Что говорить зрителям',n:'💬',x:'«'+t.say+'»'});
  if(t.err) a.push({k:'Не ошибись',n:'⚠️',x:t.err});
  a.push({k:'Теперь сам',n:'🪞',x:'Повтори фокус перед зеркалом три раза подряд без подсказок. После каждого удачного раза нажимай на кружок.',fin:1});
  return a;
}
let repOk=0;
function drawRep(){
  const t=cur, A=repScreens(t), s=A[rp];
  book.innerHTML=`<button class="sk-x" data-act="x" title="Закрыть">✕</button>
    <div class="rp"><div class="rp-top"><span style="font-size:30px">${t.i}</span><b>${t.t}</b></div>
    <div class="rp-dots">${A.map((_,i)=>`<i class="${i<=rp?'on':''}"></i>`).join('')}</div>
    <div class="rp-stage"><div class="rp-num">${s.n}</div><div class="rp-kick">${s.k}</div><div class="rp-text">${s.x}</div>
      ${s.fin?`<div class="rp-checks">${[0,1,2].map(i=>`<button data-act="ok" data-i="${i}" class="${i<repOk?'on':''}">${i<repOk?'✓':i+1}</button>`).join('')}</div>
        <div class="rp-kick" id="rpMsg" style="margin-top:10px;min-height:16px">${repOk>=3?'Фокус выучен!':''}</div>`:''}</div>
    <div class="sk-b-foot"><button class="btn" data-act="rback">◀ Назад</button><button class="btn" data-act="read">📖 Весь фокус</button>
      ${s.fin?'<button class="btn lime" data-act="x">Готово</button>':'<button class="btn gold" data-act="rnext">Дальше ▶</button>'}</div></div>`;
  Speak.say(s.k+'. '+s.x);
}
book.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]'); if(!b||!cur) return; const a=b.dataset.act, t=cur;
  if(a==='x') closeBook();
  else if(a==='prev') step(-1);
  else if(a==='next') step(1);
  else if(a==='secret'){ $('skSecret').classList.add('open'); fx($('skSecret'),'gold'); chime(); }
  else if(a==='say') Speak.say(t.t+'. '+t.see+' Что делать. '+t.steps.join(' ')+' Секрет. '+t.secret,true);
  else if(a==='done'){ setDone(t.id,!done[t.id]); if(done[t.id]){ fx(b,'gold'); chime(); } b.textContent=done[t.id]?'✓ Выучено':'Отметить: выучил'; }
  else if(a==='show'){ const i=show.indexOf(t.id); if(i>=0) show.splice(i,1); else { show.push(t.id); fx(b,'pink'); } store('pult_shkola_show',show); b.textContent=show.includes(t.id)?'✓ В выступлении':'＋ В выступление'; }
  else if(a==='rep'){ mode='rep'; rp=0; repOk=0; drawBook(); }
  else if(a==='read'){ mode='read'; Speak.stop(); drawBook(); }
  else if(a==='rnext'){ rp=Math.min(rp+1,repScreens(t).length-1); drawBook(); }
  else if(a==='rback'){ if(rp>0){ rp--; drawBook(); } else { mode='read'; Speak.stop(); drawBook(); } }
  else if(a==='ok'){ const i=+b.dataset.i; if(i!==repOk) return; repOk++; b.classList.add('on'); b.textContent='✓'; fx(b,'gold');
    if(repOk>=3){ reps[t.id]=(reps[t.id]||0)+1; store('pult_shkola_rep',reps); setDone(t.id,true); chime(); const m=$('rpMsg'); if(m) m.textContent='Фокус выучен! Он отмечен в вашем дневнике.'; fx(book,'mix'); } }
});
modal.addEventListener('click',e=>{ if(e.target===modal) closeBook(); });
document.addEventListener('keydown',e=>{ if(!modal.classList.contains('on')||!cur) return;
  if(e.key==='Escape') closeBook();
  else if(e.key==='ArrowRight'){ if(mode==='rep'){ const b=book.querySelector('[data-act="rnext"]'); if(b) b.click(); } else step(1); }
  else if(e.key==='ArrowLeft'){ if(mode==='rep'){ const b=book.querySelector('[data-act="rback"]'); if(b) b.click(); } else step(-1); } });

/* ====================== МОЁ ВЫСТУПЛЕНИЕ ====================== */
const PRESETS=[
  ['👶 Малышам, 5 минут', ()=>auto(6,3)],
  ['🎒 Друзьям и классу, 10 минут', ()=>auto(9,5)],
  ['🍰 За праздничным столом', ()=>['spoon','hand','clips','glasses','banana','glass']],
  ['🧪 Научное шоу', ()=>['straw','soap','bridge','water','diver','balloon']]
];
function auto(maxAge,n){
  const pool=T.filter(t=>t.a&&t.a<=maxAge&&t.l===1&&t.c!=='legend').sort(()=>Math.random()-.5);
  const pick=[], cats={};
  pool.forEach(t=>{ if(pick.length<n && !cats[t.c]){ cats[t.c]=1; pick.push(t); } });
  pool.forEach(t=>{ if(pick.length<n && !pick.includes(t)) pick.push(t); });
  pick.sort((a,b)=>a.w-b.w);                               // самый сильный - в финал
  const quick=pick.findIndex(t=>t.m<=5); if(quick>0 && quick<pick.length-1){ const x=pick.splice(quick,1)[0]; pick.unshift(x); }
  return pick.map(t=>t.id);
}
function showTips(L){
  const tips=[];
  if(!L.length) return '';
  if(L.length<3) tips.push('Для выступления лучше всего <b>три-пять фокусов</b>. Меньше - зрители не успеют войти во вкус.');
  if(L.length>7) tips.push('Больше семи фокусов подряд - много. Зрители устают. Лучше <b>коротко и ярко</b>.');
  const last=L[L.length-1], best=Math.max(...L.map(t=>t.w));
  if(L.length>1 && last.w<best) tips.push('В финал поставьте <b>самый сильный</b> фокус (больше всего звёзд). Последнее чудо запоминается лучше всего.');
  if(L.length>1 && L[0].l>1) tips.push('Начинайте с <b>простого и быстрого</b> фокуса, чтобы зрители сразу поняли: будет интересно.');
  for(let i=1;i<L.length;i++) if(L[i].c===L[i-1].c && L[i].c==='card'){ tips.push('Два карточных фокуса подряд смотрятся похоже. Поставьте между ними фокус <b>с другой вещью</b>.'); break; }
  if(L.some(t=>!done[t.id])) tips.push('Не все фокусы отмечены как выученные. Пройдите <b>репетицию по шагам</b> для каждого.');
  if(!tips.length) tips.push('<b>Отличная программа!</b> Прогоните её целиком два раза: один раз перед зеркалом, второй - перед кем-то из родных.');
  tips.push('Перед началом разложите реквизит по порядку. В конце поклонитесь и скажите спасибо.');
  return tips.map(x=>'<p>'+x+'</p>').join('');
}
function renderShow(){
  const L=show.map(id=>byId[id]), total=L.reduce((s,t)=>s+mins(t),0);
  const props=[]; L.forEach(t=>{ if(!/^(Ничего|Только вы сами|Две руки)/.test(t.need)) props.push(`<li><b>${esc(t.t)}:</b> ${t.need}</li>`); });
  $('v-show').innerHTML=`<h2 class="shk-h">Моё выступление</h2>
    <p class="shk-sub">Соберите свою программу: добавляйте фокусы кнопкой «＋ В выступление» в карточке фокуса или попросите школу собрать за вас. Здесь же список реквизита и советы, как расставить номера.</p>
    <div class="sh-auto">${PRESETS.map((p,i)=>`<button class="btn" data-preset="${i}">${p[0]}</button>`).join('')}</div>
    <div class="sh-wrap">
      <div class="sh-box"><h3>Программа</h3>
        ${L.length?`<ol class="sh-list">${L.map((t,i)=>`<li class="sh-item" style="animation-delay:${i*.05}s"><span class="n">${i+1}</span><span class="ic">${t.i}</span>
          <span class="tx" data-open="${t.id}">${i===0?'<span class="rl">Открытие</span>':i===L.length-1&&L.length>1?'<span class="rl">Финал</span>':''}<b>${t.t}</b><small>${mins(t)} мин · ${LVL[t.l].toLowerCase()} · ${'★'.repeat(t.w)}${done[t.id]?' · выучен':''}</small></span>
          <button data-mv="-1" data-i="${i}" title="Выше" ${i?'':'disabled'}>▲</button><button data-mv="1" data-i="${i}" title="Ниже" ${i<L.length-1?'':'disabled'}>▼</button><button data-rm="${i}" title="Убрать">✕</button></li>`).join('')}</ol>
          <div class="dp-btns"><button class="btn gold" id="shPrint">🖨 Распечатать программу</button><button class="btn" id="shClear">Очистить</button></div>`
        :`<div class="sh-empty">Пока пусто.<br>Нажмите одну из кнопок выше - и школа соберёт программу за вас.<br>Или откройте любой фокус и нажмите «＋ В выступление».</div>`}
      </div>
      <div class="sh-box"><h3>Итого</h3>
        <div class="sh-total"><span><b>${L.length}</b>${plural(L.length,'фокус','фокуса','фокусов')}</span><span><b>${total}</b>${plural(total,'минута','минуты','минут')}</span><span><b>${L.filter(t=>done[t.id]).length}</b>выучено</span></div>
        ${props.length?`<h3>Реквизит</h3><ul class="sh-props">${props.join('')}</ul>`:''}
        ${L.length?`<h3>Советы режиссёра</h3><div class="sh-tips">${showTips(L)}</div>`:'<div class="sh-tips"><p>Хорошее выступление - это <b>три-пять фокусов</b>: быстрый для разогрева, пара разных в середине и самый сильный в финале.</p></div>'}
      </div>
    </div>
    <div class="sh-print" id="shPrintBox"></div>`;
}
$('v-show').addEventListener('click',e=>{
  const p=e.target.closest('[data-preset]'); if(p){ show=PRESETS[+p.dataset.preset][1]().filter(id=>byId[id]); store('pult_shkola_show',show); renderShow(); fx($('v-show').querySelector('.sh-box'),'mix'); chime(); return; }
  const m=e.target.closest('[data-mv]'); if(m){ const i=+m.dataset.i, j=i+(+m.dataset.mv); if(j>=0&&j<show.length){ const x=show[i]; show[i]=show[j]; show[j]=x; store('pult_shkola_show',show); renderShow(); } return; }
  const r=e.target.closest('[data-rm]'); if(r){ show.splice(+r.dataset.rm,1); store('pult_shkola_show',show); renderShow(); return; }
  const o=e.target.closest('[data-open]'); if(o){ openTrick(o.dataset.open,show.slice()); return; }
  if(e.target.id==='shClear'){ show=[]; store('pult_shkola_show',show); renderShow(); return; }
  if(e.target.id==='shPrint'){ const L=show.map(id=>byId[id]);
    $('shPrintBox').innerHTML=`<h2>Программа выступления</h2><ol>${L.map(t=>`<li><b>${t.t}</b> (${mins(t)} мин)${t.say?'<br><i>«'+t.say+'»</i>':''}</li>`).join('')}</ol>
      <h3>Реквизит</h3><ul>${L.map(t=>`<li>${t.t}: ${t.need}</li>`).join('')}</ul><h3>Памятка</h3><ul>${S.CODE.slice(0,3).map(c=>`<li>${c[1]}</li>`).join('')}</ul>`;
    printOnly($('v-show'),$('shPrintBox')); }
});
function printOnly(view,el){
  view.classList.add('printing'); el.classList.add('print-me');
  const clean=()=>{ view.classList.remove('printing'); el.classList.remove('print-me'); window.removeEventListener('afterprint',clean); };
  window.addEventListener('afterprint',clean); setTimeout(clean,60000);
  try{ window.print(); }catch(e){ clean(); }
}

/* ====================== КОДЕКС И ЭКЗАМЕН ====================== */
let qz=null;
function startQuiz(){
  const pool=S.QUIZ.map((x,i)=>i).sort(()=>Math.random()-.5).slice(0,10);
  qz={list:pool.map(i=>{ const [text,opts,right,why]=S.QUIZ[i]; const order=opts.map((_,k)=>k).sort(()=>Math.random()-.5);
    return {text,why,opts:order.map(k=>opts[k]),right:order.indexOf(right)}; }), i:0, score:0, answered:false};
  drawQuiz();
}
function diplomaHtml(name){
  const d=new Date(), date=d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  return `<div class="dp" id="dp"><div class="d1">Школа фокусов</div><div class="d2">ДИПЛОМ</div><div class="d3">настоящим подтверждается, что</div>
    <div class="d4">${esc(name||'Юный фокусник')}</div>
    <div class="d5">изучил кодекс фокусника, сдал экзамен и получает право удивлять друзей, родных и всех, кто окажется рядом. Обязуется не раскрывать секретов.</div>
    <div class="d6"><span>${date}</span><span>Пульт иллюзий</span></div><div class="seal">🎩</div></div>
    <div class="dp-btns"><button class="btn gold" id="dpPrint">🖨 Распечатать диплом</button><button class="btn" id="qzAgain">Пройти экзамен ещё раз</button></div>`;
}
function drawQuiz(){
  const box=$('qzBox'); if(!box) return;
  if(!qz){
    box.innerHTML = exam ? `<div class="qz-res"><div class="big">🎓</div><h3>Экзамен сдан</h3><p>Результат: ${exam.score} из 10. Диплом ждёт ниже.</p></div>`
      : `<div class="qz-res"><div class="big">📜</div><h3>Экзамен фокусника</h3><p>Десять вопросов о правилах и секретах мастерства. Чтобы получить диплом, нужно ответить верно хотя бы на восемь. Попыток сколько угодно.</p><button class="btn gold" id="qzStart">Начать экзамен</button></div>`;
    $('dpBox').innerHTML = exam ? diplomaHtml(exam.name) : '';
    return;
  }
  if(qz.i>=qz.list.length){
    const pass=qz.score>=8;
    box.innerHTML=`<div class="qz-res"><div class="big">${pass?'🏆':'🪄'}</div><h3>${pass?'Экзамен сдан!':'Почти получилось'}</h3>
      <p>Верных ответов: ${qz.score} из 10. ${pass?'Впишите имя, которое будет стоять в дипломе.':'Перечитайте кодекс фокусника выше и попробуйте ещё раз.'}</p>
      ${pass?`<input class="qz-name" id="qzName" maxlength="40" placeholder="Имя фокусника" value="${esc((exam&&exam.name)||'')}"><br><button class="btn gold" id="qzDip">Получить диплом</button>`:'<button class="btn gold" id="qzStart">Ещё попытка</button>'}</div>`;
    if(pass){ fx(box,'mix'); chime(); }
    return;
  }
  const x=qz.list[qz.i]; qz.answered=false;
  box.innerHTML=`<div class="rp-dots">${qz.list.map((_,i)=>`<i class="${i<=qz.i?'on':''}"></i>`).join('')}</div>
    <div class="rp-kick">Вопрос ${qz.i+1} из 10</div><div class="qz-q">${x.text}</div>
    <div class="qz-opts">${x.opts.map((o,k)=>`<button data-k="${k}">${o}</button>`).join('')}</div>
    <div class="qz-why" id="qzWhy"></div>
    <div class="qz-foot"><span class="sk-count">Верно: ${qz.score}</span><button class="btn gold" id="qzNext" style="visibility:hidden">${qz.i===9?'Узнать результат':'Дальше ▶'}</button></div>`;
}
function renderExam(){
  $('v-exam').innerHTML=`<h2 class="shk-h">Кодекс фокусника</h2>
    <p class="shk-sub">Семь правил, по которым живут фокусники всего мира - от школьного кружка до сцены Лас-Вегаса. Запомните их: на экзамене спросят.</p>
    <div class="cd-grid">${S.CODE.map((c,i)=>`<div class="cd" style="animation-delay:${i*.05}s"><i>${c[0]}</i><small>ПРАВИЛО ${i+1}</small><b>${c[1]}</b><p>${c[2]}</p></div>`).join('')}</div>
    <h2 class="shk-h">Экзамен и диплом</h2>
    <div class="qz" id="qzBox"></div><div id="dpBox"></div>`;
  drawQuiz();
}
$('v-exam').addEventListener('click',e=>{
  const id=e.target.id;
  if(id==='qzStart'||id==='qzAgain'){ startQuiz(); $('qzBox').scrollIntoView({behavior:'smooth',block:'center'}); return; }
  if(id==='qzNext'){ qz.i++; drawQuiz(); return; }
  if(id==='qzDip'){ const name=($('qzName').value||'').trim()||'Юный фокусник'; exam={name,score:qz.score}; store('pult_shkola_exam',exam); qz=null; rank(); drawQuiz();
    const d=$('dp'); if(d){ d.scrollIntoView({behavior:'smooth',block:'center'}); setTimeout(()=>fx(d,'gold'),500); } chime(); return; }
  if(id==='dpPrint'){ printOnly($('v-exam'),$('dpBox')); return; }
  const b=e.target.closest('.qz-opts button'); if(b && qz && !qz.answered){ qz.answered=true; const x=qz.list[qz.i], k=+b.dataset.k, ok=k===x.right;
    $('v-exam').querySelectorAll('.qz-opts button').forEach((o,i)=>{ o.disabled=true; if(i===x.right) o.classList.add('ok'); else if(i===k) o.classList.add('bad'); });
    if(ok){ qz.score++; fx(b,'gold'); }
    $('qzWhy').innerHTML=(ok?'<b style="color:var(--lime)">Верно!</b> ':'<b style="color:#ff6b8f">Не совсем.</b> ')+x.why;
    $('qzNext').style.visibility='visible'; $('v-exam').querySelector('.qz-foot .sk-count').textContent='Верно: '+qz.score; }
});

/* ====================== ВКЛАДКИ ====================== */
const TABS=['kurs','vse','show','exam']; let tab='kurs';
function refresh(){ rank(); if(tab==='kurs') renderKurs(); else if(tab==='vse') renderGrid(); else if(tab==='show') renderShow(); }
function go(t,keepHash){
  if(!TABS.includes(t)) t='kurs'; tab=t;
  TABS.forEach(x=>$('v-'+x).classList.toggle('on',x===t));
  document.querySelectorAll('#topnav a[data-tab]').forEach(a=>a.classList.toggle('cur',a.dataset.tab===t));
  if(t==='kurs') renderKurs(); else if(t==='vse'){ if(!$('skGrid')) renderVseShell(); else renderGrid(); } else if(t==='show') renderShow(); else renderExam();
  if(!keepHash) try{ history.replaceState(null,'','#'+t); }catch(e){}
}
$('topnav').addEventListener('click',e=>{ const a=e.target.closest('a[data-tab]'); if(a){ go(a.dataset.tab); window.scrollTo({top:Math.max(0,$('topnav').offsetTop-8),behavior:'smooth'}); } });
$('voiceBtn').addEventListener('click',Speak.toggle); Speak.label();
$('hTotal').textContent=T.length;
$('hStart').addEventListener('click',()=>{ openLesson=-1; go('kurs'); const el=document.querySelector('#v-kurs .ls.open')||$('v-kurs'); el.scrollIntoView({behavior:'smooth',block:'start'}); });
$('hLucky').addEventListener('click',()=>{ const pool=T.filter(t=>t.c!=='legend'&&!done[t.id]); const p=pool.length?pool:T; chime(); openTrick(p[Math.random()*p.length|0].id); });
function route(){
  const h=(location.hash||'').slice(1);
  if(byId[h]){ go('vse',true); openTrick(h); } else go(TABS.includes(h)?h:'kurs',true);
}
window.addEventListener('hashchange',()=>{ const h=(location.hash||'').slice(1); if(byId[h]){ if(!cur||cur.id!==h) openTrick(h); } else if(TABS.includes(h)&&h!==tab) go(h,true); });
rank(); route();
window.ShkolaPage={go,openTrick,get state(){ return {done,show,exam,tab}; }};
})();
