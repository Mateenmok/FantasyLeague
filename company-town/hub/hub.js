import { portrait } from './portrait.js';
import { appearanceFor } from '../studio/appearance.js';
import { lots, bounds, bridge, districtName } from './plaza.js';

const get=id=>document.getElementById(id);
const corporation=new URLSearchParams(location.search).get('corporation');
const company=corporations.find(c=>c.id===corporation);
const gm=company && ProsperaGM.session(corporation);
const registry='../index.html'+(company?'#'+company.id:'');
const studio='../studio/index.html?corporation='+encodeURIComponent(corporation||'');
const desktop=matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
const panel=get('panel'), body=get('panel-body');
const pages={
  draft:['Draft room','draft-room.html','draft-room-kingambit.webp'],
  team:['My team','my-team.html','my-team-krookodile.png'],
  matchups:['Matchups','pickems.html','pickems-metagross.png'],
  standings:['Standings','standings.html','standings-vanilluxe.png'],
  trades:['Trade room','trade-room.html','trade-room-arcanine.png'],
  rosters:['Team rosters','rosters.html','rosters-clefable.webp'],
  profiles:['GM profiles'],studio:['Avatar studio'],
};
const directory=['team','matchups','standings','trades','rosters','profiles'];
let snapshot, appearance, controller, transitions=Promise.resolve(), poll, busy=false, disposed=false;
let currentDoor=null,blocked3D=false, draftText='Draft room';
const art=id=>'../assets/Prospera-Registry-Icons/webp/128/'+id+'.webp';

