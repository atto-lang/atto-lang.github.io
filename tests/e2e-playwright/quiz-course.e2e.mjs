import test, {before,after} from 'node:test';
import assert from 'node:assert/strict';
import {ENGINES,startSite,launch,watch} from './harness.mjs';

let site;
before(async()=>{site=await startSite();});
after(async()=>{await site?.close();});

async function setup(t,engine,hash) {
  const browser=await launch(engine);
  t.after(()=>browser.close());
  const page=await browser.newPage({viewport:{width:360,height:800},reducedMotion:'reduce'});
  const problems=watch(page,site.base);
  await page.goto(site.base+'/quiz/#'+hash);
  return {page,problems};
}

for (const engine of ENGINES) test(engine+' beginner walkthroughs, edits and local progress',async t=>{
  const {page,problems}=await setup(t,engine,'basics');
  assert.equal(await page.locator('#lesson-select option').count(),9);
  const seen=new Set();
  for(let n=0;n<9;n++){
    await page.selectOption('#lesson-select',String(n));
    const title=await page.innerText('#mini-lesson h2');
    seen.add(title);
    await page.click('#mini-lesson summary');
    assert.equal(await page.locator('#mini-lesson .state-trace li > span:visible').count(),6);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),title);
  }
  assert.equal(seen.size,9);
  await page.selectOption('#lesson-select','4');
  await page.click('#lesson-start');
  assert.match(await page.innerText('#progress'),/1 of 3/);
  assert.match(await page.innerText('#question'),/sales.csv/);
  await page.click('#hint-box > summary');
  await page.click('#path-box > summary');
  const controls=page.locator('#path-box .trace-tools');
  const press=name=>controls.getByRole('button',{name,exact:true}).click();
  await press('Step through');
  await press('Next');
  assert.match(await controls.innerText(),/Predict/);
  await press('Previous');
  await press('Replay');
  assert.equal(await page.locator('#hint-diagram [aria-current=step]').textContent(),'Request sales.csv');
  await press('Show all');
  assert.equal(await page.locator('#hint-diagram [aria-current=step]').count(),0);
  await page.locator('#options label').filter({hasText:'entire reports bucket'}).click();
  await page.click('#check');
  await page.click('#explanation-box > summary');
  await page.click('#compare-choices > summary');
  assert.equal(await page.locator('#compare-choices dd:visible').count(),3);
  await page.click('#edit');
  await page.click('#pause');
  await page.reload();
  await page.click('#resume');
  for(let n=0;n<3;n++){
    await page.evaluate(()=>{
      const state=current();
      for(const input of document.querySelectorAll('#options input')){
        if(input.checked!==questions[i].correct.includes(state.choices[input.value]))input.click();
      }
    });
    await page.click('#check');
    await page.click('#next');
  }
  assert.match(await page.innerText('#first-score'),/First check · 2 \/ 3 points. After edits · 3 \/ 3/);
  assert.ok(await page.isVisible('#back-lesson'));
  assert.ok(await page.locator('#mastery meter').evaluateAll(bs=>bs.every(b=>b.value===0)));
  await page.click('#back-lesson a');
  assert.equal(await page.inputValue('#lesson-select'),'4');
  assert.equal(await page.inputValue('#lab-select'),'#basics');
  await page.selectOption('#lab-select','#examples');
  await page.click('#lab-open');
  await page.waitForSelector('#examples h1');
  await page.selectOption('#example-menu','45');
  const original=await page.inputValue('#example-source');
  await page.setViewportSize({width:1100,height:850});
  assert.ok(await page.isVisible('#studio-links a[href="#examples"][aria-current]'));
  assert.equal(await page.isVisible('#lab-picker'),false);
  await page.fill('#example-source',original+'\n// café');
  await page.reload();
  assert.equal(await page.inputValue('#example-menu'),'45');
  assert.equal(await page.inputValue('#example-source'),original+'\n// café');
  await page.click('#example-restore');
  assert.equal(await page.inputValue('#example-source'),original);
  assert.deepEqual(problems,[]);
});

