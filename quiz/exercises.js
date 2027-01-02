"use strict";
(() => {
  const tasks = [
    ["Text or integer?", "Return n plus one, as an integer.",'fnc solve(int n): int {\n  return n + "1";\n}',"Quoted digits are text. Which operand needs to be an integer?",[0,2,9],[1,3,10]],
    ["Test a condition","Return 1 for positive counts and 0 for all other counts.","fnc solve(int n): int {\n  if n do\n    return 1;\n  fi\n  return 0;\n}","Atto expects a bool. Compare n against zero.",[0,3,-1],[0,1,0]],
    ["Use the parameter","Return twice the input. Keep the function signature unchanged.","fnc solve(int n): int {\n  return amount * 2;\n}","Look for a name that is never declared. What is the parameter called?",[3,7,0],[6,14,0]]
  ];
  let cancel = null;
  // Logic challenges compile successfully. The original three compiler
  // diagnostics remain the fixed inputs for the backend comparison.
  tasks.push(
    ["Free delivery", "Charge 5 credits below 50 and nothing at 50 or more.",
      "fnc solve(int n): int {\n  if n > 50 do\n    return 0;\n  fi\n  return 5;\n}",
      "Which branch handles exactly 50?", [0,49,50,51], [5,5,0,0]],
    ["Refund the order", "Refund 6 credits per item plus one delivery fee of 2 credits for the whole order.",
      "fnc solve(int n): int {\n  return n * (6 + 2);\n}",
      "Compare one item with two. How many times does the fee appear?", [1,2,5], [8,14,32]],
    ["Limit the cart", "Keep the requested count between zero and ten, including both limits.",
      "fnc solve(int n): int {\n  if n > 10 do\n    return 10;\n  fi\n  return n;\n}",
      "The upper bound works. Which input goes below the lower bound?", [-2,0,5,10,12], [0,0,5,10,10]]
  );
  tasks.push(...workshop.tasks);
  function stop() {
    if(cancel) cancel();
    cancel = null;
  }
  function execute(id,source,expected) {
    stop();
    const output=$(id+"-out");
    $(id+"-run").disabled=true;
    $(id+"-stop").disabled=false;
    cancel=runProgram(source,output,(text,success,truncated)=>{
      cancel=null;
      $(id+"-run").disabled=false;
      $(id+"-stop").disabled=true;
      if(success && !truncated && text===expected && id==="bug" && $("bug").selectedIndex===6)learning.passed("debug");
      output.textContent=truncated?"Output truncated. Print only the requested results.":success ?
        (text===expected?"All outputs match.":"Unexpected output.")+"\nExpected\n"+expected+"\nObserved\n"+text : text;
    });
  }
  for(const [title] of tasks) $("bug").add(new Option(title));
  function restore(){
    stop();
    const [,goal,source,hint,inputs,outputs]=tasks[$("bug").selectedIndex];
    $("bug-task").textContent=goal+" Test cases · "+inputs.map((n,i)=>n+" → "+outputs[i]).join(", ");
    notebook.draft("bug-"+$("bug").selectedIndex,$("bug-code"),source);
    $("bug-help").open=false;
    $("bug-help").querySelector("p").textContent=hint;
    $("bug-out").textContent="";
  }
  $("bug").onchange=()=>{notebook.save("bug",$("bug").selectedIndex);restore();};
  $("bug-reset").onclick=()=>{notebook.save("bug-"+$("bug").selectedIndex,undefined);restore();};
  const selected=notebook.get("bug");
  if(Number.isInteger(selected)&&tasks[selected])$("bug").selectedIndex=selected;
  window.addEventListener("clear-practice",()=>{$("bug").selectedIndex=0;restore();});
  window.addEventListener("assessment-practice",e=>{
    if(e.detail==="debug"){$("bug").selectedIndex=6;$("bug").onchange();}
  });
  $("bug-stop").onclick=$("compare-stop").onclick=stop;
  $("bug-code").oninput=()=>{
    stop();
    $("bug-out").textContent="";
    notebook.save("bug-"+$("bug").selectedIndex,$("bug-code").value);
  };
  function repairProgram(){
    return $("bug-code").value+"\n\n"+workshop.harness(tasks[$("bug").selectedIndex][4]);
  }
  playButton($("bug-run").parentNode,repairProgram);
  $("bug-run").onclick=()=>{
    execute("bug",repairProgram(),tasks[$("bug").selectedIndex][5].join("\n"));
  };
  restore();

  const examples = {
    Rust:["An ordinary Rust thread can own a counter and drain a channel until all senders close. A Rust async task also needs an executor and has no automatic actor mailbox. Atto gives this actor a mailbox and schedules its receives.",`use std::{sync::mpsc, thread};

fn main() {
    let (tx, rx) = mpsc::channel::<i32>();
    let job = thread::spawn(move || {
        let mut total = 0;
        for n in rx {
            total += n;
            println!("{total}");
        }
    });
    tx.send(FIRST).unwrap();
    tx.send(SECOND).unwrap();
    drop(tx);
    job.join().unwrap();
}`],
    Erlang:["An Erlang process keeps its state in the next recursive call. Its receive loop handles one message at a time. Atto’s serial Counter stores state in its private heap. An ordinary non-serial Atto actor can have overlapping receives.",`-module(counter).
-export([main/0]).

loop(Total) ->
    receive
        {add, N} ->
            io:format("~p~n", [Total + N]),
            loop(Total + N);
        {stop, From} -> From ! done
    end.

main() ->
    Pid = spawn(fun() -> loop(0) end),
    Pid ! {add, FIRST},
    Pid ! {add, SECOND},
    Pid ! {stop, self()},
    receive done -> ok end.`],
    Go:["This goroutine owns the count by convention. The channel carries integers and closing it ends the loop. Other Go goroutines could share memory if given a pointer. Atto enforces a private actor heap.",`package main
import "fmt"

func main() {
    in := make(chan int)
    done := make(chan struct{})
    go func() {
        total := 0
        for n := range in {
            total += n
            fmt.Println(total)
        }
        close(done)
    }()
    in <- FIRST
    in <- SECOND
    close(in)
    <-done
}`],
    Java:["One executor thread serializes access to a Java object in this example. The object lives on the JVM heap. Atto’s serial rule belongs to the actor and still applies if two receives run on different carrier threads.",`import java.util.concurrent.Executors;

class Counter {
    private int total;

    void add(int n) {
        total += n;
        System.out.println(total);
    }

    public static void main(String[] args) {
        var c = new Counter();
        var queue = Executors.newSingleThreadExecutor();
        queue.execute(() -> c.add(FIRST));
        queue.execute(() -> c.add(SECOND));
        queue.shutdown();
    }
}`],
    Swift:["Swift isolates actor state and the caller awaits each update here. Swift actors can interleave work across suspension points. Atto’s serial receive limit keeps a paused receive in its slot until completion.",`actor Counter {
    private var total = 0
    func add(_ n: Int) {
        total += n
        print(total)
    }
}

let c = Counter()
await c.add(FIRST)
await c.add(SECOND)`]
  };
  const recovery={
    Rust:"If the receiver thread panics, join reports failure. The sender cannot restore its count from the channel. A replacement needs a saved total or a log.",
    Go:"Closing the channel lets the goroutine finish. An unrecovered panic can terminate the process. A recovery handler must run in the panicking goroutine.",
    Java:"The executor can replace a failed thread. That alone does not restore a partially updated Counter object on the JVM heap.",
    Erlang:"A linked supervisor can restart a failed process. This bare spawn has no supervisor. If the process dies before replying, main can wait forever.",
    Swift:"A thrown error can reach an awaiting caller of a throwing actor method. That does not recreate the actor or roll back earlier changes."
  };
  function compare(){
    stop();
    const lang=$("peer").value, a=Number($("one").value), b=Number($("two").value);
    const [note,source]=examples[lang];
    for(const card of document.querySelectorAll("[data-task-peer]")) card.hidden=card.dataset.taskPeer!==lang;
    $("task-out").textContent="";
    $("task-run").onclick=()=>execute("task",$("task-source").textContent,"6");
    $("task-stop").onclick=stop;
    $("peer-name").textContent=lang+" · expected "+a+" then "+(a+b);
    $("peer-code").textContent=source.replace("FIRST",a).replace("SECOND",b);
    $("atto-example").textContent=counter("a.send("+a+");\n  a.send("+b+");");
    $("compare-note").textContent=note;
    $("peer-failure").textContent=recovery[lang];
    $("atto-failure").textContent="If Counter fails after adding "+a+", an Atto supervisor may restart it. A fresh heap starts at zero. Recover "+a+" before adding "+b+" to get "+(a+b)+".";
    $("compare-out").textContent="";
    $("compare-run").onclick=()=>execute("compare",$("atto-example").textContent,a+"\n"+(a+b));
  }
  for(const id of ["peer","one","two"])$(id).onchange=compare;
  compare();
  const calculations = [
    ["Delivery once","pub fnc main(): int { return 2 + 5 * 6; }","Multiplication happens first. Five items cost 30, then one delivery adds 2."],
    ["Delivery per item","pub fnc main(): int { return (2 + 6) * 5; }","The parentheses put the fee inside the price of each item."],
    ["Refund two items","pub fnc main(): int { return 32 - 2 * 6; }","Subtract two item prices. The original delivery fee stays on the bill."],
    ["Replay a duplicate","pub fnc main(): int { return (2 + 3 + 3) * 6 + 2; }","Charging for the same three items twice adds 18. A stable request ID lets a durable ledger detect a retry."]
  ];
  const node=labUI.node;
  for(const [name] of calculations)$("calculation").add(new Option(name));
  function choose(){
    stop();
    $("scalar-source").textContent=calculations[$("calculation").selectedIndex][1];
    $("estimate").value=$("scalar-out").textContent="";
  }
  $("calculation").onchange=choose;
  choose();
  $("scalar-stop").onclick=$("receipt-stop").onclick=stop;
  $("estimate").oninput=()=>{stop();$("scalar-out").textContent="";};
  $("scalar-run").onclick=()=>{
    if(!$("estimate").reportValidity())return;
    stop();
    const guess=$("estimate").value;
    const [,source,why]=calculations[$("calculation").selectedIndex];
    $("scalar-run").disabled=true;
    $("scalar-stop").disabled=false;
    cancel=runProgram(source,$("scalar-out"),(text,ok,truncated,value)=>{
      cancel=null;
      $("scalar-run").disabled=false;
      $("scalar-stop").disabled=true;
      $("scalar-out").textContent=ok?(value===guess?"Matched. ":"You predicted "+guess+". ")+"main returned "+value+". "+why:text;
    });
  };
  for(const [title,note] of [
    ["1 · atto build","The CLI driver reads the project and chooses a target. Build stops after producing an artifact. Use atto run to build and then launch."],
    ["2 · attoc","The driver invokes the compiler. It resolves names and checks types. Adding a string to an integer can fail here before any item is charged."],
    ["3 · Native artifact","A native AOT backend lowers checked operations to machine code and links runtime support. Actors can share these instructions while keeping separate heaps."],
    ["4 · OresVM","When launched, the runtime schedules ready work and enforces resource limits. A message can start a compiled receive without compiling that handler again."]
  ]){
    const b=node($("stages"),"button",title);
    b.onclick=()=>{
      for(const other of $("stages").children)other.setAttribute("aria-pressed",String(b===other));
      $("phase").textContent=note;
    };
  }
  $("stages").firstElementChild.click();

  const incident=[
    ["Cart is waiting for a price. A second add request enters the mailbox. What may run now?",
      ["A different actor on the released carrier thread","The saved receive still occupies Cart’s serial slot."],
      ["A second Cart receive on the same thread","Suspension frees a thread, but Cart still has a receive in progress."]],
    ["Cart’s mailbox fills. Another caller tries a nonblocking send and gets Full. What can it assume?",
      ["The add will run once space opens","A refused send never entered the mailbox."],
      ["It still owns the request and can retry later","Backpressure lets the caller slow down without silently losing a request."]],
    ["The price arrives. Cart records the add in a durable event log, then panics before acknowledging it. Orders restarts Cart. How should it recover?",
      ["Start with the checkpoint and replay later committed events once","Two items plus the logged three restores five."],
      ["Read the retired heap directly","The old private heap has been released. The checkpoint alone also misses the last three items."]],
    ["The customer retries with the same request ID. What prevents a second charge?",
      ["A serial receive policy","Two messages can still run one after the other."],
      ["Consult a durable record of processed IDs and their outcomes","Return the previous result. Keep the ID and charge consistent across a crash."]]
  ];
  let step;
  function present(){
    const area=$("case-step");
    area.replaceChildren();
    $("receipt").hidden=step<incident.length;
    if(!$("receipt").hidden){$("receipt").querySelector("h2").focus();return;}
    const [prompt,...choices]=incident[step];
    const h=node(area,"h2",(step+1)+" / "+incident.length+" · "+prompt);
    h.tabIndex=-1;
    if(step)h.focus();
    const tools=node(area,"div",undefined,"tools");
    for(const [i,[label,reason]] of choices.entries()){
      node(tools,"button",label).onclick=()=>{
        const right=i===[0,1,0,1][step];
        $("case-note").textContent=(right?"Correct. ":"Try again. ")+reason;
        if(right){step++;present();}
      };
    }
  }
  function restart(){
    stop();
    step=0;
    $("case-note").textContent=$("receipt-out").textContent="";
    $("receipt-code").value="fnc receipt(int items): int {\n  return items * (6 + 2);\n}";
    present();
  }
  $("restart-case").onclick=restart;
  $("receipt-code").oninput=()=>{stop();$("receipt-out").textContent="";};
  $("receipt-run").onclick=()=>{
    const body=[1,5,8,2].map(n=>"stdio.println(receipt("+n+"));").join("\n  ");
    execute("receipt",$("receipt-code").value+"\n\n"+program(body),"8\n32\n50\n14");
  };
  restart();
  window.addEventListener("hashchange",stop);
})();

