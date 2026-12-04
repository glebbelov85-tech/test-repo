/* Пульт иллюзий 2.0 - эффекты волшебства: звёздное небо, искры за курсором, вспышки, звон,
   занавес, появление карточек, шляпа со случайным чудом. Подключается последним. */
(function(){
'use strict';
const body=document.body, reduce=window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
let on=true; try{ on=localStorage.getItem('pult_magia')!=='0'; }catch(e){}
if(reduce) on=false;
const COL={gold:['#ffd66b','#ffb52e','#fff3c4','#ffffff'], pink:['#ff3fd8','#ff8bd8','#ffffff','#a98bff'], mix:['#ffd66b','#2ff3ff','#ff3fd8','#ffffff','#b6ff3b']};

/* ---------- слои ---------- */
const aur=document.createElement('div'); aur.className='mg-aurora'; aur.innerHTML='<i></i><i></i><i></i>'; body.prepend(aur);
const bg=document.createElement('canvas'); bg.id='mgBg'; body.prepend(bg);
const fxc=document.createElement('canvas'); fxc.id='mgFx'; body.appendChild(fxc);
const bgx=bg.getContext('2d'), fx=fxc.getContext('2d');
let W=0,H=0,D=1, stars=[], shoot=null;
function size(){
  D=Math.min(window.devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
  [bg,fxc].forEach(c=>{ c.width=W*D; c.height=H*D; });
  const n=Math.round(Math.min(170,W*H/9000)); stars=[];
  for(let i=0;i<n;i++) stars.push({x:Math.random()*W,y:Math.random()*H,r:Math.random()<.12?1.6:Math.random()*.9+.35,p:Math.random()*6.28,s:.5+Math.random()*1.6,h:Math.random()<.2?45:Math.random()<.5?200:280});
}
size(); window.addEventListener('resize',size);

/* ---------- частицы ---------- */
const parts=[];
function spark(x,y,vx,vy,life,size,color,grav){ if(parts.length>420) return; parts.push({x,y,vx,vy,life,max:life,size,color,rot:Math.random()*6.28,vr:(Math.random()-.5)*6,grav:grav==null?120:grav}); }
function burst(x,y,n,kind,power){
  if(!on) return; const c=COL[kind]||COL.mix; power=power||1;
  for(let i=0;i<n;i++){ const a=Math.random()*6.283, v=(60+Math.random()*240)*power; spark(x,y,Math.cos(a)*v,Math.sin(a)*v-60,.6+Math.random()*.9,2+Math.random()*4.5,c[Math.random()*c.length|0]); }
}
function burstEl(el,kind){ if(!el||!on) return; const r=el.getBoundingClientRect(); if(!r.width) return;
  const n=Math.min(70,26+Math.round(r.width/12));
  for(let i=0;i<4;i++) burst(r.left+r.width*(.15+.7*Math.random()), r.top+r.height*(.2+.6*Math.random()), n/4|0, kind||'gold', .9); }
function star4(g,x,y,r,rot){ g.save(); g.translate(x,y); g.rotate(rot); g.beginPath();
  for(let i=0;i<8;i++){ const a=i*Math.PI/4, rr=i%2?r*.32:r; g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr); } g.closePath(); g.fill(); g.restore(); }

/* ---------- звук ---------- */
let ac=null;
function chime(){
  if(!on) return;
  try{
    ac=ac||new (window.AudioContext||window.webkitAudioContext)(); if(ac.state==='suspended') ac.resume();
    const t=ac.currentTime; [1318.5,1568,2093,2637].forEach((f,i)=>{
      const o=ac.createOscillator(), g=ac.createGain(); o.type=i%2?'triangle':'sine'; o.frequency.value=f;
      g.gain.setValueAtTime(0,t+i*.07); g.gain.linearRampToValueAtTime(.06,t+i*.07+.015); g.gain.exponentialRampToValueAtTime(.0001,t+i*.07+.9);
      o.connect(g); g.connect(ac.destination); o.start(t+i*.07); o.stop(t+i*.07+1); });
  }catch(e){}
}

/* ---------- кадр ---------- */
let last=performance.now(), bgSkip=0;
function frame(now){
  const dt=Math.min(.05,(now-last)/1000); last=now;
  // sky (every second frame, and not while a card covers the screen)
  if(on && !document.hidden && !body.classList.contains('has-full') && (bgSkip^=1)){
    bgx.setTransform(D,0,0,D,0,0); bgx.clearRect(0,0,W,H);
    const t=now/1000;
    stars.forEach(s=>{ const a=.25+.75*Math.abs(Math.sin(s.p+t*s.s)); bgx.globalAlpha=a*.85; bgx.fillStyle=`hsl(${s.h},90%,88%)`;
      if(s.r>1.4) star4(bgx,s.x,s.y,s.r*2.4*a,0); else { bgx.beginPath(); bgx.arc(s.x,s.y,s.r,0,7); bgx.fill(); } });
    if(!shoot && Math.random()<.004) shoot={x:Math.random()*W*.8,y:Math.random()*H*.4,vx:500+Math.random()*300,vy:180+Math.random()*120,life:1};
    if(shoot){ shoot.x+=shoot.vx*dt*2; shoot.y+=shoot.vy*dt*2; shoot.life-=dt*2.4;
      const g=bgx.createLinearGradient(shoot.x,shoot.y,shoot.x-shoot.vx*.16,shoot.y-shoot.vy*.16); g.addColorStop(0,'rgba(255,255,255,'+Math.max(0,shoot.life)+')'); g.addColorStop(1,'rgba(255,255,255,0)');
      bgx.globalAlpha=1; bgx.strokeStyle=g; bgx.lineWidth=2; bgx.beginPath(); bgx.moveTo(shoot.x,shoot.y); bgx.lineTo(shoot.x-shoot.vx*.16,shoot.y-shoot.vy*.16); bgx.stroke();
      if(shoot.life<=0) shoot=null; }
    bgx.globalAlpha=1;
  }
  // sparks
  if(parts.length || fxc._dirty){
    fx.setTransform(D,0,0,D,0,0); fx.clearRect(0,0,W,H); fxc._dirty=parts.length>0;
    fx.globalCompositeOperation='lighter';
    for(let i=parts.length-1;i>=0;i--){ const p=parts[i]; p.life-=dt; if(p.life<=0){ parts.splice(i,1); continue; }
      p.vy+=p.grav*dt; p.vx*=.985; p.x+=p.vx*dt; p.y+=p.vy*dt; p.rot+=p.vr*dt;
      const k=p.life/p.max; fx.globalAlpha=Math.min(1,k*1.6); fx.fillStyle=p.color; star4(fx,p.x,p.y,p.size*(.4+k*.8),p.rot); }
    fx.globalAlpha=1; fx.globalCompositeOperation='source-over';
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- искры за курсором и от нажатий ---------- */
let lx=0, ly=0;
const quiet = t => !on || body.classList.contains('present') || (t && t.closest && t.closest('.stage,.sk-book,input'));
document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse' || quiet(e.target)) return;
  const d=Math.hypot(e.clientX-lx,e.clientY-ly); if(d<22) return; lx=e.clientX; ly=e.clientY;
  const c=COL.mix; spark(e.clientX,e.clientY,(Math.random()-.5)*40,20+Math.random()*30,.5+Math.random()*.5,1.8+Math.random()*3,c[Math.random()*c.length|0],60);
},{passive:true});
document.addEventListener('click',e=>{
  if(!on) return; const b=e.target.closest && e.target.closest('.btn,.topnav a,.sk-tile,.sk-chips button,.toc-tile,.mx button'); if(!b) return;
  if(b.classList.contains('secret')){ const card=b.closest('.card'); burst(e.clientX,e.clientY,34,'gold',1.2); if(card) setTimeout(()=>burstEl(card,'gold'),260); chime(); }
  else burst(e.clientX,e.clientY,9,'mix',.5);
},true);

/* ---------- появление карточек ---------- */
if('IntersectionObserver' in window && !reduce){
  const io=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; const el=e.target; io.unobserve(el);
    el.style.animationDelay=(el._mgD||0)+'s'; el.classList.remove('mg-wait'); el.classList.add('mg-in');
    el.addEventListener('animationend',function h(ev){ if(ev.target!==el) return; el.classList.remove('mg-in'); el.style.animationDelay=''; el.removeEventListener('animationend',h); }); }),{rootMargin:'0px 0px -6% 0px',threshold:.04});
  document.querySelectorAll('.grid').forEach(g=>[...g.children].forEach((c,i)=>{ c._mgD=(i%3)*.09; }));
  document.querySelectorAll('.card,.section-title').forEach(el=>{ if(el.getBoundingClientRect().top>innerHeight*.9){ el.classList.add('mg-wait'); io.observe(el); } });
  // safety net: never leave anything hidden
  setTimeout(()=>window.addEventListener('scroll',()=>{},{passive:true}),0);
}

