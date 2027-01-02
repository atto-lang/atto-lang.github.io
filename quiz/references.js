"use strict";
// Prefixes bind the reading list to prompts independently of quiz order.
const references = (() => {
  const sources = [
    ["spec/05-actors-and-state","Actors and state",["What are the basic", "A shop must rememb", "Checkout needs to ", "How does other cod", "When does an Atto ", "A Cart actor start", "An app must resize", "Swift and Atto bot", "A Java team uses A", "Elixir and Atto bo", "How do Rust actor ", "How does Microsoft", "What do Pony and A", "Why would making R", "How does Atto's ac", "A Rust developer w", "How does an ordinary J", "Cart owns its item", "What fundamental f", "How does an ordinary G", "How does an Atto a", "Go advises, “Don’t", "Checkout needs the", "An Atto auction ap", "A compiler checks ", "A and B are separa", "Cart and Checkout "]],
    ["spec/13-supervisor-hierarchies","Supervisor hierarchies",["A child task whose", "A supervisor manag", "The Orders actor s", "An actor restarts.", "An application sha", "The Checkout actor", "Suppose Atto creat", "Checkout, Orders, ", "Which spawn forms ", "An actor has a mon"]],
    ["spec/25-receive-invocation-stacks","Receive and task stacks",["What memory belong", "A payment request ", "Counter is declare", "A task pauses on w", "A task in the Chec", "Two concurrent req"]],
    ["spec/22-concurrency-and-shared-ownership","Concurrent access and guards",["Two requests add t", "A Cart actor must ", "An Atto store crea", "Suppose OresVM wor", "The runtime can re", "Which changes coul", "Two actors read a "]],
    ["spec/06-async-and-scheduling","Tasks and suspension",["A function starts ", "What is a basic di", "Can both Node.js a", "A server checks 10", "Checkout starts a ", "A function declare", "An actor starts a ", "A filesystem call ", "Handler A runs on ", "A request scope is"]],
    ["language/standard-abstractions-v1","Standard abstractions",["A customer lookup ", "A payment is decli", "An API returns Opt"]],
    ["spec/02-types-and-patterns","Types and patterns",["A JavaScript cart ", "A function expects", "TypeScript and Att"]],
    ["spec/04-ownership-and-memory","Ownership and memory",["Compare a block ob", "What do Rust and A", "A Car actor owns a", "A record contains ", "Which techniques a", "Which properties d", "An open resource m", "A uniquely owned t", "Which conditions s", "Why might moving a", "A sender dies duri", "A mutable borrow r"]],
    ["spec/24-aot-zero-gc-controlled-dynamism","AOT and zero-GC goals",["What is a memory-m", "What is a major di", "How does Atto's me", "Which choices dist", "Which cleanup mech", "Which mechanisms c", "Actor A stops whil", "Which features tog", "A function finishe"]],
    ["language/actor-scheduling-policy-v1","Scheduling and parallelism",["How does Atto's de", "An ordinary (non-s", "A serial Atto acto", "Cart is one serial", "Your compiled Atto"]],
    ["spec/09-modules-and-aot","Modules and compilation",["What compilation g", "A cart actor can h", "Thousands of actor", "An Atto process lo", "A client compiles "]],
    ["proposals/incremental-compilation-unit-boundaries-v1","Incremental compilation",["Why might Atto's s", "You change the bod", "You change how an ", "You change a priva", "Which dependencies", "Which measurements", "Which inputs suppo", "An actor changes i", "You edit a private"]],
    ["architecture/protocol-directional-compatibility-v1","Protocol compatibility",["A project still sh"]],
    ["cli","Atto CLI guide",["Which CLI command ", "You want to compil", "On a backend that ", "You edit an Atto s"]],
    ["language/native-header-linking-v1","Native headers and linking",["A client imports a", "An Atto library ex"]],
    ["language/actor-scheduler-domains-v1","Scheduler domains",["All shared actors ", "In Atto’s proposed s", "A trusted host sta", "How do shared and ", "A store runs a thi"]],
    ["proposals/assurance-bounded-backpressure-v1","Bounded queues and backpressure",["An order pipeline "]],
    ["spec/08-isolation-and-permissions","Isolation and permissions",["Two stores run in one operating-system process. Each store i", "Two stores run in one operating-system process. Each store m", "Acme and Globex ru", "Two stores run ind", "Why run independen", "What does a write-", "A host enforces re", "Why might policy k", "Why should an oper"]],
    ["language/copyable-ownership-v1","Shallow and deep copies",["What does copy! do", "What does copy!! d", "In val b = copy! a"]],
    ["proposals/deterministic-actor-checkpoint-v1","Checkpoint design",["A deployment retai"]],
    ["architecture/distributed-fleet-runtime-v1","Placement and ownership",["After migration, t", "An Atto store star"]],
    ["language/deep-learning-computation-v1","Tensor computation",["In the ML proposal, whi", "An Atto ML job nee", "Why might an MLIR "]],
    ["architecture/compiler-independence-v1","Compiler targets and backends",["Which benefits can", "Two backends emit ", "Which Atto compile"]],
    ["language/mutex-async-lease-and-suspension-v1","Mutexes and suspension",["A function holds a"]],
    ["language/callback-parameter-annotations-v1","Callback contracts",["A callback consume", "Checkout passes re", "An Atto callback m"]],
    ["spec/27-actor-heaps-stacks-and-hot-upgrade","Upgrades and live frames",["Which checks matte", "Cart version N has", "Can a backend that", "OresVM has loaded ", "Two versions serve"]],
    ["architecture/atto-theater-v1","Atto Theater",["Which services cou", "An actor joins an ", "Orders supervises ", "An Atto store coul", "A team wants to re"]],
    ["architecture/theater-independent-release-v1","Independent releases",["The Atto compiler ", "You add a required", "Which pairs of Att"]],
    ["language/compiler-diagnostics-v1","Compiler diagnostics",["An Atto editor ext"]],
    ["language/package-manifests-and-namespace-scopes-v3","Packages and namespaces",["How do packages, n", "Which descriptions", "Which v3 manifest ", "In package red-fox"]],
    ["architecture/supervisor-control-wire-v1","Supervisor control messages",["Orders is an Atto "]],
    ["language/actor-isolation-types-v1","Actor isolation types",["A value is Sendabl", "A Rust type implem"]],
    ["language/cooperative-deadlock-detection-v1","Wait cycles",["A serial Cart acto", "A retry loop has a"]],
    ["proposals/verified-core-refinements-v1","Verified Core refinements",["Which facts should", "A solver times out", "How can Atto preve", "In Atto’s proposed V"]],
    ["language/actor-protocol-typestate-v1","Protocol states",["Checkout asks Orde"]],
    ["language/channel-future-lifecycle-v1","Channel lifecycle",["A bounded channel "]],
    ["spec/07-errors-and-failure","Errors and failure",["An Atto order hand"]],
    ["language/capability-declarations-v1","Capability declarations",["Which boundary dec", "An Atto reporting ", "An application nee"]],
    ["spec/compiler-runtime-contract","Compiler and runtime",["An AddItem message"]],
    ["architecture/reactor-execution-profile-v1","Reactor execution",["An actor’s message", "An I/O completion ", "A foreign API bloc"]],
    ["spec/20-virtual-actors-directory-inspection","Virtual actors",["Which choices redu", "A cart hibernates "]],
    ["spec/22-persistent-actors-and-storage","Persistent actors and storage",["An actor needs to ", "Which inputs can s", "A mailbox redelive", "An actor crashes a", "Where does Atto ai"]],
    ["architecture/distributed-architecture-declarations-v1","Deployment declarations",["A deployment reque", "An Atto photo app ", "A planner must kno", "Which responsibili"]],
    ["language/ffi-boundary-v1","Foreign calls",["Which native-call "]],
    ["proposals/independent-proof-receipts-v1","Proof receipts",["An Atto package in", "A proof relies on "]],
    ["architecture/gpu-actor-backend-acceptance-v1","GPU execution",["A GPU kernel retur", "How can an actor o"]],
    ["proposals/distributed-training-v1","Distributed training",["Which decisions su", "Two machines each "]],
    ["architecture/supervisor-authority-handover-v1","Supervisor handover",["Which steps preser"]],
    ["architecture/zero-gc-managed-library-interop-v1","Managed library integration",["Which outcomes mak", "Which library ecos", "An Atto actor call", "Why test the same ", "When can a managed", "Before two actors ", "A JVM integration ", "You port a JVM ser"]],
    ["language/virtual-construction-v1","Construction syntax",["In Cart::new() and"]],
    ["spec/23-browser-compiler-profile","Browser compiler profile",["In the Atto Play b"]],
    ["spec/11-conformance","Conformance evidence",["A pull request rep"]],
    ["spec/27-telemetry-source-identity-and-tracing","Runtime traces",["An order request s"]],
    ["architecture/event-sourced-actors-v1","Event-sourced actors",["An order actor com"]],
    ["proposals/generated-semantic-interfaces-v1","Semantic interfaces",["Which generated fi"]],
    ["language/postfix-channel-read-expression-v1","Channel delivery",["An Atto channel ca"]],
    ["language/actor-lifecycle-bang-v1","Actor lifecycle proposal",["An Atto store runs", "A shopping cart ac", "An Atto actor trac"]],
    ["language/core-alloc-std-libraries-v1","Library layers",["Which compiler pro", "Suppose an Atto ro"]],
    ["spec/03-functions-and-effects","Functions and effects",["What does rebind a", "Why retain distinc", "You call choose(al", "What does :: mark "]],
    ["language/actor-spawn-options-v1","Spawn options",["You start an Atto "]],
    ["language/susp-effect-shorthand-v1","Suspending functions",["How does a direct "]],
    ["spec/18-runtime-guarantees","Runtime guarantees",["Which evidence can", "One server hosts 1", "A host cannot enfo"]],
    ["proposals/correctness-capability-assurance-v1","Five pillars of assurance",["An Atto order star"]],
    ["verification/ir-invariants-v1","IR invariants",["Before generating "]],
    ["verification/translation-validation-v1","Translation validation",["An optimizer rewri"]],
    ["proposals/verified-computation-keywords-v1","Tensor placement",["In the ML proposal, wha", "A tensor has four "]],
    ["language/runtime-control-loop-v1","Runtime control loop",["One guest worker t"]],
    ["proposals/attoassembly-tenant-profile-v1","AttoAssembly tenant profile",["A team considers t"]],
    ["language/macro-invocation-expand-bang-v1","Macro expansion limits",["A generic macro ex"]],

  ];
  const entries = new Map();
  for(const [path,label,prefixes] of sources){
    for(const prefix of prefixes){
      const q=allQuestions.find(q=>q.prompt.startsWith(prefix));
      if(q)entries.set(q,{path,label});
    }
  }
  function explain(q){
    const ref=$("reference");
    ref.replaceChildren();
    const item=entries.get(q);
    if(!item)return;
    const cli=item.path==="cli";
    const proposed=/^proposals\/|copyable-ownership|callback-parameter|actor-scheduling|actor-scheduler|receive-invocation|supervisor-hierarchies|persistent-actors|distributed-fleet|deep-learning|managed-library|virtual-construction/.test(item.path);
    ref.append(cli?"CLI documentation · ":proposed?"Proposed design · ":"Atto reference · ");
    const a=document.createElement("a");
    a.href=cli?"https://github.com/atto-lang/atto-cli/blob/main/README.md":"https://github.com/atto-lang/atto-spec/blob/main/"+item.path+".md";
    a.textContent=item.label;
    a.target="_blank";
    a.rel="noopener";
    ref.append(a);
    const note=document.createElement("small");
    note.textContent=q.lab?" · Runnable example in Atto Play. The example tests only the code shown.":cli?" · Check support for your chosen backend.":" · Backend support can vary. This question covers the design.";
    ref.append(note);
  }
  return {explain,entries};
})();