if(ENGINES.includes('chromium')){
  test('new repairs reject all broken programs and accept each tested solution',async t=>{
    const {page,problems}=await setup(t,'chromium','repair');
    assert.equal(await page.locator('#bug option').count(),36);
    for(let n=6;n<36;n++){
      await page.selectOption('#bug',{index:n});
      const heading=await page.innerText('#bug-task');
      const check=async()=>{
        await page.click('#bug-run');
        await page.waitForSelector('#bug-run:enabled');
        return page.innerText('#bug-out');
      };
      const result=await check();
      if(n<30)assert.match(result,/^Unexpected output/,heading);
      else assert.match(result,/E_|unknown|expected|undeclared|undefined|cannot find|unbound/i,heading+' '+result);
      const solution=await page.evaluate(i=>workshop.worked[i][2].split('\n\npub fnc main')[0],n-6);
      await page.fill('#bug-code',solution);
      assert.match(await check(),/^All outputs match/,heading);
    }
    await page.reload();
    assert.equal(await page.locator('#bug').evaluate(b=>b.selectedIndex),35);
    assert.match(await page.inputValue('#bug-code'),/return 60 - n/);
    await page.click('#bug-reset');
    assert.match(await page.inputValue('#bug-code'),/___/);
    assert.deepEqual(problems,[]);
  });

  test('four guided projects preserve milestones and run all twenty policy cases',async t=>{
    const {page,problems}=await setup(t,'chromium','projects');
    const services=[
      ['files',1,0,'if n < 2 do return 0; fi return n - 2;'],
      ['orders',0,1,'if n < 3 do return 1; fi return 0;'],
      ['reports',1,0,'if n == 17 do return 1; fi return 0;'],
      ['inventory',1,0,'if n < 0 || n > 5 do return 5; fi return 5 - n;']
    ];
    const panel=page.locator('#service-step');
    for(const [name,a,b,code] of services){
      await page.selectOption('#service-menu',name);
      for(const answer of [a,b]){
        const buttons=panel.locator('div').first().locator('button');
        await buttons.nth(1-answer).click();
        assert.ok(await panel.locator('.mistake').isVisible());
        await buttons.nth(answer).click();
        await panel.getByRole('button',{name:'Continue'}).click();
      }
      await page.reload();
      assert.equal(await page.inputValue('#service-menu'),name);
      const run=panel.getByRole('button',{name:'Run five tests'});
      await run.click();
      await panel.locator('pre').filter({hasText:'Check the results'}).waitFor();
      await page.fill('#service-code','fnc solve(int n): int {\n  '+code+'\n}');
      await run.click();
      await panel.getByText(/Project complete/).waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
    }
    await page.reload();
    await panel.getByText(/Project complete/).waitFor();
    await page.click('#service-reset');
    assert.match(await panel.innerText(),/1 \/ 3/);
    assert.deepEqual(problems,[]);
  });

  test('Play receives the exact draft without an execution flag',async t=>{
    const {page,problems}=await setup(t,'chromium','examples');
    const launch=page.locator('#examples').getByRole('button',{name:/Open in Playground/});
    const source='pub fnc main(): int {\n  stdio.println("café");\n  return 0;\n}';
    await page.fill('#example-source','é'.repeat(2049));
    await launch.click();
    assert.match(await page.innerText('#examples'),/4,096 bytes/);
    const tab=page.context().waitForEvent('page');
    await page.fill('#example-source',source);
    await launch.click();
    const play=await tab;
    await play.waitForURL('**/play/#code=*');
    assert.equal(new URL(play.url()).search,'');
    await play.waitForFunction(value=>document.querySelector('#source')?.value===value,source);
    assert.equal(await play.evaluate(()=>window.opener),null);
    assert.deepEqual(problems,[]);
  });
}
