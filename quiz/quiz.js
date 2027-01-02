"use strict";

// Keep each answer key, difficulty and walkthrough with its question when shuffling.
// Each alternative pairs the choice with feedback shown only if selected and graded.
// Each Markdown list item traces one path. Only grading reveals the step and outcome.
// Keep IDs and legacy aliases stable. Increment version when a choice changes meaning or order.
const invocationNote = "\n\n* A logical invocation stack records one call to an actor’s receive handler, including its arguments, local variables, nested calls and where to resume. If the handler pauses, that information stays with the call even if a different worker thread resumes it.";
function program(body) {
  return `pub fnc main(): int {
  ${body}
  return 0;
}`;
}

function counter(messages) {
  return `define serial actor Counter as
  state {
    let int total = 0;
  }
  receive(ActorMail<int> mail): void using state.read, state.write {
    val int amount = mail.value;
    self.handle_state(critical-write |s| -> {
      s.total = s.total + amount;
    });
    stdio.println(self.handle_state(critical-read |s| -> s.total));
    return;
  }
end

${program("val a = spawn Counter();\n  " + messages)}`;
}

const questions = [
  {
    id: "q001", legacy: "6e38ig", level: "Easy", topic: "actors",
    prompt: "A shop needs a cart that remembers items and a one-time delivery estimate. How do Atto actors and tasks fit these two jobs?",
    correct: ["An actor keeps private state and receives messages through a mailbox", "A task does one piece of work and produces a result"],
    alternatives: [
      ["A task has a mailbox where other code can send it messages","A task returns a result. A mailbox belongs to an actor."],
      ["Every actor needs its own operating-system thread","The scheduler can run many actors on a few threads."]
    ],
    hint: "Which one stays around to answer more requests?",
    predict: "After one request, what stays?",
    tryIt: "If the shopper returns ten minutes later, which part of the work still needs to remember the first visit?",
    explanation: "The cart receives messages such as AddItem and GetTotal. Its private state connects those requests. A delivery estimate needs one set of inputs and produces one answer. A task can finish as soon as it returns that answer. Both can run on a shared pool of worker threads.",
    diagram: `- **Actor** → _receives messages_ → keeps state for the next one
- **Task** → _does one job_ → returns a result`,
    example: `| Question | Actor | Task |
| --- | --- | --- |
| Mailbox? | Yes | None |
| Lifetime | Many messages | One job |
| Good for | Cart | Price lookup |`
  },
  {
    id: "q002", legacy: "1xhsux9", level: "Easy", topic: "actors",
    prompt: "A shop must remember what is in a customer’s cart from one request to the next. Should the cart be an actor or a task?",
    correct: ["An actor, because it keeps its private state between messages"],
    alternatives: [
      ["A task per request, keeping the items in each task’s local variables","The next request starts with new local variables. It would need a separate place to recover the earlier items."],
      ["An actor whose mailbox alone stores the items after it handles each request","Once the actor handles an AddItem message, it needs a record of that item in its state. The mailbox holds pending messages."]
    ],
    hint: "Which one is still there when the second request arrives?",
    predict: "Who remembers the earlier change?",
    tryIt: "The shopper adds tea, closes the page and comes back to add milk. Where will the tea be recorded?",
    explanation: "The cart must outlive any one request. An actor holds its state between messages, so AddItem can arrive now and GetTotal can arrive later. A task is finished once it returns.",
    diagram: `- **AddItem message** → _Cart handles it_ → item saved in private state
- **GetTotal message** → _same Cart handles it_ → total includes the saved item`
  },
  {
    id: "q003", legacy: "1p7e179", level: "Easy", topic: "actors",
    prompt: "Checkout needs to look up one exchange rate and then use it. Nothing has to be remembered afterwards. Which is the simpler fit?",
    correct: ["A task that looks up the rate and returns it"],
    alternatives: [
      ["An actor that stays alive after the lookup to wait for more messages","There is no next request for this mailbox to handle."],
      ["An actor that keeps a history of all the rates Checkout has seen","A history could help with later comparisons, but this checkout only needs one rate."]
    ],
    hint: "Is this a job with an end, or something that must stay available?",
    predict: "Where is the rate needed?",
    tryIt: "How would your choice change if the shop needed to reuse the last rate for hundreds of future orders?",
    explanation: "This is one job with one answer, so a task fits. Checkout starts it, can do other work, and awaits the rate when it needs it. If many requests later need a shared cache of rates, an actor could own that cache.",
    diagram: `- **Checkout** → _starts a task_ → lookup runs
- **Finished lookup** → _await_ → exchange rate`
  },
  {
    id: "q004", legacy: "sbu21i", level: "Easy", topic: "actors",
    prompt: "Checkout needs two answers. A task is calculating the shipping fee and the Cart actor knows the item total. How can Checkout get each value?",
    correct: ["Await the task to get its result", "Send the actor a request message and wait for its reply"],
    alternatives: [
      ["Read the actor’s private fields through its ActorRef","An ActorRef addresses messages. It exposes no fields."],
      ["Send a message to the task’s mailbox","A task delivers its result to whoever awaits it."]
    ],
    hint: "One gives back a result when it ends. The other answers messages.",
    predict: "How does a caller get a value?",
    tryIt: "Once Checkout has both numbers, which part of the system might still receive an AddItem request?",
    explanation: "Awaiting a task pauses the caller until the result is ready, without tying up a thread. An ActorRef is an address for sending messages. It does not let other code read the actor’s fields or call its methods directly.",
    diagram: `- **Task** → _await_ → result
- **Actor** → _send a request_ → reply message`
  },
  {
    id: "q005", legacy: "1w5tjwr", level: "Easy", topic: "actors",
    prompt: "When does an Atto task end, and when does an Atto actor end?",
    correct: ["A task ends when its work returns, fails or is cancelled", "An actor can handle many messages until it is stopped or fails"],
    alternatives: [
      ["An actor stops as soon as its mailbox is empty","An empty mailbox can mean the actor is idle between requests."],
      ["A task stays available for another job after it returns","Returning finishes this job. Another job needs another task."]
    ],
    hint: "Compare one errand with a shop that stays open.",
    predict: "What happens when this work ends?",
    tryIt: "The last customer gets a reply and the mailbox is empty. What would happen if another customer arrived?",
    explanation: "A task’s life is as long as its one job. An actor stays available: after it handles a message, it can take the next one from its mailbox. Stopping it closes the mailbox to new messages and cleans up what it owns.",
    diagram: `- **Task lifetime** → _job finishes_ → task is done
- **Actor lifetime** → _message handled_ → ready for the next message`
  },
  {
    id: "q006", legacy: "m0k7rf", level: "Easy", topic: "actors",
    prompt: "Cart starts a task to calculate shipping for the items in the cart right now. How should Cart give it the current weight if the shopper might add items while the task runs?",
    correct: ["Read the weight and give the task its own copy"],
    alternatives: [
      ["Give the task a reference to the live weight in Cart’s mutable state","The task could see a later weight, and Cart’s mutable state must stay private."],
      ["Let the task read Cart’s weight field directly through an ActorRef","An ActorRef lets the task send messages to Cart. It gives no direct access to fields."]
    ],
    hint: "What can the task use safely even if the cart changes while it runs?",
    predict: "Where should each calculation run?",
    tryIt: "The order weighs 2 kg at checkout and 3 kg a moment later. Which weight should this quote use?",
    explanation: "The task can still be running after the cart changes. A copied number stays the same and cannot damage Cart’s state. Atto does not allow a task to capture an actor’s mutable state. When the task finishes, Cart can store the shipping price itself.",
    diagram: `- **Cart** → _copy the weight_ → task has its own value
- **Shipping task** → _return the price_ → Cart updates its own state`
  },
  {
    id: "q007", legacy: "1rkpcj4", level: "Easy", topic: "actors",
    prompt: "An app must resize 50 photos and show how many are finished. Which parts of this design use Atto tasks and actors well?",
    correct: ["Use tasks to resize the photos, with a limit on how many run at once", "Let one actor own the finished count and receive a message after each photo"],
    alternatives: [
      ["Let each task read and update the same ordinary counter without coordination","Two tasks could both read 12 and write 13, losing one update."],
      ["Give each task its own count starting at zero and display the last count received","Each task reports only its own photo. The display needs the total across all photos."]
    ],
    hint: "Which part is a set of separate jobs, and which part must be remembered?",
    predict: "Who needs the result?",
    tryIt: "Two photos finish together when the screen shows 12. Which design makes sure it reaches 14?",
    explanation: "Each resize is a separate job, so tasks fit. The count is shared information that changes over time, so give it one owner. Tasks and actors work well together: tasks do the work and an actor keeps track of it.",
    diagram: `- **Photo** → _resize in a task_ → finished image
- **Finished image** → _message to the counter actor_ → count goes up by one`
  },
  {
    id: "q008", legacy: "1ql700", level: "Easy", topic: "actors",
    prompt: "Checkout starts a child task and discards its handle. The task fails. Separately, an unhandled panic stops the Cart actor. Who handles each failure?",
    correct: ["The task’s failure goes to the parent scope that started it", "The actor’s failure goes to its supervisor, which can start a replacement"],
    alternatives: [
      ["Send both failures to Cart’s supervisor because both happened during checkout","Cart’s supervisor manages Cart. The task belongs to the request scope that started it."],
      ["Have Checkout retry the failed task automatically whenever Cart restarts","These failures have separate owners. Restarting Cart does not schedule a retry of Checkout’s task."]
    ],
    hint: "Who started the child task, and who supervises Cart?",
    predict: "Who learns about the failure?",
    tryIt: "If Checkout discards its task handle before the task fails, who still needs to know about the failure?",
    explanation: "The request scope is the block of code responsible for the task. It learns about the failure even if Checkout discards the task handle. Cart’s supervisor applies its restart policy. If it starts a replacement, the new actor begins a new lifetime.",
    diagram: `- **Failed task** → _report_ → parent scope
- **Failed actor** → _report_ → supervisor`
  },
  {
    id: "q009", legacy: "6xvbtb", level: "Easy", topic: "actors",
    prompt: "What memory belongs to an Atto actor, and what belongs to a running Atto task?",
    correct: ["An actor owns a private heap that lasts from one message to the next", "A task has its own logical call stack* for local variables and the next step to run"],
    alternatives: [
      ["Two tasks running on the same worker thread resume from one shared call stack","Each suspended task needs its own local values and return point."],
      ["An actor stores the cart’s items in a handler’s local variables between messages","A handler’s local variables belong to that call. The next message needs access to state that outlives the call."]
    ],
    hint: "Which memory must last between messages, and which is needed only until the job is done?",
    predict: "What must survive a pause?",
    tryIt: "A task pauses midway through a calculation and resumes on a different worker thread. What information must travel with it?",
    explanation: "The actor’s heap holds what it must remember, such as the items in a cart. The task’s call stack holds what one job needs while it runs or waits. That stack is no longer needed once the task has finished and cleaned up.\n\n* A logical call stack records one task’s active calls and local values. A different worker thread can use that record to resume the task.",
    diagram: `- **Actor** → _remember between messages_ → private heap
- **Task** → _remember where this job is_ → own logical call stack`
  },
  {
    id: "q010", legacy: "1316kle", level: "Easy", topic: "languages",
    prompt: "A Cart actor waits for a price before updating its total. How do Swift actors and ordinary Atto actors compare?",
    correct: ["Both languages have built-in support for actors","Both can let an actor start other work while an earlier call or message is waiting","A Swift caller can await an isolated actor method, while an Atto caller sends a message to an ActorRef"],
    alternatives: [
      ["Swift gives every actor a separate heap","Swift isolates access without requiring a heap per actor."]
    ],
    hint: "Compare how you talk to the actor and where its objects live.",
    predict: "How do you ask for work?",
    tryIt: "A shopper removes the item while the price request is pending. What assumption should the original operation recheck?",
    explanation: "Both languages protect an actor’s state from being changed by two pieces of code at once. In both, state may have changed by the time a paused handler resumes, so check it again. Swift actors live in the program’s shared heap. Atto’s design gives each actor its own. A serial Atto actor finishes one message before it starts the next.",
    diagram: `- **Swift caller** → _await a method call_ → actor’s result
- **Atto caller** → _send to an ActorRef_ → actor’s mailbox`
  },
  {
    id: "q011", legacy: "fjfjbw", level: "Easy", topic: "languages",
    prompt: "A Java team uses Akka for actors. How does that differ from writing actors in Atto?",
    correct: ["Akka is a library added to Java or Scala, while actors are part of the Atto language", "Java allows an Akka message to contain a mutable reference to an actor’s private object, which Atto’s compiler is designed to reject"],
    alternatives: [
      ["Each Akka actor gets a separate Java heap even when both actors run in the same JVM","Akka actors in one JVM can share references to objects on the same heap."],
      ["Sending an object between local Akka actors automatically makes it immutable","Sending a message does not change the Java object’s mutability. The sender must avoid changing a shared object."]
    ],
    hint: "Who can check that two actors do not share something they both change?",
    predict: "Who checks the message boundary?",
    tryIt: "Suppose a sender keeps a writable list after sending it to a second actor. Who could still change the list?",
    explanation: "Akka tells programmers to send immutable messages, but the Java compiler does not enforce it. Because actors are built into Atto, its compiler can know where one actor ends and another begins, and check what crosses between them.",
    diagram: `- **Akka on Java** → _keep messages immutable_ → rule the programmer follows
- **Atto** → _keep actor state private_ → rule the compiler is designed to check`
  },
  {
    id: "q012", legacy: "a0ohp2", level: "Easy", topic: "languages",
    prompt: "An order service receives messages in Elixir and in Atto. How do the two designs compare?",
    correct: ["Both keep one process’s or actor’s state private from the others", "Elixir runs on the BEAM virtual machine, while Atto aims to compile programs ahead of time", "An Elixir mailbox can hold any kind of value, while Atto is designed to check message types when compiling"],
    alternatives: [
      ["Elixir checks at compile time that each message matches one of the recipient’s receive patterns","Elixir matches messages against receive patterns while the process runs."]
    ],
    hint: "Compare where the code runs and when a wrong message is noticed.",
    predict: "When can a bad message be noticed?",
    tryIt: "What if a sender puts a name where the receiving service expects an order number?",
    explanation: "Elixir and Atto share the idea of isolated processes or actors that send messages and have supervisors. Elixir matches messages by shape while the program runs. Atto’s goal is to catch a message of the wrong type before the program starts.",
    diagram: `- **Elixir message** → _match while running_ → handled, or left in the mailbox
- **Atto message** → _check type while compiling_ → accepted, or a compiler error`
  },
  {
    id: "q013", legacy: "10sesxw", level: "Easy", topic: "languages",
    lab: ["Start at 7. How many updates survive two separate sends?", counter("a.send(7);\n  a.send(1);\n  a.send(1);")],
    prompt: "Two requests add to the same page-view count at the same time. How does an ordinary Java field compare with state inside an Atto actor?",
    correct: ["In Java, two threads can overwrite each other’s update unless you use a lock or an atomic type", "In Atto, a critical-write lets only one handler change the actor’s count at a time"],
    marbles: {title: "Two increments with exclusive access", lanes: [["Handler A","Read 7","Write 8","",""],["Handler B","Wait","Wait","Read 8","Write 9"]]},
    alternatives: [
      ["Declaring the Java count volatile makes count++ an indivisible update","Visibility alone does not combine the read and write. Two threads can still read the same old count."],
      ["In Atto, reading the count first and protecting only the final assignment prevents lost updates","Two handlers could read the same old value. The protected update must include the read and increment."]
    ],
    hint: "What happens if both requests read 7 before either one writes 8?",
    predict: "Both add one to 7. What can overlap?",
    tryIt: "Starting at 7, what two numbers should the requests write if each sees the previous update?",
    explanation: "Adding one means reading the old value and writing a new one. In Java, two threads can both read 7 and both write 8, which loses a view. In Atto the count is private. Handlers change it through critical-write, so the second change sees the first and the count becomes 9.",
    diagram: `- **Two Java threads** → _both read 7_ → 8, one update lost
- **Two Atto handlers** → _write one at a time_ → 9, both counted`
  },
  {
    id: "q014", legacy: "b9xs05", level: "Easy", topic: "languages",
    prompt: "A Go function starts a goroutine. An Atto function starts a child task with do task and discards the handle. Can each function finish while its work is still running?",
    correct: ["The Go function can return while its goroutine continues","The Atto scope must wait for the child to finish, even if it cancels the child first"],
    alternatives: [
      ["Go cancels the goroutine as soon as the function returns","Returning does not signal cancellation to a goroutine."],
      ["Discarding the Atto handle detaches the task from its parent scope","The handle lets a caller wait for a result. Discarding it leaves the scope responsible for the child."]
    ],
    hint: "After the function returns, is anyone still responsible for the work?",
    predict: "What if the work is unfinished?",
    tryIt: "Both requests are waiting on a slow server when the function reaches return. Which scope can finish first?",
    explanation: "In Go, a forgotten goroutine can keep running and hold memory. This is called a goroutine leak. Go programmers use tools such as context and WaitGroup to prevent it. In Atto, do task discards the handle. The parent scope waits for the task or cancels it and waits for it to stop.",
    diagram: `- **Go function returns** → _goroutine continues_ → your code must track it
- **Atto scope reaches its end** → _task still running_ → wait, or cancel first`
  },
  {
    id: "q015", legacy: "e868qj", level: "Easy", topic: "languages",
    prompt: "A customer lookup finds no matching account. How can a Java method returning Customer and an Atto function returning Option<Customer> report that outcome?",
    correct: ["A Java method can return null, and using it without checking can throw a NullPointerException", "An Atto function returns an Option, which is either Some customer or None"],
    alternatives: [
      ["Atto returns null and expects the caller to remember to check","Option makes the missing case explicit in the type."],
      ["The Java compiler rejects every method that might return null","Ordinary Java reference types allow null."]
    ],
    hint: "Can you tell from the return type that the customer might be missing?",
    predict: "What can represent a missing customer?",
    tryIt: "If the caller tries to read the customer’s name immediately, what could go wrong in each version?",
    explanation: "Atto has no null. A return type of Option<Customer> tells the caller that the customer may be missing, and the caller must take the value out before using it. Java also has an Optional type, but ordinary object references can still be null.",
    diagram: `- **Java lookup** → _nobody found_ → may return null
- **Atto lookup** → _nobody found_ → None`
  },
  {
    id: "q016", legacy: "1legwa5", level: "Easy", topic: "languages",
    lab: ["Try zero, then change count to 3. Which branch runs?", program('val count = 0;\n  if count > 0 do\n    stdio.println("items");\n  else\n    stdio.println("empty");\n  fi')],
    prompt: "A JavaScript cart uses if (count) to check a nonnegative item count. Which condition expresses the same test in Atto?",
    correct: ["count > 0"],
    alternatives: [
      ["count","JavaScript treats zero as false. Atto needs a Boolean expression here."],
      ["count >= 0","This is true even when count is zero, so an empty cart would pass the test."]
    ],
    hint: "What type must an Atto condition have?",
    predict: "Can this value be a condition?",
    tryIt: "Test each condition with an empty cart and with exactly one item. Which results should you see?",
    explanation: "JavaScript turns other values into true or false for you. That is short, but an empty string and 0 are both treated as false, which can hide a mistake. Atto requires a bool, so you say exactly what you mean.",
    diagram: `- **JavaScript count of 0** → _converted for you_ → false
- **Atto count of 0** → _compare it yourself_ → count > 0 is false`
  },
  {
    id: "q017", legacy: "1lgb1qg", level: "Easy", topic: "languages",
    lab: ["After running this, replace 5 with \"five\". Can the addition run?", 'fnc next(int n): int {\n  return n + 1;\n}\n\n' + program("stdio.println(next(5));")],
    prompt: "A function expects an integer and adds 1 to it. You pass the string “five”. With ordinary Python execution and no separate type checker, when does this fail in Python versus Atto?",
    correct: ["In Python, when that line runs. In Atto, when the program is compiled."],
    alternatives: [
      ["Both compilers reject the argument before execution","A Python type hint alone does not enforce the argument type."],
      ["Both programs start and fail when the addition runs","attoc can reject the string before the function ever runs."]
    ],
    hint: "Which language checks types before the program starts?",
    predict: "When is the bad argument detected?",
    tryIt: "If the call sits in a branch that never runs, when could someone still catch the mistake?",
    explanation: "Python does not enforce type hints when it runs, so the mistake shows up only if that line is reached and the value causes an error. A separate tool such as mypy can find it earlier. Atto’s compiler checks types first and refuses to build the program.",
    diagram: `- **Python** → _run the program_ → error if that line fails
- **Atto** → _compile the program_ → error before it starts`
  },
  {
    id: "q018", legacy: "xvgecg", level: "Easy", topic: "languages",
    prompt: "A team builds a TypeScript app and an Atto app. Once type checking succeeds, what kind of code will each app normally run?",
    correct: ["TypeScript’s types are normally removed, and the resulting JavaScript runs in an engine such as V8", "Atto aims to use the checked types to produce native code or WebAssembly ahead of time"],
    alternatives: [
      ["The generated JavaScript validates each incoming value against its TypeScript annotation","TypeScript usually removes annotations. Checking incoming data requires runtime validation."],
      ["Atto waits until a function is first called to compile its body into machine code","Atto’s ahead-of-time design compiles the code before the program starts."]
    ],
    hint: "Which program is still JavaScript after its types have been checked?",
    predict: "What runs after type checking?",
    tryIt: "If a web response promises a number but sends text, what would still need checking after the build?",
    explanation: "TypeScript helps you catch mistakes while editing and building. Its types usually leave no trace in the JavaScript, so data from outside, such as a web response, still needs its own check. Atto’s compiler can also use types to decide how values are laid out in memory. Outside data must be checked there too.",
    diagram: `- **TypeScript** → _check, then remove types_ → JavaScript
- **Atto** → _check, then compile_ → native code or WebAssembly`
  },
  {
    id: "q019", legacy: "h99yri", level: "Easy", topic: "languages",
    prompt: "Compare a block obtained from malloc in C with an ordinary owned value in Atto. Once the owner no longer needs it, who arranges cleanup?",
    correct: ["In C, the programmer calls free. In Atto, the compiler aims to work out where cleanup belongs."],
    alternatives: [
      ["The C compiler frees the allocated block when the local pointer leaves scope, just as Atto aims to clean up an owned value","The pointer can disappear while the allocated block remains. C code must arrange to free that block."],
      ["Both programs need an explicit call to free for each ordinary owned value","Atto aims to derive cleanup from ownership. A C program must arrange cleanup for its malloc allocation."]
    ],
    hint: "Which language checks who owns each value?",
    predict: "Who decides the object is finished?",
    tryIt: "A function allocates a buffer and returns early on an error. How does the buffer get released on that path?",
    explanation: "In C, forgetting to call free leaks memory, and using memory after freeing it is a serious bug. Atto’s design tracks which part of the program owns each value, so the compiler can arrange the cleanup and reject code that would use the value afterwards.",
    diagram: `- **C** → _programmer calls free_ → memory released
- **Atto** → _compiler follows ownership_ → memory released`
  },
  {
    id: "q020", legacy: "u7c92u", level: "Easy", topic: "languages",
    prompt: "A payment is declined, which is a failure the program should expect. Which descriptions of handling it are correct?",
    correct: ["Go usually returns an error value next to the result", "Rust usually returns a Result that is either Ok or Err", "Atto can return a Result, or throw an Error for a caller to catch"],
    alternatives: [
      ["Rust usually throws an exception for a caller to catch","Rust callers can match Ok and Err or propagate Err with ?."]
    ],
    hint: "Which languages return the failure like any other value?",
    predict: "How can a caller spot failure?",
    tryIt: "The bank declines the card but the shopper can try another. How can Checkout return control to the payment screen?",
    explanation: "Go usually returns an error alongside the result. Rust uses Result to carry either success or failure. Atto supports returning a Result and also lets a caller catch a thrown Error. A panic inside an Atto actor follows the supervision policy and cannot be handled by an ordinary catch.",
    diagram: `- **Go** → _return two values_ → result and error
- **Rust** → _return one value_ → Ok or Err
- **Atto** → _return or throw_ → Result or caught Error`
  },
  {
    id: "q021", legacy: "4xn8pg", level: "Easy", topic: "languages",
    prompt: "A team can build its Cart actor with Actix or Ractor in Rust, or use Atto’s built-in actors. Which guarantees and services can each approach provide?",
    correct: ["Actix and Ractor add actors through Rust libraries","Atto aims to have the compiler check that each actor owns its mutable state","Both approaches can support typed messages and schedule actors"],
    alternatives: [
      ["Using Actix or Ractor automatically gives all Rust objects separate actor heaps","A Rust library cannot change the heap model of all Rust code."]
    ],
    hint: "Which rules would still apply to ordinary code outside the actor library?",
    predict: "Who defines the actor rules?",
    tryIt: "A developer puts a shared, lock-protected counter in a message. Which rules decide whether that message is allowed?",
    explanation: "Actix and Ractor can define message types and arrange when handlers run. Rust still allows code to share mutable data safely through locks. Atto aims to make each actor’s ownership of mutable data a rule that the compiler checks whenever data crosses between actors.",
    diagram: `- **Rust** → _Actix or Ractor_ → library actors
- **Atto** → _language and compiler_ → native actors`
  },
  {
    id: "q022", legacy: "kpun0t", level: "Easy", topic: "languages",
    prompt: "A shopping cart can be an Orleans grain on .NET or an Atto actor. What does each design provide?",
    correct: ["Orleans provides virtual actors called grains on .NET","Orleans can activate grains on demand and supports configurable persistence","Atto builds actors into the language and aims to have the compiler manage cleanup of each actor’s private data"],
    alternatives: [
      ["Every Orleans grain has a separate heap enforced by the C# type system","Grain scheduling controls access within a shared .NET heap."]
    ],
    hint: "Separate how the cart starts, how it saves items and who can change those items in memory.",
    predict: "What supplies the actor model?",
    tryIt: "If a cart can reload its saved items after a restart, what does that tell you about its memory while it is running?",
    explanation: "An Orleans client can address a grain by identity and let Orleans activate it when needed. A grain can use configured storage to save its state. Atto instead specifies who owns an actor’s mutable data in the language. Saving data and keeping it private while the actor runs solve different problems.",
    diagram: `- **.NET application** → _Orleans framework_ → virtual grains
- **Atto program** → _native actor semantics_ → actor ownership domain`
  },
  {
    id: "q023", legacy: "2vey3z", level: "Easy", topic: "languages",
    prompt: "A team is comparing actors in Pony and Atto. How does each language control access to data and reclaim memory?",
    correct: ["Both languages have built-in actors","Pony uses reference capabilities to control who can read, change or share an object","Pony collects garbage within actors. Atto aims to have the compiler arrange cleanup without tracing guest objects."],
    alternatives: [
      ["Both execute multiple behaviors concurrently within each actor by default","A single active behavior can leave later messages queued."]
    ],
    hint: "Consider two separate questions. Who may still use an object, and how is its storage released?",
    predict: "How is unused memory reclaimed?",
    tryIt: "An actor sends a list and drops its last reference. What would you need to know before reusing the list’s storage?",
    explanation: "In Pony, a reference capability describes what code can do through that reference. Pony uses these rules to share or transfer data safely and collects garbage within actors. Atto aims to use ownership information to arrange cleanup at compile time. Pony runs one behavior at a time in an actor, while Atto also supports overlapping message handlers.",
    diagram: `- **Pony actor** → _reference capabilities and GC_ → safe actor state
- **Atto actor** → _ownership and compiler cleanup_ → zero tracing guest GC target`
  },
  {
    id: "q024", legacy: "tzwh14", level: "Intermediate", topic: "languages",
    prompt: "Suppose Rust required every actor to own its mutable data, as Atto proposes. Why would this change reach beyond an actor library?",
    correct: ["Rust already allows code to share mutable data through Arc and Mutex","The compiler, allocator and runtime would need to agree on how actor ownership works","Existing libraries and calls to foreign code would need rules for references into an actor’s heap"],
    alternatives: [
      ["Rust lacks the ability to express typed messages or implement actor schedulers","Rust libraries can supply both message types and scheduling."]
    ],
    hint: "Follow a reference from an actor into an existing Rust library and back.",
    predict: "What assumptions do callers make?",
    tryIt: "A library keeps a pointer after an actor calls it. What happens if that actor stops before the library uses the pointer?",
    explanation: "A Rust library can already provide mailboxes and scheduling. A language-wide ownership rule would also have to cover where data is allocated, which references may leave an actor and how code outside the library handles them. Existing code that shares a value behind a lock would need a defined way to interact with the new rule.",
    diagram: `- **Existing Rust** → _shared-memory contracts_ → compatibility constraints
- **Native actor isolation** → _compiler and runtime changes_ → stronger structural boundary`
  },
  {
    id: "q025", legacy: "1srabiv", level: "Easy", topic: "languages",
    prompt: "A function owns a temporary buffer that nobody else needs after it returns. How can Rust and Atto both arrange for cleanup?",
    correct: ["Use ownership to release the buffer without requiring a tracing garbage collector"],
    alternatives: [
      ["Keep the buffer until a collector scans the heap for unreachable objects","For this buffer, the end of ownership can tell the program when to release the storage."],
      ["Require the function to call free explicitly on each path that returns","The compiler can arrange cleanup when ownership ends, including on early returns."]
    ],
    hint: "What does the compiler know about this buffer when the function ends?",
    predict: "Who knows when a value is finished?",
    tryIt: "Would the same cleanup point still work if the function returned the buffer to its caller?",
    explanation: "Rust drops an owned buffer when its owner goes out of scope unless ownership moves elsewhere. Atto aims to use the same kind of ownership information to plan cleanup. If the function returns the buffer to its caller, the caller still needs it.",
    diagram: `- **Ownership** → _cleanup_ → reclamation
- **Rust or Atto value** → _owner is finished_ → memory can be reclaimed`
  },
  {
    id: "q026", legacy: "uknj1r", level: "Easy", topic: "languages",
    prompt: "Two Rust threads update a shared cart under a lock. How would two Atto actors typically coordinate an update to one cart?",
    correct: ["One actor owns the cart’s mutable data and the other sends a typed message requesting the update"],
    alternatives: [
      ["Give each actor a reference to the same mutable cart and use a lock to take turns","Locks can coordinate Rust threads. Atto keeps the mutable cart in one actor’s private heap."],
      ["Run both actors on the same worker thread so each can edit the cart directly","Sharing a worker thread changes when code runs. It gives neither actor access to the other’s private data."]
    ],
    hint: "Who owns the list of items, and who needs to request a change?",
    predict: "What can another thread reach?",
    tryIt: "If one actor moves to a different worker thread, should that change which cart it can edit?",
    explanation: "Rust threads can share an allocation using Arc and protect updates with Mutex. Atto places the mutable cart in one actor’s private heap. Another actor can send AddItem to that actor and wait for a reply.",
    diagram: `- **Actor** → _message boundary_ → private state
- **Rust threads** → _share an Arc_ → same heap object`
  },
  {
    id: "q027", legacy: "1r9dy1h", level: "Easy", topic: "languages",
    prompt: "A Rust developer wants a Cart with a mailbox, message handlers and supervision. Where does that actor behavior come from in Rust compared with Atto?",
    correct: ["Rust normally uses a library for actors. Atto defines actors in the language."],
    alternatives: [
      ["Defining a Rust struct creates its mailbox, just as declaring an Atto actor does","A struct defines data. It supplies no mailbox or scheduling."],
      ["Starting a Rust thread registers it as a supervised actor","Rust threads have no built-in supervisor restart policy."]
    ],
    hint: "What does declaring a data type give you before you add any runtime support?",
    predict: "What defines an actor here?",
    tryIt: "If the developer removes the actor library from the Rust project, what would still deliver AddItem messages to Cart?",
    explanation: "Rust provides tools such as threads and channels. A library can combine them into an actor system with mailboxes and a restart policy. Atto defines actors in the language, so the compiler can recognize an actor declaration and check how code uses it.",
    diagram: `- **Rust** → _actor framework_ → library
- **Atto** → _define actor_ → language construct`
  },
  {
    id: "q028", legacy: "1onzk3c", level: "Easy", topic: "languages",
    prompt: "Two services hold references to the same Java cart object. How does that compare with two services holding an ActorRef to an Atto Cart?",
    correct: ["Java references can point to one mutable object on a shared heap. An ActorRef lets a service send messages to Cart."],
    alternatives: [
      ["Making the Java cart’s item field private gives each service its own copy of the cart","A private field controls which code can access it. The two references can still point to the same object."],
      ["An ActorRef lets either service directly update Cart’s fields while holding a lock","The actor owns its private data. A service can ask Cart to update it by sending a message."]
    ],
    hint: "What can a service do with each kind of reference?",
    predict: "Who can hold a mutable reference?",
    tryIt: "If one service adds a book, where must the other service look to learn the new total?",
    explanation: "Calling a Java method through either reference can update the same object. In Atto, both services can send requests to Cart, but only Cart’s own code can access the item list in its private heap.",
    diagram: `- **Java object** → _references_ → shared heap
- **Atto actor** → _owns its objects_ → private mutable heap`
  },
  {
    id: "q029", legacy: "8nqn16", level: "Easy", topic: "languages",
    prompt: "A Java program and an Atto program both discard an old cart. How does Atto aim to release the cart’s memory?",
    correct: ["Have the compiler use ownership and lifetimes to arrange cleanup without tracing guest objects"],
    alternatives: [
      ["Mandatory manual free calls for all objects","Ownership information lets the compiler plan cleanup."],
      ["A separate tracing garbage collector for each actor","Private heaps do not require tracing live objects."]
    ],
    hint: "What can be known before the program runs, and what needs a runtime scan?",
    predict: "What signals the end of a lifetime?",
    tryIt: "If Atto code runs on a JVM, could the host and the Atto program manage different sets of objects?",
    explanation: "A typical JVM garbage collector finds which Java objects are still reachable. Atto aims to use ownership information to arrange when the program releases its objects. A managed host can still collect its own objects.",
    diagram: `- **Atto ownership** → _cleanup_ → zero tracing guest GC
- **Java object** → _becomes unreachable_ → garbage collector reclaims it`
  },
  {
    id: "q030", legacy: "3rr26x", level: "Easy", topic: "actors",
    prompt: "Cart owns its item list and receives messages. Does each item also need to be an actor in Atto?",
    correct: ["No. Cart can use ordinary objects and interfaces inside its private heap."],
    alternatives: [
      ["Yes, each mutable item needs its own mailbox","An actor can use ordinary objects for local data."],
      ["Yes, only actors can implement behavior behind an interface","An interface can describe behavior inside an actor."]
    ],
    hint: "Which object needs to receive requests independently of Cart?",
    predict: "Who owns the next update?",
    tryIt: "If an item never gets a request except through Cart, what would a separate mailbox for that item do?",
    explanation: "Cart handles requests such as AddItem and GetTotal. Each item can be an ordinary object with fields and methods. A separate actor becomes useful when something needs to receive its own messages and manage its own lifetime.",
    diagram: `- **Class** → _representation_ → local behavior
- **Actor** → _execution and ownership_ → isolated state and mailbox`
  },
  {
    id: "q031", legacy: "e2kqde", level: "Easy", topic: "languages",
    prompt: "A checkout service needs a Cart to remove an item. What can it do in both Erlang and Atto?",
    correct: ["Send a message asking Cart to update its own private state"],
    alternatives: [
      ["Get a writable reference to Cart’s item list from its process or actor address","An address tells the service where to send a message. It grants no access to the item list."],
      ["Run on the same worker thread as Cart to change the list directly","Worker thread placement controls when the code runs. The list still belongs to Cart."]
    ],
    hint: "Which component should be responsible for changing the list?",
    predict: "How does a request cross the boundary?",
    tryIt: "Checkout only knows Cart’s address and an item number. What information would it send to request a removal?",
    explanation: "An Erlang process and an Atto actor can both keep a cart’s mutable state private. Checkout sends the item number in a removal request. Cart handles that request and can reply with the updated total.",
    diagram: `- **Actor A** → _message_ → Actor B
- **Erlang process A** → _message_ → Erlang process B`
  },
  {
    id: "q032", legacy: "1c2z4o8", level: "Easy", topic: "languages",
    prompt: "Two messages are waiting for the same recipient. How does an ordinary Atto actor differ from a simple Erlang loop that finishes one request before receiving the next?",
    correct: ["Atto can overlap handlers by default. The Erlang loop finishes one request at a time."],
    alternatives: [
      ["Both must finish the first request before starting the second","That ordering fits this Erlang loop and a serial Atto actor. An ordinary Atto actor can overlap handlers."],
      ["Both start the second request as soon as the first pauses","The Erlang loop must reach its next receive. Atto can overlap handlers when capacity is available, but the second request might still wait."]
    ],
    hint: "Does a pause put the recipient back at the point where it takes another request?",
    predict: "What if a second message arrives?",
    tryIt: "If the first handler waits for a timer and there is a free worker thread, what else determines whether the second request can begin?",
    explanation: "One Erlang process runs its loop sequentially even though other processes can run at the same time. Atto can let multiple handlers be in progress inside one actor. Declaring the actor serial keeps later requests waiting until the current handler finishes.",
    diagram: `- **Atto actor** → _dispatch mode_ → concurrent by default
- **Erlang process** → _receive loop_ → one message at a time`
  },
  {
    id: "q033", legacy: "1xbwvrp", level: "Easy", topic: "languages",
    prompt: "An Erlang process and an Atto actor each discard a large temporary list. How do they normally expect to reclaim its storage?",
    correct: ["Erlang normally collects garbage on process heaps. Atto aims to use ownership to plan cleanup."],
    alternatives: [
      ["Both rely on a tracing collector in each private heap","A private heap determines who owns the list. Atto aims to release its storage without a tracing collector."],
      ["Both must keep unused lists until the process or actor stops","Temporary lists can be released while their owner continues to handle new requests."]
    ],
    hint: "Does knowing who owns a heap also tell you how unused objects are found?",
    predict: "Who reclaims an unused object?",
    tryIt: "A process stays alive for a year and replaces its list every second. What has to happen to the old lists?",
    explanation: "Erlang normally collects unreachable data on a process’s heap. Atto aims to have the compiler use ownership and lifetimes to arrange cleanup as values fall out of use. Both approaches allow the owner to keep serving requests.",
    diagram: `- **Erlang process** → _heap cleanup_ → garbage collection
- **Atto actor heap** → _ownership-based cleanup_ → compiler-managed reclamation`
  },
  {
    id: "q034", legacy: "hvt1a3", level: "Easy", topic: "languages",
    prompt: "Two independent requests are ready to run. How does one Node.js JavaScript event loop compare with Atto’s actor scheduler?",
    correct: ["One event loop runs JavaScript callbacks in turn. Atto can schedule separate actors on different worker threads."],
    alternatives: [
      ["Two ready callbacks on the same Node.js event loop run JavaScript in parallel","An event loop runs one JavaScript callback at a time. Node.js can use additional worker threads for parallel work."],
      ["All actors in one Atto process must take turns on one event loop","An Atto process can schedule different actors on separate worker threads."]
    ],
    hint: "Once both requests are ready to compute, who decides which code can run next?",
    predict: "Where can the next callback run?",
    tryIt: "One callback spends a full second calculating a total. What can start on the same event loop during that second?",
    explanation: "Within one Node.js event loop, a long JavaScript callback delays other callbacks on that loop. Node.js also supports worker threads. Atto can schedule actors on different worker threads so that independent requests can run in parallel when worker threads are available.",
    diagram: `- **Node.js** → _JavaScript callbacks_ → event loop
- **Atto** → _actor handlers_ → scheduled across a thread-pool`
  },
  {
    id: "q035", legacy: "tzm8sn", level: "Easy", topic: "languages",
    prompt: "A Node.js handler and an Atto handler each finish using a temporary object. How does Atto aim to handle cleanup differently?",
    correct: ["Atto aims to plan cleanup from ownership. Node.js normally relies on JavaScript garbage collection."],
    alternatives: [
      ["Both release every local object as soon as its callback returns","A caller or another callback might still hold that object. Ending a call alone does not prove the object is unused."],
      ["Both rely on V8 to trace all objects that the program can still reach","V8 manages JavaScript objects in Node.js. Atto aims to manage its own objects through ownership."]
    ],
    hint: "Which information could establish when an object is safe to release?",
    predict: "What ends this value’s lifetime?",
    tryIt: "A callback hands the object to another function before returning. What would make immediate cleanup unsafe?",
    explanation: "In Node.js, V8 can reclaim JavaScript objects once they become unreachable. Atto aims to use ownership and lifetime checks to plan when to release its values. Any host runtime still manages its own objects.",
    diagram: `- **JavaScript object** → _lifetime_ → GC
- **Atto value** → _ownership_ → compiler-managed cleanup`
  },
  {
    id: "q036", legacy: "1akg5g1", level: "Easy", topic: "languages",
    prompt: "A network request takes a second to return. Can Node.js and Atto handle another request during that second?",
    correct: ["Yes. With asynchronous I/O, both can run other work while the first request waits."],
    alternatives: [
      ["Only Atto can do so because a pending Node.js network read occupies the event loop","An asynchronous read lets the event loop run other callbacks while it waits for data."],
      ["Only Node.js can do so because a waiting Atto handler occupies its worker thread","A suspended handler can release its worker thread until the reply arrives."]
    ],
    hint: "Which part of the request needs the CPU during that second?",
    predict: "What can run during the wait?",
    tryIt: "How would the answer change if the first request spent the second calculating instead of waiting for a reply?",
    explanation: "Node.js can register a callback and return to the event loop. An Atto handler can suspend and let the worker thread run another ready job. Once the network reply arrives, the original work can continue.",
    diagram: `- **Network request** → _suspend or callback_ → other work
- **Network reply** → _resume or callback_ → finish the request`
  },
  {
    id: "q037", legacy: "v41s57", level: "Easy", topic: "languages",
    prompt: "How does an ordinary Go goroutine differ from an Atto actor?",
    correct: ["An actor owns a private mutable heap; goroutines can share process memory"],
    alternatives: [
      ["A goroutine’s private stack makes all objects it references private too","Two goroutine stacks can hold pointers to the same object."],
      ["Passing a list between Atto actors lets both keep writing to the same list","A message cannot give two actors unrestricted writes to one list."]
    ],
    hint: "A stack holds local variables. Where is the object that a local pointer refers to?",
    predict: "Can two writers reach one object?",
    tryIt: "A developer copies a pointer into two different local variables. How many copies of the cart are there now?",
    explanation: "Two Go goroutines can hold pointers to the same mutable cart. Each Atto actor owns its heap. Send AddItem to Cart so only Cart changes its list.",
    diagram: `- **Goroutine** → _references_ → shared heap
- **Atto actor** → _ownership boundary_ → private mutable heap`
  },
  {
    id: "q038", legacy: "e3a23a", level: "Easy", topic: "languages",
    prompt: "A team prepares an Atto program and a Python program for deployment. How does Atto’s compilation goal compare with typical CPython execution?",
    correct: ["Atto aims to compile the program ahead of time. CPython typically runs bytecode in a virtual machine."],
    alternatives: [
      ["Atto needs the original source at startup so it can interpret each line","An ahead-of-time build prepares executable code before startup."],
      ["CPython’s cached bytecode is already native machine code for the target CPU","A .pyc file contains Python bytecode that CPython can load and execute."]
    ],
    hint: "Consider the difference between a cached intermediate form and code built for the target.",
    predict: "What prepares this code to run?",
    tryIt: "If you find a .pyc file after running a Python script, what would you need to run it again?",
    explanation: "CPython normally translates Python source into bytecode and executes that bytecode in its virtual machine. Atto’s ahead-of-time design aims to prepare code for the chosen target before the program launches.",
    diagram: `- **Atto source** → _AOT compiler_ → executable
- **Python source** → _CPython bytecode_ → virtual machine runs it`
  },
  {
    id: "q039", legacy: "l3k62z", level: "Intermediate", topic: "building",
    prompt: "Cart and Checkout live in the same package. If Cart changes its private storage, how could separate actor heaps help the compiler avoid rechecking unrelated code?",
    correct: ["The compiler can treat each actor as a smaller unit of work within the package","Private data and typed messages can limit how far the compiler must search for other references to Cart’s storage"],
    alternatives: [
      ["A separate heap lets the compiler ignore changes to the messages Cart accepts","Callers depend on the message types even when the data behind them stays private."],
      ["A separate heap lets Checkout reuse code that contains an inlined copy of Cart’s old implementation","An inlined copy depends on the old function body. The compiler must check that dependency too."]
    ],
    hint: "Which parts of Checkout can depend on Cart’s private storage, and which depend only on its messages?",
    predict: "Which facts does another part use?",
    tryIt: "If Cart replaces a list with a tree and still accepts AddItem, what would a caller need to know about the change?",
    explanation: "A package may contain several actors. If only Cart can change its storage, the compiler may be able to check ownership inside Cart and reuse results for Checkout. That depends on what Checkout used before. A changed message type or an inlined function body can still force a rebuild.",
    diagram: `- **Package** → _namespace dependency_ → source boundary
- **Actor** → _private heap and typed messages_ → finer analysis boundary
- **Private helper changes** → _unchanged dependency contracts_ → potential reuse`
  },
  {
    id: "q040", legacy: "3xw2by", level: "Advanced", topic: "correctness",
    lab: ["Try starting with 1 instead. Which check prevents a negative count in this local example?", program("let items = 0;\n  if items > 0 do\n    set items <- items - 1;\n  fi\n  stdio.println(items);")],
    prompt: "A Cart actor must never report a negative item count. Which parts of Atto’s design help a verifier check that rule?",
    correct: [
      "Cart’s private heap limits which code can change the count",
      "Typed messages identify the updates a handler must consider",
      "Actor contracts state what callers may assume about a reply"
    ],
    alternatives: [
      ["A single receive entry point makes every concurrent handler atomic","Concurrent invocations can interleave at suspension points."]
    ],
    hint: "Who can write the count? Which requests can change it? What must still be true after each change?",
    predict: "What if the count is already zero?",
    tryIt: "The cart holds one item and two requests try to remove it. What has to happen between the first check and the second?",
    explanation: "Start at zero. Increment preserves the rule. Remove must check that the count is positive and decrement it under the same write guard. Otherwise two overlapping removals might both see one item and subtract twice. A private heap narrows the proof to Cart’s code, but handlers still have to coordinate inside Cart.",
    diagram: `- **Increment** → _add one_ → count stays nonnegative
- **Remove** → _check and subtract under one guard_ → stop at zero
- **Reply** → _read protected count_ → caller receives a nonnegative value`
  },
  {
    id: "q041", legacy: "rb770g", level: "Easy", topic: "building",
    prompt: "A project is changing its name from Oreslang to Atto. It still tests saved .ores files and serves older clients. Which changes keep those tests and clients working?",
    correct: ["Use .atto for new source files","Keep the original .ores test files unchanged","Keep the identifiers that existing clients send over the network"],
    alternatives: [
      ["Rename the network identifiers to match the new product name","An older client still sends the original identifier. The server must continue to recognize it."]
    ],
    hint: "Which names do existing clients depend on?",
    predict: "Which tool reads this file?",
    tryIt: "A client installed last year connects without updating. Which parts of the rename could it notice?",
    explanation: "New source files can use .atto. Keep the old .ores files exactly as shipped so the project still tests real older input. Existing clients also depend on the names in their messages. The product can change its display name while continuing to accept those names.",
    diagram: `- **New file** → _choose suffix_ → .atto
- **Old fixture** → _preserve bytes_ → .ores`,
    example: `| Found in | Example | Contributor action |
| --- | --- | --- |
| Current guide | Oreslang | Use AttoLang |
| Legacy test | demo.ores | Keep filename |
| Runtime docs | OresVM | Keep name |`
  },
  {
    id: "q042", legacy: "1qlvz57", level: "Easy", topic: "building",
    prompt: "Which word goes before both build and run when you use Atto’s command-line tool?",
    correct: ["atto"],
    alternatives: [
      ["attoc","attoc is the compiler invoked by the CLI."],
      ["atto-format","Formatting source is separate from building or running it."]
    ],
    hint: "Which tool handles the whole request, from reading your command to launching a program?",
    predict: "Which command starts which job?",
    tryIt: "If you also wanted to format the source, which tool would you expect to accept a format subcommand?",
    explanation: "The main command-line interface (CLI) is atto. Type atto build to build the program or atto run to build and launch it. The attoc command invokes the compiler on supported backends, and atto format invokes the atto-format tool to format source code.",
    diagram: `- **Terminal** → _build and run commands_ → atto
- **Compiler** → _code generation_ → attoc
- **Formatter** → _source formatting_ → atto-format`
  },
  {
    id: "q043", legacy: "1f1bxni", level: "Advanced", topic: "building",
    prompt: "A native library accepts a buffer. Before calling it, what must a client check in the proposed .atto.h header?",
    correct: ["How the target stores the buffer and passes it to the function","Who owns the buffer and how long the library may use it","What effects the call may have and whether both sides use a compatible runtime ABI"],
    alternatives: [
      ["How the library lays out every private field behind an opaque handle","The caller passes the handle back to the library without reading its private fields."]
    ],
    hint: "What must both sides agree on when passing a buffer?",
    predict: ["How are bytes read?","Who releases the storage?"],
    tryIt: "Two library versions export the same function name, but one keeps the buffer after returning. What could break?",
    explanation: "The application binary interface (ABI) specifies how compiled code passes data and calls functions. Even if a function name matches, a client may pass the wrong layout or release a buffer too early. The client needs compatible binary conventions, declared effects and clear rules about who may use the buffer and for how long.",
    diagram: `- **Buffer** → _how passed?_ → layout and ABI
- **Buffer** → _who frees it?_ → ownership contract`
  },
  {
    id: "q044", legacy: "14lacly", level: "Advanced", topic: "building",
    prompt: "An Atto library exports a function that returns a borrowed buffer. How should the compiler generate its proposed .atto.h native header for clients without the library source?",
    correct: ["Use validated exports and the target ABI. Record how the call works, how the buffer is represented and how long the caller may use it."],
    alternatives: [
      ["Emit the symbol and pointer width. The client can infer the borrow lifetime from the address.","An address cannot tell the caller when a borrow ends."],
      ["Derive the header from the build machine’s layout, even when cross-compiling for a different target.","The receiving target determines sizes and alignment."],
      ["Run the library with sample inputs and infer ownership from which buffers survive each call.","A surviving buffer could be borrowed or owned."]
    ],
    hint: "What must a client know about the target machine and the lifetime of the borrowed data?",
    predict: "What must stay valid?",
    tryIt: "A client caches the returned view and then closes the library object. Which fact would tell it whether the view is still usable?",
    explanation: "A pointer can have the right size and still be unsafe to use. If a view expires when its owner closes, the client must know that before it stores or returns the view.\n\nThe proposed compiler emits a deterministic, versioned interface from checked declarations. It records target layout, calling convention, parameter and result representations, ownership, effects and error handling. Reject unsupported representations and duplicate exports. A client checks compatibility with the provider separately. Reading the header executes no library code.",
    diagram: `- **Borrowed buffer** → _check lifetime_ → safe duration of access
- **Native call** → _check target ABI_ → correct layout and calling convention`,
    example: `| Contract | Client needs | Prevents |
| --- | --- | --- |
| ABI | Layout | Wrong offsets |
| Borrow | Lifetime | Stale access |
| Effects | May suspend | Invalid call |`
  },
  {
    id: "q045", legacy: "g4gh84", level: "Intermediate", topic: "building",
    prompt: "A reviewer wants a readable summary of a library’s public declarations. A tool needs the same information in machine-readable form. Which proposed files serve those two purposes?",
    correct: [".attoh for the reviewer",".attoi for the tool"],
    alternatives: [
      [".atto.h for the human-readable semantic report","The native header describes how compiled clients call a library. The semantic report uses a different suffix."],
      [".atto for the tool’s generated metadata","The compiler reads .atto source files to generate the reports."]
    ],
    hint: "Who consumes each generated artifact?",
    predict: ["Who needs a readable description?","What can a tool consume?"],
    tryIt: "If you were comparing two releases without running either one, which files would help you spot a changed public type?",
    explanation: "The compiler uses the same checked declarations to produce a readable .attoh report and machine-readable .attoi metadata. The similar-looking .atto.h header describes the binary interface used for native calls.",
    diagram: `- **Resolved API** → _human review_ → .attoh
- **Resolved API** → _tool input_ → .attoi`
  },
  {
    id: "q046", legacy: "61vdgt", level: "Easy", topic: "actors",
    lab: ["The counter starts at zero. What changes if you send the same message twice?", counter("a.send(3);")],
    prompt: "A team replaces an ordinary Cart class instance with an Atto actor. What does the actor model add?",
    correct: [
      "It has its own private heap",
      "Each active call to its receive handler has its own logical invocation stack*",
      "It passes messages instead of giving other actors pointers into its private mutable heap",
      "It is a unit of concurrency that an M:N scheduler can run on a thread-pool"
    ],
    alternatives: [
      ["It needs a dedicated OS thread","Several actors can take turns on the same thread."],
      ["Other actors can directly modify its fields","A sender asks the actor to change its own state."]
    ],
    hint: "When a worker thread switches from one actor to another, what stays with the first actor?",
    predict: ["What needs to persist between calls?","What has to survive a pause?","Where does the request go?","What can do the work?"],
    tryIt: "Two calls to Cart pause with different item numbers. Where will each call find its own item number when it resumes?",
    explanation: "An ordinary method runs on the caller’s stack. An Atto actor has a private heap and a separate stack for each active receive call. Other actors send it messages to request changes. M:N means the runtime can schedule many actors across a smaller thread-pool." + invocationNote,
    diagram: `- **Actor** → _stores state in_ → private heap
- **Paused handler** → _keeps its place on_ → its own stack
- **Sender** → _delivers a message to_ → actor mailbox
- **Scheduler** → _assigns ready actors to_ → available worker threads`
  },
  {
    id: "q047", legacy: "12nays7", level: "Easy", topic: "languages",
    lab: ["Try changing the second message. Who adds the values?", counter("a.send(2);\n  a.send(5);")],
    prompt: "Go advises, “Don’t communicate by sharing memory. Share memory by communicating.” A counter actor owns a count. Which actions follow this advice in Atto?",
    correct: [
      "A client sends an increment message to the counter’s mailbox",
      "The counter updates its private count when it handles the message",
      "The counter replies with the new count as a value"
    ],
    alternatives: [
      ["The counter sends clients a mutable pointer to its count","A pointer would let clients bypass the actor’s ownership."],
      ["Clients take turns locking and updating a shared counter variable","Locking a shared variable leaves mutation in the clients."]
    ],
    hint: "Who needs permission to change the count, and who only needs to know the result?",
    predict: ["How can the client request an update?", "Who can change the count?", "How does the client learn the result?"],
    tryIt: "The client saves a reply of 5 while the actor processes another increment. What should happen to the saved reply?",
    explanation: "If the count starts at 4 and this is the only increment, the client receives 5. Only the counter actor writes its state. The client gets the result without gaining access to the actor’s memory.",
    marbles: {
      title: "One increment, one reply",
      lanes: [
        ["Client", "Ask", "", "Get 5"],
        ["Counter", "4", "Add 1", "Send 5"]
      ]
    },
    diagram: `- **Client** → _sends increment_ → counter mailbox
- **Counter** → _adds one to 4_ → private count of 5
- **Counter** → _replies with 5_ → client receives a value`
  },
  {
    id: "q048", legacy: "1w26efn", level: "Easy", topic: "actors",
    lab: ["Two actors run the same code. Does B start from A’s total? Either actor can print first.", counter("val b = spawn Counter();\n  a.send(6);\n  b.send(1);")],
    prompt: "Cart and Checkout use the same Atto worker thread pool. When one worker thread pauses Cart and starts running Checkout, what stays private to each actor?",
    correct: [
      "Each actor’s heap and the mutable data stored in it",
      "The logical invocation stack* of each active receive call"
    ],
    alternatives: [
      ["A dedicated worker thread that only that actor can use","Another actor can use that thread on the next turn."],
      ["A separate thread-pool for each actor","Shared actors draw threads from the same thread-pool."]
    ],
    hint: "Consider which data must still be available if a different worker thread resumes Cart.",
    predict: "Does switching work change the owner?",
    tryIt: "Checkout uses a local variable named total, just as Cart does. Which total should Cart see when it resumes?",
    explanation: "All shared actors in one Atto VM share its thread-pool, whether or not they belong to the same ActorGroup. Each actor has its own heap, and each active receive call has its own stack. Running on a thread that previously ran Cart gives Checkout no access to Cart’s private data." + invocationNote,
    diagram: `- **Cart** → _runs on worker thread 1_ → uses Cart’s heap and stack
- **Checkout** → _runs next on worker thread 1_ → uses Checkout’s heap and stack`
  },
  {
    id: "q049", legacy: "170kd7k", level: "Intermediate", topic: "recovery",
    prompt: "Orders supervises Payment, Shipping and Receipts. Which decisions belong to Orders in its role as supervisor?",
    correct: ["Keep track of which children it supervises","Apply a restart policy when a child fails"],
    alternatives: [
      ["Select recipients for group broadcasts","Broadcast membership is a routing decision."],
      ["Decide the dispatch order of ordinary application messages","The mailbox and scheduler control ordinary dispatch."]
    ],
    hint: "Who decides what happens after a child fails?",
    predict: ["Who reports the failure?","Who decides what happens next?"],
    tryIt: "If Payment crashes while Shipping is busy, who decides whether Payment should start again?",
    explanation: "Orders needs to know which actors it supervises so it can apply the right policy when one fails. Delivery routes determine who receives a broadcast. The scheduler and mailbox determine when ordinary messages run.",
    diagram: `- **Child** → _failure notice_ → supervisor
- **Supervisor** → _apply policy_ → restart or stop`
  },
  {
    id: "q050", legacy: "bahv2k", level: "Easy", topic: "recovery",
    prompt: "The Orders actor supervises two child actors, Payment and Shipping. Which data belongs in the Orders actor’s private heap?",
    correct: ["Orders’ own application data, such as its list of pending orders"],
    alternatives: [
      ["Payment’s private payment records and Shipping’s private delivery records","Those records belong to the child actors’ heaps."],
      ["The Atto runtime’s registry of child actors supervised by Orders","The runtime maintains that registry outside Orders’ heap."]
    ],
    hint: "Does the authority to restart a child actor also give Orders access to that actor’s private data?",
    predict: "What information must this participant keep?",
    tryIt: "Orders has 12 pending orders and Payment has 3 declined transactions. Who should still have its own records if Payment restarts?",
    explanation: "Orders keeps its pending orders in its own heap. Payment and Shipping each have a separate private heap. Orders can supervise and restart those child actors without owning their data. The runtime tracks that relationship in its actor registry.",
    diagram: `- **Orders actor** → _stores pending orders_ → Orders heap
- **Payment actor** → _stores payment records_ → Payment heap
- **Shipping actor** → _stores delivery records_ → Shipping heap
- **Atto runtime** → _tracks who supervises whom_ → child registry`
  },
  {
    id: "q051", legacy: "1slu6s0", level: "Easy", topic: "languages",
    prompt: "A server checks 100 delivery prices at once. One version uses Atto tasks and another uses Rust tasks on the Tokio runtime. What can both versions do while waiting for network replies?",
    correct: [
      "Run many tasks on a smaller thread-pool",
      "Pause a task waiting for an asynchronous read so its worker thread can run another ready task"
    ],
    alternatives: [
      ["Give each task its own actor mailbox automatically","A task needs a result path, not an actor mailbox."],
      ["Keep a worker thread free for other tasks while that same thread is blocked inside a synchronous read","A blocking read occupies its thread until the call returns."]
    ],
    hint: "While a request waits for data, what determines whether the worker thread is available for another price lookup?",
    predict: "What can run while data is missing?",
    tryIt: "If the server has four worker threads and four requests are waiting, when could the fifth request begin?",
    explanation: "Atto and Tokio both schedule lightweight tasks. When a network read is pending, the task can save its progress and yield. The same thread can then check another price. A blocking read ties up that thread. Starting a task in either system does not automatically create an actor.",
    diagram: `- **Atto task** → _wait for an asynchronous read_ → thread can run another task
- **Rust task on Tokio** → _yield while waiting for data_ → thread can run another task
- **Blocking read** → _hold the thread_ → other tasks need another thread or must wait`
  },
  {
    id: "q052", legacy: "1n6w6no", level: "Easy", topic: "languages",
    prompt: "Checkout starts a task to save a receipt and discards the handle used to wait for it. How does Atto’s structured task behavior compare with dropping the JoinHandle returned by Rust’s tokio::spawn?",
    correct: [
      "In Atto, the parent scope remains responsible for the receipt task even after discarding its handle",
      "In Tokio, dropping the JoinHandle detaches the task, so it can keep running after Checkout returns"
    ],
    marbles: {title: "Discarding the handle while the receipt is still pending", lanes: [["Atto scope","Start","Discard","Wait","Exit"],["Tokio caller","Spawn","Drop","Exit",""],["Receipt","Start","Writing","Writing","Done"]]},
    alternatives: [
      ["Both runtimes cancel the receipt task immediately when the handle is discarded","Dropping a Tokio handle detaches the running task."],
      ["Dropping a Tokio JoinHandle makes Checkout wait until the receipt is saved","Checkout must await the handle to wait for completion."]
    ],
    hint: "If Checkout finishes first, which runtime still requires the parent scope to account for the unfinished receipt task?",
    predict: "What if the caller discards the handle?",
    tryIt: "Checkout finishes preparing the response while the receipt is still waiting for disk access. What must happen before the parent can return?",
    explanation: "A handle lets the caller wait for a result. Under Atto’s proposed structured task rules, the parent scope must wait for the child to finish or ensure cancellation has stopped it. Tokio lets a detached task continue independently while the runtime is running. Dropping its handle gives up the ability to join it.",
    diagram: `- **Atto** → _discard the task handle_ → parent remains responsible
- **Rust with Tokio** → _drop the JoinHandle_ → task can outlive the caller`
  },
  {
    id: "q053", legacy: "drf4l2", level: "Easy", topic: "languages",
    prompt: "Checkout needs the current cart total. Cart is an Atto actor in one implementation and an Erlang process in another. How can Checkout ask for the total in each version?",
    correct: [
      "In Atto, send a GetTotal message using Cart’s ActorRef",
      "In Erlang, send a request message to Cart’s process identifier (PID)",
      "In both versions, Cart can read its own state and send the total back in a reply"
    ],
    alternatives: [
      ["Use the ActorRef or PID to read Cart’s private memory directly","Both identifiers address messages across an isolation boundary."],
      ["Assume sending the request means Cart has already calculated the total","Delivery and processing are separate. Wait for Cart’s reply."]
    ],
    hint: "Does knowing where to send a request also give Checkout access to the data used to answer it?",
    predict: ["How does Checkout address the actor?","How does Checkout address the process?","Who reads the current total?"],
    tryIt: "The request reaches Cart behind five other messages. At that instant, what does Checkout actually know about the total?",
    explanation: "An Atto ActorRef and an Erlang PID both let Checkout address a message to Cart. Cart handles the request and can reply to Checkout. Sending the request alone tells Checkout nothing about the total. Cart might still have five earlier messages to handle.",
    diagram: `- **Atto** → _send GetTotal via ActorRef_ → Cart actor’s mailbox
- **Erlang** → _send a request to a PID_ → Cart process’s mailbox
- **Cart** → _read its own state_ → reply with the total`
  },
  {
    id: "q054", legacy: "1ervox9", level: "Easy", topic: "languages",
    prompt: "A payment request arrives while an earlier request is waiting for a bank reply. Compare an Atto actor with an Erlang process running a simple loop that finishes each request before receiving the next. When can the second request start?",
    correct: [
      "An ordinary Atto actor can start the second request if its concurrency limits allow it",
      "A serial Atto actor waits until the first handler finishes",
      "The Erlang process in this loop waits until it returns to the next receive"
    ],
    alternatives: [
      ["A serial Atto actor can start the second request as soon as the first handler pauses","A suspended receive still occupies the serial actor’s slot."],
      ["A free scheduler thread lets the same Erlang loop handle the second request during its first bank call","The loop must reach its next receive. An extra worker thread alone cannot advance the loop."]
    ],
    hint: "The second request can arrive in the mailbox while the first is unfinished. What lets the recipient start processing it?",
    predict: "Can a second request begin during a wait?",
    tryIt: "If a second worker thread becomes available while the first payment waits, which rules still limit what it can start?",
    explanation: "Atto can give two active requests separate logical invocation stacks* in one ordinary actor. A serial actor keeps its single receive slot even while waiting. The Erlang loop shown here handles one request at a time. An Erlang developer could instead start another process to handle the bank request and return to the loop sooner." + invocationNote,
    diagram: `- **Ordinary Atto actor** → _another receive slot available_ → second request may start
- **Serial Atto actor** → _first handler paused_ → second request stays queued
- **Erlang loop** → _finish the first request_ → receive the next request`
  },
  {
    id: "q055", legacy: "1c2qdb3", level: "Intermediate", topic: "languages",
    prompt: "An order service gets messages faster than it can process them, and old order data keeps piling up. Which Atto design goals differ from a typical Erlang runtime?",
    correct: ["Limit how many messages a mailbox can hold by default","Use compiler-planned cleanup for the program’s own objects"],
    alternatives: [
      ["Message passing between actors","Erlang processes exchange messages too."],
      ["Supervision of failed actors","Erlang’s OTP supervisors also implement restart policies."]
    ],
    hint: "Which features do both actor models already share?",
    predict: "How is unused storage found?",
    tryIt: "If the backlog doubles overnight, what sets a limit on queued requests and what releases data from completed ones?",
    explanation: "Both models support messaging and supervision. Atto targets explicit mailbox limits and ownership-based reclamation, while Erlang normally uses unbounded mailboxes and garbage-collected process heaps.",
    diagram: `- **Atto** → _memory cleanup_ → ownership rules
- **Erlang** → _memory cleanup_ → garbage collection`
  },
  {
    id: "q056", legacy: "unk0pk", level: "Easy", topic: "scheduling",
    prompt: "An Atto channel called orders holds up to 10 orders. The channel stays open and full during the send attempt. It never drops an order. What happens if Checkout tries to send an 11th order using send_async or try_send?",
    correct: [
      "With orders.send_async(order), Checkout’s task can pause until a receiver takes an order and frees a slot",
      "With orders.try_send(order), Checkout immediately gets a Full error and keeps the unsent order to retry later"
    ],
    alternatives: [
      ["With orders.send_async(order), the channel grows to 11 slots so the send can finish immediately","The eleventh send must wait for space under this policy."],
      ["With orders.try_send(order), the runtime queues the order automatically for a later retry","The caller must handle a full result and decide when to retry."]
    ],
    hint: "If Checkout needs to do something else right away, which method lets it find out immediately whether the order was accepted?",
    predict: "What if every slot is taken?",
    tryIt: "The next receiver will be ready in five seconds. Where is the unsent order during that wait in each approach?",
    explanation: "A full channel puts backpressure on the sender. With send_async, the sending task can wait for space while its worker thread runs other tasks. With try_send, the full channel rejects the order immediately. Checkout still owns that order and decides whether to retry. Neither method removes an existing order to make room.",
    marbles: {
      title: "Two ways to send when the channel is full",
      lanes: [
        ["Channel", "Full", "Slot free", ""],
        ["Wait", "Pause", "", "Send"],
        ["Try once", "Full error", "", ""]
      ]
    },
    diagram: `- **send_async** → _all 10 slots full_ → task can wait for space
- **try_send** → _all 10 slots full_ → Checkout gets Full and keeps the order`
  },
  {
    id: "q057", legacy: "103krc3", level: "Easy", topic: "security",
    prompt: "Two stores run in one operating-system process. Each store is a separate tenant* with its own TenantVM. Store A has a limit of four worker threads and can read only its own orders. A rush of orders arrives while Store B is quiet. What should OresVM, Atto’s trusted runtime, do to keep the stores isolated?",
    correct: [
      "Check which store is requesting a file and deny Store A access to Store B’s private orders",
      "Enforce Store A’s limit of four worker threads even when Store B’s thread-pool is idle",
      "Let the host stop Store A’s TenantVM without shutting down Store B’s TenantVM"
    ],
    alternatives: [
      ["Allow Store A a fifth worker thread for as long as Store B is idle","Store A’s limit is still four. Unused capacity does not change the host’s policy."],
      ["Let Store A set its own memory limit because its actors have private heaps","A private heap can still exhaust the host’s memory."],
      ["Let Store A read Store B’s files if both stores run the same application code","Access depends on which tenant is making the request. Identical application code can run with different permissions."]
    ],
    hint: "Who should enforce the limits if Store A’s own code makes a request outside its allowance?",
    predict: ["Whose limits apply?","Whose data is requested?","How far does a stop reach?"],
    tryIt: "Store B closes for the weekend. Which of Store A’s limits has the host actually changed?",
    explanation: "OresVM enforces the host’s rules for each TenantVM. Store A’s four-thread limit still applies when Store B is idle. Even if both stores run identical code, each can read only its own orders. The host can also stop Store A without interrupting Store B.\n\n* A tenant is a customer or application with its own permissions and resource limits. Its TenantVM is the runtime environment where those rules apply.",
    diagram: `- **Store A** → _requests a fifth thread_ → four-thread limit enforced
- **Store A** → _asks for Store B’s orders_ → access denied
- **Host** → _stops TenantVM A_ → TenantVM B keeps running`,
    graphic: "tenant-process"
  },
  {
    id: "q058", legacy: "alt7w7", level: "Easy", topic: "memory",
    prompt: "A product record has an integer price and a name stored as an immutable string. Once the compiler verifies that the string cannot change, what can copy! do?",
    correct: ["Create a new product record","Copy the integer price by value","Reuse the immutable string for the name"],
    alternatives: [
      ["Reuse the original record as the result","Reusing the record would alias its mutable fields."]
    ],
    hint: "Which parts could change independently after copying?",
    predict: "Which identity must change?",
    tryIt: "You change only the price in the copy. Which information could the two records still safely share?",
    explanation: "The copy gets its own record and price, so a change to the copied price leaves the original alone. Both records can refer to the same name because neither can edit that string.",
    diagram: `- **Record** → _copy root_ → new record
- **Immutable text** → _reuse reference_ → same text`
  },
  {
    id: "q059", legacy: "1q2ke5v", level: "Easy", topic: "memory",
    prompt: "Two fields in a record point to the same mutable child object, which the record owns. If graph copying is supported, what does copy!! do?",
    correct: [
      "It makes a complete deep copy of the root object and every mutable object it owns, including nested objects at every depth",
      "It copies the shared child once and points both fields in the new object to that same new child",
      "Changing the copied child through either field leaves the original child unchanged"
    ],
    alternatives: [
      ["It creates a separate child for each field in the copy","Both copied fields must point to the same new child."],
      ["It copies the child but keeps references to the child’s original mutable descendants","A deep copy also follows owned mutable edges below the child."]
    ],
    hint: "Follow both fields to the child, then follow the child to a mutable list it owns. Which objects should a change to the copied list affect?",
    predict: "How many different lists are reachable?",
    tryIt: "After copying, you edit the child through field A. Which version of field B should show the edit?",
    explanation: "Suppose fields A and B point to one child that owns a list. The deep copy gets one new child with its own new list. Adding an item through the copy’s A field also makes it visible through the copy’s B field. The original list stays unchanged.",
    diagram: `- **Original fields A and B** → _both point to child X_ → original list
- **Copied fields A and B** → _both point to new child X′_ → new list with the same contents`
  },
  {
    id: "q060", legacy: "1xkql6t", level: "Easy", topic: "memory",
    prompt: "A Car actor owns a list of planned stops. Its route planner and dashboard both need to read the list, and its navigation code sometimes adds a stop. Which borrows* of the same list does Atto allow at the same time?",
    correct: [
      "The route planner and dashboard can both hold read-only borrows of the list",
      "The navigation code can hold one mutable borrow while nobody else has access to the list"
    ],
    alternatives: [
      ["The navigation code can add a stop while the dashboard still holds a read-only borrow of the list","The reader must finish before a writer can change the list."],
      ["Two functions can each hold a mutable borrow of the entire list if they plan to edit different stops","Each borrow covers the entire list, so the borrows overlap."]
    ],
    hint: "The dashboard is halfway through reading the route. What could happen if another function inserted a stop at the front of the list?",
    predict: "Can someone write now?",
    tryIt: "The dashboard finishes reading but the route planner is still looking at the list. What would an insertion change for the planner?",
    explanation: "Two readers can share the list because neither can change it. To add a stop, the navigation code needs exclusive access. If the dashboard finishes first, the route planner’s borrow still prevents a write. Once both read-only borrows end, the code can take a mutable borrow and update the list. Atto checks for conflicting borrows even inside one actor.\n\n* A borrow gives temporary access to a value while its owner keeps ownership. Borrows overlap when one begins before another ends.",
    marbles: {
      title: "The write starts after both readers finish",
      lanes: [
        ["Planner", "Read", "Read", "End", ""],
        ["Dashboard", "Read", "End", "", ""],
        ["Navigation", "", "", "", "Add stop"]
      ]
    },
    diagram: `- **Two readers** → _borrow the same list_ → both can read
- **One reader still active** → _try to borrow for writing_ → conflict
- **Both reads finished** → _borrow for writing_ → add a stop`,
    example: `| List access | Other access | Result |
| --- | --- | --- |
| Read | Read | Allowed |
| Read | Write same list | Conflict |
| Write | Write same list | Conflict |
| Read ends | Then write | Allowed |
| Read | Edit deep copy | Allowed |`
  },
  {
    id: "q061", legacy: "1q1apx5", level: "Easy", topic: "actors",
    prompt: "Counter is declared with define serial actor. Its Increment handler pauses while saving the count to a database. A GetCount message arrives in Counter’s mailbox. What happens while Increment is paused?",
    correct: [
      "GetCount stays in Counter’s mailbox until the Increment handler finishes",
      "The runtime can use the freed worker thread to run another actor’s code"
    ],
    alternatives: [
      ["Counter starts handling GetCount on a second worker thread","Counter’s first receive still occupies its only slot."],
      ["The worker thread must sit idle until the database replies","Another actor can use the thread while Counter waits."]
    ],
    hint: "The database is still saving the count. Has Increment finished, or has it only stopped using the worker thread for now?",
    predict: "Who can work during the pause?",
    tryIt: "A worker thread becomes free and two messages are waiting, one for Counter and one for Cart. Which actors are ready for new work?",
    explanation: "A serial actor can have only one unfinished message handler. Pausing Increment frees the worker thread, but Counter is still handling Increment. When the database operation completes, the runtime resumes that same handler. Only after it finishes can Counter start the next DATA receive*.\n\n* A DATA receive is one call to a handler for an application message such as GetCount. The message can arrive in the mailbox before that call starts.",
    marbles: {
      title: "GetCount arrives while Increment is paused",
      lanes: [
        ["Increment", "Pause", "Resume", "Finish", ""],
        ["GetCount", "Queued", "Wait", "Wait", "Start"]
      ]
    },
    diagram: `- **Increment pauses** → _release the worker thread_ → another actor can run
- **GetCount arrives** → _Increment is unfinished_ → GetCount stays queued
- **Increment finishes** → _Counter is ready_ → GetCount can start`,
    figure: "actor"
  },
  {
    id: "q062", legacy: "y0tug0", level: "Easy", topic: "actors",
    prompt: "An ordinary (non-serial) Atto actor can have up to five message handlers in progress. Under the proposed PoolSize policy, its assigned thread-pool has two available worker threads. How many handlers can execute in parallel*, and what changes if the actor is declared serial?",
    correct: [
      "The ordinary actor can have five handlers in progress, but at most two can execute instructions at the same instant",
      "If the thread-pool grows to eight worker threads, the ordinary actor’s five-handler limit still caps parallel message processing at five",
      "A serial actor can have only one message handler in progress, even when that handler is paused waiting for a reply"
    ],
    alternatives: [
      ["A paused handler frees both its worker thread and its place among the five handlers in progress","The paused handler still counts toward the limit of five."],
      ["A serial actor can start a second message handler whenever another worker thread is idle","An idle thread cannot override the one-receive limit."],
      ["The ordinary actor can borrow idle threads from the main control thread-pool to run all five handlers in parallel","The control loop has a separate thread budget."]
    ],
    hint: "Three handlers are waiting for network replies while two run on separate CPU cores. How many have started but haven’t finished? How many are executing instructions right now?",
    predict: "How many calls can run right now?",
    tryIt: "Suppose four handlers are waiting for network replies and the fifth is ready. Would adding six worker threads let a sixth handler start?",
    explanation: "Concurrency counts overlapping work. A handler that pauses for I/O frees its worker thread but still counts toward the actor’s limit on unfinished messages. For an ordinary actor, parallel execution is capped by the smaller of its receive limit and the number of eligible worker threads. Tasks and methods use those threads too. Fewer CPU cores or less ready work can lower the actual number. A serial actor must finish the current message before starting another, regardless of thread-pool size.\n\n* Parallel execution means two or more handlers execute instructions at the same instant on different CPU cores. One worker thread can switch between several unfinished handlers, but it can execute only one at a time.",
    marbles: {
      title: "Five unfinished messages on two threads",
      lanes: [
        ["Thread 1", "Run A", "Run C", "Run E"],
        ["Thread 2", "Run B", "Run D", "Run D"],
        ["Paused", "", "A, B", "A, B, C"]
      ]
    },
    diagram: `- **Ordinary actor** → _three paused and two executing_ → five in progress, two in parallel
- **Larger thread-pool** → _eight threads but five receive slots_ → at most five in parallel
- **Serial actor** → _one handler paused_ → one in progress, none executing`,
    example: `| Work | Thread-pool | What runs there? |
| --- | --- | --- |
| Main scheduler | Control thread-pool | Runtime coordination and supervision |
| Shared actors | VM-wide shared thread-pool | Work from trusted shared actors |
| Isolated actor | Private thread-pool per actor | Only that actor’s work |
| Untrusted actors | Separate thread-pool per tenant | Work from that tenant’s actors |`
  },
  {
    id: "q063", legacy: "1ca32my", level: "Easy", topic: "scheduling",
    prompt: "A function declared with suspends fnc checks a cache before fetching data over the network. Which behaviors does this declaration allow?",
    correct: [
      "On a cache hit, it may return the value immediately without suspending",
      "On a cache miss, it may suspend while waiting for a network reply"
    ],
    alternatives: [
      ["It must yield at least once","A cache hit leaves nothing to wait for."],
      ["It must return a pending task even on a cache hit","The declaration allows a direct return when data is ready."]
    ],
    hint: "When is the value already available, and when might the function have to wait?",
    predict: "Is the value ready?",
    tryIt: "Two calls arrive a second apart for the same data. The first fills the cache. Would you expect both calls to pause?",
    explanation: "The suspends fnc declaration tells callers that a call may pause. The same function can return immediately for a cached item and pause on the next call while it fetches a different item.",
    marbles: {
      title: "Two calls to the same function",
      lanes: [
        ["Cache hit", "Look up", "Return", "", ""],
        ["Cache miss", "Look up", "Wait", "Reply", "Return"]
      ]
    },
    diagram: `- **Cache hit** → _value ready_ → return now
- **Cache miss** → _pending I/O_ → may suspend`
  },
  {
    id: "q064", legacy: "dtq5gs", level: "Easy", topic: "memory",
    prompt: "An Atto store creates a Cart actor for each shopper. Each Cart actor keeps its list of items in its own private heap. How does that help the compiler and runtime manage memory?",
    correct: [
      "The compiler can check for conflicting writes to one cart’s list without searching other actors’ heaps for references to that list",
      "Once a Cart actor has safely stopped and cleanup is complete, the runtime can release its whole heap while other carts keep running"
    ],
    alternatives: [
      ["The runtime can clear the entire Cart heap after each message because the handler has finished","Cart needs its list again on the next message."],
      ["Two handlers in the same Cart actor can safely update the same list at the same time without coordinating their writes","Concurrent handlers need a write guard for the same list."]
    ],
    hint: "After Cart handles AddItem, what needs to survive until the next message? Which handlers can still change that list?",
    predict: "Which state is still needed?",
    tryIt: "Mia checks out while another shopper is still browsing. Whose item list can the runtime safely release once Mia’s Cart stops?",
    explanation: "A private heap keeps other actors from changing Cart’s list directly. The compiler still has to check for conflicting access inside Cart, where two handlers might try to update the same list. The list must survive between messages so the shopper can keep adding items. Once Cart shuts down safely, the runtime can release its heap without waiting for other shoppers to finish.",
    diagram: `- **AddItem finishes** → _keep the cart alive_ → items remain for the next message
- **Two handlers in one cart** → _both update the list_ → writes need coordination
- **One cart shuts down** → _finish cleanup_ → release only that cart’s heap`
  },
  {
    id: "q065", legacy: "e1t8k6", level: "Easy", topic: "recovery",
    prompt: "Each shopper has a separate Cart actor. Mia has three items. In the proposed lifecycle design, which operation saves just her cart for recovery while the same actor keeps handling messages?",
    correct: ["checkpoint!"],
    alternatives: [
      ["migrate!","Migration moves the live actor to another host."],
      ["fork!","Forking creates a second independent actor."]
    ],
    hint: "Mia adds a fourth item later. How could the store keep a snapshot of her three-item cart without starting a second Cart actor?",
    predict: "Which items belong in this snapshot?",
    tryIt: "After saving, Mia adds a fourth item. How many live carts should Mia have, and which version should recovery restore?",
    explanation: "Here, checkpoint! targets one actor. It records Mia’s three-item cart for recovery. Her live Cart actor can then accept a fourth item without changing that snapshot. Other shoppers’ carts are outside this checkpoint. A coordinated recovery point for several actors would require saving their states together. By contrast, migrate! moves the actor and fork! creates an independent branch.",
    marbles: {
      title: "Only Mia’s cart gets a recovery point",
      lanes: [
        ["Mia’s cart", "3 items", "Save", "4 items"],
        ["Snapshot", "", "3 items", "3 items"],
        ["Jo’s cart", "1 item", "2 items", "2 items"]
      ]
    },
    diagram: `- **Mia’s Cart actor** → _save its state_ → three items recorded
- **Jo’s Cart actor** → _continue shopping_ → outside Mia’s snapshot`
  },
  {
    id: "q066", legacy: "13la9bx", level: "Easy", topic: "recovery",
    prompt: "A shopping cart actor runs on Host A under the actor ID Cart-42. Host A needs maintenance. Under Atto’s proposed lifecycle syntax, what must migrate! do to move the cart to Host B?",
    correct: [
      "Transfer the cart’s state so Host B can recover the items and quantities",
      "Give Host B authority to process updates for Cart-42",
      "Reject attempts by Host A to change the cart after the handoff"
    ],
    alternatives: [
      ["Assign the cart a new actor ID on Host B, such as Cart-99, so callers must switch to that ID to update the cart","A new ID would break references that still address the original cart."]
    ],
    hint: "The checkout actor knows the cart as Cart-42. What should it need to know about the move?",
    predict: "Which host may write now?",
    tryIt: "Host A comes back online with yesterday’s cart and receives a late update. What could happen to the items added on Host B?",
    explanation: "Cart-42 identifies the actor. Host A and Host B are places it can run. After migration, checkout still addresses Cart-42, and only Host B can update it. Cart-99 would identify a different actor, even if it started with exactly the same items.",
    marbles: {
      title: "Cart-42 changes hosts once",
      lanes: [
        ["Host A", "Update", "Stop", "", ""],
        ["Host B", "", "", "Take over", "Update"]
      ]
    },
    diagram: `- **Before the move** → _update Cart-42_ → Host A handles it
- **After the move** → _update Cart-42_ → Host B handles it
- **Old host** → _tries to write after handoff_ → update rejected`
  },
  {
    id: "q067", legacy: "141nkwj", level: "Intermediate", topic: "recovery",
    prompt: "An actor restarts. A reply for its previous incarnation* (generation 7) arrives after generation 8 starts. Which check prevents delivery to the replacement?",
    correct: ["Compare the reply’s generation number with the actor’s current generation number"],
    alternatives: [
      ["Compare the actor’s logical name","Both generations can have the same logical name."],
      ["Check that the reply came from the expected service","The same service can send replies to both generations. Its identity alone does not identify the intended recipient."]
    ],
    hint: "Which identifier changes on restart?",
    predict: "Which lifetime does this belong to?",
    tryIt: "Both versions use the name Cart-42 and run on the same worker thread. What distinguishes a reply meant for the earlier Cart?",
    explanation: "The actor can keep its name after a restart. The runtime rejects the old reply because generation 7 does not match generation 8.\n\n* An incarnation is one running instance of an actor, from startup until it stops. Restarting the actor creates a new incarnation with a new generation number.",
    marbles: {
      title: "A late reply after a restart",
      lanes: [
        ["Actor", "Gen 7", "Restart", "Gen 8"],
        ["Reply", "Sent", "", "Rejected"]
      ]
    },
    diagram: `- **Reply** → _generation 7_ → stale
- **Live actor** → _generation 8_ → reject old reply`
  },
  {
    id: "q068", legacy: "1gy2kwt", level: "Easy", topic: "security",
    prompt: "Two stores run in one operating-system process. Each store may read only its own orders. How can Atto keep their permissions separate?",
    correct: ["Give each store its own TenantVM and permissions under one OresVM"],
    alternatives: [
      ["Give the stores different actor names but one shared set of permissions","The actors would have distinct names but could still use the same permissions."],
      ["Use separate worker thread pools for the two stores under one tenant identity","Different threads can still act for the same tenant. A worker thread pool does not define a store’s permissions."]
    ],
    hint: "When a store asks to read an orders file, which identity should the host check?",
    predict: "Whose orders are being opened?",
    tryIt: "Both stores use the same worker thread to open orders.csv. What should the host use to decide which orders each store may see?",
    explanation: "One OresVM runs both stores in the same operating-system process. Each store gets its own TenantVM, which identifies the tenant and its permissions. When either store asks to read Store A’s orders, the host checks the requesting tenant’s permissions.",
    diagram: `- **Store A** → _read A’s orders_ → allowed
- **Store B** → _read A’s orders_ → denied`,
    graphic: "tenant-process"
  },
  {
    id: "q069", legacy: "1kthqk7", level: "Easy", topic: "building",
    prompt: "A cart actor can handle AddItem and RemoveItem messages. The shopper decides what to do after the app starts. How can Atto compile the app ahead of time (full AOT) without knowing which message will arrive first?",
    correct: [
      "The compiler builds both handlers before the app starts",
      "When a message arrives, the runtime uses its type to choose which compiled handler to run"
    ],
    alternatives: [
      ["The compiler predicts which message will arrive first and builds only that handler","Message order is unknown when attoc builds the program."],
      ["The runtime compiles each handler the first time a shopper needs it","Compiling on first use would delay the first request."],
      ["The runtime interprets the source code for any handler the compiler skipped","The target needs compiled code for every reachable handler."]
    ],
    hint: "What does the compiler know about the cart before the first shopper opens the app?",
    predict: "When must the handler be available?",
    tryIt: "One shopper removes an item after a thousand shoppers only added items. When would the removal code need to be ready?",
    explanation: "Ahead of time describes when code is compiled. The order of messages can still vary. Even if a thousand shoppers only add items, the first shopper to remove one runs the already compiled RemoveItem handler. If Atto cannot compile a reachable handler in full AOT mode, the build must fail.",
    diagram: `- **Build** → _compile both handlers_ → AddItem and RemoveItem ready
- **Shopper adds an item** → _deliver AddItem_ → run compiled AddItem handler
- **First removal** → _deliver RemoveItem_ → run compiled RemoveItem handler`
  },
  {
    id: "q070", legacy: "5bc01c", level: "Intermediate", topic: "building",
    prompt: "You change the body of a private function in Cart. Under the incremental compilation proposal, where can attoc reuse earlier checks if the public message types and other dependencies stay unchanged?",
    correct: ["A package with tracked dependencies", "A namespace with a known interface", "An actor with a typed protocol"],
    alternatives: [
      ["A group of source files that share a folder but have no recorded dependencies","A shared folder alone tells the compiler neither which declarations changed nor which callers used them."]
    ],
    hint: "What can attoc compare between builds before any actor runs?",
    predict: "Which earlier result depends on this?",
    tryIt: "Two files sit next to each other in a folder. What would tell the compiler whether one depends on the other?",
    explanation: "A package can record imported interfaces, a namespace can expose signatures and an actor can publish its message types. Callers that depend only on those unchanged facts can reuse earlier checks. A caller that inlined the old function body still needs rebuilding.",
    diagram: `- **Source edit** → _check interface_ → changed dependencies
- **Stable interface** → _validate cache_ → reuse eligible work`
  },
  {
    id: "q071", legacy: "19rexe8", level: "Advanced", topic: "platforms",
    prompt: "An ML model multiplies two matrices, then adds a bias to the result. In Atto’s ML proposal, what represents the numbers and what records how the steps depend on each other?",
    correct: ["Tensors hold the numeric values","A computation graph records which operation needs the result of another"],
    alternatives: [
      ["A device mesh specifies the mathematical order of operations","A mesh describes where computation can run."],
      ["An actor’s mailbox order defines tensor dependencies","Data dependencies follow tensor inputs and outputs."]
    ],
    hint: "Which parts of this calculation would stay the same if you moved it to a different GPU?",
    predict: "Which work deals with numbers?",
    tryIt: "If the multiplication result is still unavailable, what tells the system whether the addition can start?",
    explanation: "The input matrices, bias and results are numeric values stored in tensors. The computation graph connects the multiplication result to the addition that uses it. A device mesh describes the available hardware. An actor can coordinate the work without changing the mathematical dependencies.",
    diagram: `- **Tensors** → _graph operation_ → kernel inputs
- **Actor** → _schedule kernel_ → numeric result`
  },
  {
    id: "q072", legacy: "s3lvko", level: "Easy", topic: "building",
    prompt: "You want to compile an Atto program now and run it later. Which CLI command builds the program without launching it?",
    correct: ["atto build"],
    alternatives: [
      ["atto run","This builds and then starts the program."],
      ["atto check","This checks the program without producing the executable needed for later."]
    ],
    hint: "Which command stops after producing a compiled program?",
    predict: ["Save a program for later?","Launch it now?","Change its layout?"],
    tryIt: "A build server needs an executable to send to another machine. What should exist when the command finishes?",
    explanation: "Use atto build to create the compiled output. On supported backends the CLI invokes attoc. Use atto run to build and launch the program, or atto check to find problems without making an executable.",
    diagram: `- **Source code** → _compile for later_ → atto build
- **Source code** → _compile and launch_ → atto run
- **Source code** → _update code layout_ → atto format`,
    example: `| Step | Tool | Job |
| --- | --- | --- |
| 1 | atto build | Coordinate build |
| 2 | attoc where supported | Compile source |
| 3 | Output | Artifact ready to run |`
  },
  {
    id: "q073", legacy: "625l4b", level: "Intermediate", topic: "building",
    prompt: "You change how an Atto pricing actor calculates a discount. How should incremental compilation decide what to rebuild?",
    correct: [
      "Recheck the changed code and reuse cached work whose inputs and dependencies still match.",
      "A caller that only uses the unchanged public interface may keep its compiled code.",
      "If a caller inlined the old formula, rebuild that caller even if the function signature stayed the same.",
      "Changing a message type, borrow rule or suspension effect can require rechecking callers in other packages."
    ],
    alternatives: [
      ["A separate actor heap proves callers never need rechecking when the message protocol changes.","A changed message type can invalidate a sender."],
      ["Changing one file always forces every namespace in the package to rebuild.","Unchanged interfaces can keep other namespaces valid."]
    ],
    hint: "If the old 5% discount was copied into a caller’s machine code, would rebuilding only the pricing actor fix it?",
    predict: "Which rate is present in the caller?",
    tryIt: "One caller asks Pricing for a discount each time. Another has 5% embedded in its code. Which one could still apply the old rate after Pricing changes?",
    explanation: "Suppose the discount changes from 5% to 10%. A caller that invokes the pricing code can often reuse its own compiled instructions, although the final app may need relinking. A caller that embedded 5% must replace it.\n\nAtto’s design tracks dependencies across files, namespaces and packages. A validated actor message boundary can narrow the work further. The compiler compares the facts each dependent used, including public types, binary layout, effects, ownership and proof assumptions. Reuse stops wherever a relevant fact changed.",
    diagram: `- **Caller uses public interface** → _check unchanged dependencies_ → may reuse compiled code
- **Caller inlined 5%** → _change discount to 10%_ → rebuild caller`,
    example: `| Edit | Dependent | Action |
| --- | --- | --- |
| Formula | Calls only | May reuse |
| Formula | Inlined it | Rebuild |
| Message type | Sender | Recheck |`
  },
  {
    id: "q074", legacy: "7vjieu", level: "Intermediate", topic: "memory",
    prompt: "A record contains a mutable buffer. After copying the record, you need to ensure that edits through any old reference cannot change the bytes seen by the copy. Which approaches work?",
    correct: ["Make an independent deep copy of the owned buffer","Prove that every reference to the shared buffer allows only read access"],
    alternatives: [
      ["Copy the buffer reference into a new writable field","Both references would still reach the same writable bytes."],
      ["Mark only the new binding read-only","An older alias could still change those bytes."]
    ],
    hint: "Follow every reference to the bytes, including the ones created before the copy.",
    predict: "Can another owner still write?",
    tryIt: "A helper saved a writable reference yesterday. If it changes the first byte today, which versions of the record could observe the change?",
    explanation: "Copying a record can copy the address of its buffer while leaving the bytes in the same place. A deep copy gives the new record independent storage. Sharing is safe here only if nobody can still modify those bytes. Making just the new reference read-only leaves earlier writers in place.",
    diagram: `- **Shared buffer** → _freeze every alias_ → readers only
- **Detached buffer** → _duplicate bytes_ → independent writer`
  },
  {
    id: "q075", legacy: "gu8pp6", level: "Easy", topic: "building",
    prompt: "You type atto run in a source project that uses attoc. Which steps does the command perform?",
    correct: ["Use the attoc compiler to build the program from source", "Launch the compiled program after the build succeeds"],
    alternatives: [
      ["Start an interpreter to execute the source one line at a time","This backend runs the compiled program produced by attoc."],
      ["Launch the last successful build if the new source fails to compile","A compilation error stops the command before launch. The previous build would run different code."]
    ],
    hint: "If attoc reports a compilation error, can atto run launch the new program?",
    predict: "What must finish before launch?",
    tryIt: "You introduce a type error after a successful run. What should happen the next time you type the command?",
    explanation: "The atto driver coordinates both steps. The attoc compiler turns the source into a runnable program. If compilation succeeds, atto run launches that program.",
    diagram: `- **Source code** → _compile with attoc_ → compiled program
- **Successful build** → _launch the program_ → running program`
  },
  {
    id: "q076", legacy: "7c598w", level: "Intermediate", topic: "building",
    prompt: "You need a small native command-line tool or serverless function with no actors. Which Atto compiler project targets that use case with ahead-of-time compilation through Cranelift?",
    correct: ["atto-source.mini"],
    alternatives: [
      ["atto-source.llvm","The question asks for the smaller Cranelift target."],
      ["atto-source.java","The mini target produces native code without a JVM."]
    ],
    hint: "Look for the profile that omits the actor runtime.",
    predict: "What runtime features are needed?",
    tryIt: "If your tool only reads a file, prints a total and exits, which runtime features could it leave out?",
    explanation: "atto-source.mini targets small programs that can omit the actor runtime and compile ahead of time through Cranelift. The LLVM and Java projects target LLVM and the JVM respectively.",
    diagram: `- **Small CLI** → _actor-free profile_ → atto-source.mini
- **Mini compiler** → _Cranelift AOT_ → native artifact`
  },
  {
    id: "q077", legacy: "rc5fy", level: "Easy", topic: "actors",
    prompt: "An Atto auction app gives each live auction its own actor. Bidders send messages to that actor’s mailbox. Which jobs are stateful* because they need information from earlier messages?",
    correct: [
      "Decide whether a new $45 bid beats the highest bid received so far",
      "When the auction closes, notify the bidder who placed the winning bid"
    ],
    alternatives: [
      ["Convert a bid of 4,500 cents to dollars","The input alone determines the conversion."],
      ["Check whether the bid amount in the current message is positive","The check needs no memory of earlier bids."]
    ],
    hint: "Imagine two auctions both receive a $45 bid. Could one accept it and the other reject it? Would converting 4,500 cents to dollars depend on earlier bids?",
    predict: "Would a previous bid change the result?",
    tryIt: "Two auctions receive the same closing message. What information would each actor need to identify the winner?",
    explanation: "Each auction has a stable actor identity, so bids for the same auction reach the same mailbox. The actor remembers the highest bid and who made it. After Mia bids $50, Pat’s $45 bid loses. In a different auction with a high bid of $40, Pat would take the lead. Converting 4,500 cents to $45 always gives the same result, regardless of earlier bids. That calculation is stateless.\n\n* Stateful work depends on information kept between requests. Stateless work needs only the inputs supplied for the current request.",
    marbles: {
      title: "Who leads after each bid?",
      lanes: [
        ["New bid", "Jo $40", "Mia $50", "Pat $45"],
        ["Leader", "Jo", "Mia", "Mia"],
        ["High bid", "$40", "$50", "$50"]
      ]
    },
    diagram: `- **Stateful** → _compare $45 with the current high bid_ → result depends on earlier bids
- **Stateless** → _convert 4,500 cents to dollars_ → always $45`
  },
  {
    id: "q078", legacy: "9vvsoa", level: "Advanced", topic: "scheduling",
    prompt: "A serial Atto actor pauses during a database read. The host also pins the actor to thread 2 (single-thread affinity*). Which decision does that extra rule control?",
    correct: ["Which worker thread may resume the paused handler"],
    alternatives: [
      ["How many message handlers may be unfinished","Declaring the actor serial limits it to one unfinished handler."],
      ["How many messages can wait in the mailbox","The mailbox capacity controls how many messages can wait."]
    ],
    hint: "Imagine the same handler resuming on a different worker thread.",
    predict: "Does this limit calls or placement?",
    tryIt: "Thread 1 is free when the database reply arrives, but thread 2 is busy. What determines whether this handler can resume now?",
    explanation: "Serial execution keeps the next message waiting until the current handler finishes, even while it waits for the database. Pinning also requires this handler to resume on thread 2.\n\n* Single-thread affinity means only one designated thread may run this actor’s work.",
    diagram: `- **Serial gate** → _count live receives_ → one
- **Affinity** → _constrain placement_ → specific thread`,
    figure: "actor"
  },
  {
    id: "q079", legacy: "mbstn4", level: "Intermediate", topic: "security",
    prompt: "Acme and Globex run the same Atto app in one OresVM process. What can they share, and what must the host enforce for each TenantVM, including after a restart?",
    correct: [
      "Each TenantVM groups one customer’s actors, permissions and resource limits.",
      "Both customers can use the same read-only program code while keeping their data private.",
      "Restarting Acme creates a new generation. Handles from the old generation cannot control the new one.",
      "Running untrusted code requires a validated sandbox that meets the tenant’s policy."
    ],
    alternatives: [
      ["Each actor needs its own TenantVM, even when several actors serve the same customer.","A single tenant can host many actors under its grants."],
      ["Because both tenants run the same code, a file grant issued to Acme also lets Globex open that file.","A grant is tied to a tenant even when code is shared."]
    ],
    hint: "Both customers click “Export invoices”. Which part can be identical, and which customer’s files should each export contain?",
    predict: "Which tenant requested this operation?",
    tryIt: "Acme restarts while Globex keeps exporting invoices. What would make an old Acme request safe or unsafe to honor?",
    explanation: "A TenantVM is the boundary OresVM manages for one tenant. It can contain many actors. Each actor has its own private heap. The tenant boundary also controls which resources those actors may use.\n\nSuppose both customers run the same report generator. They can share its compiled instructions, but Acme’s permission to read invoices stays with Acme. The host checks the tenant’s identity, current generation and host-issued authority. Knowing the name “Acme” is insufficient.\n\nBoth TenantVMs run in the same Atto process. The host must verify that its sandbox can contain untrusted code before it admits that code.",
    diagram: `- **Acme** → _request Acme invoices_ → check Acme’s grants
- **Globex** → _run same report code_ → check Globex’s grants`,
    example: `- One process · OresVM
  - Shared by both tenants
    - Read-only report code
  - Acme TenantVM · generation 7
    - Acme actors and private heaps
    - Acme invoices · read access
  - Globex TenantVM · generation 4
    - Globex actors and private heaps
    - Globex invoices · read access`,
    treeLabel: "TenantVMs in one process"
  },
  {
    id: "q080", legacy: "o5lxqv", level: "Intermediate", topic: "languages",
    prompt: "Which techniques are available in Rust and also part of Atto’s design for native applications?",
    correct: ["Static ownership checks", "Borrow analysis", "Ahead-of-time native compilation"],
    alternatives: [
      ["A mandatory private heap for each actor","Rust ownership also works in programs with no actors."]
    ],
    hint: "Which techniques work even in a program without actors?",
    predict: "Can another owner still reach the value?",
    tryIt: "Imagine a numeric library compiled without any actors. How could it prevent someone from using a buffer after giving it away?",
    explanation: "Both designs can check who owns a value and who may borrow it before producing native code. Rust also allows shared heap data across threads. Atto adds a private mutable heap for each actor.",
    diagram: `- **Rust** → _borrow checks_ → controlled access
- **Atto** → _actor boundary_ → additional isolation`
  },
  {
    id: "q081", legacy: "ld98i4", level: "Advanced", topic: "memory",
    prompt: "What does rebind allow when the parameter p starts as a read-only borrow of Alice and bob refers to another customer?",
    correct: ["Use set p <- bob; inside the function","Read Bob’s data through p after the reassignment"],
    alternatives: [
      ["Replace the caller’s variable","A borrow permits access to the value, not rebinding the caller."],
      ["Acquire write access to the original object","A read borrow excludes mutation through that reference."]
    ],
    hint: "Draw separate boxes for the caller’s name and the parameter.",
    predict: "What does the name point to now?",
    tryIt: "If Alice and Bob are two distinct customers, whose record would a second read of p inspect?",
    explanation: "The assignment changes which customer p names inside the function. The caller’s variable still names Alice, and the read-only borrow gives the function no permission to edit her record.",
    diagram: `- **Caller** → _before and after_ → original value
- **Local p** → _after reassignment_ → bob`,
    figure: "rebind"
  },
  {
    id: "q082", legacy: "1xlmlyp", level: "Advanced", topic: "languages",
    prompt: "A Rust program can move a document to another thread or let two threads read it through a shared reference. What do the Send and Sync traits guarantee?",
    correct: ["Send lets a thread transfer ownership of the value to another thread","Sync lets threads safely share a reference to the value"],
    alternatives: [
      ["Send lets both threads keep using the same value after a move","Moving a value transfers ownership. The sender needs a separate copy or a sharing mechanism to keep using it."],
      ["Sync lets both threads write through a shared reference without coordination","Sync guarantees that sharing a reference is safe. Concurrent updates still need an appropriate mechanism such as a lock or an atomic operation."]
    ],
    hint: "Compare moving a value with lending a shared reference.",
    predict: ["Can ownership move to another thread?","Can two threads use the same shared reference?"],
    tryIt: "How would you send a document to another thread if the original thread still needed to read it?",
    explanation: "Send covers moving ownership to the second thread. After a move, the first thread cannot keep using the original document. Sync means a shared reference is safe to send to another thread. Two readers can then use the document during the borrow. Updates still need a safe way to coordinate access.",
    diagram: `- **Owned value** → _cross a thread boundary_ → Send
- **Shared reference** → _cross a thread boundary_ → Sync`
  },
  {
    id: "q083", version: 2, legacy: "quiu94", level: "Advanced", topic: "building",
    prompt: "You change a private helper in Cart. The compiler previously copied that helper’s calculation into one caller by inlining it. Other callers only send messages. Which steps keep the rebuild correct while limiting the work?",
    correct: ["Recheck the caller that contains the old calculation and rebuild it if the change affects its result","Reuse callers whose only dependency is the unchanged message contract"],
    alternatives: [
      ["Reuse every caller because the helper is private","An optimization can embed private code in a caller. The embedded calculation can be stale even if the message types stay the same."],
      ["Rebuild every message sender because Cart’s implementation changed","A sender that depends only on an unchanged message contract can reuse its compiled code."]
    ],
    hint: "Which compiled files contain a copy of the calculation?",
    predict: "Does a caller contain the old calculation?",
    tryIt: "What calculation would an old binary perform if the helper changed how it rounds tax?",
    explanation: "Inlining copies the helper’s instructions into the caller. Rebuilding Cart alone can leave the old calculation in that caller. Tracking the inlined body as a dependency lets the compiler revisit affected callers and reuse independent message senders.",
    diagram: `- **Inlined caller** → _contains the old calculation_ → recheck the affected code
- **Message sender** → _uses only the same contract_ → reuse the earlier build`
  },
  {
    id: "q084", legacy: "1qhf04t", level: "Easy", topic: "memory",
    prompt: "Which cleanup mechanisms let an Atto actor reclaim memory without tracing the guest object graph?",
    correct: [
      "Compiler-inserted cleanup at ownership boundaries",
      "Bulk release of a retired actor heap",
      "Reusing a message’s scratch space after all its temporary values are safely cleaned up"
    ],
    alternatives: [
      ["Periodic tracing of all reachable guest objects","Tracing live objects periodically is garbage collection."],
      ["Scanning an actor’s heap for unreachable objects only when its mailbox is empty","Waiting for an idle mailbox still requires a tracing pass."]
    ],
    hint: "How could an actor process thousands of messages without keeping every temporary buffer until it stops?",
    predict: "Which resources are still live?",
    tryIt: "A chat actor runs all week. What happens to the buffer used by Monday’s first message on Friday?",
    explanation: "An actor can reuse the same scratch space for each message once cleanup is complete and no references to the temporary values remain. The actor can keep running. Scanning for unreachable objects still counts as garbage collection, even if the scan runs only while the actor is idle.",
    diagram: `- **Local owner** → _end of lifetime_ → compiler-inserted cleanup
- **Message handler** → _finish with temporary values_ → reuse scratch space
- **Actor heap** → _safe retirement_ → bulk release`
  },
  {
    id: "q085", legacy: "1lnxemu", level: "Intermediate", topic: "scheduling",
    prompt: "An actor starts a child task. Which unit does the operating system schedule on a CPU in Atto’s execution model?",
    correct: ["A carrier thread*"],
    alternatives: [
      ["The actor that owns the task","The actor groups state and work. The Atto runtime chooses when to run that work on a thread."],
      ["The child task itself","Atto schedules the task. It may use a different thread each time it resumes."]
    ],
    hint: "Which resource can run several tasks in succession?",
    predict: "What decides when this can run?",
    tryIt: "If 50 Atto tasks share two threads, how many can execute on CPUs at the same instant?",
    explanation: "Atto decides which ready task to run on a thread. The operating system decides when that thread gets CPU time. This is how many Atto tasks can make progress on fewer threads.\n\n* A carrier thread is an operating-system thread that runs Atto work. It can switch tasks when one pauses.",
    diagram: `- **Actor** → _admits request_ → logical work
- **Task** → _scheduled on_ → carrier thread`
  },
  {
    id: "q086", legacy: "22b96u", level: "Advanced", topic: "scheduling",
    prompt: "A function holds a mutex guard while calling a helper that may wait for a reply. Why does the compiler need to know that the helper can suspend?",
    correct: ["The compiler must check whether the guard could remain live across a pause"],
    alternatives: [
      ["A suspension transfers the guard to the next waiting task","A suspended task still owns any guard it retains."],
      ["A pause automatically releases any live guard","Suspension alone does not end the protected scope."]
    ],
    hint: "Follow the lifetime of the guard into the helper call.",
    predict: "Can this call pause safely?",
    tryIt: "What if the helper waits for a task that needs this same mutex?",
    explanation: "While the caller waits, the guard can keep the mutex locked. If the work that produces the reply needs that lock, neither side can finish. Knowing the helper may suspend lets the compiler check the call site.",
    diagram: `- **Live guard** → _possible pause_ → unsafe wait
- **Released guard** → _possible pause_ → no held lock`
  },
  {
    id: "q087", legacy: "1bsqxwp", level: "Advanced", topic: "correctness",
    prompt: "A callback consumes a file handle on its first call. Its caller might cancel before calling it. What must Atto account for to avoid both double use and a leak?",
    correct: ["Limit the callback to at most one start", "Require cleanup if cancellation prevents the call"],
    alternatives: [
      ["A guarantee that every call uses the same worker thread","The same thread could invoke the callback twice."],
      ["A guarantee that calls never overlap","Two sequential calls could consume the same handle twice."]
    ],
    hint: "Trace the handle if the callback runs twice or never.",
    predict: "Who is responsible for cleanup?",
    tryIt: "If a queued callback is canceled before it starts, who still owns the open file?",
    explanation: "The proposed @optional contract permits zero or one start. One start can consume the handle. With zero starts, cleanup must release the unused handle. A separate @noescape rule can restrict how long the callback is retained, but cannot limit how often it runs.",
    diagram: `- **No call** → _cancel closure_ → release capture
- **One call** → _consume handle_ → no second use`
  },
  {
    id: "q088", legacy: "ggjb7v", level: "Intermediate", topic: "recovery",
    prompt: "Which checks matter before replacing a running Orders actor with a version that stores prices differently?",
    correct: ["Can the new code read or migrate existing state?", "Can queued messages still be handled?", "Can old invocations finish safely?"],
    alternatives: [
      ["Will the old and new handlers occupy the same memory addresses?","A new handler can live at a different address. The host must keep old code available while any work can still resume there."]
    ],
    hint: "What survives the change of code?",
    predict: "Which version can read this state?",
    tryIt: "An order was queued just before the update. What format will the new handler see?",
    explanation: "The new version needs a way to read or convert existing prices and handle orders already in the queue. A suspended order may still need the old code to finish its calculation.",
    diagram: `- **Old work** → _drain_ → safe switch point
- **Existing state** → _validate schema_ → keep or migrate`
  },
  {
    id: "q089", legacy: "r2kqsw", level: "Intermediate", topic: "platforms",
    prompt: "Which services could run as supervised infrastructure actors inside an Atto web application?",
    correct: ["An HTTP ingress actor", "A database synchronization actor"],
    alternatives: [
      ["The operating system’s TCP stack","The kernel owns TCP even if an actor handles incoming requests."],
      ["An independently hosted database server","An actor can supervise a local client, not the external server."]
    ],
    hint: "Which services have a lifecycle the Atto application controls?",
    predict: ["Who serves a room request?", "Who accepts a connection?"],
    tryIt: "If a cloud database goes offline, which parts of the connection could your app restart itself?",
    explanation: "An HTTP actor can accept requests and a synchronization actor can update a database. The application can restart those actors. The operating system manages TCP, and the database provider manages the remote server.",
    diagram: `- **Runtime** → _application branch_ → room service
- **Runtime** → _infrastructure branch_ → HTTP ingress`
  },
  {
    id: "q090", legacy: "1n9cjrf", level: "Intermediate", topic: "building",
    prompt: "The Atto compiler and an editor extension exchange error reports. Which team needs would favor keeping them in separate repositories?",
    correct: ["They have different release schedules", "Their maintainers need different write permissions"],
    alternatives: [
      ["Every change to an error report must land in a single commit across both tools","A single repository lets one commit update both tools together."]
    ],
    hint: "Where would independent versioning save coordination?",
    predict: "Which change needs to ship first?",
    tryIt: "What if a new editor theme needs to ship while the compiler is frozen for a release?",
    explanation: "Separate repositories allow independent releases and access policies. Coupled edits then require coordination.",
    diagram: `- **Compiler** → _release cycle_ → compiler version
- **Editor** → _release cycle_ → extension version`,
    example: `| Project | Release schedule | Who can publish? |
| --- | --- | --- |
| Compiler | Quarterly | Compiler team |
| Editor extension | Weekly | Editor team |`
  },
  {
    id: "q091", legacy: "1q737zb", level: "Intermediate", topic: "building",
    prompt: "You add a required field to an Atto diagnostic shared by attoc, the CLI and an editor extension. Each lives in a separate repository. Which costs come from that split?",
    correct: ["Coordinating compatible versions", "Sequencing dependent reviews and releases"],
    alternatives: [
      ["Choosing a field type for the protocol","Even one repository needs a field type."],
      ["Defining the meaning of a message","Protocol semantics must be agreed on in either layout."]
    ],
    hint: "Which work would remain even in a single repository?",
    predict: "Which clients will still understand this?",
    tryIt: "What would the editor display if it updated a week before the compiler did?",
    explanation: "Suppose the editor now requires an error code. It can fail on reports from older compiler versions. Teams working in separate repositories need to agree on compatible versions and coordinate when each tool updates. They would still need to define the new field in a shared repository.",
    diagram: `- **Protocol change** → _publish version_ → update consumers
- **Consumer changes** → _coordinate rollout_ → compatible versions`
  },
  {
    id: "q092", legacy: "866l4", level: "Intermediate", topic: "building",
    prompt: "Which pairs of Atto projects benefit most from reviewing and releasing their source together in one repository?",
    correct: ["A compiler and helpers changed in lockstep", "SDK modules released and reviewed together"],
    alternatives: [
      ["A public SDK and a deployment project with restricted access","A shared repository can complicate separate access policies."],
      ["Independent tools that share only a programming language","Using Atto alone creates no release dependency."]
    ],
    hint: "Would one atomic change benefit both teams?",
    predict: "Does common code require shared access?",
    tryIt: "If you roll back one project’s most recent change, which other project would also need a rollback?",
    explanation: "If a compiler change also requires editing its helper, reviewing both in one commit makes it easier to test or revert them together. This works best when ownership and access rules align.",
    diagram: `- **Shared release** → _one change_ → one review cycle
- **Different access** → _shared history_ → permission conflict`
  },
  {
    id: "q093", legacy: "4ih10e", level: "Easy", topic: "building",
    prompt: "An Atto editor extension highlights the location of each error. A newer compiler can also suggest a fix. Older extensions ignore unknown fields. Which change keeps highlighting working with either version of the compiler or extension?",
    correct: ["Keep the location and add an optional suggested fix"],
    alternatives: [
      ["Replace the location with the suggested fix","Older extensions still need the original location field."],
      ["Require a suggested fix even for diagnostics from older compilers","Older compilers can send an error with no suggested fix."]
    ],
    hint: "Consider a new compiler with an old extension and an old compiler with a new extension.",
    predict: "Which fields can this reader rely on?",
    tryIt: "What fields would an editor installed last year look for in a report sent today?",
    explanation: "An old extension reads the location and skips the extra field. A new extension can still highlight an error when an older compiler sends no fix. If a required field must change, coordinate a protocol version both sides understand.",
    diagram: `- **Old extension** → _reads location_ → skips the extra field
- **New extension** → _finds no suggestion_ → still highlights the error`
  },
  {
    id: "q094", legacy: "1wyzpdh", level: "Advanced", topic: "building",
    prompt: "A compiler checks a typed message between actors with private heaps. Which guarantees help it narrow the data and references it must inspect?",
    correct: ["The protocol constrains what crosses the boundary", "Private mutable references stay local"],
    alternatives: [
      ["The receiver’s queue will stay short","A receiver can accumulate messages faster than it drains them."],
      ["The receiver will run before the sender resumes","A successful send leaves scheduling to the runtime."]
    ],
    hint: "Which facts concern types rather than timing?",
    predict: "Which values can cross the boundary?",
    tryIt: "If a million valid messages arrive at once, what can the compiler still tell about each one?",
    explanation: "The message type identifies the allowed payload. Private mutable references stay within the owning actor, so fewer references can point to the same writable object. These boundaries give no estimate of queue size or timing.",
    diagram: `- **Sender** → _typed message_ → known payload
- **Private heap** → _local references_ → smaller alias set`
  },
  {
    id: "q095", legacy: "tqduws", level: "Advanced", topic: "building",
    prompt: "Which dependencies must the build system track when it decides whether to reuse a compiled client or upgrade a running actor?",
    correct: ["Message schemas", "State layout needed for replacement", "Assumptions used by callers and proofs"],
    alternatives: [
      ["The order in which independent actors finished compiling","If their inputs and assumptions stay the same, independent actors can finish in a different order without changing the result."]
    ],
    hint: "What could make yesterday’s compiled client unsafe today?",
    predict: "Which existing data must still work?",
    tryIt: "The sender still builds, but a field now holds dollars instead of cents. Which previous assumptions might fail?",
    explanation: "Separate compilation depends on explicit contracts. Changing the body of a private function can still invalidate inlined code or migration assumptions.",
    diagram: `- **Protocol change** → _check clients_ → rebuild if affected
- **State change** → _check migration_ → safe replacement`
  },
  {
    id: "q096", legacy: "1pqir3x", level: "Advanced", topic: "building",
    prompt: "Which measurements test whether actor isolation reduces incremental build work?",
    correct: ["Actors rechecked after changing a private helper’s body", "Valid proof results reused", "Rebuild latency across repeated edits"],
    alternatives: [
      ["Peak messages per second in the running service","Throughput measures execution after compilation."]
    ],
    hint: "Compare the same edit under the same starting conditions.",
    predict: "What would demonstrate less work?",
    tryIt: "If one run starts with an empty cache and the next starts warm, what else could explain a faster build?",
    explanation: "Start with warm caches and repeat the same private edit in both builds. Count how many actors need checking, how many proof results remain valid, and how long each rebuild takes. Request throughput measures the running application.",
    diagram: `- **Private helper changes** → _count dependents_ → recheck scope
- **Repeated builds** → _time each run_ → latency distribution`
  },
  {
    id: "q097", version: 2, legacy: "k4mrvl", level: "Intermediate", topic: "building",
    prompt: "How do packages, namespaces, files and modules fit together in this shop app?",
    correct: [
      "shop/.atto.toml makes shop the root of an application package. That package can contain several namespaces.",
      "Both invoice.atto and tax.atto join the billing namespace by declaring use namespace billing; in the same package.",
      "The billing namespace contains the Invoices and Taxes modules declared in its files. Each module can group related functions and types.",
      "Without a header, notes.atto joins its folder’s namespace. Here that is the default namespace of shop."
    ],
    alternatives: [
      ["Moving tax.atto into a subfolder automatically changes its explicit billing namespace, even if it stays in the shop package.","An explicit namespace can span folders in one package."],
      ["A library with its own manifest can join the app’s billing namespace by using the same namespace name.","The manifest creates a separate package boundary."]
    ],
    hint: "Compare the first line of each file. Which files explicitly choose the same namespace?",
    predict: "Which package owns each declaration?",
    tryIt: "If a second package also declares billing, which declarations can a shop file find in its own namespace?",
    explanation: "Start with the manifest. The shop package owns its namespaces. A nested manifest starts another package, so a namespace named billing in that package is separate.\n\nA namespace groups declarations from the files that join it. Here, invoice.atto contributes the Invoices module and tax.atto contributes Taxes. A file stores source code. A module is a named group of declarations inside that code. Its name need not match the filename.\n\nA file with no header joins its folder’s namespace. Here notes.atto is in the root of shop, so it joins the default namespace. Write use file namespace; to keep declarations in one file.",
    diagram: `- **invoice.atto and tax.atto** → _declare billing_ → share a namespace
- **Nested manifest** → _start another package_ → separate namespace identity`,
    example: `- shop · application package
  - billing · shared namespace
    - invoice.atto
      - Invoices module
    - tax.atto
      - Taxes module
  - Default namespace
    - notes.atto`,
    treeLabel: "Shop package structure"
  },
  {
    id: "q098", legacy: "8v8ph5", level: "Intermediate", topic: "languages",
    prompt: "Which descriptions correctly place a module inside a Rust project or an Atto v3 project?",
    correct: ["Rust modules form a crate-rooted tree", "Atto modules sit within package-owned namespaces"],
    alternatives: [
      ["Each Rust module defines a separate Cargo package","Several modules can belong to the same Cargo package."],
      ["An Atto namespace can merge modules across package roots","Package identity is part of an Atto namespace."]
    ],
    hint: "Where does a module sit in each hierarchy?",
    predict: "Where is this name visible?",
    tryIt: "If two Rust source files belong to the same crate, how many Cargo packages do you need?",
    explanation: "A Cargo package can contain multiple crates. Each crate has a root module and may contain nested modules. In Atto v3, a package owns its namespaces, which can group modules from several files.",
    diagram: `- **Rust package** → _crate_ → module tree
- **Atto package** → _namespace_ → module`
  },
  {
    id: "q099", legacy: "1l7xmpa", level: "Intermediate", topic: "building",
    prompt: "Which v3 manifest should you put at the root of an Atto SDK that other applications will import?",
    correct: [".atto.pkg.toml"],
    alternatives: [
      [".atto.toml","This declares an application package. The SDK needs the manifest for an importable library."],
      [".atto.cli.toml","This declares a command-line tool. The SDK needs to expose a library for other packages."]
    ],
    hint: "Identify the package kind before choosing its file name.",
    predict: "Who calls this entry point?",
    tryIt: "Will a team using your SDK start a new program or call its functions from their own code?",
    explanation: "Use .atto.pkg.toml to expose an importable library. An app uses .atto.toml and a command uses .atto.cli.toml. Renaming an app directory to SDK does not change its package kind.",
    diagram: `- **SDK** → _importable library_ → .atto.pkg.toml
- **Command** → _CLI entry_ → .atto.cli.toml`
  },
  {
    id: "q100", legacy: "1dujvc7", level: "Intermediate", topic: "scheduling",
    prompt: "Suppose OresVM worker threads frequently read a shared routing table and updates are rare. How would Left-Right compare with a mutex or a reader-writer lock here?",
    correct: [
      "A single mutex around each lookup lets only one worker thread use the table at a time.",
      "A reader-writer lock allows parallel lookups, but an update needs exclusive access.",
      "With Left-Right, worker threads read the published table while one writer updates the other copy.",
      "After switching readers to the new copy, the writer must let earlier readers finish before modifying the old copy."
    ],
    alternatives: [
      ["A writer must wait for every lookup to finish before it can begin editing the inactive copy.","The writer can edit a copy that no reader uses while lookups continue on the published one."],
      ["Once the writer publishes the new table, it can immediately overwrite the old one.","A lookup that started before publication may still be reading the old table."]
    ],
    hint: "A worker thread is still looking up a route when the writer publishes a replacement. Which table is safe to change?",
    predict: "Which version can the reader see?",
    tryIt: "A lookup starts just before a route changes from A to B. Which route could that lookup still return?",
    explanation: "Imagine a route moves from host A to host B. With Left-Right, a writer edits the inactive table and publishes it. New lookups see B. A worker thread already reading the old table can finish seeing A. The writer waits for those readers to leave before bringing the old table up to date.\n\nThat can keep lookups moving during updates, at the cost of two copies and extra writer work. This is an illustrative use for a shared host snapshot. Atto’s actor state and delivery permissions still need their own checks.",
    diagram: `- **New lookup** → _read published table_ → new route
- **Existing lookup** → _finish reading old table_ → writer can then update old copy`,
    example: `| Stage | Left | Right |
| --- | --- | --- |
| Prepare | Readers see A | Write B |
| Publish | Old readers | New readers |
| Catch up | Update to B | Readers see B |`
  },
  {
    id: "q101", legacy: "1fk6b1o", level: "Intermediate", topic: "actors",
    prompt: "You start an Atto actor named JobRunner with an authorized supervisor. Under the proposed spawn options, what do schedule, resources and init control, and when can the actor handle its first message?",
    correct: [
      "schedule requests how the actor runs. A parallelism limit of 2 allows up to two threads at once if policy permits.",
      "resources requests capacity. A mailbox capacity of 100 means up to 100 queued messages.",
      "init supplies startup values that must match the fields the actor declares.",
      "The actor must finish initialization successfully before handling ordinary messages."
    ],
    alternatives: [
      ["If the host allows only 50 queued messages, it silently reduces the request from 100 to 50.","Silently shrinking the queue would change the requested contract."],
      ["await spawn waits until the actor finishes its entire job and shuts down.","Startup can succeed long before the actor stops."]
    ],
    hint: "JobRunner requires a startup seed. Which part of this request would you check if the host allowed just 50 queued messages?",
    predict: ["Who sets the limit?","Who consumes the initial value?"],
    tryIt: "If startup fails after the runtime reserves 100 mailbox slots, what should happen to those slots?",
    explanation: "JobRunner uses schedule to request how much work can run in parallel, resources to request capacity, and init to supply startup data. A request for 100 mailbox slots fails if the host permits only 50.\n\nIn the proposal, each group appears at most once. The caller evaluates options once in source order. Unknown keys and missing required fields also cause startup to fail.\n\nDuring initialization, the actor can read its typed startup data once with self.take_init(). Success makes the actor ready and lets await spawn return. If startup fails or is cancelled first, the runtime releases reservations exactly once and never publishes a half-ready actor.",
    diagram: `- **Requested mailbox size** → _compare with host limit_ → reject if too large
- **Startup data** → _validate and initialize_ → ready for first message`,
    example: `| Group | Example | Meaning |
| --- | --- | --- |
| schedule | 2 | Thread limit |
| resources | 100 | Queue slots |
| init | 42 | Starting seed |`
  },
  {
    id: "q102", legacy: "1ezas94", level: "Advanced", topic: "security",
    prompt: "In Atto’s proposed scheduler, which declarations choose the thread-pool or sandbox for an actor?",
    correct: ["shared", "isolated", "untrusted"],
    alternatives: [
      ["serial","A serial actor can have only one receive in progress, even while it waits. That limit does not choose a thread-pool."]
    ],
    hint: "Does the word limit overlap or specify where code may run?",
    predict: "What does this setting constrain?",
    tryIt: "One actor handles one request at a time. Can other actors still use the same thread pool?",
    explanation: "Shared actors use the trusted shared thread-pool. Each isolated actor gets its own thread-pool. Untrusted actors use their tenant’s restricted thread-pool. Serial adds a separate limit of one live receive, including a paused one.",
    diagram: `- **Execution class** → _placement_ → thread-pool or sandbox
- **Serial** → _admission_ → one live receive`
  },
  {
    id: "q103", legacy: "14iqenu", level: "Advanced", topic: "recovery",
    prompt: "Cart version N has a handler waiting for a price reply. Version N+1 stores prices differently. How can OresVM upgrade Cart without misreading the paused handler’s local values?",
    correct: ["Stop sending new requests to version N", "Let paused calls resume and finish on version N", "Convert saved prices before routing requests to N+1"],
    alternatives: [
      ["Resume the suspended frame in N+1 code","The old frame may depend on a different layout in version N."]
    ],
    hint: "Which version understands the frame’s saved locals?",
    predict: "Which version understands these values?",
    tryIt: "Version N saved 250 as cents. What would a handler that expects dollars do with the same number?",
    explanation: "The old handler expects the local values it saved before waiting. Let it finish with the old code. Once no calls remain, convert Cart’s state and check that the new code understands queued requests before sending them through.",
    diagram: `- **Waiting handler** → _resume on N_ → finish with old layout
- **Saved prices** → _convert to new layout_ → route to N+1`
  },
  {
    id: "q104", legacy: "13w57rc", level: "Advanced", topic: "memory",
    prompt: "In val b = copy! a, the two records would share a list. Another reference can still edit that list, and the compiler cannot make it read-only. What does the proposed shallow-copy rule require?",
    correct: ["Reject the shallow copy with E_COPY_SHALLOW_ALIAS"],
    alternatives: [
      ["Silently switch to copy!!","A deep copy would change the requested operation and its cost."],
      ["Freeze only the path through b","Other aliases could still mutate the same object."]
    ],
    hint: "Check who could still change the shared list after the copy.",
    predict: "Who might still change the data?",
    tryIt: "If a third variable can still append to the original list, what would b see after the append?",
    explanation: "A shallow copy can share a child only when every reference to it is read-only. A writable reference would let one record change what the other sees. Where supported, copy!! explicitly requests separate storage for the child.",
    diagram: `- **Mutable child** → _unverified alias_ → reject copy!
- **Detached copy** → _explicit alternative_ → copy!! if supported`
  },
  {
    id: "q105", legacy: "1lbgflx", level: "Advanced", topic: "building",
    prompt: "Which inputs help the compiler decide whether a cached interface still describes the types and functions a client uses?",
    correct: ["Validated compiler metadata from the .attoi file","Fingerprints of the dependencies this client actually uses"],
    alternatives: [
      ["A matching human-readable .attoh report","The report can omit changes in dependencies that the compiler used."],
      ["An unchanged package name and path","A library can change its types or contracts without moving."]
    ],
    hint: "Which artifact can tools validate against resolved declarations?",
    predict: "Which consumer reads this output?",
    tryIt: "A library kept the same filename but changed a parameter from int to text. How could the cache detect that?",
    explanation: "An unchanged API report can hide changes in a dependency. The compiler checks the .attoi interface and fingerprints of what this build used before reusing cached work.",
    diagram: `- **Resolved declarations** → _tool metadata_ → .attoi
- **Same declarations** → _reader report_ → .attoh`
  },
  {
    id: "q106", legacy: "14e5pvd", level: "Intermediate", topic: "recovery",
    prompt: "Orders is an Atto actor that supervises a child actor called Payment. Orders’ mailbox is full of new order messages when Payment panics. How should the Atto runtime handle the failure?",
    correct: [
      "Record what went wrong in a failure report with a size limit",
      "Notify Orders through the reserved CONTROL path* even though its ordinary mailbox is full",
      "Prevent the failed Payment instance from processing more requests"
    ],
    alternatives: [
      ["Wait for a free slot in the order mailbox before reporting the failure","A stuck order queue could indefinitely delay supervision."],
      ["Discard the oldest order to make room for the failure report","The separate failure path preserves queued orders."]
    ],
    hint: "If customers keep placing orders, should those orders be able to prevent a supervisor from learning that Payment failed?",
    predict: "What happens when the queue fills?",
    tryIt: "If the next order cannot finish until Payment restarts, what could happen to a failure notice queued behind it?",
    explanation: "Orders receives customer orders through its regular mailbox, also called the DATA queue. The runtime reserves separate capacity for supervision notices. That lets it report Payment’s failure without discarding an order or waiting for a mailbox slot. Orders can then apply its restart policy.\n\n* The CONTROL path carries trusted runtime notices such as a child actor’s failure. Ordinary application messages cannot use its reserved slots.",
    marbles: {
      title: "A failure notice gets through during overload",
      lanes: [
        ["Orders mailbox", "Full", "Full", "Full"],
        ["Payment", "An unhandled panic terminates the actor", "Stopped", ""],
        ["CONTROL", "", "Notify", "Orders acts"]
      ]
    },
    diagram: `- **New order** → _ordinary mailbox full_ → no room for another order
- **Payment panics** → _reserved CONTROL path_ → Orders receives the failure notice`
  },
  {
    id: "q107", legacy: "ti1frc", level: "Intermediate", topic: "actors",
    prompt: "A value is Sendable between actors on one machine. Which extra checks matter before sending that value to another machine?",
    correct: ["A supported serialization format", "Permission to cross the destination boundary"],
    alternatives: [
      ["A matching pointer size on both hosts","Equal widths do not make an address valid on the other host."],
      ["An agreement that both hosts use the same allocator","Allocator compatibility cannot transfer a live pointer."]
    ],
    hint: "Consider both how the receiver will reconstruct the value and who may receive it.",
    predict: "Does this cross a host boundary?",
    tryIt: "If you send the memory address of a photo to another machine, what will the receiving program find there?",
    explanation: "Sendable covers local transfer. Remote delivery also needs a format the other machine understands and permission to send the data to that destination.",
    diagram: `- **Local message** → _transfer rules_ → Sendable
- **Remote message** → _encode and authorize_ → wire delivery`
  },
  {
    id: "q108", version: 2, legacy: "yybuuk", level: "Intermediate", topic: "building",
    prompt: "In the red-fox package, you want a helper to be visible only inside the file that declares it. Which choice keeps it local?",
    scenarios: ["One source file","Two files in one folder","Two files in different folders"],
    predict: "Who can refer to the same helper?",
    tryIt: "If two files both define a helper called format, when might those names collide?",
    correct: ["Write use file namespace;"],
    alternatives: [
      ["Omit the namespace directive","The file then joins its folder’s namespace, which other files there share."],
      ["Write use default namespace;","The default namespace is shared within the package."],
      ["Join a named shared namespace","Other files can join that same named namespace."]
    ],
    hint: "What does a file join when it has no directive?",
    explanation: "A file with no header shares its folder’s namespace. The default directive selects the package root, red_fox. To keep the helper private to the file, write use file namespace; at the top.",
    diagram: `- **File directive** → _scope_ → file only
- **No directive** → _folder namespace_ → names shared within that folder
- **Default directive** → _package root_ → red_fox`
  },
  {
    id: "q109", legacy: "1p6vk21", level: "Intermediate", topic: "memory",
    prompt: "Which mechanisms let the runtime clean up an actor’s memory and open files after either a normal exit or a crash, without scanning the object graph?",
    correct: ["Run cleanup when a value’s owner exits its scope","Release the private heap once the actor is safe to retire","Keep a runtime record of open handles that still need closing"],
    alternatives: [
      ["A periodic reachability scan from all guest roots","A reachability scan is precisely the tracing work to avoid."]
    ],
    hint: "Who accounts for a handle if its actor fails?",
    predict: "What work remains after exit?",
    tryIt: "After the memory for a file descriptor is freed, who asks the operating system to close the file?",
    explanation: "Normal scope exits can run cleanup directly. If an actor crashes, the runtime can retire its heap and consult a separate record of outstanding handles. Releasing heap memory alone leaves an open file for the operating system to track.",
    diagram: `- **Normal exit** → _owner cleanup_ → release value
- **Failed actor** → _ledger sweep_ → release handles`
  },
  {
    id: "q110", legacy: "1hxf74s", level: "Advanced", topic: "recovery",
    prompt: "The runtime can reclaim a stopped actor’s private heap after execution ends. Which events start retirement?",
    correct: ["The actor stops normally", "A deadline ends the entire actor, including all its handlers", "An unhandled panic terminates the actor"],
    alternatives: [
      ["A temporary pause awaiting I/O","A paused handler can still resume and use its actor’s heap."]
    ],
    hint: "Can the actor still resume its work?",
    predict: "Can the previous lifetime accept a reply?",
    tryIt: "A single request times out while other requests are running. What state will those handlers still need?",
    explanation: "The runtime blocks new work. It waits until handlers cannot resume, stack frames have unwound, and no borrow or I/O operation still holds memory in the heap. A timeout on one request alone need not stop the actor.",
    diagram: `- **Terminal exit** → _fence generation_ → retire resources
- **Pending I/O** → _save context_ → resume later`
  },
  {
    id: "q111", legacy: "yx9u1f", level: "Advanced", topic: "scheduling",
    prompt: "A serial Cart actor is waiting for a reply. Under Atto’s proposed deadlock checks, which dependencies prevent completion if no other actor, timer or external event can supply a reply?",
    correct: ["Cart waits for a message only its own next receive can handle", "Cart waits for Orders, which must wait for Cart’s current handler to finish"],
    alternatives: [
      ["Cart’s mailbox is empty when the runtime checks","Another actor could send a reply after the check."],
      ["Cart is waiting for a slow external service","The service could still respond independently of Cart."]
    ],
    hint: "Could an independent event still satisfy the wait?",
    predict: "Who could still make progress?",
    tryIt: "If a second message brings the reply, can a serial actor begin handling it while the first handler waits?",
    explanation: "Cart cannot serve its own next request while the current one waits. If only that next request can produce the reply, the wait is permanent. The same applies when Orders needs Cart to finish first. A long wait alone cannot establish a cycle. The compiler can reject a known self-wait. The runtime can detect a cycle as it registers a new wait.",
    diagram: `- **A needs B** → _B needs A_ → closed cycle
- **A awaits I/O** → _external producer_ → possible wake`
  },
  {
    id: "q112", legacy: "otywb4", level: "Advanced", topic: "scheduling",
    prompt: "A retry loop has a ready exit, but the scheduler may keep choosing another retry. What can you conclude about whether the loop finishes?",
    correct: ["An execution can keep retrying without progress", "A progress proof must address scheduling assumptions"],
    alternatives: [
      ["The exit proves every run terminates","A run could keep choosing the loop forever."],
      ["The loop is a closed trap with no exit","The exit edge gives the loop a way out."]
    ],
    hint: "Compare an available exit with an inevitable exit.",
    predict: ["What if the same action repeats?", "Which action lets the loop finish?"],
    tryIt: "A busy service retries forever even though a stop signal is ready. What rule would force it to notice the signal?",
    explanation: "One execution can keep retrying indefinitely. To prove that all runs finish, you would need a rule that eventually selects the exit or a bound on retries. In this case there is an exit, even if some executions never take it.",
    diagram: `- **Retry** → _retry again_ → possible livelock
- **Retry** → _take exit_ → progress`
  },
  {
    id: "q113", legacy: "1n21f3m", level: "Advanced", topic: "correctness",
    prompt: "Which facts should the compiler establish before generating code for a function that moves a value and calls a helper?",
    correct: ["Each name refers to a specific declaration","Each typed operation records effects such as a possible suspension","Ownership analysis tracks which values move and which still need cleanup"],
    alternatives: [
      ["A missing expression can be treated as verified if the parser recovered and continued","Recovery helps the parser find more errors. A placeholder cannot establish what value the operation produces."]
    ],
    hint: "What would a later phase need to trust about an earlier phase?",
    predict: "What must the compiler know here?",
    tryIt: "Two functions both define a variable named total. Which declaration does a particular use of total read?",
    explanation: "The compiler needs to know which values each operation uses, whether a call can pause, and who owns each value afterward. Those facts let later stages preserve the function’s behavior and schedule cleanup.",
    diagram: `- **Resolution** → _bind names_ → stable identities
- **Ownership** → _track moves_ → cleanup obligations`
  },
  {
    id: "q114", legacy: "1231b6y", level: "Advanced", topic: "correctness",
    prompt: "A solver runs out of time while trying to prove that an array index stays in bounds. What can the compiler conclude?",
    correct: ["The property remains unproven", "Checked execution still needs its bounds check unless another proof applies"],
    alternatives: [
      ["The access must be out of bounds","The solver ran out of time without establishing a failing input."],
      ["The access is safe because the solver found no counterexample","The search ended early. An unchecked case may still fail."]
    ],
    hint: "What evidence did the solver actually return?",
    predict: "What has actually been established?",
    tryIt: "The index might be 0 or 10 in an array of length 10. Which case did the timeout rule out?",
    explanation: "A timeout leaves the index’s safety unknown. In checked execution the bounds check must remain unless another proof covers the access. A build that requires a proof cannot treat the timeout as success.",
    diagram: `- **Timeout** → _proof status_ → unknown
- **Checked mode** → _no proof_ → retain guard`
  },
  {
    id: "q115", legacy: "c35odo", level: "Advanced", topic: "memory",
    prompt: "An open file handle moves from A to B via take!. Which statements hold after the move?",
    correct: ["B can use the file without opening it again","A can no longer use the file through the moved handle"],
    alternatives: [
      ["A keeps a usable read handle","Moving the handle consumes A’s right to use it."],
      ["B starts in a new unopened state","The move preserves the handle’s current protocol state."]
    ],
    hint: "Follow who owns the file and whether it is open.",
    predict: "Who may use the resource now?",
    tryIt: "If both A and B run cleanup after the move, how many close operations should reach the file?",
    explanation: "After take!, B can close the open resource. A cannot close it again because the move transferred both ownership and the current protocol state.",
    diagram: `- **A owns Open** → _take!_ → A consumed
- **Transferred capability** → _arrives at B_ → B owns Open`
  },
  {
    id: "q116", legacy: "y0qvut", level: "Advanced", topic: "correctness",
    prompt: "Checkout asks Orders to confirm order 42. The next step requires proof that Orders saved the confirmation. Which event lets Checkout treat order 42 as confirmed?",
    correct: ["Orders replies “42 confirmed” for this request after committing the change"],
    marbles: {title: "When Checkout can rely on the change", lanes: [["Checkout","Send 42","Wait","Wait","Confirmed"],["Orders","","Queue","Commit","Reply 42"]]},
    alternatives: [
      ["Orders accepts the request into its mailbox","Orders could still fail before it saves anything."],
      ["Checkout times out after sending the request","A timeout is consistent with either a lost request or a lost reply."],
      ["Checkout receives a confirmation for order 41","That proves the status of a different order. Checkout must match the reply to its own request."]
    ],
    hint: "Could Orders still fail before saving the change? Could the reply belong to a different order?",
    predict: "Which request does this reply belong to?",
    tryIt: "What if Orders saves the confirmation just before the network drops the reply?",
    explanation: "Orders may crash after accepting the request or lose the reply after saving the change. Checkout advances only on a matching confirmation. After a timeout it can query order 42’s status before retrying.",
    diagram: `- **Queued request** → _waiting for Orders_ → outcome unknown
- **Saved order** → _reply matches request 42_ → safe to advance`
  },
  {
    id: "q117", legacy: "11as7ig", level: "Advanced", topic: "scheduling",
    prompt: "A task pauses on worker thread A and resumes on worker thread B. Which parts follow it?",
    correct: ["The task’s identity, so a waiting caller still gets the right result", "Its continuation* with the local values and the next step to run"],
    alternatives: [
      ["The operating system ID of worker thread A","The operating system ID identifies thread A, which stays behind."],
      ["The thread-local storage of worker thread A","Thread B has its own thread-local storage."]
    ],
    hint: "Which information belongs to the computation itself?",
    predict: "What has to survive the handoff?",
    tryIt: "If thread A picks up order 43 before thread B resumes order 42, what keeps their results separate?",
    explanation: "Suppose a task pauses while checking order 42. Thread B must resume the same task with order 42 and deliver the result to the same caller. It runs with thread B’s own operating-system ID.\n\n* A continuation records where a paused task should resume and the values it needs to continue.",
    marbles: {
      title: "One task resumes on a different thread",
      lanes: [
        ["Thread A", "Run", "Pause", ""],
        ["Thread B", "", "", "Resume"]
      ]
    },
    diagram: `- **Worker thread A** → _save locals_ → continuation
- **Worker thread B** → _restore locals_ → same task`
  },
  {
    id: "q118", legacy: "b1xggi", level: "Intermediate", topic: "languages",
    prompt: "How does a direct call to a suspending Atto function declared to return int differ from a direct call to a JavaScript async function that returns 3?",
    correct: ["Atto keeps the declared int result", "JavaScript returns a Promise for the value"],
    alternatives: [
      ["Atto wraps every result in a Future","A suspends function can return its value directly."],
      ["JavaScript returns a plain number on a cache hit","An async JavaScript function always returns a promise."]
    ],
    hint: "Inspect the value the caller receives directly.",
    predict: "What happens when the caller waits?",
    tryIt: "Imagine both functions use a cached answer. What value could each caller add to 1 immediately?",
    explanation: "An Atto call may pause before producing its int result. The caller can use the result as an integer once it returns. A JavaScript async call gives the caller a Promise, even on a cache hit. Awaiting the Promise yields 3.",
    diagram: `- **Atto** → _direct call_ → int
- **JavaScript** → _async call_ → Promise`
  },
  {
    id: "q119", legacy: "k5q01k", level: "Advanced", topic: "memory",
    prompt: "Which changes could reduce the number of threads competing for the same lock when many actors update records?",
    correct: ["Let each actor update most of its own data privately","Limit how many threads compete to write to the shared region"],
    alternatives: [
      ["Use one lock for all tables so each update acquires just one lock","Even threads updating unrelated tables would then have to wait on the same lock."],
      ["Add more writer threads to process the same locked queue","The queue still permits one writer at a time. More writers can increase the wait."]
    ],
    hint: "Count how many threads need the same lock during a burst of updates.",
    predict: "How many operations can contend?",
    tryIt: "If ten threads reach a one-at-a-time update together, how many spend time waiting?",
    explanation: "Moving independent updates into each actor’s private state reduces how often actors need the shared lock. Bounding the number of competing threads can also shorten the wait. Measure the effect on throughput before choosing the pool size.",
    diagram: `- **Private state** → _fewer writers_ → less contention
- **Bounded thread-pool** → _limit contenders_ → less lock pressure`
  },
  {
    id: "q120", legacy: "1vybpfn", level: "Advanced", topic: "security",
    prompt: "A trusted host starts an untrusted plugin actor. Which placement meets the proposed requirement to enforce the plugin’s access limits?",
    correct: ["A verified tenant sandbox with host-issued admission"],
    alternatives: [
      ["A private thread-pool alone","Dedicated threads alone place no limit on memory access."],
      ["A serial actor in the trusted thread-pool","Serial mode limits overlap without restricting authority."]
    ],
    hint: "Which boundary enforces access to host resources?",
    predict: "Which operations may cross into the host?",
    tryIt: "If the plugin asks to open a file, which part of the placement could refuse the request?",
    explanation: "The host checks the plugin’s admission and places it in a sandbox that enforces the tenant’s permissions. A private thread-pool can reserve CPU capacity, and serial execution limits overlap. Neither one by itself checks access to files or memory.",
    diagram: `- **Plugin** → _host validation_ → TenantAdmission
- **Admitted code** → _bounded grants_ → confined execution`
  },
  {
    id: "q121", legacy: "1eqdf8t", level: "Advanced", topic: "scheduling",
    prompt: "How do shared and isolated trusted actors get worker threads under Atto’s proposed scheduler?",
    correct: ["Shared actors use a common bounded thread-pool", "An isolated actor gets a private thread-pool subject to quotas"],
    alternatives: [
      ["Isolated actors share a single private thread-pool with each other","Each isolated actor gets its own private thread-pool."],
      ["Shared actors require one thread per actor","Shared actors take turns on a common set of threads."]
    ],
    hint: "Draw the thread-pool used by two actors of each class.",
    predict: "Which thread pool has capacity?",
    tryIt: "If one shared actor is idle, who could use the threads it would otherwise occupy?",
    explanation: "Two shared actors draw from the same bounded pool. Two isolated actors each have a separate pool with its own quota. Both classes run trusted code. Isolation here describes how the runtime assigns threads. An isolated actor’s private threads start when it first has work.",
    diagram: `- **Shared A and B** → _first work_ → common thread-pool
- **Isolated C** → _first work_ → private thread-pool C`
  },
  {
    id: "q122", legacy: "1n1vz4d", level: "Advanced", topic: "scheduling",
    prompt: "Atto’s proposed Left-Right* routing table keeps two copies on the heap. Which library layer adds heap storage while still allowing the table to run on a device without an operating system?",
    correct: ["alloc"],
    alternatives: [
      ["core","core must work even without a heap allocator."],
      ["The OS integration layer of std","Allocating replicas needs no OS-specific API."]
    ],
    hint: "Which dependency does creating the replicas introduce?",
    predict: "Does this operation need new storage?",
    tryIt: "On a device with memory for two tables but no operating system, what support would the writer need to create a table?",
    explanation: "The alloc layer supplies heap storage. The table needs space for two copies even on a target with no OS. A waiting strategy that uses OS facilities can live separately in std.\n\n* With Left-Right, a writer updates the inactive copy, switches new readers to it and waits for earlier readers to finish before updating the old copy.",
    diagram: `- **Scalar atomics** → _no allocator_ → core
- **Heap replicas** → _need allocation_ → alloc`
  },
  {
    id: "q123", version: 2, legacy: "z2316w", level: "Advanced", topic: "scheduling",
    prompt: "A channel accepts messages A and B in that order. It closes before a sender tries to send C. No messages have been read yet. What happens next?",
    correct: ["Let the receiver read A and then B","Reject C because the channel is closed"],
    alternatives: [
      ["Discard accepted values immediately","Receivers can still drain values accepted before close."],
      ["Keep admitting new sends until the buffer fills","Closing cuts off new sends even when capacity remains."]
    ],
    hint: "Which messages entered the queue before it closed?",
    predict: ["What can the receiver still read?","Does a free slot change the channel’s status?"],
    tryIt: "The receiver removes A, freeing one slot. Would trying C again now change the result?",
    explanation: "Closing the channel stops new sends. A and B were already accepted, so the receiver gets A, then B, then the end of the stream. Even after a slot opens, the sender cannot add C.",
    marbles: {
      title: "Two accepted values survive closure",
      lanes: [
        ["Channel", "A, B", "Close", "", ""],
        ["Receiver", "", "", "Get A", "Get B"]
      ]
    },
    diagram: `- **Queue holds A, B** → _channel closes_ → read A, then B, then end of stream
- **Sender tries C** → _channel is closed_ → C is rejected`
  },
  {
    id: "q124", legacy: "1y8tii4", level: "Advanced", topic: "recovery",
    prompt: "An Atto order handler needs to reject a negative quantity with a checked error that a matching catch block will handle. Which operation reports that error?",
    correct: ["throw"],
    alternatives: [
      ["raise","A raise bypasses catch and needs an eligible recovery boundary."],
      ["panic","A panic ends this actor instance and alerts its supervisor."]
    ],
    hint: "Which route stays in checked error handling?",
    predict: "Where can this failure be handled?",
    tryIt: "If a customer orders −2 items, which path lets the handler explain the mistake and ask for a new quantity?",
    explanation: "Use throw to send the checked error to the matching catch block. A raise needs an eligible recovery boundary and bypasses ordinary catch. A panic ends this actor instance and alerts its supervisor.",
    diagram: `- **Checked failure** → _matching catch_ → throw
- **Escalated failure** → _eligible recover_ → raise
- **Terminal failure** → _notify supervisor_ → panic`
  },
  {
    id: "q125", legacy: "1hzzs98", level: "Advanced", topic: "recovery",
    prompt: "An actor joins an ActorGroup for regional order processors. What can membership alone provide?",
    correct: ["Other participants can discover the actor in the group","Group routing can include the actor when choosing where to send an order"],
    alternatives: [
      ["A subscription to the group’s topics","Topic delivery requires its own subscription."],
      ["Authority to restart group members","Group membership gives no control over child lifecycles."]
    ],
    hint: "Consider what a list of available processors tells the runtime.",
    predict: "Who receives a message?",
    tryIt: "If your actor appears in a team directory, what further step might it need to receive every update?",
    explanation: "Group membership identifies participants. Subscriptions govern topic delivery, mailboxes accept messages and supervisors govern lifecycle.",
    diagram: `- **Group** → _membership_ → routing
- **Topic** → _subscription_ → event delivery`
  },
  {
    id: "q126", legacy: "15oe3ef", level: "Intermediate", topic: "recovery",
    prompt: "Orders supervises Payment. If Payment stops unexpectedly, which part of Atto Theater* supplies policies such as restarting Payment up to three times?",
    correct: ["Director"],
    alternatives: [
      ["Ensemble","An Ensemble groups actors. The Director manages failures."],
      ["The mailbox admission policy","Mailbox admission decides which messages can enter."]
    ],
    hint: "Is the decision about lifecycle or group communication?",
    predict: "Is this about ownership or routing?",
    tryIt: "Payment has already failed three times. Which component would decide whether to escalate a fourth failure?",
    explanation: "Director supplies restart and escalation policies that Orders can apply as supervisor. Ensemble manages actor groups and subscriptions. Subscribing to Payment updates does not give an actor authority to restart Payment.\n\n* Atto Theater is the framework for coordinating actors on top of the runtime. Director and Ensemble name parts of that framework.",
    diagram: `- **Child fails** → _apply lifecycle policy_ → Director
- **Member joins** → _update group routing_ → Ensemble`
  },
  {
    id: "q127", legacy: "1xm4h2s", level: "Advanced", topic: "recovery",
    prompt: "An application shares a process with actors that accept incoming HTTP requests. Where can the application install restart rules for its own actors?",
    correct: ["In the part of the runtime’s supervision tree assigned to the application"],
    alternatives: [
      ["At a new root the application creates for the same domain","The runtime creates the domain root. It can assign a subtree to the application."],
      ["In the HTTP actors’ group membership list","The list identifies members for routing. It cannot grant control over another actor’s lifecycle."]
    ],
    hint: "Which part of the supervision tree belongs to this application?",
    predict: "Who installs the first relationship?",
    tryIt: "If the app restarts its own actors, should that decision automatically restart the shared HTTP listener?",
    explanation: "The runtime creates the root supervisor for the domain. It can delegate a branch to the application, which can then set restart rules for actors in that branch without taking over the HTTP service.",
    diagram: `- **Runtime** → _create root_ → domain supervisor
- **Application** → _install policy_ → managed subtree`
  },
  {
    id: "q128", legacy: "1vse27f", level: "Advanced", topic: "security",
    prompt: "Which evidence can establish that an untrusted tenant may contact a specific server and that this host meets the tenant’s CPU isolation policy?",
    correct: ["A network grant for this tenant that covers the server","A host check confirming that the required protections against side channels are available"],
    alternatives: [
      ["Whether another tenant already has access to the same endpoint","Another tenant’s grant carries no authority here."],
      ["Whether the guest requested the endpoint without an approved grant","A request states a need. Only a grant authorizes access."]
    ],
    hint: "Check the destination and the host separately.",
    predict: "What resource does this request need?",
    tryIt: "What if the plugin can reach its server but the host cannot meet its CPU isolation requirement?",
    explanation: "Network access starts denied. Even a valid grant cannot compensate for a host that fails required isolation policy.",
    diagram: `- **Network request** → _check grants_ → allowed scope
- **CPU placement** → _check policy_ → admit or reject`
  },
  {
    id: "q129", legacy: "272bh4", level: "Easy", topic: "memory",
    prompt: "Thousands of actors run the same Counter program. Where can the runtime keep the instructions to avoid duplicating them while preventing actors from editing them?",
    correct: ["In a protected shareable executable image"],
    alternatives: [
      ["In a private writable copy in each actor’s heap","Per-actor copies would duplicate identical instructions."],
      ["In a single writable code buffer shared across tenants","Writable code would let changes affect other tenants."]
    ],
    hint: "If one actor increments its counter, what changes for that actor and what stays the same for everyone?",
    predict: "What can another actor reuse?",
    tryIt: "If ten thousand counters start at different values, which part of Increment could they still share?",
    explanation: "All the actors can share one protected copy of the code that increments a counter. Each actor keeps its own count in its private heap, so incrementing one counter leaves the others unchanged.",
    diagram: `- **Program** → _protected image_ → shared instructions
- **Actor** → _private heap_ → mutable values`,
    example: `| One process | Used by | Shared image |
| --- | --- | --- |
| Host code | OresVM | Scheduler |
| App code | All 1,000 actors | Increment handler |

| Private state | Alice · Tenant A | Bob · Tenant B |
| --- | --- | --- |
| Mailbox | Receives +1 | No message |
| Actor count | 7 → 8 | 42 → 42 |
| Tenant settings | Alice’s | Bob’s |`
  },
  {
    id: "q130", legacy: "1g2bah0", level: "Easy", topic: "actors",
    lab: ["Seed A with 4 and B with 9. Then add 1 to A. A must print 4 before 5. B can print 9 before, between or after those lines. Try sending the last message to B.", counter("val b = spawn Counter();\n  a.send(4);\n  b.send(9);\n  a.send(1);")],
    prompt: "A and B are separate Atto actors running the same Counter code. A’s count starts at 4 and B’s at 9. Only A gets an Increment message, which adds 1. What are the counts after A finishes handling the message?",
    correct: ["A is 5 and B is 9"],
    alternatives: [
      ["A is 5 and B is 10","B received no increment, so its count stays at 9."],
      ["A and B are both 5","B has its own initial value and never runs the increment."],
      ["A is 4 and B is 9","A handles one increment, so its 4 becomes 5."]
    ],
    hint: "The actors share the instructions for adding 1. Which actor’s mailbox gets the message, and whose count does the handler update?",
    predict: "Who has been asked to update?",
    tryIt: "If the next Increment went to B instead, whose current count would that handler read?",
    explanation: "Both actors use the same Increment code, but each stores its own count in its private heap. Putting the message in A’s mailbox leaves both counts unchanged. When A runs the handler, it reads 4 and writes 5. B receives no message, so its count stays at 9.",
    marbles: {
      title: "Only A handles Increment",
      lanes: [
        ["Message", "Before", "Queued at A", "Handled"],
        ["A’s count", "4", "4", "5"],
        ["B’s count", "9", "9", "9"]
      ]
    },
    diagram: `- **Actor A** → _handles Increment_ → its private count rises to 5
- **Actor B** → _receives no message_ → its private count stays at 9`
  },
  {
    id: "q131", legacy: "16eryuv", level: "Intermediate", topic: "memory",
    prompt: "Actor A stops while B still runs their shared code. Which resource must remain available to B?",
    correct: ["The executable image B uses"],
    alternatives: [
      ["A’s private actor heap","B executes the same instructions against B’s own heap."],
      ["The saved frame of A’s completed receive","A completed handler’s locals have gone out of scope."]
    ],
    hint: "Which resource still has a live consumer?",
    predict: "Whose data is still live?",
    tryIt: "B receives another message after A’s memory is reclaimed. Where does B find its handler?",
    explanation: "B still jumps into the shared instructions on its next message. Retiring A can reclaim A’s private heap, but unloading the code now would leave B without a handler.",
    diagram: `- **Actor A** → _retire_ → release private state
- **Actor B** → _still running_ → retain image`
  },
  {
    id: "q132", legacy: "18b0nu1", level: "Intermediate", topic: "security",
    prompt: "Which boundary decides whether a report actor may open a file on the host when it already knows the path?",
    correct: ["The host’s check of the tenant’s grants for that file"],
    alternatives: [
      ["The actor’s heap ownership rules","Ownership governs guest data inside the actor."],
      ["The actor’s scheduling domain alone","Thread placement grants no filesystem rights."]
    ],
    hint: "Consider the difference between owning a path string and being allowed to use it.",
    predict: "Which permission is needed here?",
    tryIt: "An actor has a perfectly valid path string. What happens if the path names a different tenant’s file?",
    explanation: "The actor owns the path string in its heap. Opening the file asks the host to act on that path. The host must check whether the actor’s permissions cover the file and requested operation.",
    diagram: `- **Heap boundary** → _local data_ → ownership
- **Tenant policy** → _host file_ → permission check`
  },
  {
    id: "q133", legacy: "1qtwfx1", level: "Easy", topic: "actors",
    prompt: "Cart and Checkout are separate Atto actors. Cart stores its item count, 3, at byte offset 48 in its private heap. Cart sends the integer 48 to Checkout. How can Checkout learn the count?",
    correct: ["Send GetItemCount to Cart and read the reply"],
    alternatives: [
      ["Read Cart’s heap at offset 48 using the sender’s identity","Knowing which actor sent the number gives Checkout no permission to read that actor’s heap."],
      ["Read offset 48 in Checkout’s own heap","The same offset in different heaps selects unrelated storage."],
      ["Treat the integer in the message as the item count","Cart sent a location within its heap. The integer 48 is the location, while 3 is the stored count."]
    ],
    hint: "The number 48 measures a distance. From the start of whose memory?",
    predict: "What does the number mean in Checkout?",
    tryIt: "Two actors each store a field at offset 48. How would you tell which field a bare number refers to?",
    explanation: "The number 48 is a heap offset*. It tells Cart where it stored the count. Sending that integer gives Checkout no permission to read Cart’s private memory. Checkout can instead send GetItemCount to Cart. Cart reads its own heap and replies with the value 3.\n\n* A heap offset is a distance in bytes from the start of a particular heap. The same offset in a different actor’s heap refers to a different location.",
    marbles: {
      title: "Ask Cart for the value",
      lanes: [
        ["Checkout", "Ask", "Wait", "Gets 3"],
        ["Cart", "Get request", "Read 3", "Send 3"]
      ]
    },
    diagram: `- **Send the offset** → _Checkout receives 48_ → no access to Cart’s memory
- **Send the count** → _Checkout receives 3_ → knows how many items are in Cart`
  },
  {
    id: "q134", legacy: "1u69kbo", level: "Intermediate", topic: "memory",
    prompt: "A uniquely owned temporary buffer reaches its last legal use in a busy actor. What lets Atto reclaim its memory without scanning the heap?",
    correct: ["The compiler can establish that no borrower still needs the buffer and arrange cleanup"],
    alternatives: [
      ["Waiting for the enclosing actor to become idle","A temporary can die while its actor is still busy."],
      ["Waiting for the allocating thread to exit","The same thread may keep executing unrelated work."]
    ],
    hint: "What establishes that nobody can use this buffer again?",
    predict: "Can this space be used again?",
    tryIt: "A handler finishes using a temporary buffer but then processes another thousand records. When could the buffer be reused?",
    explanation: "Ownership analysis can schedule cleanup when access ends. Queue and thread counts do not describe remaining references.",
    diagram: `- **Unique owner** → _lifetime ends_ → run cleanup
- **Released storage** → _allocator_ → available for reuse`
  },
  {
    id: "q135", legacy: "1kd695d", level: "Advanced", topic: "memory",
    prompt: "Which conditions support moving ownership of a buffer from one actor to another without copying its bytes?",
    correct: ["The sender gives up access that could conflict with the new owner","The storage stays valid while the receiver needs it","The handoff is permitted by the applicable access policy"],
    alternatives: [
      ["Both actors happen to run on the same thread","Thread placement cannot prove that aliases are gone."]
    ],
    hint: "Who may access the bytes after handoff?",
    predict: "Who can write after the transfer?",
    tryIt: "Suppose the sender still holds a writable slice of the buffer. What could it change during a read by the receiver?",
    explanation: "A zero-copy move changes who may use existing storage. That storage must outlive the handoff and be accessible under policy.",
    diagram: `- **Sender** → _relinquish buffer_ → handoff
- **Receiver** → _valid storage_ → new owner`
  },
  {
    id: "q136", legacy: "1sg6w42", level: "Advanced", topic: "memory",
    prompt: "Why might moving a buffer across TenantVMs require copying its bytes into new storage even when the destination may receive the data?",
    correct: ["The destination may be allowed to read the data but forbidden to map the source memory","The source may use an allocator the destination cannot use to free the buffer"],
    alternatives: [
      ["The receiver runs on a different thread even though storage and permissions are compatible","A change of thread alone leaves compatible storage usable."]
    ],
    hint: "Can the receiver safely access and eventually release the storage?",
    predict: "Will the storage still be valid?",
    tryIt: "A receiving actor keeps the file contents after the source tenant shuts down. Who can still manage the memory?",
    explanation: "A move is safe only if the destination can legally retain and release the allocation. Otherwise use an approved copying path or reject it.",
    diagram: `- **Source** → _allocator lifetime_ → check provenance
- **Destination** → _mapping rights_ → check authority`
  },
  {
    id: "q137", legacy: "haw3ic", level: "Advanced", topic: "memory",
    prompt: "A sender crashes during a buffer handoff. Which outcomes preserve ownership, depending on whether the transfer completed?",
    correct: ["If the move completed, leave the buffer with its one new owner","If the move failed, release the buffer exactly once"],
    marbles: {title: "Who releases the buffer after a move?", lanes: [["Committed","Offer","Transfer","Receiver frees"],["Aborted","Offer","Abort","Reclaim once"]]},
    alternatives: [
      ["Reclaim the buffer on sender exit even after a committed move","After the move the receiver may still be using the bytes."],
      ["Let both sides retain independent cleanup rights","Two cleanup owners could free the same buffer twice."]
    ],
    hint: "Identify the instant when responsibility for cleanup changes hands.",
    predict: "Who owns the buffer at this point?",
    tryIt: "A receiver has already started reading when the sender crashes. Who can safely release the bytes?",
    explanation: "Before the move commits, the receiver has no right to use the buffer. If the handoff aborts, the runtime can reclaim it. Once the transfer commits, only the receiver owns the buffer. Cleaning it up again on behalf of the sender could free memory in use.",
    diagram: `- **Before commit** → _abort safely_ → release once
- **After commit** → _receiver owns_ → receiver releases`
  },
  {
    id: "q138", legacy: "t02sj4", level: "Intermediate", topic: "memory",
    prompt: "Two actors read a shared lookup table and its rows without locking. What makes that safe under Atto’s rules for exclusive mutation?",
    correct: ["No reference permits writes to the table or its rows while readers use them"],
    alternatives: [
      ["Both readers use read-only references, but the publisher can still update rows in place","An update through another reference could change a row while the readers use it."],
      ["The table’s keys are fixed, but the values stored under those keys can still change","A lookup can still observe a change to a value even if its key stays the same."]
    ],
    hint: "Consider references to the rows as well as to the table itself.",
    predict: ["Can another reference change this row?", "Will the next reader see the same value?"],
    tryIt: "A third actor kept a reference to the row for Paris. Could it change the price while both readers are looking at it?",
    explanation: "Freezing only the table is insufficient if a writer still holds a mutable reference to a row. Concurrent reads are safe once every reachable row is protected from writes too.",
    diagram: `- **Frozen table** → _reader A_ → stable view
- **Frozen table** → _reader B_ → same stable view`
  },
  {
    id: "q139", legacy: "cccjpp", level: "Advanced", topic: "building",
    prompt: "An actor changes its private index from a list to a map. When can the compiler reuse a client’s existing build?",
    correct: ["Its recorded dependencies and protocol remain valid"],
    alternatives: [
      ["When the client runs on a different host","Deployment location cannot tell the compiler whether the client relied on a changed field."],
      ["When the request name stays the same, even if the reply type changes","The client must still be able to decode the reply. An unchanged name alone does not establish that."]
    ],
    hint: "Can the client observe the storage representation through its contract?",
    predict: "What did the client depend on?",
    tryIt: "If the client relied on results arriving in insertion order, would changing the index still be a private detail?",
    explanation: "If the client only sends a lookup key and receives the matching record, a different private index may leave every dependency intact. The compiler can reuse the client after checking the protocol and any other recorded assumptions.",
    diagram: `- **Actor** → _private index_ → rebuild locally
- **Client** → _unchanged dependencies_ → reuse build`
  },
  {
    id: "q140", legacy: "u8xbwm", level: "Easy", topic: "building",
    prompt: "You edit a private helper inside Cart to total prices in one pass. Checkout still sends GetTotal and receives an integer in cents. Which contracts can an incremental build check to decide whether it can reuse Checkout’s code?",
    correct: ["The package’s public interface, including exported functions and types","The namespace containing Cart, to confirm that Checkout’s names still refer to the same definitions","Cart’s message protocol, including the GetTotal request and reply type"],
    alternatives: [
      ["Whether the helper still has the same number of loops","Checkout depends on the result contract. Loop count only describes one implementation of the calculation."],
      ["Whether the compiler assigned the same memory location to each of Cart’s private variables","Checkout calls Cart through messages. It cannot depend on the location of Cart’s private variables."]
    ],
    hint: "Checkout knows how to ask for a total and what the reply means. Does it also need to know how many times Cart loops over the prices?",
    predict: "Which caller assumptions have changed?",
    tryIt: "If GetTotal now replies with text such as “$4.50”, what would happen to a caller that divides the reply by 100?",
    explanation: "Checkout cannot call Cart’s private helper. It relies on Cart’s public message contract instead. Checkout sends GetTotal and expects an integer in cents. An incremental build recompiles the changed code and can reuse Checkout’s compiled code if all its dependencies still match. Changing the reply to a string would force the compiler to recheck Checkout.",
    diagram: `- **Cart** → _change the loop inside the helper_ → rebuild the changed code
- **Checkout** → _verify all dependencies still match_ → reuse compiled code
- **Different reply type** → _integer becomes a string_ → recheck Checkout`
  },
  {
    id: "q141", legacy: "1dks3uh", level: "Intermediate", topic: "building",
    prompt: "An Atto process loads a native image-resizing library at startup. Why is that compatible with ahead-of-time compilation (AOT)?",
    correct: ["The library already contains machine code, so the loader only needs to make that code available to the Atto process"],
    alternatives: [
      ["AOT allows the process to compile the library from source the first time it resizes an image","First-use compilation would put compilation on the request path."],
      ["The Atto runtime interprets the library’s source code each time it resizes an image","The loaded library already contains machine instructions."]
    ],
    hint: "Place the compiler, the loader and the first resize request on a timeline.",
    predict: "When is the machine code produced?",
    tryIt: "Could a library built yesterday supply instructions to a program that starts today?",
    explanation: "Ahead-of-time describes when the compiler produces the machine code. The resize function was compiled before this process started. At startup, the loader maps the library into memory and connects calls to the compiled function. This is dynamic linking*. The app can now resize an image without invoking a compiler.\n\n* Dynamic linking connects a program to functions in a separately compiled library when the program loads or runs.",
    diagram: `- **Before startup** → _compile the resize function_ → native library
- **Atto process starts** → _load and link the library_ → resize function ready to call`
  },
  {
    id: "q142", legacy: "ihzrsj", level: "Intermediate", topic: "recovery",
    prompt: "Can a backend that supports live loading add a new actor to a running Atto app without interpreting its code?",
    correct: ["Yes. OresVM can load a validated actor compiled ahead of time and schedule its compiled handlers."],
    alternatives: [
      ["No. Code added after startup must run through an interpreter until the app restarts.","A newly loaded image can contain ready-to-run native code."],
      ["No. The first message must trigger JIT compilation of the actor’s handler.","A precompiled handler can run on its first message."],
      ["Yes. Loading the new code automatically replaces all running instances and their state.","Existing state needs a separate upgrade decision."]
    ],
    hint: "A server starts at noon. At 2 pm it receives an actor compiled that morning. Which step still needs to happen?",
    predict: "What is known before startup?",
    tryIt: "Could a server without a compiler use an actor built for its CPU on a different machine?",
    explanation: "Ahead-of-time (AOT) describes when the compiler generates instructions. Dynamic loading describes when OresVM brings those instructions into a running system. A compiler can build an actor on another machine and deliver it to a server that is already running.",
    diagram: `- **Build time** → _compile actor_ → native code
- **Load time** → _validate and link_ → ready to dispatch`,
    graphic: "loading-map"
  },
  {
    id: "q143", legacy: "1tgierp", level: "Advanced", topic: "recovery",
    prompt: "OresVM has loaded a new version of Checkout. No thread is running the old version, but one payment handler must resume in the old code. When is it safe to unload the old version?",
    correct: ["Once that handler finishes or is safely cancelled and nothing else refers to the old code"],
    alternatives: [
      ["As soon as active CPU use drops to zero","A suspended frame may still return into the old code."],
      ["As soon as a replacement image loads","Loading the replacement leaves old references intact."]
    ],
    hint: "Which instructions will run when the payment reply arrives?",
    predict: "Can a paused call still reach this code?",
    tryIt: "A delayed reply comes back five minutes after the update. What destination does the saved return address point to?",
    explanation: "A paused handler saves a position in the old code. Unloading it now would remove the instructions the handler needs when the reply arrives. OresVM must keep the old code available until the last possible use ends.",
    diagram: `- **Payment pending** → _resume point in old code_ → keep old version
- **Handler finished** → _last reference gone_ → safe to unload`
  },
  {
    id: "q144", legacy: "qd9nm1", level: "Advanced", topic: "recovery",
    prompt: "Two versions of Cart serve different customers during a rollout. They store prices in different formats. What must the host preserve?",
    correct: ["A way to route each request to the version serving that cart","A compatible state format and message contract for each cart"],
    alternatives: [
      ["One shared price record that either version can write in its own format","A value saved by one version could mean a different amount to the other."],
      ["One routing rule that sends every request to the newest version as soon as it loads","Some carts still need code that understands the older format. Route them to the compatible version until migration is safe."]
    ],
    hint: "Which code understands each instance’s state?",
    predict: "Can the new version read this state?",
    tryIt: "Version 1 stores cents as integers. Version 2 stores decimal amounts. Which handler should read an unmigrated cart?",
    explanation: "A version 1 cart may still store prices in cents. The host must route it to code that understands cents or migrate it before version 2 takes over. The same compatibility check applies to messages already waiting.",
    diagram: `- **Old instance** → _schema 1_ → version 1
- **New instance** → _schema 2_ → version 2`
  },
  {
    id: "q145", legacy: "1j1ucb0", level: "Advanced", topic: "building",
    prompt: "A client compiles without seeing the code inside an image-processing actor. What must the actor’s interface tell the client?",
    correct: ["How to represent the request and reply","Whether the actor borrows the image or takes ownership","Which operations the actor supports and which can suspend"],
    alternatives: [
      ["How the actor arranges its private cache fields in memory","The client sends a request. It has no need to inspect the actor’s private cache."]
    ],
    hint: "What does the sender rely on to construct a valid request?",
    predict: "Which representation is understood here?",
    tryIt: "If a client gives an image processor a photo, which rule would tell it whether it can reuse the original buffer?",
    explanation: "The client needs to form a valid request, handle its result and respect any transfer of ownership. If a call can pause, the compiler must know that too. The actor can change its internal cache independently.",
    diagram: `- **Client** → _encode message_ → agreed layout
- **Receiver** → _consume value_ → agreed ownership`
  },
  {
    id: "q146", legacy: "1i491e3", level: "Intermediate", topic: "building",
    prompt: "Which benefits can two independent compiler backends offer a team that wants to run the same Atto program on different platforms?",
    correct: ["Support for more deployment targets", "Independent results for the same conformance tests"],
    alternatives: [
      ["A guarantee that the backends agree on all inputs once both pass the same benchmark","A benchmark exercises a limited set of cases. The compilers can still disagree on other inputs."]
    ],
    hint: "What can comparing two runs actually establish?",
    predict: ["What does the first target produce?", "What must match on a second target?"],
    tryIt: "If two compilers both handle positive numbers correctly, what have you learned about negative inputs?",
    explanation: "Different backends can target different devices. Running a shared suite on both can expose differences in results or failures. Agreement covers the tested cases, so it is useful to include edge cases.",
    diagram: `- **Same program** → _backend A_ → observed result A
- **Same program** → _backend B_ → compare result B`
  },
  {
    id: "q147", legacy: "1cdx53", level: "Intermediate", topic: "building",
    prompt: "Two backends emit different instructions for the same deterministic calculation. What should a parity test compare?",
    correct: ["The specified result and anything observable, including output and failures"],
    alternatives: [
      ["The register numbers used","Backends can assign different registers to the same values."],
      ["The exact sequence of native opcodes","Several instruction sequences can produce the same result."]
    ],
    hint: "What can the program’s caller observe?",
    predict: "Must the instructions be identical?",
    tryIt: "Both builds return 42, but only one prints a required receipt. Would the caller see the same behavior?",
    explanation: "A multiplication may use different native instructions on two CPUs. Compare the result and observable effects such as printed output and failures, even when both programs exit successfully.",
    diagram: `- **Target A** → _native sequence A_ → result 42
- **Target B** → _native sequence B_ → result 42`
  },
  {
    id: "q148", legacy: "h84cbs", level: "Easy", topic: "actors",
    prompt: "An AddItem message is waiting in the Cart actor’s mailbox. Cart’s receive handler was compiled ahead of time and hasn’t started processing this message yet. What does OresVM, the Atto runtime, do next?",
    correct: [
      "Check whether Cart can start another handler under its concurrency and resource limits",
      "When those limits allow, schedule the compiled receive handler on an eligible worker thread"
    ],
    alternatives: [
      ["Start AddItem as soon as a thread is idle, even if Cart has reached its limit","An idle thread supplies CPU capacity. The actor must also have room for another handler."],
      ["Compile the receive handler when Cart receives its first AddItem message","The build already produced machine code for the handler. The runtime can schedule that code directly."]
    ],
    hint: "If Cart is already handling as many messages as it’s allowed to, where does the next message wait?",
    predict: "Where is the request now?",
    tryIt: "Cart can handle two messages at a time and both slots are in use. What happens if a third thread becomes free?",
    explanation: "Delivery puts AddItem in Cart’s mailbox. The message can wait there while Cart is busy. Once Cart can handle another message and a worker thread is available, OresVM schedules the existing code to process AddItem. The compiler already checked the source types and built the handler before the program started.",
    marbles: {
      title: "Delivery happens before execution",
      lanes: [
        ["Mailbox", "Arrive", "Wait", "", ""],
        ["Runtime", "", "", "Schedule", ""],
        ["Handler", "", "", "", "Start"]
      ]
    },
    diagram: `- **Delivery** → _queue AddItem_ → message waits in Cart’s mailbox
- **OresVM** → _check Cart’s limits_ → keep waiting or schedule work
- **Worker thread** → _run Cart’s receive handler_ → process AddItem`
  },
  {
    id: "q149", legacy: "1avb70z", level: "Easy", topic: "scheduling",
    prompt: "A task in the Checkout actor pauses while waiting for a payment reply. The Atto runtime uses the same worker thread to run another task. Where are Checkout’s order ID and the next step to run saved?",
    correct: ["In the paused Checkout task’s own logical call stack*"],
    alternatives: [
      ["In thread-local storage tied to the original worker thread","Checkout may resume on a different thread."],
      ["In the next message in Checkout’s mailbox","A new message carries its own payload, not the paused locals."]
    ],
    hint: "What if the runtime resumes the Checkout task on a different worker thread?",
    predict: "Who needs the saved local variables?",
    tryIt: "Two purchases are waiting on the same thread. How could the runtime preserve a different order ID for each one?",
    explanation: "The paused task keeps its local values, such as the order ID, and its place in the code. Together they form its continuation. A worker thread runs the task, but the saved state belongs to the task. That lets another eligible worker thread resume Checkout when the payment reply arrives.\n\n* A task’s logical call stack tracks its unfinished function calls, their local variables and where each call should return.",
    marbles: {
      title: "Checkout keeps its place while another task runs",
      lanes: [
        ["Thread 1", "Checkout", "Other task", "Other task"],
        ["Thread 2", "", "", "Checkout"],
        ["Payment", "Request", "", "Reply"]
      ]
    },
    diagram: `- **Checkout task** → _pauses for payment_ → keeps order ID and next step
- **Worker thread 1** → _runs another task_ → Checkout remains paused
- **Worker thread 2** → _resumes Checkout after reply_ → continues with the saved order ID`
  },
  {
    id: "q150", legacy: "1benj0", level: "Advanced", topic: "actors",
    prompt: "A Rust type implements Send. What else must a bridge into an Atto actor check before handing over that value?",
    correct: ["The destination protocol accepts the value", "The transfer preserves actor heap ownership"],
    alternatives: [
      ["The type also implements Sync for every transfer","Sync covers sharing a reference between threads. A move into one receiver can require a different set of checks."]
    ],
    hint: "What does the receiver expect, and what happens to the sender’s access?",
    predict: "What does this boundary guarantee?",
    tryIt: "Could a thread-safe invoice satisfy a receiver that only accepts a typed payment request?",
    explanation: "Rust’s Send permits a value to move between threads. The Atto receiver still has to accept that message type, and any embedded references must respect the actors’ separate ownership rules.",
    diagram: `- **Rust Send** → _thread transfer_ → type eligible
- **Actor transfer** → _protocol and ownership_ → delivery decision`
  },
  {
    id: "q151", legacy: "1z0a0y8", level: "Intermediate", topic: "actors",
    prompt: "Two concurrent requests to Cart pause for different replies. The price arrives before the stock level. What does the runtime keep so it can resume the right handler?",
    correct: ["Separate saved locals and resume points for the two calls", "A way to match each reply to its waiting call"],
    marbles: {title: "Replies can arrive out of order", lanes: [["Stock","Ask","Wait","Wait","Resume"],["Price","","Ask","Resume",""]]},
    alternatives: [
      ["One actor-wide saved position for whichever handler paused last","Each handler may have different local values and a different next instruction."],
      ["A rule that matches replies to requests in the order requests were sent","A service can answer its second request first. Arrival order cannot reliably identify the waiting handler."]
    ],
    hint: "What must the runtime distinguish when one response arrives?",
    predict: "Which pending request matches?",
    tryIt: "The stock request was sent first, but the price reply arrives first. Would resuming the oldest request work?",
    explanation: "Each call saves the local values and next instruction it needs to continue. The runtime matches the reply to a waiting call, so the price handler can resume while the stock handler is still waiting.",
    diagram: `- **Price reply** → _match price request_ → resume price handler
- **Stock reply** → _match stock request_ → resume stock handler`
  },
  {
    id: "q152", legacy: "nt6s9x", level: "Easy", topic: "actors",
    prompt: "Cart is one serial actor with two messages in its mailbox. Cart starts handling AddItem on worker thread 1. Cart isn’t pinned to a particular thread. When can the Atto runtime start Cart’s RemoveItem handler on worker thread 2?",
    correct: ["After Cart finishes handling AddItem, even though RemoveItem will run on a different thread"],
    alternatives: [
      ["As soon as AddItem pauses to wait for a database reply","A paused AddItem is still in progress."],
      ["Immediately, because the two worker threads can run both handlers at once","Two available threads cannot override serial admission."],
      ["Never, because a serial actor must handle every message on the same thread","Serial execution permits changing threads between receives."]
    ],
    hint: "If AddItem pauses for a database reply, has Cart finished handling that message?",
    predict: "Can a second message start yet?",
    tryIt: "If the first thread goes offline after AddItem completes, could another thread take the next message?",
    explanation: "Cart is the same actor throughout. The two worker threads belong to the runtime’s thread-pool. No child actors are created. Pausing AddItem frees a worker thread, but Cart’s one receive slot stays occupied. An eligible child task can still run. Once AddItem finishes, either eligible thread can run the next handler. Requiring the same thread every time is a separate rule called thread pinning.",
    marbles: {
      title: "Two threads, one serial Cart",
      lanes: [
        ["Thread 1", "Add", "Finish", "", ""],
        ["Thread 2", "", "", "Remove", "Finish"]
      ]
    },
    diagram: `- **Cart on thread 1** → _starts AddItem_ → RemoveItem stays queued
- **Cart waits for a reply** → _AddItem is unfinished_ → RemoveItem still waits
- **Cart finishes AddItem** → _runtime selects thread 2_ → same Cart starts RemoveItem`,
    figure: "actor"
  },
  {
    id: "q153", legacy: "1lc7j49", level: "Intermediate", topic: "scheduling",
    prompt: "A filesystem call may block for seconds. Why would the runtime send it to a separate, bounded thread-pool?",
    correct: ["Keep scheduler worker threads available for runnable tasks"],
    alternatives: [
      ["Guarantee cancellation of a running system call","A running system call may have no cancellation mechanism."],
      ["Turn the blocking API into nonblocking kernel I/O","Offloading moves the blocking call to another thread."]
    ],
    hint: "What else could the blocked worker thread have executed?",
    predict: "Where can unrelated work still run?",
    tryIt: "A service has one thread for ready handlers. Who handles the next cart request during a five-second disk read?",
    explanation: "A blocking read occupies its operating-system thread until the filesystem responds. A separate pool confines those waits to a limited number of threads, leaving scheduler threads free to serve actors with ready messages.",
    diagram: `- **Blocking thread-pool** → _disk wait_ → worker thread occupied
- **Scheduler thread-pool** → _ready tasks_ → continue running`
  },
  {
    id: "q154", legacy: "1xrs46w", level: "Easy", topic: "scheduling",
    prompt: "An actor’s message handler tries to read from a socket, but no data has arrived yet. How can the runtime let the carrier thread run other work and still finish the read?",
    correct: [
      "Save where the handler paused and the local values it will need when it resumes",
      "Let the carrier thread run another task while the handler waits",
      "Resume the handler when the runtime confirms the socket is ready for this read"
    ],
    alternatives: [
      ["Keep the carrier thread in a loop checking the socket until data arrives","A polling loop occupies the thread other tasks need."]
    ],
    hint: "The handler needs the data. Does the thread running it have to wait too?",
    predict: "Is the operation ready to finish?",
    tryIt: "If a different socket becomes ready first, which paused read should the runtime continue?",
    explanation: "Suppose the handler is waiting for a reply about order 42. The runtime saves the order ID and where to continue in the code. That saved state is called a continuation. The carrier thread can run another task in the meantime. When the socket is ready, the handler can pick up where it left off.",
    marbles: {
      title: "The thread stays useful during a socket wait",
      lanes: [
        ["Handler", "Read", "Pause", "", "Resume"],
        ["Thread", "Read", "Other task", "Other task", "Read"],
        ["Socket", "", "Empty", "Ready", ""]
      ]
    },
    diagram: `- **No data yet** → _pause the handler_ → carrier thread available
- **Socket ready** → _confirm the pending read_ → resume the handler`,
    example: `| Socket read | Handler | Carrier thread |
| --- | --- | --- |
| Start | Requests data for order 42 | Runs the handler |
| No data yet | Pauses with order ID 42 saved | Runs another task |
| Data arrives | Resumes with order ID 42 | Runs the next step |`
  },
  {
    id: "q155", legacy: "37yr72", level: "Intermediate", topic: "scheduling",
    prompt: "Your compiled Atto app is the guest. OresVM, the runtime managing it, is the host. Suppose the host limits this app’s guest execution to one worker thread. A profiler shows several threads in the process. How is that possible?",
    correct: ["One worker thread runs the app’s actors and tasks. OresVM can use other threads for network I/O and message delivery."],
    alternatives: [
      ["Each actor gets its own worker thread. The single-thread limit applies separately to every actor.","All affected actors draw from the same one-thread budget."],
      ["The limit applies only while the app starts. Once requests arrive, several threads can run its handlers in parallel.","The limit continues to apply during request processing."],
      ["The profiler proves the limit failed because every thread in the process runs application code.","The profiler also counts runtime and control threads."]
    ],
    hint: "A socket receives a payment reply. Is detecting incoming bytes the same job as running the checkout actor’s payment logic?",
    predict: "Who learns about the network event?",
    tryIt: "If you see three busy threads, what would each call stack need to show to prove that two app handlers overlapped?",
    explanation: "A profiler counts all the threads in a process. The guest setting limits how many worker threads can execute this app’s code at once. To check the limit, look at what each thread is actually doing.",
    diagram: `- **Guest thread** → _checkout pauses_ → inventory can run
- **Host network thread** → _detect reply_ → signal readiness`,
    graphic: "guest-host-map"
  },
  {
    id: "q156", legacy: "194388i", level: "Advanced", topic: "scheduling",
    prompt: "An I/O request completes, and the runtime reuses its wait slot for a new request. A duplicate completion for the old request arrives. How can the runtime tell which request it belongs to?",
    correct: ["Use a one-time ticket that includes the slot number and a generation that changes with each reuse"],
    alternatives: [
      ["Compare only the slot numbers","Both requests used the same slot. A slot identifies a location but cannot distinguish two uses of it."],
      ["Compare the ID of the thread receiving the completion","A thread can process many requests, and the same request can resume on another thread."]
    ],
    hint: "List which identifiers the two requests could have in common.",
    predict: "Is there still a waiting call?",
    tryIt: "Slot 7 now belongs to order 43. How would you recognize a late response sent to slot 7 for order 42?",
    explanation: "Read A used slot 7, generation 3. Read B reuses slot 7 with generation 4. A late (7,3) completion cannot wake (7,4), and the runtime accepts B’s ticket only once.",
    diagram: `- **First completion** → _consume ticket_ → resume once
- **Duplicate** → _spent ticket_ → ignore`
  },
  {
    id: "q157", legacy: "s8wteb", level: "Advanced", topic: "memory",
    prompt: "A mutable borrow of a buffer stays live while a handler waits for a reply. Which facts must the compiler establish to allow that borrow across the pause?",
    correct: ["The buffer stays valid until the borrow ends","Other work cannot access the buffer in a conflicting way","The rules for the suspending call allow the borrow to stay live"],
    alternatives: [
      ["The handler usually gets the reply within a millisecond","Even a short pause can let another task run. A timing estimate cannot prove the buffer stays valid."]
    ],
    hint: "What could happen between pause and resume?",
    predict: "Could someone else change this value?",
    tryIt: "A handler lends a writable buffer to a helper that pauses. Could another handler resize the buffer before the helper resumes?",
    explanation: "When the handler resumes, its reference must still point to valid storage and it must still have exclusive access. The checker needs evidence for both conditions and a call contract that permits the borrow to survive the wait.",
    diagram: `- **Borrow** → _pause_ → storage must live
- **Other work** → _check aliases_ → no competing access`
  },
  {
    id: "q158", legacy: "ef9czt", level: "Easy", topic: "actors",
    prompt: "An Atto actor tracks a chess game. You saved its board with checkpoint! and want to try two moves independently. Which proposed operation starts a second actor from that snapshot?",
    correct: ["fork!"],
    alternatives: [
      ["checkpoint!","A checkpoint saves the position without starting a second game."],
      ["migrate!","Migration moves one game and leaves only one live owner."]
    ],
    hint: "After you make a move in one game, what should happen to the board in the other game?",
    predict: "Which identity should continue?",
    tryIt: "After one branch captures a pawn, how many live games should you still be able to send moves to?",
    explanation: "With const replica = fork! snapshot, the copy starts from the saved position with its own identity. Moving a knight in one game leaves it in place in the other. The copy does not inherit permission to submit moves in the original game.",
    diagram: `- **Save state** → _restore later_ → checkpoint!
- **Branch state** → _continue both runs_ → fork!
- **Move state** → _continue on a new host_ → migrate!`
  },
  {
    id: "q159", legacy: "17nru7t", level: "Intermediate", topic: "recovery",
    prompt: "A checkpoint was saved with version 3 of an app. Version 4 now runs by default, and both builds are still available. What should the checkpoint record so recovery can find the right code?",
    correct: ["A stable identifier for the required build, checked when restoring the checkpoint"],
    alternatives: [
      ["A pointer into the old process’s code pages","The next process may map code at a different address."],
      ["The unversioned name of the latest build","The latest build may interpret the saved state differently."]
    ],
    hint: "What can you still look up after the app moves to a different machine?",
    predict: "Can the new runtime read this snapshot?",
    tryIt: "If you restored yesterday’s checkpoint a month from now, which of the three values would still mean the same thing?",
    explanation: "A build identifier lets the new process find version 3 and check that it can read the saved state. A memory address can change at restart, and a label like “latest” now points to version 4.",
    diagram: `- **Checkpoint** → _artifact identity_ → locate version
- **Restore** → _validate compatibility_ → load code`
  },
  {
    id: "q160", legacy: "yszfue", level: "Intermediate", topic: "recovery",
    prompt: "A shopping cart might sit idle for a week. Which steps let it hibernate, use fewer resources and still resume with its items intact?",
    correct: ["Save the cart’s contents and identity so it can resume","Free the resources that were running the idle cart"],
    alternatives: [
      ["Keep a worker thread parked for each cart until a message arrives","A parked thread still reserves resources for that cart."],
      ["Have each cart check its own mailbox every few milliseconds","Frequent checks keep consuming processor time even when no messages arrive."]
    ],
    hint: "What must survive even when no handler runs?",
    predict: "What must survive inactivity?",
    tryIt: "If a million carts are idle overnight, what does the shop need to remember about each one in the morning?",
    explanation: "Persistent state and routing identity allow a dormant actor to give up active resources between requests.",
    diagram: `- **Actor state** → _persist_ → durable record
- **Idle resources** → _release_ → capacity for others`
  },
  {
    id: "q161", legacy: "1iugw78", level: "Intermediate", topic: "recovery",
    prompt: "Cart 42 hibernates with two items. A request to add a third arrives. Which steps ensure the right cart processes the request with its previous contents?",
    correct: ["Use the saved cart ID to find Cart 42","Restore the two items on a host that currently owns the cart","Send the pending request to the restored cart’s mailbox"],
    marbles: {title: "Restore the cart before applying the new message", lanes: [["Cart","Asleep","Claim ID","Restore","Add item"],["Item count","2","2","2","3"]]},
    alternatives: [
      ["Process the message against empty state while restoration is pending","The next message must see the actor’s recovered state."]
    ],
    hint: "What must be true before the first handler runs?",
    predict: "Where can the request be delivered?",
    tryIt: "What total would the shopper see if a new, empty cart handled the request before the old cart woke up?",
    explanation: "Reactivation reconnects pending work to the correct state. Independent fresh instances could process the same identity inconsistently.",
    diagram: `- **Incoming mail** → _resolve owner_ → reactivation
- **Saved state** → _restore_ → handle mail`,
    example: `| Step | Action | Items |
| --- | --- | --- |
| Sleep | Save | 2 |
| Wake | Restore | 2 |
| Handle | Add one | 3 |`
  },
  {
    id: "q162", legacy: "1jvzc6m", level: "Intermediate", topic: "recovery",
    prompt: "An actor marks an order as shipped and adds an audit entry in the same SQLite database. What does putting both writes in one transaction guarantee?",
    correct: ["A successful commit saves both changes, and a rollback discards both"],
    alternatives: [
      ["Commit the remote replica as part of the local transaction","A local transaction cannot commit a separate remote store alone."],
      ["Guarantee that a retried request has no repeated effects","A retry needs a way to recognize a previously applied request."]
    ],
    hint: "Which records participate in the same local commit?",
    predict: "Which updates should survive a crash?",
    tryIt: "What would the order history show if the app stopped after changing the status but before writing the audit entry?",
    explanation: "A local database provides transactional persistence near the actor. Distributed ownership and replication require separate mechanisms.",
    diagram: `- **Order update** → _same transaction_ → audit entry
- **Commit fails** → _rollback_ → neither published`
  },
  {
    id: "q163", legacy: "1421n19", level: "Advanced", topic: "recovery",
    prompt: "Orders keep arriving while a backup runs. Which sources can restore an actor’s SQLite database to a consistent point in time?",
    correct: ["A snapshot that captures one consistent version of the database","A known starting snapshot plus an unbroken sequence of matching log segments in order"],
    alternatives: [
      ["Uncoordinated copies of pages taken across different commits","Mixing commits may create a state that never existed."],
      ["Log segments with gaps after the last snapshot","A missing log entry can omit a committed update."]
    ],
    hint: "Can recovery reconstruct one coherent point in time?",
    predict: "What has changed since this snapshot?",
    tryIt: "Could a restored order be marked paid while the payment entry from the same transaction is missing?",
    explanation: "A usable backup needs consistent contents and a known replay order. Mixing pages across commits can lose that consistency.",
    diagram: `- **Base snapshot** → _apply ordered log_ → recovered state
- **Background service** → _upload snapshot_ → remote copy`
  },
  {
    id: "q164", legacy: "9n0wal", level: "Advanced", topic: "recovery",
    prompt: "Cart 42 moves from host A to host B. Host A reconnects and sends a delayed write. Which safeguard prevents that write from overwriting B’s newer data?",
    correct: ["Storage checks the ownership version on each write and rejects A’s old version"],
    alternatives: [
      ["The directory sends all new requests to B","A write already on its way from A can still reach storage."],
      ["The supervisor sends A a stop request at migration time","A may receive the stop request after the write has reached storage."]
    ],
    hint: "Which component can refuse a stale write even after a network partition?",
    predict: "Which owner is current?",
    tryIt: "Suppose A sent the write before the move and the network delayed it for a minute. Where can it still be stopped?",
    explanation: "An ownership version, or epoch, tells storage which host may write. When B takes over at epoch 7, storage rejects A’s writes from epoch 6, even if A never received the stop message.",
    diagram: `- **Host A** → _epoch 6_ → reject write
- **Host B** → _current epoch 7_ → accept write`
  },
  {
    id: "q165", legacy: "19s05y5", level: "Advanced", topic: "recovery",
    prompt: "The receiver saved an order but its reply was lost. The sender retries after the receiver restarts. Which two pieces of information let the receiver recognize the duplicate?",
    correct: ["A request ID that stays the same across retries","A record of completed IDs that survives a restart"],
    alternatives: [
      ["A fresh random ID for every retry","A fresh ID makes the retry look like a second request."],
      ["The current queue position","Queue positions can change after restart or redelivery."]
    ],
    hint: "What information survives both retry and restart?",
    predict: "Has this order already been applied?",
    tryIt: "A customer buys the same book twice. How could you distinguish a second purchase from a repeat delivery of the first order?",
    explanation: "Retries must retain the same identity. A durable completion record lets the receiver distinguish a replay from new work.",
    marbles: {
      title: "A retry keeps the same request ID",
      lanes: [
        ["Request", "ID 42", "", "ID 42"],
        ["Receiver", "Save", "Ack lost", "Skip retry"]
      ]
    },
    diagram: `- **First delivery** → _record ID 42_ → completed
- **Retry** → _look up ID 42_ → already handled`
  },
  {
    id: "q166", legacy: "1q9c08n", level: "Advanced", topic: "recovery",
    prompt: "An actor crashes after a payment succeeds but before recording success. Which mechanisms can prevent a second charge?",
    correct: ["Reuse an idempotency key* enforced by the payment service", "Use a transaction that covers the effect and its record"],
    marbles: {title: "A payment key survives the actor restart", lanes: [["Actor","Pay K","Crash","Retry K","Record"],["Payments","Charge","","Find K","Reply"]]},
    alternatives: [
      ["Rely on persistence of the incoming message alone","Replaying the message could repeat a completed charge."],
      ["Assign a new payment key to the retry","A new key makes the retry look like a new payment."]
    ],
    hint: "Which system can confirm a charge if the actor never received the reply?",
    predict: "How many charges should exist?",
    tryIt: "A buyer clicks Pay once, but two payment requests reach the bank. What information could connect the two requests?",
    explanation: "A crash can erase the actor’s record of success while the payment service still remembers the charge. The replacement actor can recover the original key and ask for that result again.\n\n* An idempotency key identifies one intended payment across attempts. The payment service must recognize repeats and return the original result without charging again.",
    diagram: `- **First charge** → _key K_ → payment recorded
- **Retry** → _same key K_ → prior result`
  },
  {
    id: "q167", legacy: "3ckm3y", level: "Intermediate", topic: "recovery",
    prompt: "A team moves an Atto service to a different hosting provider. Where does Atto aim to define what saving and restoring an actor means across providers?",
    correct: ["In portable language and runtime contracts"],
    alternatives: [
      ["In one hosting provider’s deployment API","A provider API would tie recovery semantics to one host."],
      ["In the storage format of one database engine","Other storage adapters need to preserve the same behavior."]
    ],
    hint: "Would moving providers change what a checkpoint means?",
    predict: "Who defines the persistence guarantee?",
    tryIt: "If one provider stores a cart in SQLite and another uses a different database, which behavior should the shopper still be able to count on?",
    explanation: "Atto aims to specify the behavior of checkpoints in the language and runtime. A host can choose its storage engine, but it must demonstrate that a restored actor behaves as specified. This portability is a design goal.",
    diagram: `- **Atto goal** → _defined by_ → language and runtime
- **Durable Objects** → _defined by_ → hosted platform`
  },
  {
    id: "q168", legacy: "d2peru", level: "Easy", topic: "platforms",
    prompt: "Checkout currently calls helper functions to handle web requests and save orders. The team moves those jobs into separate HttpRouter and OrderStorage actors. What can the team do now?",
    correct: [
      "HttpRouter can send requests to Checkout, and Checkout can send SaveOrder messages to OrderStorage through its mailbox",
      "OrderStorage can keep pending writes in its own private heap, separate from Checkout’s state",
      "A supervisor can restart OrderStorage after a crash while leaving Checkout running"
    ],
    alternatives: [
      ["Give each service its own process because the runtime requires a process per actor","Each actor has its own private state and mailbox even when the actors share a process."],
      ["Let OrderStorage restart Checkout solely because Checkout sends it orders","Receiving a message gives OrderStorage no authority to restart the sender."],
      ["Treat a successful OrderStorage restart as confirmation that all pending writes finished","A restart tells Checkout the service is available again. Each pending write still needs confirmation."]
    ],
    hint: "Which parts of Checkout would now have a lifetime of their own?",
    predict: "Who can act on this event?",
    tryIt: "OrderStorage crashes before replying to SaveOrder. Which part of the system can still be running, and what does it know about the write?",
    explanation: "A helper function runs as part of Checkout. It has no mailbox or independent lifetime, so a supervisor cannot restart it separately. HttpRouter and OrderStorage are ordinary Atto actors with their own identities, mailboxes and private heaps. Their jobs make them services. If OrderStorage crashes before replying, its supervisor can restart it independently. Checkout still needs to find out whether the write succeeded before retrying, because a restart alone cannot recover an unsaved order.",
    diagram: `- **HttpRouter** → _receives an HTTP request_ → sends Checkout a message
- **Checkout** → _sends SaveOrder_ → OrderStorage writes the order
- **OrderStorage crashes** → _supervisor restarts OrderStorage_ → Checkout can keep running`,
    example: `- Root supervisor · owned by OresVM
  - Platform supervisor
    - HttpRouter actor
    - OrderStorage actor
  - Application supervisor
    - Cart actor
    - Checkout actor`
  },
  {
    id: "q169", legacy: "8r9546", level: "Intermediate", topic: "security",
    prompt: "One server hosts 1,000 tenants in Atto’s target design. Why might 1,000 TenantVMs in one OresVM process use less RAM than 1,000 separate processes?",
    correct: ["Compatible tenants can reuse compiled code and some host services while keeping their writable state separate."],
    alternatives: [
      ["Separate processes must each keep a physical copy of the program’s read-only instructions","The operating system can map the same read-only pages into several processes."],
      ["TenantVMs can share a writable actor heap when their code is identical","Two tenants can run identical instructions on different private customer records."],
      ["One tenant’s permission checks can cover every tenant running the same code","Each tenant has its own grants, so the same operation can be allowed for one and denied for another."]
    ],
    hint: "Which costs repeat for every tenant, and which could a host pay once?",
    predict: "May a second tenant use these bytes?",
    tryIt: "If every tenant needs a gigabyte of private customer data, how much of that cost could sharing a scheduler remove?",
    explanation: "Think of a scheduler, a thread-pool and a loaded application. Separate processes can duplicate runtime bookkeeping and thread resources. OresVM can share eligible services and protected code pages where policy permits. Each tenant still needs its own data and permissions, and untrusted tenants require separate thread-pools.\n\nOS processes can also share file-backed code pages. Savings depend on the workload. If private data dominates, the difference may be small.",
    diagram: `- **Shared code** → _reuse protected pages_ → potential memory savings
- **Tenant data** → _keep private_ → per-tenant cost`,
    example: `| Resource | Can share? | Example |
| --- | --- | --- |
| Code | If approved | App image |
| Host service | If permitted | Scheduler |
| Private state | No | Cart contents |`
  },
  {
    id: "q170", legacy: "gwos1h", level: "Easy", topic: "security",
    prompt: "Store A and Store B run the same checkout program in separate processes. Only A may write to A’s orders file. Which statements about code, data and file access are true?",
    correct: [
      "The operating system can keep one copy of the program’s read-only instructions in memory for both stores",
      "Each checkout actor keeps its own customers’ order data in its private heap",
      "Store B still needs its own permission to write to Store A’s orders file"
    ],
    alternatives: [
      ["Running the same checkout code lets Store B read Store A’s orders directly from its actor’s heap","Shared instructions operate on separate order records."],
      ["Store B inherits Store A’s file permissions when both run the same program","File grants follow tenant identity."]
    ],
    hint: "When two stores call the same save function, what comes from the program and what comes from the caller?",
    predict: "Which tenant owns the target file?",
    tryIt: "Suppose both shops call saveOrder at the same instant with different customers. What information must stay separate?",
    explanation: "The server can store the instructions for saving an order once. Each checkout actor supplies its own order data, and the host checks the caller’s permissions. If Store B tries to save an order to Store A’s file, the host denies the write even though both actors run identical code.",
    diagram: `- **Both stores** → _run the same program_ → read-only instructions can be shared
- **Store A** → _write to A’s orders file_ → allowed by A’s permission
- **Store B** → _write to A’s orders file_ → denied without permission`
  },
  {
    id: "q171", legacy: "15io63g", level: "Intermediate", topic: "platforms",
    prompt: "A server can already run several tenants in one process. Why might an operator still split them across processes?",
    correct: ["Limit how many tenants go offline when one process crashes","Give tenants separate process boundaries when isolation rules require them","Allow services to run on different machines"],
    alternatives: [
      ["Keep using the same local memory addresses to access each other’s objects","Each process has its own address space. Sharing data across processes requires an explicit mechanism."]
    ],
    hint: "What happens to co-hosted tenants if the entire process exits?",
    predict: "Which failure crosses this boundary?",
    tryIt: "If a crash takes down one shop, should the other shops have to restart too?",
    explanation: "Separating processes can limit failure impact and permit independent placement. Cross-process coordination then needs explicit communication.",
    diagram: `- **Process A** → _host failure_ → service A stops
- **Process B** → _separate host_ → service B can continue`
  },
  {
    id: "q172", legacy: "1epgtdd", level: "Intermediate", topic: "recovery",
    prompt: "Cart-42 belongs to virtual shard* 7, a group of actors that move together. The store moves shard 7 from Host A to Host B. Under Atto’s proposed routing design, how can Checkout keep sending AddItem messages without losing items or letting both hosts write?",
    correct: [
      "Map Cart-42 to a stable shard number from the start, even when Host A owns every shard",
      "Look up the shard’s current owner to decide whether to deliver AddItem locally or send it over the network",
      "Block the old owner’s writes and restore the saved cart on Host B before letting it handle new messages",
      "Have storage check the current owner and ownership version as part of each write, so a late write from Host A fails"
    ],
    alternatives: [
      ["Use Cart-42’s memory address on Host A as its permanent address on Host B","The address on Host A has no stable meaning on Host B."],
      ["Copy the cart to Host B and let both hosts accept updates until every sender learns the new route","Two active owners could accept conflicting cart updates."]
    ],
    hint: "Which part of Cart-42’s address should stay the same when its location changes?",
    predict: "Who may commit an update now?",
    tryIt: "What should happen to an update that Host A already started but hasn’t saved when Host B takes over?",
    explanation: "Suppose Cart-42 maps to shard 7. At first, the placement map says Host A owns shard 7 at version 1. Checkout runs on A, so the runtime delivers AddItem locally.\n\nTo move the shard, the cluster records a new ownership version that blocks A from committing more writes. Host B restores the cart from a saved snapshot and replays changes committed since that snapshot. Only then does B start handling new messages.\n\nCheckout still addresses Cart-42. The updated map routes its messages to B over the network. A sender might still have an old route, so storage checks ownership in the same operation that saves the change. A delayed write from A using version 1 fails, even if A never learned about the move.\n\n* A virtual shard is a group of actor identities that the runtime assigns to a host as a unit. One host can own many shards. Moving shard 7 leaves the other shards on A.",
    marbles: {
      title: "Cart-42 stays in shard 7 during the move",
      lanes: [
        ["Host A", "Save", "Blocked", "", "Rejected"],
        ["Host B", "", "Restore", "Ready", "Save"],
        ["Shard 7", "A v1", "Move", "B v2", "B v2"]
      ]
    },
    diagram: `- **Before the move** → _Cart-42 maps to shard 7_ → local delivery on A
- **After the move** → _Cart-42 still maps to shard 7_ → network delivery to B
- **Late write from A** → _storage checks version 1 against 2_ → rejected`,
    example: `| Actor | Virtual shard | Before | After |
| --- | --- | --- | --- |
| Cart-42 | 7 | Host A | Host B |
| Cart-83 | 7 | Host A | Host B |
| Cart-19 | 3 | Host A | Host A |`
  },
  {
    id: "q173", legacy: "v9x7lh", level: "Advanced", topic: "recovery",
    prompt: "An HTTP gateway accepts requests and forwards them to application actors. The team wants to replace the gateway while the actors keep running. What should it verify first?",
    correct: ["The replacement understands the messages the clients and actors already use","Each request in progress can finish or pass safely to the replacement","The replacement can read any saved gateway state or convert it safely"],
    alternatives: [
      ["The new gateway listens on the same port, so it can pick up the old gateway’s unfinished requests automatically","A port helps new requests reach the gateway. It does not transfer work already in progress."]
    ],
    hint: "What do clients and pending requests depend on?",
    predict: "What happens to an existing request?",
    tryIt: "A customer submitted an order just before the switch and is still waiting for a reply. Which gateway will finish that request?",
    explanation: "Before switching gateways, decide which one finishes each outstanding request. The replacement also needs to understand the existing messages and any state it inherits. With those pieces in place, the application actors can keep running.",
    diagram: `- **Old ingress** → _drain work_ → switch point
- **New ingress** → _compatible API_ → clients continue`
  },
  {
    id: "q174", legacy: "h4tgnv", level: "Intermediate", topic: "platforms",
    prompt: "A deployment requests three replicas, but only two exist. Which component compares actual count with desired count?",
    correct: ["An infrastructure reconciler"],
    alternatives: [
      ["A supervisor enforcing only a per-child restart limit","A child restart limit sets no deployment replica target."],
      ["A scheduler balancing runnable tasks","Balancing tasks redistributes work among existing replicas."]
    ],
    hint: "Who compares the deployment plan with the resources that exist right now?",
    predict: "What should bring the service back?",
    tryIt: "Suppose the third replica was never created. Would any running actor have observed a child crash?",
    explanation: "Reconciliation repeatedly compares observed resources with the desired configuration. A supervisor handles the lifecycle of its own children.",
    diagram: `- **Desired 3** → _observe 2_ → create one
- **Child failure** → _supervisor policy_ → restart decision`
  },
  {
    id: "q175", legacy: "1krv847", level: "Intermediate", topic: "platforms",
    prompt: "An Atto photo app needs private image storage and a queue for resize jobs. How could it declare those requirements before deployment?",
    correct: ["Describe the bucket, queue and required permissions in typed declarations or validated configuration."],
    alternatives: [
      ["List the storage and queue SDKs as dependencies. Their package names specify the resources and limits.","An SDK name specifies neither a bucket nor its quota."],
      ["Give the app the production bucket URL. The deployment system can infer which operations it may perform.","A URL identifies a resource without declaring read or write access."],
      ["Start the app and record the resources it touches on the first request. Use that trace as the full requirements list.","One trace can miss resources needed on other paths."]
    ],
    hint: "Installing a storage library lets the app make requests. How would a deployer know which bucket to provide or who may write to it?",
    predict: "What does the next stage need?",
    tryIt: "The first upload succeeds, but no resize job has run yet. What would a deployer still need to know before accepting more photos?",
    explanation: "A declaration describes what the app needs. The deployment system can check whether the environment can supply it and whether policy allows the requested access.",
    diagram: `- **Upload actor** → _declare storage_ → private image bucket
- **Resize actor** → _declare job delivery_ → durable queue`,
    graphic: "infra-map"
  },
  {
    id: "q176", legacy: "1mv80x", level: "Intermediate", topic: "platforms",
    prompt: "A planner needs to discover that Checkout depends on OrdersDB, which in turn needs storage. What information does an infrastructure ontology give the planner?",
    correct: ["The type of each resource and the relationships between resources"],
    alternatives: [
      ["A list of utilization readings","Resource usage samples omit dependency relationships."],
      ["A flat inventory of resource names","Names alone omit which components need each resource."]
    ],
    hint: "How could software follow the dependency from one resource to another?",
    predict: "Which resources must be available first?",
    tryIt: "If storage goes offline, how could a tool find every affected service without reading the application code?",
    explanation: "An infrastructure ontology describes kinds of resources and how they relate. The planner can follow “Checkout depends on OrdersDB” and “OrdersDB requires storage” to see what must be available before Checkout starts.",
    diagram: `- **Service** → _depends on_ → database
- **Database** → _requires_ → storage`
  },
  {
    id: "q177", legacy: "1gg0cf", level: "Intermediate", topic: "platforms",
    prompt: "Kubernetes runs an Atto service in a pod. Which responsibilities belong to the right layer?",
    correct: ["Kubernetes schedules a pod", "Atto supervises actors inside the running process"],
    alternatives: [
      ["The actor supervisor chooses the cluster node for the pod","Kubernetes places pods on nodes."],
      ["Kubernetes decides the order of receives within the actor","The Atto runtime dispatches messages inside the pod."]
    ],
    hint: "Locate each decision inside or outside the process.",
    predict: "Which layer sees the failure?",
    tryIt: "Compare two failures. In one, Cart crashes while the rest of the app works. In the other, the machine running the app goes offline. Who can still act in each case?",
    explanation: "Kubernetes can replace a failed pod. If only Cart fails inside a healthy process, its Atto supervisor can restart that actor without replacing the pod.",
    diagram: `- **Cluster** → _schedule pod_ → running process
- **Process** → _supervise child_ → running actor`
  },
  {
    id: "q178", legacy: "u1ohkc", level: "Easy", topic: "security",
    prompt: "A store runs a third-party shipping plugin as an untrusted Atto actor. It receives a package weight by message and needs to contact a shipping service. The actor already has a private heap. What else must Atto’s proposed sandbox enforce?",
    correct: [
      "The plugin’s TenantVM must block attempts to read or change memory belonging to the host or another tenant",
      "The plugin must request network access through Atto’s SocketBroker, which checks that the host has granted permission to contact the shipping service"
    ],
    alternatives: [
      ["Giving the plugin its own worker thread is enough to prevent it from reading the store’s memory","A thread shares its process’s address space."],
      ["The plugin can open a socket directly through the operating system if it knows the shipping service’s address","The host must authorize the network operation."]
    ],
    hint: "What can the plugin do with a memory address or a server address that it has learned?",
    predict: "Who can authorize this operation?",
    tryIt: "Suppose the plugin sends a request to a different server while calculating a shipping quote. Which part of the system can decide whether that destination is allowed?",
    explanation: "A private heap tells us which data belongs to the actor. Memory confinement means the tenant sandbox (TenantVM) blocks the plugin from reading the store’s memory even if it guesses an address. Mediated access means a trusted host component checks requests. For example, SocketBroker can allow a connection to the shipping service and deny one to an unrelated server. The plugin cannot bypass that check by opening a socket directly.",
    diagram: `- **Read host memory** → _TenantVM enforces the memory boundary_ → blocked
- **Contact shipping service** → _SocketBroker finds a matching grant_ → allowed
- **Contact another server** → _SocketBroker finds no grant_ → denied`,
    graphic: "tenant-security-diagram"
  },
  {
    id: "q179", legacy: "1n5utty", level: "Intermediate", topic: "security",
    prompt: "An untrusted tenant calls a native library through the host. Which outcomes would violate the limits on what the tenant may access?",
    correct: ["Accessing host files without a grant", "Reading memory outside the guest’s authorized range"],
    alternatives: [
      ["An approved adapter rejects an operation outside the tenant’s grants","Refusing an unauthorized operation enforces confinement."],
      ["The host validates a buffer before passing it to a library","Checking guest buffers helps protect the host boundary."]
    ],
    hint: "Should a tenant gain extra access just because a library performs an operation for it?",
    predict: "Where can the host check the request?",
    tryIt: "Would the host allow the same operation if the tenant requested it directly?",
    explanation: "A trusted adapter can validate inputs and enforce grants before invoking host functions. Arbitrary native code may operate outside those checks.",
    diagram: `- **Guest request** → _mediated API_ → policy checked
- **Raw native call** → _direct OS access_ → possible bypass`
  },
  {
    id: "q180", legacy: "t63apv", level: "Easy", topic: "security",
    prompt: "A reporting actor can read orders but cannot save its report. Which changes let it save reports/sales.csv and keep every other file safe if it sends the wrong filename?",
    correct: ["Give the reporting actor permission to write only to reports/sales.csv","Send just the report data to a writer actor that can save only to reports/sales.csv"],
    alternatives: [
      ["Give the reporting actor write access to the entire reports bucket and set sales.csv as the default filename","A default can be overridden. A typo could still overwrite payroll.csv."],
      ["Let a writer actor update any file in the bucket after checking that the request came from the reporting actor","The right sender can still request the wrong file."],
      ["Send the reporting actor the full path reports/sales.csv and leave its permissions unchanged","Knowing where to save a report does not give the actor permission to write it."]
    ],
    hint: "For each design, ask who actually saves the file and what limits the destination.",
    outcomes: ["blocked","allowed","risk"],
    scenarios: ["Request sales.csv","Request payroll.csv","Supply no filename"],
    predict: ["Can the report be saved?","Could payroll change?","Who chooses the destination?"],
    tryIt: "Suppose the reporting actor accidentally asks to save today’s sales in payroll.csv. Can that file change?",
    explanation: "A capability gives permission to perform an action on a particular resource. Here, only one file needs to change. The host can give that permission directly to the reporting actor or to a writer actor that uses a fixed destination.\n\nIf the reporting actor asks to overwrite payroll.csv, the host denies a direct write. A fixed-path writer ignores the filename and saves the report to sales.csv. Both protect payroll.csv. This is least privilege in practice.",
    diagram: `- **Direct write** → _host checks the requested path_ → payroll.csv is denied
- **Fixed writer** → _uses the report data only_ → sales.csv is updated
- **Unrestricted writer** → _trusts the supplied path_ → payroll.csv can be overwritten`,
    example: `| Design | If the requested file is payroll.csv | Result |
| --- | --- | --- |
| File-specific permission | Host denies the write | Payroll is safe |
| Fixed-path writer | Writer uses only the CSV data | Sales report is saved |
| Bucket-wide permission | Host allows the write | Payroll can be overwritten |`
  },
  {
    id: "q181", legacy: "18zsmmp", level: "Advanced", topic: "security",
    prompt: "A receipt app needs a signature for each approved sale. The app must never hold the signing key. Which design meets that requirement?",
    correct: ["Have a separate service check each signing request and return only the signature"],
    alternatives: [
      ["Copy the key into each actor heap","Each copy gives guest code direct access to the key."],
      ["Place the key in a process-wide environment variable","An environment variable can expose the key beyond its tenant."]
    ],
    hint: "Which side of the boundary needs the raw key?",
    predict: "Who needs access to the key?",
    tryIt: "After the receipt is signed, what must come back to the app so it can send the receipt?",
    explanation: "The actor sends an authorized signing request and receives a signature. The broker checks the request and retains the key, so the actor never has to store the key itself.",
    diagram: `- **Actor** → _authorized request_ → broker
- **Broker** → _use private key_ → return signature`
  },
  {
    id: "q182", legacy: "1j6rimh", level: "Intermediate", topic: "security",
    prompt: "A host applies a write-xor-execute policy to a page of memory. Which combination of permissions does it forbid?",
    correct: ["Granting write and execute permissions simultaneously"],
    alternatives: [
      ["Mapping a page as read-only data","A read-only mapping allows no writes."],
      ["Executing a sealed read-only code page","Executing sealed code leaves its bytes protected."]
    ],
    hint: "Consider the permissions on a single page at a single moment.",
    predict: "What can these bytes be used for?",
    tryIt: "Would preparing a page first and running it later require both permissions at the same time?",
    explanation: "Separating these permissions limits opportunities to modify executable instructions while the page can run.",
    diagram: `- **Writable page** → _prepare contents_ → execution disabled
- **Executable page** → _run code_ → writes disabled`
  },
  {
    id: "q183", legacy: "nokwtr", level: "Advanced", topic: "security",
    prompt: "The host makes the app’s executable code read-only. Which risks still require other safeguards?",
    correct: ["Information leakage through speculative execution", "Unauthorized access to data through a missing permission check"],
    alternatives: [
      ["An ordinary store modifying instructions through the read-only mapping","The mapping blocks ordinary writes to the instructions."]
    ],
    hint: "Can computation leave observable traces without writing code?",
    predict: "What boundary does this check cover?",
    tryIt: "If a program reads the wrong customer’s order, did any instruction in the program itself have to change?",
    explanation: "The read-only mapping protects the bytes of the program. It cannot decide which customer records the program may read. It also leaves a separate concern when a processor speculatively runs instructions that affect its cache.",
    diagram: `- **Read-only mapping** → _write attempt_ → blocked
- **Speculative work** → _cache effects_ → possible leakage`
  },
  {
    id: "q184", legacy: "1ds7d6v", level: "Advanced", topic: "security",
    prompt: "Two tenants have different trust levels. Why might an operator keep them off the two hardware threads of the same processor core?",
    correct: ["To reduce the timing information that can pass between tenants through shared processor resources"],
    alternatives: [
      ["To isolate virtual address spaces without memory protection","Thread placement cannot replace address-space protection."],
      ["To prevent tenants from sharing mapped files","File mappings depend on permissions and host policy."]
    ],
    hint: "What hardware could both threads still be using at the same time?",
    predict: "Which work shares hardware?",
    tryIt: "If one tenant’s busy workload makes the other’s work take longer, what does that tell you about the resources they use?",
    explanation: "Shared execution resources can expose timing effects. Placement can reduce specific exposures without eliminating every side channel.",
    diagram: `- **Sibling threads** → _shared core_ → possible interference
- **Placement rule** → _separate cores_ → less sharing`
  },
  {
    id: "q185", legacy: "1luv8tx", level: "Advanced", topic: "security",
    prompt: "A host cannot enforce the sandbox required by an untrusted TenantVM. What must OresVM do before any of the tenant’s code runs?",
    correct: ["Refuse to start the tenant until the host can verify every required protection."],
    alternatives: [
      ["Start a child process and rely on its separate address space.","A separate address space cannot prove network isolation."],
      ["The host can start the tenant with fewer permissions while it checks the missing isolation guarantees.","Running first would expose the tenant before verification."],
      ["A private thread-pool and separate actor heaps can substitute for the missing sandbox.","Private scheduling cannot enforce the missing boundary."]
    ],
    hint: "A child process has its own address space. What could it still do through an inherited socket?",
    predict: "Could an inherited handle still work?",
    tryIt: "The new process has its own memory, but the host cannot confirm its network limits. Is the tenant’s whole policy accounted for?",
    explanation: "Suppose the tenant must have no network access. A child process may still inherit an open socket. A private heap cannot prevent network calls either. OresVM must verify the required memory and network restrictions before running the first instruction. An unknown guarantee means rejection.",
    diagram: `- **Admission** → _check grants and confinement_ → reject unsafe handles
- **Sandbox unavailable** → _fail closed_ → tenant cannot start`,
    example: `| Memory confinement | Network isolation | Decision |
| --- | --- | --- |
| Missing | Verified | Reject |
| Verified | Unknown | Reject |
| Verified | Verified | Admit if all requirements pass |`
  },
  {
    id: "q186", legacy: "17ys6tu", level: "Intermediate", topic: "security",
    prompt: "A hosting service runs apps from several teams. Why should the operator set minimum tenant protections outside each app?",
    correct: ["The operator can enforce a common baseline", "Guest changes cannot silently relax host policy"],
    alternatives: [
      ["Every application then receives identical grants","Tenants can receive different grants for the same code."],
      ["The host can skip admission checks","The host still has to verify each tenant’s requirements."]
    ],
    hint: "Who controls the policy if the application is compromised?",
    predict: "Whose minimum applies?",
    tryIt: "A team deploys a new version that asks for broader access. Who gets to decide whether the request is acceptable?",
    explanation: "External policy keeps enforcement under trusted control while allowing different tenants to receive different grants.",
    diagram: `- **Operator** → _sets minimum_ → host policy
- **Guest request** → _checked against policy_ → bounded authority`
  },
  {
    id: "q187", legacy: "cwkzsx", level: "Easy", topic: "correctness",
    prompt: "An order has a valid item list and total. Before the store ships it, which questions address transitions, capabilities and verification in Atto’s correctness charter?",
    correct: ["Transition — can this order move from Paid to Shipped?", "Capability — is this actor allowed to ship it?", "Verification — what proves that unpaid orders cannot ship?"],
    alternatives: [
      ["Deployment — which server hosts the order actor?","Placement determines where the order runs, not who may ship it."],
      ["Scheduling — which thread runs the next handler?","Scheduling determines when a handler runs."]
    ],
    hint: "Think about an unpaid order and a clerk who can view orders but cannot approve shipments.",
    predict: "What does this check establish?",
    tryIt: "An order is paid, but the actor requesting shipment only prepares invoices. Which conditions are still worth checking?",
    explanation: "Representing an order and constructing a valid one are the starting points. A transition rule requires payment before shipment. A capability restricts who can ship. Verification checks that every path to shipment respects those rules.",
    diagram: `- **Data model** → _create valid value_ → representation and construction
- **Authorized action** → _change state_ → capability and transition
- **Safety claim** → _check evidence_ → verification`,
    graphic: "pillar-map"
  },
  {
    id: "q188", legacy: "6dgvl4", level: "Intermediate", topic: "correctness",
    prompt: "The compiler has replaced the original source with a simpler representation. Why keep the separate rules for fnc, mtd and routine in its metadata?",
    correct: ["So the compiler can check how each may run and which effects a caller must allow"],
    alternatives: [
      ["So each declaration specifies the same native calling convention on every machine","The target platform helps determine the native calling convention."],
      ["So the runtime can assign each callable form to a different thread pool","Different call rules can apply to functions running on the same thread."]
    ],
    hint: "What must survive when source declarations are lowered?",
    predict: "Which behavior is permitted?",
    tryIt: "If two callables accept the same arguments and return the same value, what else could matter at a call site?",
    explanation: "An instance method gets an implicit self. A caller also needs to know whether a call can suspend, even if the pause happens inside a nested call. Keeping those facts in metadata lets attoc check a caller without rereading the original function body.",
    diagram: `- **Declaration** → _resolve contract_ → execution rules
- **Call site** → _check effects_ → permitted call`
  },
  {
    id: "q189", legacy: "14dv38a", level: "Intermediate", topic: "scheduling",
    prompt: "Handler A runs on the only guest worker thread and must finish without pausing or blocking. Which helper calls could violate that requirement?",
    correct: ["Waiting for a pending asynchronous read", "Making a blocking filesystem call"],
    alternatives: [
      ["Returning an already available scalar","Returning a ready value requires no wait."],
      ["Reading an immutable local constant","A local constant needs no external result."]
    ],
    hint: "Could the helper pause its caller or tie up its worker thread?",
    predict: "Can another task use the thread?",
    tryIt: "A second task becomes ready during the helper call. Can the worker thread run that task, and can A finish immediately?",
    explanation: "An asynchronous wait can pause A while the worker thread runs task B. A blocking call occupies the worker thread, so B must wait too.",
    diagram: `- **Suspension** → _park caller_ → worker thread may run others
- **Blocking** → _hold the worker thread_ → other work waits`,
    example: `| A waits | Worker thread | Task B |
| --- | --- | --- |
| Suspends | Available | Can run |
| Blocks | Tied up | Must wait |`
  },
  {
    id: "q190", legacy: "c2zgfj", level: "Easy", topic: "correctness",
    prompt: "Checkout passes requestReceipt to saveOrder. This callback asks the Mail actor to email a receipt. Atto’s proposed @once contract allows one start at most and requires one successful completion before saveOrder returns success. Which bugs would violate that contract?",
    correct: [
      "An early return reports success for an existing order but skips requestReceipt",
      "After a retry, saveOrder calls requestReceipt in the retry branch and again just before returning success"
    ],
    marbles: {title: "Three paths through one saveOrder call", lanes: [["Valid","Start","Finish","Success"],["Skipped","","","Violation"],["Retried","Start","Fail","2nd start"]]},
    alternatives: [
      ["The Mail actor sends the receipt to the wrong email address even though requestReceipt ran once","Invocation counts cannot verify the recipient address."],
      ["Two separate successful calls to saveOrder each invoke requestReceipt once for the same order","The contract applies per call. Order deduplication needs a separate rule."]
    ],
    hint: "Follow one call to saveOrder from start to finish. How many times does it call requestReceipt before reporting success? Where does the Mail actor’s work begin?",
    predict: "How many calls can occur?",
    tryIt: "Imagine drawing a box around just one saveOrder call. Which events happen inside that box before it returns?",
    explanation: "A callback’s type tells the compiler what arguments it accepts. @once also makes the compiler check every return path in saveOrder. Skipping the callback on an early success breaks the minimum. Starting it twice breaks the maximum, even when the first attempt fails. This catches a retry bug that a test of the normal path could miss. The guarantee applies to one saveOrder call. It cannot prove delivery by Mail or prevent a second saveOrder call for the same order.",
    diagram: `- **Early success** → _skip the callback_ → contract violated (0 calls)
- **Normal success** → _call requestReceipt once_ → contract satisfied
- **Retry then success** → _call on retry and again at return_ → contract violated (2 calls)`,
    example: `| Scenario | Callback calls | Does the contract hold? |
| --- | --- | --- |
| Early return skips the callback | 0 | No |
| One successful save | 1 | Yes |
| One save calls back twice | 2 | No |
| Two successful saves for one order | 1 per save | Yes, even if two emails arrive |`
  },
  {
    id: "q191", legacy: "b645x6", level: "Advanced", topic: "correctness",
    prompt: "An @optional callback takes ownership of an open file. It can start once or be cancelled before it starts. Which cleanup paths must the compiler account for?",
    correct: ["If the callback runs, it must close the file or pass ownership to someone else","If cancellation prevents the callback from running, cleanup must close the file"],
    marbles: {title: "Only one path closes the file in each run", lanes: [["Called","Capture","Start","Close"],["Unused","Capture","Cancel","Close"]]},
    alternatives: [
      ["Keep a spare handle for a second invocation","The contract rules out a second start for this callback."],
      ["Release the resource before the callback can use it","The callback may still need the resource on its first call."]
    ],
    hint: "Does at most once include zero calls?",
    predict: "Who owns the captured value now?",
    tryIt: "Suppose the queue drops the callback before it runs. Who still has the responsibility to close the file?",
    explanation: "Capturing a file moves responsibility for it into the callback in this example. @optional permits zero or one start. If called, the callback must release or transfer the file. If cancelled first, cleanup must close the unused file. Either way there is one cleanup owner.",
    diagram: `- **Invoked** → _consume capture_ → settled
- **Cancelled first** → _drop capture_ → settled`
  },
  {
    id: "q192", legacy: "14r3q7d", level: "Intermediate", topic: "correctness",
    prompt: "A store must never ship an unpaid order. Which design prevents invalid calls and also checks that the order model preserves the rule across every allowed sequence of events?",
    correct: ["Require a paid order before shipping, then check whether any sequence of allowed transitions can bypass payment."],
    alternatives: [
      ["Store the status in an enum. Listing valid states automatically rules out invalid transitions.","An enum can still allow a jump from Unpaid to Shipped."],
      ["Test one successful payment and shipment. That proves every path through the state machine is safe.","The test never attempts to ship an unpaid order."],
      ["Let any order ship and use a type check afterward to detect an unpaid shipment.","The check must run before shipping has an external effect."]
    ],
    hint: "An enum can name Unpaid, Paid and Shipped. What prevents a direct jump from Unpaid to Shipped?",
    predict: "Is the next action valid yet?",
    tryIt: "Imagine a new path that lets a customer reopen a cancelled order. What would show that shipment still depends on payment?",
    explanation: "Types can enforce a rule at the call site. Formal methods can check whether the state machine preserves that rule across every path covered by the model.",
    diagram: `- **Unpaid order** → _confirm payment_ → paid order
- **Paid order** → _authorize shipment_ → shipped order`,
    graphic: "state-map"
  },
  {
    id: "q193", legacy: "xocjg4", level: "Easy", topic: "correctness",
    lab: ["Try 1 and then 2. This browser example counts complete pairs without enforcing the proposed contract. Why require at least 2?", "fnc halve(int n): int {\n  let pairs = 0;\n  let left = n;\n  while left >= 2 do\n    set left <- left - 2;\n    set pairs <- pairs + 1;\n  done\n  return pairs;\n}\n\n" + program("stdio.println(halve(1));")],
    prompt: "In Atto’s proposed Verified Core, a function called halve returns the whole-number quotient after dividing an integer by 2. Its contract says requires n >= 2 and ensures result > 0. After 100 passing tests, what must the Atto compiler still verify?",
    correct: [
      "At each call to halve, the caller supplies an integer of at least 2",
      "For every allowed input, the function returns a positive result"
    ],
    alternatives: [
      ["The result must also be positive for halve(1), because 1 is a positive integer","The precondition excludes 1. A caller must first show that its input is at least 2."],
      ["The compiler only needs to check the 100 inputs that passed the tests","The contract covers every input satisfying its precondition."]
    ],
    hint: "Look at the two clauses in the Atto code. Which one sets a rule for the caller? Which one makes a promise about the result?",
    predict: ["What if the input is 2?", "What can be proved about the result?", "What if the input is 1?"],
    tryIt: "Compare halve(1) and halve(2). For each call, which promise would you check first?",
    explanation: "The requires clause sets the caller’s obligation. The ensures clause states what the function must deliver for every allowed input. Integer.div_trunc counts whole pairs, so halve(2) returns 1. Ordinary / would produce a floating-point result. Under the proposed contract, the compiler would reject halve(1) because it violates requires. Passing 100 tests cannot establish the guarantee for all allowed inputs.",
    diagram: `- **Caller** → _passes 2_ → input meets the requirement
- **Function** → _divides 2 by 2_ → result is positive
- **Caller** → _passes 1_ → compiler rejects the call`
  },
  {
    id: "q194", legacy: "7o4lka", level: "Advanced", topic: "correctness",
    prompt: "Before generating machine code, attoc lowers a function into an intermediate representation (MIR*). Which facts should it record to keep ownership checks independent of the target CPU?",
    correct: ["Which operations transfer ownership of values","Where each borrow is still active","Which exits require cleanup"],
    alternatives: [
      ["Final physical register assignments","Register assignment depends on the eventual machine target."]
    ],
    hint: "What does a backend need to preserve when translating an early return?",
    predict: "Who is still responsible for cleanup?",
    tryIt: "One branch transfers a buffer to another function. The other returns immediately. Which facts are needed to decide who frees the buffer on each path?",
    explanation: "If one branch transfers a buffer and another returns early, only the branch that still owns the buffer should release it. Recording moves, active borrows and cleanup at each exit gives each backend the same obligations.\n\n* MIR is a middle-level representation of a function’s operations and control flow, before machine instructions and registers are selected.",
    diagram: `- **Move** → _source consumed_ → prevent reuse
- **Early exit** → _live owners_ → emit cleanup`
  },
  {
    id: "q195", legacy: "bpq9vi", level: "Advanced", topic: "correctness",
    prompt: "An optimizer rewrites a loop that totals the prices in a cart. What would translation validation check for this rewrite?",
    correct: ["Whether the rewritten loop preserves the original loop’s specified behavior"],
    alternatives: [
      ["Whether every future optimizer version is correct","The result covers only the translation being checked."],
      ["Whether this output is faster in a benchmark","Performance and preservation of behavior are separate questions."]
    ],
    hint: "Is the claim about one transformation or the entire compiler?",
    predict: "What can a caller observe?",
    tryIt: "The new loop is faster on carts with 100 items. What would you want to know about a cart with just one item?",
    explanation: "Translation validation compares the original loop and the rewritten loop for this particular compilation. Even a much faster loop would fail the check if it skipped the last item in a cart.",
    diagram: `- **Original loop** → _specified behavior_ → reference
- **Rewritten loop** → _compare behavior_ → validation result`
  },
  {
    id: "q196", legacy: "4nm3xb", level: "Advanced", topic: "correctness",
    prompt: "An Atto package includes a proof receipt* saying that a buffer access stays in bounds. What must the receipt identify before a caller can rely on it?",
    correct: ["The exact version of the compiled code that the proof covers","The specific claim about the buffer access that was checked","The assumptions about inputs or execution that the proof relies on"],
    alternatives: [
      ["The latest release tag without an artifact identity","A tag alone cannot identify the exact bytes that were checked."]
    ],
    hint: "Could a reviewer tell which claim applies to which build?",
    predict: "Which claim does the evidence cover?",
    tryIt: "A library update changes how the buffer index is calculated. How would you decide whether the old receipt still applies?",
    explanation: "The caller needs the same compiled artifact, the precise access that was checked and the assumptions the proof used. A proof for buffers of at least four bytes cannot justify indexing byte three in a shorter buffer.\n\n* A proof receipt records which claims were checked for a particular artifact and under which assumptions.",
    diagram: `- **Artifact** → _bind identity_ → receipt
- **Property** → _record evidence_ → scope of claim`
  },
  {
    id: "q197", legacy: "1wbd7qb", level: "Advanced", topic: "correctness",
    prompt: "A proof receipt says a caller’s buffer access is safe because a dependency returns at most 100. An update raises the maximum to 200. What should the build do?",
    correct: ["Recheck proofs that relied on the old bound"],
    alternatives: [
      ["Reuse the receipt because the function signature is unchanged","The return type can stay the same while the range of possible results grows."],
      ["Report an out-of-bounds access without checking how the caller uses the value","The old proof no longer settles the question. The caller might still check the value before using it."]
    ],
    hint: "Which fact about the old version did the proof use?",
    predict: "Does the old bound still hold?",
    tryIt: "Suppose one caller checks that the value is below 50 and another uses it directly. Does the change affect them in the same way?",
    explanation: "The proof used 100 as an upper bound. A result of 150 is now possible, so the old evidence alone cannot show that the buffer access is safe. Recheck the callers whose proofs depended on that bound.",
    diagram: `- **Old dependency** → _maximum 100_ → original premise
- **New dependency** → _maximum 200_ → recheck affected proof`
  },
  {
    id: "q198", legacy: "1evrxy9", level: "Intermediate", topic: "platforms",
    prompt: "In Atto’s ML proposal, four devices form a 2 × 2 mesh. What does define mesh specify before any tensor is assigned?",
    correct: ["A logical arrangement of devices"],
    alternatives: [
      ["The numerical values of a tensor","The mesh describes devices before it holds any tensor data."],
      ["The sequence of gradient updates","The training algorithm determines the update sequence."]
    ],
    hint: "Where will a placement rule refer to rows or columns of devices?",
    predict: "Which dimension is divided?",
    tryIt: "If the same four devices were arranged in a single row, what would change before any data moved?",
    explanation: "A mesh can describe two devices as a row. You still need a placement rule to decide whether each device stores half the tensor or a complete copy.",
    diagram: `- **Four devices** → _define mesh_ → 2 × 2 topology
- **Mesh axes** → _placement rule_ → tensor distribution`
  },
  {
    id: "q199", legacy: "6yyij1", level: "Easy", topic: "platforms",
    prompt: "A tensor has four rows. Which operation in Atto’s ML proposal puts two rows on each of two GPUs without duplicating any row?",
    correct: ["shard!"],
    alternatives: [
      ["replicate!","Replication places complete copies on multiple devices."],
      ["copy!!","A deep copy duplicates data without specifying a row split."]
    ],
    hint: "How many elements should each device hold?",
    predict: "Which values belong on this device?",
    tryIt: "If GPU 1 has rows 1 and 2, which rows should you see when you inspect GPU 2?",
    explanation: "With row sharding, one GPU can hold rows 1 and 2 while the other holds 3 and 4. Replication would put all four rows on both GPUs. The proposed shard! consumes its input. Use shard! copy!! tensor over training_mesh to keep the original.",
    diagram: `- **GPU 1** → _first half_ → rows 1 and 2
- **GPU 2** → _second half_ → rows 3 and 4`,
    example: `| Tensor | GPU 1 | GPU 2 |
| --- | --- | --- |
| Sharded | Rows 1–2 | Rows 3–4 |
| Replicated | Rows 1–4 | Rows 1–4 |`
  },
  {
    id: "q200", legacy: "cqtkaz", level: "Advanced", topic: "platforms",
    prompt: "A GPU starts reading a tensor. The launch call returns while the GPU is still working. What must the owner of the input buffer do?",
    correct: ["Keep the buffer valid until the GPU finishes using it","Delay any write that could overwrite data the GPU is still reading"],
    marbles: {title: "Launch returns before device use ends", lanes: [["Host","Launch","Return","Wait","Reuse"],["GPU","","Read","Finish",""]]},
    alternatives: [
      ["The host frees the buffer as soon as launch returns","Launch can return while the device still reads the buffer."],
      ["The next kernel reuses the memory immediately","Reuse must wait for the last dependent operation."]
    ],
    hint: "Which event marks the last actual use of the bytes?",
    predict: "Is it safe to read the output?",
    tryIt: "What might the GPU read if the host starts filling the same buffer with tomorrow’s data halfway through the computation?",
    explanation: "A launch can return while a GPU still reads its input. Keep the buffer alive and wait for completion before overwriting it, or the GPU may read a mix of old and new values.",
    diagram: `- **Host** → _launch returns_ → GPU may be busy
- **Device** → _completion confirmed_ → safe to release if unused`
  },
  {
    id: "q201", legacy: "hwjo5l", level: "Intermediate", topic: "platforms",
    prompt: "An actor is responsible for a buffer stored on a GPU. How can it manage that buffer without putting the buffer’s bytes in its own heap?",
    correct: ["Keep a tracked handle that gives the actor authority over the GPU allocation"],
    alternatives: [
      ["Use the device pointer as an actor-relative offset","Device addresses belong to a different address space."],
      ["Let every copy of a raw pointer release the allocation","Copying an address cannot create a second cleanup right."]
    ],
    hint: "Where are the bytes and where is permission to manage them?",
    predict: "Could the device still use this memory?",
    tryIt: "If the actor retires while a device operation is still using the buffer, what would let the runtime know which allocation needs cleanup?",
    explanation: "Ownership can attach to a handle even when the storage lives on a device. Cleanup must respect outstanding device operations.",
    diagram: `- **Actor heap** → _owned handle_ → device allocation
- **Retirement** → _settle device work_ → release allocation`
  },
  {
    id: "q202", legacy: "9grcm3", level: "Advanced", topic: "platforms",
    prompt: "An ML job computes a tensor on one machine and uses it on a second machine. Which decisions help the two stages work together?",
    correct: ["Run each stage near a device that can perform its work","Coordinate the stages with messages whose types both sides understand","Specify how the tensor data will move from the first machine to the second"],
    alternatives: [
      ["Pass a process-local tensor pointer as the complete remote payload","A remote process needs access to the data behind the pointer."]
    ],
    hint: "How will the remote device get the bytes it needs?",
    predict: "What must reach the other machine?",
    tryIt: "If the second machine receives only the number of a memory address on the first machine, where will it find the tensor’s contents?",
    explanation: "Actors can coordinate work across hosts. Data movement still needs a representation and a valid destination allocation.",
    diagram: `- **Host A** → _encode or transfer_ → tensor data
- **Host B** → _placed kernel_ → next stage`
  },
  {
    id: "q203", legacy: "170qjfp", level: "Intermediate", topic: "platforms",
    prompt: "Two machines train on separate halves of one batch. Each computes local gradients. How could an Atto training job use MPI* so both machines get the combined gradients?",
    correct: ["Exchange and sum gradients across the participating processes"],
    alternatives: [
      ["Synchronize both processes at a barrier, then let each use its local gradients","A barrier makes processes wait for each other. It leaves the gradients on their original machines."],
      ["Broadcast just the first machine’s gradients to the second","Both machines would have the first contribution, but the combined result also needs the second contribution."]
    ],
    hint: "Each machine has local gradients. Which operation needs communication across machines?",
    predict: "Whose gradients are included now?",
    tryIt: "One process contributes 3 to a gradient and the other contributes 5. What would each process know if they only waited for each other to finish?",
    explanation: "Each process computes gradients for its own examples. An all-reduce operation can sum them and give every process the same total before the next update. Atto still manages local ownership and actor supervision.\n\n* MPI stands for Message Passing Interface. It provides operations for exchanging data among processes.",
    diagram: `- **Local step** → _compute gradients_ → one contribution per process
- **MPI all-reduce** → _sum contributions_ → each process receives the total`
  },
  {
    id: "q204", legacy: "ht0xv1", level: "Intermediate", topic: "platforms",
    prompt: "An Atto ML job needs 12 GiB of data on a GPU at once. The GPU has 8 GiB of free VRAM, the host has 64 GiB of free RAM and the SSD has 1 TiB free. Why might the job still fail?",
    correct: ["The job needs more local GPU memory than is available. Free RAM and SSD space cannot guarantee that allocation."],
    alternatives: [
      ["The job fits because the scheduler can add the free capacity of all three tiers together.","Free SSD space cannot satisfy a GPU allocation."],
      ["Storing the model on SSD removes the need to allocate its active data on the GPU.","The GPU still needs space for the active working set."],
      ["Splitting the input batch always solves the problem, even if the model weights alone require 12 GiB of VRAM.","Smaller batches leave the weight allocation unchanged."]
    ],
    hint: "Consider which bytes must be on the GPU simultaneously. Would a larger SSD change that limit?",
    predict: "Does the request fit in this memory?",
    tryIt: "Suppose the model weights alone occupy 10 GiB. What changes if you double the host’s RAM but leave the GPU unchanged?",
    explanation: "Each budget answers a different question. Can the data be stored, can the host prepare it, and can the GPU work on it? The peak demand in each place matters.",
    diagram: `- **Host memory** → _stage 12 GiB_ → fits in 64 GiB
- **GPU memory** → _request 12 GiB_ → exceeds 8 GiB`,
    graphic: "memory-map"
  },
  {
    id: "q205", legacy: "618r9y", level: "Advanced", topic: "platforms",
    prompt: "Why might a compiler using MLIR keep whole tensor operations visible before translating them into device instructions?",
    correct: ["Optimize tensor operations before choosing device instructions", "Reuse target-specific lowering paths"],
    alternatives: [
      ["Fix the final register allocation before tensor fusion","Fusion changes which values need registers."],
      ["Use one device instruction sequence for all accelerators","Accelerators support different instruction sets."]
    ],
    hint: "Which information disappears once an operation becomes individual instructions?",
    predict: "Which hardware details are needed?",
    tryIt: "Two consecutive operations could share a pass over a tensor. At what stage would it be easiest to spot that opportunity?",
    explanation: "At the tensor level, the compiler can see when two operations could run as one. It can then translate the optimized computation using the rules for the chosen device. This translation to a more detailed representation is called lowering.",
    diagram: `- **Tensor operations** → _graph optimization_ → revised operations
- **Lowering** → _target selection_ → device code`
  },
  {
    id: "q206", legacy: "35qfdd", level: "Easy", topic: "actors",
    prompt: "Which features together characterize Atto’s target execution and memory model?",
    correct: ["Ahead-of-time guest compilation", "A private heap for each actor and separate logical invocation stacks* for its active receive calls", "Static ownership with compiler-managed cleanup"],
    alternatives: [
      ["A mandatory tracing collector for guest allocations","The guest model aims to reclaim memory using static lifetimes."]
    ],
    hint: "When does the app become executable, where does each request keep its data and how is unused memory reclaimed?",
    predict: "What can be shared across requests?",
    tryIt: "A cart has two active requests with different request IDs. Which data should still be there once both requests finish?",
    explanation: "Atto aims to compile application code before launch and use ownership rules to plan cleanup. A Cart actor keeps its items in its private heap between messages. If it handles two requests at once, each call keeps its own request ID and its own place in the code." + invocationNote,
    diagram: `- **Guest source** → _AOT build_ → compiled code
- **Cart heap** → _stores items_ → state persists between messages
- **Two active receive calls** → _keep separate stacks_ → each retains its own request ID`
  },
  {
    id: "q207", legacy: "bj6uze", level: "Easy", topic: "recovery",
    prompt: "The Checkout actor asks the Atto runtime to start a new Payment actor. The application requires an explicitly assigned supervisor, but no supervisor has been assigned to Payment. How should the runtime respond?",
    correct: ["Reject the request before Payment starts because it has no authorized supervisor"],
    alternatives: [
      ["Automatically make Checkout the supervisor because it requested Payment","Asking for a spawn grants no automatic supervision rights."],
      ["Start Payment and wait until its first failure to assign a supervisor","The runtime needs an owner before the first failure can occur."]
    ],
    hint: "If Payment fails on its very first instruction, who would be responsible for deciding whether to restart it?",
    predict: "Who can register a child?",
    tryIt: "Checkout can request a new actor, but is it also allowed to make restart decisions for every actor it requests?",
    explanation: "Checkout requests the new actor. The Atto runtime checks that Payment has exactly one authorized supervisor before it can start. Asking to start Payment does not automatically make Checkout its supervisor. Once a supervisor is assigned, Checkout can try again.",
    diagram: `- **Checkout** → _asks the runtime to start Payment_ → runtime checks supervision
- **No supervisor** → _runtime rejects the request_ → Payment never starts
- **Authorized supervisor** → _runtime records the assignment_ → supervision check passes`
  },
  {
    id: "q208", legacy: "1ghv552", level: "Easy", topic: "recovery",
    prompt: "Suppose Atto creates a supervision tree only on first use. A new tenant starts with no actors or supervisors. The application then asks to register Orders as its first top-level supervisor. Who creates the tenant’s root supervisor, and when?",
    correct: ["The Atto runtime creates the root when it handles the request to register Orders, before attaching Orders to the root"],
    alternatives: [
      ["The runtime creates the root as soon as the tenant starts, even if the tenant never uses supervision","A tenant may never request a supervision tree."],
      ["Orders creates its own parent after it starts supervising actors","Orders needs an owner before it can start."],
      ["The runtime waits until an actor fails for the first time","The parent must already exist to handle that failure."]
    ],
    hint: "Orders needs a parent as soon as it joins the supervision tree. Which event first creates that need?",
    predict: "Is a supervisor already present?",
    tryIt: "Compare a tenant that never registers a supervisor with one that registers both Orders and Billing. When does each first need a common parent?",
    explanation: "Lazy creation means the runtime waits until it needs the root. Here, the first request to register a top-level supervisor triggers creation. The runtime creates one parentless root, attaches Orders beneath it, and reuses that root for later top-level supervisors in the same domain.",
    diagram: `- **Tenant starts** → _no supervision requests yet_ → no root created
- **Register Orders** → _runtime creates the root_ → Orders becomes its child
- **Register Billing** → _runtime reuses the root_ → Billing joins Orders under the same root`
  },
  {
    id: "q209", legacy: "f1pkcd", level: "Easy", topic: "recovery",
    prompt: "Checkout asks Orders to start Payment. Orders is assigned to supervise Payment, and a dashboard monitors it. If Payment crashes, who decides whether to restart it?",
    correct: ["Orders, the assigned supervisor"],
    alternatives: [
      ["Checkout, because it requested Payment","Requesting an actor and accepting responsibility for its failures are separate decisions."],
      ["The dashboard, because it monitors Payment","A monitor receives failure notifications without gaining the authority to restart the actor."]
    ],
    hint: "Which role carries responsibility for failures?",
    predict: "Who receives a failure report?",
    tryIt: "If the dashboard disconnects and another dashboard takes its place, should that change the restart policy?",
    explanation: "Starting an actor and accepting responsibility for its failures are separate operations. The authorized assignment names Orders.",
    diagram: `- **Checkout** → _requests spawn_ → Payment
- **Orders** → _owns supervision_ → Payment`,
    graphic: "spawn-map"
  },
  {
    id: "q210", legacy: "weau9m", level: "Intermediate", topic: "recovery",
    prompt: "Atto requires an explicit supervisor for a new worker actor. How can a spawn request specify who is responsible if that worker actor fails?",
    correct: ["Name a supervisor that is authorized to manage the worker actor","Use a supervision scope that explicitly provides an authorized supervisor"],
    alternatives: [
      ["Rely on an unstated caller default","The runtime needs a declared supervision relationship."],
      ["Infer ownership from the destination mailbox","A mailbox identifies a recipient without naming its parent."]
    ],
    hint: "Where can a reviewer see the intended owner?",
    predict: "How is the parent identified?",
    tryIt: "Two different actors start worker actors within the same supervision scope. What would a reviewer check to find each worker actor’s parent?",
    explanation: "The runtime needs an owner to notify if the child fails. Name the supervisor or use a scope that explicitly supplies one. The actor making the request need not own the child.",
    diagram: `- **Named supervisor** → _validate authority_ → owner selected
- **Explicit scope** → _resolve supervisor_ → owner selected`
  },
  {
    id: "q211", legacy: "ug09cb", level: "Intermediate", topic: "recovery",
    prompt: "Cart changes routing groups and gains a second monitor. Its supervisor stays the same. Which role still controls Cart’s restart policy?",
    correct: ["The designated supervisor"],
    alternatives: [
      ["The monitor","Monitoring supplies notifications without restart authority."],
      ["The routing group","Routing membership controls delivery."]
    ],
    hint: "Consider what each role can do when Cart stops responding.",
    predict: "Who can order a restart?",
    tryIt: "If three monitors hear about the same crash, should three different actors be able to restart Cart?",
    explanation: "A monitor can learn about a failure and a routing group can direct messages. Cart’s assigned supervisor remains responsible for restart decisions even when the set of monitors or routes changes.",
    diagram: `- **Monitor** → _observe failure_ → notification
- **Owner** → _apply policy_ → restart decision`
  },
  {
    id: "q212", legacy: "5fe7w2", level: "Advanced", topic: "recovery",
    prompt: "A supervisor moves to a new machine or is replaced while its children keep running. Which steps ensure that only the current supervisor can issue restart commands?",
    correct: ["Keep the authorized supervisor or explicitly approve a compatible successor","Reject commands that refer to an expired instance of the supervisor"],
    alternatives: [
      ["Let the destination’s nearest actor adopt the child implicitly","Proximity gives no authority to adopt another actor."],
      ["Leave both old and new generations authorized","Two valid generations could both issue conflicting commands."]
    ],
    hint: "Consider a command that was sent before the switch but arrives afterward.",
    predict: "Which generation may act?",
    tryIt: "The replacement tells Cart to keep running. A delayed stop command then arrives from the old supervisor. How could the receiver tell which command still applies?",
    explanation: "A change of placement or code does not itself grant supervision rights. The handoff must preserve one valid authority.",
    diagram: `- **Current owner** → _validate transition_ → authorized successor state
- **Old generation** → _fence references_ → stale commands rejected`
  },
  {
    id: "q213", legacy: "mwy60q", level: "Easy", topic: "platforms",
    prompt: "What can Atto learn or gain from supporting the JVM and .NET as compilation targets?",
    correct: ["Access to established library ecosystems", "Feedback from developers using managed runtimes", "Evidence about how Atto contracts map to different runtimes"],
    alternatives: [
      ["Qualification of the native backends based on managed test results","A managed run exercises a different code generator."]
    ],
    hint: "What can developers try on these runtimes, and how far does a successful test apply?",
    predict: "Which libraries are available here?",
    tryIt: "If an existing Java application calls an Atto component successfully, what has the team learned about that integration?",
    explanation: "Developers can try familiar libraries and report which Atto features work as expected. Tests on a managed runtime can reveal integration problems specific to that target. A native backend needs its own tests.",
    diagram: `- **JVM target** → _library adapters_ → Java ecosystem
- **.NET target** → _library adapters_ → .NET ecosystem`
  },
  {
    id: "q214", legacy: "1xx17u5", level: "Easy", topic: "platforms",
    prompt: "A team wants to call existing libraries from Atto without a separate native bridge. Which library formats match the indicated target?",
    correct: ["Kotlin/JVM and Scala/JVM libraries for the JVM", "C# and F# assemblies for .NET"],
    alternatives: [
      ["Kotlin/Native binaries as JVM bytecode","Kotlin/Native emits native code rather than JVM class files."],
      ["Native C++ object files as .NET assemblies","A native object file needs a bridge to the managed runtime."]
    ],
    hint: "Which runtime normally loads each community’s libraries?",
    predict: "Where do these dependencies run?",
    tryIt: "Two libraries are both written in Kotlin, but only one was built for the JVM. Which detail should guide your choice?",
    explanation: "Kotlin/JVM and Scala/JVM produce JVM classes. C# and F# produce .NET assemblies. Each backend can target its own runtime’s library conventions. Native-only libraries need a separate bridge.",
    diagram: `- **JVM** → _managed libraries_ → Java, Kotlin, Scala
- **.NET** → _managed libraries_ → C#, F#`
  },
  {
    id: "q215", legacy: "1dkslz1", level: "Intermediate", topic: "platforms",
    prompt: "An Atto actor calls a Java library through a proposed JVM bridge. The library replies asynchronously. Which tests would exercise the bridge beyond a successful direct call?",
    correct: ["Delay the reply and verify that the right Atto task resumes", "Make the library fail and check how the caller receives the error", "Cancel the request and check that retained references are released safely"],
    marbles: {title: "Cancellation wins this race", lanes: [["Atto task","Call","Cancel","Done",""],["Java","Start","Running","","Reply"],["Bridge","Track","Cancel","","Release"]]},
    alternatives: [
      ["Run the same immediate success case repeatedly and use that to certify that delayed callbacks are handled correctly","Even repeated calls that finish immediately do not exercise a callback arriving after the caller has paused or been cancelled."]
    ],
    hint: "What can happen after the Java method returns but before the waiting Atto task resumes?",
    predict: "Does the request still exist?",
    tryIt: "Two tasks call the same Java method. The second reply arrives first. What would you check about each task’s result?",
    explanation: "A direct call can succeed even if the bridge loses delayed replies or retains cancelled requests forever. Test each outcome with the actual backend and library version. A late callback must respect cancellation and release its resources without completing the request twice.",
    diagram: `- **Delayed reply** → _match pending task_ → resume the caller
- **Cancelled task** → _handle late reply_ → release retained resources`
  },
  {
    id: "q216", legacy: "3z5wwc", level: "Intermediate", topic: "platforms",
    prompt: "The host service stays alive when a Cart actor restarts. Why test a managed library both from Cart and directly from that service?",
    correct: ["Check what happens to Cart’s state and outstanding calls when it restarts","Check how the library initializes and cleans up resources in the host service","Compare what happens to delayed callbacks in each setting"],
    alternatives: [
      ["Use one successful host call to certify all actor callback paths","A direct call misses callbacks that resume later or fail."]
    ],
    hint: "Which constraints change when an actor owns the call?",
    predict: "What lifetime should a reply match?",
    tryIt: "A library keeps a reference until its next callback. What happens if Cart has already been replaced when the callback arrives?",
    explanation: "A library that works in the host may retain references or invoke callbacks after an actor retires. Both contexts need coverage.",
    diagram: `- **Host call** → _service lifetime_ → host cleanup
- **Actor call** → _generation lifetime_ → actor cleanup`
  },
  {
    id: "q217", version: 2, legacy: "1jieulp", level: "Intermediate", topic: "platforms",
    prompt: "An Atto process must run without a tracing garbage collector. A Java library needs one. Under the proposed external service model, how can the app use this library?",
    correct: ["Run the library in a separate service and exchange typed requests and replies with it"],
    alternatives: [
      ["Have the Java collector reclaim both the library’s objects and the Atto actor’s private memory","Guest values still follow Atto’s own lifetime rules."],
      ["Return a raw reference to the Java object so the Atto process can read its fields","An address in another process is not a usable local reference. Return the data the caller needs."]
    ],
    hint: "Which runtime owns the objects on each side of the library call?",
    scenarios: ["An image in Java","A width returned to Atto"],
    predict: ["Which runtime owns the pixels?","Does this result depend on the image’s address?"],
    tryIt: "The library moves a Java object while reclaiming memory. Would an Atto caller need a new address if it had received only a numeric result?",
    explanation: "The Java service owns its objects and runs its own collector. It can return a result such as an image width in pixels. The Atto process owns that number and has no pointer into the Java heap. Only the Atto side runs without a tracing collector.",
    diagram: `- **Java service** → _measure the image_ → return a width of 640
- **Atto actor** → _store 640 locally_ → Java can reclaim the image independently`
  },
  {
    id: "q218", legacy: "1vh65tw", level: "Advanced", topic: "platforms",
    prompt: "Two actors want to use a single Java object that both could modify. What must the bridge between Atto and Java establish first?",
    correct: ["Who owns and releases the object", "Whether concurrent access is safe", "Which actors have authority to use it"],
    alternatives: [
      ["Whether both actors happen to run on the same worker thread during the first call","Future calls may run on different threads."]
    ],
    hint: "Who can write, and who can release the object during a call?",
    predict: "Can the object be released yet?",
    tryIt: "One actor requests cleanup while the other is still updating the object. What would keep that update safe?",
    explanation: "A foreign handle can bypass local alias checks. The bridge must enforce access, synchronization and lifetime constraints.",
    diagram: `- **Shared object** → _check aliases_ → coordinate access
- **Outstanding calls** → _track lifetime_ → defer release`
  },
  {
    id: "q219", legacy: "1kixqwf", level: "Advanced", topic: "platforms",
    prompt: "A library call blocks its thread and later calls back into Atto. Which precautions help the actor runtime handle both events safely?",
    correct: ["Declare that the call can block","Run it in a bounded host pool for blocking work, away from the reactor","Check that the callback still belongs to the current instance of the actor"],
    alternatives: [
      ["Resume the original actor directly from any foreign thread","The callback must rejoin Atto’s scheduler before touching actor state."]
    ],
    hint: "Consider both the initial wait and the eventual return path.",
    predict: "What might change during the call?",
    tryIt: "The first Cart instance makes a request. A new Cart instance starts before the reply arrives. Who was the reply meant for?",
    explanation: "A blocking call keeps its thread busy, so the scheduler needs to know which calls may block. The delayed reply must also go through the scheduler, which can check whether the actor that requested it is still alive or has been replaced.",
    diagram: `- **Blocking call** → _use a host worker thread for blocking calls_ → scheduler stays available
- **Callback** → _validate generation_ → admit or reject`
  },
  {
    id: "q220", legacy: "5wmj63", level: "Advanced", topic: "platforms",
    prompt: "A JVM integration test passes for one library version and one profile. What does that result support?",
    correct: ["The exercised behavior for that JVM configuration"],
    alternatives: [
      ["The same library under an untested runtime version","A version change can alter library behavior."],
      ["Every profile of that JVM backend","Other profiles may use different bindings."],
      ["Equivalent behavior on the native backend","The native target follows a different implementation path."]
    ],
    hint: "Which variables did the test actually cover?",
    predict: "Which executions does this result cover?",
    tryIt: "A new release changes how the library delivers callbacks. Which part of yesterday’s test report tells you whether that change was exercised?",
    explanation: "A result is bounded by its backend, library version, profile and tested contract. Broader claims need corresponding runs.",
    diagram: `- **JVM case** → _observed pass_ → scoped evidence
- **Other profiles** → _separate tests_ → evidence still needed`
  },

  {
    id: "q221", legacy: "9ahcxv", level: "Intermediate", topic: "platforms",
    prompt: "You port a JVM service to a standalone WebAssembly host. Which checks establish whether the port can run?",
    correct: ["Check that the WebAssembly target supports each language feature the service uses","Check that the host supplies the library functions the module imports","Start the module on that host and run a request that exercises those imports"],
    alternatives: [
      ["The service still runs on the original JVM","The original JVM cannot supply missing WebAssembly imports."]
    ],
    hint: "Which assumptions depend on the runtime that loads the program?",
    predict: "How is this library made available?",
    tryIt: "The service compiles successfully, but its first request calls a Java library. Where will the running module find that function?",
    explanation: "Shared source can target different instruction formats. A Java library call can work on the JVM and still lack a binding in the WebAssembly host.",
    diagram: `- **JVM build** → _resolve Java library_ → JVM binding
- **WebAssembly build** → _check host imports_ → binding required`,
    example: `| Compiler | Target example | Check separately |
| --- | --- | --- |
| atto-source.java | JVM | Java library |
| atto-source.net | .NET | CIL or Native AOT |
| atto-source.rs | Wasm | Host imports |`
  },

  {
    id: "q222", legacy: "u2zgfm", level: "Intermediate", topic: "scheduling",
    prompt: "An Atto app has one guest worker thread. A handler pauses while waiting for a network reply. What work can continue before that handler resumes?",
    correct: ["The host’s network reactor can detect that a socket is ready","The runtime’s Mailman can put an incoming message in another actor’s mailbox","The guest worker thread can run a different handler that is ready"],
    alternatives: [
      ["Two guest handlers can execute simultaneously on that worker thread","A single thread can alternate handlers but runs only one at a time."]
    ],
    hint: "Which work needs a guest worker thread and which runs in host services?",
    predict: "Which part can detect completion?",
    tryIt: "A message for another actor arrives before the reply. Does its handler need to run at the same instant as the waiting handler to make progress?",
    explanation: "The suspended handler frees its worker thread. When the socket becomes ready, the reactor can wake the handler so the scheduler can run it again. Two guest handlers still need two threads to execute in parallel.",
    diagram: `- **Guest worker thread** → _handler A pauses_ → run eligible B
- **Host reactor** → _reply arrives_ → signal readiness`,
    example: `| Work | One guest worker thread | Multiple guest worker threads |
| --- | --- | --- |
| NIO reactor | Socket I/O | Socket I/O |
| Mailmen | Mailbox I/O | Mailbox I/O |
| Guest code | A pauses, B runs | A and B can run together |`
  },

  {
    id: "q223", legacy: "k9q3pa", level: "Intermediate", topic: "memory",
    prompt: "You call choose(alice, bob) with borrowed objects. Its rebind parameter p initially refers to Alice. After the statement set p <- bob; what has changed?",
    correct: ["The local name p now refers to Bob"],
    alternatives: [
      ["The caller’s alice now refers to Bob","Rebinding the parameter changes only the local name."],
      ["Bob’s fields replace Alice’s fields","Rebinding leaves the original object’s contents intact."]
    ],
    hint: "Track the caller’s name and the callee’s parameter separately.",
    predict: "Which object does the caller see?",
    tryIt: "Suppose Alice’s value is 4 and Bob’s is 9. After the assignment, what would you predict for p.value inside choose and alice.value back in the caller?",
    explanation: "Inside choose, p now refers to Bob. The caller’s alice still refers to Alice. Neither object’s fields have changed, and the caller keeps ownership of both objects.",
    diagram: `- **Caller** → _after return_ → alice still names Alice
- **Callee** → _after reassignment_ → p names Bob`,
    example: `| Name | Before set | After set |
| --- | --- | --- |
| Caller’s alice | Alice | Alice |
| Local p | Alice | Bob |
| Caller’s bob | Bob | Bob |`
  },

  {
    id: "q224", legacy: "1rmfzum", level: "Intermediate", topic: "correctness",
    prompt: "Which examples use the double colon (::) correctly in Atto?",
    correct: ["Cart::new() asks the compiler to construct a Cart","In fnc square(int x) -> int :: the final double colon opens the function body"],
    alternatives: [
      ["Point::diagonal(2) calls an ordinary static method defined on Point","Use a dot for an ordinary static member, as in Point.diagonal(2)."],
      ["shop::pricing::total(cart) calls a function in a nested namespace","Atto uses dots between namespace segments, as in shop.pricing.total(cart)."]
    ],
    hint: "Compare the symbol after a type name with the one after a return type.",
    predict: "Where does the symbol appear?",
    tryIt: "A teammate copies a Rust path into an Atto program. How could you tell whether each double colon introduces construction, a function body or a name inside a namespace?",
    explanation: "A type can expose compiler-provided construction methods. After a function signature the same punctuation opens the body. Ordinary static members and nested names use dots.",
    diagram: `- **Cart** → _::new()_ → construct an instance
- **Function signature** → _trailing ::_ → begin body`,
    example: `| Context | Atto | Meaning |
| --- | --- | --- |
| Class | ::new | Construct |
| Struct | ::make | Construct |
| After result type | :: | Body starts |
| Static member | . | Select |
| Nested name | . | Select |`
  },
  {
    id: "q225", legacy: "ntt7si", level: "Intermediate", topic: "correctness",
    prompt: "In Cart::new() and Point::make(2, 3), what does Atto mean by a virtual construction method?",
    correct: ["The compiler recognizes the operation on the type and applies its construction rules. It can use the same code as ordinary construction."],
    alternatives: [
      ["The compiler must generate a separately callable fnc or mtd for every virtual call.","Construction syntax can lower directly to initialization."],
      ["The runtime picks an override from an existing object’s virtual method table.","There is no existing instance to dispatch on."],
      ["The programmer must declare a static method named new or make before using this syntax.","The compiler recognizes the construction form directly."]
    ],
    hint: "Consider what exists at the moment Cart::new() is called.",
    predict: "What kind of value is constructed?",
    tryIt: "If you replace Cart::new() with new Cart(), what initialization work would you expect the compiler to check in both cases?",
    explanation: "For these calls, think of syntactic sugar. Cart::new() means new Cart(). Point::make(2, 3) means make Point(2, 3). The compiler checks the chosen constructor and its arguments. Your constructor still supplies the initialization logic.\n\nThere is no instance yet to dispatch on. The compiler may emit a helper or inline the work. The syntax alone promises no extra function, method or virtual table entry.",
    diagram: `- **Cart::new()** → _check class constructor_ → new Cart()
- **Point::make(2, 3)** → _check struct construction_ → make Point(2, 3)`,
    example: `| Type | Virtual call | Equivalent |
| --- | --- | --- |
| Class | C::new() | new C() |
| Struct | S::make(x) | make S(x) |`
  },
  {
    id: "q226", legacy: "zf151w", level: "Easy", topic: "languages",
    prompt: "A function finishes using a temporary list. How does Atto’s memory-management goal differ from tracing garbage collection in Java or .NET?",
    correct: ["A tracing collector follows references at runtime. Atto aims to use ownership and checked borrows to plan when storage can be reclaimed."],
    alternatives: [
      ["A tracing collector frees every list as soon as the function that created it returns.","A returned list may still belong to the caller."],
      ["Borrow checking periodically scans the heap for objects that no code can reach.","Borrow checks analyze access before execution."],
      ["Atto requires the programmer to free every borrowed list by hand.","Borrowing leaves cleanup responsibility with the owner."]
    ],
    hint: "What changes if the function returns the list to its caller?",
    predict: "How is the last use established?",
    tryIt: "Suppose a helper creates two temporary lists, returns one and keeps no reference to the other. When does each list stop being useful?",
    explanation: "A tracing collector starts from live references, such as local variables, and follows them to find reachable objects. Unreachable storage can be reclaimed during collection.\n\nIn Atto’s design, the compiler checks who owns the list and whether anyone still borrows it. If the function owns it and no borrow survives, generated cleanup can release it at the end of its lifetime. If the function returns ownership, the caller keeps it alive. The borrow checker verifies safety. Generated code and the runtime reclaim memory.",
    diagram: `- **Tracing collector** → _follow live references_ → find unreachable objects
- **Atto compiler** → _check lifetimes_ → plan cleanup`,
    example: `| Approach | Key question | When? |
| --- | --- | --- |
| Tracing GC | Reachable? | Collection |
| Borrow check | Safe to release? | Compilation |
| Cleanup | Lifetime over? | Execution |`
  },
  {
    id: "q227", legacy: "axcn92", level: "Intermediate", topic: "platforms",
    prompt: "A team wants to reuse Atto app logic on Android, iOS and desktop computers. Which statements fit Atto’s native compiler plans?",
    correct: [
      "The Android and iOS plans use atto-source.llvm to compile Atto code ahead of time for each target.",
      "The desktop design includes LLVM, .NET Native AOT and GraalVM Native Image paths.",
      "atto-source.cranelift is a native compiler candidate. Each target still needs compatible linking, runtime integration and tests.",
      "Forge and the native Rust backend are independent options to evaluate. Neither is a required step in the LLVM build."
    ],
    alternatives: [
      ["Android and iOS can use the same ARM64 binary because both phones use the same CPU architecture.","Each OS has its own binary format and platform interfaces."],
      ["Using Kotlin or Swift for the platform UI requires translating every Atto actor into that language.","A platform adapter can call shared Atto code."]
    ],
    hint: "Separate the choice of compiler from the work needed to ship the app on a specific device.",
    predict: "Where does this operation run?",
    tryIt: "Two phones have ARM64 processors, but one runs Android and one runs iOS. What else might a build need to know before either phone can launch it?",
    explanation: "A compiler builds the app logic. A platform host connects it to the screen, input and app lifecycle. Like a Flutter release build, the Atto design can bundle native code with a platform-specific app.",
    diagram: `- **Atto compiler** → _target a platform_ → native app logic
- **Platform host** → _connect system APIs_ → user interface and lifecycle`,
    graphic: "native-app-map"
  },
  {
    id: "q228", legacy: "zyr33u", level: "Easy", topic: "building",
    prompt: "You edit an Atto source file and want its type and borrow checks before building or launching. Which command should you run?",
    correct: ["atto check program.atto"],
    alternatives: [
      ["atto run program.atto","run also launches the compiled program."],
      ["atto format program.atto","format changes layout without checking ownership."],
      ["atto test program.atto","test asks the driver to execute tests."]
    ],
    hint: "You want diagnostics while leaving the file unchanged and the app stopped.",
    predict: "Which files can this command change?",
    tryIt: "Imagine the app sends a real email when it starts. Which command would you be comfortable using before the app is ready to run?",
    explanation: "atto check program.atto runs the compiler’s own fast type and borrow checks on the normal compilation path. It does not launch the program. atto run executes the app, atto format rewrites source, and atto test runs a test harness.",
    diagram: `- **Edited source** → _run compiler checks_ → atto check
- **Run or rewrite** → _separate command_ → launch or format`,
    example: `| Goal | Command |
| --- | --- |
| Check source | atto check |
| Build artifact | atto build |
| Run app | atto run |
| Format source | atto format |`
  },
  {
    id: "q229", legacy: "uuhf0r", level: "Easy", topic: "building",
    lab: ["Change one operand and run again to compile a new guest program.", program("val n = 6 * 7;\n  stdio.println(n);")],
    prompt: "You click Run in Atto Play. For a supported program, where do compilation and execution happen, and what limits access to browser services?",
    correct: ["A Rust compiler built for WebAssembly runs in the browser and produces a separate guest Wasm module.","A disposable browser worker thread runs the guest module away from the page’s main thread.","The guest must have explicit permission to use network or storage services exposed by the browser host."],
    alternatives: [
      ["A server machine compiles the source with LLVM before sending the result to the browser.","That puts compilation on the server outside the browser."]
    ],
    hint: "Follow the source text to the compiler, then follow the compiler’s output to the runner.",
    predict: "What can this stage access?",
    tryIt: "If the compiler accepts a program that requests storage, what else has to happen before the program can save a file?",
    explanation: "Atto Play ships a Rust compiler compiled to WebAssembly. It runs inside a browser worker thread and emits a separate guest Wasm module that runs in another disposable worker thread. No server compiles the source, and browser services remain mediated capabilities. A successful compile alone does not prove guest behavior.",
    diagram: `- **Source text** → _compiler worker thread_ → guest Wasm module
- **Guest Wasm module** → _runner worker thread_ → observed result
- **Browser API** → _capability check_ → allowed or denied`,
    example: `| Layer | Role |
| --- | --- |
| Compiler worker thread | Runs Rust compiler as Wasm |
| Runner worker thread | Executes emitted guest module |
| Browser capability | Mediates fetch or storage |`
  },
  {
    id: "q230", legacy: "19aqb42", level: "Easy", topic: "correctness",
    prompt: "A configuration file can omit a numeric limit, set it to zero or contain invalid text. How should Atto’s proposed Option<int> and Result<Config, Error> represent these cases?",
    correct: ["Option represents absence where absence is allowed.", "Result carries a recoverable failure and its error value.", "A valid limit of zero is a present value, distinct from a missing key."],
    alternatives: [
      ["Use the same absent value for a missing limit and an invalid limit so both fall back to the default.","Falling back silently would hide a typo in a value the user explicitly set."]
    ],
    hint: "Compare three inputs for an optional numeric limit — no key, the number zero and the text “many”.",
    predict: "Does a usable value exist?",
    tryIt: "A user types a letter O instead of the number 0. Should the app disable the feature, apply the default, or tell the user the setting is invalid?",
    explanation: "A missing key lets the caller choose a default. An explicit zero is a real value and may disable the feature. A malformed value such as “many” should produce a recoverable error through Result so the caller can explain what to fix.",
    diagram: `- **Missing key** → _use Option_ → no value
- **Explicit zero** → _use Option_ → present value 0
- **Invalid text** → _return a Result error_ → explain the bad input`,
    example: `| Situation | Intended result |
| --- | --- |
| Optional limit missing | Absence |
| Configuration invalid | Recoverable error |
| Explicit zero | Present value 0 |`
  },
  {
    id: "q231", legacy: "y6wc68", level: "Easy", topic: "building",
    prompt: "A team considers targeting the proposed AttoAssembly project. Which statements describe that project?",
    correct: ["It is a portable, versioned low-level binary instruction format with explicit ownership and capability contracts.", "It requires ahead-of-time compiled execution and keeps standard WebAssembly as an independent target.", "It is an optional, experimental target rather than a mandatory shared IR or a production guarantee."],
    alternatives: [
      ["It runs modules in an interpreter with tracing garbage collection for actor heaps.","The target runs precompiled code with ownership-based cleanup."]
    ],
    hint: "Consider the format, how a module starts running and what happens to existing WebAssembly builds.",
    predict: "What does the next stage consume?",
    tryIt: "If a project already ships standard Wasm, what would you need to check before deciding whether it can keep its current build?",
    explanation: "AttoAssembly is a proposed portable low-level format for the Atto and OresVM ecosystem. Its objectives require AOT execution, prohibit interpreters, disallow tracing GC, and keep standard WebAssembly independently supported. It is an optional target, not a mandatory shared IR, and the project claims no production readiness or security guarantee.",
    diagram: `- **Atto source** → _optional target_ → AttoAssembly module
- **AttoAssembly module** → _AOT compiler_ → native binary
- **Standard Wasm** → _separate target_ → independent support`,
    example: `| Property | AttoAssembly proposal |
| --- | --- |
| Execution | Ahead-of-time compiled |
| GC | No tracing GC |
| Role | Optional target |`
  },
  {
    id: "q232", legacy: "1qzsvmg", level: "Intermediate", topic: "building",
    prompt: "A backend change shows green CI. The host’s unit tests passed, but the jobs meant to run compiled guest programs executed no steps. Which statements accurately describe the evidence?",
    correct: ["The host tests passed, but the behavior of compiled guest programs is still unverified.","Record the empty jobs as unexecuted when summarizing coverage.","To verify this change, run guest cases that should succeed and cases that should be rejected or fail on the exact revision under review."],
    alternatives: [
      ["The host tests cover enough of the compiler to treat the skipped guest runs as passing.","The compiler can pass its own unit tests and still produce a guest program that fails when run."]
    ],
    hint: "Distinguish host tests, compiler acceptance and executed guest runs.",
    predict: "What evidence would this produce?",
    tryIt: "If someone asks what the compiled program printed, which line in the test record could answer that question?",
    explanation: "A host test exercises the tool itself. A guest test checks what happens to a program built with that tool. For a backend claim, record the source revision, target and toolchain, then verify the expected result for both successful and failing cases. A job that never started supplies no such result.",
    diagram: `- **Host unit test** → _host binary only_ → host evidence
- **Zero-step CI job** → _no steps executed_ → not executed
- **Backend claim** → _compiled guest fixtures_ → exact-head evidence`,
    example: `| Evidence | What it can establish |
| --- | --- |
| Host unit test | Host code behavior |
| Empty CI step list | Not executed |
| Compiled guest test | Scoped backend behavior |`
  },
  {
    id: "q233", legacy: "nmqpdt", level: "Intermediate", topic: "scheduling",
    prompt: "A request starts two child tasks and must cancel the other if one fails. One task fails while the other waits for a network reply. What must the request scope do before it finishes?",
    correct: ["Stop accepting new children and signal the waiting task to cancel.","Wait for the child tasks to finish or cancel and for their required cleanup to complete.","Keep the original failure and record what happened to the cancelled task."],
    marbles: {title: "Wait for cleanup before leaving the scope", lanes: [["Scope","Start","Cancel","Wait","Report"],["Task A","Run","Fail","",""],["Task B","Wait","Stop","Clean up",""]]},
    alternatives: [
      ["Return the first failure immediately and let the sibling continue in the background.","The sibling could keep changing state after its scope returns."]
    ],
    hint: "What does the scope own while one child fails and the other is still waiting?",
    predict: "Which work still needs to finish?",
    tryIt: "The network reply arrives just after the cancellation signal. Who still owns the connection until the task finishes cleaning up?",
    explanation: "Sending a cancellation request begins the shutdown process. The waiting task may still need to close a connection or release a resource. The parent waits for that work to settle so it can report the first failure and the outcome of the other task together.",
    diagram: `- **Scope failure** → _stop admitting work_ → cancel children
- **Owned children** → _join and clean up_ → terminal state
- **Scope exit** → _after settlement_ → report outcomes`,
    example: `| Stage | Required outcome |
| --- | --- |
| Failure | Original error preserved |
| Cancellation | Propagated to children |
| Scope exit | Cleanup settled |`
  },
  {
    id: "q234", legacy: "5zynf4", level: "Intermediate", topic: "scheduling",
    prompt: "Three mailboxes in an order pipeline each hold at most 100 messages. What else must the pipeline track or define to limit memory use and handle overload?",
    correct: ["Track the total bytes in message payloads as well as the number of messages.","Include reserved slots, requests being processed, waiting senders and retries in the limits.","Tell a sender when a message is rejected and who still owns its data."],
    alternatives: [
      ["The per-mailbox count limits alone guarantee bounded total memory across the pipeline.","The same message count can hold very different byte totals."]
    ],
    hint: "What consumes memory or keeps work alive besides the messages currently queued?",
    predict: "When is space available again?",
    tryIt: "A consumer removes a large invoice from a full queue and spends a minute processing it. Has the memory holding that invoice been released yet?",
    explanation: "A hundred short order IDs and a hundred full invoices can occupy very different amounts of memory. A request can also hold memory after it leaves a mailbox. Track both message count and bytes until work finishes, and make sure the sender knows what to do with rejected data.",
    diagram: `- **Producer** → _reserve count and bytes_ → admission decision
- **Accepted message** → _charge until settlement_ → bounded in-flight work
- **Rejected send** → _return outcome_ → define payload owner`,
    example: `| Pressure point | Must be bounded or explicit |
| --- | --- |
| Queue | Message count and bytes |
| In-flight work | Reservations and service |
| Rejection | Outcome and ownership |`
  },
  {
    id: "q235", legacy: "wzjrns", level: "Intermediate", topic: "platforms",
    prompt: "An order takes two seconds to cross three actors, but each handler runs for only a few milliseconds. What should the trace record to help locate the delay?",
    correct: ["How long each message waited in a mailbox, how long its handler ran and how long it waited for other work.","Which messages and tasks belong to the order and which earlier event triggered each one.","The actor’s logical identity and the particular lifetime of that actor, so a restart is visible."],
    marbles: {title: "A 50 ms request with only 2 ms of execution", lanes: [["Mailbox","28 ms","","",""],["Handler","","1 ms","","1 ms"],["Database","","","20 ms",""]]},
    alternatives: [
      ["Record only process-wide CPU use and the sum of handler times.","A busy mailbox can make an order wait even when the process uses little CPU."]
    ],
    hint: "Think about the gaps between one handler sending a message and the next handler starting.",
    predict: "What interval should be measured?",
    tryIt: "If Cart sends a message at 10:00:00 and Payment starts handling it at 10:00:01, where should you look for the missing second?",
    explanation: "A handler can run in 5 milliseconds even if its message sat in a queue for a second. Trace each send, arrival, dispatch, pause and completion. Link those events to the same order and mark when an actor restarts so time spent in different instances stays distinguishable.",
    diagram: `- **Message offered** → _mailbox wait_ → queue residence
- **Handler dispatched** → _execution measured_ → service time
- **Restart** → _new generation_ → distinct trace identity`,
    example: `| Observation | Distinguishes |
| --- | --- |
| Admission and dispatch | Queue wait from execution |
| Correlation and causation | One operation across actors |
| Generation | A replacement actor |`
  },
  {
    id: "q236", legacy: "1ewfg53", level: "Intermediate", topic: "recovery",
    prompt: "An order actor saves OrderPlaced as event 42. The order list that customers search has only processed events through 41. Under Atto’s proposed event design, how should the service handle a query now?",
    correct: ["Show which event the order list has reached so the caller can see that it may be stale.","If the caller needs current data, report that the list is behind or use an authorized source that is up to date.","Keep the event log as the source of truth and make it safe to apply the same event to the list again."],
    marbles: {title: "A query sees a lagging projection", lanes: [["Event log","41","42","42","42"],["Read model","41","41","41","42"],["Query","","","Stale","Current"]]},
    alternatives: [
      ["Report the read model as current because the write already committed successfully.","The projection can still be processing the committed event."]
    ],
    hint: "Which record tells you an order was placed, and which tells you what a customer can see right now?",
    predict: "Which changes are visible here?",
    tryIt: "A buyer has a confirmation receipt, but the new order is missing from their history. Would placing the order again be a safe way to refresh the list?",
    explanation: "The order is saved when event 42 commits. A separate process updates the searchable order list, also called a projection. Until that process applies event 42, the list may omit the order. Reporting its last applied event makes the lag visible. Replaying event 42 after a restart should still leave only one copy of the order.",
    diagram: `- **Command** → _commit event_ → durable history
- **Projector** → _apply event_ → read model
- **Query** → _check position_ → fresh or stale outcome`,
    example: `| Object | Authoritative for |
| --- | --- |
| Event stream | Committed state changes |
| Read projection | Query view, possibly stale |
| Query contract | Freshness or stale result |`
  },
  {
    id: "q237", legacy: "6tq7c2", level: "Intermediate", topic: "correctness",
    prompt: "A macro generates millions of pieces of code from a small file and reads the current time while it runs. What safeguards does Atto propose for work done during compilation?",
    correct: ["Limit the expansion steps, recursion depth, memory use and amount of generated code.","Reject inputs the build never declared, such as the current system time.","Check the types and ownership rules in the generated code just as in handwritten code."],
    alternatives: [
      ["Limit the size of the original source file and trust macros that fit within that limit.","A short macro can still generate enough code to exhaust the compiler’s memory."]
    ],
    hint: "Imagine building the same source twice on machines with different clocks and memory limits.",
    predict: "Which inputs and resources are allowed?",
    tryIt: "If a macro produces code that uses a value after transferring ownership, which part of the build should catch the mistake?",
    explanation: "A small macro can do a great deal of work, so the compiler needs limits on the expansion itself. Reading the clock can change the result between builds. The compiler must also check that the generated code obeys ordinary type, ownership and effect rules before the app runs.",
    diagram: `- **Generic or macro** → _bounded expansion_ → generated code
- **Compile-time input** → _declared only_ → reproducible build
- **Generated code** → _normal type checks_ → accepted or diagnostic`,
    example: `| Boundary | Required rule |
| --- | --- |
| Expansion | Steps, depth and output budget |
| Inputs | Declared and reproducible |
| Generated code | Normal semantic checks |`
  },
];

