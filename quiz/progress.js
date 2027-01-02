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
    for (const [index, ids, selection, graded, hint, explanation, path, extra] of saved.states) {
      const q = order[index];
      if (!q) continue; // A removed or substantially revised item.
      const choices = decode(q, ids), selected = decode(q, selection);
      if (choices.length !== answers(q).length || (graded && !selected.length) ||
          (q.correct.length === 1 && selected.length > 1)) throw Error();
      states.set(round.indexOf(q), {choices, selected, graded: !!graded, hint: !!hint,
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
  function schedule(q,now) {
    const old=reviews.get(q);
    if(score(q)<1)reviews.set(q,{stage:0,due:now+day});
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
          return [n, encode(q, s.choices), encode(q, s.selected), s.graded, s.hint, s.explanation, s.path, s.extra];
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
    const rules=[
      [/dedicated (?:OS|worker) thread|one (?:operating-system )?thread per actor|each actor.*thread|own operating-system thread|thread must sit idle|separate thread-pool for each actor|blocked thread to every request/i,
       "A waiting receive keeps its stack while another actor can use the carrier thread.", "cart-lab","Suspend Cart and run Search"],
      [/other actor’s heap|mutable heap shared|heap.*shared|share.*mutable.*(?:list|heap|memory)|shared-memory threads|own heap finds|copy the buffer reference/i,
       "An address belongs to one actor. Moving ownership and copying a graph have different effects on existing references.","ownership","Trace the references"],
      [/parallel.*single thread|handling GetCount on a second|always run in parallel|automatically.*parallel|same worker thread/i,
       "Overlapping requests may be waiting. Simultaneous execution needs eligible threads and available receive slots.","scheduler","Compare serial and parallel work"],
      [/private thread-pool alone|private heap alone|permission.*file|choose its own memory limit|requested the endpoint without|sets its upload path/i,
       "A private heap protects state. The host still checks each resource request.","grants","Try granting and revoking access"]
    ];
    for(const [pattern,explanation,lab,label] of rules){
      let count=0;
      for(const [q,answers] of latest){
        if(q.alternatives.some(([a])=>answers.includes(a)&&pattern.test(a)))count++;
      }
      if(count<2)continue;
      const p=line(panel,"p","In "+count+" questions you chose a related distractor. "+explanation+" ");
      line(p,"a",label).href="#"+lab;
    }
  }
  function dashboard() {
    dueReview();
    $("resume").hidden = !paused;
    if (paused) $("resume").textContent = "Resume question " + (paused.at + 1) + " of " + paused.round.length;
    $("learning-panel").hidden = !latest.size;
    $("clear-progress").hidden = !latest.size && !paused;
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
      line(item, "span", seen.length ? Math.round(mean * 100) + "%" : "Untried");
      const bar = line(item, "meter", "");
      bar.value = mean;
      bar.setAttribute("aria-label", label + " mastery");
      line(item, "small", seen.length + " of " + pool.length + " tried");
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
    last.forEach((q,n) => {latest.set(q,history.get(n).selected); schedule(q,now);});
    write();
    dashboard();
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
    if (!confirm("Clear all quiz results and any unfinished round in this browser?")) return;
    clearTimeout(timer);
    latest.clear();
    reviews.clear();
    last = [];
    paused = null;
    history.clear();
    try { localStorage.removeItem(storageKey); }
    catch { notice("Browser storage is unavailable. Only this tab was cleared."); }
    home();
  };
  load();
  dashboard();
  return {begin, changed, complete, home, tried:q=>latest.has(q)};
})();
