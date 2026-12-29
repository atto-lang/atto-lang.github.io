"use strict";
const questions = [
  [
    "You’re contributing to AttoLang and find ores and oreslang in older files. Where did those names come from?",
    [
      "AttoLang started as Oreslang. Names like ores and ores-lang still appear in older project files.",
      "Oreslang is a separate language that AttoLang uses to build its compiler.",
      "Ores and Oreslang are the names of two optional AttoLang backends.",
      "Oreslang is the current name for AttoLang programs that run on OresVM."
    ],
    [
      0
    ],
    "Before the project became AttoLang, it was called Oreslang (also written ores-lang). That’s why you may see ores in an old path, oreslang in a comment or a source file ending in .ores.\n\nUse AttoLang and .atto for new examples. If an old README uses Oreslang to describe the current language, update the wording. If a test checks that a legacy .ores file still loads, keep the original filename. Other programs may also depend on old names in binary interfaces or network messages.\n\nOresVM is still the runtime’s name. Check what a reference means before renaming it.",
    "Look at when the file was written. What might an old README and a .ores example tell you about the project’s history?"
  ],
  [
    "Under the branding contract, which command and project names correspond to the Atto driver, compiler and formatter?",
    [
      "atto is the developer/driver CLI; attoc is the compiler CLI where implemented; atto-format is the formatter project",
      "attoc is the developer/driver CLI; atto is the compiler CLI; atto-format is the formatter project",
      "atto is both driver and compiler; no separate compiler name is defined",
      "ores is the driver; oreslangc is the compiler; atto-format is only a legacy alias"
    ],
    [0],
    "The branding migration disposition identifies atto as the developer CLI, attoc as the compiler CLI where implemented, and atto-format as the formatter project. The document is a naming contract and does not certify command availability or exact CLI behavior per backend; verify supported --help, --version and source handling separately for each backend.",
    "Think of driver, compiler and formatter as three distinct roles."
  ],
  [
    "What does the draft native-header separate-compilation proposal require for consuming a .atto.h interface?",
    [
      "An explicit generated or validated textual interface carrying target, layout, calling convention, runtime ABI, ownership, lifetimes and effects; unsupported cases fail closed",
      "Only a list of exported symbol names; the linker may assume layouts, ownership and effects match",
      "Access to provider .atto source so each client can re-parse and re-check the provider",
      "A matching digest alone, because the digest authenticates the publisher and proves artifact compatibility"
    ],
    [0],
    "Native header linking v1 is a proposal, with extension .atto.h, proposed driver modes --emit-header, --emit-shared and --link=static|dynamic. A canonical interface records schema version, target triple, data layout, calling convention, runtime ABI version, qualified symbols, parameter/result representations, ownership and borrow lifetimes, effects, error convention and actor protocol identities. Unknown schema or unsupported types fail closed. A digest is an integrity identifier, not publisher authentication; build-selected artifacts must be authenticated independently. The initial profile covers fixed-width scalars, checked laid-out aggregates and provider-owned opaque handles, rejecting implicit allocator transfer, borrowed escape, unwinding across ABI boundaries and implicit GC. All tests and proofs are NOT_EXECUTED until recorded.",
    "Think beyond symbol names to ABI, ownership and effect contracts."
  ],
  [
  "An Atto library exports a function that returns a borrowed buffer. How should the compiler generate its proposed .atto.h native header for clients without the library source?",
  [
    "Use validated exports and the target ABI. Record how the call works, how the buffer is represented and how long the caller may use it.",
    "Emit the symbol and pointer width. The client can infer the borrow lifetime from the address.",
    "Derive the header from the build machine’s layout, even when cross-compiling for a different target.",
    "Run the library with sample inputs and infer ownership from which buffers survive each call."
  ],
  [
    0
  ],
  "A pointer can have the right size and still be unsafe to use. If a view expires when its owner closes, the client must know that before it stores or returns the view.\n\nThe proposed compiler emits a deterministic, versioned interface from checked declarations. It records target layout, calling convention, parameter and result representations, ownership, effects and error handling. Reject unsupported representations and duplicate exports. A client checks compatibility with the provider separately. Reading the header executes no library code.",
  "What must the caller know to avoid both a binary mismatch and a use after the buffer’s owner closes?"
],
  [
    "Which file suffixes and roles does the current Atto proposal assign?",
    [
      ".atto — canonical Atto source",
      ".atto.h — proposed native-header interface for ABI-level separate compilation",
      ".attoh — generated human-readable semantic interface report",
      ".attoi — canonical generated semantic metadata",
      ".ores — required spelling for new Atto source",
      "All of these are independently editable source formats"
    ],
    [0, 1, 2, 3],
    "New source uses .atto. Native header linking v1 proposes .atto.h for ABI-level separate compilation. Generated semantic interfaces v1 proposes .attoh as a generated human-readable report and .attoi as canonical generated semantic metadata, both derived from resolved declarations rather than textual source scans. Source is authoritative: .attoh is not independently editable source, and its text is never accepted as trusted metadata or a cache key. .ores is a preserved legacy suffix from Oreslang, not the spelling for new code.",
    "Separate canonical source from generated reports, semantic metadata and a proposed native ABI header."
  ],
  [
    "Which statements about actor heaps are correct under the target contract?",
    [
      "Every actor incarnation owns exactly one actor heap, including SHARED actors",
      "A non-actor supervisor owns no actor heap; its child registry and CONTROL state live in the runtime control plane",
      "A supervisor owns an actor heap only when it is itself an actor",
      "Actor heaps are addressed on every host, including 64-bit hosts, by unsigned 32-bit actor-relative offsets, never host pointers",
      "Actors in the same TenantVM may freely alias each other's mutable heaps",
      "A non-actor supervisor must own a heap in order to receive failure notices"
    ],
    [0, 1, 2, 3],
    "Chapter 27 defines one private heap per actor incarnation, including SHARED actors, because SHARED changes dispatch and shared-domain eligibility rather than heap aliasing. A supervisor has an actor heap only if it is also an actor; a non-actor supervisor's CONTROL state lives in the runtime control plane. Heap references are unsigned 32-bit actor-relative offsets, meaningful only inside that heap, never serialized, sent in mail or accepted from another actor. A heap is at most 4 GiB of addressable space; larger data goes to sharded/DOP regions or explicitly granted external regions. Only the owning incarnation's own turns, including child Task turns and resumed continuations, may touch it. This is a normative target with mixed backend status, not universal parity.",
    "Separate actor heap ownership from supervisor role and from host pointer representation."
  ],
  [
    "Which statements about supervision structure are correct under the proposed contract?",
    [
      "Each runtime or tenant has one runtime-minted root supervisor per independently governed supervision domain",
      "Every non-root supervisor has exactly one immediate supervisor parent, and each managed actor incarnation has exactly one owning supervisor",
      "The actor that spawns a child is not automatically that child's supervising parent",
      "ActorGroup memberships and watch subscriptions grant supervision and restart authority",
      "SupervisorRef and CONTROL authority can be obtained by casting an ActorRef",
      "Child failure notices are ordinary DATA messages delivered to the parent actor's mailbox"
    ],
    [0, 1, 2],
    "Chapter 13 defines a runtime-minted root per governed domain, exactly one parent for each non-root supervisor, and exactly one owning supervisor for each managed actor incarnation. Chapter 13 requires an explicitly selected supervisor or authorized scope. Spawning does not make the spawning actor the supervisor automatically. The control-ownership graph is a bounded acyclic tree, and source-defined child relations require a compiler-recognized, runtime-authorized spawn operation rather than guest-supplied IDs. Membership and watch roles are not supervision authority; SupervisorRef and CONTROL authority cannot be minted by casting an ActorRef. Terminal failure is published on the immediate supervisor's reserved CONTROL lane, never as DATA. Status is proposed normative contract, not compiled guest evidence.",
    "Who owns the supervision edge, and which channel carries terminal failure?"
  ],
  [
    "Can an actor also be a supervisor under Atto's proposed model?",
    [
      "Yes: a supervisor may also be an actor with its own heap, stacks and potential DATA mailbox, plus supervisory CONTROL duties, as in Erlang/OTP",
      "Yes, but only if it gives up its own heap and DATA inbox",
      "No; supervision is only a non-actor runtime role",
      "Yes, and any actor can mint a SupervisorRef by casting its ActorRef"
    ],
    [0],
    "Chapter 13 distinguishes nominal supervisors from actors: a supervisor is not required to be an actor (such a supervisor has no DATA inbox and owns no actor heap), but a supervisor may also be an actor, as in Erlang/OTP where a supervisor is itself a process. Such an actor-supervisor is an actor incarnation with its own heap and stacks and may have a DATA mailbox. The declaration form for an actor-supervisor is a separate grammar decision; until specified, backends reject it. SupervisorRef and CONTROL authority are never obtainable by casting an ActorRef, and failures arrive only on the reserved CONTROL lane.",
    "Consider whether supervision is a role that can coexist with actorhood."
  ],
  [
    "Which statements accurately compare Atto's target design with Erlang?",
    [
      "Atto targets full AOT compilation; Erlang commonly uses BEAM bytecode and may use JIT",
      "Atto targets compiler-managed reclamation without tracing GC; Erlang uses garbage collection",
      "Atto favors bounded mailbox channels; ordinary Erlang mailboxes are not capacity-bounded by default",
      "Atto can use priority mail as a scheduling policy, but priority alone does not guarantee fairness",
      "Atto guarantees fairness solely because it has priority channels",
      "Atto actors rely on BEAM-style tracing-GC-managed heaps instead of compiler-emitted drops"
    ],
    [0, 1, 2, 3],
    "Erlang commonly executes BEAM bytecode with optional JIT and uses tracing garbage collection; ordinary Erlang process mailboxes are not capacity-bounded by default. Atto's target is full AOT, compiler-managed reclamation without a required tracing GC, and bounded mailbox channels that make overload explicit through backpressure or typed failure. Priority scheduling alone does not guarantee fairness; bounded fairness rules and reserved CONTROL progress still matter. These are target/design distinctions and backend qualifications, not a claim of complete implementation parity.",
    "Compare execution strategy, reclamation and overload handling separately."
  ],
  [
    "What should happen when a bounded mailbox or stdio channel is full?",
    [
      "Apply backpressure: suspend or wait when the operation permits, or report a capacity failure for nonblocking operations",
      "Silently discard messages until space appears",
      "Allocate unbounded memory to preserve every pending send",
      "Terminate the entire OS process on any full mailbox"
    ],
    [0],
    "Bounded channels force overload to become visible: a suspending send can wait for capacity without necessarily blocking a worker, while a nonblocking send can report failure. Cancellation, deadlines and explicit overflow policies must be respected. Unbounded allocation or silent loss is not the default solution, and terminating the process is not the general overflow policy. The target uses bounded mailboxes and backpressure as part of actor overload control.",
    "What should a producer learn when consumers fall behind?"
  ],
  [
    "What is OresVM's role in the target runtime architecture?",
    [
      "Trusted runtime root hosting supervision, scheduling, capability brokering and carrier pools for TenantVMs",
      "A source interpreter that parses and executes .atto text instead of compiled code",
      "A replacement for the operating system in every deployment",
      "A tracing garbage collector shared by all actors"
    ],
    [0],
    "TenantVM terminology defines OresVM as the trusted runtime root, supervisor, capability broker and carrier pool inside an OS process. One OresVM may supervise many TenantVMs in one OS process. It is not intended as a source interpreter, and it is not automatically a hardware VM or a tracing GC. Approved immutable code may be shared across TenantVMs while tenant-private state and grants remain separate. Terminology is target architecture, not backend certification.",
    "Distinguish hosting trusted runtime services from interpreting source code."
  ],
  [
    "What does copy! represent under the candidate copy and ownership contract?",
    [
      "A shallow copy producing a fresh concrete root; immediate fields are copied, embedded values by value, immutable references may be reused, and mutable descendants only via verified transactional read-only sharing",
      "An independent deep copy that recursively duplicates every reachable mutable object",
      "A reference-count increment or alias to the same root with unrestricted shared mutation",
      "A network broadcast of the object to other actors"
    ],
    [0],
    "Copyable ownership v1 is a candidate language contract, not implemented across compilers. copy! evaluates its operand once and creates a fresh concrete root: immediate fields are copied, embedded value fields by value, immutable references may be reused, and mutable descendants may be retained only through a verified, transactional conversion to transitively read-only sharing across every alias. Unfreezable or unproved edges reject, including E_COPY_SHALLOW_ALIAS. copy! is never silently promoted to deep copy or copy-on-write. Copyable and DeepCopyable are separate capabilities.",
    "Think about a fresh outer object versus what happens to mutable nested objects."
  ],
  [
    "What does copy!! represent under the candidate copy and ownership contract?",
    [
      "An explicit deep copy producing a fresh mutable graph, preserving internal repeated references and cycles where supported and requiring DeepCopyable",
      "A shallow shared view protected by a write lock",
      "A compiler-inserted implicit copy performed on every actor send",
      "A scheduler yield that transfers ownership of the original"
    ],
    [0],
    "Under copyable ownership v1, copy!! evaluates its operand once and constructs a fresh mutable graph, recursively duplicating owned mutable reachable objects while preserving internal repeated references and cycles where the backend admits a verified graph copier. Proven immutable interned data may be shared. A top-level invocation uses one copy context/memo and rollback ledger; failure releases unpublished allocations and never exposes a partial graph. DeepCopyable requires explicit nominal consent and does not imply Copyable. copy!! is not implicit on sends: the caller chooses take!, copy!! or an explicitly safe shared message. Candidate contract, not cross-compiler implementation.",
    "Think about one fresh graph with one identity memo and rollback."
  ],
  [
    "A cart owns a mutable list of items. Under Atto’s intended borrowing rules, which ways of reading or updating that list are allowed? (Pick all that apply.)",
    [
      "Two functions read the same list through separate read-only views at the same time.",
      "After all shared views end, one function borrows the list exclusively, reads its length and adds an item.",
      "One function reads the original list while another edits an independent deep copy made earlier.",
      "The cart owns the list, so it can add an item while a reader still holds a view it will use again.",
      "Two functions can keep separate writable views of the same list as long as they take turns writing on one thread.",
      "A shallow copy of the cart still points to the original list. The copy can edit that list while another function holds a live read-only view of it."
    ],
    [
      0,
      1,
      2
    ],
    "For the same data, allow many shared readers or one exclusive borrower. The exclusive borrower can both read and write. Even the owner cannot change the list while a shared view is still in use. A borrow checker can reject that code before it runs. You fix it by ending the shared borrow before the edit or by editing independent data.\n\nImagine a receipt preview reads three items and will read the list again to calculate a total. A second reader can check the item names. If the cart could remove an item between those reads, the receipt might show three items but charge for two. This can happen on one thread. Once both views end, the cart can edit the list again.\n\nFollow the data through each name. Two names that reach the same list are aliases. With copy!, a new cart can still refer to the original list. Atto’s proposed rules require safe read-only sharing of that list or rejection of the shallow copy. With copy!!, a supported deep copy creates an independent list. Editing it leaves the preview’s list alone.\n\nRust expresses the same basic rule for ordinary data with shared references (&T) and an exclusive mutable reference (&mut T). SPARK calls read-only sharing observation and gives a borrower exclusive access. Swift’s related exclusivity rule prevents conflicting access to a variable during an inout call. The languages differ in how they enforce these rules.",
    "Trace each view back to its list. Do two names lead to the same items? When the edit begins, will anyone still use an earlier view of those items?"
  ],
  [
    "An actor declared with define serial actor is handling message A. It pauses at await, and message B arrives. What can happen next? (Pick true statements.)",
    [
      "B can wait in the mailbox, but its handler cannot start until A’s handler finishes.",
      "The worker that ran A can run other eligible work while A waits.",
      "A can resume on a different worker, but at most one worker at a time can run this actor’s code.",
      "B can start immediately because A is no longer using a worker.",
      "The worker that ran A must stay idle until A resumes.",
      "While A waits, two workers can run this actor’s child tasks in parallel."
    ],
    [
      0,
      1,
      2
    ],
    "Suppose A asks a payment service to confirm an order and B asks to cancel it. Under the proposed serial policy, the actor can queue B while it waits for the payment reply. It must finish handling A before it starts handling B.\n\nTwo limits apply. First, only one ordinary message handler (a DATA receive) can be in progress. At await, A keeps its place, local values and permission to finish. It still counts toward the actor’s quota.\n\nSecond, at most one worker thread can execute this actor’s code at any instant. That is what Fixed(1) means. While A waits, the worker can run another actor. An eligible child task or other method of this actor can also run during the pause, one at a time. A can later resume on any eligible worker.",
    "At await, the worker becomes available. Has the actor finished handling A? Think about what B is waiting for."
  ],
  [
    "One ordinary Atto actor receives two messages. Without a serial restriction, when can their handlers run at the same time, and which worker threads can run them? (Pick true statements.)",
    [
      "Both handlers can run in parallel if the actor’s pool has enough eligible workers and its limits allow it.",
      "Each handler has its own call stack. The runtime still checks access to the actor’s mutable state.",
      "Shared actors use a common trusted pool. Each isolated actor gets a private pool. Untrusted actors use their tenant’s separate pool.",
      "With only one worker, the second handler can run while the first is suspended.",
      "The actor can borrow idle workers from any tenant’s pool when its own pool is busy.",
      "Each new message gets a dedicated OS thread for the entire handler call."
    ],
    [
      0,
      1,
      2,
      3
    ],
    "Imagine two requests to the same catalog actor. Under Atto’s proposed default, the second can start before the first finishes. With two eligible workers, both can execute at once. With one, they can take turns when one suspends. A serial actor would make the second message wait until the first handler finished.\n\nWhich workers count? Shared actors use a bounded, VM-wide trusted pool. Each isolated actor gets its own private pool when it first needs one. Untrusted actors run in a sandboxed TenantVM with a separate pool for that tenant generation. Idle threads in another pool do not count.\n\nPoolSize is an upper limit, not a reservation. It tracks the healthy workers currently eligible in that pool. If the pool has eight workers but the actor’s budget allows two, at most two can run its code at once. Tenant and system limits can lower that further. Each active handler uses its own stack and quota, and conflicting updates to actor state must wait for safe access.",
    "Suppose the first handler is waiting for a database reply. Could the second make progress with just one worker? What would it take for both to execute at exactly the same instant?"
  ],
  [
    "What does the suspends fnc effect communicate?",
    [
      "The callable may suspend zero or more times; it is not a must-suspend marker or a demand to yield",
      "The callable must suspend at least once before returning",
      "The callable runs on a dedicated native OS thread",
      "The callable requires tracing garbage collection"
    ],
    [0],
    "The susp effect shorthand is a may-suspend effect, not a must-suspend effect. A marked callable may suspend zero or more times before completing; an invocation with no explicit suspension, including an immediately ready operation, is legal and does not need an artificial yield or Future allocation. The static effect remains present because callers and the compiler must reason about resource lifetimes, cancellation, cleanup and borrowing across possible suspension. async fnc and contradictory modifier spellings are target rejections, and backend admission remains separately qualified.",
    "Does the marker require suspension, or merely permit it?"
  ],
  [
    "Why give actors separate heaps? (Pick true statements.)",
    [
      "Limit arbitrary cross-actor mutable aliasing",
      "Localize ownership, borrow and lifetime analysis",
      "Make typed ownership transfer across actor boundaries explicit",
      "Guarantee deadlock-free protocols and the absence of all data races",
      "Require one OS process per actor",
      "Eliminate the need to check message schemas, effects or capabilities"
    ],
    [0, 1, 2],
    "Separate actor heaps restrict arbitrary cross-actor mutable aliases, localize ownership analysis and make typed transfer or sharing explicit. Heap isolation is necessary but not sufficient: protocols can deadlock, host/FFI code and foreign resources still require scrutiny, and typed message, effect and capability checks remain required. Hosting multiple actors in one process is normal; one process per actor is not required.",
    "Think about analysis boundaries and what isolation does not guarantee."
  ],
  [
    "What does checkpoint! aim to support?",
    [
      "Capture recoverable actor state as a consistent checkpoint for later restoration",
      "Delete actor state after each turn",
      "Convert source into JavaScript",
      "Disable supervision during deployment"
    ],
    [0],
    "Checkpointing captures actor state in a recoverable representation. A durable implementation must define consistency, message settlement, schema compatibility and persistence guarantees; saving bytes alone does not ensure recovery. Atto's target durable actor architecture can serialize a versioned actor image (recoverable state and required recovery metadata) to local durable storage, such as SQLite, and persist or replicate it to object-storage buckets such as Amazon S3, S3-compatible storage, Cloudflare R2 or Google Cloud Storage. A supervisor can later retrieve a committed image to restore a crashed or hibernated actor, or recover it on another host. Background uploads must not be confused with confirmed remote durability: the checkpoint is remotely durable only after the required objects and commit metadata have been persisted and verified. Actor images require integrity checks, access controls and compatible code/schema versions; they are not raw process-memory dumps. Restoring or migrating from a checkpoint still requires generation fencing and ownership settlement. This is a design target whose implementation details and backend support must be qualified separately.",
    "Think about recovery after a process stops."
  ],
  [
    "What does migrate! aim to support?",
    [
      "Move actor execution and state under a safe ownership handoff with fencing and message settlement",
      "Duplicate unrestricted writers on two hosts",
      "Remove message ordering and delivery contracts",
      "Force a tracing GC cycle"
    ],
    [0],
    "Migration transfers state and execution responsibility to another location. Fencing, message settlement, recovery and generation checks prevent old and new instances from acting as simultaneous owners. Copying bytes alone is not migration: old authority must be fenced before activation and stale-completion handling is required. Placement migration and hot-upgrade state migration are distinct operations even though both require bounded ownership transitions; implementation and backend support remain target-dependent.",
    "Think about moving ownership and authority, not merely copying bytes."
  ],
  [
    "What is the purpose of incarnation fencing?",
    [
      "Reject stale actor incarnations, references, tickets and continuations after replacement or upgrade",
      "Increase mailbox capacity",
      "Allow an old failed incarnation and its replacement to run together safely",
      "Remove the need for message type checks"
    ],
    [0],
    "Incarnation fencing uses runtime-authenticated identity and nonwrapping generations to reject stale authority. Delayed messages, partitions, crashes, resumed continuations, stale tickets and old references must not let a previous incarnation act as current owner. A restart creates a new incarnation with a fresh generation and heap, fencing old refs, tickets and continuations; a hot upgrade keeps incarnation identity but advances the code generation and fences stale work/leases as required. Fencing does not replace type or protocol checks.",
    "Think about old authority waking after replacement."
  ],
  [
    "Does Atto require one OS process per tenant?",
    [
      "No — one OresVM may supervise many TenantVMs in one OS process, and isolation depends on the validated host/profile controls",
      "Yes — every tenant always requires a separate OS process and hardware VM",
      "No — TenantVMs share all mutable state in one global heap",
      "Yes — one TenantVM and one OS thread per actor"
    ],
    [0],
    "TenantVM terminology defines a logical per-tenant execution and isolation boundary inside one OresVM; one OresVM may supervise many TenantVMs within one OS process. Each tenant incarnation has tenant-private symbols, grants, budgets, actor registry and lifecycle, while approved immutable code may be shared. A separate OS process is not required by the shared-process architecture; an optional OS sandbox can add defense in depth, and native runtime faults or timing side channels remain shared-process risks. Untrusted execution requires an actual validated sandbox boundary and must fail closed if unavailable. TenantVM is a logical boundary, not automatically a hardware VM or source interpreter.",
    "Distinguish an OS process from a logical tenant isolation boundary."
  ],
  [
    "What is Atto's intended compilation model?",
    [
      "AOT compilation before application execution across qualified backends; JVM/.NET host JIT may optimize or instrument execution, but Atto correctness never depends on JIT features or guest runtime compilation fallback",
      "Mandatory interpretation of source and runtime parsing",
      "Mandatory JIT compilation of every guest function before first call",
      "Tracing garbage collection as the primary compilation strategy"
    ],
    [0],
    "Atto targets full AOT compilation, with no mandatory interpreter, eval, runtime source parsing or guest runtime compilation fallback. For JVM and .NET targets, Atto permits the host JIT to optimize already compiled guest code, including inlining, specialization and instrumentation, or support optional metadata tooling. No Atto language correctness property may depend on JIT-specific optimization, speculative assumptions, runtime code generation or a particular JIT tier: ownership, lifetime, effects, actor isolation and observable semantics must hold without those optimizations. A JVM bytecode or .NET IL artifact alone does not establish native AOT qualification: if the host requires JIT compilation to execute it, report that dependency explicitly and do not certify strict native AOT until a supported ahead-of-time execution path is demonstrated. Runtime scheduling and dynamic dispatch are compatible with AOT. AOT and zero-GC qualification are separate, and each backend must supply evidence.",
    "Distinguish ahead-of-time compilation, optional host optimization and dependence on JIT for correctness or execution."
  ],
  [
    "Which are plausible incremental compilation boundaries in Atto?",
    [
      "Packages",
      "Namespace scopes",
      "Actor boundaries with typed message interfaces",
      "Raw source line numbers as the only cache identity",
      "Unvalidated runtime object identities"
    ],
    [0, 1, 2],
    "Package manifests v3 makes the file the parsing and caching unit, with namespace scopes and packages as invalidation units: implementation-only edits avoid rechecks when public interface digests are unchanged, and importers re-check when a provider interface changes. Generated semantic interfaces and Paper 71 propose additional actor-level boundaries, but those remain proposals requiring compiler, proof and loader support. Source line numbers and unvalidated runtime object identities are not stable semantic identities. Changed ABI, ownership, effect or other relevant contracts still invalidate dependents.",
    "Look for scopes with stable public contracts, not physical source layout."
  ],
  [
    "What does the deep-learning computation proposal say about actors, tensors, graphs and kernels?",
    [
      "Actors coordinate coarse-grained execution roles such as expert workers, routing, batching and supervision",
      "Tensors hold numerical data with shape and device placement, graphs represent mathematical dependencies, and kernels execute numerical operations",
      "Moving a tensor between actors or devices needs explicit transfer/share semantics rather than implicit unbounded copying",
      "Do not spawn an actor per neuron, tensor element, graph node or kernel launch; within one device use the GPU execution model",
      "A tensor handle implies a deep copy so aliasing and lifetime can be ignored",
      "The proposal claims current compilers already execute full tensor and autodiff programs"
    ],
    [0, 1, 2, 3],
    "Deep-learning computation v1 is a design proposal: parser, type checker, runtime and backend support are NOT_VERIFIED. It separates concerns: actors coordinate work, tensors hold numerical data, graphs represent mathematical dependencies and kernels execute numerical operations. A tensor handle does not imply deep copy; aliasing and lifetimes are explicit, and moving a tensor across actors or devices requires explicit transfer/share semantics. Fine-grained numerical work stays in the GPU execution model rather than actor-per-element scheduling. The proposal does not require Python at runtime and does not claim current compiler support.",
    "Separate coordination from numerical storage and execution."
  ],
  [
    "When you run atto build, what does the driver do, and where does attoc fit in?",
    [
      "atto build coordinates the build and can invoke attoc to compile the program ahead of time. It creates artifacts without starting the app.",
      "atto build compiles and immediately launches the app. attoc runs only if the app fails to start.",
      "atto build only prepares project files. You must always run attoc yourself to produce an artifact.",
      "atto build deploys an existing artifact. attoc compiles the source when the first actor starts."
    ],
    [
      0
    ],
    "Think of atto build as a wrapper around the build tools. You ask the atto driver to build your project. On a toolchain that uses attoc, the driver can call that compiler for you. The compiler turns source into an artifact, such as a Wasm module, before your program runs.\n\nFor example, the documented Wasm coverage workflow lets you select attoc with the --compiler option. Other backends can use different tools. The spelling atto build --aot is illustrative. Check the selected toolchain for supported flags.\n\nBuilding stops at the artifact. Use atto run when you want the driver to build and launch the program.",
    "Which tool do you ask to manage the build? Which tool turns source into compiled code?"
  ],
  [
  "You change how an Atto pricing actor calculates a discount. How should incremental compilation decide what to rebuild? (Pick true statements.)",
  [
    "Recheck the changed code and reuse cached work whose inputs and dependencies still match.",
    "A caller that only uses the unchanged public interface may keep its compiled code.",
    "If a caller inlined the old formula, rebuild that caller even if the function signature stayed the same.",
    "Changing a message type, borrow rule or suspension effect can require rechecking callers in other packages.",
    "A separate actor heap proves callers never need rechecking when the message protocol changes.",
    "Changing one file always forces every namespace in the package to rebuild."
  ],
  [
    0,
    1,
    2,
    3
  ],
  "Suppose the discount changes from 5% to 10%. A caller that invokes the pricing code can often reuse its own compiled instructions, although the final app may need relinking. A caller that embedded 5% must replace it.\n\nAtto’s design tracks dependencies across files, namespaces and packages. A validated actor message boundary can narrow the work further. The compiler compares the facts each dependent used, including public types, binary layout, effects, ownership and proof assumptions. Reuse stops wherever a relevant fact changed.",
  "If the old 5% discount was copied into a caller’s machine code, would rebuilding only the pricing actor fix it?"
],
  [
    "How does Atto's ownership model address shallow-copy aliasing problems familiar from Go? (Pick true statements.)",
    [
      "Track shared aliases and forbid writes while shared read access exists",
      "copy! creates a shallow fresh root and permits retaining mutable descendants only under verified transactional read-only sharing, rejecting unproved cases",
      "copy!! provides an explicit independently mutable deep copy under DeepCopyable and verified graph-copy rules",
      "Treat every shallow copy as independent mutable storage",
      "Rely on tracing GC to detect and prevent conflicting writes"
    ],
    [0, 1, 2],
    "Go assignments can copy slice descriptors or aggregate fields while retaining references to shared backing storage, and Go does not impose a general static ownership discipline on those aliases. Atto's candidate copy/ownership contract tracks shared read aliases and rejects unverified shallow sharing with E_COPY_SHALLOW_ALIAS instead of silently copying deeply or allowing conflicting mutation. copy! produces a fresh root with verified sharing rules; copy!! is an explicit deep copy requiring separate DeepCopyable capability and verified graph traversal. Garbage collection alone cannot enforce these access rules, and this contract is not yet implemented across compilers.",
    "Copying an outer descriptor is not the same as copying its backing storage."
  ],
  [
    "What does the atto run entry point do, and what is its implementation status?",
    [
      "It is a developer-facing build-and-run launcher that coordinates compilation through the toolchain (attoc where supported) and launches the resulting program; not every proposed CLI option is implemented.",
      "It launches an existing AOT executable only; developers must always invoke attoc separately before using atto run.",
      "It builds and launches the program through attoc, and the current CLI already applies the proposed scheduler-policy configuration and debugger options.",
      "It compiles the program to an AOT artifact but leaves execution to a separate launcher, making atto run equivalent to a compile-only command."
    ],
    [
      0
    ],
    "atto is the developer-facing driver; attoc is the compiler command where implemented. The atto run entry point coordinates the build and launches the resulting program through the selected toolchain. It is reported implemented as a launcher, with raw --compiler-arg passthrough documented. The scheduler-policy schema is proposed and is not consumed by the built CLI; atto run --debugger is also proposed, not shipped. Exact compiler invocation and launch mechanics can vary by target. This is AOT build-and-run, not source interpretation.",
    "Distinguish the developer-facing driver from the compiler, and implemented launcher behavior from proposed CLI options."
  ],
  [
    "Which compiler is described as lightweight Cranelift AOT, actor-free, and intended for serverless lambdas and CLI tools?",
    [
      "atto-source.mini",
      "atto-source.rs",
      "atto-source.java",
      "atto-source.hdl"
    ],
    [0],
    "atto-source.mini is listed as a Cranelift AOT, actor-free compiler intended for lightweight workloads such as serverless lambdas and CLI tools. Contributing notes say actors are rejected pre-IR, a restricted Linux x86_64 scalar bootstrap exists, and no full-language AOT is certified. atto-source.rs is the Rust authored to Wasm browser compiler, atto-source.java targets JVM/GraalVM Native Image, and atto-source.hdl is experimental hardware/RTL work.",
    "Think of the compiler designed for small, actor-free workloads."
  ],
  [
    "Which are suitable use cases for long-running actors? (Pick all that apply.)",
    [
      "Persistent connection management",
      "Durable actor state and recovery",
      "Recoverable, replayable event-driven systems",
      "Stateful workflows and multi-step business processes",
      "Device sessions and industrial control",
      "Agent memory and orchestration",
      "Persistent multiplayer sessions",
      "Guaranteeing exactly-once external effects without an idempotency or transaction protocol",
      "Replacing every stateless function even when no identity is needed"
    ],
    [0, 1, 2, 3, 4, 5, 6],
    "Long-running actors maintain logical identity and state across messages, so they fit connections, workflows, sessions, devices, agents and other stateful or recoverable workloads. Durable variants can checkpoint and recover where implemented. Replay requires event records and deterministic or recorded effects; long lifetime alone does not guarantee durability or exactly-once external effects, which need explicit protocols or idempotency. Stateless functions remain appropriate when no identity or retained state is needed. These are design-target use cases, not a claim that every listed workload is already qualified.",
    "Look for workloads that benefit from retaining identity or state across events."
  ],
  [
    "What is the difference between serial actor execution and single-thread affinity? (Pick true statements.)",
    [
      "Serial admission has a one-live-DATA-receive gate and, under the proposed policy, a hard Fixed(1) carrier ceiling for the actor and its child Tasks",
      "Affinity policies (none, sticky, pinned, dedicated) govern worker placement and are independent of logical message admission",
      "A serial actor may run non-receive methods or child Tasks on its one carrier while its receive is suspended, without executing them simultaneously on another carrier",
      "A pinned or dedicated single-worker actor automatically becomes semantically serial",
      "A serial actor's suspended receive releases its physical carrier while retaining its logical stack, permit and quota",
      "Single-thread affinity guarantees OS CPU pinning and hard real-time behavior"
    ],
    [0, 1, 2, 4],
    "Actor scheduling policy v1 is proposed and not compiler or guest verified. Serial admission is a one-live-DATA-receive gate; the proposed declaration also has a Fixed(1) physical carrier cap covering receive, non-receive methods and child Tasks. Suspended receives release the physical carrier but retain logical state; other methods/Tasks may interleave on that one carrier, never simultaneously on another. Affinity is a separate axis: none, sticky (default soft preference), pinned (one shared nominated worker, not exclusive) and dedicated (exclusive reserved carrier under budget admission). Affinity is scheduler policy, not OS CPU pinning, hard-real-time certification or a security boundary; pinning a worker does not make an actor semantically serial.",
    "Separate logical receive admission from physical worker placement."
  ],
  [
    "What is a TenantVM in Atto? (Pick true statements.)",
    [
      "A logical per-tenant execution and isolation boundary inside one OresVM, owning tenant-private symbols, grants, budgets, actor registry and lifecycle",
      "An identity of tenant principal plus generation plus opaque host-issued authority, not a guest-supplied name or reconstructible ActorRef",
      "A boundary whose guarantees depend on the validated profile; untrusted execution needs a real validated sandbox and fails closed when unavailable",
      "A domain that may coexist with other TenantVMs in one OS process, sharing approved immutable code and runtime infrastructure",
      "Always a separate hardware virtual machine or dedicated OS process",
      "A source interpreter required to execute Atto source",
      "A guarantee that all tenants receive identical isolation regardless of profile",
      "An authority any actor can mint simply by passing the tenant's name"
    ],
    [0, 1, 2, 3],
    "TenantVM is the canonical target term for a per-tenant execution/isolation domain inside an OresVM. One OresVM may supervise many TenantVMs in one OS process; approved immutable code may be shared while tenant-private mappings, grants, budgets, actors and lifecycle stay separate. Identity is (tenant principal, generation, opaque host-issued authority); restarts create a new generation and authority. TenantVM is not automatically a hardware VM, OS process or source interpreter, and a separate OS process is optional defense in depth. Isolation depends on the selected and qualified profile; untrusted execution requires an actual validated boundary and unsupported backends must fail closed. Historical spellings remain compatibility-preserved; this terminology is not backend certification.",
    "Distinguish a logical tenant boundary from a hardware VM, OS process and interpreter."
  ],
  [
    "How does Atto's target design compare with Rust? (Pick true statements.)",
    [
      "Atto intends actor-native primitives, per-incarnation actor heaps and integrated supervision as language and runtime design targets",
      "Atto intends ordinary nonprimitive parameters to be borrowed by default in the opt-in borrow-default profile",
      "Both pursue memory safety without requiring a tracing GC for ordinary ownership, though backend qualification differs",
      "Actor boundaries are proposed as additional incremental analysis and compilation units beyond packages and modules",
      "Rust requires tracing GC for memory safety",
      "Rust cannot implement actors or isolated heaps because of its ownership model",
      "Atto's borrow-default and actor designs are already certified across all compilers"
    ],
    [0, 1, 2, 3],
    "Rust uses ownership and explicit borrowing in its type system without requiring tracing GC, and Rust libraries can implement actor systems and heaps. Atto's target differs by intending actor-native primitives, per-incarnation heaps, supervision and default borrowing for ordinary nonprimitive parameters (an opt-in profile with bounded evidence, not a global production switch). Actor boundaries are proposed additional analysis units. Automatic reclamation without tracing GC is a shared goal, not a unique differentiator, and Atto's designs are not certified across all compilers.",
    "Compare built-in abstractions and shared goals, not what libraries can implement."
  ],
  [
    "What does rebind permit in Atto's opt-in borrow-default profile? (Pick true statements.)",
    [
      "A formal marked rebind may be reassigned locally with set p <- bob;, without changing the caller's binding",
      "Ordinary non-rebind parameters are fixed by default and reject local reassignment",
      "rebind is local parameter rebinding, not caller write-back, and does not grant field mutability or automatically deep-copy an object",
      "set p = bob;, rebind p = bob; and bare p = bob; are accepted spellings for rebinding",
      "mut governs writes through the binding while take! separately governs ownership transfer at entry",
      "rebind participates in overload selection and override compatibility"
    ],
    [0, 1, 2, 4],
    "Implicit argument borrowing v1 is a target for the opt-in borrow-default profile and guest execution is unverified. Parameter bindings are fixed by default; rebind opts an individual body-bearing formal into local reassignment. The canonical operation is set f <- expression; never set f = expression; or rebind f = expression; or bare assignment. rebind belongs to the implementation, not overload selection or override compatibility. mut governs writes through the binding and take! governs entry ownership transfer; rebinding does not grant writable referent authority, promote a loan to ownership, or write back to the caller. The compiler should preserve incoming reference reuse where possible, but no speed advantage is claimed without matched measurement.",
    "Changing which object a local binding refers to differs from mutating the object or caller binding."
  ],
  [
    "How do Rust Send and Sync compare with Atto actor ownership? (Pick true statements.)",
    [
      "Rust Send permits safe transfer of ownership across threads; Sync permits shared references to be used across threads",
      "Atto adds actor heap and typed message boundaries where Sendable is not automatically Serializable",
      "Atto same-tenant messaging applies checked move (take!), frozen sharing (share!) or safe copy, with atomic mailbox rejection rolling back pending transfer",
      "Atto native threads, where permitted, still need synchronization and ownership rules",
      "Separate actor heaps eliminate all need for message type, effect, ownership or capability checks",
      "Rust cannot express isolated heaps or message passing without tracing GC",
      "Serializable alone makes a value safe for cross-tenant delivery without a broker or wire contract"
    ],
    [0, 1, 2, 3],
    "Rust Send and Sync are compile-time thread-safety bounds. Atto adds actor heap isolation and typed message contracts, but same-tenant and cross-tenant transport have distinct rules. Under the proposed execution classes, Sendable is not automatically Serializable: same-tenant messaging uses exclusive move, frozen sharing or safe copy with atomic rejection rollback, while cross-tenant delivery is trusted-broker-only with bounded versioned wire payloads and rejects pointers, mutable aliases, borrowed references, handles and callbacks. Atto native threads still require ownership/synchronization, and a serializable type alone is not cross-tenant authority. This is target semantics, not implementation parity.",
    "A thread boundary is not automatically a tenant wire boundary."
  ],
  [
    "Why might Atto potentially compile faster than Rust? (Pick plausible architectural reasons, not measured results.)",
    [
      "Actor boundaries can localize borrow and ownership analysis",
      "Separate heaps limit cross-actor mutable aliasing and reduce alias obligations crossing the boundary",
      "Stable typed message and interface contracts can reduce incremental invalidation and expose independent work for parallel analysis",
      "Private implementation edits may permit cache reuse or early cutoff when public interface contracts are unchanged",
      "Atto does not need type checking or lifetime safety",
      "Atto has been benchmarked as universally faster than Rust",
      "Actor isolation guarantees zero build time for schema changes"
    ],
    [0, 1, 2, 3],
    "Actor-owned heaps and typed message boundaries can localize ownership analysis and create additional incremental units. Paper 71 and package-model work treat these as potential architectural advantages requiring measurement, not measured general speed advantages over Rust. Rust also has incremental and parallel compilation and package/module boundaries. Changed ABI, effects, ownership or schema contracts still invalidate affected work, and type/lifetime checking remains essential. Any claim of faster builds requires reproducible cold, incremental and schema-change benchmarks.",
    "Consider analysis locality and invalidation, not skipping safety or benchmarks."
  ],
  [
    "What does zero-GC mean in Atto's target design? (Pick true statements.)",
    [
      "The intended model reclaims guest-owned memory through compiler-planned ownership, lifetimes, drops and actor heap lifecycle without requiring a tracing GC",
      "The target is to eliminate dependence on garbage collection across all backends, including JVM, .NET and any OCaml-based backend, using compiler-managed reclamation and qualifying each backend independently",
      "Every allocation must be manually freed by the programmer",
      "Memory leaks are impossible in every program",
      "Actor heap retirement after physical quiescence and payload scrubbing is part of the target reclamation lifecycle"
    ],
    [
      0,
      1,
      4
    ],
    "Atto targets automatic compiler-managed reclamation without dependence on garbage collection, including for runtime bookkeeping and metadata. Ownership and lifetime analysis, compiler-emitted drops, bounded arenas and actor heap retirement provide the intended reclamation mechanisms. JVM and .NET targets must avoid reliance on managed GC and use a supported GC-disabled or equivalent non-collecting execution configuration with bounded, explicitly reclaimed storage. Disabling collection alone is insufficient: allocations must remain safely reclaimable and the runtime must not depend on collector services. An Atto compiler written in OCaml can likewise emit zero-GC AOT programs: OCaml's own compiler-process garbage collector does not imply that generated Atto executables require GC. If a backend instead emits OCaml code or links the OCaml managed runtime, it must eliminate runtime GC dependencies and provide safe alternative reclamation before claiming zero-GC. Existing JVM and .NET implementations may still rely on managed GC; the zero-GC target is not a claim of current backend certification. Each backend must demonstrate the required behavior independently. Zero-GC does not mean manual freeing or guaranteed absence of leaks.",
    "Distinguish automatic compiler-managed reclamation from tracing garbage collection and from manual memory management."
  ],
  [
    "How do tasks, actors and native threads differ in Atto's target model? (Pick true statements.)",
    [
      "Tasks represent units of computation that can suspend and resume",
      "Actors add identity, mailbox, sealed state and supervision semantics",
      "Native threads are OS scheduling resources; actors and tasks use runtime carrier pools rather than owning a thread each",
      "Every actor requires its own dedicated OS thread",
      "Direct native thread creation is intended inside untrusted TenantVMs",
      "Actor serialization, affinity and one-heap-per-incarnation rules are distinct scheduling and ownership constraints"
    ],
    [0, 1, 2, 5],
    "Tasks and actors are logical concurrency abstractions; native threads are physical OS resources managed by the runtime carrier pools. Actors own identity, mailbox, sealed state and supervision, but do not own OS threads by default and need not be pinned to one. Direct native thread creation is not intended inside untrusted TenantVMs, which have no ambient OS access. Serialization, affinity and per-incarnation heaps are separate policies/constraints. This is target architecture with backend-dependent implementation status.",
    "Logical concurrency differs from physical execution resources."
  ],
  [
    "Why distinguish suspending and non-suspending functions? (Pick true statements.)",
    [
      "Suspension may happen zero or more times, so callers and the compiler must reason about resource retention and lifetimes across suspension",
      "Suspension affects cancellation, cleanup and borrow-validity obligations",
      "Execution-effect information must be tracked through callable types, signatures and interfaces",
      "A can-suspend function always yields to the scheduler and always allocates an OS thread",
      "Explicit contracts prevent accidental blocking or suspension and hide nothing from callers",
      "A possibly suspending closure may be assigned to an incompatible nonsuspending callback"
    ],
    [0, 1, 2, 4],
    "The suspends fnc effect marks possible suspension, not mandatory suspension: zero explicit suspensions or an immediately ready operation is legal. Explicit execution/effect information lets callers and compilers reason about resource retention, cancellation, cleanup, borrow validity across await and scheduler behavior, rather than hiding suspension or accidental blocking. Borrowing across await needs pinned-frame/lifetime proof, and a possibly suspending closure cannot be assigned to an incompatible nonsuspending callback. Contract preservation is a target; backend admission is qualified separately.",
    "What must a caller know about borrowed resources when execution may pause?"
  ],
  [
    "Why support callback invocation cardinality contracts? (Pick true statements.)",
    [
      "Express whether a callback may run zero, one or multiple times so ownership and lifetime analysis can reason about captures and cleanup",
      "Prevent repeated consumption of an exclusively owned or linear resource captured by a callback",
      "Account for callbacks that may never run, requiring cleanup or retirement on that path",
      "Inform escape analysis, closure allocation, cancellation and reclamation where the compiler can verify invocation counts",
      "Guarantee every callback runs exactly once by itself",
      "Make Kotlin's callsInPlace or Rust's FnOnce bounds equivalent to a verified global proof",
      "Eliminate the need to specify normal, failure and cancellation paths"
    ],
    [0, 1, 2, 3],
    "Canonical lambda and closure proposals require capture analysis and state that moved values cannot be reused and repeated closure invocation may not duplicate linear resources, so invocation cardinality must respect ownership. Captures must be cleaned up on normal, exceptional and cancellation exits, including callbacks that never run. Cardinality contracts can inform closure placement, lease/lifecycle reclamation and escape analysis, but only when checks cover all normal, failure and cancellation paths; a contract does not guarantee callbacks run exactly once. Kotlin's experimental callsInPlace offers EXACTLY_ONCE, AT_MOST_ONCE and AT_LEAST_ONCE for caller analysis; Rust FnOnce allows at most one consuming call through that bound and may be dropped uncalled. Neither is a general proof of every implementation promise. Atto's integrated verified approach is a target, not an implemented guarantee.",
    "What if a callback captures a resource that can be consumed only once, or may never run?"
  ],
  [
    "What are potential benefits and requirements of hot-upgrading actor implementations and actor-supervisors? (Pick true statements.)",
    [
      "Replace an actor incarnation's code generation while preserving its identity, ActorRefs, supervision links and group memberships",
      "Keep unaffected actors and connections running and reduce deployment disruption",
      "Drain generation-N stacks on generation-N code, then keep or migrate the heap and handle queued mail according to compatibility",
      "Roll back on failed migration because a schema change uses copy-then-switch and leaves the old heap and generation installed",
      "Hot-upgrade ordinary standalone functions, classes, modules and foreign libraries independently",
      "Eliminate compatibility checks for message protocols, schemas, effects, capabilities or shared dependencies",
      "Silently fall back to restart when an upgrade is unsupported or mail conversion fails"
    ],
    [0, 1, 2, 3],
    "Chapter 27 limits current live hot loading and upgrade to actor implementations; a supervisor qualifies only when it is itself an actor. Dynamic linking is not hot loading or live upgrade, and ordinary functions, classes, modules, foreign libraries and runtime subsystems are not independently hot-upgradeable. A supported upgrade freezes admission, drains running/suspended generation-N stacks on generation-N code without rewriting or migrating frames, keeps or migrates the heap via a bounded total migrate CONTROL turn with no I/O or await, publishes code/heap/epoch atomically (copy-then-switch enables rollback), and rejects unconvertible queued mail as a typed failure to the sender. Unsupported targets or non-actor requests fail closed rather than silently restart. Java host Behaviors support some features; compiled source actors fail closed until compiler state schemas exist, and other backends mostly lack it.",
    "Preserve identity while draining old work; distinguish upgrade from restart."
  ],
  [
    "Why can a long-running Atto process contain application and infrastructure actors? (Pick true statements.)",
    [
      "Infrastructure services can themselves be actors using common supervision, typed messaging and lifecycle primitives",
      "Actors can implement routing, storage services, reconciliation, placement and rollout coordination",
      "Isolated tenants may share approved immutable runtime infrastructure in one OresVM or process while keeping tenant-private state and budgets",
      "This architecture can reduce unnecessary deployment boundaries and duplicated runtime overhead as a design target",
      "Every infrastructure component must run in its own OS process",
      "Shared-process hosting guarantees zero native faults and no timing side channels",
      "Combining application and infrastructure actors removes the need for isolation profiles or external storage where durability requires it"
    ],
    [0, 1, 2, 3],
    "Atto's open-infrastructure and actor thesis places application and infrastructure actors in a process or fleet where the same supervision, messaging and lifecycle primitives can manage routing, storage, reconciliation, placement and rollout. Sharing approved immutable runtime code may reduce overhead. This is a design target, not a universal deployment guarantee: distributed fault domains, external durable storage, stronger isolation and host security remain necessary where required, and shared-process native faults or timing side channels are not eliminated. Runbook and qualification evidence are still needed for each deployment.",
    "What if infrastructure itself is implemented with the same actor primitives?"
  ],
  [
    "Why does the Atto ecosystem use many repositories? Select all that apply.",
    [
      "Different AGENTS.md instructions and contexts for different components",
      "Different permissions, security boundaries and ownership",
      "Independent deployment, versioning and release schedules",
      "Avoiding unwieldy monorepo navigation and builds",
      "AI agents and automation can reduce cross-repository coordination costs",
      "Decoupling components that should evolve independently",
      "A shared conformance suite can evolve independently of any one compiler and test several backends against the same examples",
      "Every source file needs its own repository",
      "Multiple repositories automatically eliminate dependency-management problems",
      "If each repository passes its own tests, releases from those repositories are guaranteed to work together"
    ],
    [0, 1, 2, 3, 4, 5, 6],
    "Focused repositories let teams manage permissions, builds, releases and AGENTS.md guidance separately. For example, atto-platform-conformance can publish one test for several compilers. Independent tests can miss a mismatch if a compiler expects a newer runtime. Automation helps coordinate versions and integration tests.",
    "Think about ownership, deployment, context and coupling."
  ],
  [
    "What are downsides of managing many repositories? Select all that apply.",
    [
      "Cross-repository changes may require coordinated pull requests, compatible versions and ordered releases",
      "Dependency version skew and incompatible interfaces",
      "Duplicated CI, configuration and governance maintenance",
      "Harder discovery, cross-repository refactoring and integration testing",
      "More administrative overhead and potential policy drift",
      "Multiple repositories make independent deployment impossible",
      "Every multi-repository system is slower at runtime"
    ],
    [0, 1, 2, 3, 4],
    "Multi-repository architectures trade local autonomy for coordination costs. A change spanning a compiler, runtime and conformance suite may need compatible versions, ordered merges and integration evidence. Automation can mitigate these costs but cannot make separate repository commits atomic. Repository layout alone does not determine runtime performance, and separate repositories do not make independent deployment impossible; they can support it.",
    "Consider a change that must land consistently across several repositories."
  ],
  [
    "Which components are reasonable candidates for consolidation into a focused monorepo? Select all that apply.",
    [
      "Compiler-internal crates and helpers that always change and release together",
      "Tightly coupled scheduler and runtime modules with the same ownership and release lifecycle",
      "Closely related SDK modules sharing a build, version and release cadence",
      "Small infrastructure modules with frequent atomic changes and identical access policy",
      "Public and private infrastructure implementations regardless of access policy",
      "All independent compiler backends simply because they implement Atto",
      "Unrelated services with different owners and deployment schedules"
    ],
    [0, 1, 2, 3],
    "Consolidation candidates should be identified from actual co-change history, dependency cycles, shared build graphs, ownership, access policy and release cadence. Compiler-internal helpers, tightly coupled runtime modules, same-language SDK packages and closely related infrastructure modules may benefit. Independent compiler backends and cross-backend conformance suites can retain separate ownership and qualification boundaries; public and private infrastructure must not be combined in ways that expose private source. These are candidate categories, not approved repository migrations. Nested AGENTS.md and path-scoped CI can preserve local context inside a monorepo.",
    "Look for components that must change atomically and share security and release boundaries."
  ],
  [
    "In 'Atto PL' or 'AttoPL', what does PL stand for?",
    [
      "Programming language",
      "Partial limitation",
      "Parametric lineage",
      "Panda lambda",
      "Privileged loanshark"
    ],
    [0],
    "PL stands for programming language. Atto PL identifies the Atto programming language, distinguishing it from other projects in the broader Atto ecosystem.",
    "Think about what kind of software Atto itself is."
  ],
  [
    "Which are potential target benefits of actor-owned heaps and strict typed actor message boundaries? (Pick true statements; these are design hypotheses, not measured guarantees.)",
    [
      "Localized ownership, borrow and lifetime analysis within each actor heap",
      "Actor-level incremental compilation alongside package and namespace boundaries",
      "Parallel analysis and code generation of independent actor units where dependencies permit",
      "Early cutoff or cache reuse when a private edit leaves public interface fingerprints unchanged",
      "Actor-scoped verification or proof reuse when contracts, assumptions and trusted base are validated",
      "Compatible independent actor upgrades with protocol, schema and fencing checks",
      "Automatic elimination of all data races including host and foreign code",
      "Guaranteed faster cold builds than every other language",
      "Reduced cross-actor mutable aliasing when enforced by compiler and runtime",
      "No need to validate message schemas, effects, capabilities or shared dependencies"
    ],
    [0, 1, 2, 3, 4, 5, 8],
    "Paper 71 presents the actor boundary law as a research and design thesis: the law, artifact identities, proof composition, benchmarks and hot-upgrade results are proposals, not implemented or qualified results. Actor-owned heaps can localize ownership analysis and provide additional compilation boundaries, and typed contracts can support incremental reuse, parallel work, scoped verification and compatible upgrades. Heap isolation alone does not guarantee speed, host/FFI safety or upgrades, and changed message, schema, effect or proof dependencies still require validation and invalidation. These are potential benefits under explicit assumptions, not measured guarantees.",
    "Read potential benefits as hypotheses requiring compiler, proof and loader support."
  ],
  [
    "What must hold for actor-granular compilation, verification and hot deployment to be sound? (Pick true statements.)",
    [
      "No mutable references into another actor heap",
      "Owned transfers, frozen immutable values or explicit capability handles for cross-actor sharing",
      "Typed, versioned message protocols with matching effects and capabilities",
      "Separate fingerprints and dependencies for API, ABI, implementation, embedding, effects, ownership and proof",
      "Dependency cycles handled as strongly connected components or by validated joint analysis where necessary",
      "Explicit versioned shared dependencies and foreign-code boundaries",
      "Proof certificates keyed to code, contracts, assumptions and trusted base, with valid composition",
      "Protocol and state compatibility, migration, queued-mail disposition and generation fencing on upgrade",
      "Unrestricted cross-actor specialization without dependency tracking",
      "Treating every private edit as a guaranteed zero-cost rebuild"
    ],
    [0, 1, 2, 3, 4, 5, 6, 7],
    "Separate heaps are necessary but not sufficient. Sound actor-granular compilation requires enforced sendability, no mutable cross-actor references, typed versioned protocols and matching effects/capabilities, plus dependency tracking across API, ABI, implementation, embedding, effects, ownership and proof. Cycles may need SCC or joint analysis; shared dependencies and foreign code must be versioned and bounded; proofs are reusable only when code, contracts, assumptions and trusted base match. Upgrades need compatible protocol/state, migration and fencing, and cross-boundary specialization must not silently bypass invalidation. All of this is proposal-level design, not demonstrated compiler/proof implementation.",
    "Look for enforceable boundaries and explicit dependencies, not unconditional performance promises."
  ],
  [
    "Which measurements would substantiate the claim that isolation is the build system? (Pick true statements; the claim is a research hypothesis.)",
    [
      "Number of actors recompiled after one private handler edit",
      "Number of downstream actors re-typechecked or re-verified",
      "Proof certificates reused versus rechecked, with validity assumptions",
      "Incremental rebuild latency at p50 and p95, including linking and deployment",
      "Live upgrade latency, compatibility outcome and message loss or rejection under a defined workload",
      "Exact affected protocol and interface dependencies after a schema change",
      "Cold-build time and artifact size alongside incremental results",
      "Reproducible comparison against relevant language and runtime baselines",
      "A claim that every actor is always independently deployable",
      "Counting repository stars as proof of compiler speed"
    ],
    [0, 1, 2, 3, 4, 5, 6, 7],
    "A useful benchmark would use a large typed actor graph, change one private handler, and measure whether only that actor rebuilds and re-verifies while other results are reused. Then change a schema and measure the actual invalidation set. Report cold builds, linking, runtime versions, workload, delivery guarantees and reproducible baselines. Paper 71's one-actor rebuild and zero-message-loss upgrade are targets to demonstrate, not established results; repository stars and universal deployability assertions are not measurements.",
    "Prefer reproducible measurements of the actual edit-to-deployment path."
  ],
  [
    "How is Atto application code organized at the manifest and namespace level? (Pick true statements.)",
    [
      "A package is a folder with exactly one manifest; a nested manifest starts a new package",
      "Packages own namespaces and incremental cache domains; a namespace is a compile-time scope inside exactly one package",
      "Applications, libraries and CLI tools are all package kinds with different importability and entry-point rules",
      "Modules are intended to organize declarations and implementations such as actors, functions and types; the module hierarchy is a design description, not a verified implementation invariant",
      "File-local namespace scope is the default; being in a package does not by itself enroll a file in a shared namespace",
      "Every namespace must be a separate application",
      "Every module must run in a separate OS process",
      "Logical code organization and runtime actor isolation are the same boundary"
    ],
    [0, 1, 2, 3, 4],
    "Package manifests and namespace scopes v3 defines a package as a folder holding exactly one manifest; a nested manifest starts a new package. All three kinds (app .atto.toml, library .atto.pkg.toml, CLI .atto.cli.toml) are packages that own namespaces, package identity, pub[pkg] visibility and incremental cache domains; only libraries are importable and entry points differ. Namespaces never span packages. File-local scope remains the default, and bare use default namespace; now means the package-root namespace, not file-local as in v2; use folder namespace; uses the full package-relative folder path and does not recurse. The application to package to namespace to module hierarchy is an intended teaching model, while actor isolation is a separate runtime and semantic boundary. Java reports implementation of v3 parser/layout/invalidation, with app/CLI import rejection not yet enforced; other backends are NOT_EXECUTED.",
    "Think from a folder manifest down to namespace scope and module declarations."
  ],
  [
    "How do Atto modules and packages compare with Rust modules and packages? (Pick true statements.)",
    [
      "Both languages use modules to organize code and declarations",
      "Rust modules form a crate-rooted tree and may be declared inline or loaded from source files",
      "A Rust Cargo package may contain a library crate plus one or more binary crates",
      "Atto's intended hierarchy distinguishes applications, packages, namespaces and modules, with packages owning namespace scopes and only library packages importable",
      "Atto modules automatically create isolated actor heaps",
      "Rust modules cannot contain functions or types",
      "Rust lacks incremental or parallel compilation, which only Atto proposes",
      "Atto actor boundaries are proposed as an additional analysis and ownership boundary beyond code organization"
    ],
    [0, 1, 2, 3, 7],
    "Both ecosystems organize code with modules. Rust uses a crate-rooted module tree with inline or file-backed modules; a Cargo package can contain a library crate and binary crates. Atto's v3 package model defines app, library and CLI packages with package-owned namespace scopes, and the intended hierarchy places modules inside namespaces inside packages. Actor isolation is a separate semantic boundary, not a property of every module, and Atto actor-granular analysis is a design proposal. Rust also supports incremental and parallel compilation; the hoped-for Atto difference is actor-granular analysis, not exclusive access to those techniques. Atto hierarchy is a design description, not verified implementation parity.",
    "Compare code organization with package boundaries, runtime isolation and compilation models."
  ],
  [
    "How do Atto's v3 package manifests compare with manifests in other languages? (Pick true statements.)",
    [
      ".atto.toml declares an application/project package with entrypoints.main and is not importable by other packages",
      ".atto.pkg.toml declares an importable library or SDK package with no runnable entry",
      ".atto.cli.toml declares a CLI command package with cli.name and is not importable",
      "Exactly one manifest is allowed per package folder; nested manifests start new packages; all kinds own namespaces and incremental cache domains",
      "Java reports implementation of manifest/scope support, while rejecting imports of app/CLI packages is not yet enforced; other backends are NOT_EXECUTED",
      "Node.js package.json, Rust Cargo.toml and Go go.mod describe package or module metadata and dependencies with ecosystem-specific semantics",
      "All these manifest formats have identical semantics",
      "Every Atto package manifest must describe an independently running application"
    ],
    [0, 1, 2, 3, 4, 5],
    "Package manifests and namespace scopes v3 defines three package kinds: .atto.toml for an app/project with [entrypoints].main; .atto.pkg.toml for an importable library/SDK with no runnable entry; .atto.cli.toml for a CLI command with [cli].name. Exactly one manifest is allowed per package folder, two or more are ambiguous, and nested manifests start new packages. Only libraries are importable; app/CLI import rejection is reported not-yet-enforced on Java, and other backends are NOT_EXECUTED. All three own namespaces and incremental cache domains. package.json, Cargo.toml and go.mod have their own ecosystem semantics and are not identical. Source: atto-spec language/package-manifests-and-namespace-scopes-v3.md.",
    "Distinguish manifest kind, importability and entry point instead of assuming one universal manifest."
  ],
  [
  "Suppose OresVM workers frequently read a shared routing table and updates are rare. How would Left-Right compare with a mutex or a reader-writer lock here? (Pick true statements.)",
  [
    "A single mutex around each lookup lets only one worker use the table at a time.",
    "A reader-writer lock allows parallel lookups, but an update needs exclusive access.",
    "With Left-Right, workers read the published table while one writer updates the other copy.",
    "After switching readers to the new copy, the writer must let earlier readers finish before modifying the old copy.",
    "Left-Right lets a worker bypass actor state checks and read another actor’s private heap.",
    "The writer can update both copies immediately because lookups are read-only."
  ],
  [
    0,
    1,
    2,
    3
  ],
  "Imagine a route moves from host A to host B. With Left-Right, a writer edits the inactive table and publishes it. New lookups see B. A worker already reading the old table can finish seeing A. The writer waits for those readers to leave before bringing the old table up to date.\n\nThat can keep lookups moving during updates, at the cost of two copies and extra writer work. This is an illustrative use for a shared host snapshot. Atto’s actor state and delivery permissions still need their own checks.",
  "A worker is still looking up a route when the writer publishes a replacement. Which table is safe to change?"
],
  [
    "What does the proposed grouped actor spawn surface require for schedule, resources and init options? (Pick true statements.)",
    [
      "Options are evaluated once in caller context in lexical order; admission validates closed key schemas, authority, limits and init data before publishing readiness",
      "Resource requests are positive checked integers for bytes or messages; malformed, overflowed, zero, negative or unsupported requests fail closed rather than being silently clamped or granted",
      "The init section requires an actor-declared nominal typed startup schema; take_init is a proposed compiler-owned one-shot accessor valid only in that incarnation's authenticated init body",
      "Startup is transactional: failure or cancellation before publication reclaims reservations, payloads, stacks and mailbox exactly once and never exposes a partially initialized actor as ready",
      "Spawn options may raise declaration caps, downgrade isolation or confer new host capabilities",
      "Init payload may carry unchecked mutable aliases, escaping loans or foreign raw pointers into another actor's heap",
      "A bare or await spawn may run receive handlers before initialization finishes"
    ],
    [0, 1, 2, 3],
    "Grouped actor spawn options v1 has a user-approved caller surface (spawn ... with { schedule { ... } resources { ... } init { ... } }), while the detailed semantics remain proposed for review and are NOT compiler or runtime verified. Each section occurs at most once; unknown sections/keys, duplicates, missing required init fields, invalid types and unsupported targets fail closed. Expressions run once in lexical order. Resource limits are authoritative; options never raise caps, weaken confinement or confer capabilities. Init uses a declared nominal schema with required v1 fields and self.take_init(), which is one-shot, compiler-owned and invalid in helpers, receives, tasks, supervisors, foreign actors or after initialization. Failure before publication fences, cleans up exactly once and settles readiness; DATA never executes before ready. await spawn waits for successful initialization/readiness, not termination. No reflection or runtime source evaluation is allowed.",
    "Check option evaluation, authority, resource limits and the one-shot init boundary."
  ],
  [
    "Which statements about Atto's proposed actor execution classes and trust domains are correct? (Pick true statements.)",
    [
      "The declared domain is shared (default), isolated or untrusted; serial is a concurrency modifier and does not confer confinement",
      "shared gives actor-private mutable state on a shared pool but is not a hostile-code sandbox; isolated adds scheduling separation, not by itself hostile memory confinement",
      "untrusted requires an independently validated sandbox boundary and fails closed with UNSUPPORTED or DENIED when unavailable rather than running unconfined on a trusted pool",
      "The declared domain is only a request: the host-authenticated principal floor is authoritative and cannot be raised by annotations, metadata, casts, traits or spawning",
      "Serializable alone makes a value safe for cross-tenant delivery without broker authorization or wire validation",
      "A compiled artifact's signed metadata alone grants live runtime authority without host admission",
      "An untrusted guest has ambient filesystem, raw socket, FFI and environment access by default"
    ],
    [0, 1, 2, 3],
    "Actor execution classes v1 is proposed normative syntax/semantics, not parser, compiler or guest execution evidence. Every actor declares exactly one domain: shared (default), isolated or untrusted; serial only limits concurrency and does not confer confinement. Shared uses a bounded VM-wide trusted carrier pool; isolated requests a private actor pool subject to quota but is not by itself a hostile memory boundary; untrusted requires an independently enforced sandbox and fails closed if unavailable, never silently downgrading to a trusted pool. The host-authenticated principal floor is authoritative: guest declarations, artifact metadata, ActorRef casts, traits and spawning cannot raise it. Cross-tenant delivery is broker-only with bounded versioned wire payloads, and untrusted guests have no ambient OS I/O or FFI; socket access is default-deny and brokered. Sendable is not automatically Serializable.",
    "Separate scheduling policy, declared domain requests and host-enforced trust."
  ],
  [
    "During a proposed actor hot upgrade from generation N to N+1, what happens to stacks, heaps and queued mail? (Pick true statements.)",
    [
      "Running and suspended generation-N invocations drain and finish on generation-N code; stacks are never rewritten or migrated, and timeout policy may cancel at safepoints or roll back",
      "If state schemas differ, a compiler-checked migrate(N -> N+1) runs as one CONTROL turn after drain, total and bounded with no I/O or await, writing a new heap",
      "The switch publishes new code, heap and epoch atomically after drain; failed or over-budget migration leaves generation N and its unchanged old heap installed, retires the new heap and allows rollback",
      "Queued generation-N mail is delivered only if its message type is unchanged or a declared migration converts it; unconvertible mail is rejected to the sender as a typed failure, never silently dropped or delivered against the wrong type",
      "Stacks are migrated frame-by-frame onto generation N+1 code while old continuations resume",
      "A failed migration may leave the actor on a half-upgraded heap mixing old and new layouts",
      "Hot upgrade is permitted for arbitrary standalone functions, classes, modules and foreign libraries independently"
    ],
    [0, 1, 2, 3],
    "Chapter 27 hot upgrade freezes new generation-N admission, drains running/suspended invocations on generation-N code without migrating or rewriting frames, and only then handles state. Identical schemas keep the heap; differing schemas invoke a compiler-checked total bounded migrate(N -> N+1) CONTROL turn with no I/O or await, translating actor-relative offsets into a new heap. Copy-then-switch publishes new code, heap and epoch atomically; failure or budget overrun rolls back and retires the new heap. Unconvertible queued mail is rejected with a typed failure to the sender. Only actor implementations (and actor-supervisors) are eligible; dynamic linking is not hot loading, and ordinary functions/classes/modules are not independently hot-upgradeable. Java host Behaviors support some upgrade features, compiled source actors fail closed until state schemas exist, and other backends mostly lack it.",
    "Drain old stacks, migrate with copy-then-switch, and classify queued mail explicitly."
  ],
  [
    "Under the candidate copy and ownership contract, what happens for val b = copy! a; when a has mutable nested descendants whose read-only sharing cannot be verified? (Pick true statements.)",
    [
      "copy! is shallow: it creates a fresh concrete root and copies immediate fields, not an automatic deep graph",
      "Retaining mutable descendants by sharing requires verified transactional read-only sharing across every alias; otherwise the compiler rejects with E_COPY_SHALLOW_ALIAS",
      "copy! is never silently upgraded to copy!! or copy-on-write merely because shallow sharing is unsafe",
      "copy!! requires explicit DeepCopyable consent and a verified graph-copy plan preserving internal aliasing and cycles where supported, with rollback on failure",
      "Copyable and DeepCopyable are the same single capability, so copy! always implies deep-copy consent",
      "A failed copy! returns a partial object whose mutable descendants alias the source",
      "copy!! may reuse one shared mutable object across the source and all recipients to save memory"
    ],
    [0, 1, 2, 3],
    "Copyable ownership v1 is a candidate contract, NOT implemented across compilers. copy! is shallow: it evaluates its operand once, creates a fresh concrete root and copies immediate fields (embedded values by value; immutable references may be reused). Mutable descendants may be retained only by verified transactional conversion to transitively read-only sharing across every alias; unfreezable or unproved edges reject with E_COPY_SHALLOW_ALIAS. Do not silently change copy! into copy!! or copy-on-write. copy!! is an explicit opt-in deep copy requiring DeepCopyable, using one invocation-wide copy context/memo to preserve repeated references and cycles where a verified graph copier is admitted, with rollback releasing unpublished allocations on failure. Copyable and DeepCopyable are separate capabilities; failed operations never expose partial aliasing graphs, and mutable graphs are never shared across recipients.",
    "Fresh outer root is not automatic deep copy; unverified mutable sharing fails closed."
  ],
  [
    "Which statements about generated semantic interfaces and caching are correct under the proposal? (Pick true statements.)",
    [
      ".attoh is a generated human-readable semantic interface report and .attoi is canonical generated semantic metadata derived from resolved declarations, not a textual source scan",
      "Source is authoritative; .attoh is not independently editable source and its text is never trusted metadata or a cache key",
      "Fingerprints separate API, ABI, embedding, implementation, effects, ownership and proof dependencies, using domain-separated versioned SHA-256 over canonical fields; a digest alone is not provenance",
      "The report-only scalar pilot is diagnostic-only and is not .attoi, ABI metadata, an effect proof, a cache key or a linker input",
      "A matching interface digest authenticates the publisher and proves dynamic-loader compatibility by itself",
      "Static, dynamic and hybrid linking are tied to compilation granularity, and dynamic AOT requires JIT",
      "Private body edits always invalidate every importer regardless of dependency witnesses"
    ],
    [0, 1, 2, 3],
    "Generated semantic interfaces v1 is a candidate proposal with no backend or AOT certification. Source is authoritative; a compiler emits .attoh as a generated human-readable report and .attoi as canonical semantic metadata from resolved declarations, covering exports, transitive type identities, ordered parameters/defaults, generics, constants, ownership/lifetimes, effects, actor protocols and capabilities. Missing coverage is explicitly unsupported, never inferred absent. .attoh is never accepted as trusted metadata or a cache key. Versioned domain-separated SHA-256 fingerprints separate API, ABI, implementation, embedding, effects, ownership and proof dependencies; a digest is not publisher authentication. Static/dynamic/hybrid linking is independent of compilation granularity, and unchanged ABI does not prove behavior equivalence. The scalar report-only pilot is diagnostic-only and is not .attoi, ABI/effect metadata, a cache key or linker input. All compiler profiles remain NOT_EXECUTED until demonstrated.",
    "Trust source and resolved declarations, not a generated report or a bare digest."
  ],
  [
    "When an actor generation panics under the proposed supervision contract, what happens? (Pick true statements.)",
    [
      "panic is not catchable or locally recoverable; it produces one fatal CONTROL notification for that actor_id, generation and failure_epoch to the immediate supervisor, independent of DATA mailbox capacity",
      "The supervisor receives an immutable capability-reduced ActorFailure snapshot, not the failed actor's Error pointer, mutable state, closure or stack; it may stop, restart, escalate or apply bounded policy",
      "The failed actor cannot run on_panic as a local catch, mask state, continue the interrupted turn or revive the dead generation; siblings continue unless policy says otherwise",
      "A restart uses a fresh generation, clean heap or state and new stacks; old-generation references, tickets and in-flight messages are rejected, and supervision authority cannot be obtained by casting ActorRef",
      "A parent actor's ordinary catch or DATA receive can intercept a child's panic across the actor boundary",
      "A supervisor handler that panics may recursively invoke itself in the same generation to retry immediately",
      "A full DATA mailbox may drop the failure notice, and a failed child may reuse its old mutable heap after quiescence"
    ],
    [0, 1, 2, 3],
    "Actor failures and supervision v1 is a proposed normative contract, not compiled guest evidence. Panic cannot be caught or recovered by ordinary language constructs: the runtime snapshots a bounded failure record before disposing the continuation/arena, then admits exactly one fatal CONTROL notification for that actor_id/generation/failure_epoch to the immediate supervisor, independent of DATA capacity. The supervisor's on_panic is a supervisor-owned CONTROL handler receiving a capability-reduced immutable snapshot, not the failed actor's Error, state, closure or stack. A failed actor cannot revive its generation or mask its state. Siblings continue unless policy spans them; parent DATA/catch cannot intercept child panic. Restart creates a fresh generation, clean state and heap, fences old refs/tickets/continuations and requires quiescence/cleanup; supervision authority never comes from ActorRef casts. A supervisor whose handler panics is not recursively reinvoked in the same generation; it fails and sends at most one new CONTROL notice to the next authoritative supervisor. Cleanup-incomplete failures remain published while resources stay quarantined.",
    "Panic is terminal CONTROL, not a local catch; restart fences the old generation."
  ],
  [
    "How do Sendable and Serializable differ in Atto's proposed actor model? (Pick true statements.)",
    [
      "Same-tenant messaging uses ownership-based sendability with checked move (take!), frozen sharing (share!) or safe copy; Sendable is not automatically Serializable",
      "Cross-tenant delivery is trusted-broker-only with bounded versioned wire representations; Serializable alone does not make a value cross-tenant safe",
      "Native pointers, mutable graph aliases, borrowed references, file or socket handles and executable callbacks are rejected in cross-tenant wire payloads",
      "A compiler-verified or derived TenantWire, if introduced, must cover a closed safe payload graph rather than an unchecked user escape hatch",
      "Any type can serialize arbitrary host objects and reflectively reconstruct them cross-tenant without a wire schema",
      "Sending a value to another actor implicitly performs copy!! or grants access to the sender's private mutable heap",
      "Sendability allows bypassing actor isolation and checked state-loan rules within the same TenantVM"
    ],
    [0, 1, 2, 3],
    "Actor execution classes v1 states that Sendable is not automatically Serializable. Same-tenant messaging uses checked exclusive move (take!), frozen sharing (share!), or safe copy under the ownership model, with atomic mailbox rejection rolling back pending transfer. Cross-tenant delivery is trusted-broker-only with bounded versioned wire representations and quotas; Serializable alone does not make a value cross-tenant safe. Native pointers, mutable graph aliases, borrowed references, file/socket handles and executable callbacks are rejected. A future TenantWire must be compiler-verified or derived for a closed safe payload graph, not a user escape hatch. Sending does not implicitly deep-copy or grant access to sender-private mutable allocation; callers choose take!, copy!! or explicitly safe sharing. These are proposed semantics, not implementation evidence.",
    "Same-tenant ownership transfer is not the same as cross-tenant qualification."
  ],
  [
    "Under package manifests and namespace scopes v3, which defaults and scope rules apply? (Pick true statements.)",
    [
      "Omitted namespace headers and use file namespace give each source unit file-local scope; being in a package does not by itself enroll a file in a shared namespace",
      "Bare use default namespace; now joins the package-root namespace, the same as use namespace <package-name>;, rather than the file-local scope of v2",
      "A namespace belongs to exactly one package; nested manifests start a new package and cut namespace scope at the package boundary",
      "The invalidation unit is the namespace scope; implementation-only edits leave dependents alone when public interface digests are unchanged, with early cutoff only for portable public surfaces",
      "Folder namespace scope is the leaf folder name only and recursively includes all subfolders",
      "Any package kind, including app, library and CLI, may be imported by other packages",
      "The v3 rules are implemented and verified identically on all backends"
    ],
    [0, 1, 2, 3],
    "Package manifests and namespace scopes v3 is a TARGET (2026-11-29) changing v2's bare use default namespace; meaning to the package-root namespace, named after the package with hyphens spelled as underscores. Omitted and use file namespace; remain file-local, and being in a package never enrolls a file in a shared scope by itself. Namespaces live in exactly one package; nested manifests start a new package and cut the scope. Folder namespaces use the full package-relative path and do not recurse into subfolders. Parsing/caching is per file, with namespace/package invalidation, implementation-only early cutoff and import invalidation; early cutoff beyond that is limited to portable public surfaces. Only library packages are importable; only app/CLI build runnable entry points. Java reports implementation of parser/layout/scope-aware invalidation and atto.* library headers, with app/CLI import rejection not yet enforced; LLVM, Rust, .NET, JS, Cranelift and Forge are NOT_EXECUTED.",
    "Remember the v3 change to bare default namespace and the file-local default."
  ],
  [
    "Which mechanisms does Atto's target design use to avoid memory leaks without a tracing collector for guest objects? (Pick true statements.)",
    [
      "Short-lived owned class values use compiler-generated drop glue on every scope/CFG exit, including return, error, cancellation and partial construction, while scratch regions reset at turn/task boundaries",
      "An actor incarnation owns a private arena/heap; retirement waits for physical quiescence, runs eligible resource drops, scrubs payload and bulk-releases slabs, so cycles in a dead actor heap need no tracing walk",
      "In the proposed retirement contract, non-heap resources are recorded before publication in a control-plane per-incarnation ledger and released exactly once across clean and unclean paths",
      "Cancellation or a timeout is not proof that physical I/O, FFI or DMA stopped; pinned storage stays charged or quarantined until the pin actually releases rather than being freed on timeout",
      "Guests may create arbitrary strong cycles in a live heap and rely on a tracing collector to reclaim them automatically",
      "A live loan or defer crossing actor retirement is harmless because generation checks make stale raw host pointers safe",
      "A panic may skip runtime ledger release whenever the actor heap was corrupted, and clean stops need a separate leak-prone cleanup path",
      "Zero tracing GC for guest objects proves the whole host process runs no garbage collector and performs no allocations"
    ],
    [0, 1, 2, 3],
    "Chapters 04, 25 and 27 specify deterministic compiler/scheduler-directed cleanup: drop glue for owned values on every controlled exit, turn-scoped scratch reset, actor-private arenas with quiescent retirement and bulk release, and no tracing collector for guest payloads. The per-incarnation control-plane resource ledger, shared RETIRING path, zero-crossing quiescence and QUARANTINED pinned storage come from the proposed actor-incarnation-retirement draft, which is explicitly not adopted or executed. A dead actor's cycles are irrelevant because its slabs are bulk-released, but a live heap gets no cycle-collecting tracing promise; shared/frozen lifetimes need their own counted/fenced policy. Timeouts do not prove physical quiescence, and host GC or host allocations may still exist.",
    "Think per-exit drops, turn scratch, actor bulk retirement, explicit resource ledger and unresolved pins."
  ],
  [
    "Under the proposed actor-incarnation retirement contract, how are clean stops, panics, cancellation and leftover resources handled? (Pick true statements.)",
    [
      "A trusted runtime reaper, not guest supervisor code, performs retirement; the supervisor only chooses restart, escalate or stop, and a dead supervisor's subtree is still retired without running that supervisor's guest code",
      "Clean and unclean terminal causes converge on the same RETIRING path; RETIRING fences the incarnation and releases remaining ledger entries in reverse acquisition order without trusting a panic-corrupted heap",
      "LOGICALLY_RETIRED fences old refs, tickets and continuations so a restart may proceed; PHYSICALLY_RETIRED waits for quiescence counters to reach zero, scrubs payload, releases slabs and refunds the budget exactly once",
      "If a drain or cleanup deadline expires with a pin or native callback outstanding, the incarnation becomes QUARANTINED: pinned slabs stay mapped and charged, and get_done reports an explicit constrained outcome rather than success",
      "Quiescence counters trigger one RECLAMATION work item on a zero crossing, but the runtime must poll continuously and carriers must block until counters reach zero",
      "The reaper reads the actor heap to discover which resources to release even after a panic, so a corrupted heap schema is trusted",
      "A restart can ignore the retiring account's still-charged bytes and overcommit the heap budget because logical retirement already happened",
      "A timeout immediately frees pinned slab storage even when DMA or FFI completion is still outstanding"
    ],
    [0, 1, 2, 3],
    "Actor incarnation retirement and reclamation v1 is a PROPOSED DRAFT (2026-12-18), not adopted, normative or executed. It places reclamation in trusted runtime CONTROL/RECLAMATION code, never in a supervisor that may be dead, escalating or compromised. One RETIRING path handles clean stop, throw/raise, cancel/deadline/budget and panic; the reaper fences generations, disposes mail, sweeps a control-plane resource ledger in reverse order and never reads a panic-corrupted heap. Logical retirement allows restart while physical retirement waits for active invocations, tasks, loans, I/O pins and native callbacks to reach zero via zero-crossing wakeups, not polling or blocked carriers. Pinned storage at deadline is quarantined, not freed, and remains charged; the bounded model proves only its abstract invariants, not backend implementation.",
    "Separate logical from physical retirement, policy from mechanism, and timeout from quiescence."
  ],
  [
    "Under Atto's target cooperative deadlock rules, which compile-time and runtime behaviors are specified? (Pick true statements.)",
    [
      "Compile time rejects suspension under a live mutex guard, including rt cooperate, a syntactically ready await and calls with unproved parking effects, and rejects statically established self-requests whose reply needs a later turn of the same serial actor",
      "Compile time rejects nested acquisition unless the backend implements and checks a deadlock-safe ordering contract; unsupported wait features fail before emitting an executable artifact",
      "A pending wait records an edge from a logical execution (authenticated with its scheduler/isolation domain and incarnation, not an OS thread or reusable actor slot) to the execution whose mandatory action is required, and rejects a cycle-closing wait with DeadlockDetectedError",
      "Detection works even while unrelated runnable work continues because it follows the dependency graph rather than waiting for the whole scheduler to go idle; a timeout or empty ready queue is not a deadlock proof",
      "A serial actor can safely make a blocking self-call that waits for a reply from its own later turn when no mutex is involved",
      "Tracking carrier thread IDs and reusable worker slots is sufficient identity for the wait graph",
      "A timer, an externally completed Future or a select with an independent completion alternative creates a mandatory dependency edge for the v1 cycle proof",
      "The v1 rule certifies liveness, fairness, remote-actor progress and arbitrary native or foreign locks as deadlock free"
    ],
    [0, 1, 2, 3],
    "Cooperative deadlock detection v1 is a TARGET contract whose backend and wait-kind support is evidence-gated. Compile-time rules reject suspension under a live mutex guard, unverified nested acquisition and statically established serial-actor self-request cycles before artifact emission. Runtime admission tracks only authoritative mandatory producers using logical execution identity plus domain and incarnation, checks the new edge under the arbitration that publishes the wait, and rejects a cycle with DeadlockDetectedError while unrelated work may still run. Handoff or dependency changes revalidate edges; grant, completion, cancellation, timeout, STOP and failed admission remove them. Only mandatory dependencies enter the proof: timers, external futures, unknown channel peers and alternatives may still wake, and timeouts or empty queues prove nothing. The contract does not certify liveness, fairness, remote actors or arbitrary native/foreign locks.",
    "Compile-time guards, logical wait graph, mandatory edges only, and explicit liveness limits."
  ],
  [
    "Which statements about livelock, progress proofs and fairness are correct under Atto's explicit-concurrency progress contract? (Pick true statements.)",
    [
      "A reachable closed runnable class with no semantic progress witnesses a livelock trap; a reachable nonproductive cycle with an exit may livelock under unfair scheduling; proving every admissible execution settles or produces progress is a third, stronger claim",
      "Absence of a closed trap does not by itself prove universal progress, and a bounded finite-model result does not prove arbitrary Atto programs or every backend",
      "A well-founded rank decreasing on every nonproductive transition can certify bounded internal work; when rank decreases only on eligible steps, separately stated scheduler/environment fairness assumptions are required and do not cover external services",
      "A strict resource-rank or lock-order certificate only proves acyclicity of represented mandatory dependencies; system liveness also needs enabled completion sources, no abandoned linear obligations and non-parking executor admission",
      "If no closed deadlock state is reachable, every execution is guaranteed to terminate or produce the required progress",
      "Acyclic lock ordering alone is a complete system liveness certificate for arbitrary actor programs",
      "A timeout or long wait proves that useful work is progressing, and cancellation is proof of physical retirement",
      "Cooperative yields alone stop any noncooperative infinite loop, so untrusted execution needs no enforceable termination mechanism"
    ],
    [0, 1, 2, 3],
    "Explicit concurrency, ownership and progress v1 is an OWNER-DIRECTED TARGET (2026-12-13), with compiler and guest conformance NOT_EXECUTED. It distinguishes a reachable closed trap with no progress, a nonproductive cycle with an exit that may livelock under unfair scheduling, and a proof that every admissible execution eventually settles or progresses; excluding the first does not establish the third. A well-founded rank gives bounded internal work or, with stated fairness, progress under eligibility assumptions. Resource ranks exclude represented mandatory cycles only; liveness also requires enabled producers, no abandoned linear obligations and non-parking admission. Timeouts, empty queues, cancellation and cooperative yields are not proofs of progress, physical retirement or containment of hostile noncooperative loops; model checks remain bounded evidence, not universal verification.",
    "Distinguish traps, unfair cycles and universal progress, then state fairness and production assumptions."
  ],
  [
    "Under the candidate correctness-by-construction charter, which statements about compiler phases and proof obligations are correct? (Pick true statements.)",
    [
      "Every accepted safe program still needs mandatory baseline checks including name/type resolution, ownership and borrow validity, exhaustive required matches, actor isolation and capability/permission checks; a verification profile cannot relax them",
      "Phase boundaries are explicit from parsed AST through resolved AST, typed HIR, ownership MIR, verified MIR and target IR; recovery nodes, unresolved references and unknown facts cannot reach codegen, and verified MIR is issued by the validator and invalidated by mutation",
      "Linear resources require a disposition on every admitted exit including error and cancellation; joins require agreeing or explicitly reconciled ownership states, and loops need inductive invariants rather than a single-path check",
      "A backend that cannot check or lower a required property must reject rather than silently weaken the contract; proofs required for an operation fail closed on unknown or timeout, and a proof-required check cannot be left unchecked",
      "A proof certificate stays valid after source, contracts, ownership facts or target semantics are mutated, so cache invalidation is unnecessary",
      "A self-asserted pass receipt from a model or compiler proves target-code refinement and all backends without independent validation",
      "Runtime checks make an unchecked optimizer transformation safe without independent translation validation or a scoped conservative fallback",
      "The charter itself certifies that all compiler phases and backend parity are already implemented"
    ],
    [0, 1, 2, 3],
    "Correctness by construction v1 is a candidate cross-cutting charter, not a grammar amendment or implementation certificate. It preserves the mandatory checked baseline and specifies phase admission: parsed AST cannot contain recovery nodes at codegen, resolved AST has stable identity, typed HIR has canonical types and explicit effects, ownership MIR has moves/loans/cleanup/resource identity, verified MIR comes from the validator and is invalidated by mutation, loops need inductive invariants, and target IR preserves checked semantics. Linear resources must be disposed on every exit including error/cancellation. Proof-required unknowns fail, unsupported backends reject instead of weakening, and evidence kinds (theorem, solver, bounded model, host test, guest execution) are independent. Receipts bind exact source/tree, obligation, checker version and artifact; the finite admission-policy model is not backend parity.",
    "Mandatory checks, phase gates, exit dispositions and fail-closed evidence show the charter's scope."
  ],
  [
    "Under the proposed gradual verification contract, what do policies, evidence and mixed checked/verified code require? (Pick true statements.)",
    [
      "Ordinary checked compilation remains the default and must work without an SMT solver; scope, properties, enforcement policy and evidence strength are separate axes, not one replacement for checked semantics",
      "A proof may eliminate a check only where failure is established impossible, preserving observable effects, evaluation order, error handling and cleanup; build-time verification must not require a runtime solver or annotations everywhere",
      "Unknown, timeout, error, unsupported, not attempted and assumed are not proofs; a satisfiable model may be a candidate counterexample that needs replay, and contradictory assumptions require vacuity and reachability treatment",
      "A checked caller entering a verified callee must establish proved preconditions or use a checked boundary; FFI, reflection, dynamic dispatch and imported artifacts need conservative summaries or explicit assumptions, and changed contracts or target width invalidate dependent evidence",
      "A source-level proof automatically proves backend lowering and target refinement, so optimized and unoptimized guest comparison is unnecessary",
      "A report or audit policy can silently weaken an enclosing require policy for that scope",
      "A solver timeout can be counted as a proof, and an unreachable or vacuous obligation counts as proof coverage",
      "A receipt is itself an independently checkable certificate, so verifier identity, assumptions and dependency digests need not be recorded"
    ],
    [0, 1, 2, 3],
    "Gradual formal verification v1 is an owner-directed design requirement; concrete syntax and CLI spelling are proposals, and all backend execution remains NOT_EXECUTED for this change. Checked mode remains the default and preserves existing checked failures and cleanup. Policies and evidence are orthogonal: scope, properties, policy (checked/report/require/certify) and evidence (proven/disproven/unknown/timeout/unsupported/not attempted/assumed). Proof may erase a check only with a sound impossibility proof, exact typed facts, preserved effects/order and boundary obligations for mixed checked and verified calls, FFI, dispatch, linking and hot reload. Unknown, timeout, vacuous or contradictory assumptions are not coverage. Cache keys bind IR, assumptions, semantics, compiler/solver identity and dependencies; solver use is build-time only. A source proof does not establish backend refinement or guest conformance; receipts are not certificates by themselves.",
    "Checked fallback, orthogonal policy axes, no timeout-as-proof and separate backend refinement."
  ],
  [
    "Which statements about Atto's proposed resource typestate contract are correct? (Pick true statements.)",
    [
      "Typestate is a compile-time property of an owned capability with a nominal protocol ID and finite states; unknown, foreign or dynamic metadata fails closed, and a Closed or consumed state cannot be restored by a cast or FFI",
      "take! transfers the current state and unique capability and makes the source unusable; ordinary borrows are scoped and cannot authorize state transitions or drop a live owner, and copy! cannot duplicate a unique external resource",
      "A consuming suspending call moves the owner into one pending escrow before suspension; success, error, timeout and cancellation are distinct successor edges that each settle the same linear pending authority exactly once, and error never fabricates an inert Closed state",
      "Every exit including ?/throw!/raise!/return/defer and cancellation must verify deterministic cleanup; a live state may exit only with an independently verified no-throw destructor or rollback on all relevant paths",
      "The host-only four-outcome oracle already proves that real backends implement pending ownership, async cleanup and cancellation",
      "A passing host test or VerifiedDestructor flag certifies asynchronous close and blocking-I/O cleanup without further backend evidence",
      "At a control-flow join, incoming branch states may disagree freely because a branch-local proof covers later uses",
      "After a failed or cancelled close, the resource is automatically Closed and safe to reuse merely because its Future was cancelled"
    ],
    [0, 1, 2, 3],
    "Resource typestate v1 is a TARGET specification plus a host-only oracle candidate, not enabled in .atto compilers or certified for guest execution. Protocol identity and finite states are compile-time properties of an owned capability; unspecialized, foreign or dynamic metadata rejects rather than guessing. take! moves the unique capability and state, copy! cannot duplicate unique external authority, and borrows cannot mutate state or drop an owner. A consuming suspension must move the owner into one pending escrow before suspending and express success, error, timeout and cancellation as separate successor blocks, each removing the escrow once and preserving explicit ownership/cleanup states. Exit paths, joins and loops are checked with unions and budgets. The host oracle models already-resolved outcomes, rejects cycles, unsupported unwind and unverified cleanup, and does not certify runtime async close or any backend.",
    "Compile-time protocol states, escrow before await, four explicit outcome edges, no oracle-as-backend proof."
  ],
  [
    "Which statements about proposed actor protocol typestate and behavioral state machines are correct? (Pick true statements.)",
    [
      "An affine ProtocolHandle is bound to actor incarnation and protocol state; a state-changing unary call consumes the old handle and only a correlated successful reply after commit returns the next handle; a one-way send never mints a protocol proof",
      "For streaming transitions, no chunk, mailbox admission or producer close mints the successor: only after commit, normal EOF, all buffered items drained and lease retirement may one successor be released; error, timeout, cancel, drop or fence mints none",
      "Actor behavioral state-machine state is separate from storage state { }: the proposal has serialized transition authority, pure guards and one atomic commit of node, affected data and version; aborted transitions leave old state intact and reject suspension, send or I/O under a live state loan",
      "After admission, cancellation, timeout or disconnection may leave protocol state unknown; the old handle is consumed, no successor is fabricated, and recovery needs authenticated resynchronization or a generation-fenced restart; panic goes to supervisor CONTROL, not a catchable machine event",
      "A causal ActorRef or numeric generation string from guest code is sufficient to forge a ProtocolHandle after an unknown timeout outcome",
      "The candidate state machine as syntax and its grammar and execution are already ratified and executed across all backends",
      "Reaching a protocol's logical terminal state is proof of physical actor retirement and finalizer completion",
      "Streaming state-changing requests may reuse unary request typing or be inferred from arbitrary handler return values without a nominal message marker"
    ],
    [0, 1, 2, 3],
    "Actor protocols and affine typestate v1 and actor behavioral state machine v1 are TARGET/proposal contracts, not ratified grammar or guest execution evidence. A ProtocolHandle is an incarnation-bound affine authority; state-changing calls consume it and only a committed, correlated successful reply mints the successor, while one-way sends and noncommitted admissions do not. Streaming releases one successor only after commit, normal EOF, drained items and lease retirement; failures or unknown outcomes leave state unknown and require resynchronization or fenced restart, never a cast or fabricated handle. Storage state { } and behavioral state machines are distinct; at most one optional machine is proposed, with pure guards, serialized transitions, atomic node/data/version commit, staged abort and no suspension/send/I/O under a state loan. Logical terminal protocol state is not physical retirement; panic reaches CONTROL rather than the machine.",
    "Commit-before-reply, stream completion gates, unknown-outcome fencing and storage versus behavior."
  ],
  [
    "Which statements about logical stacks, continuations and suspension are correct under Atto's target execution model? (Pick true statements.)",
    [
      "Each admitted receive invocation and each child Task has its own logical execution stack and context with distinct mutable frames; ordinary actors have no single shared stack, and the carrier OS thread is never the stack or execution-context identity",
      "await, select and rt cooperate suspend the same logical stack and may resume on a different authorized carrier in the same pool/domain; they do not create a new stack or child Task, and continuations keep identity, one-shot wake state, cleanup state and defers",
      "Suspended frames may be lowered to heap-held continuation state charged to the same invocation; a stackful fiber, virtual thread or compiler-lowered stackless continuation may implement a Task without implying one native stack, OS thread or scheduling order",
      "Physical stack coallocation or reuse is allowed only with independent proofs of non-overlapping continuations, lifetimes, captures/effects, generation fencing and zeroization or reinitialization; stale or duplicate wakes fail closed",
      "A suspended invocation releases its stack budget, logical stack identity and defers until it resumes",
      "An actor receive invocation and its child Task may share mutable native stack frames as long as they run on the same carrier",
      "A continuation wake ticket may be reused to resume the same invocation twice or migrate it to another tenant's pool",
      "Logical stack accounting by itself proves recovery from arbitrary host stack overflow and FFI memory corruption without backend containment evidence"
    ],
    [0, 1, 2, 3],
    "Chapter 25, task representation equivalence and explicit concurrency progress define a DRAFT/TARGET model, not full backend parity. Every admitted receive invocation and independently scheduled child Task gets a distinct logical execution stack/context with unforgeable, generation-fenced identity; carrier threads are not execution contexts. Suspension via await, select or rt cooperate suspends the same logical stack, may resume on another authorized carrier in the same domain, keeps its quota and defers attached, moves suspended frames to continuation storage charged to the invocation, and uses one-shot wake state. Task representation may be stackful fibers, virtual threads or compiler-lowered stackless continuations; one native stack per message is not promised and coallocation requires separate noninterference, lifetime, capture/effect and retirement proofs. Logical accounting does not prove host overflow or FFI containment; backends have distinct remaining gaps.",
    "Logical stack identity, same-context suspension and representation-neutral continuations with proof obligations."
  ],
  [
    "How do Atto's suspends/await model and JavaScript async/await with Promises differ? (Pick true statements.)",
    [
      "susp, suspends, the hourglass alias and the partial-derivative alias mark a may-suspend effect, not mandatory suspension; a direct suspending call preserves its declared result type instead of wrapping every result in Promise<T>/Future<T>, while JavaScript async functions normally return a Promise",
      "An explicit await in Atto requires a suspending context even for an immediately-ready value or a statically untaken branch; readiness changes execution, not admission, and an unmarked caller cannot erase the static effect",
      "Awaiting an ordinary well-typed non-void value in Atto evaluates it once and returns that same value without constructing a Future, allocating solely for await or forcing a scheduler yield; there is no implicit host Promise fallback",
      "A nested await unwraps only one layer: await TaskFuture<Future<int>> yields Future<int>, not automatically int; get_ready transfers one single-use result receipt while the original TaskFuture may retain task-control rights",
      "Atto await always forces a mandatory scheduler yield even when the operand is immediately ready, matching every JavaScript engine microtask behavior",
      "The Atto suspends marker makes every invocation return a Promise<T> that unmarked callers may await without effect checks",
      "In Atto, void or control-only calls may be awaited as ordinary values, and Option or Result is implicitly unwrapped by await",
      "A full guest AOT profile may lower await by falling back to host Promises, a guest interpreter or runtime JIT when native lowering is inconvenient"
    ],
    [0, 1, 2, 3],
    "Suspension effect v1 makes susp the canonical spelling and suspends, the hourglass symbol and the partial-derivative symbol mutually exclusive aliases of one may-suspend effect; a direct call preserves its declared result type and does not force a yield. Explicit await and pipeline await require an admitted suspending context even on immediately-ready or statically untaken paths. Ready-or-future v1 says await of an ordinary non-void value evaluates once and returns it without constructing a Future, await-only allocation or forced scheduler yield; void/control-only calls remain invalid and Option/Result are ordinary values. TaskFuture<T> is affine: get_ready transfers one single-use result receipt while task-control rights can remain, and await unwraps exactly one layer. Full AOT rejects host Promise fallback, mandatory boxing, carrier blocking, interpreter/JIT fallback and unsupported forms; these are TARGET rules, not uniform backend implementation claims.",
    "May-suspend effect, direct-style result types, ready ordinary values, one-layer await and no Promise fallback."
  ],
  [
    "How does Atto's runtime design primarily seek to reduce mutex and lock contention on a heap or slab, and what does current guidance say about threads touching it? (Pick true statements.)",
    [
      "Primarily by reducing the number of carrier threads that touch any given slab or heap, keeping the sharing set small rather than assuming a faster lock solves contention, with a typical target of roughly no more than five threads per shared heap and sometimes just one thread per heap",
      "Accepted owner decision D7 sets default pool sizing per memory space to 2-10 carriers (start 2, or 1 on a single CPU; grow up to clamp(cpus, 2, 10)), and records that the current Java and LLVM coarse profiles both default to 5 carriers per domain",
      "Private or isolated pools and single-threaded mode can narrow this to one guest-executing thread per memory space: --single-threaded normalizes to --max-threads-per-space=1, while ordinary actors still have independent logical invocations and host I/O threads may exist without touching mutable guest memory",
      "Actor and lock contention use logical parking and scheduler handoff: a waiting continuation releases its carrier and never blocks or spins an OS carrier thread, while per-actor arenas, sticky affinity and local queues reduce shared-slab traffic",
      "At most five threads may touch any heap is a portable language rule enforced by the compiler on every backend and profile",
      "The preferred fix for contention is one global mutex around all actor dispatch, because a single lock eliminates per-slab locking",
      "--single-threaded makes ordinary actors semantically serial, disables tasks and await, or guarantees deterministic scheduling and reproducible I/O",
      "Each actor permanently owns a dedicated OS thread and a dedicated physical slab, so reducing thread count just means spawning fewer actors"
    ],
    [0, 1, 2, 3],
    "This is design guidance grounded in owner decision D7 (accepted 2026-11-29), scheduler domains and runtime threading mode, not a portable language cap. D7 sets default per-memory-space pool sizing to start at 2 carriers (1 on one CPU) and grow to clamp(cpus, 2, 10); it notes Java and LLVM coarse profiles default to 5 carriers per domain, within the owner-stated 2-10 range. So roughly five or fewer threads touching a heap, and sometimes just one, is the current sizing intuition; it is not a compiler-enforced guarantee. --single-threaded is an exact alias for --max-threads-per-space=1 and is a runtime/CLI policy, not a source keyword: it bounds guest-executing access to one thread per memory space, preserves actors/tasks/await as well as ordinary actor concurrency semantics, rejects unsupported targets, and does not promise determinism or remove host GC/OS threads. Contended waits park logical continuations instead of blocking carriers; per-actor logical domains are not guaranteed dedicated slabs or threads, and single-threaded mode requires unsupported requests to fail rather than silently ignore the limit.",
    "Small sharing set, D7 2-10 with 5 in coarse profiles, 1 via single-threaded mode, logical parking, not a universal cap."
  ],
  [
    "Where must an untrusted actor execute under the proposed actor execution classes?",
    [
      "Inside a host-admitted, sandboxed TenantVM — declaring shared or requesting another pool cannot move it onto the trusted shared or private pool",
      "On the bounded VM-wide trusted shared pool whenever max_parallelism = PoolSize, like any other ordinary actor",
      "In whichever TenantVM it chooses using a guest-supplied tenant ID or a self-declared shared modifier",
      "Outside any TenantVM once it declares serial, because one live receive prevents hostile behavior"
    ],
    [0],
    "Actor execution classes and host confinement v1 is proposed and NOT compiler or guest verified. An untrusted declaration imposes a mandatory sandbox requirement even when trusted host code instantiates the actor. The trusted host mints TenantAdmission with an opaque tenant ID, fenced generation, bounded grants and execution budgets after verifying the sealed artifact; guest-supplied tenant IDs or names and ActorRef casts confer no authority. Untrusted actors stay inside their host-authorized TenantVM on a tenant-scoped worker pool, or in an explicitly approved sandboxed-process fallback, with no ambient OS I/O, FFI, syscalls, filesystem or environment access. If the verified sandbox is unavailable, admission returns UNSUPPORTED or DENIED; untrusted work must never run natively on the trusted shared or private pool. A hostile principal cannot escape by declaring shared, implementing a trait, casting a ref, spawning children or editing metadata; guest children remain under the parent TenantVM. Serial controls concurrency, not confinement.",
    "Confinement comes from host admission to a sandboxed TenantVM, not from a pool annotation or the serial modifier."
  ],
  [
    "Which statements correctly distinguish shared actors from isolated actors? (Pick true statements.)",
    [
      "Shared actors multiplex on one bounded VM-wide trusted shared pool; each isolated actor gets a distinct private pool created lazily on first admitted work under a global worker cap",
      "Isolated actors get a separate TenantVM per actor and are therefore a hostile-code sandbox, while shared actors do not",
      "Shared actors share one mutable state arena; isolated actors keep sealed private state without checked state access",
      "Isolated actors each get a dedicated OS thread for their entire lifetime, while shared actors never execute in parallel",
      "Both are trusted execution classes; isolated adds scheduling separation, not by itself memory/security confinement or a dedicated-thread guarantee",
      "Shared actors still have sealed state requiring checked state access; sharing a scheduler never implies shared mutable actor state"
    ],
    [0, 4, 5],
    "Actor scheduler domains v1 and actor execution classes v1 are proposed contracts, not implementation or guest verification. Both shared and isolated are trusted execution classes. Shared actors multiplex on one bounded VM-wide trusted shared pool. Each isolated actor gets a distinct private pool created lazily on first admitted work, subject to an aggregate global worker cap and tenant/global worker budgets; the host trust floor can keep a request inside the tenant-local domain rather than granting a trusted pool. Isolated means a dedicated scheduling domain, not one OS thread per actor and not by itself a memory or security sandbox; it does not imply a separate TenantVM per actor. Untrusted is the class with a mandatory sandboxed TenantVM per tenant generation. State remains sealed in every domain, with checked state access required and no shared mutable actor state. Both can run ordinary actors in parallel up to their effective caps; serial is an explicit concurrency modifier and still not a confinement mechanism.",
    "Compare pool ownership and isolation guarantees; isolated means scheduling separation, not a sandbox or a thread per actor."
  ],
  [
    "Where may Left-Right synchronization be used under Atto's proposals, and what are its limits? (Pick true statements.)",
    [
      "Heap-backed Left-Right ownership (with Arc/owning atomic references) belongs in the proposed alloc layer; allocation-free scalar atomics and ordering policy belong in core, and scheduler-aware waiting/OS integration in std",
      "Caller-provided fixed replica storage could become a later core abstraction; core has no mandatory allocator or thread library, and fixed slots must be allocated with object lifetime owned by the caller/runtime",
      "The current native Left-Right snapshot substrate is host-only, targets self-contained value snapshots with runtime-owned fixed reader slots, and stays sequentially consistent (SC) until a weaker-order refinement is proved",
      "It fits read-mostly shared snapshot data where readers can copy a published representation while a serialized writer updates the other side, at the cost of replica memory and drain/repair work",
      "Ordinary actor state should use Left-Right instead of critical-read/critical-write guards because it eliminates checked state access",
      "It is a certified compiler-integrated guest library that gives untrusted guests a fair wait-free writer lock",
      "Writers are automatically wait-free, and it supports arbitrary object graphs, callbacks under the write, and unbounded queues"
    ],
    [0, 1, 2, 3],
    "Core atomic operations v1 is a proposal, not a compiler or guest certification. It places allocation-free scalar atomics and ordering policy in core, heap ownership including Arc/owning atomic references and heap-backed Left-Right in alloc, and scheduler-aware waiting/OS integration in std; caller-provided fixed replica storage could become a later core abstraction, with no mandatory allocator or thread library in core. Left-Right stays SC until a weaker-order refinement is established. The current native snapshot substrate is a host-only candidate for self-contained value snapshots with fixed reader slots allocated and owned by the runtime, serialized writer publication and repair steps, and no guest lowering or compiler-integrated Left-Right library. It can suit read-mostly published snapshot data with copyable values, but adds replica memory and copy/drain/repair costs; writers are not wait-free or fair and may wait for readers, and arbitrary object graphs, callbacks under the write or unbounded queues are not supplied. It is not a replacement for actor mailboxes or checked critical-read/critical-write state access.",
    "Think layering (core/alloc/std), read-mostly snapshot shape, SC baseline, and what the host-only candidate explicitly does not provide."
  ],
  [
    "Which statements correctly describe actor mailboxes, channels, capacity and priority delivery under Atto's target contracts? (Pick true statements.)",
    [
      "Mailboxes and Channel<T> endpoints admit DATA through bounded capacity with backpressure or explicit failure; a full ordinary mailbox or channel must not silently drop values or grow without an enforced bound",
      "The reserved CONTROL lane has its own capacity, wake and overload policy independent of ordinary DATA; saturating a DATA mailbox or channel cannot consume CONTROL capacity or starve a failure notice",
      "A Channel<T> is a runtime-managed endpoint whose close operation drains already-admitted values; capacity zero is a rendezvous, and a waiting channel operation parks the logical continuation instead of blocking an OS carrier",
      "Priority in the target is the separate CONTROL lane with bounded fairness; there is no general guest-controlled priority ordering over ordinary DATA messages, and the runtime contract must not depend on a backend queue class name",
      "Application DATA messages have a general guest-settable priority queue, and high-priority DATA may starve CONTROL while the mailbox remains full",
      "A channel and an actor mailbox share one physical queue and capacity pool, so channel buffering consumes reserved CONTROL slots",
      "A full DATA lane is permitted to block CONTROL delivery, and Channel<T>.close() immediately discards buffered admitted values",
      "CONTROL priority permits an unbounded series of supervisor turns without service bounds, and the supervisor internal selection need not check CONTROL before DATA"
    ],
    [0, 1, 2, 3],
    "The target contracts keep lanes and queues distinct. Mailboxes and channels are bounded, typed admission paths: backpressure may suspend or park a logical caller, nonblocking operations fail explicitly, and capacity zero rendezvous has one atomic matched pair. Channel close settles pending operations while draining values already accepted rather than dropping them. Reserved supervisor CONTROL has separate capacity, wake behavior and overload handling, so DATA saturation cannot consume it or starve a panic notice; high-priority delivery still has bounded fairness and does not mean an unbounded CONTROL series. Mailmen handle mailbox I/O in memory for local messages. NIO reactors monitor transport events when a message crosses a network. A common implementation of Channel, Mailman and mailbox primitives does not entitle them to one queue, one capacity pool or a backend-specific queue class, and the language does not define a general guest-controlled priority order for ordinary DATA. Invalid or unsupported policy must fail closed; all of this is proposed target semantics, not backend parity.",
    "Separate bounded DATA admission, channel close/rendezvous, reserved CONTROL capacity, and bounded fairness from any specific queue implementation."
  ],
  [
    "Which statements correctly distinguish throw, raise and panic under Atto's proposed failure contract? (Pick true statements.)",
    [
      "throw is ordinary failure: matching catch or trap sites in the same logical task may handle it, and only an unhandled throw is promoted to raise while preserving origin and error identity",
      "raise bypasses ordinary catch and trap and is eligible for at most one closest recover; if it remains unrecovered it is promoted to panic while preserving origin, cause and logical fault stack",
      "panic is never catchable or recoverable: it produces an immediate priority supervisor CONTROL notice, and the failed actor's own on_panic cannot act as a local catch, resume the turn or revive its generation",
      "Checked arithmetic traps, guest resource panics, cancellation and host-fatal events have distinct origins; they never pass through catch, trap or recover, and cancellation or host fatal follows scheduler or host policy rather than guest interception",
      "throw is the effect that bypasses catch for recover, while raise is the ordinary failure caught by the nearest catch or trap",
      "A recover scope can convert panic into success, and a parent actor's ordinary catch can intercept a child actor's panic across the isolation boundary",
      "An unhandled throw goes directly to a supervisor panic notice without first becoming raise or consulting registered recover scopes",
      "throw, raise and panic differ only in spelling; all three share the same catchability, recover eligibility and supervisor-promotion rules"
    ],
    [0, 1, 2, 3],
    "The proposed failure contract separates three escalation levels. throw is the ordinary checked failure handled by the first eligible matching catch or trap in the same logical task; if none handles it, after eligible LIFO recover registrations run, the runtime changes routing to raise without losing origin or error identity. raise never enters ordinary catch or trap and can be handled at most once by the closest eligible one-shot recover; unrecovered raise promotes to panic retaining origin, cause and logical stack. panic is terminal for that actor generation and is never intercepted: the runtime snapshots a bounded failure record before disposing the continuation, emits one authenticated priority CONTROL notice for the exact actor generation and failure epoch, and the actor cannot mask its failed state or revive itself. Checked arithmetic or resource panics, cancellation and host-fatal events are distinct origins and cannot be consumed by language handlers. Promotions cannot go back into catch or trap or restore recovery. This full table is proposed normative semantics, not current browser-compiler or cross-backend parity.",
    "Remember catch/trap -> recover -> supervisor CONTROL, and distinguish guest throw, raise and panic from cancellation and host-fatal events."
  ],
  [
    "How do ActorGroup, mailboxes, Mailman, supervisors and pub/sub differ under Atto's proposed architecture? (Pick true statements.)",
    [
      "ActorGroup is scoped membership and routing metadata: joining grants discovery or multicast membership only, not a topic subscription, publication authority, supervision parenthood or access to actor state",
      "Mailboxes are per-actor bounded DATA inboxes with separately reserved CONTROL and WAKE handling; pub/sub delivers through dedicated bounded Subscription queues and never implicitly injects a topic event into an actor's ordinary DATA mailbox",
      "A Mailman is a mailbox I/O reactor. It checks delivery rights and handles message serialization, deserialization and safe delivery between actors, including supervisors with actor mailboxes.",
      "Supervisors own lifecycle policy such as restart, stop and escalation and receive authenticated child failure notices on the priority CONTROL lane; they do not copy DATA payloads in the CONTROL lane, and subscription or group membership never grants supervision authority",
      "Mailman is an NIO reactor that owns socket readiness, executes guest delivery callbacks under mailbox locks and decides supervisor restart policy",
      "Joining an ActorGroup automatically subscribes the actor to the group's topics, while that membership becomes the actor's supervision parent",
      "Publishing to a typed topic invokes subscriber handlers inline under coordination locks and implicitly copies the event into each subscriber's ordinary receive mailbox",
      "Supervisors own each actor's DATA mailbox and payload bytes, Mailman owns restart and escalation policy, and Topic or Subscription identities are ordinary Sendable DATA payloads"
    ],
    [0, 1, 2, 3],
    "The proposed contracts assign distinct boundaries. ActorRef addresses one actor incarnation's bounded DATA mailbox; ActorGroup is a multi-membership routing registry whose join alone gives no subscription, publication, supervision or CONTROL authority. Mailmen react to mailbox work. For a serialized message they encode the sender’s data and reconstruct it for the recipient. They redeem delivery tickets, check admission and manage safe copies or tracked leases. A local message can stay in memory. A remote message can also involve an NIO reactor, which monitors socket readiness and I/O completion. Neither reactor runs guest handlers under mailbox locks. Supervisors manage lifecycle and receive authenticated child failure notices over the reserved CONTROL lane; they never carry or copy DATA payloads in that lane. Pub/sub is explicit via Topic and revocable bounded Subscription queues; publication does not inject into a normal actor's DATA receive mailbox without a separately admitted forwarder. Implementations are proposed or candidate, not compiler or runtime parity.",
    "Map each concept to one responsibility: membership, DATA inbox, DATA ownership and delivery proof, lifecycle CONTROL, or explicit typed subscription."
  ],
  [
    "What does Atto Theater mean in relation to Erlang/OTP under the accepted architecture? (Pick true statements.)",
    [
      "Atto Theater is the actor application-platform umbrella analogous to Erlang/OTP in role, not a claim of identical implementation, semantics or OTP-equivalent maturity",
      "Atto Director owns supervision and lifecycle policy such as supervisor trees, restart strategies, escalation and hot-upgrade coordination; Atto Ensemble owns groups, registries, typed topics, subscriptions and pub/sub; Atto Runtime owns scheduling, bounded mailboxes, isolation and authenticated CONTROL/DATA delivery",
      "Theater is a design and standard-library organization target including the std.theatre namespace layout, not a second scheduler or execution engine; existing technical names such as Supervisor, ActorGroup, Topic<T> and Subscription<T> remain instead of being renamed into new keywords",
      "The accepted Theater decision is a naming and architecture contract only: it does not ratify new keywords, exact APIs or wire protocols and does not certify guest support or hot-upgrade completeness on any backend",
      "Theater duplicates the runtime with its own scheduler so Director and Ensemble can execute independently, and it replaces Supervisor and ActorGroup source names with new Director and Ensemble keywords",
      "The Theater decision certifies Erlang/OTP semantic parity, distributed ordering, durability and replay on every backend",
      "Director policies may forge supervisor CONTROL messages or read sealed child state, and Ensemble subscriptions confer publication authority without an authorized actor turn",
      "std.theatre is a separately installed standalone framework package whose modules runtime implementations import at runtime, creating a required runtime-to-Theater dependency"
    ],
    [0, 1, 2, 3],
    "Atto Theater v1 was accepted on 2026-11-21 as an architecture naming and organization decision, not an implementation certification. It positions Theater as the umbrella for fault-tolerant actor services and applications, analogous to Erlang/OTP in role only. Director is supervision and lifecycle policy built on authenticated runtime supervisor primitives; Ensemble is group, registry, typed topic, subscription and pub/sub policy built on ordinary runtime messaging and membership primitives; Runtime retains the scheduler, bounded mailboxes, isolation, capabilities, CONTROL/DATA delivery and lifecycle primitives. Theater adds no second scheduler or duplicate engine: shared abstractions should be backend-neutral portable Atto where practical, runtime never imports Theater framework code, and Director and Ensemble coordinate through public hooks without holding registry locks. Existing source concepts such as Supervisor, ActorGroup, Topic<T> and Subscription<T> are preserved, and the 17-path std.theatre layout is a target standard-library namespace, not a standalone framework repository or proof of guest support. New keywords, API signatures, wire protocols, distributed guarantees, OTP-equivalent maturity and hot-upgrade completeness remain unratified or unproven pending executed conformance evidence.",
    "Compare roles: Theater as umbrella, Director as supervision policy, Ensemble as coordination/pub-sub policy, Runtime as the one execution engine; then separate naming decisions from implementation evidence."
  ],
  [
    "In Atto's proposed Open Infra model, how is application/user code placed in the supervision tree when infrastructure shares its OS process? (Pick true statements.)",
    [
      "A long-running Atto process can host application/user actors (rooms, carts, agents) and infrastructure actors (queues, routing, database sync, ingress) together, with infrastructure delivered as supervised Atto packages rather than mandatory external daemons",
      "User/application actors are added to the supervision tree alongside infrastructure rather than running unsupervised beside it: a live runtime or tenant has a runtime-minted root supervisor, and a hosted application may install a declared root policy under that root without replacing or forging it",
      "Each managed actor incarnation has exactly one owning supervisor; spawning an actor or joining an ActorGroup does not automatically make the spawning user actor its supervising parent or grant supervision authority",
      "Sharing one OS process is a density/deployment target, not a claim of one shared failure domain: many tenants/applications may coexist through per-tenant TenantVM/isolate boundaries and quotas, while separate processes remain an option for stronger fault/security isolation and host/VM corruption stays outside supervision guarantees",
      "Every infrastructure service must be an external daemon or separate OS process, so user/application code can never share a supervision tree with infrastructure actors",
      "A hosted application's user source can replace or forge the runtime-minted root supervisor and install itself as root authority",
      "Because infrastructure and user code share the process, they share mutable heaps and mailboxes, and one user actor panic must terminate the whole process and every tenant",
      "Infrastructure services inside the process are unsupervised library calls invoked inline by user actors rather than lifecycle-managed actors with their own failure, CONTROL handling and restart policy"
    ],
    [0, 1, 2, 3],
    "The Open Infra material describes one long-running Atto process as the infrastructure: application actors and infrastructure actors can be supervised packages in the same runtime, with an illustrative root supervisor supervising RoomService, DatabaseSync and HttpIngress; that proposed syntax is not shipped API. Chapter 13 requires a runtime-minted root supervisor for each independently governed runtime/tenant domain, allows a hosted application to install a declared root policy under that runtime root but forbids replacing or forging it, and establishes exactly one owning supervisor per managed actor incarnation. A spawning actor is not automatically the supervisor, and ActorGroup membership does not grant supervision authority. Chapter 18 targets up to 1000 tenants in one OS process with one in-process TenantVM per tenant, while chapter 08 requires verified confinement boundaries for hostile sharing and allows an optional stronger process sandbox; runtime/compiler/VM corruption and OS termination remain outside recoverable supervision. This is proposed architecture and design targets, not a claim that the illustrative syntax or full multi-tenant supervision is implemented.",
    "Distinguish one process with supervised user and infrastructure actors from shared mutable state, shared failure domains or replacing the runtime root."
  ],
  [
    "Under Atto's proposed TenantVM security contract, what access can an untrusted tenant have, and how are speculative side channels such as Spectre handled? (Pick true statements.)",
    [
      "An untrusted TenantVM has no ambient OS access: no direct filesystem, terminal/stdio, device, environment, process creation, raw FFI, kernel syscall, Unix-domain socket, raw socket or arbitrary descriptor access, and network I/O is default-deny until the trusted host grants scoped capabilities",
      "Declaring an actor, importing a package, supplying a tenant name, or passing environment/CLI arguments cannot grant authority; effective permission is a deny-by-default intersection of host/OS, verified artifact, launch, TenantVM and current actor/child ceilings, with explicit denies overriding allows",
      "A trusted host/broker mediates granted I/O with generation-fenced opaque capabilities and destination checks, such as descriptor-relative confinement for files and resolved-address/redirect checks for sockets; durability modifiers and --allow-all do not bypass TenantVM ceilings or turn an arbitrary native binary into a sandbox",
      "Spectre and speculative side channels between tenants are explicitly not addressed by the shared-process target: bounds checks and tenant quotas are not a claimed Spectre defense, so mutually distrustful or secret-holding tenants need an independently verified stronger boundary, such as a separate OS process/VM or hardware/OS mitigations",
      "Every untrusted TenantVM receives ambient read/write filesystem access to the host working directory by default, limited only by the host operating system user permissions",
      "A guest can widen its own permissions by setting environment variables, passing process arguments, choosing a tenant name or manifest marker, or calling the permission CLI programmatically",
      "Shared-process memory cages and checked bounds automatically prevent Spectre-style speculative attacks, so mutually hostile tenants can safely share one process with no additional hardware or OS isolation",
      "A durable untrusted actor inherits filesystem privileges from the durability modifier, and an http/tcp/ws actor annotation grants ambient socket access without host network grants"
    ],
    [0, 1, 2, 3],
    "Atto's TenantVM and hosted-permission contracts are normative targets, not implementation or certification evidence. An untrusted TenantVM has no ambient OS I/O: no direct filesystem, terminal/stdio, device, environment, process creation, raw FFI, kernel syscall, Unix-domain socket, raw socket or arbitrary descriptor access, and network I/O is default deny until the trusted host grants capabilities. Effective authority is the deny-by-default intersection of host/OS ceiling, verified artifact ceiling, explicit launch grant, TenantVM ceiling, current actor/isolate capability and delegated child ceiling, with explicit denies winning; guest args, environment, tenant names, imports and self-grants cannot elevate. A trusted host or SocketBroker retains physical descriptors and checks tenant/generation, socket/generation, rights, protocols and resolved endpoints; filesystem scopes require descriptor-relative confinement and symlink/rename checks. Durable untrusted actors gain no filesystem privilege from the modifier, and an HTTP/TCP/WS annotation is not a socket grant. Crucially, chapter 18 says speculative side channels between tenants are not addressed and tenant-vm terminology says timing side channels remain shared-process risks; Atto does not certify that a same-process cage or bounds check defeats Spectre. Stronger containment requires separately verified isolation, such as a process/VM boundary or host/hardware mitigations, and unsupported untrusted in-process execution must fail closed rather than downgrade.",
    "Separate no ambient filesystem/syscall access from no residual speculative side-channel risk."
  ],
  [
  "Two tenants run 1,000 counter actors in one OresVM process. Their app was compiled ahead of time (AOT), and both tenants can use the same approved version. What can they share, and what stays private?",
  [
    "They can share the compiled instructions. Each actor keeps its own count and mailbox, and each tenant keeps its own settings.",
    "Each actor needs its own copy of the compiled instructions to keep its count private.",
    "Actors in one TenantVM share a single count because they run the same instructions.",
    "Each TenantVM needs a full copy of OresVM to keep its settings private."
  ],
  [
    0
  ],
  "Suppose Alice’s counter is 7 and Bob’s is 42. Alice sends an increment message. The handler reads 7 from Alice’s actor heap and writes back 8. Bob’s count stays 42. The instruction to add one stays exactly the same.\n\nOresVM runs the host code for scheduling and supervision. The actors run the app’s compiled handler. Both kinds of instructions can live on protected memory pages that workers can execute but cannot modify. Adding an actor allocates private state and a mailbox without copying the program.\n\nEach TenantVM controls its own settings and permissions. Sharing code gives no access to another tenant’s data. Different app versions or isolation rules may require separate code images. During upgrades, old code stays available until all calls using it finish, including suspended calls.",
  "Alice and Bob each have a counter. Only Alice clicks “+1”. What changes when Alice clicks again — the instruction that adds one, or the number it acts on?"],
[
  "When Atto starts another actor from the same compiled program, does it need to copy the program into the new actor’s heap?",
  [
    "No. Compatible actors can run the same protected instructions while each keeps its own heap.",
    "Yes. Each actor needs a private copy of every method so its local variables stay private.",
    "No. Actors share the program by letting each other read and write the same heap.",
    "Yes. Two actors can use one copy of a method only if they take turns running it."
  ],
  [
    0
  ],
  "Imagine starting 10,000 shopping cart actors. The compiler has already turned the original program into executable instructions. In Atto’s AOT design, the loader can map one approved version of the add-item handler into protected memory outside the actor heaps. Workers can read and execute those pages (RX), but actors cannot overwrite them.\n\nTwo carts can run that handler at the same time. Each invocation has its own execution state and works on its own cart’s items. Starting another cart adds a heap and mailbox without copying the handler or the original source. Sharing code gives neither cart access to the other’s items.\n\nErlang uses a similar separation. The BEAM loads module code that many Erlang processes can call. Each process has its own heap, which Erlang garbage-collects. Atto targets ahead-of-time compilation and compiler-managed reclamation. Both designs let many independent instances use one loaded version of a function.",
  "Two carts add different items at the same time. Which part differs between them — the steps for adding an item or the list of items?"
],
["What happens to shared instructions when one actor terminates?",["They remain available while other invocations need them","They are always immediately freed","They move into the terminating heap","All other actors must restart"],[0],"Code lifetime is independent of any single actor; retirement requires no remaining references.",null],
["Why distinguish actor heaps from TenantVM memory?",["Ownership boundaries and tenant security boundaries serve different purposes","Every heap is a complete security sandbox","All tenants must share mutable heaps","TenantVMs contain only instructions"],[0],"A heap constrains ownership; tenant confinement additionally needs validated execution and capabilities.",null],
[
  "A checkout actor has an ActorRef for a cart actor. How can checkout find out how many items are in the cart?",
  [
    "Send a request to the cart’s mailbox. The cart reads its own state and replies with the item count.",
    "Use the ActorRef to look up the cart’s memory address and read the item count directly.",
    "Ask the cart to send a pointer to its private item list in a read-only message.",
    "Wait until both actors run on the same worker thread, then read the cart’s item list."
  ],
  [
    0
  ],
  "An ActorRef tells checkout where to send a message. It gives checkout no memory address for the cart’s private data. In Atto’s design, the cart also cannot put a raw pointer to its private list in an ordinary typed message. Marking the message read-only or sharing a worker thread does not change that rule.\n\nSuppose the cart’s message protocol supports an item-count request. Checkout sends the request, the cart counts its items and replies with the number 3. Only the cart touches its list. If a shopper adds another item, checkout’s earlier reply still says 3. It can ask again for an updated count.",
  "If the cart adds a fourth item after replying “3”, would checkout’s earlier reply change?"
],
["How can Atto reclaim memory without tracing GC?",["Compiler-managed ownership and lifetime reclamation","Never free allocations","Trace every heap periodically","Copy every allocation to disk"],[0],"The target uses ownership and lifetime analysis plus appropriate runtime reclamation, not mandatory tracing.",null],
["When is zero-copy ownership transfer possible?",["When ownership, allocator lifetime and transfer authority permit it","Whenever a pointer is available","Whenever both actors are concurrent","Only after copying every byte"],[0],"Transfer must invalidate sender access and preserve allocation lifetime; not every representation permits it.",null],
["Why is zero-copy transfer across TenantVMs harder?",["Allocator provenance and security-domain constraints must be preserved","TenantVMs cannot communicate","All transfers require tracing GC","Pointers automatically grant authority"],[0],"Cross-domain transfer may require validation or copying rather than exposing raw memory.",null],
["What must happen if a sender terminates during ownership transfer?",["Settlement must preserve exactly one owner or safe reclamation","Both parties free the allocation","Neither party tracks the allocation","Receiver always assumes success"],[0],"Cancellation-safe settlement is a target; pending transfer must not leak or double-free resources.",null],
["Why can immutable shared data coexist with exclusive ownership?",["Multiple readers are compatible when no writer can mutate the shared value","Readers always own mutable copies","Any reader can write","Immutable data needs no lifetime"],[0],"Shared read access excludes conflicting writers and still requires lifetime tracking.",null],
["Why might actor boundaries improve incremental compilation?",["They can constrain ownership analysis to local state and validated protocols","They eliminate ownership analysis","They force global recompilation","They require runtime-only checking"],[0],"Separate heaps and typed contracts may reduce invalidation scope; benchmark before claiming speedups.",null],
["Which three boundaries may support incremental compilation?",["Packages, namespaces and actors","Threads, CPUs and disks","Files, sockets and timers only","Tenants, browsers and databases only"],[0],"These are candidate compilation boundaries; dependencies still need validation.",null],
["Does dynamic linking contradict AOT compilation?",["No; already compiled code can be linked or loaded dynamically","Yes; dynamic linking is interpretation","Yes; all AOT must be static","Only if source is interpreted"],[0],"AOT concerns when instructions are generated, not when symbols are linked.",null],
["Does dynamically loading actors require an interpreter?",["No; validated AOT modules can be loaded","Yes, always","Only on multicore systems","Only with separate heaps"],[0],"Native or target-appropriate AOT loading is distinct from interpreting source or bytecode.",null],
["When may an old executable image be unloaded?",["After all live and suspended references have safely retired","As soon as a new version is loaded","When any actor exits","When its filename changes"],[0],"Version retirement must account for active frames, suspended tasks and callbacks.",null],
["Can two versions of an actor implementation coexist?",["Yes, if versioned code and state contracts support it","No, never","Only by sharing writable instructions","Only by disabling supervision"],[0],"Version coexistence enables staged upgrades but requires compatibility and lifecycle checks.",null],
["What must cross an independently compiled actor boundary?",["Validated protocol, representation, ownership and effect contracts","The entire private heap","Every source file","Only a method name"],[0],"Independent compilation still requires compatible communication and ABI contracts.",null],
["Why maintain multiple compiler implementations?",["Platform coverage and independent conformance evidence","To intentionally change language semantics","To avoid tests","To require all users to install every compiler"],[0],"Multiple implementations can expose inconsistencies; parity must be tested.",null],
["Can different backends emit different instructions with identical semantics?",["Yes; observable behavior must satisfy the same contract","No; bytes must match","Only if neither is AOT","Only for integer literals"],[0],"Backend instructions can differ while preserving specified behavior.",null],
["What is OresVM's role in Atto's AOT runtime architecture?",["It is the trusted runtime manager: it bootstraps and owns root supervision, hosts the scheduler and manages capabilities, isolation and the lifecycle of AOT-compiled actors and tasks","It is a bytecode interpreter that must dispatch each guest instruction to implement Atto language semantics","It is a runtime compiler that generates actor machine code on demand whenever an actor receives a message","It is only an executable loader; scheduling, root supervision and capability enforcement are entirely the responsibility of application actors"],[0],"OresVM is the coordinating brain of the Atto runtime. It creates and owns each domain's root supervisor before the first actor is admitted. That setup can happen at startup or on the first spawn request. Each actor still answers to its own supervisor in the tree.\n\nAtto Theatre is the framework for building fault-tolerant actor applications. For example, when an actor fails, Atto Director lets the application specify whether to restart it or escalate the failure. OresVM provides the supervision and lifecycle operations that carry out that policy. Theatre uses the same scheduler as the rest of the runtime.\n\nAtto compilers produce executable code ahead of time. OresVM hosts ores-scheduler, which assigns work to OS threads that run the compiled code. OresVM also enforces capabilities and TenantVM isolation, tracks resource usage and coordinates shutdown. Atto requires no guest interpreter or runtime compilation fallback. Host JIT optimizations are optional for correctness. These are design goals, and backend support varies.","Separate the component that produces executable instructions, the workers that execute them, and the trusted runtime that coordinates execution and supervision."],
["In Atto, how do OS threads, tasks and actors differ?",["OS threads actually execute instructions; tasks are multiplexed onto threads and may share memory within their ownership domain, while actors are multiplexed onto threads but have separate heaps and do not share mutable actor state.","Tasks and actors can suspend and resume on scheduler workers without each requiring a dedicated OS thread.","Tasks have separate heaps by default, while actors share a common mutable heap protected by locks.","An actor's serial execution contract requires a dedicated OS thread for its entire lifetime.","Tasks sharing memory remain subject to ownership and borrowing rules; actors communicate through messages and checked ownership transfers."],[0,1,4],"OS threads execute machine instructions. Tasks are units of scheduled work multiplexed onto threads and may share memory within an ownership domain under borrowing rules. Actors are also multiplexed onto threads, but own separate heaps and communicate through messages rather than shared mutable actor state. Serial actor execution does not imply thread affinity. These are target design contracts, not implementation certification.","Distinguish the physical execution resource from scheduled work and isolated state ownership."],
["How do Rust Send and Sync differ from actor transfer semantics?",["Rust traits describe thread safety; actor transfers additionally respect heap ownership and protocols","Rust traits imply separate actor heaps","Actors make every pointer thread-safe","Atto never needs thread safety"],[0],"Separate-heap communication is not equivalent to shared-memory thread safety.",null],
["Can a concurrent actor have multiple suspended invocations?",["Yes, subject to scheduling and ownership contracts","No, all actors are serial","Only if each has an OS process","Only if ownership checks are disabled"],[0],"Logical invocation concurrency is distinct from physical worker execution.",null],
["Does define serial actor require a dedicated OS thread?",["No; it restricts overlapping message/event handling, but eligible work can run on shared scheduler threads","Yes; every serial actor must have its own OS thread for its entire lifetime","Yes; all messages for a serial actor must be handled by the same OS thread, even if that thread is shared","No; serial actors may handle multiple messages simultaneously without execution restrictions"],[0],"A serial actor restricts overlap in message/event handling according to its execution contract. This is about scheduling actor work, not converting data into bytes or strings. A serial actor does not require a dedicated OS thread or permanent thread affinity: eligible work can be scheduled on shared workers, and later execution may occur on a different worker where permitted. The scheduler must preserve the serial execution contract, including its suspension and resumption rules. Serial execution does not by itself imply FIFO ordering across senders.","Distinguish restrictions on overlapping message handling from restrictions on which OS thread executes the work."],
["Why isolate blocking filesystem work from scheduler workers?",["To avoid blocking unrelated runnable work","To eliminate file permissions","To make all I/O synchronous","To share actor heaps"],[0],"Dedicated blocking pools can preserve scheduler responsiveness.",null],
[
  "An actor awaits a network reply. What can happen to the invocation and its worker thread? (Pick true statements.)",
  [
    "If the reply is already available, the invocation can continue without suspending.",
    "While the reply is pending, the invocation can suspend and free the worker to run other work.",
    "A continuation preserves where to resume and the local values the invocation still needs.",
    "When the reply arrives, an eligible worker can resume the same invocation, even on a different thread if scheduling rules allow.",
    "The worker must stay blocked until the reply arrives so the invocation keeps its local variables.",
    "Resuming starts the handler from the beginning and sends the network request again."
  ],
  [
    0,
    1,
    2,
    3
  ],
  "Suppose a checkout handler sends a payment request and awaits the reply. The suspends fnc effect tells callers that a function may pause. At an await point, a ready result lets execution continue immediately.\n\nIf the reply is pending, the invocation can suspend. Its continuation records the next step and keeps the values needed there, such as the order ID. The worker is free to handle other eligible work while the order waits.\n\nWhen the reply arrives, the scheduler can make the continuation runnable. A worker resumes the same logical invocation at the await point with the result. It can now update the right order without sending a second payment request. A different worker may resume it when the scheduling policy permits.",
  "While a payment is pending, what must survive so the handler can finish the right order? Does the worker thread itself have to wait?"
],
["How does a single-threaded guest differ from a single-threaded host?",["Guest execution can be restricted while host services use multiple threads","They are always identical","The guest owns all host threads","The host cannot perform I/O"],[0],"Guest policy and runtime worker topology are independent.",null],
["Why protect wake-up identities against replay?",["To prevent stale completions from resuming retired or unrelated invocations","To increase mailbox size","To avoid compiling code","To make every message durable"],[0],"Wake identity must bind to the correct invocation and suspension generation.",null],
["Can an exclusive mutable borrow survive suspension?",["Only when lifetime, exclusivity and suspension rules establish safety","Always","Never in any possible design","Only if converted to an integer"],[0],"Suspension can expose interference; the compiler must enforce the relevant contract.",null],
["How do checkpoint!, fork! and migrate! differ?",["Save state, create a derived instance, and relocate execution respectively","All mean terminate","All mean copy executable instructions","All mean spawn a thread"],[0],"These are intended durable actor operations with distinct lifecycle contracts.",null],
["Does an actor checkpoint need a copy of its executable instructions?",["Not necessarily; it can reference a compatible versioned artifact","Yes, every checkpoint","No, it never needs code identity","Only if the actor has a mailbox"],[0],"Restoration requires compatible code identity and state representation, not necessarily embedded instructions.",null],
["Why can hibernating actors use few active execution resources?",["Their state can be persisted while execution resources are released","They continuously poll","They retain dedicated threads","They discard all state"],[0],"Hibernation targets inactive resource release; metadata and storage still cost resources.",null],
["A cart actor saves two items and hibernates. A shopper adds one more. How can Atto handle the message safely?",["Wake the cart under one authorized owner, restore its saved state, then apply the message.","Start an empty cart, apply the message, then overwrite it with the saved cart.","Let each incoming message wake its own writable copy of the cart.","Confirm the update as soon as the message reaches the inbox."],[0],"The cart keeps its identity while its worker and heap can be released. Routing by that identity can trigger reactivation. The runtime prevents older instances from writing, checks that the saved state is compatible and restores the two items. Only then can the handler add the third. Delivery rules still govern ordering and retries.","If two messages arrive together, which instance may update the saved cart?"],
["Why might an actor have a local SQLite database?",["To keep transactional persistent state near its owner","To share unrestricted pointers","To replace executable code","To guarantee global consensus automatically"],[0],"Object-local storage can simplify state locality; durability and replication need explicit contracts.",null],
["How might local SQLite state be replicated to object storage?",["Through a background service using consistent snapshots or log segments","By copying arbitrary live database bytes without coordination","By sharing raw heap pointers","By disabling transactions"],[0],"Replication must preserve consistency and recovery semantics.",null],
["What prevents two hosts from owning a migrated actor simultaneously?",["A fencing authority and checked ownership epochs","A shared actor name alone","A local mutex on one host","A timestamp with no validation"],[0],"Distributed fencing rejects stale owners at authoritative boundaries.",null],
["Why does a durable mailbox need deduplication?",["Retries and recovery can replay messages","Messages never repeat","It eliminates all network failures","It replaces authorization"],[0],"Stable identities and settlement records can prevent duplicate processing within defined guarantees.",null],
["Does durability automatically guarantee exactly-once external effects?",["No; external effects need appropriate idempotency or transactional protocols","Yes, always","Yes, if using SQLite","Yes, if the actor is serial"],[0],"A crash between external effect and local recording can cause retries.",null],
["How does Atto's durable actor target compare with Cloudflare Durable Objects?",["Atto aims for language-native portable actor contracts; Durable Objects are a platform service","They are identical implementations","Durable Objects have no state","Atto requires Cloudflare"],[0],"Both address stateful computing but their deployment and language contracts differ.",null],
[
  "In a typical Atto supervision tree, where do application actors sit relative to infrastructure services in the same process?",
  [
    "Usually below infrastructure supervisors, often in a branch with its own application supervisor.",
    "Every application actor reports directly to the root as a sibling of every infrastructure service.",
    "An application actor must report to each infrastructure service it calls.",
    "Infrastructure and application actors must run in different OS processes."
  ],
  [
    0
  ],
  "OresVM creates and owns the root supervisor. In this example, a platform supervisor manages a storage service and an application supervisor. The application supervisor manages the cart and checkout actors.\n\nFollow the branches. Cart and checkout are siblings because they have the same immediate supervisor. They are children of the application supervisor, grandchildren of the platform supervisor and nieces or nephews of the storage actor.\n\nAn infrastructure supervisor can also supervise an application actor directly. Application actors and infrastructure services rarely sit side by side as siblings in the intended layout. Calling storage sends a request. It changes nothing about who supervises the caller.",
  "If the cart actor fails after calling storage, who handles its failure? Trace its parent in the supervision tree."
],
[
  "One server hosts 1,000 tenants running the same Atto app. Why might 1,000 TenantVMs in one OresVM process use less RAM than 1,000 separate processes?",
  [
    "Compatible tenants can reuse compiled code and some host services while keeping their writable state separate.",
    "The operating system always stores a separate physical copy of every instruction for each process.",
    "All tenants can use the same writable actor heap because the app is identical.",
    "Only the first TenantVM needs mailboxes, execution stacks and permission checks."
  ],
  [
    0
  ],
  "Think of a scheduler, a worker pool and a loaded application. Separate processes can duplicate runtime bookkeeping and worker resources. OresVM can share eligible services and protected code pages where policy permits. Each tenant still needs its own data and permissions, and some profiles require separate pools.\n\nOS processes can also share file-backed code pages. Savings depend on the workload. If private data dominates, the difference may be small.",
  "Which costs repeat for every tenant, and which could a host pay once?"
],
["Can conventional OS processes share executable memory?",["Yes; operating systems can share eligible file-backed code pages","No, never","Only if they share writable heaps","Only if they are threads"],[0],"Do not attribute all executable bytes to each process; measure private and proportional memory.",null],
["Why might Atto still deploy multiple OS processes?",["Stronger isolation, fault containment or scaling","AOT requires one process per actor","Shared code is impossible","Supervisors cannot run in one process"],[0],"In-process hosting is not a universal substitute for stronger boundaries.",null],
["What does local hosting is the first shard mean?",["Start with local ownership and extend placement across hosts","Every app must start distributed","Local actors cannot persist","A shard is a CPU instruction"],[0],"The design aims for a progression from local to distributed placement.",null],
["How could infrastructure actors be upgraded independently?",["With versioned lifecycle transitions and validated compatibility","By overwriting executing instructions","By restarting every tenant unconditionally","By ignoring in-flight work"],[0],"Safe hot upgrades require draining, migration or compatible coexistence.",null],
["How does a supervisor differ from an infrastructure reconciler?",["Supervisor manages lifecycle; reconciler drives actual state toward desired state","They are always identical","A reconciler is a compiler","A supervisor is a database"],[0],"Roles can cooperate without conflating lifecycle and desired-state control.",null],
["How could applications declare infrastructure requirements?",["Through typed declarations or validated configuration","By hardcoding unrestricted host access","By writing raw pointers","By disabling reconciliation"],[0],"Declarative contracts can describe dependencies and constraints; implementation remains a target.",null],
["Why use infrastructure ontologies?",["To represent resources and relationships in machine-readable form","To replace all runtime code","To remove security policy","To make every resource identical"],[0],"Structured relationships support planning, validation and reconciliation.",null],
["How does Atto infrastructure differ from Kubernetes?",["It targets in-process actor supervision alongside optional external orchestration","Kubernetes is an actor language","Atto cannot use containers","Both require one process per actor"],[0],"The approaches can coexist; they operate at different abstraction boundaries.",null],
["Is a separate actor heap by itself a security sandbox?",["No; separate actor heaps provide ownership isolation, while untrusted code requires a TenantVM with enforced security boundaries and capabilities","Yes, always","For shared actors no, for isolated actors yes","Only if the actor is serial"],[0],"Separate actor heaps prevent arbitrary cross-actor mutable aliasing under Atto's ownership contract, but do not by themselves provide an adversarial security sandbox. Both shared and isolated actors are trusted execution classes; isolated actors have private execution pools, not automatically a security sandbox. Untrusted actors require a TenantVM with validated execution, memory confinement, capability enforcement and mediated host access, with stronger process isolation when required by policy. These are target security contracts, not implementation certification.","Distinguish actor heap isolation, execution-pool isolation and TenantVM security isolation."],
["Why restrict arbitrary native FFI in untrusted TenantVMs?",["It could bypass sandbox and capability checks","It always makes code slower","It prevents compilation","It requires a database"],[0],"Native calls must be restricted or mediated according to trust policy.",null],
  [
    "An actor needs to read a file but lacks permission. Can it grant itself access? Who can authorize it?",
    [
      "No. Its supervisor can pass on permission it is allowed to delegate, or the trusted host can grant access under policy.",
      "Yes. Importing the filesystem package gives the actor permission to read files.",
      "No. Only the root supervisor can grant file access, even when a child supervisor has permission to delegate it.",
      "Yes. The actor can spawn a task with broader file permissions than its own."
    ],
    [
      0
    ],
    "A supervisor is a natural place to give an actor the permissions it needs when it starts. Suppose a report supervisor can delegate read access to the reports folder. It can give a child actor permission to read one report. That does not give the child permission to edit it or read unrelated files.\n\nThe trusted host can also authorize access through an explicit launch grant. The runtime checks that the operation fits every applicable limit, including the artifact and TenantVM policies. A supervisor cannot override a denial or pass on a permission it merely holds without the right to delegate it.\n\nA broker can perform a permitted operation on the actor’s behalf without giving the actor direct filesystem access. Asking for a file does not create permission to read it.",
    "A supervisor may be allowed to read a report. Does that automatically let it give the same access to a child actor?"
  ],
["Why use a separate secret broker process?",["To keep secrets behind a stronger boundary and scoped operations","To share secrets with all actors","To eliminate authentication","To store executable instructions"],[0],"A broker can mediate access without exposing raw secrets; its security still needs verification.",null],
["Why avoid simultaneously writable and executable pages?",["W^X reduces opportunities to modify executable instructions","It guarantees all side-channel safety","It eliminates memory allocation","It makes code mutable across tenants"],[0],"W^X is a hardening measure, not a complete security proof.",null],
["Does read-only executable memory prevent Spectre?",["No; speculative side channels need separate mitigations","Yes, always","Yes, if the actor is serial","Yes, if code is AOT"],[0],"Instruction immutability does not prevent speculative leakage.",null],
["Why might different trust domains require separate CPU placement?",["To reduce exposure to shared microarchitectural resources","To make every actor serial","To eliminate ownership checking","To share secrets faster"],[0],"Placement is one possible mitigation; hardware and OS guarantees need verification.",null],
["What if a host cannot meet required tenant security policy?",["Reject admission or use an authorized stronger fallback","Silently weaken policy","Allow arbitrary FFI","Ignore the tenant configuration"],[0],"Fail-closed admission must not silently downgrade security.",null],
["Why configure tenant security policy externally?",["Operators can enforce policy independently of untrusted application code","Applications should self-grant authority","External policy eliminates all risks","Policy must be embedded in every actor"],[0],"Trusted configuration or a broker can supply policy; application declarations cannot override ceilings.",null],
["What are the five correctness-by-construction pillars?",["Representation, construction, transition, capability and verification (see explanation)","Syntax, formatting, logging, storage and networking","Threads, processes, sockets, disks and CPUs","Parsing, linking, loading, running and exiting"],[0],"Imagine a store with one rule. Every order must be paid before it ships. The five pillars address different parts of enforcing that rule. They work together throughout the design.\n\nFor example, even a caller with shipping authority must wait for payment. And a paid order still requires an authorized caller. The diagram shows how to design and check both conditions.","Think about valid states, how they begin and change, who can change them and how you check the rules."],
["Why distinguish fnc, mtd and routine contracts?",["To preserve explicit execution and effect information","To hide suspension","To make all declarations identical","To eliminate types"],[0],"Declaration forms must preserve their semantic execution contracts.",null],
[
  "Two helpers each wait one second. One suspends the task and the other blocks its worker thread. Why does Atto reject “colorless” functions that hide this difference?",
  [
    "Callers and the compiler need to know whether the worker can run other tasks during the wait (see explanation).",
    "Both helpers return the same result, so the scheduler can safely swap them without checking how they wait.",
    "Calling either helper from an async function automatically frees the worker during the wait.",
    "Marking a function as suspending guarantees that every call yields to another task."
  ],
  [
    0
  ],
  "Imagine two tasks on one worker. A waits one second before retrying a request. B is ready to answer a customer. If A suspends, B can run during that second. If A blocks the thread, B has to wait too.\n\nRust already distinguishes async fn from ordinary functions. The gap is that an ordinary helper can call std::thread::sleep, and its signature gives no warning that it blocks. Calling it inside async code still ties up the worker. In Tokio, awaiting tokio::time::sleep lets the executor run B while the timer is pending.\n\nAtto calls this information a function’s “color”. Its design keeps suspension and blocking visible to callers, even through wrappers. That lets the compiler check whether a call is allowed in a given context. A suspends fnc may pause, but a result that is ready immediately needs no pause.",
  "There is only one worker. A timer starts, then a customer request arrives. Does the request have to wait for the timer?"
],
["What does exactly-once callback cardinality mean?",["The declared invocation contract requires one invocation","It may run any number of times","It must never run","It guarantees exactly-once distributed effects"],[0],"Invocation cardinality describes calls under the specified contract, not arbitrary external effects.",null],
["How can callback cardinality help reclamation?",["It can constrain capture lifetimes and retirement obligations","It removes all lifetime analysis","It makes all captures immortal","It guarantees callbacks never escape"],[0],"Cardinality combines with escape, cancellation and ownership analysis.",null],
["How can types prevent invalid state transitions?",["Represent allowed states and expose only valid transitions","Use unchecked integer casts","Allow every transition","Remove state information"],[0],"Typed state APIs can make invalid transitions unrepresentable or rejected.",null],
["How does formal verification differ from testing?",["Proof establishes a property under assumptions; tests exercise cases","They are identical","Tests prove every possible execution","Proof needs no assumptions"],[0],"Both are valuable and neither automatically certifies the entire system.",null],
["Why use ownership MIR?",["To represent ownership obligations before backend lowering","To store screenshots","To eliminate parsing","To replace all runtime checks"],[0],"A common semantic representation supports analysis and verification across backends.",null],
["What is translation validation?",["Checking that a particular transformation preserves specified semantics","Comparing source filenames","Testing only compiler startup","Assuming all optimizations are correct"],[0],"Validation checks transformations under a defined model and assumptions.",null],
["What is a package proof receipt?",["Evidence bound to an artifact and stated verification obligations","A package download counter","A guarantee with no assumptions","A replacement for source code"],[0],"The proposed receipt records verifiable evidence and its scope.",null],
["Why bind proof receipts to exact dependencies?",["To reject stale or substituted evidence","To permit arbitrary substitutions","To remove version tracking","To make hashes prove publisher identity alone"],[0],"Evidence must match actual artifacts and dependency identities; authentication is separate.",null],
["What does define mesh represent in the ML proposal?",["A logical device topology","An actor mailbox","A file format","A garbage collector"],[0],"A mesh describes logical placement axes for distributed computation.",null],
["How do shard! and replicate! place a tensor on two GPUs, and how do the same ideas apply to actors?",
  [
    "Sharding splits the work or data by key or slice. Replication keeps copies of the same data.",
    "Sharding keeps a full copy on each GPU. Replication splits the tensor into slices.",
    "Sharding moves all actors to one host. Replication divides their IDs between hosts.",
    "Both strategies give every host an independent writer for every actor."
  ],
  [
    0
  ],
  "In the ML proposal, shard! can put rows 1–4 of an eight-row tensor on GPU 1 and rows 5–8 on GPU 2. With replicate!, both GPUs hold all eight rows. Splitting saves memory per GPU. Copies let both GPUs read locally, but updates need coordination.\n\nThe same ideas apply to actors. Route accounts 1–50 to host A and 51–100 to host B. That splits the load. For recovery, each host can also keep a backup of the other shard’s state. If A fails, B can take over after the system verifies the backup is current and prevents A from writing again. Each account still has one active writer.\n\nThe actor example illustrates a placement policy. The two ML operators describe tensor placement.",
  "If GPU 1 disappears, does GPU 2 still have every row? Now ask the same question about a host and its account records."],
["Why is tensor ownership important on GPUs?",["Device allocations and asynchronous operations need safe lifetimes","GPU memory never needs freeing","All GPU operations are synchronous","Tensors cannot alias"],[0],"Resource lifetime must account for outstanding device work.",null],
["Can an actor own GPU memory?",["The target can model device allocations as owned resources","No resource can be owned","Only if GPU memory is copied to CPU","Only if all actors share pointers"],[0],"Device ownership requires backend and capability support; not a universal implementation claim.",null],
["How could Atto distribute ML across machines?",["Through typed actor communication and device-aware placement","By sharing raw pointers over networks","By requiring one global heap","By ignoring network failures"],[0],"Distributed execution needs transport, placement, synchronization and recovery contracts.",null],
["How can MPI relate to Atto actors?",["MPI can provide interoperable distributed communication where supported","MPI is a replacement for ownership","MPI automatically makes actors durable","MPI is a compiler backend"],[0],"MPI interop needs explicit buffer ownership and completion contracts.",null],
["Why budget VRAM, RAM and SSD separately?",["They have different capacity, latency and transfer characteristics","They are identical resources","SSD is always faster than VRAM","Only RAM has capacity limits"],[0],"Placement should respect device budgets and transfer costs.",null],
["Why might an MLIR backend benefit Atto?",["It can support multi-level lowering for heterogeneous computation","It guarantees every optimization is correct","It replaces actor semantics","It requires interpretation"],[0],"MLIR is a candidate compiler infrastructure; semantic and backend qualification remain necessary.",null],
["What makes Atto truly special as a programming language? (Pick one.)",["Ahead-of-time (AOT) compilation of an actor-native programming model","Actors having separate heaps and their own execution stacks","Borrow checking, ownership enforcement and static analysis","The Atto Indexer","Atto macros","Optional JIT optimizations and instrumentation"],[1],"The defining architectural feature emphasized here is actors having separate heaps and their own execution stacks. Actor-local heaps establish ownership boundaries, while logical invocation stacks allow work to suspend and resume independently of OS threads. Concurrent actors may have multiple live invocation stacks. AOT compilation and static ownership and borrow analysis are essential complementary features, but are not the single answer sought here. Erlang also uses separate process heaps, so this is not a claim that Atto invented the concept. The target combines these boundaries with AOT and compiler-managed reclamation.","Focus on the actor's memory and execution architecture rather than compiler techniques or supporting tools."],
["Can an application actor exist without an owning supervisor under the explicit-assignment proposal?",["No; every admitted actor incarnation has one owner (one supervisor)","Yes, if serial","Yes, if durable","Yes, if AOT"],[0],"The runtime root is a supervisor bootstrap exception, not an orphan application actor.","Distinguish runtime bootstrap, explicit selection and lifecycle authority."],
["Who creates the parentless root supervisor?",["The trusted runtime (OresVM or the qualified host runtime), during domain initialization and before admitting the first application actor","The first application actor, after it begins handling messages","The compiler indexer when it discovers an actor declaration","The first mailbox sender, which automatically gains supervision authority"],[0],"Each independently governed domain has a runtime-minted root supervisor. Domain initialization may be eager at startup or, if supported by the runtime, lazy when the first actor creation request triggers domain initialization. In the lazy case OresVM or the qualified host runtime must establish the root and its authority before admitting the first application actor; the actor never creates its own root. Concurrent first-spawn requests must converge on one root per domain, and initialization failure must prevent actor admission. Other supervisors may be created on demand through authorized lifecycle operations, but are not automatically created for every actor. Explicit supervisor assignment remains distinct from root bootstrap. Lazy initialization is a possible implementation strategy, not a claim that it is currently implemented or mandated.","Distinguish when the runtime initializes a domain from when an application actor is admitted."],
[
  "If a checkout actor spawns a payment actor, does checkout automatically become its supervisor?",
  [
    "No. Requesting a spawn does not give checkout the authority to supervise payment (see explanation).",
    "Yes. The actor that requests a spawn always decides when the new actor restarts.",
    "Yes, if checkout keeps the ActorRef returned by the spawn.",
    "Only until payment handles its first message. Then the root supervisor takes over."
  ],
  [
    0
  ],
  "Spawning answers “Who asked for this actor to be created?” Supervision answers “Who is responsible if this actor fails?” Those can be different roles.\n\nSuppose checkout requests a payment actor and explicitly selects the authorized Orders supervisor. Orders already supervises checkout. The two actors are now siblings in the supervision tree, even though checkout requested the spawn.\n\nIf payment crashes, Orders receives the failure notice and applies its policy. It might restart payment or escalate the failure. Checkout can send messages through an ActorRef, but that reference gives it no power to restart payment.\n\nAn actor can also serve as a supervisor if it has that separate role and authority. It must be selected as the owning supervisor. Each managed actor has exactly one.",
  "If payment crashes, who receives the failure notice and applies the restart policy?"
],
["Should bare actor spawn silently inherit a supervisor under the new proposal?",["No; explicitly select an authorized supervisor or explicit scope","Yes, always","Only when no root exists","Only across tenants"],[0],"Chapter 13 requires an explicit supervisor or authorized scope. The compiler must reject a missing or ambiguous selection. The exact syntax remains open.","Distinguish runtime bootstrap, explicit selection and lifecycle authority."],
["Can an actor have two owning supervisors?",["No; monitoring and group membership do not confer ownership","Yes, if both agree","Yes, across tenants","Yes, if both are serial"],[0],"Each incarnation has one owning supervisor; observers do not own its lifecycle.","Distinguish runtime bootstrap, explicit selection and lifecycle authority."],
["How should migration and hot replacement preserve supervision?",["Use authorized lifecycle transitions and generation fencing","Silently choose a new default owner","Publish two active owners","Reuse stale authority"],[0],"Preserve logical supervision authority or explicitly authorize a compatible transition; cross-domain adoption remains prohibited unless separately specified.","Distinguish runtime bootstrap, explicit selection and lifecycle authority."],
["Why are the Java/JVM and .NET compiler targets strategically valuable to Atto?",["Reach JVM and .NET developers","Explore reuse of mature JVM and .NET libraries","Create potential opportunities for Oracle and Microsoft ecosystem support or sponsorship","Exercise Atto runtime portability and interoperability","Require all Atto programs to use a tracing GC","Guarantee corporate sponsorship"],[0,1,2,3],"These are strategic objectives, not existing sponsorship commitments or proof of library compatibility. JVM and .NET targets can broaden adoption and expose runtime assumptions.","Think about developer communities, libraries, portability and ecosystem partnerships."],
["Which developer communities could Atto's JVM and .NET targets help reach?",["Java, Kotlin and Scala developers","C#, F# and other .NET developers","Only developers who already use Atto","Only native C developers"],[0,1],"Existing managed-runtime communities may benefit from familiar deployment and library ecosystems, subject to qualified interoperability.","Consider the languages supported by each ecosystem."],
["Why might Atto seek relationships with Oracle and Microsoft?",["Technical collaboration, ecosystem visibility and possible sponsorship","Automatic entitlement to funding","Permission to bypass actor isolation","A requirement to abandon other compilers"],[0],"Oracle and Microsoft are potential ecosystem partners, not confirmed sponsors. Independent native backends remain important.","Distinguish potential partnership from a guaranteed outcome."],
["Why test JVM and .NET library imports both inside and outside actors?",["To distinguish actor-local foreign state from host-side services and validate both boundaries","To permit unrestricted mutable sharing","To bypass the scheduler","To eliminate all native backends"],[0],"Actor-local imports must preserve isolation; host-side imports need explicit capability and lifecycle boundaries. Test each supported profile separately.","Consider where foreign objects live and who owns them."],
["Does importing a garbage-collected JVM or .NET library necessarily violate Atto's zero-GC objective?",["Not necessarily: foreign managed objects can remain in an explicitly bounded foreign runtime","Yes, any foreign GC is forbidden by definition","No, foreign references can freely escape into any actor","It proves Atto itself requires tracing GC"],[0],"Atto's compiler-managed reclamation target is distinct from a foreign runtime's internal GC. Foreign handles, lifetime, retention and pause effects require explicit contracts; strict profiles may reject such imports.","Separate Atto-owned memory from foreign managed memory."],
["What must be checked before exposing a foreign mutable object to multiple actors?",["Ownership, aliasing, thread safety, capability and lifetime contracts","Only its class name","Only whether it is garbage collected","Nothing if it is a Java or C# object"],[0],"A managed reference is not automatically safe to transfer. Reject unchecked mutable aliases; use qualified copying, immutable sharing or capability-mediated services.","Managed memory safety does not imply actor isolation."],
["How should blocking foreign library calls and callbacks interact with Atto actors?",["Use declared effects, qualified execution lanes and generation-fenced callback admission","Block any scheduler carrier without limits","Invoke callbacks after actor retirement","Hide blocking and suspension from static analysis"],[0],"Foreign blocking, reentrancy, cancellation and callback lifetime must be explicit. Unsupported contracts fail closed; callbacks cannot revive retired incarnations.","Consider scheduler starvation and stale callbacks."],
["What does successful JVM or .NET library interoperability prove about Atto's other backends?",["Only the tested backend, library, profile and contract are qualified","All native backends automatically support the library","Every TenantVM can import arbitrary code","AOT and isolation are automatically verified everywhere"],[0],"Interop evidence is scoped to exact artifacts, backend and trust profile. Native AOT, JVM/CLR hosting and restricted guests need independent qualification.","Separate a passing interoperability test from universal portability."],
[
  "You build the same Atto program for the JVM, .NET and WebAssembly. What can differ across compiler backends? (Pick true statements.)",
  [
    "The Java backend targets the JVM and GraalVM Native Image. The .NET backend targets CIL and .NET Native AOT.",
    "The Rust-based compiler can target WebAssembly. Running the resulting module requires a compatible host.",
    "Calling a Java library on the JVM can work even when that library has no supported binding on another backend.",
    "A backend can reject an unsupported feature even when another compiler accepts it.",
    "Once the JVM backend passes an actor test, the .NET and WebAssembly backends have passed that test too.",
    "A backend may silently drop Atto’s borrowing rules if its host has a garbage collector."
  ],
  [
    0,
    1,
    2,
    3
  ],
  "Imagine a report generator that uses a Java PDF library. Its Atto calculations may be portable, but a .NET or WebAssembly build needs a supported way to generate that PDF. The compiler should diagnose an unsupported dependency.\n\nBackends can differ in code generation, host libraries, platform services and feature coverage. For a supported feature, the same Atto ownership and actor rules apply. Test each backend and configuration independently. Producing JVM bytecode, CIL or Wasm alone does not establish that all guest code was compiled ahead of time.",
  "Which parts of a PDF generator belong to the language, and which depend on the target machine or its libraries?"
],
[
  "A server runs Atto guest code on one worker instead of several. While an actor awaits a network reply, what can the NIO reactor, Mailmen and scheduler do? (Pick true statements.)",
  [
    "The host’s NIO reactor can detect socket readiness or I/O completion while the guest invocation is suspended.",
    "Mailmen act as mailbox I/O reactors. They can serialize outgoing messages and deserialize incoming messages without running guest handlers.",
    "The scheduler can run another eligible actor on the guest worker while the first invocation waits.",
    "In the usual multithreaded guest mode, eligible handlers can also execute in parallel on different workers.",
    "Single-threaded guest execution requires every host service to run on the guest worker.",
    "The NIO reactor must run the actor’s handler itself as soon as a socket is readable."
  ],
  [
    0,
    1,
    2,
    3
  ],
  "Atto’s primary design uses multiple guest workers. The single-threaded alternative allows one worker at a time to run guest code in that domain. Several invocations can still be in progress.\n\nSuppose actor A awaits a reply. Its continuation keeps its place while the worker runs actor B. The host’s nonblocking I/O (NIO) reactor watches for I/O events. Once the result is ready, the scheduler can resume A on the guest worker.\n\nMailmen handle mailbox I/O. For example, an actor sends a status update to a supervisor that also has an actor mailbox. A Mailman serializes the outgoing message into a form the mailbox can carry, checks admission and deserializes it for the receiver. A reply travels the other way. Local delivery can use a checked copy or lease without sending bytes over a socket. The scheduler runs the receiver’s handler. Supervisor failure notices use the separate CONTROL lane.",
  "If actor A is waiting and actor B is ready, who watches the socket, who delivers mailbox messages and who runs B?"
],
[
  "You call choose(alice, bob) with two Person objects. How does Atto pass them without requiring C-style & and * at the call site, and what does rebind change? (Pick true statements.)",
  [
    "An ordinary object argument is borrowed for the call by default. The caller keeps ownership.",
    "The compiler can reuse the incoming reference without creating a separate local copy of the pointer.",
    "With rebind Person p, the function can use set p <- bob; to make its local p refer to Bob. The caller’s alice still refers to Alice.",
    "Changing which object p refers to does not by itself grant permission to modify either object.",
    "Because the call looks like Java, Atto must allocate a new reference slot for every object argument.",
    "After set p <- bob; the caller’s alice variable also refers to Bob."
  ],
  [
    0,
    1,
    2,
    3
  ],
  "In C you might write &x to take an address and *p to access the value there. For ordinary Atto object calls, write choose(alice, bob) and use p.value inside the function. The compiler checks the borrow.\n\nJava passes an object reference by value. Reassigning the parameter changes the local reference. Atto’s intended default is a scoped read-only borrow for ordinary nonprimitive arguments. A parameter starts fixed. The compiler may reuse the reference directly, even avoiding a separate copy of the reference itself. A calling convention can still require a copy. Neither language needs to clone the object just to call the function.\n\nWith rebind, only the local name switches objects. The example returns Bob’s value, and the caller’s alice still refers to Alice. A compiler can defer creating a new local value until set executes. Use mut for permission to modify the borrowed object. Primitive values keep their value semantics.",
  "Trace p before and after set p <- bob; in the example. Which name belongs to the caller? Which name exists only inside choose?"
],
[
  "What does :: mean in Atto, and when do you use a single dot instead? (Pick true statements.)",
  [
    "Cart::new() and Point::make(2, 3) call compiler-provided virtual construction methods for a class and a struct.",
    "In fnc square(int x) -> int :: the double colon marks the start of the function body.",
    "Use a dot for ordinary static members and nested names, as in Point.diagonal(2) and shop.pricing.total(cart).",
    "Every Atto function needs :: before its body, even when the body uses braces.",
    "Any static factory can use :: in place of a dot, so Point::diagonal(2) and Point.diagonal(2) are interchangeable.",
    "Atto uses :: between every pair of module and namespace names, just like a Rust path."
  ],
  [
    0,
    1,
    2
  ],
  "Look at what sits on either side of ::. After a type name, ::new and ::make select special construction operations supplied by the compiler. Cart::new() constructs a class instance. Point::make(2, 3) constructs a struct value. Here “virtual” describes a compiler-provided operation. An ordinary static factory like Point.diagonal(2) uses a dot.\n\nAfter the return type in the square example, :: ends the header. The body returns x * x and ends at end. A brace-style function can omit ::.\n\nCompare Rust’s shop::pricing::total(cart) with Atto’s shop.pricing.total(cart). Follow the dots to find the module and then its function. These examples illustrate the intended syntax. Support varies by compiler.",
  "Look at the token after each ::. Is it a construction operation, or are you about to read the body of a function?"
],
[
  "In Cart::new() and Point::make(2, 3), what does Atto mean by a virtual construction method?",
  [
    "The compiler recognizes the operation on the type and applies its construction rules. It can use the same code as ordinary construction.",
    "The compiler must generate a separately callable fnc or mtd for every virtual call.",
    "The runtime picks an override from an existing object’s virtual method table.",
    "The programmer must declare a static method named new or make before using this syntax."
  ],
  [
    0
  ],
  "For these calls, think of syntactic sugar. Cart::new() means new Cart(). Point::make(2, 3) means make Point(2, 3). The compiler checks the chosen constructor and its arguments. Your constructor still supplies the initialization logic.\n\nThere is no instance yet to dispatch on. The compiler may emit a helper or inline the work. The syntax alone promises no extra function, method or virtual table entry.",
  "Which object could receive an ordinary instance call before the constructor creates it?"
],
[
  "A function finishes using a temporary list. How does Atto’s memory-management goal differ from tracing garbage collection in Java or .NET?",
  [
    "A tracing collector follows references at runtime. Atto aims to use ownership and checked borrows to plan when storage can be reclaimed.",
    "A tracing collector frees every list as soon as the function that created it returns.",
    "Borrow checking periodically scans the heap for objects that no code can reach.",
    "Atto requires the programmer to free every borrowed list by hand."
  ],
  [
    0
  ],
  "A tracing collector starts from live references, such as local variables, and follows them to find reachable objects. Unreachable storage can be reclaimed during collection.\n\nIn Atto’s design, the compiler checks who owns the list and whether anyone still borrows it. If the function owns it and no borrow survives, generated cleanup can release it at the end of its lifetime. If the function returns ownership, the caller keeps it alive. The borrow checker verifies safety. Generated code and the runtime reclaim memory.",
  "What changes if the function returns the list to its caller?"
]
];
// Expand repeated fallback hints once, before grading or shuffling.
for(const q of questions){
 if(q[4]===null)q[4]="Consider the distinction shown by the question: "+q[0].replace(/\?$/,".");
}
const explanationDiagrams = {
"A function finishes using a temporary list. How does Atto’s memory-management goal differ from tracing garbage collection in Java or .NET?": "| Approach | Key question | When? |\n| --- | --- | --- |\n| Tracing GC | Reachable? | Collection |\n| Borrow check | Safe to release? | Compilation |\n| Cleanup | Lifetime over? | Execution |",
"In Cart::new() and Point::make(2, 3), what does Atto mean by a virtual construction method?": "| Type | Virtual call | Equivalent |\n| --- | --- | --- |\n| Class | C::new() | new C() |\n| Struct | S::make(x) | make S(x) |",
  "What does :: mean in Atto, and when do you use a single dot instead? (Pick true statements.)": "| Context | Atto | Meaning |\n| --- | --- | --- |\n| Class | ::new | Construct |\n| Struct | ::make | Construct |\n| After result type | :: | Body starts |\n| Static member | . | Select |\n| Nested name | . | Select |",
"You build the same Atto program for the JVM, .NET and WebAssembly. What can differ across compiler backends? (Pick true statements.)": "| Compiler | Target example | Check separately |\n| --- | --- | --- |\n| atto-source.java | JVM | Java library |\n| atto-source.net | .NET | CIL or Native AOT |\n| atto-source.rs | Wasm | Host imports |",
"A server runs Atto guest code on one worker instead of several. While an actor awaits a network reply, what can the NIO reactor, Mailmen and scheduler do? (Pick true statements.)": "| Work | One guest worker | Multiple guest workers |\n| --- | --- | --- |\n| NIO reactor | Socket I/O | Socket I/O |\n| Mailmen | Mailbox I/O | Mailbox I/O |\n| Guest code | A pauses, B runs | A and B can run together |",
"You call choose(alice, bob) with two Person objects. How does Atto pass them without requiring C-style & and * at the call site, and what does rebind change? (Pick true statements.)": "| Name | Before set | After set |\n| --- | --- | --- |\n| Caller’s alice | Alice | Alice |\n| Local p | Alice | Bob |\n| Caller’s bob | Bob | Bob |",
  "You’re contributing to AttoLang and find ores and oreslang in older files. Where did those names come from?": "| Found in | Example | Contributor action |\n| --- | --- | --- |\n| Current guide | Oreslang | Use AttoLang |\n| Legacy test | demo.ores | Keep filename |\n| Runtime docs | OresVM | Keep name |",
  "Under the branding contract, which command and project names correspond to the Atto driver, compiler and formatter?": "CLI ROLES (naming contract)\n\n atto        developer / driver CLI\n attoc       compiler CLI where implemented\n atto-format formatter project\n\nNaming contract does not certify that every\nbackend exposes every command.",
  "What does the draft native-header separate-compilation proposal require for consuming a .atto.h interface?": "CLIENT --(generated or validated .atto.h)--> PROVIDER ABI\n\nInterface must include:\n target triple, data layout, calling convention,\n runtime ABI version, qualified symbols,\n parameter/result representations, ownership and borrow\n lifetimes, effects, error convention, actor protocols.\n\nUnknown schema or unsupported types -> fail closed.\nDigest = integrity identifier, not publisher authentication.\nAll tests/proofs NOT_EXECUTED until recorded.",
"An Atto library exports a function that returns a borrowed buffer. How should the compiler generate its proposed .atto.h native header for clients without the library source?": "| Contract | Client needs | Prevents |\n| --- | --- | --- |\n| ABI | Layout | Wrong offsets |\n| Borrow | Lifetime | Stale access |\n| Effects | May suspend | Invalid call |",
  "Which file suffixes and roles does the current Atto proposal assign?": "FILE ROLES (proposal)\n\n .atto    canonical source (authoritative)\n .atto.h  proposed native header (ABI-level separate compilation)\n .attoh   generated human-readable semantic report\n .attoi   canonical generated semantic metadata\n .ores    legacy compatibility-preserved suffix\n\n.attoh is not editable source,\ntrusted metadata or a cache key.",
  "Which statements about actor heaps are correct under the target contract?": "OS PROCESS\n OresVM runtime root\n   Actor A incarnation -> [ one actor heap, <= 4 GiB ]\n   Actor B incarnation -> [ one actor heap, <= 4 GiB ]\n   Non-actor supervisor -> runtime CONTROL state (no actor heap)\n\nHeap references: unsigned 32-bit actor-relative offsets\nOnly owning incarnation's turns touch its heap\nRetirement: physical quiescence + payload scrub",
  "Which statements about supervision structure are correct under the proposed contract?": "Runtime / tenant\n  Runtime-minted root supervisor\n    +-- Supervisor A\n    |     +-- Actor A1\n    |     +-- Actor A2\n    +-- Actor B\n\nExactly one parent per non-root supervisor.\nExactly one owning supervisor per actor incarnation.\nSpawning actor is not automatically supervising parent.\nFailure notices: reserved CONTROL lane, never DATA.",
  "Can an actor also be a supervisor under Atto's proposed model?": "Supervisor role\n  +-- non-actor supervisor: no DATA inbox, no actor heap\n  +-- actor-supervisor: own heap/stacks, may have DATA mailbox\n\nSupervisorRef and CONTROL authority are never\nobtained by casting ActorRef.\nActor-supervisor source grammar is still unspecified.",
  "Which statements accurately compare Atto's target design with Erlang?": "ERLANG                         ATTO TARGET\nBEAM bytecode, optional JIT     full AOT\nTracing GC                     compiler-managed reclamation (no required tracing GC)\nUnbounded mailboxes by default bounded channels / backpressure\n\nPriority alone does not guarantee fairness.\nTarget/design differences, not full implementation parity.",
  "What should happen when a bounded mailbox or stdio channel is full?": "Sender --> [ bounded channel ] --> Receiver\n                   FULL\n                    |\n      +-------------+-------------+\n      v                           v\n suspend/wait               capacity failure\n (when allowed)             (nonblocking send)\n\nNo silent loss, no unbounded memory default.",
  "What is OresVM's role in the target runtime architecture?": "OS process\n  OresVM (trusted runtime root)\n    +-- supervision / capability brokering / carrier pools\n    +-- TenantVM A --> actors (private state)\n    +-- TenantVM B --> actors (private state)\n\nNot a source interpreter or hardware VM by default.",
  "What does copy! represent under the candidate copy and ownership contract?": "copy! on a:\n  fresh concrete root b\n  immediate fields copied; embedded values by value\n  immutable refs may be reused\n  mutable descendants: read-only sharing only when verified\n\nIf sharing cannot be verified -> reject (E_COPY_SHALLOW_ALIAS).\nNo implicit deep copy or copy-on-write.",
  "What does copy!! represent under the candidate copy and ownership contract?": "copy!! on a:\n  fresh mutable graph b\n  explored with one memo/context per invocation\n  internal repeated refs and cycles preserved where supported\n  failure -> rollback unpublished allocations\n\nRequires DeepCopyable; separate from Copyable.\nNot implicit on send.",
  "A cart owns a mutable list of items. Under Atto’s intended borrowing rules, which ways of reading or updating that list are allowed? (Pick all that apply.)": "| List access | Other access | Result |\n| --- | --- | --- |\n| Read | Read | Allowed |\n| Read | Write same list | Conflict |\n| Write | Write same list | Conflict |\n| Read ends | Then write | Allowed |\n| Read | Edit deep copy | Allowed |",
  "An actor declared with define serial actor is handling message A. It pauses at await, and message B arrives. What can happen next? (Pick true statements.)": "| Stage | Message A | Message B |\n| --- | --- | --- |\n| B arrives | Waiting for reply | Queued |\n| A resumes | Uses reply | Queued |\n| A finishes | Done | Can start |",
  "One ordinary Atto actor receives two messages. Without a serial restriction, when can their handlers run at the same time, and which worker threads can run them? (Pick true statements.)": "| Actor class | Worker pool | Who uses it? |\n| --- | --- | --- |\n| Shared | VM-wide | Trusted shared actors |\n| Isolated | Private | One isolated actor |\n| Untrusted | Tenant pool | Actors in that TenantVM |",
  "What does the suspends fnc effect communicate?": "suspends fnc\n  may suspend 0..N times\n  not a must-suspend marker\n  no artificial yield or thread required\n\nStatic effect still travels with the callable\nso callers reason about lifetimes and cancellation.",
  "Why give actors separate heaps? (Pick true statements.)": "[ Actor A heap ] -- typed transfer ---> [ Actor B heap ]\n   local ownership analysis                  local ownership analysis\n\nNo arbitrary mutable alias edge.\nNot a guarantee of deadlock freedom or\nelimination of message/effect/capability checks.",
  "What does checkpoint! aim to support?": "Actor state --> consistent checkpoint --> durable storage\n                      |\n                      v\n              later restore/recovery\n\nRequires consistency, message settlement,\nschema compatibility and generation fencing.",
  "What does migrate! aim to support?": "Source actor/authority -- fence old owner --> target actor\n        |                                        |\n        +--- settle messages / recovery ---------+\n                  then activate new owner\n\nCopying bytes alone is not migration; placement migration\nand hot-upgrade heap migration are separate operations.",
  "What is the purpose of incarnation fencing?": "Old incarnation refs/tickets/continuations\n  generation 7 --> rejected after fence\n  current generation 8 --> accepted\n\nRestart = new generation/heap.\nHot upgrade = same incarnation, new code generation.",
  "Does Atto require one OS process per tenant?": "One OS process\n  OresVM\n    +-- TenantVM A (principal, generation, authority)\n    |     +-- tenant-private symbols/grants/actors\n    +-- TenantVM B\n\nLogical isolation depends on validated profile;\noptional OS sandbox may add defense in depth.",
  "What is Atto's intended compilation model?": "Atto source --> AOT compiler --> target executable\n                                     |\n                                     v\n                                 execution\n\nOptional host-side JIT for optimization,\ninstrumentation or metadata only.\nNo mandatory runtime guest JIT/interpreter.",
  "Which are plausible incremental compilation boundaries in Atto?": "Package\n  +-- Namespace scope\n        +-- Actor interface / unit [proposed boundary]\n        +-- Actor interface / unit\n\nPackages and namespaces have explicit invalidation;\nactor boundaries are proposed additional units.\nChanged contracts invalidate dependents.",
  "What does the deep-learning computation proposal say about actors, tensors, graphs and kernels?": "Actors coordinate coarse-grained work\n  e.g. expert workers, routing, batching, supervision\n\nTensors hold numerical data (shape, dtype, placement)\nGraphs represent mathematical dependencies\nKernels execute numerical operations\n\nNo actor per neuron/tensor element/kernel launch.\nDesign proposal; backends NOT_VERIFIED.",
  "When you run atto build, what does the driver do, and where does attoc fit in?": "| Step | Tool | Job |\n| --- | --- | --- |\n| 1 | atto build | Coordinate build |\n| 2 | attoc where supported | Compile source |\n| 3 | Output | Artifact ready to run |",
"You change how an Atto pricing actor calculates a discount. How should incremental compilation decide what to rebuild? (Pick true statements.)": "| Edit | Dependent | Action |\n| --- | --- | --- |\n| Formula | Calls only | May reuse |\n| Formula | Inlined it | Rebuild |\n| Message type | Sender | Recheck |",
  "How does Atto's ownership model address shallow-copy aliasing problems familiar from Go? (Pick true statements.)": "GO: shallow slice descriptor copy shares backing array\n\n  a ----+\n        +----> [ 10 | 20 | 30 ]\n  b ----+             ^\n                 b[1] = 99 also visible via a\n\nATTO candidate:\n  copy!  fresh root + verified read-only sharing;\n         unproved mutable sharing -> E_COPY_SHALLOW_ALIAS\n  copy!! explicit fresh mutable graph (DeepCopyable)\n\nTracing GC alone does not enforce access rules.",
  "What does the atto run entry point do, and what is its implementation status?": "Developer\n    │ atto run\n    ▼\n┌─────────────────────────┐\n│ atto — CLI driver       │\n│ coordinate build + run  │\n└───────────┬─────────────┘\n            ▼\n attoc / selected compiler\n            │ AOT compilation\n            ▼\n     [target artifact]\n            │ launch\n            ▼\n      Running program\n\nReported: launcher + compiler-arg passthrough\nProposed: scheduler policy consumption, debugger\nExact mechanics vary by target.",
  "Which compiler is described as lightweight Cranelift AOT, actor-free, and intended for serverless lambdas and CLI tools?": "atto-source.mini\n  Cranelift AOT, actor-free (just tasks)\n  intended for serverless lambdas and CLI tools\n  actors rejected pre-IR\n  restricted Linux x86_64 scalar bootstrap\n  no full-language AOT certified",
  "Which are suitable use cases for long-running actors? (Pick all that apply.)": "Long-lived logical actor identity/state\n  +-- persistent connections and sessions\n  +-- durable workflows and recovery\n  +-- agents, devices, multiplayer state\n  +-- recovery/replay with recorded events\n\nNot guaranteed by lifetime alone:\nexactly-once external effects without protocol/idempotency.",
  "What is the difference between serial actor execution and single-thread affinity? (Pick true statements.)": "Serial policy (proposed)         Affinity policy (separate)\n one live DATA receive            none / sticky / pinned / dedicated\n Fixed(1) carrier cap             worker placement preference/constraint\n suspended receive:              pinned = one shared nominated worker\n  carrier released,              dedicated = exclusive reserved carrier\n  stack/quota retained\n\nAffinity is not OS CPU pinning or hard real-time.\nPinned worker does not make actor semantically serial.",
  "What is a TenantVM in Atto? (Pick true statements.)": "OS process\n  OresVM (trusted root)\n    +-- TenantVM(tenant=acme, gen=7)\n    |     tenant-private symbols/grants/budgets/actors\n    |     identity = principal + generation + opaque authority\n    +-- TenantVM(tenant=globex, gen=4)\n\nShared process is not automatically a hardware VM.\nUntrusted profile requires validated sandbox; fail closed.",
  "How does Atto's target design compare with Rust? (Pick true statements.)": "RUST                          ATTO TARGET\nstatic ownership/borrowing     borrow-by-default profile (opt-in target)\nexplicit Send/Sync bounds      actor heaps + typed messages + supervision\nno required tracing GC         no required tracing GC (shared goal)\nmodules/crates/packages        packages, namespaces, proposed actor boundaries\n\nRust can implement actors/heaps via libraries.\nAtto designs not certified across all compilers.",
  "What does rebind permit in Atto's opt-in borrow-default profile? (Pick true statements.)": "Caller binding ----------> Object A\n                              ^\n                              |\nBorrowed formal p ------------+  (no local rebinding by default)\n\nWith rebind:\n  set p <- bob;   // changes only local binding\n                  // caller still holds original\n\nrebind != caller write-back, != field mutation,\n!= deep copy, != overload selection.\nTarget profile; guest execution unverified.",
  "How do Rust Send and Sync compare with Atto actor ownership? (Pick true statements.)": "RUST THREADS              ATTO ACTOR / TENANT MODEL\nSend: transfer ownership    same-tenant: take! / share! / safe copy\nSync: shared refs safe       actor heap isolation + typed messages\n                              Sendable != Serializable\n\nCross-tenant: trusted broker only,\nbounded versioned wire payloads, no pointers/aliases/handles/callbacks.\nNative threads still need synchronization.",
  "Why might Atto potentially compile faster than Rust? (Pick plausible architectural reasons, not measured results.)": "Actor A edit --> local ownership check --> codegen A\n                      |\n             stable interface/digest\n                      |\n              reuse B and C (target)\n\nPotential architectural benefit only.\nRust also supports incremental/parallel builds.\nRequires reproducible benchmarks before any speed claim.",
  "What does zero-GC mean in Atto's target design? (Pick true statements.)": "Allocation → ownership / lifetime analysis\n                       │\n                       ▼\n             compiler-emitted cleanup\n                       │\n                       ▼\n              reclaimed storage\n\nActor retirement → quiesce → scrub → reclaim\n\nALL BACKENDS (target)\n Native / JVM / .NET / OCaml-based → no GC dependency\n                       │\n              independent qualification\n\nDisabling GC alone ≠ safe reclamation.",
  "How do tasks, actors and native threads differ in Atto's target model? (Pick true statements.)": "Logical concurrency\n  Task: computation / suspend-resume\n  Actor: identity + mailbox + sealed state + supervision\n        |\n        v\nRuntime carrier pools --> OS native threads\n\nActors/tasks do not own a thread each.\nSerialization, affinity and one-heap-per-incarnation\nare distinct constraints.",
  "Why distinguish suspending and non-suspending functions? (Pick true statements.)": "Invocation --> work --> may suspend 0..N times --> finish\n                         (not mandatory; no artificial yield)\n\nCompiler tracks effect for:\n  resource retention, borrow validity across await,\n  cancellation, cleanup and scheduler behavior.\n\nA possibly suspending closure cannot fill a\nnonsuspending callback slot.",
  "Why support callback invocation cardinality contracts? (Pick true statements.)": "Callback contract --> allowed invocation count\n                        0 / 1 / multiple\n                              |\n                 capture ownership + cleanup analysis\n\nPossibly-never-called callback needs cleanup path.\nLinear/owned capture cannot be consumed twice.\nExactly-once is not automatic; check normal,\nfailure and cancellation paths.",
  "What are potential benefits and requirements of hot-upgrading actor implementations and actor-supervisors? (Pick true statements.)": "Actor incarnation, generation N\n  freeze new admission\n  drain running/suspended stacks ON generation N (no rewrite)\n  keep heap OR run bounded migrate(N -> N+1) CONTROL turn\n       (total, no I/O/await, new heap, copy-then-switch)\n  atomically publish code + heap + epoch\n  compatible/migrated mail proceeds; unconvertible -> typed reject\n  failure -> rollback to N, retire new heap\n\nOnly actor implementations / actor-supervisors eligible.\nRestart is different: new incarnation, new heap, old refs fenced.",
  "Why can a long-running Atto process contain application and infrastructure actors? (Pick true statements.)": "One Atto process / fleet\n  +-- application actors\n  +-- infrastructure actors (routing, storage, placement, rollout)\n  +-- runtime supervision / TenantVM isolation\n\nDesign target; may share immutable runtime infrastructure.\nExternal durable storage and stronger isolation remain\nwhere required. Shared process is not automatic security guarantee.",
  "Why does the Atto ecosystem use many repositories? Select all that apply.": "| Shared test | Compiler | Check |\n| --- | --- | --- |\n| Same input | JVM | Result |\n| Same input | .NET | Result |",
  "What are downsides of managing many repositories? Select all that apply.": "Multiple repositories trade autonomy for coordination:\n  coordinated PRs and versions\n  dependency skew / incompatible interfaces\n  duplicated CI / config / governance\n  cross-repo refactoring and integration testing\n\nLayout does not determine runtime performance.",
  "Which components are reasonable candidates for consolidation into a focused monorepo? Select all that apply.": "Consolidation candidates: evidence of co-change\n  shared build/version/release/ownership/access\n  e.g. compiler-internal helpers, coupled runtime modules,\n       same-language SDKs, closely related infra modules\n\nKeep independent backends/conformance boundaries\nand public/private access separation.\nCandidate categories, not approved migrations.",
  "In 'Atto PL' or 'AttoPL', what does PL stand for?": "Atto PL = Atto Programming Language\n\nDistinguishes the language from other\nprojects in the broader Atto ecosystem.",
  "Which are potential target benefits of actor-owned heaps and strict typed actor message boundaries? (Pick true statements; these are design hypotheses, not measured guarantees.)": "Paper 71 thesis (proposals, not measured results)\n\nActor-owned heap + typed interfaces\n  +-- localized ownership/borrow analysis\n  +-- actor-level incremental compilation\n  +-- parallel independent actor work\n  +-- early cutoff when public contracts unchanged\n  +-- actor-scoped verification / proof reuse\n  +-- compatible independent upgrades\n\nRequires compiler, proof and loader support.\nNot automatic elimination of host races or speed guarantees.",
  "What must hold for actor-granular compilation, verification and hot deployment to be sound? (Pick true statements.)": "Soundness obligations:\n  no mutable cross-actor references\n  owned transfer / frozen value / capability handle\n  typed versioned protocols + matching effects/capabilities\n  dependency tracking across API/ABI/impl/effects/ownership/proof\n  cycles -> SCC or joint analysis\n  versioned shared dependencies + foreign boundaries\n  proofs bound to code/contracts/assumptions/trusted base\n  upgrade compatibility + migration + fencing\n\nAll are design requirements, not established implementation.",
  "Which measurements would substantiate the claim that isolation is the build system? (Pick true statements; the claim is a research hypothesis.)": "Private handler edit --> Build/verify A --> Deploy A\n                         |       |         |\n                     count/time  proof    latency/loss\n\nSchema change --> measure exact affected protocol/interface edges\n\nAlso measure cold build, artifact size, p50/p95, baselines.\nTargets to demonstrate, not claimed results.",
  "How is Atto application code organized at the manifest and namespace level? (Pick true statements.)": "Package (folder with exactly one manifest)\n  +-- Namespace (scope inside one package)\n        +-- Module (declarations: actors/functions/types)\n\nKinds: app .atto.toml | library .atto.pkg.toml | CLI .atto.cli.toml\nOnly libraries importable; all own namespaces/cache domains.\nFile-local namespace default; bare use default namespace;\nnow joins package root in v3 (target).\nActor isolation is a separate runtime boundary.",
  "How do Atto modules and packages compare with Rust modules and packages? (Pick true statements.)": "RUST                           ATTO (intended / v3)\nCargo package                  Package (app/library/CLI)\n  +-- library/binary crates      +-- Namespace scope\n      +-- crate-rooted modules        +-- Module\n          +-- submodules                  +-- declarations\n\nBoth organize code into modules and support\nincremental/parallel compilation.\nAtto actor boundary is an additional proposed boundary.",
  "How do Atto's v3 package manifests compare with manifests in other languages? (Pick true statements.)": "ATTO v3 MANIFESTS (one per package folder)\n .atto.toml      app/project; [entrypoints].main; not importable\n .atto.pkg.toml  library/SDK; importable; no runnable entry\n .atto.cli.toml  CLI; [cli].name; not importable\n\nNested manifest starts a new package.\nAll kinds own namespaces and cache domains.\nJava reports implementation (app/CLI import rejection not yet enforced);\nother backends NOT_EXECUTED.\n\nOTHER ECOSYSTEMS: package.json / Cargo.toml / go.mod\nhave their own semantics.",
"Suppose OresVM workers frequently read a shared routing table and updates are rare. How would Left-Right compare with a mutex or a reader-writer lock here? (Pick true statements.)": "| Stage | Left | Right |\n| --- | --- | --- |\n| Prepare | Readers see A | Write B |\n| Publish | Old readers | New readers |\n| Catch up | Update to B | Readers see B |",
  "What does the proposed grouped actor spawn surface require for schedule, resources and init options? (Pick true statements.)": "spawn Actor() with {\n  schedule { max_parallelism = ...; affinity = ...; }\n  resources { heap_size = ...; stack_size = ...; mailbox_capacity = ...; }\n  init { required_nominal_fields = ...; }\n}\n\nEvaluate once in lexical order; closed schemas; fail closed.\nResource limits authoritative; no capability escalation.\nStartup transactional: reserve -> build -> init(take_init one-shot)\n-> publish readiness; failure cleans exactly once.\nNo DATA before ready. PROPOSED semantics, not verified.",
  "Which statements about Atto's proposed actor execution classes and trust domains are correct? (Pick true statements.)": "Actor execution domains (proposed)\n\n  shared     default; VM-wide trusted pool; own mutable arena;\n             NOT hostile-code sandbox\n  isolated   private actor pool under quota; scheduling separation,\n             not by itself hostile memory confinement\n  untrusted  requires validated sandbox; fail closed if unavailable;\n             scoped tenant pool/process, no ambient OS I/O/FFI\n\nDeclared domain is a request; host principal floor is authoritative.\nserial is concurrency policy, not confinement.",
  "During a proposed actor hot upgrade from generation N to N+1, what happens to stacks, heaps and queued mail? (Pick true statements.)": "Generation N + N+1 actor upgrade\n\n  freeze new admissions\n  drain generation-N stacks (never rewrite/migrate frames)\n  schemas same -> keep heap\n  schemas differ -> total bounded migrate CONTROL turn (no I/O/await)\n  copy-then-switch publish code + heap + epoch\n  queued mail: keep/migrate or typed reject\n  failure -> rollback to N and retire new heap\n\nOnly actor implementations / actor-supervisors; no silent restart.",
  "Under the candidate copy and ownership contract, what happens for val b = copy! a; when a has mutable nested descendants whose read-only sharing cannot be verified? (Pick true statements.)": "val b = copy! a;\n\n  a --copy!--> fresh outer root b\n                immediate fields copied\n                mutable descendants:\n                  verified transactional read-only sharing\n                  across every alias\n                  OR reject E_COPY_SHALLOW_ALIAS\n\nNo implicit deep copy / copy-on-write.\ncopy!! is explicit opt-in deep copy with DeepCopyable\nand verified graph memo/rollback.",
  "Which statements about generated semantic interfaces and caching are correct under the proposal? (Pick true statements.)": "SOURCE (authoritative)\n   | resolve declarations\n   +--> .attoh  generated human-readable report (not source/cache key)\n   +--> .attoi  canonical generated semantic metadata\n\nFingerprints: API / ABI / impl / embedding / effects /\nownership / proof (domain-separated canonical SHA-256)\nDigest != publisher authentication.\nSource/declarations trust > generated text.\nReport-only scalar pilot: diagnostic only, not .attoi/ABI/cache/linker.",
  "When an actor generation panics under the proposed supervision contract, what happens? (Pick true statements.)": "Actor generation panics\n   | snapshot bounded failure record before disposal\n   v\nImmediate supervisor CONTROL lane (never DATA)\n   | capability-reduced immutable ActorFailure\n   +--> stop / restart / escalate / bounded policy\n\npanic not catchable; parent DATA/catch cannot intercept.\nRestart: fresh generation + clean heap; old refs fenced.\nFailed actor cannot revive generation or mask state.\nSupervisor handler panic -> at most one new CONTROL notice upward.",
  "How do Sendable and Serializable differ in Atto's proposed actor model? (Pick true statements.)": "SAME TENANT                     CROSS TENANT\nSendable ownership rules          trusted broker only\n  take! / share! / safe copy      bounded versioned wire\n  atomic rejection rollback       Serializable alone insufficient\n                                  reject pointers / mutable aliases /\n                                  borrowed refs / handles / callbacks\n\nSendable != Serializable\nTenantWire (if introduced) must be compiler-verified/derived\nclosed safe payload graph.\nNo implicit copy!! or private-heap access on send.",
  "Under package manifests and namespace scopes v3, which defaults and scope rules apply? (Pick true statements.)": "PACKAGE (one manifest per folder)\n  file-local default (no header / use file namespace)\n  use default namespace; -> PACKAGE ROOT (v3 change from v2)\n  use folder namespace; -> full relative folder path, non-recursive\n  use namespace x.y.z;  -> named scope inside package\n\nNested manifest -> new package, cuts namespace scope.\nInvalidation: namespace scope / package interface;\nimplementation-only early cutoff; imports re-check on interface change.\nJava implemented (app/CLI import rejection not yet enforced);\nother backends NOT_EXECUTED.",
  "Which mechanisms does Atto's target design use to avoid memory leaks without a tracing collector for guest objects? (Pick true statements.)": "LEAK AVOIDANCE (TARGET, NO TRACING GC)\n\nOwned values -> compiler drop glue on every exit\nScratch / turn -> reset at boundary\nActor incarnation -> arena/heap retired after quiescence\n  -> payload scrubbed, slabs bulk-released\n  -> cycles in dead heap need no tracing walk\nProposed retirement:\n  control-plane resource ledger per incarnation\n  -> exactly-once release, clean and unclean paths\nUnresolved pin / I/O / FFI / DMA:\n  stay charged, or QUARANTINED on timeout\n\nNot promised: tracing collection of live cycles;\npermission for stale pointers across retirement.",
  "Under the proposed actor-incarnation retirement contract, how are clean stops, panics, cancellation and leftover resources handled? (Pick true statements.)": "INCARNATION RETIREMENT (PROPOSED DRAFT)\n\nstop / panic / cancel / budget\n            |\n            v\n     trusted runtime RETIRING (not supervisor guest code)\n       fence generation + dispose mail\n       sweep control-plane resource ledger (reverse order)\n       never read panic-corrupted heap\n            |\n      LOGICALLY_RETIRED -> restart may begin\n            | wait quiescence counters == 0 (wake on zero)\n      PHYSICALLY_RETIRED -> scrub, free slabs, refund budget\n\npin still live at deadline -> QUARANTINED\n  storage stays mapped and charged; explicit constrained result\n\nDead supervisor subtree still retired by runtime.",
  "Under Atto's target cooperative deadlock rules, which compile-time and runtime behaviors are specified? (Pick true statements.)": "COOPERATIVE DEADLOCK DETECTION (TARGET)\n\nCompile time:\n  suspend under live mutex guard? -> reject\n    (rt cooperate, ready await, unproved parking)\n  nested lock without checked order -> reject\n  statically known serial self-request -> reject\nRuntime pending wait:\n  logical execution --mandatory--> producer execution\n  identity = domain + incarnation + generation\n  closing a cycle -> DeadlockDetectedError\n  unrelated runnable work does not hide a cycle\n\nNOT mandatory edges: timers, external futures,\nselect alternatives, unknown peers.\nNot proved: liveness, fairness, remote progress, native locks.\nTimeout / empty queue != deadlock proof.",
  "Which statements about livelock, progress proofs and fairness are correct under Atto's explicit-concurrency progress contract? (Pick true statements.)": "PROGRESS / LIVELOCK CLAIMS (TARGET CONTRACT)\n\n(1) reachable closed runnable class,\n    no semantic progress -> livelock trap\n(2) reachable nonproductive cycle with exit\n    -> may livelock unless scheduler is fair\n(3) every admissible execution settles/progresses\n    -> stronger universal-progress claim\n\n(1) does not imply (3); no (1) is not a proof of (3).\n\nWell-founded decreasing rank on nonproductive steps:\n  bounded internal work\n  (or progress only under stated fairness assumptions)\n\nResource/lock rank proves acyclic mandatory deps only.\nSystem liveness also needs enabled completions,\nlinear obligations discharged, non-parking admission.\nTimeout / cancellation / cooperative yield != proof.",
  "Under the candidate correctness-by-construction charter, which statements about compiler phases and proof obligations are correct? (Pick true statements.)": "CORRECTNESS BY CONSTRUCTION (CANDIDATE CHARTER)\n\nMandatory checked baseline always:\n  names/types, ownership/borrows, exhaustive matches,\n  actor isolation, capability/permission checks\n\nParsed AST -> Resolved AST -> Typed HIR\n    -> Ownership MIR -> Verified MIR -> Target IR\n  recovery nodes / unresolved refs never reach codegen\n  verified MIR issued by validator; mutation invalidates it\n  loops need inductive invariants; joins reconcile states\n  every exit (error, cancellation) disposes linear resources\n\nUnknown / timeout / unsupported -> fail closed\nUnsupported backend property -> reject, not weaken\nEvidence kinds: theorem, solver, bounded model, host/guest test\n\nNot a claim that phases and backend parity are implemented.",
  "Under the proposed gradual verification contract, what do policies, evidence and mixed checked/verified code require? (Pick true statements.)": "GRADUAL VERIFICATION (PROPOSED)\n\nDefault: ordinary checked compilation; no SMT required\nOrthogonal axes: scope / properties / policy / evidence\nPolicies: checked | report | require | certify\nEvidence: proven | disproven | unknown | timeout\n          unsupported | not attempted | assumed\n\nEliminate a check only if failure is proved impossible;\npreserve effects, order, errors and cleanup.\nMixed checked <-> verified calls need boundary obligations.\nFFI / reflection / dynamic dispatch / imports need summaries.\n\nSource proof != backend lowering or target refinement.\nReceipt binds source, obligation, checker, assumptions/digests;\nreceipt is not itself a certificate.\nContract or target-width change invalidates dependent evidence.\nUnknown, timeout or vacuous obligation != coverage.",
  "Which statements about Atto's proposed resource typestate contract are correct? (Pick true statements.)": "RESOURCE TYPESTATE (TARGET + HOST-ONLY ORACLE)\n\nOwned capability + nominal protocol ID + finite states\nsuspend/async transition:\n  move owner into pending escrow BEFORE suspension\n        |\n   +----+----+--------+---------+\n success  error  timeout  cancellation\n   |        |       |          |\n one explicit successor edge each; settle escrow once\n error does not fabricate inert Closed state\n\nConsuming call takes unique capability; copy! cannot duplicate it.\nBorrows stay scoped; no transition or drop through borrow.\nAll exits (return, ?, throw!, raise, defer, cancel) clean up.\nJoin states must agree or be reconciled; loops use invariants.\nUnknown/foreign/dynamic metadata -> fail closed.\n\nHost-only oracle models resolved outcomes;\nNOT evidence of backend async close or cancellation.",
  "Which statements about proposed actor protocol typestate and behavioral state machines are correct? (Pick true statements.)": "ACTOR PROTOCOL + BEHAVIORAL STATE (PROPOSAL)\n\nProtocolHandle = affine, incarnation-bound\nstate-changing unary call:\n  consume old handle -> send -> commit -> correlated reply\n  -> mint next handle\n  one-way send -> NO successor proof\nstreaming: commit + normal EOF + drain items + retire lease\n  -> only then mint one successor\n  error / timeout / cancel / unknown -> state unknown\n  recover by authenticated resync or fenced restart\n\nState machine is separate from storage state { }\n  optional, at most one, pure guards\n  serialized transition; atomic node/data/version commit\n  abort leaves old state intact\n  no suspend/send/I/O under live state loan\n  panic -> supervisor CONTROL (not machine event)\n\nLogical terminal state != physical retirement.\nSyntax/grammar/execution NOT ratified.",
  "Which statements about logical stacks, continuations and suspension are correct under Atto's target execution model? (Pick true statements.)": "LOGICAL STACKS + CONTINUATIONS (TARGET)\n\ncarrier P1: invocation A -> suspend -> resume A on P2\n  same logical execution context/stack identity\n  one-shot wake; quota + defers stay attached\n  suspended frames -> heap continuation state (charged to A)\n\nreceive invocation A   receive invocation B   child Task T\n   own logical stack     own logical stack      own logical stack\n   distinct mutable frames, no shared actor stack\n\nImplementation may be:\n  stackful fiber | virtual thread | stackless continuation\n  carrier OS thread != logical execution identity\n\nReuse/coallocate physical stacks only with proofs:\n  non-overlap, lifetime, captures/effects,\n  generation fencing, zeroize/reinitialize\nStale or duplicate wake -> fail closed.",
  "How do Atto's suspends/await model and JavaScript async/await with Promises differ? (Pick true statements.)": "JS async/await                 ATTO suspends/await\nasync fnc -> Promise<T>        susp = may-suspend effect\n(await returns T from         direct call keeps declared\n Promise<T>)                  result type; no wrapper\n\nJS await always async;       explicit await requires suspending\nPromise machinery               context even if ready/untaken\n                              ready non-void value: evaluate once,\n                              return same value; no Future alloc,\n                              no forced yield, no Promise fallback\n\nNested await:                 TaskFuture<Future<int>> -> Future<int>\n  unwraps one layer only\n  get_ready() -> single-use result receipt;\n                 original may keep task-control rights\nAliases: susp | suspends | hourglass | partial-derivative\nNOT valid to await: void/control-only; Option/Result not unwrapped\nFull AOT rejects host Promise/interpreter/JIT fallback.",
  "How does Atto's runtime design primarily seek to reduce mutex and lock contention on a heap or slab, and what does current guidance say about threads touching it? (Pick true statements.)": "MUTEX CONTENTION: REDUCE SHARERS (DESIGN GUIDANCE)\n\nheap/slab <-- threads (carriers) touching it\n  keep the sharing set small:\n    ~<= 5 threads per shared heap typical\n    sometimes just 1 thread (private/single-threaded)\n  not 'a faster lock fixes everything'\n\nD7 accepted default per memory space:\n  start 2 (1 on one CPU), grow to clamp(cpus, 2, 10)\n  Java + LLVM coarse profiles: 5 carriers per domain\n  --single-threaded = --max-threads-per-space=1\n    -> 1 guest-executing thread per memory space\n\nContended waiter: park logical continuation, release carrier\n  (no carrier blocking/spinning); lock handoff via scheduler\n\nNOT a language cap; no dedicated thread/slab per actor;\nsingle-threaded keeps actors/tasks/await, no determinism promise.",
  "Where must an untrusted actor execute under the proposed actor execution classes?": "UNTRUSTED ACTOR (PROPOSED)\n  trusted host verifies artifact + mints TenantAdmission\n        |\n        v\n  host-authorized TenantVM (tenant ID + generation)\n    sandboxed isolate/process + tenant-scoped pool\n    no ambient OS I/O / FFI / syscalls / filesystem\n\nDeclaring shared, casting a ref, spawning children or\nchoosing serial cannot escape the TenantVM.\nNo verified sandbox -> UNSUPPORTED/DENIED or an explicitly\napproved sandboxed-process fallback; never native trusted pool.",
  "Which statements correctly distinguish shared actors from isolated actors? (Pick true statements.)": "SHARED vs ISOLATED (PROPOSED; both trusted)\n\nSHARED:  many actors -> one bounded VM-wide trusted pool\n         sealed actor state; checked state access required\n         not a hostile-code sandbox\n\nISOLATED: one actor -> its own private pool, created lazily\n          aggregate global worker cap\n          scheduling separation only\n          NOT by itself memory/security confinement\n          NOT a TenantVM per actor or one OS thread per actor\n\nshared scheduler != shared mutable actor state\nUNTRUSTED is the mandatory sandboxed TenantVM class.",
  "Where may Left-Right synchronization be used under Atto's proposals, and what are its limits? (Pick true statements.)": "LEFT-RIGHT: PLACEMENT + USE (PROPOSED)\n\ncore   scalar atomics + ordering policy\nalloc  Arc / owning atomic refs / heap-backed Left-Right\nstd    scheduler-aware waiting + OS integration\nlater  caller-provided fixed replica storage (maybe core)\n\nCurrent native snapshot substrate = HOST-ONLY candidate\n  self-contained value snapshots, fixed runtime reader slots\n  serialized writer -> publish -> drain/repair old replica\n  SC baseline; no guest lowering / compiler library\n\nGood fit: read-mostly published snapshots, copyable values\nCosts: 2 replicas, drain/copy/repair time\nLimits: writers not wait-free/fair; not general object graph,\n        callback log, unbounded queue, or fair writer lock\nNot a substitute for mailboxes or critical-read/write guards.",
  "Which statements correctly describe actor mailboxes, channels, capacity and priority delivery under Atto's target contracts? (Pick true statements.)": "MAILBOX / CHANNEL / CONTROL LANES (TARGET)\n\n  DATA mailbox  bounded, typed admission\n  Channel<T>    runtime-managed endpoint\n                capacity 0 = rendezvous\n                close -> drain accepted values\n\n  CONTROL       reserved capacity / wake / overload\n                priority with bounded fairness\n                never shares DATA capacity pool\n\n  WAKE          completion / readiness resumption\n\nFull DATA -> suspend or explicit failure;\nnever drop silently, never unbounded growth.\nActor-to-supervisor traffic is not NIO.\nBackend queue class is not the contract.",
  "Which statements correctly distinguish throw, raise and panic under Atto's proposed failure contract? (Pick true statements.)": "FAILURE LADDER (PROPOSED NORMATIVE)\n\nthrow --catch/trap?--> handled (ordinary)\n  | no handler\n  v\nraise --one-shot recover?--> handled if eligible\n  | unrecovered\n  v\npanic --> immediate priority supervisor CONTROL\n  never catch/trap/recover; on_panic is supervisor-owned\n\nunhandled throw -> raise -> panic preserves\norigin, cause and logical fault stack\n\nchecked arithmetic/resource panic, cancellation,\nhost fatal: distinct origins, never caught/recovered",
  "How do ActorGroup, mailboxes, Mailman, supervisors and pub/sub differ under Atto's proposed architecture? (Pick true statements.)": "RESPONSIBILITY MAP (PROPOSED)\n\nActorGroup    scoped membership / routing metadata\n              NOT subscription, supervision or CONTROL\nMailbox       per-actor bounded DATA inbox\n              + separate reserved CONTROL / WAKE\nMailman       mailbox I/O reactor for DATA\n              serialize / deserialize, check admission,\n              deliver safe copies or tracked leases\nSupervisor    lifecycle/restart/escalation; child failures\n              on priority CONTROL; never copies DATA\nTopic/Sub     explicit typed pub/sub; dedicated bounded\n              Subscription queue; not implicit DATA injection\n\nNIO reactor: socket readiness and I/O completions;\nno guest callbacks or privileged CONTROL under locks.",
  "What does Atto Theater mean in relation to Erlang/OTP under the accepted architecture? (Pick true statements.)": "ATTO THEATER (ACCEPTED DESIGN/NAMING)\n\nAtto Theater  umbrella: fault-tolerant actor apps\n  |            analogous to Erlang/OTP in ROLE only\n  +-- Atto Director   supervision/lifecycle policy:\n  |                   trees, restart, escalation, upgrade\n  +-- Atto Ensemble   groups, registries, typed topics,\n  |                   subscriptions, bounded pub/sub fanout\n  +-- Atto Runtime    ONE engine: scheduler, bounded\n                      mailboxes, isolation, CONTROL/DATA\n\nstd.theatre = target standard-library layout\n17 namespace paths; no standalone framework repo\nNo second scheduler/engine, no runtime dependency cycle\n\nPreserves Supervisor, ActorGroup, Topic<T>, Subscription<T>\nDesign decision only: no new keywords/API/wire ratification,\nno OTP-equivalent maturity or guest-implementation claim.",
  "In Atto's proposed Open Infra model, how is application/user code placed in the supervision tree when infrastructure shares its OS process? (Pick true statements.)": "IN-PROCESS INFRA + USER CODE (PROPOSED)\n\nOne OS process\n  OresVM runtime root supervisor (runtime-minted)\n    +-- tenant / hosted application root policy\n          +-- user/application actors (rooms, carts, agents)\n          +-- infrastructure actors (sync, routing, queues)\n          +-- nested supervisors / children (one owner each)\n\nUser code is inside the supervision tree, not beside it.\nSharing the process != sharing heaps or failure domains.\nSeparate processes remain available for stronger boundaries.",
  "Under Atto's proposed TenantVM security contract, what access can an untrusted tenant have, and how are speculative side channels such as Spectre handled? (Pick true statements.)": "UNTRUSTED TenantVM (PROPOSED TARGET)\n  no ambient FS / env / process / FFI / syscalls /\n  sockets / descriptors\n\n  actor -> scoped capability request -> trusted host broker\n            (generation + destination + operation checks)\n                 |\n                 v\n            granted resource\n\nShared OS process:\n  memory/capability confinement -> target, NOT certified\n  Spectre / timing side channels -> NOT ADDRESSED\n  stronger boundary: separate process/VM or verified mitigations",
  "Two tenants run 1,000 counter actors in one OresVM process. Their app was compiled ahead of time (AOT), and both tenants can use the same approved version. What can they share, and what stays private?": "| One process | Used by | Shared image |\n| --- | --- | --- |\n| Host code | OresVM | Scheduler |\n| App code | All 1,000 actors | Increment handler |\n\n| Private state | Alice · Tenant A | Bob · Tenant B |\n| --- | --- | --- |\n| Mailbox | Receives +1 | No message |\n| Actor count | 7 → 8 | 42 → 42 |\n| Tenant settings | Alice’s | Bob’s |",
"When Atto starts another actor from the same compiled program, does it need to copy the program into the new actor’s heap?": "| Add-item handler | Cart A | Cart B |\n| --- | --- | --- |\n| Shared code | Same RX pages | Same RX pages |\n\n| Private heap | Cart A | Cart B |\n| --- | --- | --- |\n| Before | Empty | Empty |\n| After | Apples | Bread |",
"What happens to shared instructions when one actor terminates?": "Actor A exits -> code remains -> actor B",
"Why distinguish actor heaps from TenantVM memory?": "TenantVM -> actor A heap | actor B heap",
"A checkout actor has an ActorRef for a cart actor. How can checkout find out how many items are in the cart?": "| Step | Checkout actor | Cart actor |\n| --- | --- | --- |\n| Request | Asks for count | Receives request |\n| Local read | Waits for reply | Counts 3 items |\n| Reply | Receives 3 | Sends 3 |",
"How can Atto reclaim memory without tracing GC?": "┌──────────┐   ┌──────────────────┐\n│ Allocate │ → │ Owned value live │\n└──────────┘   └────────┬─────────┘\n                        │ lifetime ends\n                        ▼\n               ┌──────────────────┐\n               │ Compiler cleanup │\n               └────────┬─────────┘\n                        ▼\n                  Storage reclaimed",
"When is zero-copy ownership transfer possible?": " BEFORE                 AFTER ACCEPTANCE\n┌────────────┐          ┌────────────┐\n│ Sender     │          │ Receiver   │\n│ owns value │          │ owns value │\n└─────┬──────┘          └─────┬──────┘\n      │    checked transfer   │\n      └──────► [payload] ◄────┘\n Sender loses access; no second mutable owner.",
"Why is zero-copy transfer across TenantVMs harder?": "Domain A -> validated transfer -> Domain B",
"What must happen if a sender terminates during ownership transfer?": "Owned -> pending -> accepted OR reclaimed",
"Why can immutable shared data coexist with exclusive ownership?": "Readers A+B -> immutable value; writer excluded",
"Why might actor boundaries improve incremental compilation?": "┌──────────────────┐     ┌──────────────────┐\n│ Actor A changed  │     │ Actor B unchanged│\n│ Recheck + codegen│     │ Reuse artifact   │\n└────────┬─────────┘     └────────▲─────────┘\n         └── stable typed contract ┘\n Contract change? Invalidate affected dependents.",
"Which three boundaries may support incremental compilation?": "Package -> namespace -> actor",
"Does dynamic linking contradict AOT compilation?": "Source -> AOT artifact -> dynamic loader",
"Does dynamically loading actors require an interpreter?": "AOT module -> loader -> actor",
"When may an old executable image be unloaded?": "v1 live -> drain -> unload; v2 active",
"Can two versions of an actor implementation coexist?": "v1 -> old invocations | v2 -> new invocations",
"What must cross an independently compiled actor boundary?": "Actor A -> typed protocol -> Actor B",
"Why maintain multiple compiler implementations?": "Spec -> compiler A/B -> conformance",
"Can different backends emit different instructions with identical semantics?": "Spec -> x86 / ARM / other target",
"What is OresVM's role in Atto's AOT runtime architecture?": "Atto source ── AOT compiler ──► Compiled code\n                                     │\n                                     ▼\n                              OS worker threads\n                                     ▲\n                           schedule / dispatch\n                                     │\n┌──────────────────────────────────────────┐\n│ OresVM — trusted runtime manager         │\n│  ├─ Root supervisor bootstrap / ownership│\n│  ├─ ores-scheduler                       │\n│  ├─ Actor / task lifecycle               │\n│  └─ Capabilities / TenantVM isolation    │\n└──────────────────────────────────────────┘\nNo source or guest instruction interpreter.",
"In Atto, how do OS threads, tasks and actors differ?": "          ┌────────────────────────┐\n          │ OS threads: execution  │\n          └──────┬─────────┬───────┘\n                 │         │ multiplex\n        ┌────────▼───┐ ┌───▼──────────┐\n        │ Task A / B │ │ Actor A / B  │\n        └──────┬─────┘ └────┬─────────┘\n               ▼            ▼\n        [Shared memory] [Heap A] [Heap B]\n        checked access     ◄─ mail ─►\n                         separate heaps",
"How do Rust Send and Sync differ from actor transfer semantics?": "Rust threads -> shared value | actors -> messages",
"Can a concurrent actor have multiple suspended invocations?": "Time ───────────────────────────────►\nA:   [run] ── suspended ── [resume]\nB:         [run] ── suspended ── [resume]\nC:               [run] [finish]\n\nEach live invocation retains its own stack.\nWorkers may execute other eligible work.",
"Does define serial actor require a dedicated OS thread?": "TIME ─────────────────────────────────►\nWorker 1   [A: receive 1]   [other work]\nWorker 2                    [A: receive 2]\n\nActor A    ├── receive 1 ──┤├─ receive 2 ─┤\n           No overlapping live receives.\n           Worker identity may change.\nSerial ≠ pinned ≠ dedicated.",
"Why isolate blocking filesystem work from scheduler workers?": "Scheduler workers        Blocking pool\n┌─────────────────┐      ┌──────────────┐\n│ runnable tasks  ├─────►│ blocking I/O │\n│ other actors    │      │ waits on OS  │\n│ keep executing  │◄─────┤ completion   │\n└─────────────────┘      └──────────────┘\nBounded submission + completion notification.",
"An actor awaits a network reply. What can happen to the invocation and its worker thread? (Pick true statements.)": "| Pending reply | Invocation | Worker |\n| --- | --- | --- |\n| Send | Await reply | Runs handler |\n| Suspend | Save order ID and next step | Runs other work |\n| Resume | Use reply | Runs next step |",
"How does a single-threaded guest differ from a single-threaded host?": "┌────────────── OresVM host ──────────────┐\n│ Worker 1     Worker 2      Worker 3     │\n│     │            │             │       │\n│ [Guest A]    [Guest B]    [host work]   │\n│ one lane     one lane                  │\n└────────────────────────────────────────┘\nGuest concurrency limits ≠ host thread count.",
"Why protect wake-up identities against replay?": "Wake token {invocation, generation, identity}\n                     │\n               ┌─────▼─────┐\n               │ Validate  │\n               └──┬─────┬──┘\n          current │     │ stale / consumed\n                  ▼     ▼\n               Resume  Reject\nNever resume a retired invocation.",
"Can an exclusive mutable borrow survive suspension?": "Owner ── exclusive loan ──► invocation\n                              │ await\n                              ▼\n                      [suspended stack]\nOther access ────── × ─────► borrowed value\n                              │ resume\n                              ▼\n                       loan ends / returns\nAllowed only if exclusivity and lifetime remain valid.",
"How do checkpoint!, fork! and migrate! differ?": "                     Actor A\n                        │\n       ┌────────────────┼────────────────┐\n       ▼                ▼                ▼\n checkpoint!          fork!           migrate!\n [saved state]    [A] + [new B]    Host 1 → Host 2\n recovery point    distinct identity  same logical ID\n                                      fenced authority\nEach operation has its own consistency contract.",
"Does an actor checkpoint need a copy of its executable instructions?": "┌──────────── Checkpoint ────────────┐\n│ State + schema + code identity     │\n└────────────────┬───────────────────┘\n                 │ restore with compatible code\n                 ▼\n       [AOT artifact] + [restored heap]\nExecutable bytes need not be duplicated per checkpoint.",
"Why can hibernating actors use few active execution resources?": "ACTIVE                 HIBERNATING\n[heap + live work]     [durable state]\n       │                     ▲\n       └── settle / persist ─┘\n       ◄──── restore on demand ────┘\nNo continuously occupied worker required.\nDurable storage and routing metadata still cost resources.",
"A cart actor saves two items and hibernates. A shopper adds one more. How can Atto handle the message safely?": "| Step | Action | Items |\n| --- | --- | --- |\n| Sleep | Save | 2 |\n| Wake | Restore | 2 |\n| Handle | Add one | 3 |",
"Why might an actor have a local SQLite database?": "┌──────────── Actor ────────────┐\n│ Owned state / message handler │\n│              │ transaction    │\n│              ▼                │\n│         SQLite database       │\n└──────────────┬────────────────┘\n               ▼\n        Durable local storage\nReplication and recovery require separate protocols.",
"How might local SQLite state be replicated to object storage?": "[SQLite live DB]\n       │ consistent snapshot / log capture\n       ▼\n[Versioned replication artifact]\n       │ background upload\n       ▼\n[Remote object bucket] ── verify ──► restore\nDo not blindly copy a changing database file.",
"What prevents two hosts from owning a migrated actor simultaneously?": "Host A: epoch 7 ─── fence ─── × stale writes\n                         │\n                  authority advances\n                         ▼\nHost B:             epoch 8 ─── active writes\nStorage / routing must reject epoch 7.\nA timeout alone is not a fencing guarantee.",
"Why does a durable mailbox need deduplication?": "Message ID 42 ──► [durable inbox]\n                       │ unseen\n                       ▼\n                 accept + record ID\nRetry ID 42 ────► [identity lookup]\n                       │ already recorded\n                       ▼\n                   deduplicate\nRetention must respect replay guarantees.",
"Does durability automatically guarantee exactly-once external effects?": "Actor ── request ──► External service\n                       │ effect succeeds\nActor crashes ◄────────┘ before recording result\n       │ recovery\n       ▼\nRetry ─────────────► duplicate risk\nUse idempotency keys or a settlement protocol.",
"How does Atto's durable actor target compare with Cloudflare Durable Objects?": "Atto actor contract | Cloudflare platform object",
"In a typical Atto supervision tree, where do application actors sit relative to infrastructure services in the same process?": "- Root supervisor · owned by OresVM\n  - Platform supervisor\n    - Storage service actor\n    - Application supervisor\n      - Cart actor\n      - Checkout actor",
"One server hosts 1,000 tenants running the same Atto app. Why might 1,000 TenantVMs in one OresVM process use less RAM than 1,000 separate processes?": "| Resource | Can share? | Example |\n| --- | --- | --- |\n| Code | If approved | App image |\n| Host service | If permitted | Scheduler |\n| Private state | No | Cart contents |",
"Can conventional OS processes share executable memory?": "Process A/B -> shared file-backed RX pages",
"Why might Atto still deploy multiple OS processes?": "Host A | Host B -> separate failure domains",
"What does local hosting is the first shard mean?": "Local shard -> additional host shards",
"How could infrastructure actors be upgraded independently?": "Infra v1 -> drain -> v2; app stays active",
"How does a supervisor differ from an infrastructure reconciler?": "Desired -> reconciler -> supervisor -> actual",
"How could applications declare infrastructure requirements?": "Declaration -> validation -> provisioning",
"Why use infrastructure ontologies?": "Resource graph -> planner -> reconciler",
"How does Atto infrastructure differ from Kubernetes?": "Atto actor tree | Kubernetes workload orchestration",
"Is a separate actor heap by itself a security sandbox?": "TRUSTED ACTORS\n Shared actor   → own heap + shared worker pool\n Isolated actor → own heap + private worker pool\n Neither is automatically a security sandbox.\n\nUNTRUSTED ACTORS\n┌────────────── TenantVM ──────────────┐\n│ Validated execution + memory bounds │\n│  [Actor A heap]    [Actor B heap]   │\n│ Capability checks + mediated calls  │\n└──────────────────┬──────────────────┘\n                   ▼ authorized access\n              Host resources\nStronger process isolation if policy requires.",
"Why restrict arbitrary native FFI in untrusted TenantVMs?": "Untrusted guest ── arbitrary native FFI ── ×\n       │\n       ▼ typed host request\n┌─────────────────────────────┐\n│ Validate bounds + capability│\n└──────────────┬──────────────┘\n               ▼ authorized operation\n          Host resource\nReject unsupported or unauthorized requests.",
  "An actor needs to read a file but lacks permission. Can it grant itself access? Who can authorize it?": "| Who | Role | Example |\n| --- | --- | --- |\n| Trusted host | Sets limits and grants | Reports folder |\n| Supervisor | Delegates within limits | One report |\n| Child actor | Uses the grant | Read only |",
"Why use a separate secret broker process?": "┌──── Application process ────┐\n│ Actor → scoped request       │\n└──────────────┬───────────────┘\n               │ authenticated IPC\n┌──────────────▼───────────────┐\n│ Separate broker process      │\n│ policy check → secret access │\n└──────────────────────────────┘\nReturn only authorized results; audit access.",
"Why avoid simultaneously writable and executable pages?": "Load / relocate       Validate       Execute\n[ RW, not X ] ───────────►────────► [ RX, not W ]\n                                         │\n                                         × write\nNo simultaneous W+X mapping under the policy.\nThis does not eliminate speculative side channels.",
"Does read-only executable memory prevent Spectre?": "RX instructions ──► CPU speculative execution\n                              │\n                              ▼\n                     microarchitectural state\n                              │\n                       residual side-channel risk\nW^X protects code integrity, not all confidentiality.\nAdditional isolation and mitigation are required.",
"Why might different trust domains require separate CPU placement?": "Trust A -> CPU resources A | Trust B -> B",
"What if a host cannot meet required tenant security policy?": "Required policy + detected host capabilities\n                       │\n                ┌──────▼──────┐\n                │ Meets policy?│\n                └──┬───────┬──┘\n               yes │       │ no\n                   ▼       ▼\n                 Admit   Approved fallback?\n                           ├ yes → isolate\n                           └ no  → reject\nNever silently weaken the required policy.",
"Why configure tenant security policy externally?": "Trusted config -> admission -> tenant",
"What are the five correctness-by-construction pillars?": "Representation -> construction -> transition -> capability -> verification",
"Why distinguish fnc, mtd and routine contracts?": "Declaration -> explicit effects -> checked call",
"Two helpers each wait one second. One suspends the task and the other blocks its worker thread. Why does Atto reject “colorless” functions that hide this difference?": "| A waits | Worker | Task B |\n| --- | --- | --- |\n| Suspends | Available | Can run |\n| Blocks | Tied up | Must wait |",
"What does exactly-once callback cardinality mean?": "Callback contract -> one invocation",
"How can callback cardinality help reclamation?": "Capture -> invocation contract -> safe retirement",
"How can types prevent invalid state transitions?": "Pending -> Accepted; invalid edge rejected",
"How does formal verification differ from testing?": "Model -> proof | implementation -> tests",
"Why use ownership MIR?": "Parsed AST → resolved AST → typed HIR\n                                │\n                                ▼\n                    ┌───────────────────┐\n                    │ Ownership MIR     │\n                    │ loans / moves     │\n                    │ cleanup / effects │\n                    └─────────┬─────────┘\n                              ▼\n                    Verified MIR → backend IR",
"What is translation validation?": "Before IR ── optimization ──► After IR\n    │                            │\n    └──────────┬─────────────────┘\n               ▼\n       [Semantic validator]\n          ├ equivalent → accept\n          └ failed/unknown → policy rejection\nValidate the transformation, not just its syntax.",
"What is a package proof receipt?": "Artifact + obligations -> receipt -> verifier",
"Why bind proof receipts to exact dependencies?": "Receipt -> digest + dependency graph -> check",
"What does define mesh represent in the ML proposal?": "Mesh -> rows x columns",
  "How do shard! and replicate! place a tensor on two GPUs, and how do the same ideas apply to actors?": "| Tensor | GPU 1 | GPU 2 |\n| --- | --- | --- |\n| Sharded | Rows 1–4 | Rows 5–8 |\n| Replicated | Rows 1–8 | Rows 1–8 |\n\n| Accounts | Host A | Host B |\n| --- | --- | --- |\n| 1–50 | Primary | Backup |\n| 51–100 | Backup | Primary |",
"Why is tensor ownership important on GPUs?": "Actor owns device allocation\n             │ submit kernel\n             ▼\nGPU:     [ asynchronous work ────── ]\nBuffer:  [ must remain live ─────── ]\n                                    │ completion\n                                    ▼\n                              safe reclamation\nHost return does not imply GPU completion.",
"Can an actor own GPU memory?": "Actor -> device allocation -> kernel",
"How could Atto distribute ML across machines?": "Host A actors -> transport -> Host B actors",
"How can MPI relate to Atto actors?": "Actor -> MPI adapter -> peer",
"Why budget VRAM, RAM and SSD separately?": "VRAM <-> RAM <-> SSD",
"Why might an MLIR backend benefit Atto?": "Atto IR -> MLIR dialects -> CPU/GPU",
"What makes Atto truly special as a programming language? (Pick one.)": "          Shared AOT instructions / worker pool\n                   │               │\n          ┌────────▼──────┐ ┌──────▼────────┐\n          │ Actor A       │ │ Actor B       │\n          │ Private heap A│ │ Private heap B│\n          │ Stack A1 / A2 │ │ Stack B1      │\n          └────────┬──────┘ └──────▲────────┘\n                   └── typed mail ─┘\n\nSeparate heaps + logical invocation stacks\nare the architectural focus of this question.\nAOT and ownership analysis complement them.\nNo dedicated OS thread required.",
"Can an application actor exist without an owning supervisor under the explicit-assignment proposal?": "Runtime root -> authorized supervisor -> actor incarnation\nExplicit selection; no implicit fallback.\nAtto spec, Chapter 13.",
"Who creates the parentless root supervisor?": "Runtime root -> authorized supervisor -> actor incarnation\nExplicit selection; no implicit fallback.\nAtto spec, Chapter 13.",
"If a checkout actor spawns a payment actor, does checkout automatically become its supervisor?": "- Root supervisor\n  - Orders supervisor\n    - Checkout actor · requested spawn\n    - Payment actor · newly created",
"Should bare actor spawn silently inherit a supervisor under the new proposal?": "Runtime root -> authorized supervisor -> actor incarnation\nExplicit selection; no implicit fallback.\nAtto spec, Chapter 13.",
"Can an actor have two owning supervisors?": "Runtime root -> authorized supervisor -> actor incarnation\nExplicit selection; no implicit fallback.\nAtto spec, Chapter 13.",
"How should migration and hot replacement preserve supervision?": "Runtime root -> authorized supervisor -> actor incarnation\nExplicit selection; no implicit fallback.\nAtto spec, Chapter 13."
};
const $ = id => document.getElementById(id);
let i=0, score=0, answered=false;
const history=new Map();
function current(){if(!history.has(i))history.set(i,{order:shuffle(questions[i][1].map((_,n)=>n)),selected:[],graded:false,hint:false,explanation:false});return history.get(i);}
function saveView(){const s=current();s.selected=[...$('options').querySelectorAll('input:checked')].map(x=>Number(x.value));s.hint=$('hint-box').open;s.explanation=$('explanation-box').open;}
function shuffle(a){for(let j=a.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]];}return a;}
const difficultyLabels={Easy:"Easy / Fundamentals",Intermediate:"Medium / Intermediate",Advanced:"Hard / Advanced / Difficult"};
const difficultyOrder=['Easy','Intermediate','Advanced'];
const difficultyByQuestion=new Map(questions.map((q,n)=>[q[0],({E:'Easy',I:'Intermediate',A:'Advanced'})["EEIIIEIEIEEEEEEEEEEEIEEIIEIIEIEIIIAAAEIAAIIIIIEAAAIIIIIAAAAIIIIAAAAAAAAIAAAAAAAIAAEEIIEIAAAIAEIIAAAIIEEAIEIEIAAEIIIIAAAAIEIEIIAIIIIEIEAIAAIIEIIEAIEAAAAEEIIAIIAEEEEIIAEEIIIAAAIIIIIE"[n]]]));
difficultyByQuestion.set("What does define mesh represent in the ML proposal?",'Intermediate');
difficultyByQuestion.set("What is the difference between serial actor execution and single-thread affinity? (Pick true statements.)",'Advanced');
difficultyByQuestion.set("Why is tensor ownership important on GPUs?",'Advanced');
difficultyByQuestion.set("An Atto library exports a function that returns a borrowed buffer. How should the compiler generate its proposed .atto.h native header for clients without the library source?",'Advanced');
function shuffleQuestions(){const tiers=new Map(difficultyOrder.map(level=>[level,[]]));for(const q of questions)tiers.get(difficultyByQuestion.get(q[0])).push(q);questions.splice(0,questions.length,...difficultyOrder.flatMap(level=>shuffle(tiers.get(level))));}
shuffleQuestions();

