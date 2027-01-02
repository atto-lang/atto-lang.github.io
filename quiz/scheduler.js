"use strict";

// The model is pure so experiments can replay exactly, including every
// pending send, suspended receive and carrier-thread assignment.
function simulateActors(config, pools, capacity, policy, delay) {
  const actors = config.map(({name, domain, limit, messages}) => {
    const burst = Array.from({length:messages}, (_, n) => name + (n + 1));
    const overflow = burst.slice(capacity);
    return {name, domain, limit, heap:0, calls:[], mail:burst.slice(0,capacity),
      waiting:policy === "wait" ? overflow : [], rejected:policy === "reject" ? overflow : []};
  });
  const groups = Object.entries(pools).map(([domain, size]) => ({
    domain, size, cursor:0, members:actors.filter(a => a.domain === domain)
  }));
  const frames = [];
  const unfinished = a => a.calls.length + a.mail.length + a.waiting.length;
  const bound = actors.reduce((n,a) => n + unfinished(a) + delay + 1, 2);
  for (let tick = 0; ; tick++) {
    if (tick > bound) throw Error("No eligible thread for pending work");
    const lanes = [];
    if (tick) {
      for (const a of actors) {
        a.calls = a.calls.filter(c => c.state !== "Done");
        while (a.mail.length && a.calls.length < a.limit) {
          a.calls.push({id:a.mail.shift(), ready:tick, state:"Start"});
          if (a.waiting.length) a.mail.push(a.waiting.shift());
        }
      }
    }
    for (const group of groups) {
      const {members, size, domain} = group;
      for (let n = 1; n <= size; n++) {
        const lane = {domain, thread:n};
        lanes.push(lane);
        for (let k = 0; k < members.length; k++) {
          const a = members[group.cursor];
          group.cursor = (group.cursor + 1) % members.length;
          const c = a.calls.find(call => call.ready <= tick && call.state !== "Done");
          if (!c) continue;
          lane.id = c.id;
          lane.action = c.state;
          if (c.state === "Start" && c.id === a.name + "1" && delay) {
            c.ready = tick + delay + 1;
            c.state = "Resume";
          } else {
            // Each increment takes a separate critical-write guard.
            a.heap++;
            c.state = "Done";
          }
          break;
        }
      }
    }
    const snapshots = actors.map(a => ({
      ...a, mail:[...a.mail], waiting:[...a.waiting],
      calls:a.calls.map(c => {
        const lane = lanes.find(l => l.id === c.id);
        const work = lane ? lane.action + " on thread " + lane.thread :
          c.ready > tick ? "I/O wait until tick " + c.ready : "Ready for a thread";
        const next = c.state === "Done" ? "wrote +1, return" :
          c.state === "Resume" ? "saved +1, update after I/O" : "read message";
        return {id:c.id, work, next};
      })
    }));
    frames.push({tick, lanes, actors:snapshots, running:lanes.filter(l => l.id).length,
      live:snapshots.reduce((n,a) => n + a.calls.length, 0)});
    // The final frame shows all completed writes. This boundary retires
    // those stacks without implying another unit of processing.
    if (actors.every(a => !unfinished(a))) break;
  }
  return frames;
}