const $ = id => document.getElementById(id);
const allQuestions = [...questions];
const topicLabels = {
  actors: "Actors and tasks",
  languages: "Atto and other languages",
  memory: "Memory and ownership",
  scheduling: "Threads, waiting and channels",
  recovery: "Supervision, upgrades and recovery",
  security: "Tenants and security",
  building: "Building, tools and packages",
  correctness: "Language rules and correctness",
  platforms: "Platforms, libraries and ML"
};
let i = 0;
const history = new Map();

function current() {
  if (!history.has(i)) {
    const {correct, alternatives} = questions[i];
    const choices = shuffle([...correct, ...alternatives.map(([answer]) => answer)]);
    history.set(i, {choices, selected: [], graded: false, hint: false, explanation: false});
  }
  return history.get(i);
}

function saveView() {
  const state = current();
  state.selected = [...$("options").querySelectorAll("input:checked")].map(x => state.choices[x.value]);
  state.hint = $("hint-box").open;
  state.path = $("path-box").open;
  state.extra = $("case-box").open;
  state.explanation = $("explanation-box").open;
}

function shuffle(a){for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]];}return a;}
const difficultyLabels={Easy:"Easy / Fundamentals",Intermediate:"Medium / Intermediate",Advanced:"Hard / Advanced / Difficult"};
const difficultyOrder=['Easy','Intermediate','Advanced'];
const inTopic = topic => allQuestions.filter(q => topic === "labs" ? q.lab : topic === "all" || q.topic === topic);
// Fill questions with a random set for this round, easiest first.
function chooseQuestions(topic = "all", length = "all") {
  const pool = shuffle(inTopic(topic));
  const picked = length === "all" ? pool : pool.slice(0, Number(length));
  questions.splice(0, questions.length, ...difficultyOrder.flatMap(level => picked.filter(q => q.level === level)));
}
function showPlan() {
  const available = inTopic($("topic").value).length, wanted = $("length").value;
  const count = wanted === "all" ? available : Math.min(available, Number(wanted));
  $("plan").textContent = "This quiz will have " + count + " questions, easiest first.";
}
for (const [topic, label] of Object.entries({all: "All topics", labs: "Runnable examples", ...topicLabels})) {
  $("topic").add(new Option(label + " (" + inTopic(topic).length + ")", topic));
}
$("topic").addEventListener("change", showPlan);
$("length").addEventListener("change", showPlan);
showPlan();
chooseQuestions();

