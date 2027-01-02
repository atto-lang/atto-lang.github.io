import test, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {ENGINES, startSite, launch, watch} from './harness.mjs';

let site;
before(async () => { site = await startSite(); });
after(async () => { await site?.close(); });

for (const engine of ENGINES) {
  test(engine + ' quiz keeps earlier progress, three hints, focus and diagrams', async t => {
    const browser = await launch(engine);
    t.after(() => browser.close());
    const page = await browser.newPage({viewport:{width:360,height:800}, reducedMotion:'reduce'});
    const problems = watch(page,site.base);
    await page.goto(site.base+'/quiz/');
    // A real pre-edit saved key, followed by an obsolete question and a current one.
    const old = JSON.stringify(['What are the basic differences between an Atto actor and an Atto task?',2,[
      'An actor keeps private state and receives messages through a mailbox',
      'A task does one piece of work and produces a result',
      'A task has a mailbox where other code can send it messages',
      'Every actor needs its own operating-system thread'
    ]]);
    const fixture = {latest:[[old,[0]]],last:[old],paused:{
      order:[old,'q083.1','q180.1'], at:2,
      states:[[0,[2,1,3,0],[0],true,true,false],[1,[0,1,2,3],[0],true,false,false],
              [2,[0,4,2,3,1],[1],false,true,false,true,true]]
    }};
    await page.evaluate(data=>localStorage.setItem('atto.quiz.v1',JSON.stringify(data)),fixture);
    await page.reload();
    assert.match(await page.innerText('#points'),/0.5 \/ 1/);
    assert.equal(await page.innerText('#resume'),'Resume question 2 of 2');
    await page.click('#resume');
    assert.match(await page.innerText('#question'),/sales.csv/);
    assert.match(await page.innerText('#try-it'),/payroll.csv/);
    assert.equal(await page.locator('#options input:checked').count(),1);
    await page.click('#pause');
    const key = await page.evaluate(()=>JSON.parse(localStorage.getItem('atto.quiz.v1')).latest[0][0]);
    assert.equal(key,'q001.1');
    await page.reload();
    await page.click('#resume');
    assert.ok(await page.isVisible('#try-it'));
    await page.focus('#quick-links [data-glossary]');
    await page.keyboard.press('Enter');
    await page.getByRole('dialog',{name:'Atto glossary'}).waitFor();
    await page.fill('#find-term','capability');
    assert.equal(await page.innerText('#term-count'),'1 term');
    await page.keyboard.press('Escape');
    await page.locator('#dictionary').waitFor({state:'hidden'});
    assert.ok(await page.locator('#quick-links [data-glossary]').evaluate(el=>el===document.activeElement));
    await page.focus('#check');
    await page.keyboard.press('Enter');
    assert.ok(await page.locator('#feedback').evaluate(el=>el===document.activeElement));
    await page.click('#next');
    assert.match(await page.innerText('#score'),/0 \/ 2/);
    assert.match(await page.innerText('#points'),/1 \/ 2/);
    await page.click('#misses > summary');
    await page.locator('#misses details > summary').last().click();
    assert.equal(await page.locator('#misses .complete:visible li').count(),3);
    assert.ok(await page.locator('#misses a').last().isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(problems,[]);
  });
}

// Exercise the compiler on one engine, separately from the portable UI checks.
if (ENGINES.includes('chromium')) {
  test('Cart project and 40 editable exercises execute in Chromium', async t => {
    const browser=await launch('chromium');
    t.after(()=>browser.close());
    const page=await browser.newPage({viewport:{width:360,height:820}});
    const problems=watch(page,site.base);
    await page.goto(site.base+'/quiz/#project');
    await testProject(page);
    await testExamples(page);
    await page.goto(site.base+'/quiz/#repair');
    const fixes=[['> 50','>= 50'],['n * (6 + 2)','n * 6 + 2'],['return n;', 'if n < 0 do return 0; fi return n;']];
    for(const [n,[from,to]] of fixes.entries()){
      await page.selectOption('#bug',{index:n+3});
      await page.click('#bug-run');
      await page.waitForSelector('#bug-run:enabled');
      assert.match(await page.innerText('#bug-out'),/^Unexpected output/);
      await page.fill('#bug-code',(await page.inputValue('#bug-code')).replace(from,to));
      await page.click('#bug-run');
      await page.waitForSelector('#bug-run:enabled');
      assert.match(await page.innerText('#bug-out'),/^All outputs match/);
    }
    assert.deepEqual(problems,[]);
  });
}

async function testProject(page) {
  const section=page.locator('#project');
  await section.waitFor({state:'visible'});
  const trace=section.locator('#project-trace');
  const pick=label=>section.getByRole('button',{name:label}).click();
  const next=()=>section.locator('#project-next').click();
  assert.match(await trace.innerText(),/Add 3 → Remove 1/);
  await pick(/^Remove one mug/);
  assert.match(await section.locator('#project-feedback').innerText(),/Try again/);
  assert.equal(await section.locator('#project-next').isVisible(),false);
  await pick(/^Start Add 3/); await next();
  assert.match(await trace.innerText(),/suspended/);
  await pick(/^Run the other actor/); await next();
  assert.match(await trace.innerText(),/4 mugs · idle/);
  await pick(/^Write only/); await next();
  assert.match(await trace.innerText(),/4 mugs · version 2/);
  await pick(/^Restore version 2 and use/); await next();
  const code=section.locator('#project-code');
  await section.locator('#project-guess').fill('24');
  await pick(/^Check prediction/);
  await section.locator('#project-out').filter({hasText:/4 mugs · expected 24 · got 28/}).waitFor({timeout:32000});
  await code.fill((await code.inputValue()).replace('> 4','>= 4'));
  await pick(/^Check prediction/);
  const summary=section.locator('#project-summary');
  await summary.waitFor({state:'visible',timeout:32000});
  assert.match(await summary.innerText(),/3 correct on the first try.*5 of 5 code tests passed/);
  await pick(/^Restart project/);
  assert.equal(await summary.isVisible(),false);
  assert.match(await trace.innerText(),/Add 3 → Remove 1/);
  assert.equal(await section.locator('#project-history').isVisible(),false);
}

// Run on the local quiz origin with production assets and both Wasm workers.
async function testExamples(page) {
  const expected = [
    '31','12\n7','3\n5','-4\n-1','12\n20','14',
    '6','hot','desk','enter','0\n7','0\n10','1\n0',
    '1\n2\n3','3','12','6','-3','4\n23','2\n4',
    '19','3\n2\n1\n0','17\n15','delivered','open\nclose\n0','waitlist\ndone',
    '18\n13\n19','25\n50','3\n10','12\n22','8\n12','9\n9\n12','1\n2',
    '12','20','3\n8','book','requested\n24','11','5'
  ];
  const target = new URL('/quiz/#examples', page.url()).href;
  if (page.url() !== target) await page.goto(target);
  await page.waitForSelector('#examples h1');
  const options = await page.locator('#example-menu option').allTextContents();
  assert.equal(options.length, 40);
  assert.equal(await page.locator('#example-menu optgroup').count(), 6);
  const sources = new Set();
  async function run(prediction) {
    await page.fill('#example-guess', prediction);
    await page.click('#example-run');
    await page.waitForFunction(() => !document.getElementById('example-run').disabled);
    return page.textContent('#example-out');
  }
  for (const [index,title] of options.entries()) {
    await page.selectOption('#example-menu', String(index+1));
    assert.equal(await page.isVisible('#example-notes'),false,title);
    assert.equal(await page.inputValue('#example-guess'),'',title);
    assert.equal(await page.textContent('#example-out'),'',title);
    sources.add(await page.inputValue('#example-source'));
    const output = expected[index];
    assert.equal(await run(output),'Prediction matched.\nYour prediction\n'+output+'\nPrinted output\n'+output,title);
    assert.equal(await page.isVisible('#example-notes'),true,title);
    assert.equal(await page.textContent('#example-reference'),output,title);
    assert.ok((await page.textContent('#example-why')).length > 45,title);
    assert.ok((await page.textContent('#example-try')).length > 25,title);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),title);
  }
  assert.equal(sources.size,40);
  assert.ok(await page.isDisabled('#example-next'));
  await page.selectOption('#example-menu','7');
  const original = await page.inputValue('#example-source');
  await page.fill('#example-source', original.replace('order > 50','order >= 50'));
  assert.equal(await run('6'),'Prediction differed.\nYour prediction\n6\nPrinted output\n0');
  assert.equal(await page.textContent('#example-reference'),'6');
  assert.match(await page.textContent('#example-heading'),/original/);
  await page.fill('#example-source','invalid code');
  assert.ok((await run('0')).length);
  assert.equal(await page.isVisible('#example-notes'),false);
  await page.click('#example-restore');
  assert.equal(await page.inputValue('#example-source'),original);
  await page.click('#example-next');
  assert.equal(await page.inputValue('#example-menu'),'8');
  await page.fill('#example-guess','hot');
  await page.evaluate(() => {
    document.getElementById('example-run').click();
    document.getElementById('example-stop').click();
  });
  assert.equal(await page.textContent('#example-out'),'Stopped.');
  assert.ok(await page.isEnabled('#example-run'));
  assert.ok(await page.isDisabled('#example-stop'));
  await page.click('#example-restore');
}
