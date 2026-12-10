// Turntable with a matte deck, a folded metal fascia and soft floor contact.
// Studio reflections and light bleed are painted once. Three draw calls total.
export function makePodium(T) {
  const group = new T.Group(), tau = Math.PI * 2;
  group.name = 'Prospera / turntable';
  function skin(geometry, width, height, paint, transparent = false) {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    paint(c.getContext('2d'));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const material = new T.MeshBasicMaterial({
      map, toneMapped:false, fog:false, transparent, depthWrite:!transparent
    });
    const mesh = new T.Mesh(geometry, material);
    group.add(mesh);
    return mesh;
  }
  function tint(g, colors) {
    for (const [t, color] of colors) g.addColorStop(t, color);
    return g;
  }
  const n = 160, radius = 1.48;
  const deck = skin(new T.CircleGeometry(radius,n), 1024,1024, c => {
    c.translate(512,512);
    c.fillStyle = tint(c.createLinearGradient(-180,-490,150,500),[
      [0,'#594566'],[.13,'#423454'],[.45,'#29263d'],[.77,'#3a354d'],[1,'#1c1c2e']
    ]);
    c.fillRect(-512,-512,1024,1024);
    function orbit(r, color, w, a=0, b=tau) {
      c.beginPath(); c.arc(0,0,r,a,b);
      c.strokeStyle=color; c.lineWidth=w; c.stroke();
    }
    // Brushed satin centre, cut index marks on the outer ring.
    for(let i=1;i<440;i+=2) orbit(i,'rgba(208,210,254,.028)',1);
    orbit(369,'#171423',3); orbit(372,'#68607d',1.5);
    orbit(393,'#292335',37);
    orbit(412,'#716587',1.5); orbit(434,'#151324',5);
    for(let i=0;i<96;i++){
      const major = i%8===0, mid = i%4===0;
      c.fillStyle = major ? '#f4c7fc' : mid ? '#ad84b6' : '#736083';
      c.fillRect(-1.5,379,major?6:3,major?23:mid?16:9);
      c.rotate(tau/96);
    }
    orbit(459,'#0f0c1b',36);
    for (const [w,a] of [[140,.07],[78,.1],[44,.24],[24,.44],[16,.9]]) {
      orbit(459,'rgba(255,15,146,'+a+')',w);
    }
    orbit(459,'#ff9fda',8); orbit(460,'#fff4fe',3);
    orbit(490,'#9c759f',2);
    for(let i=0;i<12;i++){
      c.rotate(tau/12);
      c.fillStyle='#171529'; c.fillRect(-2,479,4,35);
      c.fillStyle='#d99fcd'; c.fillRect(2,479,1,35);
    }
    orbit(510,'#9584ab',3);
  });
  deck.rotation.x = -Math.PI/2;
  // Radius, height, row of wrap texture. Duplicated seam points keep UVs continuous.
  const rim = [
    [radius,0,0],[1.552,-.012,8],[1.58,-.038,16],[1.58,-.056,21],
    [1.551,-.064,23],[1.551,-.105,37],[1.59,-.11,39],
    [1.62,-.141,48],[1.62,-.232,79],[1.586,-.258,89],
    [1.525,-.262,94],[1.525,-.299,107],[1.552,-.311,113],[1.552,-.34,128]
  ];
  const pos=[], uv=[], indices=[];
  rim.forEach(([r,y,row],j)=>{
    for(let i=0;i<=n;i++){
      const u=i/n, angle=(u-.5)*tau, k=pos.length/3;
      pos.push(r*Math.sin(angle),y,r*Math.cos(angle));
      uv.push(u,1-row/128);
      if(j && i) indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  skin(geometry,2048,128,c=>{
    c.fillStyle=tint(c.createLinearGradient(0,0,0,128),[
      [0,'#63536b'],[.06,'#43394d'],[.067,'#c9a4bf'],[.12,'#3e2e47'],
      [.16,'#240f24'],[.23,'#7d184e'],[.292,'#331532'],[.307,'#98507b'],
      [.38,'#3f3047'],[.39,'#211f30'],[.61,'#151323'],[.62,'#393444'],
      [.7,'#100f18'],[.81,'#090812'],[.88,'#42314a'],[1,'#100c1c']
    ]);
    c.fillRect(0,0,2048,128);
    const light = tint(c.createLinearGradient(0,0,2048,0),[
      [0,'#00000000'],[.245,'#ff528978'],[.315,'#ff844429'],[.38,'#ffdbc229'],
      [.46,'#00000000'],[.57,'#00000000'],[.655,'#5679fe42'],[.75,'#b967ff88'],[1,'#00000000']
    ]);
    c.fillStyle=light; c.fillRect(0,0,2048,90);
    c.shadowBlur=13; c.shadowColor='#ff339f'; c.fillStyle='#ff168d';
    c.fillRect(0,24,2048,11); c.fillStyle='#ffd2ef';c.fillRect(0,26,2048,5);
    c.shadowBlur=0;
    for(let i=0;i<2048;i+=128){
      const x=i+64;
      c.fillStyle='#0d0e19'; c.fillRect(x-2,38,4,51);
      c.fillStyle='#84718b'; c.fillRect(x+2,40,1,46);
      for(const k of [-12,12]){
        c.fillStyle='#070814'; c.fillRect(x+k-3,54,6,9);
        c.fillStyle='#605878'; c.fillRect(x+k-3,63,6,2);
      }
    }
    c.fillStyle='#080612'; c.fillRect(975,48,98,31);
    c.shadowColor='#ff168c'; c.shadowBlur=9; c.fillStyle='#ff48ad';
    c.transform(1,0,-.55,1,.55*64,0);
    for(const x of [1006,1024,1042]) c.fillRect(x-6,53,12,21);
  });
  const floor = skin(new T.PlaneGeometry(5,5),256,256,c=>{
    c.fillStyle=tint(c.createRadialGradient(128,128,0,128,128,128),[
      [0,'#060417ee'],[.57,'#060415ee'],[.63,'#070516dd'],[.69,'#160b2499'],
      [.76,'#78105536'],[.84,'#ec2c8715'],[1,'#e1038a00']
    ]);
    c.fillRect(0,0,256,256);
  },true);
  floor.rotation.x=-Math.PI/2;
  floor.position.y=-.34;
  floor.renderOrder=-5;
  return group;
}