// Render known language constructs as inline code, without parsing HTML.
function formatCode(node,text){
 const pattern=/(?:\.atto\.pkg\.toml|\.atto\.toml|\.atto\.cli\.toml\b|\.oreslangc\.cfg\.toml\b|\b(?:Cart::new\(\)|Point::make\(2, 3\)|new Cart\(\)|make Point\(2, 3\)|self\.take_init\(\)|await spawn)|\b(?:fnc|mtd|schedule|resources|init)\b|use (?:namespace billing|default namespace);|(?:invoice|tax|notes)\.atto\b|\bpackage\.json\b|\bCargo\.toml\b|\bgo\.mod\b|\b(?:checkpoint|fork|migrate|copy|shard|replicate)!!?|\bdefine serial actor\b|\bsuspends fnc\b|\b(?:atto build|atto run|atto format|atto check|atto test|atto doctor|atto toolchain|attoc|atto-format|rebind|atto-source\.mini|actor-supervisor)\b|(?<![\w.])\.(?:attoi|attoh|atto\.h|atto|ores)\b|\b(?:set\s+[A-Za-z_]\w*\s*(?:<-|=)\s*[A-Za-z_]\w*;|rebind\s+[A-Za-z_]\w*\s*=\s*[A-Za-z_]\w*;)|\borders\.(?:send_async|try_send)\(order\)|\b(?:requestReceipt|saveOrder|requires n >= 2|ensures result > 0|halve\([12]\)|do task|JoinHandle|tokio::spawn|send_async|try_send|take_init|actor_id|failure_epoch|DeepCopyable|Copyable|Sendable|Serializable|TenantWire|E_COPY_SHALLOW_ALIAS|PoolSize|TenantVM|TenantAdmission|ActorRef|Channel|Mailman|ActorGroup|Topic|Subscription|CONTROL|SocketBroker)\b)/g;
 node.replaceChildren();let offset=0;
 for(const match of text.matchAll(pattern)){
  node.append(document.createTextNode(text.slice(offset,match.index)));
  const code=document.createElement("code");code.textContent=match[0];node.append(code);offset=match.index+match[0].length;
 }
 node.append(document.createTextNode(text.slice(offset)));
}


