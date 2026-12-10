// Run against a local static preview. Ships bitmap portraits so the dashboard needs no renderer.
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || undefined});
  try {
    const page = await browser.newPage();
    await page.goto(process.argv[2] || 'http://localhost:8000/index.html');
    const sheets = await page.evaluate(async () => {
      const T = await import('/company-town/studio/vendor/three.js');
      const { makeHead, makeBody, lights, loadPatches, hats, looks, colors, outfits } = await import('/company-town/studio/model.js');
      await loadPatches();
      const size = 192, renderer = new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(size,size);
      const scene = new T.Scene(), actor = new T.Group();
      scene.add(actor); lights(scene); actor.rotation.y = -.30;
      const camera = new T.OrthographicCamera(-1.94,1.94,1.94,-1.94,.1,30);
      camera.position.set(0,2.55,9); camera.lookAt(0,1.79,0);
      function sheet(cols,rows,make) {
        const canvas = document.createElement('canvas');
        canvas.width = cols*size; canvas.height = rows*size;
        const ctx = canvas.getContext('2d');
        for(let cell=0;cell<rows*cols;cell++) {
          const model = make(cell); actor.add(model);
          renderer.render(scene,camera);
          ctx.drawImage(renderer.domElement,cell%cols*size,Math.floor(cell/cols)*size);
          actor.remove(model);
        }
        return canvas.toDataURL('image/webp',.91).split(',')[1];
      }
      const output = [];
      for(let color=0;color<colors.length;color++) {
        output.push(['head-'+color, sheet(looks.length,hats.length,i=>{
          const head=makeHead({hat:Math.floor(i/looks.length),face:i%looks.length,color}); head.position.y=2.3;return head;
        })]);
        output.push(['jacket-'+color,sheet(4,outfits.length/4,outfit=>makeBody({color,outfit}))]);
      }
      renderer.dispose();
      return output;
    });
    const dest = path.join(__dirname,'../company-town/hub/portraits');
    await fs.mkdir(dest,{recursive:true});
    for(const [name,base64] of sheets) await fs.writeFile(path.join(dest,name+'.webp'),Buffer.from(base64,'base64'));
    console.log('Rendered all 324 heads and 108 jackets from the supplied model.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
