(()=>{
'use strict';
const W=1080,H=1920,CW=3,CH=4,COLS=360,ROWS=480,D=23,SS=2,AS=8;
const art=document.getElementById('art'),ctx=art.getContext('2d',{alpha:false}),stage=document.querySelector('.stage');
const loading=document.getElementById('loading'),bar=document.getElementById('bar'),clock=document.getElementById('clock'),toggle=document.getElementById('toggle'),zoomLabel=document.getElementById('zoomlevel');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>1-Math.pow(1-clamp(x),3),smooth=x=>(x=clamp(x),x*x*(3-2*x));
let seed=1172026;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const chars=' .,:;!|/+-=<>[]{}0123456789ABCDEF#$%@*';
const atlas=document.createElement('canvas');atlas.width=CW*AS*chars.length;atlas.height=CH*AS;
const a=atlas.getContext('2d');a.fillStyle='#fff9ed';a.textAlign='center';a.textBaseline='middle';a.font=`bold ${CH*AS*.99}px monospace`;
for(let i=1;i<chars.length;i++)a.fillText(chars[i],(i+.5)*CW*AS,CH*AS*.54);
const plate=document.createElement('canvas');plate.width=W*SS;plate.height=H*SS;
const pc=plate.getContext('2d',{alpha:false});
let indices=new Uint8Array(COLS*ROWS),alphas=new Float32Array(COLS*ROWS),particles=[],index=0;
const config=[{cx:.467,cy:.55,end:4.7},{cx:.53,cy:.33,end:2.9}];
let current=0,playing=true,last=null,raf=0,manual=false,cam={z:1.08,x:.5,y:.5};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function build(which){
 index=which;seed=1172026+which;const data=atob(PORTRAITS[which]);
 pc.setTransform(1,0,0,1,0,0);pc.globalAlpha=1;pc.fillStyle='#000';pc.fillRect(0,0,plate.width,plate.height);particles=[];
 for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
  const k=y*COLS+x,l=data.charCodeAt(k)/255;
  if(l<.065){indices[k]=0;alphas[k]=0;continue;}
  let ix;
  if(l<.20)ix=1+(rnd()*9|0);
  else if(l<.36)ix=6+(rnd()*18|0);
  else ix=17+(rnd()*(chars.length-17)|0);
  const opacity=clamp(.17+.90*Math.pow(l,.69));
  indices[k]=ix;alphas[k]=opacity;
  pc.globalAlpha=opacity;pc.drawImage(atlas,ix*CW*AS,0,CW*AS,CH*AS,x*CW*SS,y*CH*SS,CW*SS,CH*SS);
  if((x+3*y)%9===0){
   const angle=rnd()*Math.PI*2,dist=30+rnd()*280;
   particles.push({x:x*CW,y:y*CH,ix,opacity,delay:.12+2.10*(.55*(1-x/COLS)+.45*y/ROWS)+rnd()*.32,dx:Math.cos(angle)*dist,dy:Math.sin(angle)*dist});
  }
 }
 pc.globalAlpha=1;
}
function fitCam(z,x,y){return {z:clamp(z,1,12),x:clamp(x,.5/z,1-.5/z),y:clamp(y,.5/z,1-.5/z)};}
function autoCam(t){const u=smooth((t-8.5)/13.7),d=config[index],z=1.08*Math.pow(d.end/1.08,u);return fitCam(z,.5+(d.cx-.5)*u,.5+(d.cy-.5)*u);}
function layout(){const r=stage.getBoundingClientRect(),width=Math.min(r.width,r.height*9/16);art.style.width=width+'px';art.style.height=width*16/9+'px';const pw=Math.max(1,Math.round(width*Math.min(devicePixelRatio||1,3)));art.width=pw;art.height=Math.round(pw*16/9);draw(current);}
function transform(){const s=art.width/W,z=cam.z;ctx.setTransform(s*z,0,0,s*z,art.width/2-s*z*cam.x*W,art.height/2-s*z*cam.y*H);}
function drawDense(){
 const z=cam.z;
 // At strong magnification draw each visible character from the high-resolution glyph atlas.
 // No rasterized portrait is stretched during manual or automatic close-ups.
 if(z<2.5){ctx.globalAlpha=1;ctx.drawImage(plate,0,0,W,H);return;}
 const x0=Math.max(0,Math.floor((cam.x-.5/z)*COLS)-1),x1=Math.min(COLS,Math.ceil((cam.x+.5/z)*COLS)+1);
 const y0=Math.max(0,Math.floor((cam.y-.5/z)*ROWS)-1),y1=Math.min(ROWS,Math.ceil((cam.y+.5/z)*ROWS)+1);
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
  const k=y*COLS+x,ix=indices[k];if(!ix)continue;
  ctx.globalAlpha=alphas[k];ctx.drawImage(atlas,ix*CW*AS,0,CW*AS,CH*AS,x*CW,y*CH,CW,CH);
 }
}
function draw(t){
 if(!manual)cam=autoCam(t);
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,art.width,art.height);transform();
 if(t<4.2&&!manual){
  // Progressive diagonal wave reveals the dense plate while individual code particles converge.
  const f=clamp(t/3.6),d=f*(W+H)+.04*W;
  ctx.save();ctx.beginPath();ctx.moveTo(W,-1);ctx.lineTo(W-d,-1);ctx.lineTo(W,-1+d);ctx.closePath();ctx.clip();ctx.globalAlpha=1;ctx.drawImage(plate,0,0,W,H);ctx.restore();
  for(const p of particles){const q=clamp((t-p.delay)/1.7);if(q<=0||q>=1)continue;const k=1-ease(q);ctx.globalAlpha=p.opacity*smooth(q*3.2)*(1-smooth((q-.8)/.2));ctx.drawImage(atlas,(q<.45?17+(Math.floor(t*15+p.x+p.y)%(chars.length-17)):p.ix)*CW*AS,0,CW*AS,CH*AS,p.x+k*p.dx,p.y+k*p.dy,CW,CH);}
  if(t>3.6){ctx.globalAlpha=smooth((t-3.6)/.6);ctx.drawImage(plate,0,0,W,H);}
 }else drawDense();
 ctx.globalAlpha=1;
 zoomLabel.textContent=cam.z.toFixed(1)+'×';
}
function update(){bar.style.width=(100*current/D)+'%';clock.textContent='00:'+String(Math.floor(current)).padStart(2,'0')+' / 00:23';toggle.textContent=current>=D?'Сначала':playing?'Пауза':'Продолжить';}
let lastDraw=0;
function tick(now){if(!playing)return;if(last===null)last=now;current=Math.min(D,current+Math.min((now-last)/1000,.13));last=now;if(now-lastDraw>=30||current>=D){draw(current);update();lastDraw=now;}if(current>=D){playing=false;update();return;}raf=requestAnimationFrame(tick);}
function restart(){cancelAnimationFrame(raf);manual=false;current=0;last=null;playing=true;draw(current);update();raf=requestAnimationFrame(tick);}
function pause(){if(current>=D){restart();return;}playing=!playing;last=null;cancelAnimationFrame(raf);update();if(playing)raf=requestAnimationFrame(tick);}
function enterManual(){cancelAnimationFrame(raf);playing=false;manual=true;current=Math.max(4.2,current);last=null;update();}
function zoom(f,px=.5,py=.5){enterManual();const old=cam.z,z=clamp(old*f,1,12);cam=fitCam(z,cam.x+(px-.5)*(1/old-1/z),cam.y+(py-.5)*(1/old-1/z));draw(current);}
function pan(dx,dy){enterManual();cam=fitCam(cam.z,cam.x-dx/art.clientWidth/cam.z,cam.y-dy/art.clientHeight/cam.z);draw(current);}
document.getElementById('restart').addEventListener('click',restart);toggle.addEventListener('click',pause);
document.getElementById('plus').addEventListener('click',()=>zoom(1.6));document.getElementById('minus').addEventListener('click',()=>zoom(1/1.6));
document.getElementById('fit').addEventListener('click',()=>{enterManual();cam=fitCam(1,.5,.5);draw(current);});