const hintSamples = new Map([
  ["q097","// shop/.atto.toml is the app manifest\n\n// shop/invoice.atto\nuse namespace billing;\ndefine module Invoices as\n  // Invoice declarations\nend\n\n// shop/tax.atto\nuse namespace billing;\ndefine module Taxes as\n  // Tax declarations\nend\n\n// shop/notes.atto\n// No namespace header"],
  ["q101","// Proposed options on a spawn request\nawait spawn JobRunner() with {\n  schedule {\n    max_parallelism = 2;\n  }\n  resources {\n    mailbox_capacity = 100;\n  }\n  init {\n    seed = 42;\n  }\n};"],
  ["q225","val cart = Cart::new();\nval p = Point::make(2, 3);"],
  ["q193","fnc halve(int n) -> int\n    requires n >= 2\n    ensures result > 0\n{\n    return Integer.div_trunc(n, 2);\n}"],
  ["q223","fnc choose(rebind Person p, Person bob): int {\n    set p <- bob;\n    return p.value;\n}\n// choose(alice, bob)"],
  ["q059","let original = new Parcel();\nlet detached = copy!! original;\n// How are the two values related?"],
  ["q058","val source = new Point();\nval copied = copy! source;\n// How are the two values related?"],
  ["q081","fnc choose(rebind Person p, Person bob, bool change): int {\n    if change do\n        set p <- bob;\n    fi\n    return p.value;\n}"],
  ["q061","define serial actor Counter\n    // Message handlers go here.\nend"]
]);
function renderHintSample(question){
 const pre=$("hint-code"),code=pre.querySelector("code"),sample=hintSamples.get(question.id);
 pre.hidden=!sample;code.replaceChildren();if(!sample)return;
 const tokens=/(\/\/[^\n]*|\b(?:let|val|new|use|namespace|module|as|with|await|spawn|schedule|resources|init|fnc|requires|ensures|if|do|fi|return|set|rebind|define|serial|actor|end)\b|\bcopy!!?|\b\d+\b|\b(?:JobRunner|Invoices|Taxes|Cart|Person|Counter|Parcel|Point|int|bool)\b)/g;
 let offset=0;for(const m of sample.matchAll(tokens)){
 code.append(document.createTextNode(sample.slice(offset,m.index)));
 const span=document.createElement("span");span.className=m[0].startsWith("//")?"syntax-comment":/^\d/.test(m[0])?"syntax-number":/^[A-Z]/.test(m[0])?"syntax-type":"syntax-keyword";span.textContent=m[0];code.append(span);offset=m.index+m[0].length;
 }code.append(document.createTextNode(sample.slice(offset)));
}

