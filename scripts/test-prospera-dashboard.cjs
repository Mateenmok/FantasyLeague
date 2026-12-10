// Run against the local static site. The GM, owner and RPC responses are test fixtures.
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');

(async () => {
  const origin=new URL(process.argv[2] || 'http://127.0.0.1:8000').origin;
  if(!['localhost','127.0.0.1'].includes(new URL(origin).hostname)) throw Error('Use a local preview');
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined});
  try {
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const requested=[];
    let saved={version:1,hat:2,face:1,color:5,outfit:1}, revision=1;
    page.on('request',r=>requested.push(r.url()));
    await page.route('**/rest/v1/**',route=>{
      const url=route.request().url();
      if(url.endsWith('/prospera_gm_profile')){
        const data=route.request().postDataJSON();
        if(data.p_appearance){
          assert.equal(data.p_revision,revision);
          saved=data.p_appearance;
          revision++;
        }
      }
      const json=url.endsWith('/prospera_gm_profile')?{corporation:'the-worm-depot',appearance:saved,revision}:
        url.endsWith('/prospera_district')?{profiles:{'the-worm-depot':saved},draft:{started:true,paused:false,picks:3}}:
        url.includes('/rpc/')?null:[];
      return route.fulfill({json});
    });
    await page.route('**/data/teams.json*',route=>route.fulfill({json:{accounts:{'HUB-TEST':{id:'test-owner',accountName:'Test GM',teamId:'boston-eeltics'}}}}));
    await page.goto(origin);
    await page.getByLabel('Access Code',{exact:true}).fill('season2');
    await page.getByRole('button',{name:'Enter League'}).click();
    await page.locator('#directory').click();
    await page.getByRole('dialog').getByRole('button',{name:'The Worm Depot',exact:true}).click();
    await page.getByLabel('Corporation access code').fill('fixture');
    await page.getByRole('button',{name:/Enter district/}).click();
    await page.locator('#dashboard').waitFor();
    assert.equal(await page.locator('#gm-name').innerText(),'The Worm Depot');
    const heads=await page.locator('#portrait i').last().evaluate(el=>[el.style.backgroundImage,el.style.backgroundPosition]);
    assert.ok(heads[0].includes('head-5.webp'));assert.equal(heads[1],'20% 40%');
    await page.locator('#tiles').getByRole('button',{name:/My team/}).click();
    await page.getByRole('button',{name:'League sign-in'}).click();
    const frame=page.frameLocator('#panel iframe');
    await frame.getByLabel('Access Code',{exact:true}).fill('HUB-TEST');
    await frame.getByRole('button',{name:'Enter League'}).click();
    await frame.locator('[data-account-name]').filter({hasText:'Test GM'}).waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('pokeleague.accountId')),'test-owner');
    assert.equal((await page.locator('#panel-title').textContent()).trim(),'My team');
    await page.locator('#close').click();
    await page.locator('#tiles').getByRole('button',{name:/GM profiles/}).click();
    assert.equal(await page.locator('.gm-card').count(),12);
    await page.locator('#close').click();
    await page.locator('#dashboard [data-feature=studio]').click();
    const editor=page.locator('.wardrobe');
    for(const [tab,label,count] of [['Headgear','Orbit',6],['Face','Focus',6],['Color','Cherry',9],['Outfit','Slowlex',12]]){
      await editor.locator('.wardrobe-tabs').getByRole('button',{name:tab,exact:true}).click();
      assert.equal(await editor.locator('.choices button').count(),count);
      await editor.locator('.choices').getByRole('button',{name:label,exact:true}).click();
    }
    const downloaded=page.waitForEvent('download');
    await editor.getByRole('button',{name:'Download portrait'}).click();
    const download=await downloaded;
    assert.equal(download.suggestedFilename(),'Prospera-slowlex-portrait.png');
    const png=require('fs').readFileSync(await download.path());
    assert.equal(png.readUInt32BE(16),192);assert.equal(png.readUInt32BE(20),192);
    const alpha=await page.evaluate(async b64=>{
      const img=new Image();img.src='data:image/png;base64,'+b64;await img.decode();
      const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
      const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
      const pixels=ctx.getImageData(0,0,192,192).data;
      return [pixels[3],pixels.some((v,i)=>i%4===3&&v===255)];
    },png.toString('base64'));
    assert.deepEqual(alpha,[0,true]);
    await editor.getByRole('button',{name:'Save avatar'}).click();
    await editor.getByRole('status').filter({hasText:'Avatar saved'}).waitFor();
    assert.deepEqual(saved,{version:1,hat:1,face:2,color:7,outfit:2});
    await page.reload();await page.locator('#dashboard').waitFor();
    assert.match(await page.locator('#portrait i').last().getAttribute('style'),/head-7/);
    const club=page.locator('#tiles').getByRole('button',{name:/Dividend Club/});
    await club.click();await page.locator('.spin:enabled').waitFor();
    // A known losing spin must survive closing the panel before the last reel stops.
    await page.evaluate(()=>{
      const random=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=bytes=>bytes instanceof Uint8Array && bytes.length===3?
        (bytes.set([0,1,2]),bytes):random(bytes);
    });
    await page.locator('.spin').evaluate(el=>{el.click();el.click();});
    await page.locator('#close').click();await club.click();await page.locator('.spin:enabled').waitFor();
    assert.equal(await page.locator('.club-balance strong').innerText(),'19');
    await page.locator('[data-refill]').click();
    await page.waitForFunction(()=>document.querySelector('.club-balance strong')?.textContent==='20');
    await page.locator('[data-exit]').click();
    assert.equal(requested.some(url=>/\/(world|plaza|quarters|travel|locomotion|player|scenery|streets|storefronts|north-fake|model|raster|three|round)\.js(?:\?|$)/.test(url)),false);
    console.log('Passed mobile gate, saved portrait, GM directory, existing league sign-in, all wardrobe groups, persisted changes, transparent PNG export, settled casino spin and refill, and zero 3D imports.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