function button(label,action,style='action'){
  const el=document.createElement('button');el.type='button';el.className=style;el.textContent=label;
  el.addEventListener('click',action);return el;
}
function tiles(node,items) {
  node.className='tiles';
  for(const key of items){
    const [name,,image]=pages[key];
    const el=button('',()=>openFeature(key),'tile');
    const img=new Image();img.alt='';img.loading='lazy';img.src=image?'../../images/navigation/'+image:art(key==='studio'?'the-north-fake':company.id);
    const title=document.createElement('span');title.textContent=name;
    const arrow=document.createElement('b');arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');
    el.append(img,title,arrow);node.append(el);
  }
}
function show(title,section='Prospera',full=false) {
  get('panel-title').textContent=title;get('panel-section').textContent=section;
  panel.classList.toggle('feature-panel',full);body.replaceChildren();body.className=full?'':'panel-layout';
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;get('close').focus();
}
function quickMenu(){
  show('District directory');
  const identity=document.createElement('div');identity.className='menu-identity';
  const crest=new Image();crest.src=art(company.id);crest.alt='';identity.append(crest,company.name);
  const grid=document.createElement('div');tiles(grid,['draft',...directory,'studio']);
  body.append(identity,grid);
}
function profiles(){
  show('GM profiles','Corporate headquarters');
  const grid=document.createElement('div');grid.className='profiles';
  for(const corp of corporations){
    const card=document.createElement('article');card.className='gm-card';
    const pic=document.createElement('div'),name=document.createElement('strong');
    name.textContent=corp.name;portrait(pic,appearanceFor(corp.id,snapshot.profiles[corp.id]),corp.name+' GM avatar');
    card.append(pic,name);grid.append(card);
  }
  body.append(grid);
}
function openFeature(key) {
  if(key==='studio'){
    if(desktop.matches&&!blocked3D){location.assign(studio);return;}
    show('Avatar studio',company.name);
    const root=document.createElement('div');root.className='wardrobe';body.append(root);
    import('./wardrobe.js').then(({wardrobe})=>wardrobe(root,gm,saved=>{
      snapshot.profiles[corporation]=saved;appearance=appearanceFor(corporation,saved);
      portrait(get('portrait'),appearance,company.name+' GM avatar');
      if(!get('world').hidden)switchMode();
    })).catch(error=>{root.textContent=error.message;});
    return;
  }
  if(key==='profiles'){profiles();return;}
  const [label,path]=pages[key];
  show(label,'Flash Family League',true);
  const frame=document.createElement('iframe');frame.title=label;
  const strip=document.createElement('div');strip.className='account-strip';
  const account=document.createElement('span');
  function updateAccount(){const id=localStorage.getItem('pokeleague.accountId');account.textContent=id?'League account · '+id:'Use your league account for owner actions';}
  updateAccount();
  let signingIn=false;
  const sign=button('League sign-in',()=>{signingIn=true;frame.src='../../index.html';},'');
  strip.append(account,sign);
  frame.addEventListener('load',()=>{
    let pathname;
    try {pathname=frame.contentWindow.location.pathname;} catch {return;}
    if(pathname==='/home.html' && signingIn){signingIn=false;updateAccount();frame.src='../../'+path;}
    else if(pathname==='/home.html'){panel.close();}
    else if(pathname==='/index.html'||pathname==='/'){signingIn=true;}
  });
  frame.src='../../'+path;body.append(strip,frame);
}
function venue(id){
  if(id==='draft'||id==='studio'){openFeature(id);return;}
  const lot=lots.find(l=>l.id===id);show(lot.name,districtName(lot.x,lot.z));
  if(id==='cafe'){
    const img=new Image();img.alt='';img.className='venue-image';img.src=art('dunkin-dittos');
    const description=document.createElement('p');description.textContent='The espresso machine hums beneath the league feed. This week’s matchups are on the café screen.';
    body.append(img,description);
  }
  const items={depot:['rosters','profiles'],hq:['rosters','team','profiles','trades'],board:['standings','matchups'],cafe:['matchups']};
  for(const key of items[id])body.append(button(pages[key][0]+' →',()=>openFeature(key)));
}
function bulletin(draft) {
  if(!draft)return 'Draft status unavailable';
  const format=window.PokeLeagueDraftFormat, next=format.teamAt(draft.picks);
  if(!next)return 'Draft complete · '+draft.picks+' picks';
  if(!draft.started){
    const date=draft.scheduled && new Date(draft.scheduled);
    return date?'Scheduled · '+date.toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Awaiting commissioner start';
  }
  if(draft.paused)return 'Draft paused · Pick '+(draft.picks+1);
  return 'On the clock · '+next.split('-').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
}
function showDraft(text){
  for(const el of document.querySelectorAll('[data-bulletin]'))el.textContent=text;
}
function updatePin(x,z){
  const area = districtName(x,z), label = get('district-location');
  if (label.textContent !== area) label.textContent = area;
  get('pin').style.left=(x+bounds.x)/(2*bounds.x)*100+'%';
  get('pin').style.top=(z-bounds.north)/(bounds.south-bounds.north)*100+'%';
}
function showPrompt(lot){
  currentDoor=lot;const el=get('door');el.hidden=!lot;
  if(lot)el.querySelector('span').textContent=lot.name;
}
function fallback(){
  blocked3D=true;get('world-note').hidden=false;get('world-note').textContent='3D preview unavailable. All district destinations are available below.';
  switchMode();
}
function switchMode(){
  controller?.abort();showPrompt(null);
  const active=desktop.matches&&!blocked3D&&!disposed;
  get('world').hidden=!active;get('dashboard').hidden=active;
  if(!active)return;
  controller=new AbortController();
  const signal=controller.signal;
  transitions=transitions.then(async()=>{
    if(signal.aborted)return;
    await document.fonts.load('28px HubDisplay');
    const {startWorld}=await import('./world.js');
    if(signal.aborted)return;
    const oldCanvas=get('district-view'),canvas=oldCanvas.cloneNode(false);
    oldCanvas.replaceWith(canvas);
    await startWorld({canvas,appearance,corporation,signal,prompt:showPrompt,interact:venue,
      getMatchup:()=>snapshot.matchup,paused:()=>panel.open,onMove:updatePin,onLost:fallback});
  }).catch(()=>{if(!signal.aborted)fallback();});
}
function signOut(){ProsperaGM.signOut();location.replace(registry);}
async function refresh(){
  if(busy||disposed||(snapshot && document.hidden))return;
  busy=true;
  try{
    const data=await ProsperaGM.district(gm);
    if(disposed)return;
    const next=appearanceFor(corporation,data.profiles[corporation]), changed=JSON.stringify(next)!==JSON.stringify(appearance);
    snapshot=data;draftText=bulletin(data.draft);showDraft(draftText);
    if(changed){appearance=next;portrait(get('portrait'),appearance,company.name+' GM avatar');switchMode();}
  }catch(error){
    if(error.code==='42501'){signOut();return;}
    if(snapshot)showDraft('Last update · '+draftText);
    else throw error;
  }finally{busy=false;}
}
async function init(){
  if(!gm){location.replace(registry);return;}
  get('registry').href=registry;get('registry').addEventListener('click',()=>ProsperaGM.signOut());
  get('gm-name').textContent=company.name;get('crest').src=art(company.id);
  const crossing = get('map-bridge');
  crossing.style.left=(bounds.x-bridge.end)/(bounds.x*2)*100+'%';
  crossing.style.width=bridge.end/bounds.x*100+'%';
  crossing.style.top=(bridge.z-bounds.north)/(bounds.south-bounds.north)*100+'%';
  for(const lot of lots){
    const mark=document.createElement('b');mark.style.backgroundColor=lot.neon;
    mark.style.left=(lot.x+bounds.x)/(2*bounds.x)*100+'%';mark.style.top=(lot.z-bounds.north)/(bounds.south-bounds.north)*100+'%';mark.title=lot.name;get('map').append(mark);
  }
  tiles(get('tiles'),directory);
  get('close').onclick=()=>panel.close();get('menu-button').onclick=quickMenu;
  get('door').onclick=()=>{if(currentDoor)venue(currentDoor.id);};
  panel.addEventListener('close',()=>{if(panel.open)return;body.replaceChildren();if(!get('world').hidden)get('district-view').focus({preventScroll:true});});
  for(const el of document.querySelectorAll('[data-feature]'))el.onclick=()=>openFeature(el.dataset.feature);
  try {
    await refresh();
    if(!snapshot||disposed)return;
    get('loading').hidden=true;document.querySelector('.bar-actions').hidden=false;
    desktop.addEventListener('change',switchMode);
    poll=setInterval(()=>refresh().catch(()=>{}),30000);
    document.addEventListener('visibilitychange',()=>refresh().catch(()=>{}));
  }catch{
    get('loading').querySelector('p').textContent='Could not load your GM profile.';
    get('loading').append(button('Retry',()=>location.reload()));
  }
}
window.addEventListener('pagehide',()=>{disposed=true;clearInterval(poll);desktop.removeEventListener('change',switchMode);controller?.abort();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
init();
