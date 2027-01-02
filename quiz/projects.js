"use strict";

(() => {
  // These steps model the distributed decisions. Only the final arithmetic
  // or validation policy runs as guest code.
  const projects = [
    {
      title:"Process files concurrently", key:"files",
      intro:"Your photo importer has two worker slots and three images A, B and C. Each image takes one slot while it is being decoded. A finishes first.",
      steps:[
        ["Which images start immediately?",["Start all three decoders","Start A and B, queue C"],1,
          ["2 slots free","A and B start","C waits, both slots busy"],
          ["2 slots free","A, B and C start","3 decoders exceed the limit of 2"],
          "A task can wait for a free slot without holding one."],
        ["A finishes. What must happen before C starts?",["Release A’s slot and assign it to C","Wait until the whole batch finishes"],0,
          ["A done, B active","Reuse A’s slot","B and C active"],
          ["C still queued","Wait for all three to finish","C can never start"],
          "Waiting for the whole batch includes C. Return each slot when its own task finishes."]
      ],
      goal:"For n pending files and two free slots, return how many files must stay queued after dispatch.",
      starter:"if n < 2 do return 0; fi\nreturn n;", inputs:[0,1,2,3,8], expected:[0,0,0,1,6],
      hint:"Subtract the files you started. The queue cannot have a negative size."
    },
    {
      title:"Supervise payment retries", key:"orders",
      intro:"Orders supervises a payment worker. The bank remembers each payment ID and returns the earlier result if it sees that ID again.",
      steps:[
        ["Payment stops after asking the bank to charge order 42. Who should decide whether to restart it?",["Orders, using its restart policy","The last shopper who sent a message"],0,
          ["Worker stopped","Orders checks the restart budget","One replacement starts"],
          ["Two shoppers retry","Each creates a replacement","Two workers claim the same order"],
          "One supervisor owns the restart policy. A customer request is not a restart decision."],
        ["The bank may already have charged the card. How should the replacement retry?",["Send a new payment ID for this attempt","Reuse the saved payment ID for order 42"],1,
          ["Reply was lost","Retry with ID 42","Bank returns the original receipt"],
          ["Original charge succeeded","Submit another ID","Bank may charge the card twice"],
          "The bank can recognize a repeated request only when the replacement uses the same ID."]
      ],
      goal:"Orders allows three restarts in a minute. Return 1 if another restart is allowed after n restarts this minute, or 0 if the limit is reached.",
      starter:"if n <= 3 do return 1; fi\nreturn 0;", inputs:[0,1,2,3,4], expected:[1,1,1,0,0],
      hint:"After three restarts the next one would be number four."
    },
    {
      title:"Separate tenant reports", key:"reports",
      intro:"A reporting service handles two shops. Shop A has a verified tenant ID of 17. A request also includes a shop number typed into a form.",
      steps:[
        ["Which identity should select the rows for Shop A?",["The shop number in the form","The verified tenant ID from the host"],1,
          ["Host verified 17","Filter orders by tenant 17","Only Shop A’s orders appear"],
          ["Host verified 17","Form asks for 23","Shop B’s orders leak into A’s report"],
          "Use an identity the caller cannot change. A form value can still be checked against that identity."],
        ["The report must go only to A/sales.csv. Which writer limits the damage from a typo?",["A writer restricted to A/sales.csv","A writer with a default path and access to every folder"],0,
          ["Only A/sales.csv allowed","Writer receives report data","One authorized file updated"],
          ["All folders writable","Request specifies B/sales.csv","Shop B’s report can be replaced"],
          "Authorization on the destination protects the write even after the rows were selected correctly."]
      ],
      goal:"Model Shop A’s row filter. Return 1 only if the row’s tenant number n equals 17. This models a comparison, not authentication.",
      starter:"if n > 0 do return 1; fi\nreturn 0;", inputs:[0,16,17,18,23],expected:[0,0,1,0,0],
      hint:"Check for the specific tenant. Other positive numbers can be other shops."
    },
    {
      title:"Move distributed inventory", key:"inventory",
      intro:"One warehouse has five cameras. Its inventory actor is moving from East to West. Only the current owner may commit a reservation. The routing map starts at version 7.",
      steps:[
        ["How should the system transfer write authority?",["Let both sites sell until all clients update","Stop East from committing, copy final stock, then enable West at version 8"],1,
          ["East owns 5 cameras","Stop East and transfer 5","Only West can reserve at version 8"],
          ["Both sites see 5","Each accepts an order for 4","8 cameras promised, only 5 available"],
          "Only one owner can commit at a time. A stale route must not permit a second writer."],
        ["A version 7 reservation reaches East after the move. What should East do?",["Refuse the stale write and direct the caller to refresh its route","Apply it locally and synchronize overnight"],0,
          ["East receives version 7","Reject and refresh route","Caller finds West at version 8"],
          ["West already sold all 5","East accepts a stale sale","A sixth camera is promised"],
          "The old owner rejects stale work. The caller should keep the original request ID for a retry."]
      ],
      goal:"West starts each test with five cameras. Return stock remaining after a single request for n cameras. Refuse the entire request if n is negative or exceeds stock.",
      starter:"return 5 - n;", inputs:[-1,0,2,5,6], expected:[5,5,3,0,5],
      hint:"Declining a request leaves the original five cameras on hand."
    }
  ];
  const menu=$("service-menu"), panel=$("service-step"), node=labUI.node;
  for(const p of projects)menu.add(new Option(p.title,p.key));
  let cancel;
  function stop(){cancel?.();cancel=null;}
  function show(){
    stop();
    const p=projects[menu.selectedIndex], key="service-"+p.key;
    const progress=notebook.get(key);
    const index=[1,2,3].includes(progress?.index)?progress.index:0;
    panel.replaceChildren();
    const title=node(panel,"h2",p.title);
    title.tabIndex=-1;
    node(panel,"p",p.intro);
    function advance(){
      notebook.save(key,{index:index+1});
      show();
      panel.querySelector("h2").focus();
    }
    if(index<2){
      const [prompt,choices,answer,ok,bad,why]=p.steps[index];
      node(panel,"h3",(index+1)+" / 3 · "+prompt);
      const buttons=node(panel,"div"), result=node(panel,"div");
      result.setAttribute("role","status");
      choices.forEach((label,n)=>{
        node(buttons,"button",label).onclick=()=>{
          const right=n===answer;
          result.replaceChildren();
          node(result,"p",right?"Correct.":"Try again.",right?"right":"wrong");
          stateTrace(result,right?ok:bad,!right);
          node(result,"p",why);
          if(right){
            for(const b of buttons.children)b.disabled=true;
            node(result,"button","Continue").onclick=advance;
          }
        };
      });
      return;
    }
    if(index===3){
      node(panel,"h3","Project complete · 2 decisions and 5 tests passed");
      for(const s of p.steps)node(panel,"p",s[5]);
      node(panel,"a","Choose another lesson").href="#basics";
      return;
    }
    node(panel,"h3","3 / 3 · Test your policy");
    node(panel,"p",p.goal,"guide");
    const label=node(panel,"label","Edit the Atto function");
    const code=node(label,"textarea");
    code.id="service-code";
    code.maxLength=2048;
    code.rows=6;
    code.spellcheck=false;
    notebook.draft(key+"-code",code,"fnc solve(int n): int {\n  "+p.starter.replaceAll("\n","\n  ")+"\n}");
    const controls=node(panel,"div",undefined,"tools");
    const run=node(controls,"button","Run five tests"), halt=node(controls,"button","Stop");
    const output=node(panel,"pre");
    output.setAttribute("role","status");
    const source=()=>code.value+"\n\n"+workshop.harness(p.inputs);
    playButton(controls,source);
    halt.disabled=true;
    halt.onclick=stop;
    code.oninput=()=>{stop();notebook.save(key+"-code",code.value);output.textContent="";};
    const help=node(panel,"details");
    node(help,"summary","Show a hint");
    node(help,"p",p.hint);
    run.onclick=()=>{
      run.disabled=true;
      halt.disabled=false;
      cancel=runProgram(source(),output,(text,ok,truncated)=>{
        cancel=null;
        run.disabled=false;
        halt.disabled=true;
        if(!ok||truncated){output.textContent=truncated?"Too much output. Return one number per input.":text;return;}
        if(text===p.expected.join("\n"))return advance();
        const actual=text.split("\n");
        output.textContent="Check the results\n"+p.inputs.map((n,i)=>"Input "+n+" · expected "+p.expected[i]+" · got "+(actual[i]??"no output")).join("\n")+
          (actual.length>p.inputs.length?"\nUnexpected extra output.":"");
      });
    };
  }
  if(projects.some(p=>p.key===notebook.get("service")))menu.value=notebook.get("service");
  menu.onchange=()=>{notebook.save("service",menu.value);show();};
  $("service-reset").onclick=()=>{
    notebook.save("service-"+menu.value,undefined);
    notebook.save("service-"+menu.value+"-code",undefined);
    show();
  };
  window.addEventListener("hashchange",stop);
  window.addEventListener("clear-practice",()=>{menu.selectedIndex=0;show();});
  show();
})();
