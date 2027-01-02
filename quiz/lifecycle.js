"use strict";
(() => {
  const node=labUI.node;
  function card(area,label,lines) {
    const box=node(area,"article");
    node(box,"strong",label);
    for(const text of lines)node(box,"div",text);
  }
  function experiment(id,create,render,run) {
    let state;
    const area=$(id+"-state");
    function draw(){ area.replaceChildren();render(state,area); }
    function reset(){
      state=create();
      $(id+"-log").replaceChildren();
      $(id+"-result").textContent="";
      draw();
    }
    $(id+"-reset").onclick=reset;
    $(id+"-run").onclick=()=>{
      const action=$(id+"-op");
      const text=run(state,action.value);
      $(id+"-result").textContent=text;
      const log=$(id+"-log");
      log.prepend(node(null,"li",action.selectedOptions[0].text+" — "+text));
      draw();
    };
    reset();
  }
  const emptyCart=()=>({phase:"absent",generation:0,next:1,items:0,queue:[],waiting:[],active:null,frame:"idle"});
  experiment("cart",emptyCart,(s,area)=>{
    const running=s.frame==="running";
    const live=s.phase==="live";
    card(area,"Cart · "+s.phase,["Lifetime "+s.generation,live?"Heap · "+s.items+" committed items":"No live heap",
      live||s.phase==="failed"?"Supervisor · Orders":"No supervisor"]);
    card(area,"Mailbox · "+s.queue.length+" / 2",["Oldest first · "+(s.queue.join(" → ")||"empty"),
      "Waiting senders · "+(s.waiting.join(", ")||"none")]);
    card(area,"Carrier thread · "+(running?"Cart":"free"),[
      s.active?"Receive "+s.active+" · "+s.frame:"No active receive",
      s.active&&!running?"Saved stack · item "+s.active+", next step after price lookup":"No saved stack"]);
  },(s,op)=>{
    if(op==="spawn"&&s.phase==="absent"){
      s.phase="pending";
      return "OresVM has a start request. It needs a supervisor before admitting Cart.";
    }
    if(op==="assign"&&s.phase==="pending"||op==="restart"&&s.phase==="failed"){
      s.phase="live";
      s.generation++;
      return "Orders owns Cart. Lifetime "+s.generation+" starts with fresh private state.";
    }
    if(s.phase!=="live")return {absent:"Request Cart first.",pending:"Assign Orders first.",failed:"Only Orders can restart Cart in this scenario.",retired:"Reset to start a new scenario."}[s.phase];
    if(op==="send"||op==="try"){
      if(s.queue.length===2&&op==="try")return "Full. The caller gets a refusal immediately. Nothing was enqueued.";
      const id="M"+s.next++;
      if(s.queue.length===2){
        s.waiting.push(id);
        return id+" is still held by its suspended sender. No carrier thread is blocked.";
      }
      s.queue.push(id);
      return id+" entered the mailbox. No receive has begun for it.";
    }
    if(op==="take"){
      if(s.active)return "Cart is serial. Finish "+s.active+" before starting another receive, even while waiting for a price.";
      if(!s.queue.length)return "Send an item first.";
      s.active=s.queue.shift();
      s.frame="running";
      const released=s.waiting.shift();
      if(released)s.queue.push(released);
      return "Started "+s.active+"."+(released?" The free slot admits "+released+" and releases its sender.":"");
    }
    if(op==="await"&&s.frame==="running"){
      s.frame="waiting for price";
      return "OresVM saves the local item and where execution should resume. The carrier thread is free to run Search.";
    }
    if(op==="other")return s.frame==="running"?"Cart still occupies the only carrier thread. Suspend it or finish first.":"Search ran and finished on the same carrier thread. Cart’s state is unchanged.";
    if(op==="ready"&&s.frame==="waiting for price"){
      s.frame="runnable";
      return "The price is available. The scheduler may resume this same receive when a carrier thread is free.";
    }
    if(op==="finish"&&s.active){
      if(s.frame==="waiting for price")return "Deliver the price first.";
      const resumed=s.frame==="runnable";
      s.active=null;
      s.frame="idle";
      s.items++;
      return (resumed?"Restored the saved stack. ":"Price was cached. ")+"Committed one item and released the carrier thread.";
    }
    if(op==="panic"||op==="retire"){
      const lost=s.queue.length+Number(!!s.active);
      const waiting=s.waiting.length;
      Object.assign(s,emptyCart(),{next:s.next,generation:s.generation,phase:op==="panic"?"failed":"retired"});
      return "Released the heap and invocation stack. Discarded "+lost+" unfinished requests and notified "+waiting+" waiting senders."+(op==="panic"?" Orders receives a failure signal outside the data mailbox.":" Orders removes Cart from supervision.");
    }
    return "That event cannot happen now. Check the active receive and its price lookup.";
  });

  const grants={
    read:["read","The host checks read authority for this file."],
    write:["write","The host checks write authority separately, even for a file the actor can read."],
    archive:[null,"A grant for reports/sales.csv does not cover the archive directory."],
    connect:["connect","SocketBroker checks the destination and port before connecting."],
    other:[null,"SocketBroker sees port 80. A grant for port 443 does not match."],
    heap:[null,"TenantVM memory confinement prevents a direct read. Ask the other actor for a value by message."]
  };
  $("request-access").onclick=()=>{
    const select=$("resource");
    const [grant,reason]=grants[select.value];
    const result=(grant&&$("permit-"+grant).checked?"Allowed. ":"Denied. ")+reason;
    $("decision").textContent=result;
    $("decisions").prepend(node(null,"li",select.selectedOptions[0].text+" — "+result));
  };
  for(const input of document.querySelectorAll("#grants input,#resource")){
    input.onchange=()=>{$("decision").textContent="Check again to evaluate the new request. Earlier results remain in the history.";};
  }

  const names=["Cart","Payment","Shipping"];
  experiment("tree",()=>({generation:[1,1,1],up:[true,true,true],attempts:0,escalated:false,last:null}),(s,area)=>{
    card(area,"Orders · supervisor",[s.escalated?"Escalated to root":"Active",s.attempts+" / 2 restart decisions used"]);
    for(let k=0;k<3;k++)card(area,(k+1)+" · "+names[k],["Generation "+s.generation[k],s.up[k]?"Running":"Stopped"]);
  },(s,op)=>{
    if(s.escalated)return "Orders fenced its subtree and escalated to the root. Reset to try another policy.";
    const k=$("child").selectedIndex;
    if(op==="late"){
      if(!s.last)return "First stop or crash a child so a delayed reply exists.";
      return "Dropped. The reply names "+names[s.last.k]+" generation "+s.last.gen+". That instance has stopped. It cannot update a replacement.";
    }
    if(!s.up[k])return names[k]+" is stopped. Choose a running child or reset.";
    s.last={k,gen:s.generation[k]};
    s.up[k]=false;
    const policy=$("restart").value;
    if(op==="shutdown" || policy==="temporary" || (op==="normal" && policy==="transient")){
      return names[k]+" stays stopped. "+(op==="shutdown"?"A deliberate shutdown never triggers automatic restart.":policy==="temporary"?"Temporary children never restart automatically.":"Transient children restart only on abnormal exits.");
    }
    if(s.attempts>=2){
      s.up.fill(false);s.escalated=true;
      return "Orders has reached its local restart budget for this window. It stops the subtree and escalates its own failure to the root.";
    }
    s.attempts++;
    const span=$("span").value;
    const changed=[];
    for(let j=0;j<3;j++){
      if(j!==k && (!s.up[j] || span==="one" || (span==="rest"&&j<k)))continue;
      s.generation[j]++;s.up[j]=true;changed.push(names[j]);
    }
    return "Orders receives a control notice and replaces "+changed.join(", ")+". Each replacement starts with a fresh private heap. The registration order determines which siblings are affected.";
  });

  const cart=()=>({id:"Cart-42",host:"Host A",epoch:1,count:3});
  const other=h=>h==="Host A"?"Host B":"Host A";
  experiment("route",()=>({...cart(),cached:"Host A",cachedEpoch:1,queue:[],moving:false,seq:0}), (s,area)=>{
    card(area,"Sender",["Address · "+s.id,"Cached · "+s.cached+" / "+s.cachedEpoch]);
    card(area,"Directory",[s.moving?"Moving · writes paused":s.id+" → "+s.host,"Ownership epoch "+s.epoch,"Waiting · "+(s.queue.join(", ")||"none")]);
    for(const h of ["Host A","Host B"])card(area,h,h===s.host?[s.moving?"Old writer fenced":"Only active writer","Items · "+s.count]:[s.moving?"Preparing state transfer":"No write authority"]);
  },(s,op)=>{
    if(op==="start"){
      if(s.moving)return "A handoff is already pending. Finish it before starting another.";
      s.moving=true;
      return "Freeze "+s.host+" after its last update. New messages for Cart-42 wait in the router until the next owner is ready.";
    }
    if(op==="publish"){
      if(!s.moving)return "Start a migration first. Publishing two writable copies would allow conflicting updates.";
      s.host=other(s.host);s.epoch++;s.moving=false;
      const n=s.queue.length;
      s.count+=n;s.queue=[];
      return "The new host restores the cart. Publish "+s.host+" at epoch "+s.epoch+" and drain "+n+" queued update(s) in order. The sender still has the previous route.";
    }
    if(op==="cached" && (s.moving||s.cachedEpoch!==s.epoch)){
      return "Write rejected. The cached owner has lost its authority. Refresh the route and retry the uncommitted update.";
    }
    if(op==="refresh"){
      if(s.moving)return "Wait for the directory to publish the new owner.";
      s.cached=s.host;s.cachedEpoch=s.epoch;
      return "The sender now addresses "+s.id+" through "+s.host+" at epoch "+s.epoch+". Its logical destination never changed.";
    }
    if(s.moving){s.queue.push("M"+(++s.seq));return "The router queues the update for Cart-42. Neither host may write during handoff.";}
    s.count++;
    return "Only "+s.host+" applies the increment. The routing decision used "+(op==="cached"?"the current cached epoch.":"the directory entry for Cart-42.");
  });

  experiment("recover",()=>({carts:[{...cart(),alive:true,saved:null}]}),(s,area)=>{
    $("target-cart").options[1].disabled=s.carts.length===1;
    if(s.carts.length===1)$("target-cart").selectedIndex=0;
    for(const g of s.carts){
      card(area,g.id+" · "+g.host,["Owner epoch "+g.epoch,g.alive?"Live items · "+g.count:"Stopped · heap lost",
        "Saved items · "+(g.saved??"no checkpoint")]);
    }
  },(s,op)=>{
    const g=s.carts[$("target-cart").selectedIndex];
    if(op==="restore"){
      if(g.alive)return "This actor is still running. Stop it with Crash before restoring a replacement.";
      if(g.saved===null)return "No recovery point exists for "+g.id+". Reset and take a checkpoint before the crash.";
      g.count=g.saved;g.alive=true;g.epoch++;
      return "A new instance of "+g.id+" owns a fresh heap restored from its checkpoint. Later, unsaved updates are absent in this snapshot-only example.";
    }
    if(!g.alive)return "The actor has stopped. Restore it before sending more work.";
    if(op==="add"){g.count++;return "Only "+g.id+" changed. Its last saved checkpoint stays unchanged.";}
    if(op==="checkpoint"){
      g.saved=g.count;
      return "Saved "+g.count+" items for "+g.id+" alone. Its identity, owner and live heap stay in place.";
    }
    if(op==="fork"){
      if(s.carts.length>1)return "The exercise has space for one independent branch. Reset to fork again.";
      s.carts.push({...g,id:"Cart-43",epoch:1,saved:null});
      return "Cart-43 starts with "+g.count+" items in its own heap and has no saved checkpoint yet. Select it and add an item to compare the two futures.";
    }
    if(op==="move"){
      g.host=other(g.host);g.epoch++;
      return g.id+" now runs on "+g.host+". The old owner was fenced before publication. There is still only one writable instance of that identity.";
    }
    g.alive=false;g.count=null;
    return "The live heap is gone. "+(g.saved===null?"No checkpoint was saved.":"The saved copy of "+g.saved+" items survives.");
  });
})();