(() => {
  const el = id => document.getElementById(id);
  const lab = el("scheduler");
  function add(parent, tag, text, style) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (style) node.className = style;
    parent.append(node);
    return node;
  }
  const scenarios = [
    ["A1 pauses for I/O. Can B use the same thread while A2 waits behind A1?", 1, 2, "wait", 2, [[0,1,3],[0,1,2]]],
    ["Compare A’s one live receive with B’s three. Try reducing the shared thread-pool to one thread.", 3, 3, "wait", 2, [[0,1,3],[0,3,3]]],
    ["Four senders compete for one mailbox slot. Compare waiting with rejection. Which messages ever reach the heap?", 2, 1, "wait", 2, [[0,1,4]]],
    ["Each thread-pool has one carrier thread. C and D belong to the same tenant. Move D to tenant 2 and compare the peak.", 1, 3, "wait", 2, [[0,1,2],[1,1,2],[2,1,2],[2,1,2]]]
  ];
  const domains = ["Shared", "Isolated", "Tenant 1", "Tenant 2"];
  const names = "ABCD";
  const sizes = new Map();
  let config, pools, baseline, trace, index, timer, prediction;
  function field(parent, label, options, value, change) {
    const select = add(add(parent,"label",label),"select");
    options.forEach((text,n) => select.add(new Option(text,n)));
    select.selectedIndex = value;
    select.onchange = () => change(select.selectedIndex);
    return select;
  }
  function domainName(a) {
    return a.domain === 1 ? "Private " + a.name : domains[a.domain];
  }
  function invalidate() {
    stop();
    el("trace").hidden = true;
    el("prediction").value = "";
    const count = config.reduce((n,a) => n + a.messages,0);
    const overflow = config.reduce((n,a) => n + Math.max(0,a.messages - Number(el("capacity").value)),0);
    const outcome = el("policy").value === "wait" ? "waiting outside" : "rejected";
    el("load").textContent = count + " sends at tick 0 · " + (count - overflow) + " queued · " + overflow + " " + outcome;
  }
  function budgets() {
    pools = {};
    el("pools").replaceChildren();
    for (const name of new Set(config.map(domainName))) {
      pools[name] = sizes.get(name) || baseline;
      field(el("pools"), name, ["1 thread","2 threads","3 threads","4 threads","5 threads","6 threads","7 threads","8 threads"], pools[name]-1, n => {
        sizes.set(name,n+1);
        budgets();
      });
    }
    const select = el("prediction");
    select.replaceChildren(new Option("Make a prediction",""));
    const max = config.reduce((sum,a) => sum+a.messages,0);
    for (let n=1; n<=max; n++) select.add(new Option(n,n));
    invalidate();
  }
  function actorRows() {
    el("actors").replaceChildren();
    config.forEach((a,n) => {
      const row = add(el("actors"),"div",undefined,"actor");
      row.setAttribute("role","group");
      row.setAttribute("aria-label","Actor " + a.name);
      add(row,"b","Actor " + a.name,"a"+n);
      field(row,"Execution class",["Shared","Isolated","Untrusted · 1","Untrusted · 2"],a.domain, value => {
        a.domain = value;
        budgets();
      });
      const mode = field(row,"Receive mode",["Serial","Non-serial"],a.serial ? 0 : 1, value => {
        a.serial = !value;
        a.limit = value ? 3 : 1;
        limit.disabled = !value;
        limit.selectedIndex = a.limit-1;
        invalidate();
      });
      const limit = field(row,"Live limit",[1,2,3,4],a.limit-1, value => {
        a.limit = value+1;
        invalidate();
      });
      limit.disabled = !mode.selectedIndex;
      field(row,"Messages",[1,2,3,4,5,6],a.messages-1,value => {
        a.messages = value+1;
        invalidate();
      });
    });
    el("add-actor").disabled = config.length === 4;
    el("drop-actor").disabled = config.length === 1;
    budgets();
  }
  function preset(n) {
    const [guide, threads, slots, policy, delay, actors] = scenarios[n];
    sizes.clear();
    baseline = threads;
    config = actors.map(([domain,limit,messages],i) => ({name:names[i],domain,limit,messages,serial:limit === 1}));
    el("guide").textContent = guide;
    el("capacity").value = slots;
    el("policy").value = policy;
    el("delay").value = delay;
    for (const b of el("scenarios").children) b.setAttribute("aria-pressed",Number(b.dataset.case) === n);
    actorRows();
  }
  for (const b of el("scenarios").children) b.onclick = () => preset(Number(b.dataset.case));
  el("add-actor").onclick = () => {
    config.push({name:names[config.length],domain:0,limit:1,messages:2,serial:true});
    actorRows();
  };
  el("drop-actor").onclick = () => { config.pop(); actorRows(); };
  for (const id of ["capacity","policy","delay"]) el(id).onchange = invalidate;
  function customized() {
    for (const button of el("scenarios").children) button.setAttribute("aria-pressed",false);
    el("guide").textContent = "Custom experiment · Which actor can start another receive while its first call waits? Compare live calls with running handlers.";
  }
  for (const id of ["actors","pools","capacity","delay","policy"]) el(id).addEventListener("change",customized);
  for (const id of ["add-actor","drop-actor"]) el(id).addEventListener("click",customized);
  el("prediction").onchange = () => { stop(); el("trace").hidden = true; };

  function diagram() {
    el("marbles").replaceChildren();
    const table = add(el("marbles"),"table");
    const header = table.createTHead().insertRow();
    add(header,"th","Tick →");
    for (const f of trace) {
      const b = add(add(header,"th"),"button",f.tick);
      b.setAttribute("aria-label","Inspect tick " + f.tick);
      b.onclick = () => seek(f.tick);
    }
    const body = table.createTBody();
    const control = body.insertRow();
    control.id = "control-line";
    const heading = add(control,"th","Control loop");
    heading.scope = "row";
    add(heading,"small","Host work");
    for (const frame of trace) {
      const wake = frame.lanes.filter(l=>l.action==="Resume").map(l=>l.id);
      const label = !frame.tick ? "Route mail" : wake.length ? "Resume " + wake.join(", ") :
        frame.running ? "Dispatch" : "Wait";
      add(control.insertCell(),"span",label);
    }
    trace[0].lanes.forEach(({domain,thread},n) => {
      const row = body.insertRow();
      const label = add(row,"th",domain);
      label.scope = "row";
      add(label,"small","Carrier thread " + thread);
      for (const f of trace) {
        const lane = f.lanes[n];
        const cell = row.insertCell();
        if (lane.id) {
          const dot = add(cell,"span",(lane.action === "Resume" ? "◆ " : "● ") + lane.id,"a"+names.indexOf(lane.id[0]));
          cell.setAttribute("aria-label",lane.action + " " + lane.id);
          dot.title = lane.action + " " + lane.id;
        } else cell.textContent = "·";
      }
    });
  }
  function stop() {
    clearInterval(timer);
    timer = null;
    el("play-ticks").textContent = trace && index === trace.length-1 ? "Replay" : "Play";
  }
  function paint(n) {
    index = n;
    const f = trace[n], end = n === trace.length-1;
    const peak = Math.max(...trace.map(t => t.running));
    const same = peak === prediction;
    const busiest = trace.find(t => t.running === peak);
    const busy = busiest.lanes.filter(l => l.id).map(l => l.id).join(", ");
    el("verdict").textContent = end ?
      (same ? "Correct! " : "") + "You predicted " + prediction + ". Peak parallelism was " + peak + " at tick " +
      busiest.tick + " (" + busy + "). Up to " + Math.max(...trace.map(t => t.live)) +
      " calls were live. Waiting calls keep their stacks but use no carrier thread." :
      "Your prediction is " + prediction + ". Finish the trace to check it.";
    el("scrub").value = n;
    el("clock-label").textContent = "Tick " + n + " of " + (trace.length - 1);
    el("previous-tick").disabled = el("first-tick").disabled = !n;
    el("next-tick").disabled = el("last-tick").disabled = end;
    if (end || !timer) stop();
    const wrap = el("marbles");
    for (const row of wrap.querySelector("table").rows) {
      for (const c of row.cells) c.classList.toggle("current",c.cellIndex === n+1);
    }
    const active = wrap.querySelector(".current");
    const left = active.getBoundingClientRect().left - wrap.getBoundingClientRect().left;
    const label = active.parentNode.cells[0].offsetWidth;
    if (left < label || left + active.offsetWidth > wrap.clientWidth) {
      wrap.scrollLeft += left - label - 10;
    }
    el("counts").replaceChildren();
    const sum = key => f.actors.reduce((total,a) => total+a[key].length,0);
    for (const [label,value] of [["Running",f.running],["Live calls",f.live],["Queued",sum("mail")],["Senders waiting",sum("waiting")]]) {
      const box = add(el("counts"),"div");
      add(box,"strong",value);
      add(box,"span",label);
    }
    const waiting = f.actors.flatMap(a => a.calls.filter(c => c.work.startsWith("I/O")).map(c=>c.id));
    const running = f.lanes.filter(l => l.id).map(l => l.id);
    const lesson = end ? "All accepted increments finished. " +
      f.actors.map(a => a.name + " applied " + a.heap + " of " + (a.heap+a.rejected.length)).join(" · ") +
      ". " + (sum("rejected") ? "Rejected messages never reached the heap." : "Every send reached its counter.") :
      !n ? "No handler has started. " + (sum("waiting") ? "Waiting senders keep their messages until a mailbox slot opens." :
        sum("rejected") ? "Full mailboxes rejected the extra sends immediately." : "Every message fit in a mailbox.") :
      (waiting.length ? waiting.join(", ") + (waiting.length === 1 ? " keeps a live slot during I/O but releases the thread. " : " keep live slots during I/O but release their threads. ") : "") +
      (running.length > 1 ? running.join(", ") + " run in parallel on different threads." :
        running.length ? running[0] + " runs alone this tick." : "All threads are free until I/O completes.") +
      (f.live > f.running ? " More calls are in progress than running." : "");
    el("lesson").textContent = "Tick " + n + " · " + lesson;
    el("memory").replaceChildren();
    f.actors.forEach((a,k) => {
      const card = add(el("memory"),"article");
      add(card,"h4","Actor " + a.name + " · " + a.domain,"a"+k);
      add(card,"div","Private heap · count = " + a.heap,"heap");
      add(card,"div","Mailbox · " + (a.mail.join(", ") || "empty"));
      if (a.waiting.length) add(card,"div","Senders waiting · " + a.waiting.join(", "));
      if (a.rejected.length) add(card,"div","Rejected · " + a.rejected.join(", "));
      add(card,"div","Live stacks · " + a.calls.length + " / " + a.limit);
      const list = add(card,"ul");
      for (const c of a.calls) add(list,"li", c.id + " · " + c.work + " · " + c.next);
    });
  }
  function seek(n) { stop(); paint(n); }
  el("simulate").onclick = () => {
    prediction = Number(el("prediction").value);
    if (!prediction) {
      el("prediction").focus();
      el("prediction").reportValidity();
      return;
    }
    trace = simulateActors(config.map(a => ({...a,domain:domainName(a)})), pools,
      Number(el("capacity").value),el("policy").value,Number(el("delay").value));
    el("trace").hidden = false;
    el("scrub").max = trace.length-1;
    diagram();
    seek(0);
    el("trace").querySelector("h2").focus();
    el("trace").scrollIntoView({block:"start"});
  };
  el("prediction").required = true;
  el("previous-tick").onclick = () => seek(index-1);
  el("next-tick").onclick = () => seek(index+1);
  el("first-tick").onclick = () => seek(0);
  el("last-tick").onclick = () => seek(trace.length-1);
  el("scrub").oninput = e => seek(Number(e.target.value));
  el("play-ticks").onclick = () => {
    if (timer) return stop();
    if (index === trace.length-1) seek(0);
    timer = setInterval(() => paint(index+1),1800);
    el("play-ticks").textContent = "Pause";
  };
  function route() {
    stop();
    const open = location.hash === "#scheduler";
    document.body.classList.toggle("lab-open",open);
    lab.hidden = !open;
    if (open) lab.querySelector("h1").focus();
  }
  el("adjust").onclick = () => { stop(); lab.querySelector("h1").focus(); };
  window.addEventListener("hashchange",route);
  document.addEventListener("visibilitychange",() => { if (document.hidden) stop(); });
  preset(0);
  route();
})();
