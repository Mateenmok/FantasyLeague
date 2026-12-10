import * as T from '../studio/vendor/three.js';
import { outfits } from '../studio/appearance.js';

const black = '#191b22', graphite = '#31333c', silver = '#aaa6a4', warm = '#ffe5c2';
const [, , shell, sleeve, piping] = outfits.find(([id]) => id === 'the-north-fake');

// Tailored, lightly quilted shells. The two display jackets and the rail share these meshes.
function quilt(rings, sides) {
  const vertices=[], colors=[], indices=[];
  for(const [y,rx,rz,color] of rings){
    const dye=new T.Color(color);
    for(let j=0;j<sides;j++){
      const angle=j*2*Math.PI/sides, x=Math.sin(angle), z=Math.cos(angle);
      vertices.push(rx*Math.sign(x)*Math.pow(Math.abs(x),.73),y,rz*Math.sign(z)*Math.pow(Math.abs(z),.73));
      colors.push(dye.r,dye.g,dye.b);
    }
  }
  for(let row=0;row<rings.length-1;row++)for(let j=0;j<sides;j++){
    const a=row*sides+j,b=row*sides+(j+1)%sides;
    indices.push(a,b,b+sides,a,b+sides,a+sides);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

function merchandise(local, logo, mascot) {
  const body=quilt([
    [0,.02,.02,black],[.015,.34,.205,black],[.095,.35,.215,shell],
    [.13,.383,.25,'#423650'],[.30,.396,.266,shell],[.32,.37,.24,'#211e2d'],
    [.35,.40,.265,'#40364d'],[.54,.43,.278,shell],[.555,.406,.252,'#25202e'],
    [.59,.44,.276,'#493c55'],[.72,.452,.277,'#332c40'],[.775,.432,.249,'#1e2029'],
    [.88,.438,.24,'#2c2934'],[.96,.295,.193,'#292532'],[.99,.14,.14,black]
  ],20);
  const arm=quilt([
    [-.80,.09,.09,black],[-.76,.133,.138,black],[-.69,.142,.15,shell],
    [-.48,.15,.167,'#42364d'],[-.46,.138,.145,shell],[-.42,.163,.171,sleeve],
    [-.23,.177,.184,'#70409e'],[-.215,.156,.165,'#34263e'],[-.18,.184,.19,shell],
    [-.02,.177,.182,'#302d3a'],[.075,.105,.147,'#262630'],[.09,.02,.02,black]
  ],14);
  const collar=quilt([[0,.25,.18,black],[.045,.255,.202,'#44364f'],[.17,.22,.172,shell],[.19,.16,.12,'#15151c']],18);
  const hood=quilt([[.73,.025,.035,shell],[.76,.17,.095,shell],[.83,.267,.137,'#39303f'],
    [.92,.293,.15,'#3e324c'],[.98,.27,.129,shell],[1.02,.20,.09,'#241f2e'],[1.025,.04,.025,black]],16);
  const box=new T.BoxGeometry(), ball=new T.SphereGeometry(1,16,12), pole=new T.CylinderGeometry(1,1,1,12);
  const plane=new T.PlaneGeometry(1,1), backPrint=new T.PlaneGeometry(1,1,10,1);
  const printVertices=backPrint.attributes.position;
  for(let i=0;i<printVertices.count;i++)printVertices.setZ(i,.017-.135*printVertices.getX(i)**2);
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.93});
  const neutral=new T.MeshStandardMaterial({roughness:.77,metalness:.10});
  const ink=new T.MeshBasicMaterial({map:mascot,alphaTest:.35});
  const label=new T.MeshBasicMaterial({map:logo});
  const batches=new Map(), pose=new T.Object3D(), matrix=new T.Matrix4();
  function piece(parent,geometry,material,color,x,y,z,w=1,h=1,d=1,roll=0,yaw=0){
    let byMaterial=batches.get(geometry);
    if(!byMaterial)batches.set(geometry,byMaterial=new Map());
    if(!byMaterial.has(material))byMaterial.set(material,[]);
    pose.position.set(x,y,z);pose.rotation.set(0,yaw,roll,'YXZ');pose.scale.set(w,h,d);pose.updateMatrix();
    matrix.multiplyMatrices(parent,pose.matrix);
    byMaterial.get(material).push([matrix.clone(),color]);
  }
  function jacket(x,hem,z,scale,yaw,display,tint){
    const hanger=new T.Object3D();hanger.position.set(x,hem,z);hanger.rotation.y=yaw;
    hanger.scale.setScalar(scale);hanger.updateMatrix();
    const base=hanger.matrix;
    piece(base,body,fabric,tint,0,0,0);
    piece(base,collar,fabric,tint,0,.92,-.018);
    piece(base,hood,fabric,tint,0,0,-.193);
    for(const s of [-1,1]){
      piece(base,arm,fabric,tint,s*.394,.85,0,1,1,1,s*.20);
      piece(base,box,neutral,'#141620',s*.23,.24,.247,.215,.028,.024,s*.57);
      piece(base,box,neutral,'#6d606e',s*.080,.84,.231,.014,.185,.014,s*.10);
      piece(base,box,neutral,'#b29f9d',s*.090,.747,.236,.018,.044,.018);
      piece(base,box,neutral,piping,s*.458,.47,.158,.088,.010,.014,-s*.10);
      if(display)piece(base,ball,neutral,'#a2948b',s*.55,.012,.01,.085,.115,.082);
    }
    for(const [y,z,height] of [[.26,.273,.36],[.605,.285,.33],[.845,.257,.15]]){
      piece(base,box,neutral,'#181820',0,y,z,.036,height,.021);
      piece(base,box,neutral,'#b3a9b7',0,y,z+.011,.009,height,.005);
    }
    piece(base,box,neutral,'#9878a9',.008,.79,.277,.035,.082,.025,-.12);
    piece(base,plane,label,'#ffffff',-.19,.70,.281,.157,.118,1);
    piece(base,backPrint,ink,'#ffffff',0,.47,-.273,.515,.558,1,0,Math.PI);
    if(display){
      piece(base,pole,neutral,'#aca299',0,1.11,0,.10,.29,.10);
      piece(base,ball,neutral,'#b9afa5',0,1.34,0,.178,.235,.155);
      for(const s of [-1,1]){
        piece(base,pole,neutral,'#373942',s*.151,-.265,-.012,.138,.54,.154,-s*.035);
        piece(base,pole,neutral,'#2f3038',s*.17,-.643,0,.111,.39,.123,-s*.043);
        piece(base,pole,neutral,'#474651',s*.17,-.817,0,.115,.064,.125);
        piece(base,ball,neutral,'#252831',s*.184,-.903,.052,.140,.112,.214);
        piece(base,box,neutral,'#5b565d',s*.184,-.985,.066,.241,.055,.340);
        for(let k=0;k<3;k++)piece(base,box,neutral,'#78717b',s*.184,-.836-k*.012,.092+k*.031,.125,.011,.014);
      }
    }else{
      piece(base,pole,neutral,silver,0,1.12,0,.018,.26,.018);
    }
  }
  // Both windows and the corner return have sightlines onto the front and back treatments.
  jacket(-2.86,1.304,1.06,.91,-.36,true,'#ffffff');
  jacket(-1.58,1.424,1.52,.93,Math.PI+.08,true,'#ffffff');
  for(let i=0;i<5;i++)jacket(1.63+i*.38,1.26,.62,.70,.96,false,['#ffffff','#b1a1bf','#b9c1cc'][i%3]);
  for(const [geometry,byMaterial] of batches)for(const [material,items] of byMaterial){
    const batch=new T.InstancedMesh(geometry,material,items.length);
    items.forEach(([transform,tint],i)=>{batch.setMatrixAt(i,transform);batch.setColorAt(i,new T.Color(tint));});
    batch.computeBoundingSphere();local.add(batch);
  }
}