// Render known language constructs as inline code, without parsing HTML.
function formatCode(node,text){
 const pattern=/(?:\.atto\.pkg\.toml|\.atto\.toml|\.atto\.cli\.toml\b|\.oreslangc\.cfg\.toml\b|\b(?:ores-lang|oreslang|ores)\b|&(?:mut )?T\b|\binout\b|choose\(alice, bob\)|p\.value\b|&x\b|\*p\b|\b(?:std::thread::sleep|tokio::time::sleep|async fn)\b|\b(?:Cart::new\(\)|Point(?:::make\(2, 3\)|(?:::|\.)diagonal\(2\))|shop(?:::pricing::|\.pricing\.)total\(cart\)|fnc square\(int x\) -> int ::|x \* x)|::(?:new|make)?|\b(?:new Cart\(\)|make Point\(2, 3\)|fnc|mtd)\b|--compiler\b|\bpackage\.json\b|\bCargo\.toml\b|\bgo\.mod\b|\b(?:checkpoint|fork|migrate|copy|shard|replicate)!!?|\bdefine (?:serial actor|mesh)\b|\bsuspends fnc\b|\b(?:atto build(?: --aot)?|atto run|attoc|atto-format|rebind|atto-source\.mini|actor-supervisor)\b|(?<![\w.])\.(?:attoi|attoh|atto\.h|atto|ores)\b|\b(?:set\s+[A-Za-z_]\w*\s*(?:<-|=)\s*[A-Za-z_]\w*;|rebind\s+[A-Za-z_]\w*\s*=\s*[A-Za-z_]\w*;)|\b(?:take_init|actor_id|failure_epoch|DeepCopyable|Copyable|Sendable|Serializable|TenantWire|E_COPY_SHALLOW_ALIAS|PoolSize|TenantVM|TenantAdmission|ActorRef|Channel|Mailman|ActorGroup|Topic|Subscription|CONTROL|SocketBroker)\b)/g;
 node.replaceChildren();let offset=0;
 for(const match of text.matchAll(pattern)){
  node.append(document.createTextNode(text.slice(offset,match.index)));
  const code=document.createElement("code");code.textContent=match[0];node.append(code);offset=match.index+match[0].length;
 }
 node.append(document.createTextNode(text.slice(offset)));
}