// Only the authored Markdown list, bold label and emphasis are supported.
// Keep all content as text, including Atto operators such as "<-".
function renderDiagram(list, question, reveal) {
  const {diagram:markdown,predict}=question;
  list.replaceChildren();
  for (const line of markdown.split("\n")) {
    const [, source, step, result] = line.match(/^- \*\*(.+?)\*\* → _(.+?)_ → (.+)$/);
    const index=list.childElementCount;
    const row = document.createElement("li");
    // For a permissions question, naming either safeguard would give away the answer.
    if (reveal && question.outcomes) row.dataset.outcome=question.outcomes[index];
    const start=question.scenarios?.[index] ?? source;
    const probe=Array.isArray(predict) ? predict[index] : predict;
    for (const [tag, value] of [["strong", reveal ? source : start], ["em", reveal ? step : probe], ["span", reveal ? result : "?"]]) {
      if (row.childElementCount) row.append(" → ");
      const cell = document.createElement(tag);
      cell.textContent = value;
      if (!reveal && tag === "span") cell.setAttribute("aria-label", "Predict the outcome");
      row.append(cell);
    }
    list.append(row);
  }
  traceControls(list, reveal ? ["Starting point","Action","Result"] : ["Situation","Predict","Your prediction"]);
}

// Each lane starts with its label. Empty strings keep time aligned across lanes.
let pauseTimeline = () => {};
$("explanation-box").addEventListener("toggle", () => {
  if (!$("explanation-box").open) pauseTimeline();
});

