"use strict";
(() => {
  const panel = $("memory-work");
  let roots, next, retired, freed, loans, step;
  const shape = ["Parcel","Address","Stop"];
  function fresh(kind, child, value) {
    return {id:next++, kind, child, delivery:kind===0?child:null, value, frozen:false};
  }
  function allocate(actor) {
    const stop = fresh(2,null,1);
    const address = fresh(1,stop);
    return bind(actor,fresh(0,address));
  }
  function bind(actor,node) {
    const key = "p" + node.id + actor;
    roots.set(key,{actor,node});
    return key;
  }
  // Both fields alias one address. Memoization preserves that relationship
  // inside the duplicate. Only a proven immutable subtree can be reused.
  function duplicate(node, copies = new Map()) {
    if (!node || node.frozen) return node;
    if (copies.has(node)) return copies.get(node);
    const copy = fresh(node.kind,null,node.value);
    copies.set(node,copy);
    copy.child = duplicate(node.child,copies);
    copy.delivery = duplicate(node.delivery,copies);
    return copy;
  }
  function nodes(root) {
    return [root,root.child,root.child.child];
  }
  function resident(actor) {
    const graph = new Set();
    for (const r of roots.values()) if (r.actor===actor) nodes(r.node).forEach(n=>graph.add(n));
    return graph;
  }
  function option(key) {
    const select = $("binding");
    select.replaceChildren();
    for(const [id,r] of roots) if(r.actor===$("owner").value) select.add(new Option(id,id));
    if(key && roots.has(key)) select.value=key;
    if (!select.length) select.add(new Option("No parcel",""));
  }
  function draw(key) {
    option(key);
    const area = $("heaps");
    area.replaceChildren();
    for(const actor of ["A","B"]) {
      const box = document.createElement("article");
      area.append(box);
      const graph = resident(actor);
      labUI.node(box,"h3","Actor "+actor+" · "+(retired.has(actor)?"retired":graph.size+" objects"));
      for(const [id,{actor:owner,node}] of roots) {
        if(owner!==actor) continue;
        const card = labUI.node(box,"div","","object"+(id===$("binding").value?" selected":""));
        labUI.node(card,"strong",id+" → Parcel #"+node.id);
        const fields=labUI.node(card,"div","","fields");
        labUI.node(fields,"span","home → #"+node.child.id);
        labUI.node(fields,"span","delivery → #"+node.delivery.id);
        labUI.node(card,"div","Address #"+node.child.id,"graph-node");
        labUI.node(card,"div","Stop #"+node.child.child.id+" · visits "+node.child.child.value,"graph-node nested");
        labUI.node(card,"small",node.child.frozen?"Read-only descendants":"Owned mutable descendants");
        const loan = loans.get(id);
        if(loan) labUI.node(card,"div",loan<0?"Exclusive writer":loan+" read borrow(s)","badge");
      }
      if(!graph.size) labUI.node(box,"p",retired.has(actor)?"No new allocations permitted.":"Empty private heap");
    }
    $("mem-stats").textContent=(resident("A").size+resident("B").size)+" live objects · "+freed+" reclaimed · "+(next-1)+" allocated";
  }
  function decide() {
    const op=$("mem-op").value, actor=$("owner").value, key=$("binding").value;
    const dest=actor==="A"?"B":"A";
    const owner=roots.get(key), loan=loans.get(key)||0;
    const done=(text,focus=key)=>({ok:true,text,focus});
    const deny=text=>({ok:false,text,focus:key});
    if(retired.has(actor))return deny("This actor has retired. Reset the model to start a new instance.");
    if(op==="Allocate") {
      const id=allocate(actor);
      return done(id+" owns a fresh parcel, one address and a nested stop. Both address fields point to the same object.",id);
    }
    if(op==="Retire actor") {
      if([...loans.keys()].some(id=>roots.get(id).actor===actor)) return deny("This exercise requires live borrows to end before retirement.");
      const count=resident(actor).size;
      for(const [id,r] of roots)if(r.actor===actor)roots.delete(id);
      retired.add(actor);freed+=count;
      return done("The runtime finishes cleanup and releases "+count+" objects in actor "+actor+"’s arena. Actor "+dest+" keeps its own heap.");
    }
    if(!owner)return deny("Allocate a parcel in this heap first.");
    const node=owner.node, child=node.child;
    if(op==="End borrow") {
      if(!loan)return deny("No borrow is active for "+key+".");
      if(loan>1) loans.set(key,loan-1); else loans.delete(key);
      return done("One loan ended. The owner keeps its objects. Ending a loan does not free them.");
    }
    if(op==="Read borrow" && loan>=0) {
      loans.set(key,loan+1);
      return done("Readers can overlap. No new object was allocated.");
    }
    if(op==="Write through borrow") {
      if(loan!==-1)return deny("Acquire an exclusive borrow first.");
      child.child.value++;
      return done("Both fields now observe "+child.child.value+" visits through the same nested stop. Compare any deep copy.");
    }
    if(loan)return deny("A live "+(loan<0?"writer":"read borrow")+" conflicts with this operation. End the loan first.");
    if(op==="Mutable borrow") {
      if(child.frozen)return deny("The shared address and stop are read-only through every path.");
      loans.set(key,-1);
      return done("One writer now has exclusive access to the nested stop. Try Write through borrow.");
    }
    if(op==="copy!") {
      if(!child.frozen && !$("freeze").checked)return deny("A shallow copy would retain a mutable child. Prove all paths can become read-only or choose copy!!.");
      child.frozen=child.child.frozen=true;
      const id=bind(actor,fresh(0,child));
      return done(id+" has a fresh root. Both parcels now reuse the same read-only address and stop. Neither can write through those fields.",id);
    }
    if(op==="copy!!") {
      const id=bind(actor,duplicate(node));
      return done(id+(child.frozen?" reuses only proven immutable descendants.":" owns a complete deep copy. Both fields refer to one new address with its own new stop."),id);
    }
    if(op==="Move") {
      if(retired.has(dest))return deny("The receiving actor has retired.");
      if([...roots.values()].some(r=>r!==owner&&r.node.child===child))return deny("This model moves only self-contained graphs between private heaps. Another parcel still needs that storage.");
      roots.delete(key);
      const id=bind(dest,node);
      $("owner").value=dest;
      return done("A committed handoff moves ownership to "+id+". The old binding "+key+" is unusable. IDs track logical objects, not heap addresses.",id);
    }
    // The exercise has a fixed acyclic ownership tree. Release the root,
    // then release its descendants only at the final owner.
    roots.delete(key);
    const shared=[...roots.values()].some(r=>r.node.child===child);
    freed+=shared?1:3;
    return done("At the last use of "+key+", compiler-planned cleanup releases "+(shared?"the parcel only. Another owner still needs the read-only subtree.":"the parcel, address and stop. No tracing pass is needed."));
  }
  function reset(mode) {
    roots=new Map();next=1;retired=new Set();loans=new Map();freed=0;step=0;
    $("owner").value="A";$("freeze").checked=false;
    const first=allocate("A");
    $("mem-op").value=["Read borrow","copy!!","Release"][mode];
    $("mem-guide").textContent=[
      "Try a read borrow, then request a mutable borrow. End the read borrow and try again. Move the parcel to B after all loans end.",
      "Deep-copy the parcel and change its nested stop through a mutable borrow. Compare object IDs. Reset and try a shallow copy with and without the read-only proof.",
      "Release the parcel at last use. Allocate two more, move one to B, then retire A. Which objects survive?"
    ][mode];
    $("mem-log").replaceChildren();
    $("mem-result").textContent="";
    $("mem-predict").value="";
    draw(first);
  }
  panel.querySelectorAll("[data-memory]").forEach(button=>button.onclick=()=>reset(Number(button.dataset.memory)));
  $("owner").onchange=()=>draw();
  $("binding").onchange=()=>draw($("binding").value);
  $("mem-apply").onclick=()=>{
    const guess=$("mem-predict");
    if(!guess.reportValidity())return;
    const op=$("mem-op").value, actor=$("owner").value;
    const result=decide();
    const text=(result.ok?"Allowed. ":"Blocked. ")+result.text;
    $("mem-result").textContent=((guess.value==="yes")===result.ok?"Correct. ":"Check your prediction. ")+text;
    $("mem-log").prepend(labUI.node(null,"li",++step+" · "+actor+" · "+op+" — "+text));
    guess.value="";
    draw(result.focus);
  };
  reset(0);
})();
