import { bounds, bridge, canalSpur, courtClock, groundHeight, signposts } from './plaza.js';

export function buildStreets({ box, print, paint }) {
  const { quay, z: center, crest, end, width, rise } = bridge;
  const stone = ['#343542','#393944','#353843','#3b3a46'];
  const clay = ['#64434a','#5c4049','#694c50','#5b424b'];
  const iron = '#34333d', brass = '#d5ac72', amber = '#ffb769';
  // The paving stops at the retaining wall. The canal and its reflections sit below grade.
  function pavement(x0,x1,z0,z1) {
    box((x0+x1)/2,-.32,(z0+z1)/2,x1-x0,.57,z1-z0,'#272833');
    for (let z=z0,row=0; z<z1; z+=1.62,row++) {
      for (let left=x0-(row%2)*.91,col=0;left<x1;left+=1.82,col++) {
        const x=Math.max(left,x0), right=Math.min(left+1.82,x1), far=Math.min(z+1.62,z1);
        const palette=(x>9 && z>5) || (x<-12 && z>5) ? clay : stone;
        box((x+right)/2,-.042,(z+far)/2,right-x-.024,.074,far-z-.021,palette[(row*7+col*3)%4]);
      }
    }
  }
  pavement(-27,27,-14.5,quay);
  pavement(-27,-end,quay,25);
  pavement(end,27,quay,25);
  box(0,-1.05,(25+quay)/2,end*2,.15,25-quay,'#275164');
  for(let i=0;i<76;i++) {
    const x=-end+.7+(i*7.73)%(end*2-1.4), z=quay+.4+(i*1.73)%(25-quay-.8);
    box(x,-.964,z,.35+(i%4)*.38,.012,.035,['#466574','#566477','#836d76'][i%3]);
  }

  for(const x of [-bounds.x,bounds.x]) {
    box(x,.36,(bounds.south+bounds.north)/2,.30,.72,bounds.south-bounds.north,iron);
    box(x,.74,(bounds.south+bounds.north)/2,.16,.055,bounds.south-bounds.north,brass);
  }
  for(const z of [bounds.north,bounds.south]){
    box(0,.38,z,bounds.x*2,.76,.22,iron);box(0,.79,z,bounds.x*2,.055,.12,brass);
  }
  box(0,-.5,quay,end*2,1.9,.30,iron);
  box(0,.49,quay,end*2,.12,.42,'#85706a');
  for(let x=-end;x<=end;x+=2)box(x,.74,quay,.085,.55,.09,brass);
  box(0,1.02,quay,end*2,.075,.095,brass);
  for(const x of [-end,end]){
    for(const [start,stop] of [[quay,center-width/2],[center+width/2,25]]) {
      box(x,-.25,(start+stop)/2,.27,1.46,stop-start,iron);
      box(x,.51,(start+stop)/2,.36,.08,stop-start,brass);
    }
  }
  // Continuous inclined slabs and handrails use exactly the same grade as the player's feet.
  const segments=[[-end,0,-crest,rise],[-crest,rise,crest,rise],[crest,rise,end,0]];
  for(const [x1,y1,x2,y2] of segments) {
    const angle=Math.atan2(y2-y1,x2-x1), length=Math.hypot(x2-x1,y2-y1);
    const x=(x1+x2)/2,y=(y1+y2)/2;
    box(x,y-.14,center,length+.015,.27,width,'#65535a',0,false,angle);
    for(const side of [-1,1]) {
      const z=center+side*(width/2-.08);
      box(x,y-.36,z,length,.42,.22,iron,0,false,angle);
      box(x,y-.24,z+side*.12,length,.045,.04,'#ff9d70',0,true,angle);
      const ranges=side===1 && x1===-crest?[[x1,-canalSpur.width/2],[canalSpur.width/2,x2]]:[[x1,x2]];
      for(const [lo,hi] of ranges){
        const span=ranges.length===1?length:hi-lo;
        box((lo+hi)/2,y+1.04,z,span,.10,.13,brass,0,false,angle);
        box((lo+hi)/2,y+.54,z,span,.06,.07,'#6f6670',0,false,angle);
      }
    }
  }
  for(let x=-end;x<=end;x+=1) {
    const y=groundHeight(x,center);
    box(x,y+.008,center,.028,.012,width-.3,'#232837');
    if(x%2===0)for(const side of [-1,1])if(side<0 || Math.abs(x)>=canalSpur.width/2)box(x,y+.49,center+side*(width/2-.08),.085,1.04,.1,iron);
    if(x%6===0 && Math.abs(x)<=crest)box(x,(rise-1.05)/2,center,.46,rise+1.05,width-.45,iron);
  }

  const junction=center+width/2;
  for(const [lo,hi] of [[junction,canalSpur.crest],[canalSpur.crest,canalSpur.end]]){
    const y1=groundHeight(0,lo),y2=groundHeight(0,hi),len=Math.hypot(hi-lo,y2-y1),roll=Math.atan2(y2-y1,hi-lo);
    box(0,(y1+y2)/2-.14,(lo+hi)/2,len+.025,.27,canalSpur.width,'#705e63',-Math.PI/2,false,roll);
    for(const side of [-1,1]){
      const x=side*(canalSpur.width/2-.08);
      box(x,(y1+y2)/2+1.03,(lo+hi)/2,len,.09,.12,brass,-Math.PI/2,false,roll);
      box(x,(y1+y2)/2+.48,(lo+hi)/2,len,.07,.08,iron,-Math.PI/2,false,roll);
    }
  }
  for(let z=junction+.2;z<canalSpur.end;z+=.65){
    const y=groundHeight(0,z);
    box(0,y+.01,z,canalSpur.width-.25,.018,.035,'#3f3842');
    box(0,y*.48-.12,z,canalSpur.width-.18,Math.max(.2,y+.14),.69,'#685960');
  }
  for(let z=junction;z<canalSpur.end;z+=1.7)for(const side of [-1,1]){
    box(side*(canalSpur.width/2-.08),groundHeight(0,z)+.48,z,.075,1.05,.075,iron);
  }
  // A compass rose and cast clock distinguish the foundry court from the main plaza.
  const {x:cx,z:cz}=courtClock;
  for(let i=0;i<36;i++){
    const a=i*Math.PI/18;
    box(cx+3.38*Math.sin(a),.014,cz+3.38*Math.cos(a),.44,.017,.065,i%3?brass:amber,a);
  }
  box(cx,.16,cz,1.65,.32,1.65,'#52444a');
  box(cx,2.1,cz,.52,3.7,.52,'#493b44');
  for(const s of [-1,1])box(cx+s*.3,2.04,cz,.07,3.3,.55,brass);
  const dial=paint((ctx,w,h)=>{
    const r=w/2;ctx.translate(r,r);ctx.fillStyle='#221e26';ctx.fillRect(-r,-r,w,h);
    ctx.strokeStyle='#edc38a';ctx.lineWidth=9;ctx.beginPath();ctx.arc(0,0,r-12,0,2*Math.PI);ctx.stroke();
    for(let i=0;i<12;i++){ctx.fillStyle='#efb979';ctx.fillRect(-4,-r+25,8,17);ctx.rotate(Math.PI/6);}
    ctx.strokeStyle='#ffe6bd';ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(-43,-34);ctx.lineTo(0,0);ctx.lineTo(42,-62);ctx.stroke();
  },256,256);
  box(cx,4.48,cz,1.65,1.65,.56,iron);
  print(cx,4.48,cz+.29,1.55,1.55,0,dial);
  print(cx,4.48,cz-.29,1.55,1.55,Math.PI,dial);
  box(cx,5.38,cz,1.9,.15,.8,brass);

  function directions(lines) {
    return paint((ctx,w,h)=>{
      ctx.fillStyle='#242631';ctx.fillRect(0,0,w,h);ctx.fillStyle='#77bfbf';ctx.fillRect(0,0,12,h);
      ctx.font='bold 66px HubDisplay, sans-serif';ctx.fillStyle='#ffe5bc';
      lines.forEach((line,i)=>ctx.fillText(line,27,78+i*79,w-48));
    },600,184);
  }
  for(const [i,[x,z]] of signposts.entries()) {
    box(x,1.45,z,.15,2.90,.15,iron);box(x,3.35,z,2.95,1,.13,'#66525a');
    const labels=i ? ['← EXCHANGE PLAZA','CANAL WALK →']:['← FOUNDRY COURT','DITTO TERRACE →'];
    print(x,3.35,z+.074,2.84,.88,0,directions(labels));
    print(x,3.35,z-.074,2.84,.88,Math.PI,directions(i?['EXCHANGE PLAZA →','← CANAL WALK']:['FOUNDRY COURT →','← DITTO TERRACE']));
  }
  for(const x of [-5.6,5.6]){
    box(x,.007,0,.16,.014,20,'#211e29');
    for(let z=-9;z<10;z+=2)box(x,.018,z,.045,.012,1.42,amber,0,true);
  }
  for(let i=0;i<26;i++){
    const angle=i/26*Math.PI*2;
    box(Math.sin(angle)*3,.014,3+Math.cos(angle)*3,.55,.022,.06,i%3?'#b29380':'#f1b67b',angle);
  }
  for(const x of [-24,24]){
    for(let z=-6;z<15;z+=3)box(x,.012,z,.06,.018,1.3,'#c89768');
    for(let i=0;i<4;i++)box(x+(i-1.5)*.47,.013,14.5,.25,.018,1.3,'#cca88a');
  }
}
