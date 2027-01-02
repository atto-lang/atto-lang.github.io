"use strict";

const labUI = (() => {
  function node(parent,tag,text,style) {
    const n=document.createElement(tag);
    if(text!==undefined)n.textContent=text;
    if(style)n.className=style;
    parent?.append(n);
    return n;
  }
  const labSelect=$("lab-select");
  for(const link of $("studio-links").children)labSelect.add(new Option(link.textContent,link.hash));
  $("lab-open").onclick=()=>{
    if(location.hash===labSelect.value)route();
    else location.hash=labSelect.value;
  };
  function route(){
    const sections=[...$("studio").querySelectorAll(":scope > section")];
    const current=sections.find(s=>"#"+s.id===location.hash);
    for(const s of sections)s.hidden=s!==current;
    for(const a of $("studio-links").children) {
      if(a.hash===location.hash)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
    }
    document.body.classList.toggle("studio-open",!!current);
    $("studio").hidden=!current;
    if(current){
      pauseTimeline();
      stopRun();
      labSelect.value=location.hash;
      if(current.id==="paths")courses();
      current.querySelector("h1").focus({preventScroll:true});
      $("studio").scrollIntoView();
    }
  }
  function courses(){
    const area=$("courses");
    area.replaceChildren();
    const paths=[
      ["Beginner","Start with actors, tasks and state.",["actors","languages","memory","building"],["examples","compare","ownership","scheduler","pipeline"]],
      ["Intermediate","Connect resource ownership to scheduling, supervision and placement.",["memory","scheduling","recovery","security"],["ownership","supervise","routing","repair","cart-lab","grants"]],
      ["Advanced","Trace failures across boundaries and reason about correctness.",["correctness","recovery","security","platforms"],["recovery","routing","supervise","scheduler","incident","project"]]
    ];
    paths.forEach(([name,description,first,labs],index)=>{
      const tier=difficultyOrder[index];
      const all=allQuestions.filter(q=>q.level===tier);
      const panel=node(area,"details");
      panel.open=index===0;
      node(panel,"summary",name+" · "+all.filter(learning.tried).length+" / "+all.length+" tried");
      node(panel,"p",description);
      const links=node(panel,"div",undefined,"tools");
      for(const id of labs){
        const src=$("studio-links").querySelector('a[href="#'+id+'"]');
        links.append(src.cloneNode(true));
      }
      let step=0;
      for(const topic of new Set([...first,...Object.keys(topicLabels)])){
        const group=all.filter(q=>q.topic===topic);
        for(let start=0;start<group.length;start+=5){
          const lesson=group.slice(start,start+5);
          const button=node(panel,"button",++step+". "+topicLabels[topic]+" · "+lesson.filter(learning.tried).length+" / "+lesson.length+" tried","lesson");
          button.onclick=()=>{
            if(!learning.begin(lesson))return;
            window.history.replaceState(null,"",location.pathname+location.search);
            route();
            $("question").focus();
          };
        }
      }
    });
  }
  window.addEventListener("hashchange",route);
  window.addEventListener("load",()=>{
    if(!$("studio").hidden)requestAnimationFrame(()=>$("studio").scrollIntoView());
  });
  route();
  return {node,route};
})();