const hintSamples=[
 [/^In Cart::new/, "val cart = Cart::new();\nval p = Point::make(2, 3);"],
 [/^What does ::/, "// Atto examples\nval cart = Cart::new();\nval p = Point::make(2, 3);\nval d = Point.diagonal(2);\n\nfnc square(int x) -> int ::\n  return x * x\nend\n\n// Atto\nshop.pricing.total(cart);\n\n// Rust\nshop::pricing::total(cart);"],
 [/What does copy!!/, "let original = new Parcel();\nlet detached = copy!! original;\n// How are the two values related?"],
 [/What does copy!(?!\!)/, "val source = new Point();\nval copied = copy! source;\n// How are the two values related?"],
 [/^You call choose/, "fnc choose(rebind Person p, Person bob): int {\n    set p <- bob;\n    return p.value;\n}\n// choose(alice, bob)"],
 [/What does rebind/, "fnc choose(rebind Person p, Person bob, bool change): int {\n    if change { set p <- bob; }\n    return p.value;\n}"],
 [/An actor declared with define serial actor/, "define serial actor Counter\n    // Message handlers go here.\nend"]
];
function renderHintSample(question){
 const pre=$("hint-code"),code=pre.querySelector("code"),sample=hintSamples.find(([pattern])=>pattern.test(question))?.[1];
 pre.hidden=!sample;code.replaceChildren();if(!sample)return;
 const tokens=/(\/\/[^\n]*|\b(?:let|val|new|fnc|if|return|set|rebind|define|serial|actor|end)\b|::|->|\bcopy!!?|\b\d+\b|\b(?:Cart|Person|Counter|Parcel|Point|int|bool)\b)/g;
 let offset=0;for(const m of sample.matchAll(tokens)){
 code.append(document.createTextNode(sample.slice(offset,m.index)));
 const span=document.createElement("span");span.className=m[0].startsWith("//")?"syntax-comment":/^\d/.test(m[0])?"syntax-number":/^[A-Z]/.test(m[0])?"syntax-type":"syntax-keyword";span.textContent=m[0];code.append(span);offset=m.index+m[0].length;
 }code.append(document.createTextNode(sample.slice(offset)));
}

