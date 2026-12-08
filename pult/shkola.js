/* Пульт иллюзий 2.1 - раздел 10 на главной: витрина Школы фокусов.
   Сама школа живёт на отдельной странице shkola.html, данные - в shkola-data.js. */
(function(){
'use strict';
const S=window.SHKOLA; if(!S) return;
const T=S.T, CATS=S.CATS, LVL=S.LVL;
let done={}; try{ done=JSON.parse(localStorage.getItem('pult_shkola_done')||'{}')||{}; }catch(e){}
const RANKS=[[0,'Зритель'],[1,'Ученик фокусника'],[6,'Фокусник'],[15,'Иллюзионист'],[28,'Маг'],[T.length,'Великий маг']];
const stars=n=>'★'.repeat(n)+'<s>'+'★'.repeat(5-n)+'</s>';
const n=T.filter(t=>done[t.id]).length; let r=RANKS[0][1]; RANKS.forEach(x=>{ if(n>=x[0]) r=x[1]; });

const html = `<div class="section-title" id="shkola"><b>10</b> Школа фокусов - научитесь показывать чудеса сами</div>
<div class="sk" id="sk">
  <div class="sk-banner">
    <div class="sk-b-l"><h3>🎓 Школа фокусов</h3>
      <p>Отдельная страница, где учат показывать фокусы: курс из ${S.COURSE.length} уроков, ${T.length} знаменитых трюков по шагам, репетиция перед зеркалом, сборка собственного выступления, кодекс фокусника, экзамен и диплом.</p>
      <p style="margin-top:8px;color:var(--gold)">Ваш ранг: <b>${r}</b> · выучено ${n} из ${T.length}</p></div>
    <div style="display:flex;flex-direction:column;gap:8px"><a class="btn gold" href="shkola.html#kurs">Открыть школу →</a><a class="btn" href="shkola.html#show" style="padding:9px 16px;font-size:13.5px">🎬 Собрать выступление</a></div>
  </div>
  <div class="sk-chips" id="skChips">${CATS.map((c,i)=>`<button data-c="${c[0]}" class="${i?'':'on'}">${c[1]}</button>`).join('')}<button data-c="easy" class="alt">Только лёгкие</button></div>
  <div class="sk-grid" id="skGrid"></div>
</div>`;
const grids=document.querySelectorAll('.grid'); grids[grids.length-1].insertAdjacentHTML('afterend', html);

const grid=document.getElementById('skGrid'), chips=document.getElementById('skChips');
let cat='all', easy=false;
function render(){
  const list=T.filter(t=>(cat==='all'||t.c===cat)&&(!easy||t.l===1));
  grid.innerHTML=list.map((t,k)=>`<a class="sk-tile c-${t.c} ${done[t.id]?'done':''}" href="shkola.html#${t.id}" style="animation-delay:${Math.min(k,14)*.03}s">
    <span class="sk-ic">${t.i}</span><span class="sk-t">${t.t}</span><span class="sk-en">${t.en}</span>
    <span class="sk-meta"><em class="l${t.l}">${LVL[t.l]}</em>${t.a?`<em class="ag">${t.a}+</em>`:''}<em class="st">${stars(t.w)}</em></span><span class="sk-ok">✓</span></a>`).join('') || '<div class="sk-empty">В этом разделе лёгких фокусов нет - снимите фильтр.</div>';
}
chips.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.c==='easy'){ easy=!easy; b.classList.toggle('on',easy); }
  else { cat=b.dataset.c; chips.querySelectorAll('button:not(.alt)').forEach(x=>x.classList.toggle('on',x===b)); }
  render(); });
render();
window.Shkola={count:T.length};
})();
