import { infill, squares, streetTrees, outposts } from './parcels.js';
import * as T from '../studio/vendor/three.js';
import { lots, fromLot, bounds, skyway, skyHeight } from './plaza.js';

const palette={
  slowlex:['#17483e','#ceae62','#62d9ab'],typhlos:['#702e29','#feab3d','#ff642d'],
  ragebull:['#273e81','#afb9cd','#83b9ff'], 'emboars-head':['#573431','#b78b50','#ffce87'],
  duelingo:['#254841','#b5d86e','#c9fa86'],hydrapplebees:['#7c3a39','#476344','#f6b482'],
  flysol:['#d5e2df','#3877a6','#82e4dd'],fetchd:['#473659','#dc8748','#d99aee'],
  salazzler:['#492a39','#c64b61','#ff85ad'],casino:['#3c3542','#bb9564','#ffcf89']
};
const labels={slowlex:'LONGEVITY LAB',typhlos:'FLAMIN’ HOT',ragebull:'PERFORMANCE CLUB',
  'emboars-head':'BUTCHER & GRILL',duelingo:'LEARNING ACADEMY',hydrapplebees:'NEIGHBORHOOD GRILL',
  flysol:'REFILL STATION',fetchd:'PARCEL COLLECTION',salazzler:'LATE NIGHT GRILL',casino:'THE DIVIDEND CLUB'};

