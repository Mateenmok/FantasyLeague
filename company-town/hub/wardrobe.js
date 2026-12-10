import {appearanceFor,hats,looks,colors,outfits} from '../studio/appearance.js';
import {portrait,downloadPortrait} from './portrait.js';

export async function wardrobe(root,gm,onSaved) {
  root.textContent='Opening your wardrobe…';
  const result=await ProsperaGM.profile(gm);
  if(!root.isConnected)return;
  let revision=result.revision,look=appearanceFor(gm.corporation,result.appearance),current='hat';
  const groups={hat:['Headgear',hats],face:['Face',looks],color:['Color',colors],outfit:['Outfit',outfits]};
  root.innerHTML='<div class="wardrobe-view"><div class="portrait"></div></div><div class="wardrobe-tabs" role="group" aria-label="Appearance categories"></div><div class="choices" role="group"></div><div class="wardrobe-tools"><button data-action="save" class="action">Save avatar</button><button data-action="random">Randomize</button><button data-action="reset">Starter look</button><button data-action="png">Download portrait</button></div><p role="status"></p>';
  const pic=root.querySelector('.portrait'),tabs=root.querySelector('.wardrobe-tabs'),choices=root.querySelector('.choices'),status=root.querySelector('[role=status]');
  function name(key,i){const value=groups[key][1][i];return key==='outfit'?value[1]:key==='color'?value[0]:value;}
  function render(){
    portrait(pic,look,'Your GM wearing '+name('outfit',look.outfit));
    choices.replaceChildren();choices.setAttribute('aria-label',groups[current][0]);
    for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.dataset.key===current));
    groups[current][1].forEach((option,index)=>{
      const item=document.createElement('button');item.type='button';item.setAttribute('aria-pressed',String(look[current]===index));
      const sample=document.createElement('span');sample.className='sample';
      if(current==='color'){sample.style.backgroundColor=option[1];sample.classList.add('swatch');}
      else if(current==='outfit'){const logo=new Image();logo.src='../assets/Prospera-Registry-Icons/webp/128/'+option[0]+'.webp';logo.alt='';sample.append(logo);}
      else {const art=document.createElement('span');portrait(art,{...look,[current]:index},'');art.setAttribute('aria-hidden','true');sample.append(art);}
      item.append(sample,name(current,index));
      item.onclick=()=>{look[current]=index;status.textContent='';render();choices.children[index].focus({preventScroll:true});};
      choices.append(item);
    });
  }
  for(const [key,[label]] of Object.entries(groups)){
    const tab=document.createElement('button');tab.dataset.key=key;tab.textContent=label;tab.onclick=()=>{current=key;render();};tabs.append(tab);
  }
  root.querySelector('[data-action=random]').onclick=()=>{
    for(const [key,[,options]] of Object.entries(groups))look[key]=(look[key]+1+Math.floor(Math.random()*(options.length-1)))%options.length;
    status.textContent='';render();
  };
  root.querySelector('[data-action=reset]').onclick=()=>{look=appearanceFor(gm.corporation,null);render();status.textContent='Starter look restored. Save to update your profile.';};
  const save=root.querySelector('[data-action=save]');
  save.onclick=async()=>{
    save.disabled=true;const selected={version:1,...look};
    try{const updated=await ProsperaGM.profile(gm,selected,revision);revision=updated.revision;onSaved(updated.appearance);status.textContent='Avatar saved to your GM profile.';}
    catch(error){status.textContent=error.message;}
    finally{save.disabled=false;}
  };
  root.querySelector('[data-action=png]').onclick=async()=>{
    try{await downloadPortrait({...look},outfits[look.outfit][0]);status.textContent='192 × 192 transparent portrait downloaded.';}
    catch{status.textContent='Could not export the portrait. Try again.';}
  };
  render();
}
