// Run with Playwright against the repository root or the staged site.
import {chromium,firefox,webkit} from 'playwright';
import assert from 'node:assert/strict';

const cases = [
  // Prompt prefix, tier, correct choices, explanation selector, expected content, optional hint.
  ['What are the basic differences between an Atto actor', 'Easy', 2, '#placement-tables', 'Price lookup'],
  ['A client imports a proposed', 'Advanced', 3, '#text-diagram', 'ownership contract'],
  ['An Atto library exports', 'Advanced', 1, '#placement-tables', 'Stale access'],
  ['In the ML proposal, which roles', 'Advanced', 2, '#text-diagram', 'kernel inputs'],
  ['Acme and Globex', 'Intermediate', 4, '#supervision-tree', 'Globex TenantVM'],
  ['How do packages, namespaces', 'Intermediate', 4, '#supervision-tree', 'Taxes module', 'define module Taxes'],
  ['You start an Atto actor named JobRunner', 'Intermediate', 4, '#placement-tables', 'Starting seed', 'mailbox_capacity = 100'],
  ['A host cannot enforce', 'Advanced', 1, '#placement-tables', 'Reject'],
  ['One server hosts', 'Intermediate', 1, '#placement-tables', 'Cart contents'],
  ['You change how', 'Intermediate', 4, '#placement-tables', 'Inlined'],
  ['Suppose OresVM worker threads', 'Intermediate', 4, '#placement-tables', 'Readers see A'],
  ['In Cart::new', 'Intermediate', 1, '#placement-tables', 'new C()', 'Point::make(2, 3)'],
  ['A function finishes using', 'Easy', 1, '#placement-tables', 'Tracing GC'],
  ['How can Atto prevent invalid state', 'Intermediate', 1, '#state-map', 'PaidOrder'],
  ['An Atto photo app needs', 'Intermediate', 1, '#infra-map', 'durable queue'],
  ['An Atto ML job needs', 'Intermediate', 1, '#memory-map', '4 GiB'],
  ['Can a backend that supports live loading', 'Intermediate', 1, '#loading-map', 'compiled handler'],
  ['Your compiled Atto app', 'Intermediate', 1, '#guest-host-map', 'Host mailbox I/O'],
  ['Which Atto compilers could power', 'Intermediate', 4, '#native-app-map', 'GraalVM Native Image'],
];