const terminology = (() => {
  const terms={
    "actor":"A unit of execution with its own mutable state and mailbox. Cart keeps items between requests.",
    "ActorRef":"An address for sending messages. It does not expose Cart’s private fields.",
    "heap":"Longer-lived storage owned by an actor. Cart’s items survive the return of a handler.",
    "stack":"The active calls and local values for one invocation. A paused payment check keeps its order number here.",
    "task":"A unit of work with a result. A price lookup finishes when it returns the price.",
    "scope":"The part of a program responsible for a set of tasks and their cleanup.",
    "receive":"One invocation of the actor’s message handler. It can pause and resume without becoming a second receive.",
    "handler":"Code that processes one message, such as AddItem.",
    "mailbox":"The actor’s waiting messages. A message can be queued before a handler starts.",
    "backpressure":"A limit that slows or rejects producers when a receiver cannot keep up.",
    "channel":"A path for sending values. A bounded channel can run out of slots.",
    "serial":"One receive can be live at a time, including while it waits for I/O.",
    "concurrent":"Work overlaps in time. Two waiting tasks can be concurrent even on a single thread.",
    "parallel":"Work executes simultaneously. Two active handlers need separate eligible threads to execute in parallel.",
    "carrier thread":"An OS thread that executes Atto work. It can take another task while a handler waits.",
    "thread-pool":"A set of threads available to eligible actors. Sharing threads does not merge actor heaps.",
    "affinity":"A constraint or preference on thread placement. Pinning restricts which thread can resume a call.",
    "continuation":"Saved local values and a resume point. A payment handler needs both to finish after a reply.",
    "suspends":"The function can pause. A cache hit can still return immediately.",
    "borrow":"Temporary access to an existing value. A reader does not become responsible for freeing the value.",
    "ownership":"Responsibility for a value’s lifetime and cleanup. A move transfers that responsibility.",
    "alias":"Another way to reach the same object. Two address fields could point to a single shared stop.",
    "copy!":"Create a fresh root. Reuse referenced data only when sharing is safe through every alias.",
    "copy!!":"Create a complete copy of the owned mutable graph. Repeated references inside a supported graph stay connected to one copied child.",
    "zero-GC":"The goal of reclaiming guest objects without a tracing garbage collector. The compiler can insert cleanup at a proven last use.",
    "critical-write":"A guard for exclusive updates to protected state. It can cover both reading a count and writing its increment.",
    "supervisor":"The actor responsible for the lifecycle of its direct children. Orders can decide whether Payment restarts.",
    "generation":"One lifetime of a logical actor. Replacement changes the generation so stale replies can be rejected.",
    "incarnation":"One running instance of a logical actor, distinguished from earlier instances by a generation.",
    "epoch":"A numbered ownership grant. A stale writer cannot commit after a newer grant takes effect.",
    "checkpoint!":"Save one actor’s recoverable state while the live actor continues.",
    "fork!":"Create an independent identity from current state so two futures can diverge.",
    "migrate!":"Change an actor’s placement while preserving its logical identity.",
    "tenant":"An account or application assigned a set of permissions and resource limits.",
    "TenantVM":"A logical boundary for a tenant’s resources and permissions. A process can host several.",
    "OresVM":"The runtime that hosts Atto programs and schedules work within resource and permission limits.",
    "sandbox":"An enforced boundary on memory and host access. A private heap alone cannot enforce every restriction.",
    "capability":"Permission to perform a specific action on a specific resource, such as writing one report.",
    "AOT":"Ahead-of-time compilation. The program’s executable instructions are prepared before launch.",
    "attoc":"The Atto compiler called by the atto CLI on backends using that compiler.",
    "CLI":"Command-line interface. For example, type atto build in a terminal.",
    "ABI":"The binary rules for passing values between compiled components. Both sides need the same layout.",
    "callback":"A function passed to another function to invoke under a contract.",
    "precondition":"A rule the caller must establish before calling a function.",
    "proof":"An argument covering every input within stated assumptions. Passing examples alone cannot establish it.",
    "idempotency key":"An identifier reused on retries so a payment processor can recognize the same intended charge.",
    "tensor":"A multidimensional array of values, such as a matrix of model weights.",
    "BEAM":"The virtual machine that runs Erlang and Elixir processes.",
    "API":"Application programming interface. The operations and types a caller can use.",
    "NET":"In .NET, the managed runtime and library ecosystem used by languages including C# and F#.",
    "GC":"Garbage collection. A tracing collector follows references to identify reachable objects.",
    "FFI":"Foreign function interface. The calling boundary between Atto and code in another language.",
    "VM":"Virtual machine. A runtime environment with its own execution rules.",
    "PID":"A process identifier. In Erlang it identifies a lightweight process that can receive messages.",
    "DATA":"Ordinary application messages, such as an order sent to Cart.",
    "CONTROL":"Runtime signals such as a child failure. They can have a separate delivery path from ordinary mail.",
    "CPU":"Central processing unit. Its cores execute program instructions.",
    "ID":"An identifier. An actor ID can stay stable as its location changes.",
    "ML":"Machine learning. A model can distribute work across devices.",
    "LLVM":"Compiler infrastructure that can lower intermediate code into native instructions.",
    "JVM":"Java Virtual Machine. It loads classes and executes Java bytecode.",
    "TCP":"Transmission Control Protocol. It delivers an ordered stream of bytes between connected applications.",
    "HTTP":"The request and response protocol used by web clients and servers.",
    "SDK":"Software development kit. A library package can expose an SDK to other programs.",
    "OS":"Operating system. It schedules native threads on CPU cores.",
    "RAM":"Random access memory. Running programs typically keep their working data here.",
    "CSV":"Comma-separated values. Each row represents a record in a text file.",
    "MIR":"Mid-level intermediate representation. Compiler checks can inspect this form of the program.",
    "GPU":"Graphics processing unit. A device that can run many numerical operations in parallel.",
    "MPI":"Message Passing Interface. A standard for communication between processes in parallel applications.",
    "VRAM":"Video memory. A GPU can store tensors here while computing.",
    "SSD":"Solid-state drive. It stores data beyond the lifetime of the process.",
    "MLIR":"Multi-Level Intermediate Representation. A framework for representing programs at different stages of compilation.",
    "IR":"Intermediate representation. A compiler transforms code into this form before producing the target program.",
    "CI":"Continuous integration. Automated jobs build and test a change."
  };
  const dialog=$("dictionary"),query=$("find-term");
  function list(){
    $("entries").replaceChildren();
    const key=query.value.toLowerCase().trim();
    for(const [word,meaning] of Object.entries(terms)){
      if(!word.toLowerCase().includes(key))continue;
      labUI.node($("entries"),"dt",word);
      labUI.node($("entries"),"dd",meaning);
    }
    const count=$("entries").children.length/2;
    $("term-count").textContent=count ? count+(count===1?" term":" terms") : "No match. Try a shorter term.";
  }
  function open(word=""){
    query.value=word;
    list();
    dialog.showModal();
    dialog.scrollTop=0;
    query.select();
  }
  // Search inputs can consume Escape before the dialog sees it.
  dialog.addEventListener("keydown",event=>{
    if(event.key==="Escape"){ event.preventDefault(); dialog.close(); }
  });
  $("close-dict").onclick=()=>dialog.close();
  query.oninput=list;
  document.querySelectorAll("[data-glossary]").forEach(b=>b.onclick=()=>open());
  const words=Object.keys(terms).sort((a,b)=>b.length-a.length);
  const pattern=new RegExp("(?<![a-z0-9_])("+words.join("|")+")(?:s)?(?![a-z0-9_!])","gi");
  function link(container){
    const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT);
    const parts=[];
    while(walker.nextNode())if(!walker.currentNode.parentElement.closest("button"))parts.push(walker.currentNode);
    const seen=new Set();
    for(const part of parts){
      const text=part.data,frag=document.createDocumentFragment();
      let offset=0;
      for(const m of text.matchAll(pattern)){
        const key=words.find(w=>w.toLowerCase()===m[1].toLowerCase());
        if(seen.has(key)||seen.size===5)continue;
        seen.add(key);
        frag.append(text.slice(offset,m.index));
        const b=labUI.node(frag,"button",m[0],"term");
        b.type="button";
        b.title="Define "+key;
        b.onclick=()=>open(key);
        offset=m.index+m[0].length;
      }
      if(offset){frag.append(text.slice(offset));part.replaceWith(frag);}
    }
  }
  return {link};
})();