export function buildQuarter(lot,{group,box,print,paint,placard,cylinders,surfaceMaterials,logo}){
  const {w,d,h,id,angle}=lot,f=d/2;
  const [wall,trim,light]=palette[id]||['#484952','#9b815e','#e3c18b'];
  const local=new T.Group();local.position.set(lot.x,0,lot.z);local.rotation.y=angle;local.userData.building=id;group.add(local);
  function part(x,y,z,a,b,c,color,lit=false,yaw=0,roll=0){
    const p=fromLot(lot,x,z);box(p.x,y,p.z,a,b,c,color,angle+yaw,lit,roll);
  }
  function sign(x,y,z,a,b,tex){
    const p=fromLot(lot,x,z);print(p.x,y,p.z,a,b,angle,tex);
  }
  function cylinder(x,y,z,rx,ry,rz,color,segments=24){
    if(!cylinders.has(segments))cylinders.set(segments,new T.CylinderGeometry(1,1,1,segments));
    if(!surfaceMaterials.has(color))surfaceMaterials.set(color,new T.MeshStandardMaterial({color,metalness:.2,roughness:.56}));
    const mesh=new T.Mesh(cylinders.get(segments),surfaceMaterials.get(color));
    mesh.position.set(x,y,z);mesh.scale.set(rx,ry,rz);local.add(mesh);return mesh;
  }
  function band(x,y,z,r,depth,color,start=0,end=Math.PI){
    const steps=16;
    for(let i=0;i<steps;i++){
      const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps;
      const x0=r*Math.cos(a),y0=r*Math.sin(a),x1=r*Math.cos(b),y1=r*Math.sin(b);
      part(x+(x0+x1)/2,y+(y0+y1)/2,z,Math.hypot(x1-x0,y1-y0)+.03,.17,depth,color,true,0,Math.atan2(y1-y0,x1-x0));
    }
  }
  function shelves(x,z,count,colors){
    for(let row=0;row<3;row++){
      part(x,.7+row*.73,z,3.1,.095,.83,trim);
      for(let i=0;i<count;i++){
        const px=x-1.15+i*2.3/(count-1),py=.96+row*.73;
        part(px,py,z,.32,.42,.44,colors[(row+i)%colors.length]);
        part(px,py+.04,z+.225,.21,.12,.016,'#eeddae');
        part(px,py+.19,z+.224,.25,.032,.015,wall);
      }
    }
  }
  function counter(x,z,width=2.8){
    part(x,.72,z,width,1.28,.85,wall);part(x,1.39,z,width+.12,.12,1.02,trim);
    part(x+width*.27,1.62,z,.45,.35,.12,'#282630');part(x+width*.27,1.63,z+.08,.37,.24,.03,light,true);
  }
  function booths(x,z){
    for(const dx of [-1.06,1.06]){
      part(x+dx,.55,z,.65,.7,1.6,trim);
      part(x+dx*1.25,1,z,.19,1,1.65,wall);
    }
    part(x,.65,z,.16,1.2,.16,trim);part(x,1.24,z,1.35,.13,1.6,'#a4775c');
    part(x,2.94,z,.04,.72,.04,trim);cylinder(x,2.53,z,.25,.18,.25,'#ffe3b8');
  }
  function label(word,x,y,z,width){
    sign(x,y,z,width,.68,placard(word,lot.parcel||'NEON PROMENADE',light));
  }
  if(lot.reserved){
    part(0,.16,0,w,.32,d,'#74685e');
    for(const side of [-1,1]){
      part(side*(w/2-.06),.89,0,.16,1.6,d,wall);
      for(let i=-3;i<=3;i++)part(i*w/7,1.24,side*f,.10,2.42,.12,trim);
      part(0,1.06,side*f,w,1.9,.14,wall);
    }
    for(let i=-2;i<=2;i++){
      part(i*w/5,2.25,-f+.8,.24,4.48,.24,trim);
      part(i*w/5+.9,.93,.25,2.5,1.1,.55,'#826e58');
    }
    sign(0,1.32,f+.09,5.6,1.34,placard('Future parcel',lot.parcel+' / Development',light));return;
  }
  // Recess the entire shop floor. The counter, merchandise and ceiling lamps sit behind the mullions.
  part(0,.16,0,w,.32,d,'#72665e');
  part(0,1.95,-f+.12,w,3.4,.27,wall);
  for(const side of [-1,1])part(side*(w/2-.12),1.95,0,.24,3.6,d,wall);
  part(0,3.70,0,w,.26,d,trim);
  part(0,1.98,-f+.29,w-.8,.10,.12,light,true);
  for(const x of [-.47,-.27,-.075,.075,.27,.47]){
    part(x*w,1.98,f,.13,3.28,.21,trim);
    if(Math.abs(x)>.1)part(x*w,3.41,f-.8,w*.14,.08,.16,'#ffe1af',true);
  }
  for(const side of [-1,1]){
    part(side*w*.284,.46,f,w*.39,.25,.33,wall);
    part(side*.36,1.65,f,.06,.55,.12,light,true);
  }
  part(0,3.54,f,w,.2,.34,wall);
  const lining=paint((ctx,a,b)=>{
    const shade=ctx.createLinearGradient(0,0,0,b);shade.addColorStop(0,'#382e36');shade.addColorStop(.65,wall);shade.addColorStop(1,'#372c32');
    ctx.fillStyle=shade;ctx.fillRect(0,0,a,b);
    for(let j=0;j<6;j++){
      const x=(j+.5)*a/6;const pool=ctx.createRadialGradient(x,b*.15,2,x,b*.22,b*.83);
      pool.addColorStop(0,'#ffe2b39e');pool.addColorStop(.5,'#ffcb8b35');pool.addColorStop(1,'#ffc88400');
      ctx.fillStyle=pool;ctx.fillRect(x-b*.9,0,b*1.8,b);
    }
    for(let x=16;x<a;x+=48){ctx.fillStyle='#211a222f';ctx.fillRect(x,0,2,b);}
    ctx.fillStyle=trim;ctx.fillRect(0,b*.82,a,4);
  },640,164);
  sign(0,1.95,-f+.271,w-.37,3.2,lining);
  for(const x of [-w*.3,0,w*.3]){
    part(x,3.52,f-1.63,.63,.10,.34,'#3f3740');
    part(x,3.46,f-1.62,.43,.022,.22,'#ffe8ba',true);
  }
  const glazing=new T.MeshBasicMaterial({color:light,transparent:true,opacity:.052,depthWrite:false,side:T.DoubleSide});
  const pane=new T.PlaneGeometry(w*.385,2.82);
  for(const side of [-1,1]){
    const window=new T.Mesh(pane,glazing);window.position.set(side*w*.275,1.92,f-.06);local.add(window);
  }
  const left=-w*.29,right=w*.29;
  // Each building uses a different roof and a display specific to its business.
  if(id==='slowlex'){
    cylinder(0,h*.56,-.8,w*.48,h*.83,d*.42,wall,44);
    for(let y=4.4;y<h;y+=1.55)cylinder(0,y,-.8,w*.49,.13,d*.43,trim,44);
    for(let i=0;i<11;i++){
      const a=i*Math.PI/10;part(w*.485*Math.cos(a),h*.57,-.8+d*.427*Math.sin(a),.13,h*.78,.12,trim);
    }
    for(let level=0;level<5;level++)for(let n=0;n<13;n++){
      const a=(n+.5)*Math.PI/13;
      part(w*.49*Math.cos(a),4.9+level*1.49,-.8+d*.427*Math.sin(a),.78,1.06,.075,
        ['#477e69','#63927a','#416f60'][(level+n)%3],false,Math.PI/2-a);
    }
    for(let i=-2;i<=2;i++)part(i*.72,h+.24+Math.abs(i)*.17,-.5,.35,1.9+Math.abs(i)*.30,.4,trim,false,0,-i*.18);
    for(let i=0;i<26;i++){
      const a=i*.31,y=.46+i*.116;
      for(const side of [-1,1])part(left+side*.64*Math.sin(a),y,f-1.45+side*.31*Math.cos(a),.16,.16,.16,light,true);
      if(i%3===0)part(left,y,f-1.45,1.28,.055,.11,trim,false,a);
    }
    counter(right,f-2.3);
    for(const side of [-1,1]){
      const px=side*w*.411;
      cylinder(px,.62,f-1.92,.33,.58,.33,trim);
      for(let n=-1;n<=1;n++)part(px+n*.16,1.23+Math.abs(n)*.11,f-1.92,.18,.85,.14,'#699875',false,0,-n*.34);
    }
  }else if(id==='typhlos'){
    for(let i=0;i<7;i++){
      part((i-3)*w*.125,4.4+i*.29,.1,w*.16,.65,d-i*.29,wall,false,0,.17);
      part((i-3)*w*.125,4.25+i*.29,f-.15-i*.15,w*.17,.18,.64,i%2?trim:light,true,0,.17);
    }
    const flame=new T.Shape();flame.moveTo(-w*.49,3.99);
    flame.bezierCurveTo(-w*.22,4.35,w*.23,4.05,w*.49,7.52);
    flame.bezierCurveTo(w*.42,4.85,w*.15,4.20,-w*.49,3.81);flame.closePath();
    const blade=new T.Mesh(new T.ExtrudeGeometry(flame,{depth:.54,bevelEnabled:false,curveSegments:16}),new T.MeshStandardMaterial({color:trim,metalness:.30}));
    blade.position.z=f-.13;local.add(blade);
    shelves(left,f-1.4,6,[trim,light,'#ffe198']);counter(right,f-1.7);
  }else if(id==='ragebull'){
    cylinder(0,5.05,-.38,w*.51,2.9,d*.52,wall,40);
    for(const y of [3.93,5.8,6.52])cylinder(0,y,-.38,w*.516,.13,d*.528,trim,40);
    for(let i=0;i<2;i++){const x=left+i*1.55;
      part(x,.62,f-1.6,1.14,.33,1.84,'#3c4656');part(x,1.22,f-2.15,.13,1.10,.14,trim);
      part(x,1.86,f-2.15,.91,.4,.15,light,true);
    }
    shelves(right,f-1.65,6,['#416dc9','#d6dce8']);counter(.5,f-2.6,1.6);
  }else if(id==='duelingo'){
    for(let i=0;i<5;i++)for(const side of [-1,1]){
      part(side*(w*.27+i*.48),4.48+i*.49,.05,3.2,.54,d-.55*i,i%2?wall:trim,false,0,-side*.21);
    }
    band(0,2,f+.04,2.24,.82,trim);
    for(let i=0;i<3;i++){const x=left+i*.94;part(x,1.12,f-1.8,.82,.12,.63,trim);part(x,.64,f-1.8,.16,.9,.16,wall);part(x,.67,f-2.58,.55,.18,.53,light);}
    sign(left,2.55,-f+.36,4.2,1.22,placard('Language lab','Lesson 04',light));counter(right,f-2.1);
  }else if(id==='flysol'){
    cylinder(left,4.94,-1,2.54,9.74,2.54,wall);
    for(const y of [4.28,7.4,9.45,9.81])cylinder(left,y,-1,2.64,.18,2.64,trim);
    part(w*.14,4.48,0,w*.66,1.42,d,wall);
    for(let i=0;i<3;i++){const x=left+i*1.38;cylinder(x,1.35,f-1.49,.43,1.9,.43,'#7cd0cd');part(x,2.43,f-1.49,.21,.36,.3,trim);}
    shelves(right,f-1.65,5,['#83c79b',trim,'#e88951']);
  }else if(id==='fetchd'){
    part(0,4.88,-.2,w,2.14,d-.4,wall);
    for(let i=0;i<3;i++)part(-w*.29+i*w*.28,4.04+i*.24,f+.14,w*.34,.25,1.37,trim,false,0,.15);
    for(let r=0;r<3;r++)for(let c=0;c<5;c++){
      part(left+c*.69-1.4,.78+r*.72,f-1.43,.63,.66,.59,r%2?trim:'#846186');
      part(left+c*.69-1.23,.78+r*.72,f-1.12,.06,.12,.03,light,true);
    }
    counter(right,f-1.7);part(right-2.38,.67,f-1.7,1.4,.6,1.72,'#b68a62',false,0,-.21);
  }else if(id==='casino'){
    part(0,5.3,-.4,w*.91,3.2,d*.87,wall);
    for(let i=0;i<4;i++){part(0,4.12+i*.36,f-.12,w-i*.68,.21,1.62-i*.27,i%2?trim:wall);}
    band(0,5.38,f-.9,2.52,.33,trim);band(0,5.38,f-.88,2.24,.28,light);
    for(let i=0;i<4;i++){
      const x=left-1.26+i*.96;
      part(x,1.27,f-1.47,.86,1.9,.86,wall);part(x,1.72,f-1,.69,.71,.07,i%2?'#efbc68':'#da8caa',true);
      part(x,1.73,f-.951,.51,.22,.04,'#ffe4ac',true);part(x,1.08,f-.92,.89,.13,.41,trim);
    }
    booths(right,f-1.77);
  }else if(id==='emboars-head'){
    part(0,5.46,-.1,w,3.56,d,wall);
    for(let row=0;row<7;row++)for(let col=0;col<14;col++)
      part((col-6.5)*w/14+(row%2)*.29,4.06+row*.46,f-.04,w/14-.065,.38,.14,row%3?'#66413e':'#79504a');
    part(0,3.7,f+.18,w*.46,.53,1.7,trim);
    const glass=new T.Mesh(new T.BoxGeometry(3.5,1.5,1.1),new T.MeshBasicMaterial({color:'#ffcfa6',transparent:true,opacity:.075,depthWrite:false}));
    glass.position.set(right,1.75,f-1.48);local.add(glass);
    for(let i=0;i<4;i++){
      const x=right-1.1+i*.7;
      cylinder(x,1.62,f-1.39,.23,.28,.16,'#a25349');cylinder(x,1.77,f-1.39,.20,.035,.14,'#d38b75');
    }
    booths(left,f-1.85);counter(.34,f-2.42,1.62);shelves(right,f-1.6,4,['#a64f4a','#df9080']);
  }else if(id==='hydrapplebees'){
    cylinder(left,4.05,.32,2.73,.96,d*.51,wall);
    part(w*.15,4.58,-.68,w*.70,1.58,d*.82,wall);
    for(let i=0;i<11;i++)part((i-5)*w/11,3.92,f+.18,w/11+.02,.21,1.68,i%2?trim:'#cfb991');
    cylinder(0,4.25,f-.26,1.6,.38,1.1,'#a34b43');part(.12,4.64,f-.20,.23,.69,.21,trim,false,0,-.26);
    booths(left,f-1.67);counter(right,f-2.02,3.78);
  }else{
    for(let i=0;i<3;i++){
      cylinder(0,3.98+i*.42,-.36,w*.505,.34,d*.515,i%2?trim:wall,36);
    }
    part(0,5.36,-.2,w*.43,2.32,d*.72,wall);
    booths(left,f-1.77);counter(right,f-1.73,3.5);
    for(let i=0;i<8;i++)part(right-1.24+i*.33,1.5,f-1.73,.12,.06,.77,i%2?'#5d4945':'#ed8758',i%2===0);
  }
  // Use a warm edge and an oblique glass highlight, keeping the merchandise visible.
  for(const side of [-1,1]){
    part(side*w*.28,3.28,f-.12,w*.34,.043,.13,'#ffe3b6',true);
    part(side*w*.28,.44,f-.08,w*.34,.055,.11,trim);
  }
  for(const prop of outposts.filter(p=>p.lot===id)){
    const {x,z,kind}=prop;
    if(kind==='dining'||kind==='lounge'){
      cylinder(x,.86,z,.68,.10,.64,'#c7a88a');part(x,.43,z,.12,.80,.12,trim);
      for(const side of [-1,1]){
        part(x+side*.98,.45,z,.62,.18,.68,wall);part(x+side*1.21,.81,z,.11,.70,.73,trim);
        for(const off of [-1,1])part(x+side*.98,.20,z+off*.22,.48,.40,.07,trim);
      }
      cylinder(x,.99,z,.10,.16,.10,'#e8c283');
    }else if(kind==='charger'){
      part(x,1.0,z,.75,2,.56,wall);part(x,1.52,z+.3,.51,.59,.06,'#96dae5',true);
      part(x+.7,.22,z,.83,.18,1.64,trim);part(x+.78,.78,z-.4,.11,1.15,.15,trim);
    }else if(kind==='chute'){
      part(x,.85,z,2,1.32,1.14,wall);part(x,1.51,z+.26,1.57,.12,.8,trim);
      part(x+.71,1.92,z-.12,.58,.65,.48,'#b98d65');
    }else{
      part(x,.75,z,.69,1.45,.13,trim);part(x,.15,z,.74,.12,.5,wall);
      sign(x,.87,z+.071,.61,1.02,paint((ctx,a,b)=>{
        ctx.fillStyle='#2b2427';ctx.fillRect(0,0,a,b);ctx.fillStyle='#e5c198';ctx.font='bold 38px HubDisplay';ctx.fillText('MENU',9,44);
        for(let j=0;j<6;j++){ctx.fillRect(10,62+j*15,58+j%2*18,3);ctx.fillRect(90,62+j*15,16,3);}
      },120,176));
    }
  }
  if(logo){
    const ratio=logo.image.width/logo.image.height,sh=Math.min(3.28,lot.w*.44/ratio),sw=ratio*sh;
    const y=4.32+sh*.5;
    part(0,y,f-.1,sw+.23,sh+.22,.31,'#26232c');sign(0,y,f+.067,sw,sh,logo);
    for(const x of [-sw*.38,sw*.38])part(x,4.35,f-.42,.15,2.5,.37,trim);
  }else{
    const face=f+1.04;
    part(0,4.92,face-.11,w*.76,1.62,.22,'#6e4c42');
    sign(0,4.94,face+.01,w*.75,1.48,placard('The Dividend Club','Casino / Neon Promenade',light));
    for(const side of [-1,1])for(let n=0;n<16;n++)part((n-7.5)*w*.047,4.92+side*.83,face,.11,.08,.08,'#ffe5ad',true);
  }
  label(labels[id],right,2.65,-f+.32,4.2);
}


