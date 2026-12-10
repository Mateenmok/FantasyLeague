import * as T from './vendor/three.js';
import {RoundedBoxGeometry} from './vendor/round.js';

import { hats, looks, colors, outfits } from './appearance.js';
export { hats, looks, colors, outfits };

const geo=new Map(), mats=new Map(), maps=new Map(),faces=new Map();
const pi=Math.PI;
function cache(key,make){if(!geo.has(key))geo.set(key,make());return geo.get(key)}
function surface(c,roughness=.39,metalness=.09){
 if(c.isMaterial)return c;
 const key=[c,roughness,metalness].join();
 if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color:c,metalness,roughness}));
 return mats.get(key)
}
function lit(col){if(!mats.has('lit'+col))mats.set('lit'+col,new T.MeshBasicMaterial({color:col}));return mats.get('lit'+col)}
function group(parent,x=0,y=0,z=0){const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function mesh(parent,shape,mat,x,y,z){const m=new T.Mesh(shape,surface(mat));parent.add(m);m.position.set(x,y,z);return m}
function oval(p,c,x,y,z,w,h,d){
 const m=mesh(p,cache('ball',()=>new T.SphereGeometry(1,32,20)),c,x,y,z);
 m.scale.set(w/2,h/2,d/2);return m;
}
function round(p,c,x,y,z,w,h,d,r=.06){
 return mesh(p,cache(['rb',w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,3,r)),c,x,y,z);
}
function disc(p,c,x,y,z,r,h,axis='z',rt=r){
 const m=mesh(p,cache(['cyl',r,h,rt].join(),()=>new T.CylinderGeometry(rt,r,h,48)),c,x,y,z);
 if(axis==='z')m.rotation.x=pi/2;else if(axis==='x')m.rotation.z=pi/2;
 return m
}
function hoop(p,c,x,y,z,r,t,axis='z'){
 const m=mesh(p,cache(['hoop',r,t].join(),()=>new T.TorusGeometry(r,t,10,56)),c,x,y,z);
 if(axis==='x')m.rotation.y=pi/2;if(axis==='y')m.rotation.x=pi/2;return m;
}
function cable(p,c,pts,r){
 const g=cache('tube'+pts.flat().join()+','+r,()=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),20,r,8,false));
 return mesh(p,g,c,0,0,0)
}
// Rounded, continuous resin shells with planar front UVs for the OLED display.
function shell(p,c,x,y,z,w,h,d,n=2.8,nz=n){
 const shape=cache('shell'+[n,nz].join(),()=>{
 const vertices=[],uv=[],indices=[],pow=(a,k)=>Math.sign(a)*Math.abs(a)**(2/k),A=80,B=52;
 for(let i=0;i<=B;i++){
  const b=(i/B-.5)*pi;
  for(let j=0;j<=A;j++){
   const a=(j/A)*pi*2;
   const vx=pow(Math.cos(a),n)*pow(Math.cos(b),nz),vy=pow(Math.sin(a),n)*pow(Math.cos(b),nz),vz=pow(Math.sin(b),nz);
   vertices.push(vx,vy,vz);uv.push(vx*.5+.5,vy*.5+.5);
   if(i<B&&j<A){const k=i*(A+1)+j;indices.push(k,k+1,k+A+1,k+1,k+A+2,k+A+1)}
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 const norms=g.attributes.normal;
 for(let i=0;i<=B;i++){
  let a=i*(A+1),b=a+A;const v=new T.Vector3().fromBufferAttribute(norms,a).add(new T.Vector3().fromBufferAttribute(norms,b)).normalize();
  norms.setXYZ(a,...v.toArray());norms.setXYZ(b,...v.toArray());
 }
 return g;
 });
 const m=mesh(p,shape,c,x,y,z);m.scale.set(w/2,h/2,d/2);return m
}
function canvas(w,h){const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')}
function texture(ctx){const t=new T.CanvasTexture(ctx.canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function sprite(c,x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function faceTexture(which,color,blink=false){
 const id=[which,color,blink].join(); if(faces.has(id))return faces.get(id);
 const c=canvas(768,512),g=c.createLinearGradient(0,0,0,512);
 g.addColorStop(0,'#414269');g.addColorStop(.23,'#1a1732');g.addColorStop(.63,'#0d0b1d');g.addColorStop(1,'#241741');
 c.fillStyle=g;c.fillRect(0,0,768,512);
 c.save();c.beginPath();c.moveTo(0,0);c.lineTo(740,0);c.quadraticCurveTo(160,40,0,350);c.fillStyle='#c8ddff12';c.fill();c.restore();
 for(let i=0;i<512;i+=4){c.fillStyle='#00000012';c.fillRect(0,i,768,1)}
 function path(d,thick,co){c.lineWidth=thick;c.lineCap='round';c.lineJoin='round';c.strokeStyle=co;c.stroke(new Path2D(d))}
 c.shadowColor=color;c.shadowBlur=26;
 for(const s of [-1,1]){
  c.save();c.translate(384+s*155,249);c.scale(-s,1);
  const ink=c.createLinearGradient(0,-75,0,70);ink.addColorStop(0,'#fffaff');ink.addColorStop(.35,color);ink.addColorStop(1,color);
  if(blink)path('M-39 15 Q0 25 39 15',13,color);
  else if(which===0){sprite(c,-31,-59,62,128,31,ink);sprite(c,-20,-48,19,28,10,'#ffffffad')}
  else if(which===1)path('M-51 19 Q-5 -69 49 19',26,ink);
  else if(which===2){c.rotate(.3);sprite(c,-62,-15,115,42,[3,3,35,32],ink)}
  else if(which===3){sprite(c,-56,-3,112,32,[3,3,30,30],ink);path('M-64 -5 L54 -5',11,color)}
  else if(which===4){c.fillStyle=ink;c.fill(new Path2D('M0 64 L-60 4 C-103 -43 -39 -93 0 -48 C39 -93 103 -43 60 4Z'))}
  else {path('M-40 -38 L40 42 M40 -38 L-40 42',23,ink)}
  c.globalAlpha=.65;
  for(let j=0;j<3;j++)path('M'+(-78+j*18)+' 85 l-8 14',7,color);
  c.restore()
 }
 if(which===3)path('M358 323 L410 323',12,color);
 else if(which===2)path('M353 339 Q382 311 415 339',12,color);
 else if(which===1){c.fillStyle=color;c.fill(new Path2D('M334 310 L434 310 Q384 425 334 310Z'))}
 else if(which===5)path('M337 322 L365 342 L398 323 L418 338 L439 321',12,color);
 else path('M346 314 Q383 353 422 314',13,color);
 c.shadowBlur=0;
 c.save();c.translate(111,70);c.rotate(-.23);
 sprite(c,-20,-4,108,16,9,'#ffffff50');sprite(c,102,-4,23,16,9,'#ffffff40');c.restore();
 const mat=new T.MeshBasicMaterial({map:texture(c)});faces.set(id,mat);return mat;
}
const ink='#171725',trim='#373648',white='#f5f1f8';
function ear(p,x,y,col,ac,inner){
 const g=group(p,x,y,-.03);g.rotation.z=-.19*Math.sign(x);
 const shape=cache('ears',()=>{
  const s=new T.Shape();s.moveTo(-.215,0);s.quadraticCurveTo(-.265,.016,-.239,.09);s.lineTo(-.061,.42);s.quadraticCurveTo(0,.512,.065,.415);s.lineTo(.239,.09);s.quadraticCurveTo(.26,0,.18,0);s.lineTo(-.215,0);
  return new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:true,bevelThickness:.062,bevelSize:.055,bevelSegments:5,curveSegments:14})
 });
 mesh(g,shape,col,0,0,-.12);
 mesh(g,shape,inner,0,.06,.04).scale.set(.72,.72,.36);
 mesh(g,shape,ac,0,.096,.09).scale.set(.49,.49,.19);
}
export function makeHead(opt){
 const {hat,color,face}=opt,[,col,ac]=colors[color];
 const p=new T.Group();
 const lacquer=surface(col,.26,.13),rim=surface('#262234',.22,.44);
 shell(p,lacquer,0,0,0,1.88,1.39,1.52,2.64,2.41);
 shell(p,rim,0,-.025,.446,1.735,1.214,.735,2.74,2.28);
 shell(p,surface(ac,.24,.24),0,-.025,.50,1.68,1.156,.668,2.74,2.28);
 const screen=shell(p,faceTexture(face,ac),0,-.025,.544,1.637,1.118,.632,2.74,2.28);
 p.userData.blink=b=>screen.material=faceTexture(face,ac,b);
 for(const s of [-1,1]){
  const earset=group(p,s*.948,-.013,0);
  disc(earset,ink,0,0,0,.313,.119,'x');
  disc(earset,trim,s*.077,0,0,.272,.082,'x');
  hoop(earset,lit(ac),s*.12,0,0,.216,.019,'x');
  disc(earset,lacquer,s*.13,0,0,.18,.052,'x');
  disc(earset,ink,s*.159,0,0,.098,.028,'x');
  disc(earset,lit(ac),s*.177,0,0,.057,.012,'x');
  if(hat===0)ear(p,.621*s,.469,lacquer,lit(ac),rim);
  if(hat===1){
   const a=group(p,s*.51,.51,-.04);a.rotation.z=-s*.39;
   disc(a,ink,0,.17,0,.044,.36,'y');disc(a,trim,0,.091,0,.08,.14,'y');
   oval(a,rim,0,.398,0,.236,.236,.236);oval(a,lit(ac),0,.437,0,.208,.208,.208)
  }
  if(hat===2){
   const e=group(p,s*.388,.55,-.1);e.rotation.z=-s*.24;
   shell(e,lacquer,0,.254,0,.346,.84,.298,2.55,2.2);
   shell(e,ac,0,.29,.09,.213,.621,.166,2.6,2.1)
  }
  if(hat===3){
   const path=new T.CatmullRomCurve3([[s*.63,.44,0],[s*.897,.61,0],[s*1.016,.87,-.03],[s*1.02,1,-.04]].map(a=>new T.Vector3(...a)));
   const horn=cache('horn'+s,()=>{const geo=new T.TubeGeometry(path,36,.18,28,false);const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){const t=Math.floor(i/29)/36,center=path.getPointAt(t);const v=new T.Vector3().fromBufferAttribute(pos,i).sub(center).multiplyScalar(1-.97*t).add(center);pos.setXYZ(i,v.x,v.y,v.z)}
    geo.computeVertexNormals();return geo});
   mesh(p,horn,ac,0,0,0);
   hoop(p,rim,s*.75,.516,0,.153,.042,'y').rotation.z=-s*.87;
  }
  for(let k=-1;k<=1;k++){
   const v=round(p,rim,.602*s,-.012+k*.084,-.583,.173,.043,.055,.021);v.rotation.y=-s*.53;
  }
 }
 if(hat===4){
  const cap=group(p,0,.409,0);cap.rotation.z=.10;cap.rotation.y=-.36;
  const crown=mesh(cap,cache('dome',()=>new T.SphereGeometry(1,48,22,0,2*pi,0,pi*.5)),ink,0,0,0);crown.scale.set(.937,.53,.839);
  disc(cap,ink,0,0,0,.94,.1,'y').scale.z=.89;
  oval(cap,ink,0,-.02,.737,1.74,.133,1.06);
  oval(cap,ac,0,-.047,.73,1.717,.108,1.05);
  oval(cap,ac,0,.53,0,.13,.073,.13);
  for(let x=-1;x<2;x++)round(cap,lit(ac),x*.094,.16,.795,.055,.176,.025,.008).rotation.z=-.31;
 }
 // rear service plate and powered status line
 round(p,rim,0,-.112,-.74,.632,.248,.08,.04);
 for(let i=0;i<3;i++)round(p,lit(ac),-.167+i*.166,-.11,-.787,.116,.068,.012,.006);
 return p;
}
export const brandIcon = id => new URL('../assets/Prospera-Registry-Icons/webp/256/' + id + '.webp', import.meta.url).href;
export async function loadPatches(){
 await Promise.all(outfits.map(async([file],i)=>{
    const img=new Image();img.src=brandIcon(file);
    try{await img.decode()}catch{return}
    const c=canvas(256,256);
    c.drawImage(img,0,0);
    const tex=texture(c);maps.set(i,new T.MeshStandardMaterial({map:tex,roughness:.61,emissiveMap:tex,emissive:0x303030}))
 }));
 const c=canvas(512,256);c.textAlign='right';c.font='900 79px Arial';c.fillStyle='#ffffff';
 for(const [i,t] of ['THE','NORTH','FAKE'].entries())c.fillText(t,296,76+i*73);
 c.strokeStyle='#b35bff';c.lineWidth=51;
 for(let i=0;i<3;i++){c.beginPath();c.arc(310,225,29+i*67,Math.PI*1.5,Math.PI*2);c.stroke()}
 maps.set('north',new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false}));
}
function patch(p,mat,x,y,z,w,h=w,back=false){
 if(!mat)return;
 const m=mesh(p,cache('placard'+[w,h].join(),()=>new T.PlaneGeometry(w,h)),mat,x,y,z);
 if(back)m.rotation.y=pi;
 return m;
}
export function makeBody({outfit,color}){
 const p=new T.Group(),[,,jacket,sleeve,hi]=outfits[outfit],nylon=surface(jacket,.59,.03),cloth=surface(sleeve,.62,.04), rubber=surface('#242434',.68,.04),piping=surface(hi,.29,.19),sole='#dedcea';
 const pearl=colors[color][1],g=group(p);
 p.userData.feet=[];p.userData.shins=[];p.userData.arms=[];
 round(g,ink,0,.67,-.028,.954,.493,.666,.21);
 for(const s of [-1,1]){
  const b=group(g,s*.288,0,0);b.rotation.y=s*.113;p.userData.feet.push(b);
  const shin=group(g,s*.288,.523,0);shin.rotation.y=b.rotation.y;p.userData.shins.push(shin);
  round(shin,rubber,0,0,0,.477,.516,.541,.146);
  round(shin,trim,s*.207,-.008,.049,.108,.213,.282,.04);
  round(b,ink,0,.160,.084,.52,.226,.779,.095);
  round(b,sole,0,.118,.097,.549,.135,.808,.062);
  round(b,ink,0,.052,.093,.539,.088,.793,.044);
  round(b,cloth,0,.249,.059,.521,.223,.677,.11);
  round(b,nylon,0,.242,.214,.514,.196,.493,.093);
  round(b,pearl,0,.227,.377,.503,.167,.224,.079);
  round(b,ink,0,.326,.131,.343,.122,.314,.059);
  for(let j=0;j<3;j++)round(b,sole,0,.381-j*.009,.063+.085*j,.302,.034,.034,.016);
  round(b,piping,0,.228,-.278,.171,.114,.056,.018);
  for(let i=-1;i<=1;i++)round(b,piping,s*.263,.242,.118+.075*i,.022,.087,.035,.01).rotation.x=.43;
 }
 const torso=group(p);
 round(torso,ink,0,.797,0,1.02,.18,.737,.09);
 round(torso,nylon,0,1.163,0,1.105,.781,.79,.24);
 round(torso,cloth,0,.9,0,1.105,.158,.787,.079);
 round(torso,ink,0,1.133,.399,.054,.72,.018,.008);
 round(torso,trim,0,1.143,.413,.013,.689,.009,.003);
 round(torso,piping,0,1.329,.438,.063,.087,.035,.012);
 round(torso,ink,0,1.331,.458,.024,.033,.003,.001);
 round(torso,nylon,0,1.536,-.18,1.203,.355,.824,.177);
 round(torso,cloth,0,1.51,.039,1.225,.262,.821,.13);
 oval(torso,rubber,0,1.615,0,1,.21,.844);
 for(const s of [-1,1]){
  const a=group(torso,.542*s,1.396,0);a.rotation.z=.321*s;p.userData.arms.push(a);
  round(a,nylon,0,-.216,0,.412,.668,.554,.185);
  round(a,cloth,0,-.189,0,.428,.236,.581,.115);
  round(a,piping,0,-.156,.272,.203,.026,.025,.011);
  round(a,rubber,0,-.486,0,.369,.163,.442,.079);
  round(a,cloth,0,-.462,0,.361,.112,.423,.055);
  round(a,pearl,0,-.644,.015,.35,.343,.394,.147);
  oval(a,pearl,-.102*s,-.591,.15,.167,.211,.154);
  for(let i=0;i<2;i++)round(a,trim,s*.162,-.657,.079-i*.101,.019,.094,.024,.009);
  round(torso,ink,s*.265,1.015,.394,.198,.037,.031,.015).rotation.z=s*.53;
  const string=round(torso,trim,s*.127,1.362,.433,.029,.248,.022,.011);string.rotation.z=-s*.108;
  round(torso,piping,s*.14,1.244,.447,.038,.066,.029,.011);
 }
 if(outfit===0)patch(torso,maps.get('north'),.282,1.229,.407,.253,.126);
 else {round(torso,rubber,.274,1.232,.399,.205,.205,.027,.013);patch(torso,maps.get(outfit),.274,1.232,.414,.181)}
 // Corporate swipe pass and clip
 const badge=group(torso,-.272,1.205,.411);badge.rotation.z=.1;
 round(badge,ink,0,0,0,.174,.248,.029,.014);
 round(badge,sole,0,-.006,.016,.155,.214,.008,.004);
 patch(badge,maps.get(outfit),0,.021,.022,.124);
 round(badge,ink,0,-.075,.021,.113,.018,.005,.002);
 round(badge,piping,0,.119,.03,.063,.066,.025,.012);
 round(torso,rubber,0,1.123,-.396,.48,.48,.036,.017);
 patch(torso,maps.get(outfit),0,1.123,-.417,.445,.445,true);
 for(let i=0;i<3;i++)round(torso,piping,-.076+i*.076,.813,-.378,.048,.079,.016,.008).rotation.z=.36;
 p.userData.torso=torso;return p;
}
export function lights(scene){
 scene.add(new T.HemisphereLight(0xfff5fe,0xc6a3dd,1.49));
 function sun(color,power,x,y,z){const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);scene.add(light)}
 sun(0xffedd6,2.29,-3,5,4);sun(0xff69b5,3.8,4,1,-3);sun(0x92baff,1.95,-3,1,-2);sun(0xff74ba,.42,1,-2,1);
}
export function shadow(){
 const c=canvas(256,256),g=c.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'#03020bfc');g.addColorStop(.43,'#070411dc');g.addColorStop(.69,'#0704117a');g.addColorStop(1,'#07041100');c.fillStyle=g;c.fillRect(0,0,256,256);
 const plane=new T.Mesh(new T.PlaneGeometry(2.3,1.67),new T.MeshBasicMaterial({map:texture(c),transparent:true,depthWrite:false}));
 plane.rotation.x=-pi/2;plane.position.set(0,.006,.071);return plane
}

// Call only after removing all actors that share the creator's caches.
export function disposeModelResources(scene) {
  const geometries = new Set(geo.values());
  const materials = new Set([...mats.values(), ...maps.values(), ...faces.values()]);
  scene.traverse(object => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) for (const material of [].concat(object.material)) materials.add(material);
  });
  const textures = new Set();
  for (const mat of materials) for (const value of Object.values(mat)) if (value?.isTexture) textures.add(value);
  textures.forEach(texture => texture.dispose());
  materials.forEach(material => material.dispose());
  geometries.forEach(geometry => geometry.dispose());
  scene.clear();
  for (const cache of [geo, mats, maps, faces]) cache.clear();
}