function show(){
 const state=current();answered=state.graded;
 const [question,options,correct,explanation,hint]=questions[i];
 $("progress").textContent="Question "+(i+1)+" of "+questions.length;
 $("bar").max=questions.length; $("bar").value=[...history.values()].filter(s=>s.graded).length;
 formatCode($("question"),question); const level=difficultyByQuestion.get(question);const levelValue=document.createElement("span");levelValue.className="level-"+level.toLowerCase();levelValue.textContent=difficultyLabels[level];$("difficulty").replaceChildren(document.createTextNode("Level: "),levelValue);
 $("hint").textContent=correct.length>1?"Select all that apply.":"Select one answer.";
 formatCode($("clue"),hint);renderHintSample(question); $("hint-box").open=state.hint;
 $("actor-diagram").hidden=!(question.includes("define serial actor")||question.includes("single-thread affinity")); $("rebind-diagram").hidden=!question.startsWith("What does rebind"); formatCode($("explanation"),explanation);const diagram=explanationDiagrams[question];const tenantSecurity=question==="Is a separate actor heap by itself a security sandbox?";$("tenant-security-diagram").hidden=!tenantSecurity;$("text-diagram").hidden=!diagram||tenantSecurity;$("text-diagram").textContent=diagram||"";const spawnMap=question.startsWith("If a checkout actor spawns");
 $("spawn-map").hidden=!spawnMap;
 const pillarMap=question==="What are the five correctness-by-construction pillars?";
 $("pillar-map").hidden=!pillarMap;
 renderMarkdownDiagram(spawnMap||pillarMap?null:diagram);
 if(spawnMap||pillarMap)$("text-diagram").hidden=true; $("explanation-box").open=false; $("explanation-box").hidden=true;
 const field=$("options"); field.replaceChildren();
 const legend=document.createElement("legend"); legend.textContent="Choose your answer";field.append(legend);
 for(const n of state.order){
  const label=document.createElement("label"),input=document.createElement("input");
  input.type=correct.length>1?"checkbox":"radio";input.name="answer";input.value=n;
  input.checked=state.selected.includes(n);const choice=document.createElement("span");choice.className="choice-text";formatCode(choice,options[n]);label.append(input,choice);field.append(label);
 }
 $("feedback").textContent="";$("feedback").className="";$("check").disabled=false;$("edit").hidden=true;$("next").hidden=true;$("back").disabled=i===0;if(answered)renderFeedback(state.selected);$("explanation-box").open=state.explanation;$("question").focus();
}
// Render the quiz's Markdown tables and nested supervision list without accepting HTML.
function renderMarkdownDiagram(markdown){
 const pre=$("text-diagram");
 $("placement-tables")?.remove();
 $("supervision-tree")?.remove();
 if(markdown?.startsWith("- ")){
  pre.hidden=true;
  const root=document.createElement("ul");
  root.id="supervision-tree";
  root.setAttribute("aria-label","Example supervision tree");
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
 pre.hidden=true;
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
    if(cell.tagName==="TD"){
     const label=cell.textContent;
     if(label==="Must wait"||label==="Conflict")cell.className="conflict";
     else if(label==="Mailbox I/O"||label==="Bob"||label==="Construct"||label==="Can run"||label==="May reuse"||label==="New readers"||label==="Allowed"||label==="Primary"||label==="Rows 1–8"||label==="7 → 8"||label==="Receives 3"||label==="Sends 3"||label==="Can start"||label==="Private"||label==="Use reply"||label==="Apples")cell.className="green";
     else if(label==="Recheck"||label==="Old readers"||label==="Body starts"||label==="Alice"||label==="Socket I/O"||label==="Counts 3 items"||label==="Queued"||label==="Tenant pool"||label==="Bread"||label==="Save order ID and next step"||label==="Backup"||label==="Rows 5–8"||head.includes("Bob")&&index===2)cell.className="purple";
    }
    row.append(cell);
   });
  }
  table.setAttribute("aria-label",table.rows[0].cells[0].textContent);
  figure.append(table);
 }
 pre.after(figure);
}
function renderFeedback(selected){
 const [,options,correct]=questions[i];
 const hits=selected.filter(n=>correct.includes(n)).length,wrong=selected.length-hits,missing=correct.length-hits;
 const ok=wrong===0&&missing===0;
 $("feedback").className=ok?"feedback-correct":hits?"feedback-partial":"feedback-wrong";
 $("feedback").textContent=ok?"Correct!":(hits?"Not quite. ":"Incorrect. ")+hits+" of "+correct.length+" correct choices selected; "+wrong+" incorrect; "+missing+" missed.";
 for(const input of $("options").querySelectorAll("input")){
  input.disabled=true;const right=correct.includes(Number(input.value));
  if(right||input.checked){const label=input.parentElement;label.classList.add(right?(input.checked?"choice-right":"choice-missed"):"choice-wrong");const marker=document.createElement("span");marker.className=right?(input.checked?"right":"missed"):"wrong";marker.textContent=right?(input.checked?"Correct choice":"Missed correct choice"):"Incorrect choice";label.append(marker);}
 }
 $("bar").value=[...history.values()].filter(s=>s.graded).length;$("check").disabled=true;$("edit").hidden=false;$("explanation-box").hidden=false;$("next").hidden=false;$("next").textContent=i===questions.length-1?"See results":"Next question";
}
$("check").addEventListener("click",()=>{
 if(answered)return;saveView();const state=current(),selected=state.selected;
 if(!selected.length){$("feedback").textContent="Choose an answer first.";return;}
 answered=true;state.graded=true;const correct=questions[i][2];if(selected.length===correct.length&&correct.every(n=>selected.includes(n)))score++;
 renderFeedback(selected);
});
$("edit").addEventListener("click",()=>{
 if(!answered)return;
 saveView();const state=current(),correct=questions[i][2];
 if(state.selected.length===correct.length&&correct.every(n=>state.selected.includes(n)))score--;
 state.graded=false;state.explanation=false;show();
});
$("back").addEventListener("click",()=>{if(i>0){saveView();i--;show();}});
$("next").addEventListener("click",()=>{if(!answered)return;saveView();if(++i<questions.length){show();return;}$("game").hidden=true;$("result").hidden=false;$("score").textContent=score+" / "+questions.length+" ("+Math.round(score/questions.length*100)+"%)";$("score").focus();});
$("start").addEventListener("click",()=>{$("welcome").hidden=true;$("game").hidden=false;show();});
$("retry").addEventListener("click",()=>{i=0;score=0;history.clear();shuffleQuestions();$("result").hidden=true;$("welcome").hidden=false;$("start").focus();});