function playback(table, lanes) {
  const last = lanes[0].length - 1;
  let step = 0, timer;
  const play = $("animate");
  pauseTimeline = () => {
    clearInterval(timer);
    timer = null;
    play.textContent = step === last ? "Replay" : "Play";
  };
  function display(n) {
    step = n;
    for (const row of table.rows) {
      for (const cell of row.cells) {
        cell.classList.toggle("now", n > 0 && cell.cellIndex === n);
      }
    }
    $("prev-step").disabled = n < 2;
    $("next-step").disabled = n === last;
    $("overview").disabled = !n;
    $("events").textContent = n ? "Step " + n + " of " + last + " · " +
      lanes.filter(l => l[n]).map(l => l[0] + " — " + l[n]).join(" · ") :
      "Read each column together, from left to right.";
    if (n === last || !timer) pauseTimeline();
  }
  $("prev-step").onclick = () => { pauseTimeline(); display(step - 1); };
  $("next-step").onclick = () => { pauseTimeline(); display(step + 1); };
  $("overview").onclick = () => { pauseTimeline(); display(0); };
  play.onclick = () => {
    if (timer) return pauseTimeline();
    timer = setInterval(() => display(step + 1), 2000);
    play.textContent = "Pause";
    if (!step || step === last) display(1);
  };
  display(0);
}

