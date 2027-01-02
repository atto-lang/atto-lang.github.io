import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile);
const root=resolve(process.env.ATTO_QUIZ_STATIC_ROOT||fileURLToPath(new URL('../../',import.meta.url)));
const driver=`
try {
 const $=id=>document.getElementById(id);
 const check=(v,m)=>{if(!v)throw Error(m)};
 const count=Number($('bar').max);
 check(count>=237&&count===questions.length,'question count');
 check(document.querySelector('#welcome > p:not(.eyebrow)').textContent.startsWith(count+' questions'),'advertised question count');
 check(new Set(questions.map(q=>q.prompt)).size===count,'unique questions');
 check(new Set(questions.map(q=>q.id)).size===count,'stable ids');
 check(new Set(questions.map(q=>q.legacy)).size===count,'old keys are unique');
 check(new Set(questions.map(q=>q.tryIt)).size===count,'different practice cases');
 check(!$('welcome').hidden && $('game').hidden,'welcome before play');
 check(questions.every(q=>topicLabels[q.topic]),'every question has a known topic');
 const pick=(topic,length)=>{for(const [id,value] of [['topic',topic],['length',length]]){$(id).value=value;check($(id).value===value,'option '+value);$(id).dispatchEvent(new Event('change'));}};
 check($('topic').value==='all'&&$('length').value==='20'&&$('plan').textContent.includes(' 20 questions'),'short quiz by default');
 check(!JSON.stringify(questions).includes('\\\\\\\\n'),'no line break shown as text');
 const byLevel=()=>questions.map(q=>['Easy','Intermediate','Advanced'].indexOf(q.level));
 for(const topic of Object.keys(topicLabels)){
  const total=allQuestions.filter(q=>q.topic===topic).length;
  check(total>=10,'enough questions about '+topic);
  check([...$('topic').options].some(o=>o.value===topic&&o.textContent===topicLabels[topic]+' ('+total+')'),'topic count for '+topic);
  for(const length of ['10','20','50','all']){
   const expected=length==='all'?total:Math.min(total,Number(length));
   pick(topic,length);
   check($('plan').textContent.includes(' '+expected+' questions'),'planned count');
   $('start').click();
   check(questions.length===expected&&questions.every(q=>q.topic===topic),'only '+topic+' questions');
   check(new Set(questions).size===expected,'no repeats in a round');
   check(byLevel().every((rank,n,all)=>!n||rank>=all[n-1]),'easiest first');
   check($('progress').textContent==='Question 1 of '+expected&&$('bar').max===expected,'round length shown');
   $('game').hidden=true;$('retry').click();
  }
 }
 pick('all','10');$('start').click();
 while(!$('game').hidden){const q=current();const right=questions[i].correct;for(const x of $('options').querySelectorAll('input'))if(right.includes(q.choices[x.value]))x.click();$('check').click();$('next').click();}
 check($('score').textContent==='10 / 10 (100%)','short quiz score');
 check($('next-project').hidden,'regular quiz is independent');
 $('retry').click();
 $('assess').click();
 check(questions.length===18 && new Set(questions).size===18,'assessment size');
 for (const topic of Object.keys(topicLabels)) check(questions.filter(q=>q.topic===topic).length===2,'assessment covers '+topic);
 $('pause').click(); $('resume').click();
 while(!$('game').hidden){$('options').querySelector('input').click();$('check').click();$('next').click();}
 check(!$('next-project').hidden,'assessment leads to the project');
 check($('competencies').querySelectorAll('a').length===3 && $('competencies').textContent.includes('Architecture'),'practical assessment checks');
 check($('first-score').textContent.includes('After edits'),'report the score before and after changes');
 $('retry').click();
 pick('all','all');
 $('start').click();
 check($('welcome').hidden && !$('game').hidden,'start opens quiz');
 const tiers=['Easy','Intermediate','Advanced'];
 const checkTierOrder=()=>{let last=0;for(const q of questions){const tier=q.level,rank=tiers.indexOf(tier);check(rank>=last,'question difficulty order');last=rank;}check(new Set(questions.map(q=>q.level)).size===tiers.length,'all difficulty tiers present');};
 checkTierOrder();
 check(getComputedStyle(document.body).backgroundColor==='rgb(43, 49, 57)','dark gray page background');
 check(parseFloat(getComputedStyle(document.querySelector('.quiz')).fontSize)>=18,'larger default quiz text');
 check(questions.filter(q=>q.correct.length>1).length>=100,'multiple-answer coverage');
 check(questions.filter(q=>q.marbles).length>=33,'marble diagram coverage');
 const ab=counter("val b = spawn Counter();\\n  a.send(4);\\n  b.send(9);\\n  a.send(1);");
 const canonical="4\\n9\\n5";
 for (const order of ["9\\n4\\n5","4\\n5\\n9"]) {
   check(predictionResult(ab,order,canonical).startsWith("Valid prediction"),"independent output may move");
 }
 for (const wrong of ["5\\n9\\n4","4\\n5","4\\n9\\n9\\n5"]) {
   check(predictionResult(ab,wrong,canonical).startsWith("Check the message order"),"preserve per-actor order");
 }
 check(predictionResult(ab.replace("a.send(1)","a.send(2)"),"9\\n4\\n5",canonical)==="Actual output differs","edits invalidate the original schedules");
 check(new Set(questions.map(q=>q.diagram)).size===count,'distinct walkthroughs');
 for(const [id,total] of [['q046',4],['q047',3],
  ['q051',2],['q052',2],
  ['q053',3],['q054',3],
  ['q062',3],
  ['q001',2],
  ['q007',2],['q010',3],
  ['q011',2],['q015',2]]){
  const q=questions.find(q=>q.id===id);
  check(q?.level==='Easy' && q.correct.length===total,'easy multi-answer question: '+id);
 }
 const launcher=questions.find(q=>q.id==='q075' && q.prompt.includes('atto run'));
 check(launcher && launcher.correct.some(choice=>choice.includes('attoc')),'atto run answer names attoc');
 const rootQuestion=questions.find(q=>q.id==='q208');
 check(rootQuestion?.correct.some(answer=>answer.includes('runtime creates the root') && answer.includes('request to register Orders')),'lazy root creation trigger');
 for(const q of questions){
  check(!/(^|[^a-z])(?:worker|carrier)s?(?! (?:threads?|processes|process|actors?)(?![a-z]))(?![a-z])/i.test(JSON.stringify(q)),'identify the thread, process or actor in '+q.prompt);
  const choices=[...q.correct,...q.alternatives.map(([answer])=>answer)];
  if([...choices,q.explanation].some(text=>text.includes('logical invocation stack'))){
   check([...choices,q.explanation].some(text=>/logical invocation stacks?[*]/.test(text)) &&
     q.explanation.includes('\\n\\n* A logical invocation stack'),'invocation stack footnote for '+q.prompt);
  }
  check(q.correct.length && q.alternatives.length && choices.length>=3,'answer groups for '+q.prompt);
  check(choices.every(x=>x.trim()) && new Set(choices).size===choices.length,'unique choices for '+q.prompt);
 }
 function checkPaths(id,question,reveal){
  const rows=[...$(id).children], lines=question.diagram.split('\\n');
  check(rows.length===lines.length && rows.length>=2,'diagram paths for '+question.prompt);
  rows.forEach((row,index)=>{
   const cells=[...row.children];
   const [start,step,end]=lines[index].slice(2).split(' → ');
   check(cells.length===3 && cells[0].textContent===(reveal?start.slice(2,-2):question.scenarios?.[index]??start.slice(2,-2)) &&
     cells[1].textContent===(reveal?step.slice(1,-1):Array.isArray(question.predict)?question.predict[index]:question.predict) && cells[2].textContent===(reveal?end:'?'),'path content '+index);
   check(new Set(cells.map(x=>getComputedStyle(x).color)).size===3,'distinct diagram colors');
  });
  check(document.documentElement.scrollWidth<=innerWidth,'page overflow for '+question.prompt);
 }
 $('check').click();check($('feedback').textContent.includes('Choose'),'empty answer');
 check($('back').disabled,'first back disabled');
 for(let n=0;n<count;n++){
  check($('progress').textContent==='Question '+(n+1)+' of '+count,'progress');
  $('hint-box').open=true;check($('clue').textContent.length>0,'hint');
  const q=questions[n], choices=[...q.correct,...q.alternatives.map(([answer])=>answer)];
  check($('explanation-box').hidden&&!$('text-diagram').children.length,'solution hidden before grading');
  check(!$('marble-diagram'),'timeline hidden until grading');
  check(!$('path-box').open&&!$('case-box').open,'new question resets hints');
  $('path-box').open=true;
  checkPaths('hint-diagram',q,false);
  if(q.id==='q180') check(!/writer actor|fixed writer|direct write|host limits/i.test($('hint-diagram').textContent),'no permission solution before grading');
  $('case-box').open=true;
  check($('try-it').textContent===q.tryIt,'last clue matches question');
  if(q.correct.length===1){
   const answer=q.correct[0].toLowerCase();
   const labels=[...$('hint-diagram').querySelectorAll('strong,em')];
   check(labels.every(el=>el.textContent.trim().toLowerCase()!==answer),'hint reveals answer for '+q.prompt);
  }
  const sample=hintSamples.get(q.id);
  check($('hint-code').hidden===!sample,'hint sample visibility');
  if(sample){check($('hint-code').textContent===sample,'hint sample content');check($('hint-code').querySelector('.syntax-keyword'),'hint syntax highlighting');}
  const inputs=[...$('options').querySelectorAll('input')];
  if(choices.includes('checkpoint!'))check([...$('options').querySelectorAll('code')].some(x=>x.textContent==='checkpoint!'),'inline code checkpoint');
  if(choices.some(x=>x.includes('.attoi')))check([...$('options').querySelectorAll('code')].some(x=>x.textContent==='.attoi'),'inline code attoi option');
  if(choices.some(x=>x.includes('set p <- bob;')))check([...$('options').querySelectorAll('code')].some(x=>x.textContent==='set p <- bob;'),'inline code rebind arrow');
  const multi=q.correct.length>1;
  check($('options').querySelector('legend').textContent===(multi?'Choose your answer Select all that apply.':'Choose your answer'),'answer legend');
  check($('hint').hidden===multi,'no duplicate instructions');
  check(inputs.length===choices.length,'all options rendered');
  check($('difficulty').firstElementChild.textContent===difficultyLabels[q.level] && $('difficulty').querySelector('.scope').textContent.startsWith(references.status(q)),'difficulty follows question');
  for(const input of inputs){
    check(input.type===(q.correct.length>1?'checkbox':'radio'),'input type');
    const label=input.nextElementSibling.textContent;
    check(choices.includes(label),'rendered choice');
    if(q.correct.includes(label))input.click();
  }
  $('check').click();check($('feedback').textContent.startsWith('Correct!'),'score '+n);
  check(!$('explanation-box').hidden&&$('explanation').textContent.length>0,'explanation');
  $('explanation-box').open=true;
  check($('compare-choices').querySelectorAll('dd').length===q.alternatives.length,'all wrong choices explained');
  for(const name of ['hint-diagram','text-diagram']){
    const list=$(name), tools=list.previousElementSibling;
    const [start,prev,next,all]=tools.querySelectorAll('button');
    start.click(); next.click();
    check(list.querySelector('[aria-current=step]')===list.querySelector('em'),'step through '+name);
    prev.click(); all.click();
    check(!list.querySelector('[aria-current]'),'reset trace '+name);
  }
  check($('reference').querySelector('a')?.href.startsWith('https://github.com/atto-lang/'),'source link');
  check($('explanation').textContent===q.explanation,'explanation matches question');
  checkPaths('text-diagram',q,true);
  if(q===launcher){
    for(const id of ['question','clue','options','explanation','text-diagram']){
      check($(id).textContent.includes('attoc'),'atto run names attoc in '+id);
    }
  }
  const timeline=$('marble-diagram');
  check(!!timeline===!!q.marbles,'timeline visibility');
  check($('practice').hidden===!q.lab,'practice visibility');
  if(q.lab){
    const actorExample=q.lab[1].startsWith('define serial actor');
    if(actorExample) check(q.lab[1].includes('using state.read, state.write'),'declared state effects');
    const extra=actorExample?' The handler copies the message value into amount. It declares two effects. The write guard adds amount to the total. The read guard retrieves the updated total for printing.':'';
    check($('source').value===q.lab[1] && $('challenge').textContent===q.lab[0]+extra,'correct example');
    $('source').value='edited';$('source').dispatchEvent(new Event('input'));
    practice(q.lab);
    check($('source').value==='edited','keep practice edits on redraw');
    $('restore').click();
    check($('source').value===q.lab[1],'reset example');
  }
  check($('playback').hidden===!timeline,'timeline controls visibility');
  if(timeline){
    const steps=q.marbles.lanes[0].length-1;
    for(let n=1;n<=steps;n++){
      $('next-step').click();
      check($('events').textContent.startsWith('Step '+n+' of '+steps),'step count');
      check([...timeline.rows].every(row=>row.cells[n].classList.contains('now')),'event column');
    }
    check($('next-step').disabled && $('animate').textContent==='Replay','end of playback');
    $('prev-step').click();
    check(!$('next-step').disabled,'step back');
    $('overview').click();
    check(!timeline.querySelector('.now'),'restore all lanes');
    $('animate').click();check($('animate').textContent==='Pause','start timeline');
    $('animate').click();check($('animate').textContent==='Play','pause timeline');
  }
  if(timeline){
    check(timeline.caption.textContent===q.marbles.title,'timeline caption');
    const lanes=[...timeline.tBodies[0].rows];
    check(lanes.length===q.marbles.lanes.length,'timeline lane count');
    lanes.forEach((lane,index)=>{
      check(lane.cells.length===timeline.tHead.rows[0].cells.length,'aligned time steps');
      check(JSON.stringify([...lane.cells].map(c=>c.textContent))===JSON.stringify(q.marbles.lanes[index]),'timeline events');
      check(lane.querySelectorAll('span').length===q.marbles.lanes[index].slice(1).filter(Boolean).length,'one marble per event');
    });
    check(timeline.scrollWidth<=timeline.clientWidth+1,'timeline fits '+q.prompt);
  }
  check($('difficulty').querySelector('.level-'+q.level.toLowerCase()),'level styling');
  check($('tenant-process').hidden===(q.graphic!=='tenant-process'),'single process diagram visibility');
  if(q.graphic==='tenant-process')check(document.querySelectorAll('#tenant-process .actor-pair > div').length===2,'two tenants inside one process');
  if(q.graphic)check(!$(q.graphic).hidden,'supplementary graphic');
  check(!!$('placement-tables')===!!q.example?.startsWith('| '),'table visibility');
  if($('placement-tables')){
    const actual=[...$('placement-tables').querySelectorAll('tr')].map(row=>[...row.cells].map(c=>c.textContent));
    const expected=q.example.split('\\n').filter(line=>line && !line.startsWith('| ---'))
      .map(line=>line.slice(1,-1).split('|').map(value=>value.trim()));
    check(JSON.stringify(actual)===JSON.stringify(expected),'example table content for '+q.prompt);
  }
  check(!!$('supervision-tree')===!!q.example?.startsWith('- '),'tree visibility');
  for(const name of ['actor','rebind'])check($(name+'-diagram').hidden===(q.figure!==name),'supplementary figure');
  if(n===0){check(!$('edit').hidden,'edit available');$('edit').click();check(!$('check').disabled&&$('edit').hidden&&$('next').hidden,'editing unlocks');check([...$('options').querySelectorAll('input:checked')].length===q.correct.length,'edit preserves selections');$('check').click();check($('feedback').textContent.startsWith('Correct!'),'recheck correct');}
  const order=inputs.map(x=>x.value).join(',');
  $('next').click();
  if(n===0){$('back').click();check($('feedback').textContent.startsWith('Correct!'),'back restores feedback');check([...$('options').querySelectorAll('input')].map(x=>x.value).join(',')===order,'back preserves order');check($('check').disabled,'no double scoring');$('next').click();}
 }
 check(!$('result').hidden&&$('score').textContent.includes(count+' / '+count),'final score');
 const beforeRetry=questions.map(q=>q.prompt).join('|'),random=Math.random;
 Math.random=()=>0;$('retry').click();Math.random=random;
 check(!$('welcome').hidden && $('game').hidden,'retry returns to welcome');
 $('start').click();
 check(!$('game').hidden&&$('bar').value===0,'restart');
 checkTierOrder();
 check(questions.map(q=>q.prompt).join('|')!==beforeRetry,'retry reshuffles within tiers');
 for(let n=0;n<count;n++){
  const q=questions[n], inputs=[...$('options').querySelectorAll('input')];
  const right=inputs.filter(x=>q.correct.includes(x.nextElementSibling.textContent));
  // Edit redraws the choices in their original shuffled order.
  const clickChoice=x=>$('options').querySelectorAll('input')[Number(x.value)].click();
  const reasons=new Map(q.alternatives);
  for(const x of inputs.filter(x=>!right.includes(x))){
   clickChoice(x);
   check(!$('options').querySelector('.choice-reason'),'no feedback before grading');
   $('check').click();
   const notes=$('options').querySelectorAll('.choice-reason');
   const expected=reasons.get(x.nextElementSibling.textContent);
   check(expected?.trim() && notes.length===1 && notes[0].textContent===expected &&
     notes[0].closest('label').querySelector('input').value===x.value,'feedback matches shuffled choice: '+q.prompt);
   $('edit').click();
   check(!$('options').querySelector('.choice-reason'),'edit clears feedback');
   if(right.length>1)clickChoice(x);
  }
  const wrong=inputs.find(x=>!right.includes(x));
  clickChoice(wrong);
  $('check').click();
  check($('feedback').classList.contains('feedback-wrong'),'incorrect answer');
  check($('options').querySelectorAll('.choice-missed').length===right.length,'missed answers');
  check($('options').querySelector('.choice-wrong .choice-text'),'wrong choice');
  if(right.length>1){
   $('edit').click();
   clickChoice(wrong);
   clickChoice(right[0]);
   $('check').click();
   check($('feedback').classList.contains('feedback-partial'),'incomplete set');
   $('edit').click();
   clickChoice(wrong);
   for(const x of right.slice(1))clickChoice(x);
   $('check').click();
   check($('feedback').classList.contains('feedback-partial'),'extra incorrect choice');
   $('edit').click();
   clickChoice(wrong);
   $('check').click();
   check($('feedback').textContent==='Correct!','partial corrected');
  }
  $('next').click();
 }
 check($('score').textContent.startsWith(questions.filter(q=>q.correct.length>1).length+' / '),'score after edits');
 const missed=questions.filter(q=>q.correct.length===1);
 check($('misses').querySelectorAll('details').length===missed.length,'review lists final misses only');
 check($('misses').querySelectorAll('.complete').length===missed.length,'every miss has a completed diagram');
 check($('misses').querySelectorAll('a').length===missed.length,'every miss links to its source');
 check($('mastery').children.length===Object.keys(topicLabels).length,'all topics summarized');
 check($('points').textContent.includes((count-missed.length)+' / '+count),'total credit');
 $('retry-missed').click();
 check(questions.length===missed.length && questions.every(q=>missed.includes(q)),'retry only missed questions');
 check(!$('options').querySelector(':checked') && $('bar').value===0,'fresh retry');
 const multi=allQuestions.find(q=>q.correct.length===2 && q.alternatives.length===2);
 const incorrect=multi.alternatives.map(([a])=>a);
 check(credit(multi,[...multi.correct,...incorrect])===0,'selecting all earns zero');
 check(credit(multi,incorrect)===0,'credit cannot be negative');
 check(credit(multi,[multi.correct[0]])===.5,'partial selection');
 check(credit(multi,[...multi.correct,incorrect[0]])===.5,'incorrect selection penalty');
 learning.begin([multi]);
 const first=[...$('options').querySelectorAll('input')].find(x=>multi.correct.includes(x.nextElementSibling.textContent));
 first.click();
 $('pause').click();
 check(!$('resume').hidden && !$('welcome').hidden,'pause round');
 $('resume').click();
 check($('options').querySelector(':checked').value===first.value,'resume previous choice');
 $('check').click();
 check($('feedback').textContent.includes('0.5 / 1 point'),'partial feedback');
 $('next').click();
 check($('points').textContent.includes('0.5 / 1 point'),'partial points in total');
 check($('misses').querySelectorAll('details').length===1,'partial results need review');
 $('follow').click();
 check(questions.includes(multi) && new Set(questions).size===questions.length && questions.length===10,'follow-up targets weak questions');
 // Fresh learner, one partial answer. Follow-up should introduce nine
 // questions in that same topic, then a correction should replace the score.
 const confirmBefore=window.confirm;
 window.confirm=()=>true;
 $('pause').click();
 $('clear-progress').click();
 window.confirm=confirmBefore;
 check($('learning-panel').hidden && $('resume').hidden,'clear pause and topic scores');
 learning.begin([multi]);
 const chooseRight=()=>[...$('options').querySelectorAll('input')].filter(x=>multi.correct.includes(x.nextElementSibling.textContent));
 chooseRight()[0].click();$('check').click();$('next').click();
 check($('mastery').textContent.includes('50%'),'partial credit in mastery');
 $('follow').click();
 check(questions.length===10 && questions.includes(multi) && questions.every(q=>q.topic===multi.topic),'new practice in weak topic');
 learning.begin([multi]);
 chooseRight().forEach(x=>x.click());$('check').click();$('next').click();
 check($('mastery').textContent.includes('100%') && $('mastery').textContent.includes('1 of '),'correction replaces prior result');
 check($('retry-missed').hidden && $('misses').hidden,'perfect round needs no review');
 const setItemBefore=Storage.prototype.setItem;
 Storage.prototype.setItem=()=>{throw Error('storage unavailable')};
 learning.begin([multi]);
 $('pause').click();
 Storage.prototype.setItem=setItemBefore;
 check($('saved-note').textContent.includes('could not be saved') && !$('resume').hidden,'storage failure allows in-memory resume');
 // Sweep domain placement, mailbox policy, threads, live limits and delays.
 const actor=(name,domain,limit,messages)=>({name,domain,limit,messages});
 for(const policy of ['wait','reject'])for(const slots of [1,3])for(const delay of [0,2,4])
 for(const threads of [1,2,3])for(const limit of [1,2,4]){
   const actors=[actor('A','Shared',limit,6),actor('B','Shared',1,3),actor('C','Private C',2,4),actor('D','Tenant 1',3,5)];
   const sizes={'Shared':threads,'Private C':1,'Tenant 1':2};
   const frames=simulateActors(actors,sizes,slots,policy,delay);
   check(frames[0].running===0 && !frames.at(-1).live,'idle boundaries');
   for(const f of frames){
     const running=f.lanes.filter(l=>l.id);
     check(new Set(running.map(l=>l.id)).size===f.running,'one thread per invocation');
     check(running.length<=f.live,'running calls are live');
     for(const [domain,size] of Object.entries(sizes)){
       check(f.lanes.filter(l=>l.domain===domain).length===size,'pool size');
     }
     for(const lane of running){
       const owner=f.actors.find(a=>a.name===lane.id[0]);
       check(owner.domain===lane.domain && owner.calls.some(c=>c.id===lane.id),'authorized carrier and own stack');
     }
     for(const a of f.actors){
       check(a.mail.length<=slots && a.calls.length<=a.limit,'actor limits');
       const pending=a.calls.filter(c=>!c.next.startsWith('wrote'));
       const sent=actors.find(o=>o.name===a.name).messages;
       check(a.heap+pending.length+a.mail.length+a.waiting.length+a.rejected.length===sent,'account for all messages');
     }
   }
   for(const a of actors){
     const expected=policy==='wait'?a.messages:Math.min(slots,a.messages);
     const end=frames.at(-1).actors.find(o=>o.name===a.name);
     check(end.heap===expected && end.rejected.length===a.messages-expected,'correct private count');
     const actions=frames.flatMap(f=>f.lanes.filter(l=>l.id===a.name+'1').map(l=>[f.tick,l.action]));
     check(actions.length===(delay?2:1) && actions[0][1]==='Start','start exactly once');
     if(delay)check(actions[1][1]==='Resume'&&actions[1][0]>actions[0][0]+delay,'preserve wait across thread release');
   }
 }
 const single=simulateActors([actor('A','Shared',1,3),actor('B','Shared',1,2)],{Shared:1},2,'wait',2);
 check(single[1].lanes[0].id==='A1' && single[2].lanes[0].id==='B1','reuse released thread');
 check(single[2].actors[0].mail[0]==='A2' && single[2].actors[0].calls[0].id==='A1','serial suspension retains slot');
 check(single[2].running===1 && single[2].live===2,'concurrent versus parallel');
 check(single[4].actors[0].heap===1 && single[4].actors[1].heap===0,'no shared mutable count');
 const runLab=prediction=>{$('prediction').value=String(prediction);$('simulate').click();};
 for(const [preset,peak] of [1,3,1,3].entries()){
   $('scenarios').children[preset].click();
   runLab(peak);
   check(!$('trace').hidden && $('marbles').querySelector('table'),'trace generated');
   $('next-tick').click();
   check($('scrub').value==='1','step');
   $('previous-tick').click();
   check($('scrub').value==='0','previous');
   $('last-tick').click();
   check($('verdict').textContent.startsWith('Correct!'),'peak prediction '+preset);
   check($('lesson').textContent.includes('finished'),'resting state');
   $('first-tick').click();
   check($('scrub').value==='0' && $('previous-tick').disabled,'restart trace');
 }
 {
   check(references.entries.size===allQuestions.length,'one reference per question');
   check(references.status({})==='Reference unavailable','missing source is handled during display');
   const rust=allQuestions.find(q=>q.id==='q082');
   check(rust.predict[0].includes('ownership') && rust.predict[1].includes('shared reference'),'distinguish moving and sharing');
   check(!/Java service/.test(allQuestions.find(q=>q.id==='q217').scenarios.join(' ')),'keep the process layout for the answer');
   const runMemory=(op,allowed=true)=>{
     $('mem-op').value=op;
     $('mem-predict').value=allowed?'yes':'no';
     $('mem-apply').click();
     check($('mem-result').textContent.startsWith('Correct.'),'memory '+op+' '+$('mem-result').textContent);
   };
   runMemory('Read borrow');runMemory('Read borrow');runMemory('Move',false);
   runMemory('End borrow');runMemory('Mutable borrow',false);runMemory('End borrow');
   runMemory('Mutable borrow');runMemory('Write through borrow');runMemory('Release',false);runMemory('End borrow');
   runMemory('copy!!');
   check($('heaps').textContent.includes('Stop #1 · visits 2') && $('heaps').textContent.includes('Stop #6 · visits 2'),'complete deep copy');
   runMemory('Mutable borrow');runMemory('Write through borrow');runMemory('End borrow');
   check($('heaps').textContent.includes('Stop #1 · visits 2') && $('heaps').textContent.includes('Stop #6 · visits 3'),'independent write');
   runMemory('Move');
   check($('owner').value==='B' && !$('heaps').textContent.includes('p4A'),'old binding consumed');
   runMemory('Retire actor');
   check($('mem-stats').textContent.includes('3 live objects · 3 reclaimed'),'private heap retirement');
   $('owner').value='A';$('owner').onchange();
   runMemory('copy!',false);
   $('freeze').checked=true;runMemory('copy!');runMemory('Mutable borrow',false);
   check($('mem-stats').textContent.startsWith('4 live'),'only root duplicated');
   runMemory('Release');runMemory('Release');
   check($('mem-stats').textContent.startsWith('0 live objects · 7 reclaimed'),'last owner releases subtree');
   runMemory('Allocate');
   const act=(id,op)=>{$(id+'-op').value=op;$(id+'-run').click();return $(id+'-result').textContent;};
   const generations=()=>[...$('tree-state').querySelectorAll('article')].slice(1).map(e=>e.textContent.includes('Generation 2')?'2':'1').join('');
   for(const [strategy,expected] of [['one','121'],['rest','122'],['all','222']]){
     $('tree-reset').click();$('span').value=strategy;
     act('tree','crash');check(generations()===expected,'restart span '+strategy);
     check(act('tree','late').includes('Dropped'),'drop stale reply');
     act('tree','crash');check(act('tree','crash').includes('escalates'),'local restart budget');
   }
   for(const [policy,op] of [['permanent','shutdown'],['temporary','crash'],['transient','normal']]){
     $('tree-reset').click();$('restart').value=policy;
     check(act('tree',op).includes('stays stopped'),'respect child policy');
   }
   act('route','start');act('route','send');
   check(act('route','cached').includes('rejected'),'reject while fenced');
   act('route','publish');
   check($('route-state').textContent.includes('Items · 4') && act('route','cached').includes('rejected'),'stale authority denied');
   act('route','refresh');act('route','cached');
   check($('route-state').textContent.includes('Items · 5'),'update new owner');
   for(const op of ['checkpoint','add','fork','move','crash','restore'])act('recover',op);
   check($('recover-state').textContent.includes('Cart-42 · Host B') && $('recover-state').textContent.includes('Live items · 3') && $('recover-state').textContent.includes('Live items · 4'),'saved state and fork remain distinct');
   $('target-cart').selectedIndex=1;act('recover','add');
   check($('recover-state').textContent.includes('Live items · 5'),'fork accepts independent mail');

   const originalConfirm=window.confirm;
   window.confirm=()=>true;
   $('clear-progress').click();
   const now=Date.now;
   let simulated=now();
   const initialTime=simulated; Date.now=()=>simulated;
   const reviewQuestion=allQuestions[0];
   learning.begin([reviewQuestion]);
   for(const interval of [1,3,7,30,30,1]){
     for(const x of $('options').querySelectorAll('input')){
       if(reviewQuestion.correct.includes(x.nextElementSibling.textContent)!==(interval===1 && simulated!==initialTime)) x.click();
     }
     $('check').click();$('next').click();
     const record=JSON.parse(localStorage.getItem('atto.quiz.v1')).reviews[0];
     check(record[2]===simulated+interval*86400000,'next review at '+interval+' days');
     $('retry').click();
     simulated=record[2];
     window.dispatchEvent(new Event('focus'));
     check(!$('due-start').hidden,'due review becomes available');
     $('due-start').click();
     check(questions.length===1 && questions[0]===reviewQuestion,'due set');
   }
   Date.now=now;
   window.confirm=originalConfirm;
 }
 document.body.dataset.quizTest='PASS';
}catch(e){document.body.dataset.quizTest='FAIL';document.body.append(document.createTextNode(e.stack));}
`;
for(const width of [360,500,1100])test('Chromium completes quiz, diagrams, scoring and restart at '+width+'px',async t=>{
 const files=new Map();
 for(const [path,type] of [['quiz/index.html','text/html'],['quiz/quiz.js','text/javascript'],['quiz/progress.js','text/javascript'],['quiz/references.js','text/javascript'],['quiz/study.js','text/javascript'],['quiz/memory.js','text/javascript'],['quiz/lifecycle.js','text/javascript'],['quiz/exercises.js','text/javascript'],['quiz/practice.js','text/javascript'],['quiz/guide.js','text/javascript'],['quiz/workshop.js','text/javascript'],['quiz/lessons.js','text/javascript'],['quiz/projects.js','text/javascript'],['quiz/studio.css','text/css'],['quiz/scheduler.js','text/javascript'],['quiz/scheduler.css','text/css'],['quiz/quiz.css','text/css'],['quiz/actor-execution.svg','image/svg+xml'],['quiz/tenant-security.svg','image/svg+xml'],['quiz/rebind.svg','image/svg+xml'],['assets/site.css','text/css']]){
  let bytes=await readFile(join(root,path));
  if(path==='quiz/index.html')bytes=Buffer.from(bytes.toString().replace('</body>','<script defer src="driver.js"></script></body>'));
  files.set('/'+path,[bytes,type]);
 }
 files.set('/quiz/driver.js',[driver,'text/javascript']);
 const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const item=files.get(path==='/quiz/'?'/quiz/index.html':path);
  if(!item){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':item[1]});res.end(item[0]);
 });
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
 t.after(()=>new Promise(ok=>server.close(ok)));
 const profile=await mkdtemp(join(tmpdir(),'atto-quiz-'));
 try{
  const {stdout}=await run(process.env.CHROME_BIN||'google-chrome',['--headless','--window-size='+width+',900','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--user-data-dir='+profile,'--dump-dom','http://127.0.0.1:'+server.address().port+'/quiz/'],{timeout:120000,maxBuffer:1024*1024});
  assert.match(stdout,/data-quiz-test="PASS"/,stdout.slice(-3000));
 }finally{await rm(profile,{recursive:true,force:true})}
});