function runProgram(source, output, complete) {
  let thread, deadline, finished = false;
  function finish(text, success = false, truncated = false, value) {
    if (finished) return;
    finished = true;
    clearTimeout(deadline);
    thread?.terminate();
    thread = null;
    complete(text, success, truncated, value);
  }
  function request(stage, data) {
    output.textContent = stage === "compiler" ? "Compiling…" : "Running…";
    try {
      const w = thread = new Worker("../play/src/" + stage + "-worker.js", {type:"module"});
      deadline = setTimeout(() => finish("Time limit reached. Try a smaller program."), stage === "compiler" ? 25000 : 4000);
      w.onerror = () => { if (w === thread) finish("Atto Play unavailable. Check your connection and retry."); };
      w.onmessage = ({data:r}) => {
        if (thread !== w) return;
        clearTimeout(deadline);
        w.terminate();
        if (!r.ok) return finish(r.diagnostics?.[0]?.message || r.message || "Could not run this program.");
        if (stage === "compiler") return request("runner", {wasm:r.wasm});
        finish(r.stdout.trim(), true, r.truncated, r.value);
      };
      w.postMessage(data);
    } catch {
      finish("This browser could not start Atto Play.");
    }
  }
  request("compiler", {source});
  return () => finish("Stopped.");
}

function predictionResult(source, guess, actual) {
  if (guess === actual) return "Prediction matched";
  // A change to any send or handler invalidates these example-specific orders.
  const cases = [
    ["a.send(6);\n  b.send(1);", ["6\n1","1\n6"], "A prints 6 and B prints 1. Either actor can run first."],
    ["a.send(4);\n  b.send(9);\n  a.send(1);", ["4\n9\n5","4\n5\n9","9\n4\n5"], "A must print 4 before 5. B can print 9 at any point."]
  ];
  for (const [mail,orders,reason] of cases) {
    if(source !== counter("val b = spawn Counter();\n  " + mail)) continue;
    if(!orders.includes(actual)) return "Unexpected actor output. " + reason;
    return (orders.includes(guess) ? "Valid prediction, different schedule. " : "Check the message order. ") + reason + "\nThis run printed";
  }
  return "Actual output differs";
}