let stopRun = () => {};
function practice(lab) {
  stopRun();
  $("practice").hidden = !lab;
  if (!lab) return;
  $("challenge").textContent = lab[0]+(lab[1].includes("using state.read, state.write")
    ?" The handler copies the message value into amount. It declares two effects. The write guard adds amount to the total. The read guard retrieves the updated total for printing.":"");
  notebook.draft("lab-"+questions[i].id,$("source"),lab[1]);
  $("guess").value = current().guess ?? "";
  $("console").textContent = "";
}

for (const id of ["source","guess"]) {
  $(id).oninput = () => {
    if(id==="source")notebook.save("lab-"+questions[i].id,$(id).value);
    else current()[id] = $(id).value;
    $("console").textContent = "";
  };
}
$("restore").onclick = () => {
  notebook.save("lab-"+questions[i].id,undefined);
  delete current().guess;
  practice(questions[i].lab);
};
$("run").onclick = () => {
  if ($("run").textContent === "Stop") return stopRun();
  const output = $("console");
  const guess = $("guess").value.trim();
  $("run").textContent = "Stop";
  $("source").readOnly = $("guess").readOnly = true;
  stopRun = runProgram($("source").value, output, (text, success, truncated) => {
    const result = !guess || truncated ? "Output" : predictionResult($("source").value, guess, text);
    output.textContent = success ? result + "\n" + (text || "(no output)") + (truncated ? "\n[truncated]" : "") : text;
    $("run").textContent = "Run Atto";
    $("source").readOnly = $("guess").readOnly = false;
  });
};

