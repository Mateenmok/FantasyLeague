import * as T from '../studio/vendor/three.js';
import { northFake } from './north-fake.js';
import { fromLot, freight, terraceTables } from './plaza.js';

const iron='#363640', brass='#c79466', orange='#ef752a', pink='#ff59aa';

// Furniture, storefront frames, braces and counters join the district's instanced batches.
export function buildStorefront(lot, {group, box, print, paint, logo}) {
  const local = new T.Group();
  local.position.set(lot.x,0,lot.z);local.rotation.y=lot.angle;group.add(local);
  const materials=new Map();
  function material(color,lit=false) {
    const key=color+lit;
    if(!materials.has(key))materials.set(key,lit?new T.MeshBasicMaterial({color}):
      new T.MeshStandardMaterial({color,roughness:.62,metalness:.22}));
    return materials.get(key);
  }
  function part(x,y,z,w,h,d,color,lit=false,angle=0,roll=0) {
    const p=fromLot(lot,x,z);box(p.x,y,p.z,w,h,d,color,lot.angle+angle,lit,roll);
  }
  function panel(x,y,z,w,h,art,angle=0) {
    const p=fromLot(lot,x,z);return print(p.x,y,p.z,w,h,lot.angle+angle,art);
  }
  function mesh(geometry,mat,x,y,z) {
    const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);local.add(m);return m;
  }
  function cylinder(x,y,z,top,bottom,height,color,lit=false) {
    return mesh(new T.CylinderGeometry(top,bottom,height,28),material(color,lit),x,y,z);
  }
  function enamel(x,y,z,w,h,art) {
    part(x,y,z,w+.14,h+.14,.16,iron);
    panel(x,y,z+.086,w,h,art);
    for(const side of [-1,1]){
      part(x+side*w*.42,y,z-.19,.10,h*.96,.28,brass);
      for(const edge of [-1,1])part(x+side*w*.474,y+edge*h*.46,z+.096,.055,.055,.018,'#886f6b');
    }
  }

  if(lot.id==='studio'){
    northFake(lot,{local,part,panel,material,paint,logo});
    return;
  }
  if(lot.id==='cafe') {
    const {w,d}=lot, f=d/2;
    // A wraparound diner facade with a recessed, furnished interior behind actual glass.
    function slab(y,height,overhang,radius,color,lit=false) {
      const a=w/2+overhang,b=d/2+overhang,r=radius;
      const shape=new T.Shape();
      shape.moveTo(-a,b);shape.lineTo(a,b);shape.lineTo(a,-b+r);
      shape.quadraticCurveTo(a,-b,a-r,-b);shape.lineTo(-a+r,-b);
      shape.quadraticCurveTo(-a,-b,-a,-b+r);shape.lineTo(-a,b);
      const geo=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:12});
      geo.rotateX(-Math.PI/2);mesh(geo,material(color,lit),0,y,0);
    }
    slab(.02,.32,.04,1.2,'#97666a');slab(.33,.10,0,1.2,'#e1bca1');
    slab(3.13,.42,.33,1.50,'#a34857');slab(3.19,.065,.36,1.52,'#ff9d60',true);
    slab(3.52,.09,.37,1.53,pink,true);slab(3.61,.18,.26,1.42,'#73364e');
    slab(3.80,.12,.09,1.25,'#aa7671');
    part(0,1.77,-f+.12,w-.1,2.85,.25,'#b57568');
    for(const s of [-1,1])part(s*(w/2-.12),1.72,-1.23,.25,2.8,2.48,'#a96c66');
    part(0,1.50,-f+.29,w-.45,.12,.18,'#ffb46c',true);
    part(0,3.04,-.08,w-.4,.12,d-.31,'#cf9b7b',true);
    // Service counter, espresso machine, grinders and glass pastry case.
    part(.45,.90,.40,5.85,1.0,1,'#be725b');
    for(let x=-2.32;x<3.3;x+=.25)part(x,.93,.925,.045,.91,.07,'#91504c');
    part(.45,1.47,.40,6,.13,1.16,'#f1c298');
    part(-1.46,1.72,.31,1.01,.44,.52,'#58424b');part(-1.46,2.01,.32,1.14,.13,.60,'#d3b8a5');
    for(const x of [-1.73,-1.32]){part(x,1.73,.64,.24,.07,.20,brass);cylinder(x,1.60,.58,.09,.075,.15,'#f3cfac');}
    for(const x of [-.60,-.28]){cylinder(x,1.73,.28,.12,.12,.40,iron);cylinder(x,2.02,.28,.15,.09,.21,'#b59e80');}
    for(const x of [1.35,2.92])part(x,1.85,.43,.045,.66,.72,brass);
    part(2.14,2.18,.44,1.65,.05,.78,'#d3b69d');part(2.14,1.81,.43,1.65,.045,.73,'#d3b69d');
    const pastries=new T.TorusGeometry(.11,.052,7,14);
    for(let i=0;i<10;i++)mesh(pastries,material(i%3===0?'#fd91b0':'#e5a466'),1.59+(i%5)*.28,1.56+Math.floor(i/5)*.32,.61).rotation.x=Math.PI/2;
    function menu(title,items) {
      return paint((ctx,w,h)=>{
        ctx.fillStyle='#372633';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffad77';
        ctx.font='bold 57px HubDisplay,sans-serif';ctx.fillText(title,20,64);
        ctx.fillStyle='#fff0d1';ctx.font='34px HubDisplay,sans-serif';
        items.forEach((line,i)=>ctx.fillText(line,22,116+i*44));ctx.fillStyle='#f883a5';ctx.fillRect(20,76,w-40,4);
      },300,190);
    }
    for(const [x,title,items] of [[-1.8,'COFFEE',['ESPRESSO','COLD BREW']],[0,'BAKERY',['GLAZED RING','DITTO DOZEN']],[1.8,'DRINKS',['BERRY LATTE','ICED MOCHA']]]){
      part(x,2.37,-f+.34,1.7,1.12,.13,iron);panel(x,2.37,-f+.42,1.62,1.03,menu(title,items));
      cylinder(x,2.8,.14,.035,.035,.53,brass);cylinder(x,2.49,.14,.12,.27,.20,'#ffc790',true);
    }
    const glass=new T.MeshBasicMaterial({color:'#ffc3a7',side:T.DoubleSide,transparent:true,opacity:.12,depthWrite:false});
    function windowBay(ax,az,bx,bz) {
      const dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz),angle=-Math.atan2(dz,dx);
      const m=mesh(new T.PlaneGeometry(length,2.64),glass,(ax+bx)/2,1.79,(az+bz)/2);
      m.rotation.y=angle;
      part(ax,1.78,az,.085,2.79,.085,'#725456');
      part((ax+bx)/2,2.66,(az+bz)/2,length,.055,.08,brass,false,angle);
    }
    for(const s of [-1,1]) {
      const r=1.2, a=w/2-r;
      windowBay(s*.77,f,s*a,f);
      for(let i=0;i<5;i++){
        const t=i*Math.PI/10,u=(i+1)*Math.PI/10;
        windowBay(s*(a+r*Math.sin(t)),f-r+r*Math.cos(t),s*(a+r*Math.sin(u)),f-r+r*Math.cos(u));
      }
      windowBay(s*w/2,f-r,s*w/2,-.07);
      part(s*.75,1.72,f,.11,2.87,.12,'#ddae85');part(s*.18,1.52,f+.06,.06,.53,.09,'#ffba8a',true);
    }
    windowBay(-.75,f,.75,f);
    // The original 2:1 café wordmark is riveted to a rooftop lightbox.
    for(const x of [-1.72,.72])part(x,4.27,f-.24,.13,.98,.15,'#513b48');
    enamel(-.5,4.90,f-.09,4.0,2.0,logo);
    cylinder(2.65,4.55,-.05,.59,.42,1.30,'#e89a70');
    cylinder(2.65,4.53,-.05,.55,.52,.32,pink,true);cylinder(2.65,5.24,-.05,.65,.65,.12,'#ffe6b8');
    const steam=new T.CatmullRomCurve3([new T.Vector3(2.6,5.35,0),new T.Vector3(2.44,5.65,0),new T.Vector3(2.75,5.98,0),new T.Vector3(2.59,6.26,0)]);
    mesh(new T.TubeGeometry(steam,16,.045,6,false),material('#ff99d3',true),0,0,0);
    for(const [index,[x,z]] of terraceTables.entries()){
      // World-space seats share their clearance with the walking map.
      box(x,.58,z,.13,1.14,.13,iron);box(x,.09,z,.60,.14,.54,iron);
      box(x,1.15,z,1.20,.10,.86,'#dca481');box(x,1.07,z,1.23,.05,.89,orange);
      for(const side of [-1,1]){
        box(x,.49,z+side*.87,.71,.12,.45,'#b5576b');
        box(x,.81,z+side*1.05,.70,.54,.08,'#be6b71');
        for(const leg of [-1,1])box(x+leg*.26,.25,z+side*.86,.072,.5,.29,iron);
      }
      if(index!==1){
        box(x,1.68,z,.065,3.30,.065,brass);
        const shade=new T.Mesh(new T.ConeGeometry(1.42,.48,8),material(index?'#c55565':'#e68066'));
        shade.position.set(x,3.24,z);group.add(shade);
      }
    }
    return;
  }

  const {w,d}=lot,f=d/2;
  const zinc='#5b6264', soot='#2d353d';
  // Leave a real recess for freight, then close the sides, back and upper story.
  part(0,2.26,-.71,w,4.52,d-1.42,'#454b50');
  part(2.01,2.26,f-.71,w-4.02,4.52,1.42,'#495057');
  part(-w/2+.16,2.26,f-.71,.32,4.52,1.42,'#454b50');
  part(-2.68,3.98,f-.71,3.82,1.08,1.42,'#454b50');
  // Corrugated siding wraps the loading hall, including the side seen from Freight Street.
  for(let x=-w/2+.12;x<w/2;x+=.21){
    part(x,2.3,-f,.055,4.42,.11,zinc);
    part(x,3.97,f,.045,1.06,.12,zinc);
  }
  for(const side of [-1,1])for(let z=-f+.1;z<f;z+=.23)part(side*w/2,2.23,z,.10,4.36,.063,zinc);
  // Three sawtooth roof lights and their steel end trusses.
  const bay=w/3;
  for(let i=0;i<3;i++){
    const x=-w/2+i*bay;
    const shape=new T.Shape();shape.moveTo(0,0);shape.lineTo(bay,0);shape.lineTo(bay,.98);shape.closePath();
    const roof=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});
    mesh(roof,material('#424851'),x,4.52,-f);
    const tilt=Math.atan2(.98,bay), span=Math.hypot(bay,.98);
    part(x+bay*.5,5.02,0,span+.09,.12,d+.18,'#6e7073',false,0,tilt);
    part(x+bay-.018,5.02,0,.08,.72,d-.24,'#f2b979',true);
    for(const side of [-1,1])part(x+bay*.5,5.02,side*(f+.10),span,.115,.14,orange,false,0,tilt);
  }
  for(const x of [-w/2+.12,-.76,w/2-.15]){
    part(x,2.25,f+.13,.17,4.50,.28,orange);
    for(const edge of [-1,1])part(x+edge*.105,2.25,f+.14,.07,4.5,.36,'#ca662d');
    part(x,.18,f+.14,.39,.36,.45,'#71625a');
  }
  part(0,3.61,f+.18,w+.25,.25,.39,orange);
  // Loading shutter, tracks, safety stripes, lamps and the personnel entrance.
  part(-2.68,1.66,f-1.33,3.5,3.25,.15,'#292d34');
  part(-2.68,.13,f-.51,3.5,.26,1.72,'#806c63');
  part(-2.69,2.70,f+.06,3.48,1.16,.10,soot);
  for(let i=0;i<7;i++)part(-2.68,2.08+i*.18,f+.14,3.28,.14,.095,i%3?'#73787c':'#646b71');
  for(const x of [-4.12,-2.55,-1.22])part(x,1.22,f-1.13,.09,2,.20,orange);
  for(const y of [.44,1.31])part(-2.67,y,f-.94,3.02,.10,.55,'#ba723e');
  for(let i=0;i<8;i++){
    const x=-3.82+(i%4)*.70,y=.76+Math.floor(i/4)*.90;
    part(x,y,f-.91,.50,.52,.43,i%3?'#aa8264':'#715e56');
    part(x+.08,y,f-.69,.065,.51,.02,'#d1ab7b');
  }
  part(-2.68,2.00,f-.11,3.09,.055,.12,'#ffbc69',true);
  for(const x of [-4.40,-.96])part(x,1.74,f+.21,.11,3.29,.23,'#2c323a');
  part(-2.65,3.32,f+.37,3.98,.16,.74,'#424147');
  for(const x of [-4.04,-1.26]){part(x,.48,f+.52,.16,.96,.16,'#ed9c49');part(x,.61,f+.52,.17,.17,.17,soot);}
  part(.37,1.52,f+.08,1.72,3.04,.15,'#282c33');
  part(.37,1.48,f+.19,1.48,2.83,.10,'#6a6361');
  part(.37,1.98,f+.26,1.02,.85,.045,'#e0ad7a',true);part(.79,1.23,f+.29,.08,.36,.08,brass);
  part(2.96,1.75,f+.045,2.48,1.74,.11,'#b89364',true);
  for(let x=1.8;x<4.3;x+=.60)part(x,1.75,f+.15,.055,1.78,.12,soot);
  part(2.97,1.78,f+.16,2.51,.085,.12,soot);
  for(const x of [-3.73,-1.58,1.37]){
    part(x,3.15,f+.37,.49,.18,.38,soot);part(x,3.07,f+.45,.38,.055,.23,'#ffc581',true);
  }
  // The entrance sign and east-wall mural share the official registry artwork.
  for(const x of [1.56,3.25])part(x,4.63,f-.03,.12,2.75,.18,'#584b45');
  // Isolate the hardhat and the cream-lettered metal plate from the approved registry photograph.
  const depotSign=paint((ctx,w,h)=>{
    const image=logo.image;ctx.fillStyle='#241c18';ctx.fillRect(0,0,w,h);
    ctx.scale(w/350,h/216);ctx.translate(-18,-65);
    ctx.beginPath();ctx.moveTo(20,144);ctx.quadraticCurveTo(48,97,67,82);
    ctx.bezierCurveTo(123,44,170,84,179,137);ctx.lineTo(181,109);ctx.lineTo(298,116);
    ctx.lineTo(298,147);ctx.lineTo(366,154);ctx.lineTo(366,275);ctx.lineTo(157,275);
    ctx.lineTo(147,277);ctx.lineTo(103,278);ctx.lineTo(81,263);ctx.lineTo(81,217);
    ctx.quadraticCurveTo(43,207,44,160);ctx.closePath();ctx.clip();
    ctx.drawImage(image,0,0,380,380);
  },700,432);
  enamel(2.38,4.9,f+.23,3.89,2.40,depotSign);
  part(w/2+.09,2.43,-.36,.17,2.98,2.98,soot);
  panel(w/2+.19,2.43,-.36,2.83,2.83,logo,Math.PI/2);
  const stencil=paint((ctx,w,h)=>{
    ctx.fillStyle='#333640';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffba66';
    ctx.font='bold 81px HubDisplay,sans-serif';ctx.fillText('FREIGHT  /  01',22,89,w-44);
  },520,116);
  panel(-2.65,3.98,f+.12,3.2,.71,stencil);
  for(const [i,[x,z]] of freight.entries()){
    const levels=i===0?4:2;
    for(let k=0;k<levels;k++){
      const y=.09+k*.20;
      for(const offset of [-.55,0,.55])box(x+offset,y,z,.21,.14,1.3,'#805540');
      for(let j=-2;j<=2;j++)box(x,y+.10,z+j*.28,1.65,.075,.21,j%2?'#bb8154':'#a66f4b');
    }
    if(i===1){box(x,.85,z,1.38,.88,1.06,'#976449');for(const side of [-1,1])box(x+side*.41,1.30,z,.08,.035,1.10,soot);}
  }
}
