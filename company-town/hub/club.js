// Each reel draws one of four equally likely symbols. The stake and gross payout settle together.
const symbols=[['◆','Gem'],['✦','Star'],['♛','Crown'],['7','Seven']];
export function payout([a,b,c]){
  if(a===b && b===c)return a===3?24:12;
  return a===b || b===c || a===c?1:0;
}
function database(){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('prospera-dividend-club',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('corporations');
    open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
  });
}
async function ledger(corp,change){
  const db=await database();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('corporations',change?'readwrite':'readonly'),store=tx.objectStore('corporations');
      const req=store.get(corp);let row;
      req.onsuccess=()=>{
        row=req.result||{balance:20,last:null,sound:false};
        if(change){change(row);store.put(row,corp);}
      };
      tx.oncomplete=()=>resolve(row);tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close();}
}
export async function club(root,corp,leave){
  root.innerHTML=`<section class="cabinet"><div class="club-heading"><small>Neon Promenade • The Dividend Club</small><h3>Closing Bell</h3></div>
    <div class="reels" aria-label="Slot reels"><i></i><i></i><i></i></div>
    <div class="club-balance"><span>Free tokens</span><strong></strong></div>
    <button class="spin" disabled>Spin · 1 token</button><p class="club-result" role="status"></p>
    <div class="club-controls"><button data-refill>Refill to 20</button><button data-sound>Sound off</button><button data-exit>Exit casino</button></div>
    <details open><summary>Paytable</summary><p>Triple sevens pay 24. Any other triple pays 12. Any pair pays 1. Four equally likely symbols per reel.</p></details></section>`;
  const el=q=>root.querySelector(q),spin=el('.spin'),refill=el('[data-refill]'),sound=el('[data-sound]'),result=el('.club-result'),reels=[...root.querySelectorAll('.reels i')];
  let busy=true,row,clock;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint(){
    if(!root.isConnected)return;
    for(const [index,value] of (row.last?.values||[0,2,3]).entries()){
      reels[index].textContent=symbols[value][0];reels[index].setAttribute('aria-label',symbols[value][1]);reels[index].dataset.value=value;
    }
    el('.club-balance strong').textContent=row.balance;
    sound.textContent='Sound '+(row.sound?'on':'off');sound.setAttribute('aria-pressed',String(row.sound));
    spin.disabled=busy||row.balance<1;refill.disabled=busy||row.balance>=20;sound.disabled=busy;
  }
  function fail(){busy=true;spin.disabled=refill.disabled=sound.disabled=true;result.textContent='Device storage is unavailable. Reopen the club to retry.';}
  function chime(){
    if(!row.sound || !root.isConnected)return;
    try{const ac=new AudioContext(),tone=ac.createOscillator(),gain=ac.createGain();
      tone.frequency.setValueAtTime(440,ac.currentTime);tone.frequency.exponentialRampToValueAtTime(660,ac.currentTime+.12);
      gain.gain.setValueAtTime(.035,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.22);
      tone.connect(gain).connect(ac.destination);tone.onended=()=>ac.close();tone.start();tone.stop(ac.currentTime+.23);
    }catch{}
  }
  function reveal(){
    if(!root.isConnected)return;
    root.classList.remove('spinning');busy=false;paint();
    const win=row.last?.win;
    result.textContent=win===undefined?'One token per spin.':win?'Paid '+win+' token'+(win===1?'':'s')+'.':'No match this spin.';
  }
  function display(){
    clearTimeout(clock);
    const wait=Math.max(0,(row.last?.until||0)-Date.now());
    if(wait){busy=true;paint();root.classList.add('spinning');result.textContent='Reels turning…';clock=setTimeout(reveal,wait);}
    else reveal();
  }
  async function action(change,message){
    if(busy)return;
    busy=true;paint();try{row=await ledger(corp,change);display();if(message && !busy)result.textContent=message;}catch{fail();}
  }
  spin.onclick=()=>{chime();action(state=>{
    const now=Date.now();if(state.balance<1 || state.last?.until>now)return;
    const values=Array.from(crypto.getRandomValues(new Uint8Array(3)),n=>n%4);
    const win=payout(values);state.balance+=win-1;
    state.last={values,win,until:now+(quiet?120:840)};
  });};
  refill.onclick=()=>action(state=>{if(!(state.last?.until>Date.now()))state.balance=Math.max(20,state.balance);},'Refilled to 20 free tokens.');
  sound.onclick=()=>action(state=>{state.sound=!state.sound;});
  el('[data-exit]').onclick=leave;
  try{row=await ledger(corp);display();}catch{fail();}
}