function renderMarbles(marbles) {
  pauseTimeline();
  $("playback").hidden = !marbles;
  $("marble-diagram")?.remove();
  if (!marbles) return;
  const table = document.createElement("table");
  table.id = "marble-diagram";
  table.createCaption().textContent = marbles.title;
  const header = table.createTHead().insertRow();
  marbles.lanes[0].forEach((_, step) => {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = step ? String(step) : "Time →";
    header.append(th);
  });
  const body = table.createTBody();
  for (const [label, ...events] of marbles.lanes) {
    const row = body.insertRow();
    const th = document.createElement("th");
    th.scope = "row";
    th.textContent = label;
    row.append(th);
    for (const event of events) {
      const cell = row.insertCell();
      if (event) {
        const mark = document.createElement("span");
        mark.textContent = event;
        cell.append(mark);
      }
    }
  }
  $("explanation").after(table);
  playback(table, marbles.lanes);
}

function renderMarkdownDiagram(markdown){
 const pre=$("text-diagram");
 $("placement-tables")?.remove();
 $("supervision-tree")?.remove();
 if(markdown?.startsWith("- ")){

  const root=document.createElement("ul");
  root.id="supervision-tree";
  root.setAttribute("aria-label", questions[i].treeLabel || "Example supervision tree");
  const levels=[root];
  for(const line of markdown.split("\n")){
   const depth=line.indexOf("- ")/2;
   if(depth>=levels.length){
    const children=document.createElement("ul");
    levels[depth-1].lastElementChild.append(children);
    levels.push(children);
   }
   levels.length=depth+1;
   const item=document.createElement("li"),label=document.createElement("span");
   label.textContent=line.trim().slice(2);
   item.append(label);
   levels[depth].append(item);
  }
  pre.after(root);
  return;
 }
 if(!markdown?.startsWith("| "))return;

 const figure=document.createElement("figure");
 figure.id="placement-tables";
 for(const block of markdown.split("\n\n")){
  const table=document.createElement("table");
  const [head,,...rows]=block.split("\n");
  for(const line of [head,...rows]){
   const row=table.insertRow();
   line.slice(1,-1).split("|").forEach((value,index)=>{
    const cell=document.createElement(line===head||index===0?"th":"td");
    if(line===head)cell.scope="col";
    else if(index===0)cell.scope="row";
    cell.textContent=value.trim();
    if (cell.tagName === "TD") {
      cell.className = index === 1 ? "purple" : "green";
      if (["Must wait", "Conflict", "No", "Reject"].includes(cell.textContent)) cell.className = "conflict";
    }
    row.append(cell);
   });
  }
  table.setAttribute("aria-label",table.rows[0].cells[0].textContent);
  figure.append(table);
 }
 pre.after(figure);
}
function show() {
  learning.changed();
  const state = current();
  const {prompt, level, correct, hint, figure} = questions[i];
  $("progress").textContent = "Question " + (i + 1) + " of " + questions.length;
  $("bar").max = questions.length;
  $("bar").value = [...history.values()].filter(s => s.graded).length;
  formatCode($("question"), prompt);
  terminology.link($("question"));
  $("reference").replaceChildren();
  const label = document.createElement("span");
  label.className = "level-" + level.toLowerCase();
  label.textContent = difficultyLabels[level];
  const context = document.createElement("span");
  context.className = "scope";
  context.textContent = references.status(questions[i]) + (questions[i].lab ? " · Runnable example" : "");
  $("difficulty").replaceChildren(label, context);
  $("hint").hidden = correct.length > 1;
  $("hint").textContent = correct.length > 1 ? "" : "Select one answer.";
  formatCode($("clue"), hint);
  terminology.link($("clue"));
  renderHintSample(questions[i]);
  formatCode($("try-it"), questions[i].tryIt);
  $("path-box").open = !!state.path;
  $("case-box").open = !!state.extra;
  renderDiagram($("hint-diagram"), questions[i], false);
  $("hint-box").open = state.hint;
  $("actor-diagram").hidden = figure !== "actor";
  $("rebind-diagram").hidden = figure !== "rebind";
  for (const id of ["tenant-security-diagram", "pillar-map", "spawn-map", "tenant-process", "loading-map", "guest-host-map", "infra-map", "state-map", "memory-map", "native-app-map"]) {
    $(id).hidden = questions[i].graphic !== id;
  }
  practice(null);
  renderMarbles(null);
  renderMarkdownDiagram(null);
  $("explanation").replaceChildren();
  $("text-diagram").replaceChildren();
  $("compare-choices").open=false;
  $("compare-choices").querySelector("dl").replaceChildren();
  $("explanation-box").hidden = true;
  const field = $("options");
  field.replaceChildren();
  const legend = document.createElement("legend");
  legend.textContent = "Choose your answer";
  if (correct.length > 1) {
    const note = document.createElement("span");
    note.textContent = "Select all that apply.";
    legend.append(" ", note);
  }
  field.append(legend);
  for (const [n, option] of state.choices.entries()) {
    const label = document.createElement("label"), input = document.createElement("input");
    input.type = correct.length > 1 ? "checkbox" : "radio";
    input.name = "answer";
    input.value = n;
    input.checked = state.selected.includes(option);
    const choice = document.createElement("span");
    choice.className = "choice-text";
    formatCode(choice, option);
    label.append(input, choice);
    field.append(label);
  }
  $("feedback").textContent = "";
  $("feedback").className = "";
  $("check").disabled = false;
  $("edit").hidden = true;
  $("next").hidden = true;
  $("back").disabled = i === 0;
  if (state.graded) renderFeedback();
  $("explanation-box").open = state.explanation;
  $("question").focus();
}

function renderFeedback() {
  const {choices, selected} = current();
  const {correct, alternatives, explanation} = questions[i];
  const reasons = new Map(alternatives);
  const hits = selected.filter(choice => correct.includes(choice)).length;
  const wrong = selected.length - hits;
  const missing = correct.length - hits;
  const ok = !wrong && !missing;
  const feedback = $("feedback");
  feedback.className = ok ? "feedback-correct" : hits ? "feedback-partial" : "feedback-wrong";
  feedback.textContent = ok ? "Correct!" :
    (hits ? "Not quite. " : "Incorrect. ") +
    hits + " of " + correct.length + " correct choices selected. " + wrong + " incorrect, " + missing + " missed.";
  if (!ok && correct.length > 1) feedback.textContent += " " + points(credit(questions[i], selected)) + " / 1 point.";

  for (const input of $("options").querySelectorAll("input")) {
    input.disabled = true;
    const right = correct.includes(choices[input.value]);
    if (!right && !input.checked) continue;
    const marker = document.createElement("span");
    marker.className = right ? (input.checked ? "right" : "missed") : "wrong";
    marker.textContent = right ? (input.checked ? "Correct choice" : "Missed correct choice") : "Incorrect choice";
    input.parentElement.classList.add("choice-" + marker.className);
    input.parentElement.append(marker);
    if (!right) {
      const note = document.createElement("small");
      note.className = "choice-reason";
      note.textContent = reasons.get(choices[input.value]);
      input.parentElement.append(note);
    }
  }
  formatCode($("explanation"), explanation);
  terminology.link($("explanation"));
  references.explain(questions[i]);
  renderDiagram($("text-diagram"), questions[i], true);
  const comparisons=$("compare-choices").querySelector("dl");
  for(const [choice,reason] of alternatives){
    const claim=document.createElement("dt"), detail=document.createElement("dd");
    formatCode(claim,choice);
    formatCode(detail,reason);
    comparisons.append(claim,detail);
  }
  practice(questions[i].lab);
  renderMarbles(questions[i].marbles);
  renderMarkdownDiagram(questions[i].example);
  $("bar").value = [...history.values()].filter(s => s.graded).length;
  $("check").disabled = true;
  $("edit").hidden = false;
  $("explanation-box").hidden = false;
  $("next").hidden = false;
  $("next").textContent = i === questions.length - 1 ? "See results" : "Next question";
}

$("check").addEventListener("click", () => {
  const state = current();
  if (state.graded) return;
  saveView();
  if (!state.selected.length) {
    $("feedback").textContent = "Choose an answer first.";
    return;
  }
  state.first ??= [...state.selected];
  state.graded = true;
  learning.changed();
  renderFeedback();
  $("feedback").focus();
});

$("edit").addEventListener("click", () => {
  const state = current();
  if (!state.graded) return;
  saveView();
  state.graded = false;
  state.explanation = false;
  show();
});

$("back").addEventListener("click", () => {
  if (i === 0) return;
  saveView();
  i--;
  show();
});

$("next").addEventListener("click", () => {
  if (!current().graded) return;
  saveView();
  stopRun();
  pauseTimeline();
  if (++i < questions.length) return show();
  const score = questions.filter(({correct}, index) => {
    const {selected} = history.get(index);
    return selected.length === correct.length && correct.every(choice => selected.includes(choice));
  }).length;
  $("game").hidden = true;
  $("result").hidden = false;
  $("score").textContent = score + " / " + questions.length + " (" + Math.round(score / questions.length * 100) + "%)";
  learning.complete();
  $("score").focus();
});

$("retry").addEventListener("click", () => learning.home());
$("start").addEventListener("click", () => {
  chooseQuestions($("topic").value, $("length").value);
  learning.begin([...questions]);
});