art.addEventListener('wheel',e=>{e.preventDefault();const r=art.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.002), (e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);},{passive:false});
const active=new Map();
art.addEventListener('pointerdown',e=>{art.setPointerCapture(e.pointerId);active.set(e.pointerId,{x:e.clientX,y:e.clientY});});
art.addEventListener('pointermove',e=>{if(!active.has(e.pointerId))return;const old=active.get(e.pointerId);active.set(e.pointerId,{x:e.clientX,y:e.clientY});if(active.size===1){const dx=e.clientX-old.x,dy=e.clientY-old.y;if(Math.abs(dx)+Math.abs(dy)>0)pan(dx,dy);}else if(active.size===2){const other=[...active].find(([id])=>id!==e.pointerId)[1],d0=Math.hypot(old.x-other.x,old.y-other.y),d1=Math.hypot(e.clientX-other.x,e.clientY-other.y),r=art.getBoundingClientRect();if(d0>3&&d1>3)zoom(d1/d0,((e.clientX+other.x)/2-r.left)/r.width,((e.clientY+other.y)/2-r.top)/r.height);}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])art.addEventListener(event,e=>active.delete(e.pointerId));
document.addEventListener('visibilitychange',()=>{last=null;});new ResizeObserver(layout).observe(stage);
build(0);layout();loading.hidden=true;if(reduce){current=4.2;playing=false;draw(current);update();}else restart();
})();
