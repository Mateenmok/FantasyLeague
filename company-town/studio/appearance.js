export const hats=['Pixel','Orbit','Bunny','Horns','Snapback','Core'];
export const looks=['Chill','Joy','Focus','Sleepy','Crush','Glitch'];
export const colors=[
 ['Pearl','#eeeafa','#ff44ae'], ['Onyx','#252339','#82fcff'], ['Bubblegum','#f878b5','#ffcee1'],
 ['Arctic','#56cce3','#72fff4'], ['Mango','#ffa42f','#ffb743'], ['Iris','#9673ed','#d9a0ff'],
 ['Matcha','#a2d776','#d9ff75'], ['Cherry','#df344d','#ff6b55'], ['Cobalt','#3654b8','#83c4ff']
];
export const outfits=[
 ['the-north-fake','The North Fake','#251f37','#8e46d5','#f996ff'],
 ['the-worm-depot','The Worm Depot','#dc5a1b','#38293a','#ffe095'],
 ['slowlex','Slowlex','#155447','#152f31','#f8c663'],
 ['typhlos','Typhlos','#8a1933','#ef4f14','#ffd13d'],
 ['ragebull','RageBull','#234099','#cc213e','#ffe141'],
 ['dunkin-dittos','Dunkin’ Ditto’s','#fb8dba','#fdf0e6','#ff7527'],
 ['emboars-head','Emboar’s Head','#291f2d','#9f2a2c','#ffba43'],
 ['duelingo','duelingo','#58a323','#134f34','#fec235'],
 ['hydrapplebees','HydrApplebee’s','#b32c34','#283928','#e7f6a4'],
 ['flysol','Flysol','#e1effa','#1a98da','#c2e569'],
 ['fetchd','fetch’d','#51236c','#ff9d05','#ffdf91'],
 ['salazzler','Salazzler','#251b25','#a81a43','#ff4590']
];

export function appearanceFor(corporation, saved) {
  const result = { hat: 0, face: 0, color: 0, outfit: Math.max(0, outfits.findIndex(([id]) => id === corporation)) };
  if (saved?.version === 1) {
    for (const [key, options] of Object.entries({ hat: hats, face: looks, color: colors, outfit: outfits })) {
      if (Number.isInteger(saved[key]) && options[saved[key]] !== undefined) result[key] = saved[key];
    }
  }
  return result;
}
