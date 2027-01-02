"use strict";

function stateTrace(parent, states, mistake = false) {
  const list = labUI.node(parent,"ol",undefined,"state-trace");
  if (mistake) list.classList.add("mistake");
  const row = labUI.node(list,"li");
  states.forEach((text,n) => {
    const cell = labUI.node(row,"span");
    labUI.node(cell,"b",["Before","Action","After"][n]);
    cell.append(text);
  });
  traceControls(list, ["Starting state","Change","Outcome"]);
}

(() => {
  const lessons = [
    {
      title:"Who remembers your cart?", lab:"cart-lab", ids:["q001","q002","q003"],
      idea:"An actor is a part of a program that remembers information between requests. Those remembered values are its state. Requests arrive as messages in its mailbox. A task does a particular job, such as looking up a price.",
      example:"Mia puts a book in a shopping cart that already holds two books. The cart handles one request at a time.",
      trace:["Cart holds 2 books","Cart handles Add 1","Cart remembers 3 books"],
      mistake:["Cart holds 2 books","A task adds 1 to a copy","Cart still holds 2 books"],
      why:"A calculation on a copy can return 3. Only Cart can update its own count. Send it the add request."
    },
    {
      title:"Who can change a value?",lab:"ownership",ids:["q060","q058","q059"],
      idea:"An owner controls a value. A borrow lets another part of the program use it temporarily. Several readers may share a read-only borrow. A writer needs exclusive access.",
      example:"A map draws the two stops on a route. While it reads the route, a driver asks to add a third stop.",
      trace:["Map reads stops A and B","Map finishes reading, then the owner adds C","Next map shows A, B and C"],
      mistake:["Map is still reading","Owner requests a conflicting write","Write cannot proceed safely"],
      why:"A reader might see part of the previous route and part of the new one. Finish the read first or give the map its own independent copy. A deep copy preserves links inside the copied graph."
    },
    {
      title:"What happens while you wait?",lab:"scheduler",ids:["q063","q149","q056"],
      idea:"A worker thread executes instructions. When a task suspends, it saves its place and gives up the worker until it is ready. A channel is a queue that can make a sender wait if it is full.",
      example:"One worker runs Checkout. Checkout needs a bank reply. Search already has work ready.",
      trace:["Checkout uses the worker","Checkout suspends for the bank","Search can use the worker"],
      mistake:["Checkout uses the worker","A blocking call holds the only worker","Search has to wait too"],
      why:"Suspending saves the task’s local values so it can resume later. A blocking call occupies the worker for the duration of the call."
    },
    {
      title:"Who restarts a failed service?",lab:"supervise",ids:["q050","q207","q065"],
      idea:"A supervisor is responsible for handling another actor’s failure. It can arrange a restart. A checkpoint is a saved copy of state that a replacement can use to recover.",
      example:"A payment service confirmed order 7. Its reply was lost. A replacement worker uses the order’s saved payment ID to ask the service what happened.",
      trace:["Payment 7 confirmed","Replacement checks payment 7","One charge, receipt sent"],
      mistake:["Reply missing","Replacement submits a new payment ID","Customer may be charged twice"],
      why:"A missing reply leaves the payment outcome unknown. A restart restores the worker. It cannot undo a charge at the bank. This example assumes the bank supports payment lookup."
    },
    {
      title:"Which file can change?",lab:"grants",ids:["q180","q068","q057"],
      idea:"A capability grants permission to do something specific, such as writing one file. A tenant is a customer or application whose data and permissions are kept separate. A TenantVM groups the resources allowed to one tenant.",
      example:"A report writer should update sales.csv. Someone types payroll.csv instead.",
      trace:["Only sales.csv is writable","Request names payroll.csv","Write denied, payroll unchanged"],
      mistake:["Whole folder is writable","Request names payroll.csv","Payroll may be overwritten"],
      why:"A default filename helps with convenience. An enforced permission limits what even a mistaken request can change. OresVM is the host runtime that applies tenant rules."
    },
    {
      title:"When does code run?",lab:"pipeline",ids:["q042","q072","q069"],
      idea:"A compiler translates a program into a form a computer can run. Building prepares it. Running starts it. The atto command is a front door to tools such as the compiler.",
      example:"A kiosk team wants to prepare an app today and start taking orders tomorrow.",
      trace:["Source code","atto build","App ready to start later"],
      mistake:["Source code","atto run","Kiosk starts immediately after building"],
      why:"Use run when you also want to start the program. Both Add and Remove can be compiled in advance even if the customer chooses which one to use later."
    },
    {
      title:"Can two players update the same score?",lab:"compare",ids:["q013","q010","q012"],
      idea:"A shared value can change between reading it and writing a result. A serial actor handles one message at a time. Other languages provide different ways to protect updates, such as a lock around the whole operation.",
      example:"Two teammates each score one point. The scoreboard starts at 4.",
      trace:["Score 4","Apply +1, then read 5 and apply +1","Score 6"],
      mistake:["Both players read 4","Each writes 5","Score 5, one point lost"],
      why:"Protect the read and the write together. In an ordinary actor, pausing may let another handler start. Check the rules for overlapping work when comparing Atto with Swift or Elixir."
    },
    {
      title:"Which orders may ship?",lab:"incident",ids:["q187","q190","q230"],
      idea:"A type tells you what kind of value you have. A rule about state tells you when an action is legal. A callback is a function handed to another function to call later.",
      example:"An order has valid items and a price. Shipping requires confirmed payment and permission to ship.",
      trace:["Order pending","Bank confirms payment","Authorized worker may ship"],
      mistake:["Order pending","Payment request times out","Shipping now risks an unpaid order"],
      why:"A timeout is an unknown outcome. Record it separately from a refusal and check again. Optional data, an error and a successful value can each need a different response."
    },
    {
      title:"Where does the work go?",lab:"routing",ids:["q168","q199","q213"],
      idea:"A platform supplies the tools and runtime a program uses. Placement decides where work happens. Splitting data into separate pieces is called sharding. Replication gives each worker a copy.",
      example:"Two processors resize an image with four rows. Each row should be processed once. A tensor is a grid of values such as the brightness of each pixel.",
      trace:["Rows 1 to 4","A gets 1–2, B gets 3–4","Four rows processed once"],
      mistake:["Rows 1 to 4","Both process every row","Eight row operations"],
      why:"Replication can help when both processors need every row. Here it duplicates work. The placement syntax in the questions describes a proposal."
    }
  ];
  const menu=$("lesson-select"), panel=$("mini-lesson");
  for(const [index,lesson] of lessons.entries())menu.add(new Option((index+1)+". "+lesson.title,String(index)));
  function show(){
    const index=menu.selectedIndex, lesson=lessons[index];
    const node=labUI.node;
    panel.replaceChildren();
    node(panel,"h2",lesson.title);
    node(panel,"p",lesson.idea);
    node(panel,"p",lesson.example,"guide");
    stateTrace(panel,lesson.trace);
    const wrong=node(panel,"details");
    node(wrong,"summary","What could go wrong?");
    stateTrace(wrong,lesson.mistake,true);
    node(wrong,"p",lesson.why);
    const lab=$("studio-links").querySelector('a[href="#'+lesson.lab+'"]');
    $("lesson-lab").href=lab.href;
    $("lesson-lab").textContent="Explore the lab · "+lab.textContent;
    $("lesson-next").disabled=index===lessons.length-1;
    $("lesson-start").onclick=()=>{
      const round=lesson.ids.map(id=>allQuestions.find(q=>q.id===id));
      if(!learning.begin(round))return;
      notebook.save("lesson-ids",lesson.ids);
      window.history.replaceState(null,"",location.pathname+location.search);
      labUI.route();
      $("question").focus();
    };
  }
  menu.onchange=()=>{notebook.save("lesson",menu.value);show();};
  $("lesson-next").onclick=()=>{menu.selectedIndex++;menu.onchange();menu.focus();};
  window.addEventListener("clear-practice",()=>{menu.selectedIndex=0;show();});
  if([...menu.options].some(o=>o.value===notebook.get("lesson")))menu.value=notebook.get("lesson");
  show();
})();
