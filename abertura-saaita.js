/* Abertura vetorial: não controla a autenticação nem a conexão. */
(()=>{'use strict';
const layout=document.querySelector('.page .layout'),brand=layout?.querySelector('.brand'),panel=layout?.querySelector('.panel'),logo=brand?.querySelector('.brand-logo');
if(!logo||!panel||matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate)return;
try{if(sessionStorage.getItem('saaita.intro.v1')==='seen')return;sessionStorage.setItem('saaita.intro.v1','seen');}catch(_){}
const ns='http://www.w3.org/2000/svg',make=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e;};
let url,overlay,timer,watchdog,closed=false,moving=false;
function restore(){if(closed)return;closed=true;clearTimeout(timer);clearTimeout(watchdog);layout.classList.remove('saaita-intro-active','saaita-intro-reveal');brand.inert=false;panel.inert=false;overlay?.remove();if(url)URL.revokeObjectURL(url);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',restore);}
function hidden(){if(document.hidden)restore();}
try{
const data=logo.getAttribute('src');if(!data?.startsWith('data:image/svg+xml;base64,'))return;
const svg=new DOMParser().parseFromString(atob(data.split(',')[1]),'image/svg+xml').documentElement,g=svg.querySelector(':scope > g'),defs=svg.querySelector('defs'),p=[...g.children];
if(svg.localName!=='svg'||!defs||p.length!==29||p[14].getAttribute('class')!=='fil7'||p[12].getAttribute('class')!=='fil5')return;
const add=(i,c)=>p[i].setAttribute('class',(p[i].getAttribute('class')||'')+' '+c);
add(0,'intro-backing');[1,2,4,6,8,24,25,26,27,28].forEach(i=>add(i,'intro-map'));
add(12,'intro-rim');add(13,'intro-caption');add(14,'intro-first');[10,11].forEach(i=>add(i,'intro-i'));add(15,'intro-last');[16,17,18,19,20].forEach(i=>add(i,'intro-pencil'));[21,22,23].forEach((i,j)=>add(i,'intro-bar intro-bar-'+j));
// Second A copied from the original first A and replaced by the original pencil paths.
const el=t=>svg.ownerDocument.createElementNS(ns,t),clip=el('clipPath'),rect=el('rect');
clip.id='saaita-intro-a';for(const [k,v] of Object.entries({x:7346,y:8500,width:635,height:1200}))rect.setAttribute(k,v);clip.append(rect);defs.append(clip);
const ghost=el('g'),pos=el('g'),a=p[14].cloneNode(true);a.setAttribute('class','fil7');a.setAttribute('clip-path','url(#saaita-intro-a)');pos.setAttribute('transform','translate(632 0)');pos.append(a);ghost.setAttribute('class','intro-ghost');ghost.append(pos);g.insertBefore(ghost,p[16]);
const trace=p[12].cloneNode(true);trace.setAttribute('class','intro-trace');trace.setAttribute('pathLength','1');g.insertBefore(trace,p[12]);
const style=el('style');style.textContent=
'.intro-backing{opacity:0;animation:appear .18s 2.76s forwards}'+
'.intro-first{clip-path:inset(0 100% 0 0);animation:type .36s steps(2,end) .08s forwards}'+
'.intro-ghost{opacity:0;animation:ghost .86s .40s both}'+
'.intro-i{opacity:0;animation:appear .10s .56s forwards}'+
'.intro-last{clip-path:inset(0 100% 0 0);animation:type .28s steps(2,end) .68s forwards}'+
'.intro-pencil{opacity:0;transform:translateY(650px);animation:pencil .36s 1.02s cubic-bezier(.2,.75,.3,1) forwards}'+
'.intro-map{opacity:0;transform:translateX(4200px);animation:map .52s 1.38s cubic-bezier(.16,.85,.2,1) forwards}'+
'.intro-rim{opacity:0;animation:appear .18s 2.32s forwards}'+
'.intro-trace{fill:none;stroke:white;stroke-width:70;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;opacity:0;animation:trace .63s 1.92s linear forwards}'+
'.intro-bar{transform-box:fill-box;transform-origin:bottom;transform:scaleY(0);animation:bar .36s cubic-bezier(.2,.8,.2,1) forwards}'+
'.intro-bar-0{animation-delay:2.29s}.intro-bar-1{animation-delay:2.43s}.intro-bar-2{animation-delay:2.57s}.intro-caption{opacity:0;animation:appear .15s 2.80s forwards}'+
'@keyframes appear{to{opacity:1}}@keyframes type{to{clip-path:inset(0 0 0 0)}}@keyframes ghost{0%{opacity:0}8%,68%{opacity:1}100%{opacity:0}}'+
'@keyframes pencil{to{opacity:1;transform:translateY(0)}}@keyframes map{to{opacity:1;transform:translateX(0)}}@keyframes trace{0%{opacity:1;stroke-dashoffset:1}85%{opacity:1;stroke-dashoffset:0}100%{opacity:0;stroke-dashoffset:0}}@keyframes bar{to{transform:scaleY(1)}}';
defs.append(style);url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
overlay=make('div','saaita-intro');overlay.setAttribute('role','region');overlay.setAttribute('aria-label','Apresentação do SAAITA');
const mark=make('div','saaita-intro-mark'),im=make('img'),final=make('img','saaita-intro-final');im.alt='';final.alt='';final.src=data;mark.setAttribute('aria-hidden','true');mark.append(im,final);
const skip=make('button','saaita-intro-skip');skip.type='button';skip.textContent='Pular abertura';skip.onclick=()=>{restore();document.getElementById('email')?.focus({preventScroll:true});};overlay.append(mark,skip);
function fly(){if(closed||moving)return;moving=true;const from=mark.getBoundingClientRect(),to=logo.getBoundingClientRect();if(!to.width||!from.width){restore();return;}
mark.classList.add('is-complete');layout.classList.add('saaita-intro-reveal');overlay.classList.add('is-leaving');
const dx=to.left+to.width/2-from.left-from.width/2,dy=to.top+to.height/2-from.top-from.height/2,scale=Math.min(to.width/from.width,to.height/from.height);
mark.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'}],{duration:650,easing:'cubic-bezier(.22,.78,.24,1)',fill:'forwards'}).finished.then(()=>{if(closed)return;restore();const copy=brand.querySelector('.brand-copy');copy?.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:520,easing:'steps(22,end)'});},restore);}
layout.classList.add('saaita-intro-active');brand.inert=true;panel.inert=true;layout.append(overlay);
im.addEventListener('load',()=>{if(!closed)timer=setTimeout(fly,2970);},{once:true});im.addEventListener('error',restore,{once:true});im.src=url;
watchdog=setTimeout(restore,4300);window.addEventListener('pagehide',restore,{once:true});document.addEventListener('visibilitychange',hidden);
}catch(_){restore();}
})();