export function addCity({group,box,print,paint,placard}){
  box(0,-4.6,-6,510,5.6,450,'#45404b');
  const road='#383944', curb='#837477',stripe='#c7a87b';
  // Leave the canal bed open. The original detailed pavers overlay these five city blocks.
  for(const [x0,x1,z0,z1] of [[-bounds.x,bounds.x,bounds.north,15],[-113,-22,15,25],[22,113,15,25],[-113,113,25,68]]){
    box((x0+x1)/2,-.29,(z0+z1)/2,x1-x0,.52,z1-z0,'#514852');
  }
  const pavers=paint((ctx,w,h)=>{
    ctx.fillStyle='#72696c';ctx.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=32)for(let x=-32;x<w;x+=64){
      ctx.fillStyle=['#7c7074','#807579','#796f75','#82767a'][(2+x/32+y/32)%4];
      ctx.fillRect(x+(y%64?32:0)+1,y+1,62,30);
    }
  },256,256);
  pavers.wrapS=pavers.wrapT=T.RepeatWrapping;
  for(const [x0,x1,z0,z1] of [[-bounds.x,bounds.x,bounds.north,15],[-113,-22,15,25],[22,113,15,25],[-113,113,25,68]]){
    const geo=new T.PlaneGeometry(x1-x0,z1-z0),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(x1-x0)/9,uv.getY(i)*(z1-z0)/9);
    const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map:pavers,roughness:.92,color:'#c4b8bd'}));
    mesh.rotation.x=-Math.PI/2;mesh.position.set((x0+x1)/2,-.023,(z0+z1)/2);group.add(mesh);
  }
  function lane(ax,az,bx,bz,width=6){
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),a=Math.atan2(dx,dz);
    box((ax+bx)/2,-.014,(az+bz)/2,width,.014,len,road,a);
    for(const side of [-1,1]){
      box((ax+bx)/2+side*width*.49*Math.cos(a),-.006,(az+bz)/2-side*width*.49*Math.sin(a),.12,.014,len,curb,a);
    }
    for(let i=2;i<len-1;i+=5)box(ax+dx*i/len,.003,az+dz*i/len,.075,.01,1.75,stripe,a);
  }
  const ring=[[-104,-38],[-71,-34],[-35,-35],[6,-36],[42,-37],[77,-31],[105,-34],[105,0],[99,40],[83,58],[52,45],[24,38],[-18,37],[-52,47],[-87,58],[-103,36],[-104,-38]];
  for(let i=1;i<ring.length;i++)lane(...ring[i-1],...ring[i]);
  for(const points of [
    [[-24,4],[-47,-17],[-71,-34]],[[22,6],[45,16],[67,30],[83,58]],
    [[-24,13],[-46,22],[-63,40],[-87,58]],[[17,-12],[31,-13],[47,-17],[77,-31]],
    [[-102,4],[-65,4],[-32,4],[-24,4]],[[27,5],[62,4],[104,1]],
    [[3,-14],[6,-36],[11,-58]],[[24,13],[27,31],[24,38]]
  ])for(let i=1;i<points.length;i++)lane(...points[i-1],...points[i],5.4);
  for(const lot of lots.filter(l=>l.parcel && Math.abs(l.x)>27 || l.id==='casino')){
    const end=fromLot(lot,0,lot.d/2+6.6);
    box(end.x,-.013,end.z,lot.w+3,.02,7.4,'#796265',lot.angle);
    for(let i=-2;i<=2;i++){
      const p=fromLot(lot,i*.7,lot.d/2+10.8);
      box(p.x,-.003,p.z,.36,.013,1.75,'#c1b3a4',lot.angle);
    }
  }
  for(const [i,[x,z]] of streetTrees.entries()){
    box(x,.26,z,1.88,.52,1.6,'#55505b');box(x,.55,z,1.77,.08,1.49,'#938078');
    box(x,1.56,z,.23,2.04,.23,'#665451');
    for(let k=0;k<3;k++){
      const tier=2.4+k*.61;
      box(x+Math.sin(i+k)*.15,tier,z,2.57-k*.47,.85,2.28-k*.40,['#526956','#627961','#716d61'][(i+k)%3],i*.34+k*.33);
    }
  }
  for(const [i,b] of infill.entries()){
    const {x,z,w,d,h}=b;
    box(x,h/2,z,w,h,d,['#59535e','#515565','#685452'][i%3]);
    box(x,h+.24,z,w*.82,.48,d*.87,'#393945');box(x+w*.18,h+.7,z,w*.24,.75,d*.26,'#55535c');
    for(const side of [-1,1])for(let row=1;row<h/1.75;row++){
      box(x+side*(w/2+.025),row*1.64,z,.08,.69,d*.88,'#3e3c49');
      for(let c=-2;c<=2;c++)if((i+row+c)%4!==0)box(x+side*(w/2+.076),row*1.64,z+c*d*.155,.035,.52,d*.10,'#ac8e7d',true);
    }
    for(let side of [-1,1])for(let row=1;row<h/1.75;row++){
      box(x,row*1.64,z+side*(d/2+.02),w*.91,.66,.09,'#353747');
      for(let c=1;c<8;c++)if((row*c+i)%4!==0)box(x+(c-4)*w*.12,row*1.64,z+side*(d/2+.08),w*.082,.49,.04,['#b5a1a0','#deaf83','#a38786'][(row+c)%3],true);
    }
  }
  for(const [i,[x,z]] of squares.entries()){
    box(x,.31,z,5.8,.6,3.2,'#554a52');box(x,.66,z,5.44,.12,2.9,'#766555');
    for(let j=-2;j<=2;j++){
      box(x+j*.94,.99,z,.87,.7,1.28,j%2?'#64745a':'#536a55');
    }
    box(x,.64,z+1.43,5.55,.12,.58,'#c19573');
    box(x,1.88,z-.66,.16,3.5,.19,'#393740');
    box(x,3.53,z-.67,5.36,1.45,.17,'#514656');
    print(x,3.53,z-.57,5.22,1.36,0,placard(['Freight Street','Crown Avenue','Ditto Terrace','Neon Promenade'][i],x<0?'Exchange Plaza →':'← Exchange Plaza',stripe));
  }
  // Borough skylines wrap behind the outer circuit, giving even the far storefronts a backdrop.
  const windows=paint((ctx,w,h)=>{
    ctx.fillStyle='#343443';ctx.fillRect(0,0,w,h);
    for(let i=0;i<9;i++)for(let j=0;j<18;j++){
      ctx.fillStyle=['#857777','#494952','#bc977e','#57565f','#776a6b'][(i*13+j*7+i*j)%5];
      ctx.fillRect(i*w/9+3,j*h/18+3,w/9-6,h/18-5);
    }
  },180,360);
  for(let i=0;i<24;i++)for(const side of [-1,1]){
    const x=-126+i*11,z=side*(78+(i*7)%20),h=9+(i*11)%31,w=6+(i%4);
    box(x,h/2-.8,z,w,h,6,'#514b5a');box(x,h-.56,z,w+.3,.46,6.3,'#393845');
    print(x,h*.49-.7,z-side*3.01,w-.24,h-.25,side<0?0:Math.PI,windows);
  }
  const {x,z,end,crest,width,rise}=skyway;
  for(const [a,b] of [[-end,-crest],[-crest,crest],[crest,end]]){
    const ya=skyHeight(z+a),yb=skyHeight(z+b),length=Math.hypot(b-a,yb-ya);
    const tilt=Math.atan2(yb-ya,b-a);
    // Long axis is local X, rotated toward positive world Z.
    box(x,(ya+yb)/2-.13,z+(a+b)/2,length,.26,width,'#77656d',-Math.PI/2,false,tilt);
    for(const side of [-1,1]){
      box(x+side*(width/2-.08),(ya+yb)/2+1.05,z+(a+b)/2,length,.12,.13,'#d8af8b',-Math.PI/2,false,tilt);
      box(x+side*width/2,(ya+yb)/2-.18,z+(a+b)/2,length,.09,.09,'#df9bba',-Math.PI/2,true,tilt);
    }
  }
  for(let a=-end+1;a<end;a+=2)for(const side of [-1,1])box(x+side*(width/2-.08),skyHeight(z+a)+.5,z+a,.08,1.08,.10,'#7d6873');
  for(const a of [-11,11])box(x,rise/2,z+a,1.3,rise,1.4,'#575361');
}