/* ---------- подсветка текущего раздела в меню ---------- */
(function(){
  const links=[...document.querySelectorAll('#topnav a[data-go]')].filter(a=>{ const el=document.getElementById(a.dataset.go); return el && el.classList.contains('section-title'); });
  if(!links.length) return; let tick=false;
  function upd(){ tick=false; let cur=null; links.forEach(a=>{ if(document.getElementById(a.dataset.go).getBoundingClientRect().top<innerHeight*.4) cur=a; }); links.forEach(a=>a.classList.toggle('cur',a===cur)); }
  window.addEventListener('scroll',()=>{ if(!tick){ tick=true; requestAnimationFrame(upd); } },{passive:true}); upd();
})();

/* ---------- выключатель ---------- */
(function(){
  const nav=document.getElementById('topnav'); if(!nav) return;
  const sep=document.createElement('span'); sep.className='nav-sep';
  const a=document.createElement('a'); a.className='mg-btn'; a.title='Искры, звёзды и звон';
  function label(){ a.textContent=on?'✨ Волшебство: вкл':'✨ Волшебство: выкл'; body.classList.toggle('mg-off',!on); }
  a.onclick=()=>{ on=!on; try{ localStorage.setItem('pult_magia',on?'1':'0'); }catch(e){} label();
    if(on){ const r=a.getBoundingClientRect(); burst(r.left+r.width/2,r.top+r.height/2,40,'mix'); chime(); } else { parts.length=0; bgx.setTransform(1,0,0,1,0,0); bgx.clearRect(0,0,bg.width,bg.height); } };
  const voice=document.getElementById('voiceBtn'); if(voice){ voice.after(sep); sep.after(a); } else nav.appendChild(a);
  label();
})();

