import * as T from '../studio/vendor/three.js';
import { lots, fromLot, entrance, lamps, planters, freight, terraceTables, courtClock } from './plaza.js';
import { buildStorefront } from './storefronts.js';
import { buildQuarter, addCity, animateCity } from './quarters.js';
import { buildStreets } from './streets.js';
import { brandIcon } from '../studio/model.js';

const boxGeometry = () => new T.BoxGeometry(1,1,1);
function paint(draw,w=1024,h=256) {
  const canvas=document.createElement('canvas'); canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace; texture.anisotropy=4;
  return texture;
}

// Batch architecture by material instead of issuing a draw call for each window and tile.
export async function buildDistrict(scene, corporation) {
  const solid=[], glow=[], props=new T.Object3D(), group=new T.Group();
  const cylinders=new Map(),surfaceMaterials=new Map();
  // A fixed sunset in world space keeps the distant skyline steady when the camera turns.
  const sky=paint((ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#242236');grad.addColorStop(.31,'#69344f');grad.addColorStop(.44,'#bd5e66');
    grad.addColorStop(.50,'#e6a082');grad.addColorStop(.62,'#856779');grad.addColorStop(1,'#544857');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    const sx=w*.29,sy=h*.42,r=h*.054;
    const halo=ctx.createRadialGradient(sx,sy,r*.8,sx,sy,r*4);
    halo.addColorStop(0,'#ffb579a8');halo.addColorStop(1,'#f0a07000');
    ctx.fillStyle=halo;ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffc287';
    ctx.beginPath();ctx.arc(sx,sy,r,0,Math.PI*2);ctx.fill();
    for(let i=0;i<46;i++){
      const x=(i*317)%w,y=h*(.34+(i*17%100)*.0013);
      const g=ctx.createRadialGradient(x,y,1,x,y,96);g.addColorStop(0,'#70405855');g.addColorStop(1,'#79485c00');
      ctx.save();ctx.translate(0,y*.81);ctx.scale(1,.19);ctx.fillStyle=g;ctx.fillRect(x-96,y-96,192,192);ctx.restore();
    }
  },1536,768);
  sky.mapping=T.EquirectangularReflectionMapping;scene.background=sky;
  let broadcast, lastMatch, building=null;
  scene.add(group);
  function box(x,y,z,w,h,d,color,angle=0,lit=false,roll=0) {
    (lit?glow:solid).push({x,y,z,w,h,d,color,angle,roll,building});
  }
  const loader=new T.TextureLoader();
  const signIds=[...new Set([corporation,'the-worm-depot','typhlos','slowlex','ragebull'])];
  const signEntries=signIds.map(id=>[id,brandIcon(id)]);
  signEntries.push(['cafe-enamel',new URL('../assets/corporations/DunkinDittos.webp',import.meta.url).href],
    ['north-wordmark',new URL('../assets/corporations/NorthFake.webp',import.meta.url).href]);
  for(const lot of lots.filter(l=>l.art && !['studio','cafe','depot'].includes(l.id)))signEntries.push([lot.id+'-logo',new URL('../assets/corporations/'+lot.art+'.webp',import.meta.url).href]);
  const brands=new Map(await Promise.all(signEntries.map(async ([id,url])=>{
    const texture=await loader.loadAsync(url);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    return [id,texture];
  })));
  function print(x,y,z,w,h,angle,texture) {
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.FrontSide}));
    panel.position.set(x,y,z);panel.rotation.y=angle;panel.userData.building=building;group.add(panel);return panel;
  }
  function placard(title,sub,accent) {
    return paint((ctx,w,h)=>{
      ctx.fillStyle='#121326';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=accent;ctx.fillRect(18,18,10,h-36);
      ctx.fillStyle='#aeb2c1';ctx.font='31px monospace';ctx.fillText(sub.toUpperCase(),54,74);
      ctx.font='bold 112px HubDisplay, Impact, sans-serif';ctx.fillStyle='#fff2d8';ctx.fillText(title.toUpperCase(),50,192,w-85);
      ctx.fillStyle=accent;for(let i=0;i<4;i++)ctx.fillRect(w-104+i*20,38,8,22);
    });
  }
  const facadeNames={central:['Prospera Central','League Menu'],draft:['Draft Exchange','League operations'],hq:['Corporate HQ','Registry & rosters'],board:['League Broadcast','Standings / matchups']};
  function towerGlass(seed,color) {
    return paint((ctx,w,h)=>{
      ctx.fillStyle='#222533';ctx.fillRect(0,0,w,h);
      for(let r=0;r<14;r++)for(let c=0;c<9;c++){
        const n=(r*173+c*347+seed*719+r*c*53)%101;
        ctx.fillStyle=n>69?color:n>48?'#87694e':n>31?'#4f4e53':'#303544';
        ctx.fillRect(c*w/9+4,r*h/14+5,w/9-9,h/14-12);
        ctx.fillStyle='#222534';ctx.fillRect(c*w/9+w/17,r*h/14+5,2,h/14-10);
      }
    },256,512);
  }
  const glass=[towerGlass(1,'#e0a16b'),towerGlass(3,'#f1ba79'),towerGlass(5,'#df9a90')];
  function shopWindow(id,neon) {
    return paint((ctx,w,h)=>{
      const art=brands.get(id).image;
      const light=ctx.createLinearGradient(0,0,0,h);
      light.addColorStop(0,'#38242c');light.addColorStop(.30,'#be8a60');
      light.addColorStop(.78,'#886953');light.addColorStop(1,'#332831');
      ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
      for(let i=0;i<5;i++){ctx.fillStyle='#4a3747';ctx.fillRect(28+i*99,35,4,230);}
      ctx.fillStyle='#ffdeb0';ctx.shadowColor=neon;ctx.shadowBlur=10;ctx.fillRect(34,27,w-68,5);ctx.shadowBlur=0;
      ctx.fillStyle='#3c3034';ctx.fillRect(48,76,122,122);ctx.drawImage(art,54,82,110,110);
      ctx.fillStyle='#462e3b';ctx.fillRect(235,92,180,80);ctx.fillStyle=neon;ctx.fillRect(244,102,162,4);
      for(let i=0;i<6;i++){ctx.fillStyle=i%2?'#8c6a70':'#b99a87';ctx.fillRect(248,118+i*7,96+i*9,2);}
      ctx.fillStyle='#43343c';ctx.fillRect(0,235,w,56);ctx.fillStyle='#d29d7c';ctx.fillRect(0,231,w,4);
      ctx.fillStyle=neon+'29';
      for(const x of [-250,200,650]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+70,0);ctx.lineTo(x+420,h);ctx.lineTo(x+350,h);ctx.fill();}
    },512,320);
  }
  function lightPool(lot) {
    const tex=paint((ctx,w,h)=>{
      const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
      g.addColorStop(0,lot.neon+'a8');g.addColorStop(.42,lot.neon+'56');g.addColorStop(1,lot.neon+'00');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='destination-out';
      for(let i=0;i<95;i++){ctx.fillStyle='rgba(0,0,0,'+((i*17)%71)/100+')';ctx.fillRect((i*97)%w,(i*53)%h,10+(i*29)%70,1.5);}
    },256,256);
    const mesh=new T.Mesh(new T.PlaneGeometry(lot.w*1.45,6.5),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,opacity:.42}));
    const place=fromLot(lot,0,lot.d/2+.5);mesh.position.set(place.x,.012,place.z);mesh.rotation.order='YXZ';mesh.rotation.set(-Math.PI/2,lot.angle,0,'YXZ');group.add(mesh);
  }
  // A second skyline beyond the transit line gives the plaza depth and parallax.
  for(let i=0;i<40;i++) {
    const x=(i%20-9.5)*12.4+(i>=20?2.8:0),z=i>=20?-88:-75-(i*7%5);
    const h=6+(i*13%17), w=2.5+(i*3%4)*.65;
    box(x,h/2-1,z,w,h,3.4,'#373346');print(x,h/2-1,z+1.71,w-.22,h-.4,0,glass[i%3]);
    box(x,h-.8,z,w*.8,.5,3,'#292738');box(x,h-.05,z,.13,1.3,.13,'#514357');
    if(i%4===0)box(x,h+.65,z,.15,.11,.15,'#ff817e',0,true);
  }
  // Maintenance yards beyond the district walls meet the skyline on either flank.
  for(const side of [-1,1]){
    box(side*126,-.58,4,14,.8,160,'#383541');
    for(let i=0;i<5;i++){
      const x=side*(124+(i%2)*2.6), z=-58+i*29, height=4.1+(i*3%5);
      box(x,height/2-.1,z,6.8,height,6.2,'#484553');
      print(x,height*.54,z+3.12,6.32,height*.65,0,glass[i%3]);
      print(x-side*3.42,height*.58,z,5.85,height*.56,-side*Math.PI/2,glass[(i+1)%3]);
      box(x,height,z,7.05,.20,6.43,'#635260');
      box(x,height+.29,z,3.44,.57,2.11,'#353847');
    }
  }
  // Raised transit viaduct, parapets, railing and lit underside.
  box(0,5.6,-18,64,.7,2.3,'#373746');
  for(const z of [-19,-17]){
    box(0,6.18,z,64,.35,.18,'#3e4250');box(0,6.55,z,64,.075,.09,'#edb58e',0,true);
    for(let x=-30;x<32;x+=1.6)box(x,6.32,z,.07,.53,.09,'#707481');
  }
  box(0,5.32,-16.84,64,.075,.1,'#ff974d',0,true);
  for(let x=-25;x<28;x+=8)box(x,2.6,-18,.85,5.4,1.4,'#393743');
  for(const [x,id] of [[-16,'slowlex'],[15,'typhlos'],[21,'ragebull']]){
    box(x,7.6,-16.5,2.75,2.75,.18,'#171622');print(x,7.6,-16.39,2.55,2.55,0,brands.get(id));
  }
  buildStreets({box, print, paint});
  // Shop windows have an illuminated interior surface, display shelves and exterior mullions.
  addCity({group,box,print,paint,placard});
  const activity=animateCity(group);
  const storefrontSigns={studio:'north-wordmark',cafe:'cafe-enamel',depot:'the-worm-depot'};
  for(const lot of lots){
    building=lot.id;
    const {w,d,h,angle,neon,id}=lot, front=d/2;
    const door=entrance(lot);box(door.x,.02,door.z,1.9,.02,.10,neon,angle,true);
    lightPool(lot);
    if(storefrontSigns[id]){
      const logo=brands.get(storefrontSigns[id]);
      buildStorefront(lot,{group,box,print,paint,logo});
      continue;
    }
    if(lot.parcel || id==='casino'){buildQuarter(lot,{group,box,print,paint,placard,cylinders,surfaceMaterials,logo:brands.get(id+'-logo')});continue;}
    function part(x,y,z,width,height,depth,color,lit=false){
      const p=fromLot(lot,x,z);box(p.x,y,p.z,width,height,depth,color,angle,lit);
    }
    function sign(x,y,z,width,height,tex) {
      const p=fromLot(lot,x,z);return print(p.x,y,p.z,width,height,angle,tex);
    }
    part(0,h/2,0,w,h,d,'#343440');
    part(0,.18,0,w+.32,.36,d+.3,'#403e48');
    part(0,h,0,w+.24,.24,d+.24,'#282737');
    for(const side of [-1,1]){
      part(0,h+.14,side*d/2,w+.18,.055,.095,neon,true);
      part(side*w/2,h+.14,0,.095,.055,d,neon,true);
      part(side*w*.49,h*.5,0,.13,h*.96,d*.76,'#282b37');
    }
    const rise=id==='draft'?4.4:1.8;
    part(0,h+rise/2,-.45,w*.72,rise,d*.7,'#30303e');
    sign(0,h+rise/2,-.45+d*.36,w*.68,rise-.18,glass[id==='draft'?1:0]);
    part(0,h+rise+.06,-.45,w*.76,.12,d*.72,neon,true);
    part(w*.21,h+rise+.64,-.5,.10,1.25,.10,'#a09297');
    if(id==='central'){
      for(const side of [-1,1]){
        part(side*w*.40,h*.56,0,.48,h*1.08,d*.87,'#937862');
        part(side*w*.40,h*.55,front+.12,.11,h*.96,.12,'#ffe2a8',true);
      }
      sign(0,h*.75,front+.20,3.7,3.7,paint((ctx,w,h)=>{
        ctx.fillStyle='#262633';ctx.fillRect(0,0,w,h);ctx.translate(w/2,h/2);
        ctx.strokeStyle='#f4ce94';ctx.lineWidth=14;ctx.beginPath();ctx.arc(0,0,92,0,Math.PI*2);ctx.stroke();
        ctx.beginPath();ctx.moveTo(-92,0);ctx.lineTo(92,0);ctx.stroke();
        ctx.fillStyle='#262633';ctx.beginPath();ctx.arc(0,0,24,0,Math.PI*2);ctx.fill();ctx.stroke();
      },256,256));
    } else if(id==='board'){
      broadcast=paint(()=>{},1024,360);
      sign(0,h*.83,front+.12,w*.93,2.45,broadcast);
    } else {
      sign(0,h*.71,front+.02,w*.92,h*.45,glass[id==='draft'?1:2]);
      for(const side of [-1,1])part(side*w*.25,h*.75,front+.10,.17,h*.46,.2,'#343643');
    }
    for(const side of [-1,1])part(side*(w*.46),h*.66,front+.07,.14,h*.65,.13,neon,true);
    const brand=lot.brand || (id==='hq'?corporation:null);
    const windows=shopWindow(brand || (id==='draft'?'ragebull':'slowlex'),neon);
    for(const side of [-1,1]){
      const x=side*(w*.29),pane=w*.30;
      part(x,1.45,front+.055,pane,2.28,.09,'#ac9a81',true);
      sign(x,1.44,front+.11,pane,2.16,windows);
      for(let j=0;j<4;j++)part(x-pane*.38+j*pane*.25,.43+(.27+j*.14)/2,front+.13,.18,.27+j*.14,.1,j%2?'#866471':'#45434e');
      for(const s of [-1,0,1])part(x+s*pane*.45,1.45,front+.15,.065,2.4,.14,'#2b2b38');
      part(x,2.04,front+.16,pane,.10,.15,'#34313b');part(x,.32,front+.15,pane+.12,.14,.2,'#403841');
    }
    part(0,1.23,front+.08,1.35,2.46,.16,'#151823');
    for(const s of [-1,1]){part(s*.31,1.23,front+.17,.55,2.2,.08,'#555161');part(s*.09,1.20,front+.23,.04,.48,.07,neon,true);}
    part(0,2.72,front+.25,w*.97,.22,.7,'#26232e');
    part(0,2.80,front+.61,w*.96,.06,.035,neon,true);
    if(id==='hq'){
      // A projecting blade sign is readable while walking parallel to the storefront.
      part(w*.43,4.4,front+.65,.12,.14,1.18,'#4a4654');
      part(w*.43,3.91,front+1.05,.12,.91,.81,'#292532');
      const side=fromLot(lot,w*.43+.068,front+1.05);print(side.x,3.91,side.z,.77,.80,angle+Math.PI/2,brands.get(brand));
    }
    const [label,sub]=facadeNames[id];
    if(brand){
      part(-w*.326,3.84,front+.08,1.96,1.96,.18,'#201b28');
      sign(-w*.326,3.84,front+.19,1.86,1.86,brands.get(brand));
      sign(w*.133,3.73,front+.15,w*.65,1.29,placard(label,sub,neon));
    }else sign(0,3.92,front+.15,w*.92,1.62,placard(label,sub,neon));
  }
  building=null;
  const contactTexture=paint((ctx,w,h)=>{
    const shade=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    shade.addColorStop(0,'#19101cbb');shade.addColorStop(.52,'#19101c82');shade.addColorStop(1,'#19101c00');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
  },128,128);
  const footprints=[...lots.map(l=>[l.x,l.z,l.w+2.6,l.d+2.1,l.angle]),
    ...terraceTables.map(([x,z])=>[x,z,3.35,3.0,0]),...freight.map(([x,z])=>[x,z,2.7,2.3,0]),
    ...planters.map(p=>[p.x,p.z,3.3,2.4,0]),[courtClock.x,courtClock.z,3.1,2.8,0]];
  const contact=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:contactTexture,transparent:true,depthWrite:false}),footprints.length);
  footprints.forEach(([x,z,w,d,angle],i)=>{
    props.position.set(x,.013,z+.18);props.rotation.set(-Math.PI/2,angle,0,'YXZ');props.scale.set(w,d,1);
    props.updateMatrix();contact.setMatrixAt(i,props.matrix);
  });
  contact.renderOrder=-1;contact.computeBoundingSphere();group.add(contact);
  const shrubGeo=new T.IcosahedronGeometry(1,1), shrubMat=new T.MeshStandardMaterial({color:'#61374c',roughness:.94,flatShading:true});
  for(const {x,z} of planters){
    box(x,.36,z,2.35,.7,1.04,'#34323c');box(x,.71,z,2.43,.10,1.13,'#8b7770');box(x,.78,z,2.12,.07,.86,'#352c35');
    box(x,.39,z+.67,2.34,.13,.35,'#8b6a5d');
    for(let i=0;i<6;i++){
      const bush=new T.Mesh(shrubGeo,shrubMat);bush.position.set(x-.83+i*.33,.88+(i%2)*.10,z);bush.rotation.y=i*1.6;bush.scale.set(.46,.34+(i%3)*.10,.40);group.add(bush);
    }
    box(x,.55,z+.54,1.98,.044,.04,'#ffc098',0,true);
  }
  // Street lighting lives outside the walking lanes, along the shopfronts.
  for(const [x,z] of lamps){
    box(x,1.96,z,.115,3.92,.115,'#514854');box(x,3.97,z,.74,.13,.26,'#383641');
    box(x,3.88,z,.62,.06,.23,'#ffe4b3',0,true);
  }
  const cube=boxGeometry();
  for(const [instances,mat] of [[solid,new T.MeshStandardMaterial({roughness:.74,metalness:.23})],[glow,new T.MeshBasicMaterial()]]){
    const blocks=new Map();
    for(const obj of instances){
      const key=Math.floor(obj.x/22)+','+Math.floor(obj.z/22);
      if(!blocks.has(key))blocks.set(key,[]);
      blocks.get(key).push(obj);
    }
    for(const items of blocks.values()){
      const batch=new T.InstancedMesh(cube,mat,items.length);
      batch.userData.owners=items.map(i=>i.building);
      items.forEach((b,i)=>{
        props.position.set(b.x,b.y,b.z);props.rotation.set(0,b.angle,b.roll,'YXZ');props.scale.set(b.w,b.h,b.d);props.updateMatrix();
        batch.setMatrixAt(i,props.matrix);batch.setColorAt(i,new T.Color(b.color));
      });
      batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;batch.computeBoundingSphere();group.add(batch);
    }
  }
  return {group,activity,
    updateBroadcast(match) {
      if(lastMatch===match && broadcast.userData.ready)return;
      lastMatch=match;broadcast.userData.ready=true;
      const ctx=broadcast.image.getContext('2d');
      ctx.fillStyle='#10222c';ctx.fillRect(0,0,1024,360);
      ctx.fillStyle='#64ddce';ctx.fillRect(0,0,1024,8);
      ctx.font='34px monospace';ctx.fillText(match?'FLASH FAMILY  /  WEEK '+match.week:'LEAGUE BROADCAST',32,62);
      ctx.fillStyle='#ffedcc';ctx.font='76px HubDisplay,Impact,sans-serif';
      const name=id=>id.replaceAll('-',' ').toUpperCase();
      ctx.fillText(match?name(match.home):'MATCHUPS',32,170,800);ctx.fillText(match?name(match.away):'& STANDINGS',32,272,800);
      if(match){ctx.fillStyle='#7fe9d4';ctx.fillText(match.homeScore??'–',896,170);ctx.fillText(match.awayScore??'–',896,272);}
      ctx.fillStyle='#71b4b0';ctx.fillRect(32,200,960,2);ctx.fillRect(32,313,960,2);
      broadcast.needsUpdate=true;
    }
  };
}