// Service attendants follow short work routes, visually separate from the customized GM.
export function animateCity(group){
  const cube=new T.BoxGeometry(), mat=new T.MeshStandardMaterial({roughness:.67});
  const scenes=[
    [13,6,.85,0,'#d99574','cup'],[15.9,6.75,0,0,'#aa768b','cup'],
    [-23,-2,0,1.05,'#b48359','parcel'],[-18.4,-3,1.35,0,'#b48359','parcel'],
    [-10.7,-1,0,.35,'#9b799a','bag'],[62,-6.7,.72,0,'#bb9e79','bag'],
    [67,-6.5,0,.4,'#aa839e','cup'],[-91,-40,1.6,0,'#9874a2','parcel'],
    [56,39,.68,.15,'#b77e6f','cup'],[-55,39,1.3,0,'#84a88e','bag']
  ];
  const pieces=[],pose=new T.Object3D();
  function part(x,y,z,w,h,d,color){pieces.push({x,y,z,w,h,d,color});}
  const positions=scenes.map(([x,z])=>({x,y:0,z}));
  const offsets=scenes.map(([x,z,dx,dz,color,task])=>{
    const start=pieces.length;
    part(0,.34,0,.56,.25,.45,'#383541');part(0,.85,0,.57,.76,.43,color);
    part(0,1.47,0,.49,.41,.43,'#53525e');part(0,1.50,.226,.31,.09,.025,'#d8e6d9');
    for(const side of [-1,1])part(side*.34,.86,.10,.15,.47,.19,color);
    if(task==='cup')part(.31,.85,.26,.14,.23,.14,'#f3cda3');
    else part(0,.85,.34,task==='bag'?.52:.65,.4,.32,task==='bag'?'#67516f':'#bc936f');
    return [start,pieces.length];
  });
  const actors=new T.InstancedMesh(cube,mat,pieces.length);actors.frustumCulled=false;group.add(actors);
  const train=new T.Group();group.add(train);
  const trainMat=new Map();
  function carriage(x,y,z,w,h,d,color){
    if(!trainMat.has(color))trainMat.set(color,new T.MeshStandardMaterial({color,roughness:.55}));
    const m=new T.Mesh(cube,trainMat.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);train.add(m);
  }
  for(let i=-1;i<=1;i++){carriage(i*3.42,6.72,-18,3.28,1.2,1.38,'#705259');carriage(i*3.42,6.83,-17.30,3.1,.48,.05,'#efbd83');}
  let initialized=false;
  return function update(t,quiet,pos){

    scenes.forEach(([x,z,dx,dz],i)=>{
      const far=Math.hypot(pos.x-x,pos.z-z)>43;
      if(far && initialized)return;
      const offset=quiet?0:Math.sin(t*.56+i),a=Math.atan2(dx,dz)+(quiet?0:.17*Math.sin(t*.8+i));
      const px=x+dx*offset,pz=z+dz*offset;
      positions[i].x=px;positions[i].z=pz;
      for(let j=offsets[i][0];j<offsets[i][1];j++){
        const p=pieces[j];pose.position.set(px+p.x*Math.cos(a)+p.z*Math.sin(a),p.y,pz+p.z*Math.cos(a)-p.x*Math.sin(a));
        pose.rotation.set(0,a,0);pose.scale.set(p.w,p.h,p.d);pose.updateMatrix();
        actors.setMatrixAt(j,pose.matrix);if(!initialized)actors.setColorAt(j,new T.Color(p.color));
      }
    });
    actors.instanceMatrix.needsUpdate=true;train.position.x=quiet?-15:Math.sin(t*.105)*24;initialized=true;
    return positions;
  };
}
