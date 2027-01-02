"use strict";
(() => {
  const tasks = [
    ["Text or integer?", "Return n plus one, as an integer.",'fnc solve(int n): int {\n  return n + "1";\n}',"Quoted digits are text. Which operand needs to be an integer?",[0,2,9],[1,3,10]],
    ["Test a condition","Return 1 for positive counts and 0 for all other counts.","fnc solve(int n): int {\n  if n do\n    return 1;\n  fi\n  return 0;\n}","Atto expects a bool. Compare n against zero.",[0,3,-1],[0,1,0]],
    ["Use the parameter","Return twice the input. Keep the function signature unchanged.","fnc solve(int n): int {\n  return amount * 2;\n}","Look for a name that is never declared. What is the parameter called?",[3,7,0],[6,14,0]]
  ];
  let cancel = null;
  function stop() {
    if(cancel) cancel();
    cancel = null;
  }
  function execute(id,source,expected) {
    stop();
    const output=$(id+"-out");
    $(id+"-run").disabled=true;
    $(id+"-stop").disabled=false;
    cancel=runProgram(source,output,(text,success)=>{
      cancel=null;
      $(id+"-run").disabled=false;
      $(id+"-stop").disabled=true;
      output.textContent=success ?
        (text===expected?"All outputs match.":"Unexpected output.")+"\nExpected\n"+expected+"\nObserved\n"+text : text;
    });
  }
  for(const [title] of tasks) $("bug").add(new Option(title));
  function restore(){
    stop();
    const [,goal,source,hint,inputs,outputs]=tasks[$("bug").selectedIndex];
    $("bug-task").textContent=goal+" Test cases · "+inputs.map((n,i)=>n+" → "+outputs[i]).join(", ");
    $("bug-code").value=source;
    $("bug-help").open=false;
    $("bug-help").querySelector("p").textContent=hint;
    $("bug-out").textContent="";
  }
  $("bug").onchange=$("bug-reset").onclick=restore;
  $("bug-stop").onclick=$("compare-stop").onclick=stop;
  $("bug-code").oninput=()=>{stop();$("bug-out").textContent="";};
  $("bug-run").onclick=()=>{
    const [,,,,inputs,outputs]=tasks[$("bug").selectedIndex];
    const checks=inputs.map(n=>"stdio.println(solve("+n+"));").join("\n  ");
    execute("bug",$("bug-code").value+"\n\n"+program(checks),outputs.join("\n"));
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
  function compare(){
    stop();
    const lang=$("peer").value, a=Number($("one").value), b=Number($("two").value);
    const [note,source]=examples[lang];
    $("peer-name").textContent=lang+" · expected "+a+" then "+(a+b);
    $("peer-code").textContent=source.replace("FIRST",a).replace("SECOND",b);
    $("atto-example").textContent=counter("a.send("+a+");\n  a.send("+b+");");
    $("compare-note").textContent=note;
    $("compare-out").textContent="";
    $("compare-run").onclick=()=>execute("compare",$("atto-example").textContent,a+"\n"+(a+b));
  }
  for(const id of ["peer","one","two"])$(id).onchange=compare;
  compare();
  window.addEventListener("hashchange",stop);
})();