/* ---------- шляпа: случайное чудо ---------- */
(function(){
  const hat=document.getElementById('heroHat'), rnd=document.getElementById('heroRandom'), sk=document.getElementById('heroShkola');
  function lucky(){
    const cards=[...document.querySelectorAll('.card')]; if(!cards.length) return;
    const c=cards[Math.random()*cards.length|0];
    if(hat){ hat.classList.add('pop'); const r=hat.getBoundingClientRect(); burst(r.left+r.width*.45,r.top+r.height*.35,46,'mix',1.2); setTimeout(()=>hat.classList.remove('pop'),1500); }
    chime();
    setTimeout(()=>{ c.classList.remove('mg-wait'); c.scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'}); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); setTimeout(()=>burstEl(c,'gold'),700); }, hat?650:0);
  }
  if(hat) hat.addEventListener('click',lucky);
  if(rnd) rnd.addEventListener('click',lucky);
  if(sk) sk.addEventListener('click',()=>{ const el=document.getElementById('shkola'); if(el) el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); });
  // sparkles rising from the hat
  if(hat && !reduce) setInterval(()=>{ if(!on||document.hidden||body.classList.contains('has-full')) return; const r=hat.getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight) return;
    const c=COL.mix; spark(r.left+r.width*(.3+Math.random()*.3),r.top+r.height*.42,(Math.random()-.5)*50,-60-Math.random()*70,1+Math.random()*.8,2+Math.random()*3,c[Math.random()*c.length|0],-10); },160);
})();

/* ---------- занавес (один раз за посещение) ---------- */
(function(){
  let seen=false; try{ seen=sessionStorage.getItem('pult_curtain')==='1'; sessionStorage.setItem('pult_curtain','1'); }catch(e){}
  if(seen || reduce || location.hash) return;
  const c=document.createElement('div'); c.className='mg-curtain'; c.innerHTML='<b></b><b></b><span>Пульт иллюзий<small>ПРЕДСТАВЛЕНИЕ НАЧИНАЕТСЯ</small></span>';
  body.appendChild(c);
  const open=()=>{ if(c.classList.contains('open')) return; c.classList.add('open'); c.style.pointerEvents='none'; burst(innerWidth/2,innerHeight/2,70,'gold',1.5); setTimeout(()=>c.remove(),1700); };
  c.addEventListener('click',open); setTimeout(open,1100);
})();

window.Magia={burst,burstEl,chime,get on(){return on;}};
})();
