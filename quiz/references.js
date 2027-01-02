"use strict";
// Stable IDs keep the reading list independent of edits and quiz order.
const references = (() => {
  const sources = [
    ["spec/05-actors-and-state","Actors and state",["q001","q002","q003","q004","q005","q006","q007","q010","q011","q012","q021","q022","q023","q024","q026","q027","q028","q030","q031","q037","q046","q047","q053","q077","q094","q130","q133"]],
    ["spec/13-supervisor-hierarchies","Supervisor hierarchies",["q008","q049","q050","q067","q127","q207","q208","q209","q210","q211"]],
    ["spec/25-receive-invocation-stacks","Receive and task stacks",["q009","q054","q061","q117","q149","q151"]],
    ["spec/22-concurrency-and-shared-ownership","Concurrent access and guards",["q013","q040","q064","q100","q110","q119","q138"]],
    ["spec/06-async-and-scheduling","Tasks and suspension",["q014","q034","q036","q051","q052","q063","q085","q153","q189","q233"]],
    ["language/standard-abstractions-v1","Standard abstractions",["q015","q020","q230"]],
    ["spec/02-types-and-patterns","Types and patterns",["q016","q017","q018"]],
    ["spec/04-ownership-and-memory","Ownership and memory",["q019","q025","q060","q074","q080","q082","q115","q134","q135","q136","q137","q157"]],
    ["spec/24-aot-zero-gc-controlled-dynamism","AOT and zero-GC goals",["q029","q033","q035","q055","q084","q109","q131","q206","q226"]],
    ["language/actor-scheduling-policy-v1","Scheduling and parallelism",["q032","q062","q078","q152","q155"]],
    ["spec/09-modules-and-aot","Modules and compilation",["q038","q069","q129","q141","q145"]],
    ["proposals/incremental-compilation-unit-boundaries-v1","Incremental compilation",["q039","q070","q073","q083","q095","q096","q105","q139","q140"]],
    ["architecture/protocol-directional-compatibility-v1","Protocol compatibility",["q041"]],
    ["cli","Atto CLI guide",["q042","q072","q075","q228"]],
    ["language/native-header-linking-v1","Native headers and linking",["q043","q044"]],
    ["proposals/generated-semantic-interfaces-v1","Semantic interfaces",["q045"]],
    ["language/actor-scheduler-domains-v1","Scheduler domains",["q048","q102","q120","q121","q178"]],
    ["language/postfix-channel-read-expression-v1","Channel delivery",["q056"]],
    ["spec/08-isolation-and-permissions","Isolation and permissions",["q057","q068","q079","q170","q171","q182","q183","q184","q186"]],
    ["language/copyable-ownership-v1","Shallow and deep copies",["q058","q059","q104"]],
    ["language/actor-lifecycle-bang-v1","Actor lifecycle proposal",["q065","q066","q158"]],
    ["language/deep-learning-computation-v1","Tensor computation",["q071","q204","q205"]],
    ["language/core-alloc-std-libraries-v1","Library layers",["q076","q122"]],
    ["spec/03-functions-and-effects","Functions and effects",["q081","q188","q223","q224"]],
    ["language/mutex-async-lease-and-suspension-v1","Mutexes and suspension",["q086"]],
    ["language/callback-parameter-annotations-v1","Callback contracts",["q087","q190","q191"]],
    ["spec/27-actor-heaps-stacks-and-hot-upgrade","Upgrades and live frames",["q088","q103","q142","q143","q144"]],
    ["architecture/atto-theater-v1","Atto Theater",["q089","q125","q126","q168","q173"]],
    ["architecture/theater-independent-release-v1","Independent releases",["q090","q091","q092"]],
    ["language/compiler-diagnostics-v1","Compiler diagnostics",["q093"]],
    ["decisions/2026-12-31-folder-namespaces","Folder namespaces",["q097","q108"]],
    ["language/package-manifests-and-namespace-scopes-v3","Packages and namespaces",["q098","q099"]],
    ["language/actor-spawn-options-v1","Spawn options",["q101"]],
    ["architecture/supervisor-control-wire-v1","Supervisor control messages",["q106"]],
    ["language/actor-isolation-types-v1","Actor isolation types",["q107","q150"]],
    ["language/cooperative-deadlock-detection-v1","Wait cycles",["q111","q112"]],
    ["proposals/verified-core-refinements-v1","Verified Core refinements",["q113","q114","q192","q193"]],
    ["language/actor-protocol-typestate-v1","Protocol states",["q116"]],
    ["language/susp-effect-shorthand-v1","Suspending functions",["q118"]],
    ["language/channel-future-lifecycle-v1","Channel lifecycle",["q123"]],
    ["spec/07-errors-and-failure","Errors and failure",["q124"]],
    ["spec/18-runtime-guarantees","Runtime guarantees",["q128","q169","q185"]],
    ["language/capability-declarations-v1","Capability declarations",["q132","q180","q181"]],
    ["architecture/compiler-independence-v1","Compiler targets and backends",["q146","q147","q227"]],
    ["spec/compiler-runtime-contract","Compiler and runtime",["q148"]],
    ["architecture/reactor-execution-profile-v1","Reactor execution",["q154","q156","q219"]],
    ["proposals/deterministic-actor-checkpoint-v1","Checkpoint design",["q159"]],
    ["spec/20-virtual-actors-directory-inspection","Virtual actors",["q160","q161"]],
    ["spec/22-persistent-actors-and-storage","Persistent actors and storage",["q162","q163","q165","q166","q167"]],
    ["architecture/distributed-fleet-runtime-v1","Placement and ownership",["q164","q172"]],
    ["architecture/distributed-architecture-declarations-v1","Deployment declarations",["q174","q175","q176","q177"]],
    ["language/ffi-boundary-v1","Foreign calls",["q179"]],
    ["proposals/correctness-capability-assurance-v1","Five pillars of assurance",["q187"]],
    ["verification/ir-invariants-v1","IR invariants",["q194"]],
    ["verification/translation-validation-v1","Translation validation",["q195"]],
    ["proposals/independent-proof-receipts-v1","Proof receipts",["q196","q197"]],
    ["proposals/verified-computation-keywords-v1","Tensor placement",["q198","q199"]],
    ["architecture/gpu-actor-backend-acceptance-v1","GPU execution",["q200","q201"]],
    ["proposals/distributed-training-v1","Distributed training",["q202","q203"]],
    ["architecture/supervisor-authority-handover-v1","Supervisor handover",["q212"]],
    ["architecture/zero-gc-managed-library-interop-v1","Managed library integration",["q213","q214","q215","q216","q217","q218","q220","q221"]],
    ["language/runtime-control-loop-v1","Runtime control loop",["q222"]],
    ["language/virtual-construction-v1","Construction syntax",["q225"]],
    ["spec/23-browser-compiler-profile","Browser compiler profile",["q229"]],
    ["proposals/attoassembly-tenant-profile-v1","AttoAssembly tenant profile",["q231"]],
    ["spec/11-conformance","Conformance evidence",["q232"]],
    ["proposals/assurance-bounded-backpressure-v1","Bounded queues and backpressure",["q234"]],
    ["spec/27-telemetry-source-identity-and-tracing","Runtime traces",["q235"]],
    ["architecture/event-sourced-actors-v1","Event-sourced actors",["q236"]],
    ["language/macro-invocation-expand-bang-v1","Macro expansion limits",["q237"]]
  ];
  const entries = new Map();
  const byId = new Map(allQuestions.map(q=>[q.id,q]));
  for(const [path,label,ids] of sources){
    for(const id of ids){
      const q=byId.get(id);
      if(q)entries.set(q,{path,label});
    }
  }
  // Describe the evidence, without promising support on every compiler.
  function status(q){
    const path=entries.get(q)?.path;
    if(!path)return "Reference unavailable";
    if(path.startsWith("decisions/"))return "Language decision";
    if(path==="cli")return "CLI documentation";
    if(/protocol-directional|browser-compiler/.test(path))return "Experimental profile";
    if(/^proposals\/|copyable-ownership|callback-parameter|actor-scheduling|actor-scheduler|supervisor-hierarchies|distributed-fleet|deep-learning|managed-library|virtual-construction|capability-declarations|reactor-execution|actor-isolation|ffi-boundary|compiler-diagnostics|supervisor-control|receive-invocation|persistent-actors|actor-lifecycle|actor-spawn|deadlock-detection/.test(path))return "Proposed design";
    return "Language design";
  }
  function explain(q,ref=$("reference")){
    ref.replaceChildren();
    const item=entries.get(q);
    if(!item)return;
    const cli=item.path==="cli";
    ref.append(status(q)+" · ");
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
  return {explain,entries,status};
})();
