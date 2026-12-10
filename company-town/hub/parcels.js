// Parcel numbers belong to the city map. Account and wardrobe IDs belong to the league.
export const quarters = ['Ditto Terrace', 'Freight Street', 'Crown Avenue', 'Neon Promenade'];
function site(id,name,x,z,w,d,h,angle,neon,brand,art) {
  return {id,name,x,z,w,d,h,angle,neon,brand,art};
}
function future(x,z,angle) {
  return site(null,'Future corporation',x,z,16,10,3.4,angle,'#c4ae83');
}
export const parcels = [
  site('cafe','Dunkin’ Ditto’s',12.8,1.6,8.4,5.2,4.8,-.84,'#ff67ae','dunkin-dittos','DunkinDittos'),
  site('hydrapplebees','HydrApplebee’s',54,32,15,9,6,-.45,'#ee766a','hydrapplebees','Hydrapplebees'),
  site('emboars-head','Emboar’s Head',89,48,19,11,8,.20,'#e4af68','emboars-head','EmboarsHead'),
  future(36,53,-.30),
  site('depot','The Worm Depot',-20.8,-7.8,9.5,6.1,5.6,.10,'#ff9d46','the-worm-depot'),
  site('flysol','Flysol',-56,-31,14,9,10,.36,'#79dfed','flysol','Flysol'),
  site('fetchd','fetch’d',-93,-47,17,10,7,.40,'#ffb052','fetchd','Fetchd'),
  future(-34,-48,.15),
  site('studio','The North Fake',-12.9,1.5,7.6,4.8,5.6,1.04,'#cd7dff','the-north-fake','NorthFake'),
  site('slowlex','Slowlex',-55,31,16,11,13,.48,'#c9de85','slowlex','Slowlex'),
  site('duelingo','duelingo',-89,49,18,10,8,.21,'#b7ec72','duelingo','Duelingo'),
  future(-35,54,.25),
  site('typhlos','Typhlos',41,-26,16,9,8,-.42,'#ffc04d','typhlos','Typhlos'),
  site('ragebull','RageBull',72,-43,18,11,9,-.31,'#77affa','ragebull','RageBull'),
  site('salazzler','Salazzler',100,-19,19,9,6,-.51,'#ff739a','salazzler','Salazzler'),
  future(98,-55,-.15)
].map((lot,index)=>{
  const parcel='P'+String(index+1).padStart(2,'0');
  return {...lot,parcel,quarter:quarters[Math.floor(index/4)],reserved:!lot.id,id:lot.id||parcel};
});

export const venues=[
  site('central','Prospera Central',-8.6,-9.1,6.8,5,12,.22,'#eac277'),
  site('draft','Draft Exchange',0,-10.5,7.4,5,10,0,'#ff9654'),
  site('board','League Broadcast',8.7,-9,7.2,4.7,6.8,-.23,'#68e3df'),
  site('hq','Corporate HQ',-20,-31,13,8,9,.19,'#e1b783'),
  site('casino','The Dividend Club',65,-13,17,10,8,-.30,'#e9a166')
];

// Secondary addresses leave broad continuous avenues between the retail parcels.
export const infill=[
  [-57,-55,12,8,16],[-77,-55,10,8,9],[-84,-16,10,8,12],[-47,-9,13,7,8],
  [-70,14,10,7,11],[-71,59,10,8,18],[-17,45,9,7,10],[-98,25,10,7,8],
  [15,44,8,7,9],[68,59,10,7,13],[77,15,11,7,8],[101,8,8,6,12],
  [49,-48,9,8,13],[50,-6,7,6,8],[82,-61,8,6,16],[2,-46,10,7,15]
].map(([x,z,w,d,h])=>({x,z,w,d,h,angle:0}));
export const squares=[[-75,-33],[-68,41],[73,39],[84,-26]];
export const avenueLights=[[-41,-22],[-76,-23],[-84,-35],[-61,16],[-73,34],[-82,42],
  [44,19],[69,29],[86,37],[34,-15],[55,-24],[82,-34],[91,-6],[32,6],[-36,5],[1,-29]];

export const streetTrees=[[-33,-15],[-57,-15],[-74,-12],[-89,-11],[-43,16],[-64,23],[-88,29],[-103,12],
  [-56,55],[-41,62],[-11,38],[12,32],[38,17],[61,18],[81,29],[93,39],[102,53],[64,50],
  [34,-7],[47,-34],[57,-32],[82,-19],[94,-36],[105,12],[-78,-42],[-104,-51]];
export const outposts=[
  {lot:'hydrapplebees',x:-5,z:7.2,kind:'dining'},{lot:'hydrapplebees',x:4.8,z:7.4,kind:'dining'},
  {lot:'ragebull',x:6.8,z:7.15,kind:'charger'},{lot:'fetchd',x:-6.15,z:6.3,kind:'chute'},
  {lot:'salazzler',x:6.3,z:6.25,kind:'menu'},{lot:'emboars-head',x:5.7,z:7.4,kind:'menu'},
  {lot:'casino',x:5.1,z:7.55,kind:'lounge'}
];