export function northFake(lot,{local,part,panel,material,paint,logo}){
  const half=lot.w/2, front=lot.d/2;
  function extrusion(outline,depth,color,x,y,z,horizontal=false,lit=false){
    const geometry=new T.ExtrudeGeometry(outline,{depth,curveSegments:20,bevelEnabled:false});
    if(horizontal)geometry.rotateX(-Math.PI/2);
    const mesh=new T.Mesh(geometry,material(color,lit));mesh.position.set(x,y,z);local.add(mesh);
  }
  function pane(x,y,z,w,h,angle=0){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),glass);
    mesh.position.set(x,y,z);mesh.rotation.y=angle;local.add(mesh);
  }
  // Low-reflection glass keeps the garments legible from the elevated gameplay camera.
  const glass=new T.MeshBasicMaterial({color:'#b2b9c5',opacity:.035,transparent:true,depthWrite:false,side:T.DoubleSide});
  part(0,.105,0,lot.w,.21,lot.d,black);
  part(0,.22,0,lot.w-.09,.08,lot.d-.08,'#b3a49b');
  part(0,1.77,-front+.09,lot.w,3.16,.18,graphite);
  part(0,3.05,-.02,lot.w-.08,.14,lot.d-.07,'#665b59');
  for(const side of [-1,1]){
    part(side*(half-.08),1.65,-1.28,.16,3.12,2.24,graphite);
    for(let z=-2.20;z<-.1;z+=.42)part(side*(half-.018),1.66,z,.065,3.08,.038,'#191c23');
  }

  const backdrop=paint((ctx,w,h)=>{
    ctx.fillStyle='#34323b';ctx.fillRect(0,0,w,h);
    for(const x of [.16,.34,.83]){
      const light=ctx.createRadialGradient(x*w,.1*h,3,x*w,.36*h,.4*w);
      light.addColorStop(0,'#f0d7b4ba');light.addColorStop(.36,'#c2a98a92');light.addColorStop(1,'#88716500');
      ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
    }
    // Fine topographic lines etched into the stone, behind the collection.
    ctx.strokeStyle='#c8bda437';ctx.lineWidth=1.1;
    for(let row=0;row<24;row++){
      ctx.beginPath();
      for(let x=0;x<=w;x+=5){
        const y=h*(.54+row*.030)+18*Math.sin(x*.013+row*.075)+11*Math.sin(x*.032-row*.08)-48*Math.exp(-Math.pow((x-w*.34)/110,2));
        if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
  },1024,360);
  panel(0,1.65,-front+.20,lot.w-.25,2.81,backdrop);
  // Sample only the Zoroark quadrant of the original 1448 × 1086 artwork for fabric prints.
  const mascot=paint((ctx,w,h)=>{
    ctx.drawImage(logo.image,836,262,534,581,0,0,w,h);
    const pixels=ctx.getImageData(0,0,w,h);
    for(let i=0;i<pixels.data.length;i+=4){
      const white=Math.min(pixels.data[i],pixels.data[i+1],pixels.data[i+2]);
      pixels.data[i+3]=Math.min(255,(255-white)*8);
    }
    ctx.putImageData(pixels,0,0);
  },320,348);
  const mural=new T.Mesh(new T.PlaneGeometry(1.86,2.02),new T.MeshBasicMaterial({map:mascot,alphaTest:.35}));
  mural.position.set(-.20,1.82,-front+.226);local.add(mural);

  for(const x of [-half+.09,-.77,.77,half-.09]){
    part(x,1.70,front-.01,.15,3.0,.19,black);
    part(x+.049,1.70,front+.091,.022,2.92,.016,'#4b4b52');
  }
  for(const s of [-1,1]){
    const x=s*(half+.77)/2, width=half-.77;
    pane(x,1.73,front-.09,width-.13,2.78);
    part(x,.32,front-.012,width,.19,.23,black);
    part(x,2.98,front-.04,width,.14,.22,black);
    // Warm-white lighting is recessed behind the window frames.
    part(x,2.965,front-.37,width-.25,.045,.20,'#504a4b');
    part(x,2.937,front-.38,width-.37,.018,.145,warm,true);
    pane(s*(half-.045),1.66,1.10,2.40,2.64,s*Math.PI/2);
    part(s*(half-.06),.32,1.10,.20,.18,2.55,black);
    part(s*(half-.06),2.98,1.10,.21,.15,2.55,black);
    // Glazed pivot door at the existing interactive entrance.
    pane(s*.339,1.68,front-.22,.646,2.83);
    part(s*.34,3.055,front-.22,.69,.11,.13,black);
    part(s*.045,1.69,front-.20,.047,2.82,.095,black);
    part(s*.115,1.44,front-.13,.038,.52,.043,silver);
  }
  part(0,.248,front-.11,1.4,.035,.32,'#989593');
  const studioPlate=paint((ctx,w,h)=>{
    ctx.fillStyle='#202129';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#f0ece3';ctx.font='54px HubDisplay,sans-serif';ctx.textAlign='center';
    ctx.fillText('GM STUDIO',w/2,54);
  },360,68);
  part(0,2.92,front-.15,1.46,.29,.08,black);
  panel(0,2.92,front-.104,1.38,.26,studioPlate);
  // Individual podiums keep the rear graphic and front jacket visible past each other.
  const contact=paint((ctx,w,h)=>{
    for(const offset of [-.16,.16]){
      const g=ctx.createRadialGradient(w*(.5+offset),h*.55,0,w*(.5+offset),h*.55,w*.25);
      g.addColorStop(0,'#251f2ac2');g.addColorStop(.45,'#251f2a77');g.addColorStop(1,'#251f2a00');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }
  },128,128);
  const shoeShade=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
  const shoePlane=new T.PlaneGeometry(1.03,.74);
  for(const [x,z,width,rise] of [[-2.86,1.06,1.17,.095],[-1.58,1.52,1.21,.195]]){
    part(x,.265+rise/2,z,width,rise,.85,'#514b4c');
    part(x,.27+rise,z,width+.015,.035,.87,'#b4a798');
    const shade=new T.Mesh(shoePlane,shoeShade);shade.rotation.x=-Math.PI/2;
    shade.position.set(x,.290+rise,z);local.add(shade);
  }

  // Garment rail, folded knitwear and a staffed-size checkout tucked behind the right bay.
  for(const x of [1.45,3.36]){
    part(x,1.21,.62,.055,1.89,.055,'#777479');part(x,.31,.62,.23,.07,.47,black);
  }
  part(2.405,2.125,.62,1.98,.052,.052,'#b9aea0');
  part(1.12,.77,-1.35,1.74,1.01,.83,'#534a4c');
  for(let x=.32;x<1.98;x+=.10)part(x,.79,-.918,.029,.90,.025,'#76645f');
  part(1.12,1.30,-1.34,1.84,.09,.94,'#ae9b86');
  part(.78,1.45,-1.19,.10,.27,.10,black);
  part(.78,1.64,-1.20,.49,.30,.055,black);part(.78,1.64,-1.168,.418,.224,.012,'#838690');
  part(.70,1.68,-1.159,.16,.012,.005,'#d5ccc8');
  part(2.91,.66,1.57,1.29,.074,.69,'#887a73');
  for(const x of [2.36,3.47])part(x,.454,1.57,.066,.39,.60,black);
  for(const [x,z] of [[3.20,1.59],[2.64,1.57]]){
    for(let i=0;i<4;i++){
      const y=.739+i*.085, dx=i%2*.022;
      part(x+dx,y,z,.50,.077,.42,[shell,'#75617e','#49434e','#b1a59c'][i]);
      part(x+dx,y+.02,z+.212,.31,.012,.01,'#786d74');
    }
  }
  merchandise(local,logo,mascot);
  // One short-range unshadowed track light serves the two podiums. The rail uses baked light.
  const key=new T.SpotLight('#ffe4bc',13,3.9,1.04,.61,2);
  key.position.set(-2.30,2.97,2.17);key.target.position.set(-2.10,1.42,.98);
  local.add(key,key.target);
  for(const x of [-3.02,-2.23,-1.43]){
    part(x,2.87,1.90,.075,.22,.075,black);
    part(x,2.745,1.90,.18,.15,.21,'#35343c');
    part(x,2.664,1.90,.14,.012,.16,warm,true);
  }

  // Charcoal rainscreen. The parapet sweeps down in profile and exposes the three roof fins.
  const crown=new T.Shape();
  crown.moveTo(-half,3.08);crown.lineTo(half,3.08);crown.lineTo(half,3.60);
  crown.bezierCurveTo(2.70,4.88,1.37,5.35,-.66,5.35);crown.lineTo(-half,5.35);crown.closePath();
  extrusion(crown,lot.d-.12,'#292c33',0,0,-front);
  for(let x=-half+.30;x<1.45;x+=.60){
    const height=1.75-.16*Math.max(0,x);
    part(x,3.18+height/2,front-.10,.023,height,.025,'#1d2027');
  }
  for(let z=-front+.16;z<front;z+=.31){
    part(-half-.015,4.21,z,.053,2.12,.045,'#383a42');
  }
  // Each return projects a little farther towards the street. Their soffits sit above head height.
  for(let tier=0;tier<3;tier++){
    const start=-2.88+tier*.12, span=6.53-tier*.34, depth=1.54-tier*.28;
    const outline=new T.Shape();
    outline.moveTo(0,0);outline.lineTo(span,0);
    outline.absellipse(0,0,span,depth,0,-Math.PI/2,true,0);outline.closePath();
    const y=3.14+tier*.14;
    extrusion(outline,.13,tier===1?'#42404b':'#272930',start,y,front-.51,true);
    extrusion(outline,.018,tier===0?'#866898':'#53425f',start,y-.019,front-.51,true,true);
  }
  // Quarter-circle ribs on the right continue the canopy motif up through the roofline.
  part(1.24,5.18,front-.39,.13,.80,.23,black);
  for(let tier=0;tier<3;tier++){
    const rx=2.38-tier*.46,ry=2.20-tier*.39,stroke=.13;
    const section=new T.Shape();
    section.absellipse(0,0,rx,ry,0,Math.PI/2,false,0);
    section.absellipse(0,0,rx-stroke,ry-stroke,Math.PI/2,0,true,0);
    section.closePath();
    extrusion(section,.36,'#45424d',1.22,3.39,front-.28+tier*.09);
    // A recessed violet reveal separates the stacked, matte-metal bands at street level.
    const reveal=new T.Shape();
    reveal.absellipse(0,0,rx-.10,ry-.10,0,Math.PI/2,false,0);
    reveal.absellipse(0,0,rx-.122,ry-.122,Math.PI/2,0,true,0);
    reveal.closePath();extrusion(reveal,.018,'#865591',1.22,3.39,front+.079+tier*.09,false,true);
  }
  // Shape the enamel backing around the wordmark. UVs sample the original file without
  // stretching the lettering or the mascot. Coordinates are in the source print's pixels.
  const scale=.00264, centerX=720, centerY=550;
  const sx=x=>(x-centerX)*scale, sy=y=>(centerY-y)*scale;
  const outline=new T.Shape();
  outline.moveTo(sx(332),sy(250));outline.lineTo(sx(836),sy(250));
  outline.bezierCurveTo(sx(1153),sy(250),sx(1381),sy(519),sx(1381),sy(851));
  outline.lineTo(sx(152),sy(851));outline.lineTo(sx(152),sy(640));
  outline.lineTo(sx(64),sy(640));outline.lineTo(sx(64),sy(438));
  outline.lineTo(sx(332),sy(438));outline.closePath();
  const signX=-.60,signY=4.42,signZ=front+.19;
  for(const offset of [-1.13,1.13]){
    part(signX+offset,signY,signZ-.18,.11,.93,.32,'#6a6768');
  }
  extrusion(outline,.085,'#77767b',signX,signY,signZ-.085);
  const face=new T.ShapeGeometry(outline,28),uv=face.attributes.uv,points=face.attributes.position;
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,(points.getX(i)/scale+centerX)/logo.image.width,
      1-(centerY-points.getY(i)/scale)/logo.image.height);
  }
  const sign=new T.Mesh(face,new T.MeshBasicMaterial({map:logo}));
  sign.position.set(signX,signY,signZ+.002);local.add(sign);
}
