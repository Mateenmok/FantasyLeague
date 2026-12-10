import { portrait } from './portrait.js';
import { appearanceFor } from '../studio/appearance.js';
import { parcels, venues } from './parcels.js';
const lots=[...venues,...parcels];
let geography;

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
  profiles:['GM profiles'],studio:['Avatar studio'],casino:['The Dividend Club'],
  waivers:['Waivers','waivers.html','waivers-victreebel.png'],history:['League history','league-history.html','league-history-greninja.png'],
  fnpl:['Friday Night PokéLeague','fnpl.html','friday-night-pokeleague.png'],stats:['Stat tracker','stat-tracker.html'],
  prep:['Prep Station','prep-station.html','prep-station-town-map.png'],matchprep:['Matchup prep','matchup-prep.html'],
  admin:['Commissioner controls','admin-controls.html','mew-admin.png'],home:['League home','home.html'],
  registry:['Corporate registry'],travel:['District map'],account:['League account','index.html'],

};
const directory=['team','matchups','standings','trades','rosters','profiles','waivers','fnpl','stats','prep','matchprep','history','casino','travel','home','account','admin','registry'];
const positionKey='prospera.return.v1.'+corporation;
let travel=null,teleport=false,lastPosition=null,returnPosition=null,ambience=null,ambientTone=null;
function stopAmbience(){if(ambience){ambience.close().catch(()=>{});ambience=null;ambientTone=null;}get('ambience').setAttribute('aria-pressed','false');}
function toggleAmbience(){
  if(ambience){stopAmbience();return;}
  try{
    const ac=new AudioContext(),osc=ac.createOscillator(),gain=ac.createGain();
    osc.type='sine';osc.frequency.value=82.4;gain.gain.value=.018;osc.connect(gain).connect(ac.destination);osc.start();
    const harmonic=ac.createOscillator();harmonic.frequency.value=123.47;harmonic.connect(gain);harmonic.start();
    ambience=ac;ambientTone=osc;get('ambience').setAttribute('aria-pressed','true');
  }catch{stopAmbience();}
}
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
    const img=new Image();img.alt='';img.loading='lazy';if(image || key==='studio' || key==='profiles')img.src=image?'../../images/navigation/'+image:art(key==='studio'?'the-north-fake':company.id);
    const title=document.createElement('span');title.textContent=name;
    const arrow=document.createElement('b');arrow.textContent='↗';arrow.setAttribute('aria-hidden','true');
    if(image || key==='studio' || key==='profiles')el.append(img);el.append(title,arrow);node.append(el);
  }
}
function show(title,section='Prospera',full=false) {
  get('panel-title').textContent=title;get('panel-section').textContent=section;
  panel.classList.toggle('feature-panel',full);body.replaceChildren();body.className=full?'':'panel-layout';
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;get('close').focus();
}
function quickMenu(){
  show('League Menu','Prospera Central');
  const identity=document.createElement('div');identity.className='menu-identity';
  const crest=new Image();crest.src=art(company.id);crest.alt='';identity.append(crest,company.name);
  body.append(identity);
  const sections=[['League',['draft','team','matchups','standings','trades','rosters','waivers','stats']],
    ['Game week',['fnpl','prep','matchprep','history','home']],['Prospera',['travel','profiles','studio','casino','registry']],
    ['Account',['account','admin']]];
  for(const [title,keys] of sections){
    const group=document.createElement('section');group.className='menu-group';
    const heading=document.createElement('h3');heading.textContent=title;
    const grid=document.createElement('div');tiles(grid,keys);group.append(heading,grid);body.append(group);
  }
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
function mapMenu(){
  show('District map','Prospera Transit');
  const list=document.createElement('div');list.className='travel-list';body.append(list);
  function section(name){
    const heading=document.createElement('h3');heading.className='travel-quarter';heading.textContent=name;list.append(heading);
  }
  const mobile=get('world').hidden;
  function row(id,label,sub,disabled=false){
    const el=button(label,()=>{
      if(mobile){if(id==='plaza')quickMenu();else venue(id);return;}
      panel.close();
      const lot=lots.find(l=>l.id===id);
      if(!travel?.go(id,lot?lot.angle+Math.PI:0)){
        mapMenu();const msg=document.createElement('p');msg.setAttribute('role','status');msg.textContent='Arrival occupied. Choose another stop or try again.';body.prepend(msg);
      }
    },'travel-stop');el.disabled=disabled || (!mobile && !travel);
    const hint=document.createElement('small');hint.textContent=sub;el.append(hint);list.append(el);
  }
  section('Public venues');row('plaza','Exchange Plaza',mobile?'League Menu':'Travel to plaza');
  for(const l of venues)row(l.id,l.name,l.id==='casino'?'Casino':'Public venue');
  let quarter;
  for(const l of parcels){
    if(l.quarter!==quarter){section(l.quarter);quarter=l.quarter;}
    row(l.id,l.name,l.parcel+(l.reserved?' · Reserved':''),l.reserved);
  }
}
function openFeature(key) {
  if(key==='travel'){mapMenu();return;}
  if(key==='registry'){location.assign(registry);return;}
  if(key==='casino'){
    show('The Dividend Club','Neon Promenade');const root=document.createElement('div');body.append(root);
    import('./club.js').then(({club})=>{if(root.isConnected)club(root,corporation,()=>panel.close());}).catch(()=>{root.textContent='Could not load Closing Bell.';});return;
  }
  if(key==='studio'){
    if(desktop.matches&&!blocked3D){if(lastPosition)sessionStorage.setItem(positionKey,JSON.stringify(lastPosition));location.assign(studio);return;}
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
    try{frame.contentDocument.addEventListener('keydown',e=>{if(e.key==='Escape' && !e.defaultPrevented && !frame.contentDocument.querySelector('dialog[open]')){panel.close();}});}catch{}
    if(pathname==='/home.html' && signingIn && key!=='account'){signingIn=false;updateAccount();frame.src='../../'+path;}
    else if(pathname==='/home.html' && key!=='home' && key!=='account'){quickMenu();}
    else if(pathname==='/index.html'||pathname==='/'){signingIn=true;}
  });
  frame.src='../../'+path;body.append(strip,frame);
}
function venue(id){
  if(id==='central'){quickMenu();return;}
  if(id==='casino'){openFeature('casino');return;}
  if(id==='draft'||id==='studio'){openFeature(id);return;}
  const lot=lots.find(l=>l.id===id);show(lot.name,lot.quarter||'Prospera');
  if(id==='cafe'){
    const img=new Image();img.alt='';img.className='venue-image';img.src=art('dunkin-dittos');
    const description=document.createElement('p');description.textContent='The espresso machine hums beneath the league feed. This week’s matchups are on the café screen.';
    body.append(img,description);
  }
  const items={depot:['rosters','profiles'],hq:['rosters','team','profiles','trades'],board:['standings','matchups'],cafe:['matchups']};
  if(lot.brand && !['cafe','depot'].includes(id)){
    const img=new Image();img.alt=lot.name;img.className='venue-image';img.src=art(lot.brand);body.append(img);
    const gmCard=document.createElement('div');gmCard.className='store-profile';portrait(gmCard,appearanceFor(lot.brand,snapshot.profiles[lot.brand]),lot.name+' GM');body.append(gmCard);
  }
  for(const key of items[id] || ['profiles','rosters'])body.append(button(pages[key][0]+' →',()=>openFeature(key)));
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
  const {districtName,bounds}=geography;
  const area = districtName(x,z), label = get('district-location');
  if (label.textContent !== area){
    label.textContent=area;
    if(ambience && ambientTone)ambientTone.frequency.setTargetAtTime(({'Freight Street':61.7,'Ditto Terrace':98,'Neon Promenade':92.5})[area]||82.4,ambience.currentTime,.6);
  }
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
function setMap(){
  const {bounds,bridge}=geography;if(get('map').querySelector('b'))return;
  const crossing = get('map-bridge');
  crossing.style.left=(bounds.x-bridge.end)/(bounds.x*2)*100+'%';
  crossing.style.width=bridge.end/bounds.x*100+'%';
  crossing.style.top=(bridge.z-bounds.north)/(bounds.south-bounds.north)*100+'%';
  for(const lot of lots){
    const mark=document.createElement('b');mark.style.backgroundColor=lot.neon;
    mark.style.left=(lot.x+bounds.x)/(2*bounds.x)*100+'%';mark.style.top=(lot.z-bounds.north)/(bounds.south-bounds.north)*100+'%';mark.title=lot.name;get('map').append(mark);
  }
}
function switchMode(){
  controller?.abort();travel=null;showPrompt(null);
  const active=desktop.matches&&!blocked3D&&!disposed;
  get('world').hidden=!active;get('dashboard').hidden=active;
  if(!active){stopAmbience();return;}
  controller=new AbortController();
  const signal=controller.signal;
  transitions=transitions.then(async()=>{
    if(signal.aborted)return;
    await document.fonts.load('28px HubDisplay');
    const [{startWorld},map]=await Promise.all([import('./world.js'),import('./plaza.js')]);
    geography=map;setMap();
    if(signal.aborted)return;
    const oldCanvas=get('district-view'),canvas=oldCanvas.cloneNode(false);
    oldCanvas.replaceWith(canvas);
    const saved=lastPosition || returnPosition;const initial=saved && geography.landing(saved.x,saved.z,saved.y);
    await startWorld({initial,onReady:value=>{travel=value;travel.mode(teleport);},savePosition:p=>{lastPosition={x:p.x,y:p.y,z:p.z,level:p.level};},canvas,appearance,corporation,signal,prompt:showPrompt,interact:venue,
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
  try{
    const saved=JSON.parse(sessionStorage.getItem(positionKey));sessionStorage.removeItem(positionKey);
    if(saved)returnPosition=saved;
  }catch{}
  get('teleport').onclick=()=>{teleport=!teleport;travel?.mode(teleport);get('teleport').setAttribute('aria-pressed',String(teleport));get('district-view').focus();};
  get('ambience').onclick=toggleAmbience;get('travel-map').onclick=mapMenu;
  get('registry').href=registry;get('registry').addEventListener('click',()=>ProsperaGM.signOut());
  get('gm-name').textContent=company.name;get('crest').src=art(company.id);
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
window.addEventListener('pagehide',()=>{disposed=true;clearInterval(poll);stopAmbience();desktop.removeEventListener('change',switchMode);controller?.abort();});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
init();
