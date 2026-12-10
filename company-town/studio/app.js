import {appearanceFor} from './appearance.js';
import {StudioRenderer} from './raster.js';
import * as T from './vendor/three.js';
import {makePodium} from './podium.js';
import {makeBody, makeHead, shadow, loadPatches, disposeModelResources, brandIcon, colors, outfits, hats, looks, lights} from './model.js';

const $=s=>document.querySelector(s), stage=$('#stage'), canvas=$('#viewer'), panel=$('#options');
const tabs=[...document.querySelectorAll('[role=tab]')], info={hat:hats,face:looks,color:colors,outfit:outfits};
const initial={hat:0,color:0,outfit:0,face:0};
let state, current='hat', noticeTimer;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let target=-.34, yaw=target, pointer=null, flash=-1000;
function toast(msg){clearTimeout(noticeTimer);$('#notice').textContent=msg;$('#notice').classList.add('show');noticeTimer=setTimeout(()=>$('#notice').classList.remove('show'),2300)}
const scene=new T.Scene(), camera=new T.PerspectiveCamera(31,1,.1,33);
const avatar=new T.Group(),stand=makePodium(T),floor=shadow();
avatar.add(floor);scene.add(stand,avatar);lights(scene);
const thumbnails=new Map();
let renderer,head,body,frame,observer,closed=false;
function setup(){
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
 if(!context){renderer=new StudioRenderer(canvas);return}
 renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setClearColor(0,0);
}
function photo(key,id){
 const code=[key,id,state.color,key==='hat'?state.face:state.hat].join('-');if(thumbnails.has(code))return thumbnails.get(code);
 const sample=new T.Scene(), model=makeHead({...state,[key]:id});
 if(key==='face')model.rotation.y=0;else model.rotation.y=-.245;
 sample.add(model);lights(sample);
 const d=key==='face'?1.21:1.3;
 const cam=new T.OrthographicCamera(-d,d,d,-d,.1,20);
 const y=(key==='hat'?id:state.hat)===2?.26:.12;
 cam.position.set(0,.4+y,6);cam.lookAt(0,y,0);
 const previous=renderer.getSize(new T.Vector2()),ratio=renderer.getPixelRatio();
 renderer.setPixelRatio(1);renderer.setSize(228,228,false);renderer.render(sample,cam);
 const result=canvas.toDataURL('image/png');
 renderer.setPixelRatio(ratio);renderer.setSize(previous.x,previous.y,false);
 if(thumbnails.size>48)thumbnails.clear();thumbnails.set(code,result);
 return result
}
function layout(){
 let w=stage.clientWidth,h=stage.clientHeight;
 renderer.setPixelRatio(renderer.cpu ? Math.min(1.9,1540/h) : Math.min(devicePixelRatio||1,1.75,1480/h));
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=2*Math.atan(Math.max(2.48,1.89/camera.aspect)/12.55)*180/Math.PI;camera.updateProjectionMatrix();
 camera.position.set(0,3.08,12.45);camera.lookAt(0,1.405,0);draw();
}
function update(animate=true){
 if(body)avatar.remove(body);if(head)avatar.remove(head);
 body=makeBody(state);head=makeHead(state);head.position.y=2.3;
 avatar.add(body,head);
 if(animate)flash=performance.now();
 populate();
}
function draw(time=performance.now()){
 if(!head)return;
 const t=time/1000, gentle=motion.matches?0:1;
 const pulse=Math.max(0,Math.min(1,(time-flash)/270));
 const bounce=Math.sin(pulse*Math.PI)*.04*gentle;
 const breath=(renderer.cpu?0:1)*gentle*Math.sin(2.15*t);
 head.position.y=2.302+breath*.015+bounce;
 head.rotation.set(-.043,.026*(renderer.cpu?0:1)*gentle*Math.sin(t*1.26),-.03+.017*(renderer.cpu?0:1)*gentle*Math.cos(t*1.37));
 body.userData.torso.position.y=.01*breath;
 head.userData.blink(gentle>0&&(t%4.77>4.62&&t%4.77<4.74));
 avatar.rotation.y=yaw;
 renderer.render(scene,camera);
}
function title(key,index){const raw=info[key][index];return typeof raw==='string'?raw:raw[key==='outfit'?1:0]}
function sync(){
 [...panel.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===state[current])));
 $('#active').textContent=title(current,state[current]);$('#index').textContent=[state[current]+1,info[current].length].map(n=>String(n).padStart(2,'0')).join(' / ');
 draw()
}
function populate(){
 tabs.forEach(t=>{t.setAttribute('aria-selected',String(t.id===current));t.tabIndex=t.id===current?0:-1});
 panel.dataset.tab=current;panel.setAttribute('aria-labelledby',current);panel.replaceChildren();
 info[current].forEach((entry,i)=>{
  const node=document.createElement('button');node.className='choice';
  node.title=title(current,i);node.setAttribute('aria-label',node.title);
  if(current==='color'){
    const el=document.createElement('div');el.className='swatch';el.style.setProperty('--c',entry[1]);el.style.setProperty('--light',entry[2]);node.append(el)
  }else{
    const img=new Image();img.alt='';img.draggable=false;
    img.src=current==='outfit'?brandIcon(entry[0]):photo(current,i);
    node.append(img)
  }
  node.addEventListener('click',()=>{
    if(i===state[current])return;
    state[current]=i;
    if(current==='outfit'||current==='color'){avatar.remove(body);body=makeBody(state);avatar.add(body)}
    if(current!=='outfit'){avatar.remove(head);head=makeHead(state);avatar.add(head)}
    if(current!=='outfit')target=-.34+Math.round((target+.34)/(2*Math.PI))*2*Math.PI;
    flash=performance.now();sync();
  });
  panel.append(node)
 });
 sync()
}
function turn(delta){target+=delta;draw()}
function controls(gm, revision){
 tabs.forEach((t,i)=>{
  t.onclick=()=>{current=t.id;populate()};
  t.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
    const next=tabs[(i+(e.key==='ArrowLeft'?3:1))%4];next.focus();next.click();e.preventDefault()
   }
  }
 });
 $('#random').onclick=()=>{
  for(const key in info){state[key]=(state[key]+1+Math.floor(Math.random()*(info[key].length-1)))%info[key].length}
  target=-.34+Math.round((target+.34)/(2*Math.PI))*2*Math.PI;update()
 };
 $('#restore').onclick=()=>{$('#confirm').returnValue='';$('#confirm').showModal()};
 $('#confirm').onclose=()=>{if($('#confirm').returnValue==='yes'){state={...initial};target=yaw=-.34;current='hat';update();toast('Starter look restored')}};
 $('#save').onclick=async()=>{
  const save=$('#save');
  save.disabled=true;
  try {
    const result=await ProsperaGM.profile(gm,{version:1,...state},revision);
    revision=result.revision;
    toast('Avatar saved to your GM profile');
  } catch(error) {
    toast(error.message || 'Could not save your avatar. Try again.');
  } finally { save.disabled=false; }
 };
 $('#downloadBtn').onclick=saveImage;
 stage.onpointerdown=e=>{if(pointer||e.button!==0)return;pointer={x:e.clientX,start:target,id:e.pointerId};stage.setPointerCapture(e.pointerId)};
 stage.onpointermove=e=>{if(pointer?.id===e.pointerId)target=pointer.start+(e.clientX-pointer.x)*Math.PI*2/Math.max(290,stage.clientWidth*.71)};
 stage.onlostpointercapture=stage.onpointercancel=()=>{pointer=null};
 stage.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?.35:-.35)}if(e.key==='Home'){e.preventDefault();yaw=target=0;draw()}};
 observer=new ResizeObserver(layout);observer.observe(stage)
}
function saveImage(){
 const oldRatio=renderer.getPixelRatio(),oldSize=renderer.getSize(new T.Vector2());
 const cam=new T.OrthographicCamera(-2.11,2.11,2.11,-2.11,.1,50);
 cam.position.set(0,2.5,8.2);cam.lookAt(0,1.76,0);
 stand.visible=floor.visible=false;head.userData.blink(false);
 renderer.setPixelRatio(1);renderer.setSize(1280,1280,false);renderer.render(scene,cam);
 const url=canvas.toDataURL('image/png');
 stand.visible=floor.visible=true;renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);draw();
 $('#portrait').src=url;$('#portrait').alt=outfits[state.outfit][1]+' avatar';$('#pnglink').download='Prospera-'+outfits[state.outfit][0]+'.png';$('#pnglink').href=url;$('#export').showModal();
}
let last=0, blinkDrawn=false;
function loop(t){
 frame=requestAnimationFrame(loop);
 if(document.hidden)return;
 const moving=Math.abs(target-yaw)>.001;
 const blink=t%4770>4620&&t%4770<4740; if(!moving && (motion.matches || (renderer.cpu && t-flash>350 && blinkDrawn===blink) || t-last<(renderer.cpu?50:32)))return;blinkDrawn=blink;
 yaw+=(target-yaw)*(motion.matches?1:1-Math.pow(.000002,Math.min(.15,(t-last)*.001)));
 last=t;draw(t)
}
export async function startStudio(gm, profile){
 Object.assign(initial,appearanceFor(gm.corporation,null));
 state=appearanceFor(gm.corporation,profile.appearance);
 window.addEventListener('pagehide',()=>{
   closed=true;cancelAnimationFrame(frame);observer?.disconnect();clearTimeout(noticeTimer);
   thumbnails.clear();disposeModelResources(scene);renderer?.dispose?.();renderer?.forceContextLoss?.();
 },{once:true});
 try {setup()}catch(e){console.error(e);document.querySelector('.loading').textContent='This preview needs WebGL 2.';return}
 await loadPatches();if(closed){disposeModelResources(scene);return;}update(false);layout();controls(gm,profile.revision);$('.loading').remove();frame=requestAnimationFrame(loop);
}
