"use strict";

// Each correct choice earns an equal part of 1. Each wrong choice costs
// an equal part of 1. Checking every box therefore earns exactly zero.
function credit(q, selected) {
  const hits = selected.filter(answer => q.correct.includes(answer)).length;
  return Math.max(0, hits / q.correct.length - (selected.length - hits) / q.alternatives.length);
}
const points = value => Number(value.toFixed(2));

const learning = (() => {
  const storageKey = "atto.quiz.v1";
  // V1 saved the complete prompt and all choices as the key. Keep a compact
  // lookup for those original keys. New saves only use a permanent ID and
  // a version, so editing prose does not reset a learner's entire round.
  const answers = q => [...q.correct, ...q.alternatives.map(([a]) => a)];
  const keys = new Map(allQuestions.map(q => [q, q.id+"."+(q.version ?? 1)]));
  const byKey = new Map(allQuestions.map(q => [keys.get(q), q]));
  const legacy = new Map(allQuestions.filter(q => !q.version).map(q => [q.legacy, q]));
  function lookup(key) {
    if (typeof key !== "string") return;
    if (!key.startsWith("[")) return byKey.get(key);
    let hash=5381;
    for (let n=0;n<key.length;n++) hash=(hash*33)^key.charCodeAt(n);
    return legacy.get((hash>>>0).toString(36));
  }
  const latest = new Map();
  let last = [], paused = null, timer, active = false, assessment = false;

  function encode(q, list) {
    const choices = answers(q);
    return list.map(a => choices.indexOf(a));
  }
  function decode(q, ids) {
    const choices = answers(q);
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length ||
        !ids.every(n => Number.isInteger(n) && n >= 0 && n < choices.length)) throw Error();
    return ids.map(n => choices[n]);
  }
  function restoreRound(saved) {
    if (!Number.isInteger(saved.at) || saved.at<0 || saved.at>=saved.order.length) throw Error();
    const order = saved.order.map(lookup);
    const round = order.filter(Boolean);
    if (!round.length || new Set(round).size !== round.length) throw Error();
    const states = new Map();
    for (const [index, ids, selection, graded, hint, explanation, path, extra, first] of saved.states) {
      const q = order[index];
      if (!q) continue; // A removed or substantially revised item.
      const choices = decode(q, ids), selected = decode(q, selection);
      if (choices.length !== answers(q).length || (graded && !selected.length) ||
          (q.correct.length === 1 && selected.length > 1)) throw Error();
      states.set(round.indexOf(q), {choices, selected, graded: !!graded, hint: !!hint,
        first: first ? decode(q,first) : graded ? [...selected] : undefined,
        explanation: !!explanation, path: !!path, extra: !!extra});
    }
    const at = Math.min(round.length-1, order.slice(0,saved.at).filter(Boolean).length);
    if (round.slice(0, at).some((_, n) => !states.get(n)?.graded)) throw Error();
    if (order.length!==round.length) notice("Some questions changed. Your other answers are still saved.");
    return {round, at, states, assessment: saved.assessment===true};
  }
  function notice(message) {
    $("saved-note").textContent = message;
  }
  // Store the next review per distinct question. Retrying before the due
  // date can repair a miss but cannot skip multiple intervals in one day.
  const reviews = new Map();
  const intervals = [1,3,7,30];
  const day = 86400000;
  function schedule(q,now,first) {
    const old=reviews.get(q);
    if(score(q)<1 || first<1)reviews.set(q,{stage:0,due:now+day});
    else if(!old || old.due<=now){
      const stage=old ? Math.min(old.stage+1,intervals.length-1) : 0;
      reviews.set(q,{stage,due:now+intervals[stage]*day});
    }
  }
  function dueReview(now=Date.now()) {
    const queue=[...reviews.keys()].sort((a,b)=>reviews.get(a).due-reviews.get(b).due);
    const due=queue.filter(q=>reviews.get(q).due<=now);
    $("due-note").hidden=!queue.length;
    $("due-start").hidden=!due.length;
    if(!queue.length)return;
    const next=new Date(reviews.get(queue[0]).due).toLocaleString();
    $("due-note").textContent=(due.length ? due.length+" due for review. " : "Next review · "+next+". ")+
      "Review after 1, 3, 7 and 30 days. A missed answer returns tomorrow. Correct answers at the last stage repeat every 30 days.";
    $("due-start").textContent="Review due questions ("+Math.min(10,due.length)+")";
    $("due-start").onclick=()=>begin(due.slice(0,10));
  }
  window.addEventListener("focus",()=>dueReview());
  setInterval(()=>{if(!active)dueReview();},60000);
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      if (!data) return;
      for (const [key, ids] of data.latest) {
        const q = lookup(key);
        if (q && ids.length) latest.set(q, decode(q, ids));
      }
      for(const [key,stage,due] of data.reviews||[]){
        const q=lookup(key);
        if(latest.has(q) && Number.isInteger(stage) && intervals[stage] && Number.isFinite(due))reviews.set(q,{stage,due});
      }
      for (const q of latest.keys()) if(!reviews.has(q))reviews.set(q,{stage:0,due:Date.now()});
      last = data.last.map(lookup).filter(q => latest.has(q));
      if (data.paused) paused = restoreRound(data.paused);
    } catch {
      notice("Some saved progress could not be restored. You can still take a new quiz.");
    }
  }
  function write() {
    clearTimeout(timer);
    try {
      const snapshot = active ? {round: questions, at: i, states: history, assessment} : paused;
      const saved = snapshot && {
        order: snapshot.round.map(q => keys.get(q)), at: snapshot.at, assessment: snapshot.assessment,
        states: [...snapshot.states].map(([n, s]) => {
          const q = snapshot.round[n];
          return [n, encode(q, s.choices), encode(q, s.selected), s.graded, s.hint, s.explanation, s.path, s.extra, s.first && encode(q,s.first)];
        })
      };
      localStorage.setItem(storageKey, JSON.stringify({
        latest: [...latest].map(([q, selected]) => [keys.get(q), encode(q, selected)]),
        reviews: [...reviews].map(([q,r])=>[keys.get(q),r.stage,r.due]),
        last: last.map(q => keys.get(q)), paused: saved
      }));
    } catch {
      notice("Progress could not be saved. Keep this tab open to continue.");
    }
  }
  function changed() {
    if (!active) return;
    clearTimeout(timer);
    timer = setTimeout(write, 180);
  }
  function saveCurrent() {
    if (active) { saveView(); changed(); }
  }
  $("options").addEventListener("change", saveCurrent);
  for (const id of ["hint-box", "path-box", "case-box", "explanation-box"]) $(id).addEventListener("toggle", saveCurrent);
  window.addEventListener("pagehide", () => {
    if (active) { saveView(); write(); }
  });

  const score = q => credit(q, latest.get(q));
  function stats(topic) {
    const pool = inTopic(topic);
    const seen = pool.filter(q => latest.has(q));
    const mean = seen.length ? seen.reduce((sum,q) => sum + score(q), 0) / seen.length : 0;
    return {pool, seen, mean};
  }
  function followUp() {
    const recent = new Set(last);
    const misses = shuffle([...latest.keys()].filter(q => score(q) < 1));
    misses.sort((a,b) => Number(recent.has(b)) - Number(recent.has(a)) || score(a) - score(b));
    const topics = Object.keys(topicLabels).map(stats).filter(t => t.seen.length).sort((a,b) => a.mean - b.mean);
    const unseen = topics.flatMap(t => shuffle(t.pool.filter(q => !latest.has(q))));
    const picked = [...misses.slice(0,5), ...unseen, ...misses.slice(5,10)].slice(0,10);
    return difficultyOrder.flatMap(level => picked.filter(q => q.level === level));
  }

  function line(parent, tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function review(missed) {
    const list = $("misses");
    list.replaceChildren();
    list.hidden = !missed.length;
    $("retry-missed").hidden = !missed.length;
    if (!missed.length) return;
    line(list, "summary", "Review missed questions (" + missed.length + ")");
    for (const q of missed) {
      const row = line(list, "details", "");
      line(row, "summary", q.prompt);
      const selected = latest.get(q);
      line(row, "strong", points(score(q)) + " / 1 point");
      for (const [answer, why] of q.alternatives) {
        if (selected.includes(answer)) line(row, "p", "You chose “" + answer + "”. " + why);
      }
      line(row, "h4", "Correct answers");
      const correct = line(row, "ul", "");
      for (const answer of q.correct) line(correct, "li", (selected.includes(answer) ? "Selected · " : "Missed · ") + answer);
      formatCode(line(row, "p", ""), q.explanation);
      const paths = line(row, "ul", "");
      paths.className = "paths complete";
      paths.setAttribute("aria-label","Completed paths");
      renderDiagram(paths, q, true);
      references.explain(q, line(row, "p", ""));
    }
  }
  function patterns(){
    const panel=$("patterns");
    panel.replaceChildren();
    // Count distinct questions, once each. A later corrected response removes the signal.
    // Keys use the permanent question ID and the original alternative index,
    // never a display position or words that might change during editing.
    const rules=[
      ["001.1 046.0 048.0 048.1 061.1 121.1 155.0",
       "A paused receive keeps its own stack. Another actor can use the worker thread.", "cart-lab","Suspend Cart and run Search"],
      ["026.0 026.1 031.0 031.1 046.1 059.1 074.0 115.0 135.0",
       "Sharing a thread does not give one actor access to another actor’s memory.","ownership","Trace the references"],
      ["009.0 061.0 064.1 087.1 152.0 155.2",
       "A paused handler can occupy a receive slot without using a worker thread.","scheduler","Compare serial and parallel work"],
      ["068.0 068.1 079.1 120.0 128.0 128.1 178.0 178.1 180.0 180.1 180.2",
       "Names, worker threads and private heaps do not grant file access. Check what the host allows.","grants","Try granting and revoking access"],
      ["207.0 207.1 208.1 208.2 210.0 210.1",
       "Check who can supervise a child before starting it.","supervise","Choose a supervisor"]
    ];
    for(const [tags,explanation,lab,label] of rules){
      const keys=new Set(tags.split(" ").map(tag=>"q"+tag));
      let count=0;
      for(const [q,answers] of latest){
        if(q.alternatives.some(([a],n)=>answers.includes(a)&&keys.has(q.id+"."+n)))count++;
      }
      if(count<2)continue;
      const p=line(panel,"p","In "+count+" questions your answers suggest the same misunderstanding. "+explanation+" ");
      line(p,"a",label).href="#"+lab;
    }
  }
  function dashboard() {
    dueReview();
    $("resume").hidden = !paused;
    if (paused) $("resume").textContent = "Resume question " + (paused.at + 1) + " of " + paused.round.length;
    $("learning-panel").hidden = !latest.size;
    $("clear-progress").hidden = !latest.size && !paused && !notebook.hasData();
    if (!latest.size) return;
    const total = last.reduce((sum,q) => sum + score(q), 0);
    $("points").textContent = "Last round · " + points(total) + " / " + last.length + (last.length === 1 ? " point" : " points") + " including partial credit";
    $("points").hidden = !last.length;
    const missed = last.filter(q => score(q) < 1);
    review(missed);
    patterns();
    $("retry-missed").onclick = () => begin(shuffle([...missed]));
    const next = followUp();
    $("follow").hidden = !next.length;
    $("follow-note").hidden = !next.length;
    $("follow").textContent = "Start personalized quiz (" + next.length + ")";
    $("follow").onclick = () => begin(next);
    const grid = $("mastery");
    grid.replaceChildren();
    for (const [topic, label] of Object.entries(topicLabels)) {
      const {pool, seen, mean} = stats(topic);
      const item = line(grid, "div", "");
      line(item, "strong", label);
      const retained = seen.filter(q => reviews.get(q)?.stage > 0 && reviews.get(q).due > Date.now());
      line(item, "span", seen.length ? retained.length+" / "+pool.length : "Untried");
      const bar = line(item, "meter", "");
      bar.value = retained.length / pool.length;
      bar.setAttribute("aria-label", label + " retained after review");
      line(item, "small", seen.length + " of " + pool.length + " tried" +
        (seen.length ? " · "+Math.round(mean*100)+"% accuracy on those tried" : ""));
    }
  }
  function home() {
    $("game").hidden = $("result").hidden = true;
    $("welcome").hidden = false;
    dashboard();
    $(paused ? "resume" : "start").focus();
  }
  function begin(round, saved, assess = false) {
    if (paused && !saved && !confirm("Replace the unfinished quiz? Completed results will stay saved.")) return;
    paused = null;
    active = true;
    assessment = saved?.assessment ?? assess;
    questions.splice(0, questions.length, ...round);
    i = saved?.at ?? 0;
    history.clear();
    if (saved) for (const [n, state] of saved.states) history.set(n, state);
    $("learning-panel").hidden = $("welcome").hidden = $("result").hidden = true;
    $("game").hidden = false;
    show();
    changed();
    return true;
  }
  function complete() {
    active = false;
    $("next-project").hidden = !assessment;
    last = [...questions];
    const now=Date.now();
    let first = 0, final = 0;
    const categories = {Concepts:[0,0],Architecture:[0,0]};
    last.forEach((q,n) => {
      const state=history.get(n);
      const initial=credit(q,state.first ?? state.selected);
      latest.set(q,state.selected);
      first += initial;
      final += score(q);
      schedule(q,now,initial);
      const area=["recovery","security","building","platforms"].includes(q.topic) ? "Architecture" : "Concepts";
      categories[area][0]+=initial;
      categories[area][1]++;
    });
    $("first-score").textContent="First check · "+points(first)+" / "+last.length+
      " points. After edits · "+points(final)+" / "+last.length+" points.";
    $("back-lesson").hidden = !last.every(q=>notebook.get("lesson-ids")?.includes?.(q.id));
    if(assessment)notebook.save("assessment",{categories});
    report();
    write();
    dashboard();
  }
  // The assessment keeps the first check separate from later practice.
  function report(){
    const panel=$("competencies"), record=notebook.get("assessment");
    panel.replaceChildren();
    panel.hidden=!record?.categories;
    if(panel.hidden)return;
    line(panel,"h3","Latest assessment · first check");
    for(const label of ["Concepts","Architecture"]){
      const pair=record.categories[label];
      if(Array.isArray(pair))line(panel,"p",label+" · "+points(Number(pair[0]))+" / "+Number(pair[1])+" points");
    }
    for(const [key,name,route] of [["prediction","Predict program output","examples"],["debug","Repair the discount","repair"],["cart","Complete the Cart project","project"]]){
      const row=line(panel,"p","");
      const link=line(row,"a",name);
      link.href="#"+route;
      link.onclick=()=>window.dispatchEvent(new CustomEvent("assessment-practice",{detail:key}));
      row.append(record[key]?" · Passed":" · To do");
    }
  }
  function passed(key){
    const record=notebook.get("assessment");
    if(record?.categories){
      notebook.save("assessment",{...record,[key]:true});
      report();
    }
  }
  $("assess").onclick = () => {
    const round = Object.keys(topicLabels).flatMap(topic => {
      const pool = shuffle(inTopic(topic));
      const first = pool.find(q=>q.correct.length===1) ?? pool[0];
      const second = pool.find(q=>q.correct.length>1 && q!==first) ?? pool.find(q=>q!==first);
      return [first,second];
    });
    begin(shuffle(round), null, true);
  };
  $("pause").onclick = () => {
    saveView();
    stopRun();
    pauseTimeline();
    active = false;
    paused = {round: [...questions], at: i, states: new Map(history), assessment};
    write();
    home();
  };
  $("resume").onclick = () => begin(paused.round, paused);
  $("clear-progress").onclick = () => {
    if (!confirm("Clear quiz results, unfinished rounds, saved code and projects in this browser?")) return;
    clearTimeout(timer);
    latest.clear();
    reviews.clear();
    last = [];
    paused = null;
    history.clear();
    try { notebook.clear(); localStorage.removeItem(storageKey); }
    catch { notice("Browser storage is unavailable. Only this tab was cleared."); }
    window.dispatchEvent(new Event("clear-practice"));
    report();
    home();
  };
  load();
  report();
  dashboard();
  return {begin, changed, complete, home, passed, tried:q=>latest.has(q)};
})();