const engine=process.env.QUIZ_ENGINE || 'chromium';
const browser = await ({chromium,firefox,webkit})[engine].launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_PATH}:{});
try {
  for (const width of [360,1200]) {
    const page = await browser.newPage({viewport:{width,height:840}});
    const errors = [];
    page.on('pageerror', err=>errors.push(err.message));
    await page.goto(new URL('/quiz/',process.env.QUIZ_ORIGIN || 'http://127.0.0.1:8173').href);
    await page.waitForSelector('#start');
    const count = await page.evaluate(()=>questions.length);
    await page.click('#compiler-results > summary');
    assert.equal(await page.locator('#compiler-results details').count(),6);
    await page.click('#compiler-results details:nth-of-type(4) summary');
    assert.match(await page.innerText('#compiler-results'),/one carrier thread/);
    await page.click('#compiler-results > summary');
    assert.ok(count>=237);
    assert.ok((await page.innerText('#welcome > p:not(.eyebrow)')).startsWith(count+' questions'));
    await page.selectOption('#length','all');
    await page.click('#start');
    for (const [prefix,level,total,selector,expected,hint] of cases) {
      // Keep the real shuffled choices and identify correct answers by text.
      const answers = await page.evaluate(prefix=>{
        i = questions.findIndex(q=>q.prompt.startsWith(prefix));
        if (i<0) throw Error(prefix);
        history.delete(i);
        show();
        return questions[i].correct;
      },prefix);
      assert.equal(answers.length,total,prefix);
      assert.ok((await page.innerText('#difficulty')).includes(level),prefix);
      assert.equal(await page.locator('#options input[type=checkbox]').count(),total>1?await page.locator('#options input').count():0);
      assert.equal(await page.isVisible('#hint'),total===1);
      const legend=page.locator('#options legend');
      assert.equal(await legend.innerText(),total>1?'Choose your answer Select all that apply.':'Choose your answer');
      assert.ok(await legend.evaluate(el=>el.offsetHeight<=Math.ceil(parseFloat(getComputedStyle(el).lineHeight))+1),prefix+' legend');
      await page.click('#hint-box summary');
      if (hint) assert.ok((await page.innerText('#hint-code')).includes(hint),prefix);
      assert.equal(await page.isVisible('#explanation-box'),false);
      const labels=await page.locator('#options .choice-text').allTextContents();
      for (const answer of answers) {
        const index=labels.indexOf(answer);
        assert.ok(index>=0,prefix);
        await page.locator('#options input').nth(index).check();
      }
      await page.click('#check');
      assert.equal(await page.textContent('#feedback'),'Correct!',prefix);
      await page.click('#explanation-box summary');
      const diagram=page.locator(selector);
      assert.ok(await diagram.isVisible(),prefix);
      assert.ok((await diagram.innerText()).includes(expected),prefix);
      assert.ok(await diagram.evaluate(el=>el.scrollWidth<=el.clientWidth+1),prefix+' diagram width');
      assert.equal(await page.locator('#explanation-box .concept-map:visible').count(),selector.endsWith('-map')?1:0);
      if (prefix.startsWith('How do packages')) {
        assert.equal(await diagram.getAttribute('aria-label'),'Shop package structure');
        assert.deepEqual(await diagram.locator('ul ul ul span').allTextContents(),['Invoices module','Taxes module']);
      }
      if (prefix.startsWith('Acme and Globex')) {
        assert.deepEqual(await diagram.locator(':scope > li > ul > li > span').allTextContents(),
          ['Shared by both tenants','Acme TenantVM · generation 7','Globex TenantVM · generation 4']);
      }
      if (prefix.startsWith('Your compiled')) assert.equal(await diagram.locator('.flow-line').count(),3);
    }
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.reload();
    await page.selectOption('#topic','labs');
    await page.click('#start');
    const examples = [
      ['Two requests add','7\n8\n9'], ['A JavaScript cart','empty'],
      ['A function expects','6'], ['A Cart actor must','0'],
      ['How does an Atto actor differ','3'], ['Go advises','2\n7'],
      ['All shared actors','6\n1'], ['A and B are separate','4\n9\n5'],
      ['In Atto’s proposed Verified Core','0'], ['In the Atto Play browser','42']
    ];
    const execute = async () => {
      await page.click('#run');
      await page.waitForFunction(()=>document.querySelector('#run').textContent==='Run Atto');
      return page.textContent('#console');
    };
    for (let index=0; index<examples.length; index++) {
      const title = await page.textContent('#question');
      const expected = examples.find(([start])=>title.startsWith(start))?.[1];
      assert.ok(expected,title);
      assert.equal(await page.isVisible('#practice'),false);
      await page.locator('#options input').first().check();
      await page.click('#check');
      await page.fill('#guess',expected);
      assert.equal(await execute(),'Prediction matched\n'+expected,title);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if (title.startsWith('A JavaScript cart')) {
        const code=await page.inputValue('#source');
        await page.fill('#source',code.replace('count = 0','count = 3'));
        assert.equal(await execute(),'Actual output differs\nitems');
        await page.fill('#source','invalid code');
        assert.ok((await execute()).length>0);
        await page.click('#restore');
        assert.equal(await page.inputValue('#source'),code);
        assert.equal(await page.textContent('#console'),'');
        await page.evaluate(()=>{const run=document.querySelector('#run');run.click();run.click()});
        assert.equal(await page.textContent('#console'),'Stopped.');
      }
      if (title.startsWith('A and B are separate')) {
        await page.fill('#guess','9\n4\n5');
        assert.match(await execute(),/^Valid prediction, different schedule\./);
        await page.fill('#guess','5\n4\n9');
        assert.match(await execute(),/^Check the message order\./);
        await page.fill('#source',(await page.inputValue('#source')).replace('a.send(1);','a.send(2);'));
        await page.fill('#guess','9\n4\n5');
        assert.equal(await execute(),'Actual output differs\n4\n9\n6');
        await page.click('#restore');
        await page.click('#explanation-box summary');
        await page.click('#animate');
        await page.waitForFunction(()=>document.querySelector('#events').textContent.startsWith('Step 2'));
        assert.equal(await page.locator('#marble-diagram .now span').first().evaluate(e=>getComputedStyle(e,'::before').animationName),'none');
        await page.click('#animate');
        assert.equal(await page.textContent('#animate'),'Play');
        await page.click('#next-step');
        assert.equal(await page.textContent('#animate'),'Replay');
      }
      await page.click('#next');
    }
    assert.ok(await page.isVisible('#result'));
    await page.reload();
    await page.click('#start');
    await page.locator('#options input').first().check();
    await page.click('#check');
    await page.click('#next');
    await page.locator('#options input').last().check();
    const snapshot = async () => page.evaluate(()=>[
      document.querySelector('#question').textContent,
      ...Array.from(document.querySelectorAll('#options input'), x=>[x.nextElementSibling.textContent,x.checked])
    ]);
    const saved = await snapshot();
    await page.reload();
    await page.click('#resume');
    assert.deepEqual(await snapshot(),saved);
    await page.click('#back');
    assert.ok(await page.isDisabled('#check'));
    await page.click('#pause');
    await page.reload();
    assert.ok(await page.isVisible('#mastery'));
    assert.ok(await page.isVisible('#resume'));
    page.once('dialog', d=>d.accept());
    await page.click('#clear-progress');
    await page.reload();
    assert.equal(await page.isVisible('#mastery'),false);
    assert.equal(await page.isVisible('#resume'),false);
    await page.evaluate(()=>localStorage.setItem('atto.quiz.v1','invalid'));
    await page.reload();
    assert.ok(await page.isVisible('#start'));
    assert.match(await page.textContent('#saved-note'),/restored/);
    await page.evaluate(()=>localStorage.removeItem('atto.quiz.v1'));
    await page.click('#open-lab');
    assert.ok(await page.isVisible('#scheduler'));
    assert.equal(await page.isVisible('#welcome'),false);
    const runLab=async guess=>{
      await page.selectOption('#prediction',String(guess));
      await page.click('#simulate');
      assert.ok(await page.isVisible('#trace'));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    const predictionBox=await page.locator('#prediction').boundingBox();
    const runBox=await page.locator('#simulate').boundingBox();
    assert.ok(predictionBox.x+predictionBox.width<=runBox.x || predictionBox.y+predictionBox.height<=runBox.y);
    await page.click('#simulate');
    assert.equal(await page.isVisible('#trace'),false);
    await runLab(2);
    await page.click('#play-ticks');
    await page.waitForFunction(()=>document.querySelector('#scrub').value!=='0');
    await page.click('#play-ticks');
    assert.equal(await page.textContent('#play-ticks'),'Play');
    assert.match(await page.textContent('#control-line'),/Route mail/);
    await page.click('#marbles [aria-label="Inspect tick 2"]');
    assert.match(await page.textContent('#lesson'),/A1 keeps a live slot.*B1 runs alone/);
    assert.match(await page.textContent('#memory'),/A1 .*I\/O wait until tick 4/);
    await page.click('#last-tick');
    assert.match(await page.textContent('#verdict'),/predicted 2.*was 1/);
    await page.click('#play-ticks');
    assert.equal(await page.textContent('#play-ticks'),'Pause');
    await page.click('#first-tick');
    await page.click('[data-case="2"]');
    assert.equal(await page.isVisible('#trace'),false);
    await runLab(1);
    assert.match(await page.textContent('#memory'),/waiting .*A2, A3, A4/);
    await page.click('#last-tick');
    assert.match(await page.textContent('#memory'),/count = 4/);
    await page.selectOption('#policy','reject');
    await runLab(1);
    await page.click('#last-tick');
    assert.match(await page.textContent('#memory'),/count = 1.*Rejected .*A2, A3, A4/);
    await page.click('[data-case="3"]');
    const select=(row,col,label)=>page.locator('#actors .actor').nth(row).locator('select').nth(col).selectOption({label});
    await select(3,0,'Untrusted · 2');
    assert.equal(await page.locator('#pools select').count(),4);
    await runLab(4);
    await page.click('#last-tick');
    assert.match(await page.textContent('#verdict'),/^Correct!/);
    await select(0,0,'Isolated');
    assert.match(await page.textContent('#pools'),/Private A.*Private B/);
    await page.click('#drop-actor');
    await page.click('#add-actor');
    assert.ok(await page.isDisabled('#add-actor'));
    await page.click('[data-case="2"]');
    await select(0,1,'Non-serial');
    await select(0,2,'2');
    await select(0,3,'6');
    await page.selectOption('#capacity','4');
    await page.selectOption('#delay','0');
    await page.selectOption('#pools select',{label:'3 threads'});
    await runLab(2);
    await page.click('#last-tick');
    assert.match(await page.textContent('#verdict'),/^Correct!/);
    assert.match(await page.textContent('#memory'),/count = 6/);
    await page.click('#to-quiz');
    await page.waitForSelector('#welcome');
    await page.goto(new URL('/quiz/#scheduler',page.url()).href);
    await page.reload();
    assert.ok(await page.isVisible('#scheduler'));
    const go=async id=>{
      await page.goto(new URL('/quiz/#'+id,page.url()).href);
      await page.waitForSelector('#'+id+':visible');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' width');
    };
    await go('paths');
    assert.equal(await page.locator('#courses details').count(),3);
    await page.locator('.lesson').first().click();
    await page.waitForSelector('#game:visible');
    await page.locator('#question .term').first().click();
    assert.ok(await page.isVisible('#dictionary'));
    await page.fill('#find-term','copy!!');
    assert.match(await page.innerText('#entries'),/complete copy/);
    await page.click('#close-dict');
    await page.locator('#options input').first().check();
    await page.click('#check');
    await page.click('#explanation-box summary');
    assert.ok(await page.isVisible('#reference a'));
    await page.click('#pause');
    await go('ownership');
    await page.click('[data-memory="1"]');
    await page.selectOption('#mem-predict','yes');
    await page.click('#mem-apply');
    assert.match(await page.innerText('#mem-result'),/complete deep copy/);
    assert.equal(await page.locator('#heaps .object').count(),2);
    assert.deepEqual(await page.locator('#heaps .fields span').allTextContents(),['home → #2','delivery → #2','home → #5','delivery → #5']);
    for(const [id,button,match] of [['supervise','tree',/replaces Payment/],['routing','route',/increment/],['recovery','recover',/Saved 3/]]){
      await go(id);
      await page.click('#'+button+'-run');
      assert.match(await page.innerText('#'+button+'-result'),match);
    }
    await go('repair');
    const fixes=[['"1"','1'],['if n do','if n > 0 do'],['amount','n']];
    for(const [index,[from,to]] of fixes.entries()){
      await page.selectOption('#bug',{index});
      const broken=await page.inputValue('#bug-code');
      await page.click('#bug-run');
      await page.waitForSelector('#bug-run:enabled');
      assert.match(await page.textContent('#bug-out'),/E_TYPE|E_UNBOUND/);
      await page.fill('#bug-code',broken.replace(from,to));
      await page.click('#bug-run');
      await page.waitForSelector('#bug-run:enabled');
      assert.match(await page.textContent('#bug-out'),/^All outputs match/);
    }
    await go('cart-lab');
    assert.equal(await page.locator('#cart-lab h1').evaluate(el=>el===document.activeElement),true);
    const event=async (op,match)=>{
      await page.selectOption('#cart-op',op);
      await page.focus('#cart-run');
      await page.keyboard.press('Enter');
      assert.match(await page.innerText('#cart-result'),match);
    };
    for(const [op,match] of [
      ['spawn',/supervisor/],['assign',/Lifetime 1/],['send',/M1/],['send',/M2/],
      ['try',/refusal/],['send',/suspended sender/],['take',/admits M3/],
      ['await',/local item/],['other',/Search ran/],['take',/serial/],
      ['finish',/Deliver/],['ready',/resume/],['finish',/Restored/]
    ])await event(op,match);
    assert.match(await page.innerText('#cart-state'),/1 committed items/);
    assert.match(await page.innerText('#cart-state'),/M2 → M3/);
    await event('panic',/Discarded 2/);
    await event('restart',/Lifetime 2/);
    assert.match(await page.innerText('#cart-state'),/0 committed items/);
    await event('retire',/removes Cart/);
    await page.click('#cart-reset');
    assert.equal(await page.locator('#cart-log li').count(),0);
    await go('grants');
    assert.equal(await page.getByRole('checkbox',{name:'Write reports/sales.csv'}).count(),1);
    assert.equal(await page.getByRole('button',{name:'Check request'}).count(),1);
    for(const [action,allowed] of [['read',true],['write',false],['write',true],['archive',false],['connect',false],['connect',true],['other',false],['heap',false]]){
      if(allowed)await page.check('#permit-'+action);
      await page.selectOption('#resource',action);
      await page.click('#request-access');
      assert.match(await page.innerText('#decision'),allowed?/^Allowed/:/^Denied/);
    }
    assert.match(await page.getByRole('status').filter({hasText:'TenantVM'}).innerText(),/Denied/);
    await page.uncheck('#permit-write');
    await page.selectOption('#resource','write');
    await page.click('#request-access');
    assert.match(await page.innerText('#decision'),/^Denied/);
    await go('pipeline');
    for(const [index,value] of [32,40,20,50].entries()){
      await page.selectOption('#calculation',{index});
      await page.fill('#estimate',String(value));
      await page.click('#scalar-run');
      await page.waitForSelector('#scalar-run:enabled');
      assert.ok((await page.innerText('#scalar-out')).startsWith('Matched. main returned '+value),await page.innerText('#scalar-out'));
      await page.locator('#stages button').nth(index).click();
      assert.equal(await page.locator('#stages [aria-pressed=true]').count(),1);
    }
    await go('incident');
    await page.locator('#case-step button').last().click();
    assert.match(await page.innerText('#case-note'),/Try again/);
    for(const index of [0,1,0,1])await page.locator('#case-step button').nth(index).click();
    for(const ok of [false,true]){
      if(ok)await page.fill('#receipt-code','fnc receipt(int items): int { return items * 6 + 2; }');
      await page.click('#receipt-run');
      await page.waitForSelector('#receipt-run:enabled');
      assert.match(await page.innerText('#receipt-out'),ok?/All outputs match/:/Unexpected output/);
    }
    await page.click('#restart-case');
    assert.ok(await page.isHidden('#receipt'));
    await go('compare');
    await page.selectOption('#one','8');
    await page.selectOption('#two','3');
    await page.click('#task-comparison summary');
    for(const lang of ['Rust','Erlang','Go','Java','Swift']){
      await page.selectOption('#peer',lang);
      assert.equal(await page.locator('[data-task-peer]:visible').count(),1);
      assert.equal(await page.locator('[data-task-peer]:visible').getAttribute('data-task-peer'),lang);
      assert.ok((await page.textContent('#peer-failure')).length>70);
      assert.match(await page.textContent('#atto-failure'),/Recover 8 before adding 3 to get 11/);
      assert.match(await page.textContent('#peer-name'),/8 then 11/);
      assert.ok((await page.textContent('#peer-code')).includes('8'));
    }
    await page.click('#task-run');
    await page.waitForSelector('#task-run:enabled');
    assert.match(await page.textContent('#task-out'),/^All outputs match\.\nExpected\n6\nObserved\n6$/);
    await page.click('#compare-run');
    await page.waitForSelector('#compare-run:enabled');
    assert.match(await page.textContent('#compare-out'),/^All outputs match/);
    await page.goto(new URL('/quiz/#welcome',page.url()).href);
    await page.waitForSelector('#resume:visible');
    await page.click('#resume');
    assert.ok(await page.isVisible('#game'));
    await page.click('#pause');
    await page.evaluate(()=>{
      const latest=[];
      for(const q of allQuestions){
        const answers=[...q.correct,...q.alternatives.map(([a])=>a)];
        const id=answers.findIndex(a=>/Every actor needs its own operating-system thread|Shared actors require one thread per actor/.test(a));
        if(id>=0)latest.push([JSON.stringify([q.prompt,q.correct.length,answers]),[id]]);
      }
      localStorage.setItem('atto.quiz.v1',JSON.stringify({latest,last:[]}));
    });
    await page.reload();
    await page.waitForSelector('#patterns a[href="#cart-lab"]');
    assert.match(await page.innerText('#patterns'),/In 2 questions/);
    await page.evaluate(()=>{
      const saved=JSON.parse(localStorage.getItem('atto.quiz.v1'));
      saved.latest[0][1]=[0];
      localStorage.setItem('atto.quiz.v1',JSON.stringify(saved));
    });
    await page.reload();
    assert.equal(await page.locator('#patterns a').count(),0);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Passed',cases.length,'quiz scenarios and',examples.length,'Atto programs plus scheduler and learning labs at',width);
  }
} finally { await browser.close(); }
