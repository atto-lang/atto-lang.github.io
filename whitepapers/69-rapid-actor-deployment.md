---
layout: whitepaper
title: "Rapid Deployment Through Hot-Swappable Actors"
permalink: /whitepapers/69-rapid-actor-deployment.html
description: "Deploy actor versions rather than processes, with selective canaries, content-addressed provenance, compatibility contracts and generation-safe rollback."
---

# Rapid Deployment Through Hot-Swappable Actors

**Technical Papers · Paper 69 · Version 0.1 · 10 December 2026**  
**Status:** Architecture proposal and evaluation plan. No production hot-loading, performance, or cross-backend parity claim is made.

## Abstract

A pull request that changes one actor should not necessarily require replacing the operating-system process that hosts it. AttoLang proposes a deployment model in which independently built actor artifacts can coexist in a long-lived runtime, receive selectively routed traffic, and be replaced or rolled back without restarting unrelated actors. This changes the unit of deployment from a process image to a versioned actor and its compatible dependency closure.

The central challenge is not loading another binary. It is preserving identity, state, ownership, protocol semantics, and provenance while different source revisions interact in the same address space. This paper proposes a signed artifact registry, a versioned deployment graph, compatibility admission, cohort routing and a generation-fenced handover protocol. An actor becomes independently deployable only when those boundaries are demonstrably enforceable.

<figure class="wp-figure">
  <img src="/whitepapers/assets/69-rapid-actor-deployment.svg" alt="One long-lived OS process hosts a stable supervisor and router, 99 percent of eligible traffic goes to actor version A and 1 percent to version B. Both versions use versioned contracts and a deployment ledger." width="1200" height="560" loading="lazy" decoding="async">
  <figcaption>Conceptual same-process canary: distinct artifacts, separate actor activations, a stable control plane and immutable provenance. <a href="/whitepapers/assets/69-rapid-actor-deployment.svg" aria-label="Open full-size diagram for paper 69">Open full-size diagram (SVG)</a></figcaption>
</figure>

## 1. Deploy the change, not the box

In a conventional rolling deployment, a change to a pricing calculation can require rebuilding and replacing an entire application image. The deployment may recreate connection pools, caches, schedulers and unrelated services, even when none of their code changed. Process rolling updates and container orchestration remain useful; the proposal is to add a smaller release unit inside them.

Consider a checkout application with HTTP ingress, a pricing actor, an inventory actor, a payment actor and supervisors. A PR modifies the pricing actor. A compiler-assisted build identifies the changed semantic dependency closure and produces a new pricing artifact. The runtime stages that artifact while the existing ingress, inventory and payment actors continue handling work. Old and new pricing activations coexist; a feature flag changes which implementation receives eligible requests. The OS process ID need not change.

This is not in-place mutation of arbitrary machine code or live stack frames. A new actor activation is built from an immutable artifact and routed through a stable logical reference. The process is a placement and isolation unit; the actor is a potential release unit.

| Property | Process-level rollout | Actor-level rollout (proposed) |
|---|---|---|
| Release unit | Executable or container image | Actor artifact and compatible closure |
| Canary selection | Often replica, connection or request | Request, tenant, session or logical actor |
| Startup cost | Process initialization and readiness | Module admission, activation and state preparation |
| Rollback | Replace or reroute replicas | Reroute to a retained compatible actor generation |
| Failure isolation | OS/container boundary available | Actor boundary; shared runtime and process risks remain |
| Provenance | Image digest plus configuration | Runtime digest plus versioned actor/dependency graph |

The savings are hypotheses, not universal facts. Existing platforms can already route precisely at request level. Actor-level deployment reduces the scope of code and lifecycle changes; it does not eliminate operational coordination or the need for redundant processes.

## 2. From PR to independently deployable artifact

A textual diff touching one actor is not proof that only that actor changes. An inline helper, generic specialization, macro expansion, global constant, FFI library, generated codec, compiler upgrade or changed ownership contract can affect other actors. The build should use resolved symbols, effects, type/layout fingerprints, and dependency edges to compute a conservative affected closure. Unknown edges enlarge the closure or reject independent release.

Use an immutable artifact per actor implementation, including private dependencies or explicitly pinned imports. Bind the artifact to a manifest containing:

- Repository identity, full source commit and tree, PR/review reference and build recipe.
- Artifact content digest, compiler/toolchain digest, target, runtime ABI and dependency digests.
- Provided and required message protocols, supervision contract, state schema and migration digests.
- Capability requirements, resource envelope, native/FFI dependencies, debug-symbol digest and test attestations.

The build system can cache and reuse unchanged artifacts by content digest, so one source commit may produce several actor artifacts and one unchanged artifact may be reused across several releases. A Git SHA identifies source history, not executable bytes or runtime compatibility. A signed manifest binds both; the loader verifies the actual bytes and admission policy before activating anything. Build once, promote the same digest, and retain the exact old digest for rollback. Do not deploy unreviewed PR binaries into production simply because the change is small.

## 3. A process is a composition, not a Git commit

The question “Which commit is running on this box?” becomes insufficient. The process has a base runtime revision, and each actor type and active generation has its own origin. Record both desired and observed state; they diverge during rollout, restart, or partition.

An illustrative deployment inventory (digest and commit labels are abbreviated placeholders, not real identifiers):

| Component | Source | Artifact | Contract | Active traffic |
|---|---|---|---|---|
| Runtime + supervisor | commit R | runtime-r1 | control v3 | all |
| HTTP ingress | commit A | ingress-a1 | ingress v2 | all |
| Pricing stable | commit B | pricing-b1 | pricing v4 | 99% eligible |
| Pricing candidate | commit C | pricing-c1 | pricing v4 | 1% eligible |
| Inventory | commit D | inventory-d1 | inventory v2 | all |

A release snapshot is a canonical, immutable graph: runtime and artifact digests, resolved dependency and adapter edges, configuration version, routing rules, state-schema compatibility, rollout identifier and policy revision. Hash the canonical serialization to produce a composition ID. Separately record the actual process boot ID, host, logical actor ID, activation generation, loaded artifact, state schema, observed routing epoch and readiness. Use compact per-process dictionaries or interned digest identifiers for telemetry; the full inventory stays queryable in the registry. A process with ten source commits is not inherently unhealthy; an undocumented or incompatible combination is.

The release controller maintains an append-only audit ledger of approvals, staged artifacts, observed readiness, routing changes, migrations, rollback events and retirement. Reconcile the actual runtime inventory against desired state. Recreate a failed process from a known admissible graph, not merely from the latest main branch. Retain artifact bytes and symbols for as long as active deployments, rollback windows or incident-retention policy require. Never assume a signature alone establishes safety.

## 4. The seam is the contract

A hot-loadable actor must not expose its mutable object layout, raw pointers, function addresses, vtables or allocator internals across a replaceable boundary. Its callers should use a stable logical ActorRef plus an explicit, versioned message protocol. Ownership transfer needs a stable runtime representation and matching lifetime/deallocation rules; serialize or copy across incompatible layouts. Sealed actor state helps make the boundary meaningful, but it does not prove behavioral compatibility.

Compatibility has multiple dimensions:

| Seam | Admission requirement |
|---|---|
| Runtime / loader | Supported target, calling convention, ABI, symbols, resource ownership |
| Caller / actor | Message IDs, request and response schemas, errors, ownership and effects |
| Supervisor / child | Spawn and readiness handshake, lifecycle transitions, failure notices, cancellation, restart and health semantics |
| Actor / dependency | Required service versions, ordering, timeout, retry and idempotency assumptions |
| Actor / storage | Read/write compatibility, migration, fencing and rollback policy |
| Actor / policy | Allowed capabilities, tenant boundary, resource quotas and configuration |

A structural schema match is necessary but insufficient. A pricing actor could keep the same request and response types yet switch from cents to dollars, change rounding, turn a retriable rejection into a terminal error, or reorder events. Contracts need documented units, preconditions, postconditions, permitted effects and behavioral fixtures. Compatibility is directional: old callers to new actors and new callers to old actors are separate claims. Use additive fields with agreed defaults, explicit unknown-case behavior, and adapters only when their behavior and lifetime are verified. Do not treat every new enum variant as backward compatible.

For the supervisor seam, separate a stable, privileged control-plane ABI from application message protocols. A child supplies a runtime-validated descriptor listing supported control protocol versions and required facilities. The supervisor negotiates a common version and validates readiness, stop/quiesce, health, failure notification and restart behavior before exposing the child. Failure and priority CONTROL delivery remain runtime-owned; a candidate must not redefine or intercept its own supervisor panic notice. If no compatible control version exists, leave the old actor active and reject the update.

If a PR changes both supervisor and child incompatibly, release a compatible supervisor first (expand, migrate, contract), or stage an explicitly validated supervisor/child group with a coordinated handover. A supervisor upgrade may need a higher stable supervisor or a process rollout. Do not let arbitrary child code overwrite the authority that manages its recovery.

## 5. Compatibility is a graph property

Represent actors, supervisor contracts, shared storage, imported libraries and adapters as versioned nodes and directed requirement edges. Before admission, evaluate all reachable edges of the proposed composition, including old and new versions coexisting during rollout and rollback. A new actor compatible with its immediate supervisor may still be incompatible with a downstream actor or a shared database.

Use a conservative compatibility solver with a finite allowed set of artifact combinations. Check version constraints, negotiated protocols, dependency digests, state readers/writers and effect requirements. Cycles or coupled invariants may force a release group. Two individually admissible releases can form an inadmissible composition; serialize conflicting graph updates with compare-and-swap on the expected graph revision. Test the actual candidate composition, not only the source branch in isolation.

A coordinated routing epoch can pin a request or workflow to a compatible graph slice. Propagate this context through internal actor messages, timers and durable workflow records as appropriate; a nested call must not silently jump to an incompatible dependency version. Pinning does not require keeping every global graph ever created alive: use explicitly retained compatible closures, limits on concurrent versions, bounded drain windows and an explicit compatibility horizon. Require convergent recovery for interrupted multi-host rollout, not instantaneous global atomicity.

## 6. A 1% actor canary without a new OS process

Stage the candidate in the same runtime under separate activation identity and budget. Verify artifact provenance, ABI, contract compatibility, resource admission and health. Initially route no production traffic. For stateless requests, select a deterministic bucket from a stable key and rollout identifier, using an unbiased hash into 10,000 buckets. A threshold of 100 selects approximately 1% of eligible keys; the actual share of requests can differ because tenants and sessions have different traffic volumes.

The flag selects an artifact, not a conditional branch compiled into every version of the application. A feature flag can also select behavior inside an artifact; keep those two mechanisms distinct and track both versions. Increase thresholds only after minimum sample and time windows, correctness and SLO checks, plus resource and dependency health gates. A sample sequence is 0%, 1%, 5%, 25%, 50%, 100%; these percentages are illustrative, not mandatory. On failure, stop admitting new candidate work immediately by publishing a new routing epoch. In-flight work still needs a drain or cancellation policy.

For stateful actors, assign the logical actor ID or tenant to a cohort, not each individual message. Only one generation owns mutable state and leases for a given identity. Promote a cohort through the fenced handover below; never send simultaneous live writes to old and new copies of the same identity. Shadow execution requires read-only or isolated copies and suppressed external effects. Long-lived workflows should retain a compatible version until an explicit safe upgrade boundary.

Observe the actual routing ratio, error and timeout rates, domain invariants, queue latency, p99 latency, CPU, memory, cancellation and downstream amplification per version. A 1% canary can still trigger a shared resource failure, and a 1% sample is insufficient to exclude rare errors. Require guardrails and representative cohorts, not blind percentage escalation.

## 7. Handover, rollback and memory reclamation

For stateless work with compatible dependencies, rollback can be a fast routing change to the already loaded stable artifact. For durable or resource-owning actors, rollback is another controlled activation transition, not time travel.

1. Prepare the new artifact and verify the graph before changing healthy traffic.
2. Fence new admission for the old generation at a defined mailbox boundary; buffer within a quota, backpressure or reject explicitly.
3. Drain or cancel in-flight turns and owned tasks by deadline. Resolve timers, subscriptions, external I/O and borrows; do not rewrite suspended frames to execute new code.
4. Commit a typed checkpoint and record accepted-message disposition and deduplication state. Migrate state in a recoverable transaction or use an explicitly compatible representation.
5. Acquire a fresh activation generation and storage fencing token; make the new activation ready. Publish the routing/ownership transition using a durable compare-and-swap or equivalent protocol. Old-generation writes must fail at commit, including external resource boundaries.
6. Observe, commit rollout or revert by a new generation with a compatible artifact. Retire old code only after frames, callbacks, handles, shared values and dependency references have drained and no rollback retention policy requires the module.

An admission acknowledgment is not the same as durable completion. Preserve the declared message-delivery contract through every transition: a durable accepted message must be recoverable, completed or explicitly failed according to policy. Use transactional outbox and deduplication where appropriate; neither a mailbox nor an idempotency key alone guarantees exactly-once effects at arbitrary external services.

Keep expand/contract database migrations reversible during the rollback horizon. Old code must read data written by new code, or there must be a verified down-migration or compensating process. If the candidate writes a new incompatible event, charges a card, sends an email or otherwise commits an irreversible side effect, a code rollback cannot undo that action. Stop routing, fence writes, preserve evidence, compensate where possible and use a forward repair if rollback is unsafe. Never silently restore an earlier snapshot and discard acknowledged transactions.

Do not unload a native library just because no actor appears in the routing table: outstanding continuations, indirect references, destructors or callbacks can still refer to it. Use generation-bound references and quiescence/refcount/epoch reclamation as appropriate. If safe reclamation cannot be established, retain the module under a memory budget and schedule a process recycle.

## 8. Debugging a mixed-revision production system

A trace should carry the execution identity of every hop: logical actor ID (subject to privacy policy), activation generation, artifact digest, source commit mapping, deployment graph and routing epoch, negotiated contract, state schema and correlation ID. Capture failure attribution at the execution boundary, not solely at ingress. Logs can distinguish a new pricing error from an unrelated old inventory failure or an adapter problem.

Avoid putting unbounded actor IDs or full commit sets into metric labels. Use bounded artifact/cohort labels for aggregate metrics and detailed IDs in sampled traces, structured logs or an indexed deployment ledger. Retain debug symbols keyed by artifact digest and correlate crash dumps with the loaded-module inventory, not only the base executable. A replay manifest should identify configuration, inputs and graph versions, while acknowledging that nondeterministic external effects may prevent exact replay.

Operators should be able to ask: Which actors from this PR are loaded? Which versions are receiving work? Which version called which dependency? Which active generation owns this durable identity? Which combination first violated the SLO? Which rollback target is both present and admissible? A deployment graph makes these questions answerable without pretending the process has one source revision.

## 9. Backend and failure-domain limits

AOT compilation and hot loading are compatible in principle when the target supports separately compiled modules and a stable loader ABI. They are not equivalent to runtime source evaluation. Native dynamic loading requires symbol isolation, compatible relocation, controlled allocator boundaries and safe code retirement. JVM class-loader isolation and native-image closed-world compilation have different constraints; .NET NativeAOT does not provide ordinary managed assembly hot loading. Wasm hosts may instantiate new modules with explicit imports and memory boundaries, subject to host and resource policy. Browser workers are not OS processes or a general security boundary. Static embedded images and hard-real-time targets may prohibit dynamic code loading or require bounded, preinstalled alternatives.

These are architectural constraints, not assertions that specific Atto backends already implement this mechanism. Each target should declare support for staged modules, coexistence, routing, state migration, rollback and unloading separately. Where a loader cannot satisfy the contract, use prelinked alternative versions or an ordinary process-level rollout. A runtime/kernel/FFI ABI change, security trust-boundary change, or shared-library incompatibility may also require a new process. Arbitrary untrusted native code must not be treated as safely isolated merely because it is called an actor. Keep process or stronger sandbox boundaries where required.

Actor-level deployment complements host redundancy, container orchestration, kernel updates and disaster recovery. It does not prevent a native fault, runtime defect, resource exhaustion or host crash from affecting co-located actors. Enforce separate budgets for candidates and reserve control-plane capacity. Periodically converge long-lived processes to a coherent baseline and cap accumulated versions, adapters and retired modules.

## 10. Formal obligations and evaluation

Model the rollout as a finite transition system with Stage, Admit, Route, Quiesce, Migrate, Activate, Revert and Retire operations. Proposed safety invariants include:

- At most one generation can commit mutable writes for a logical identity.
- Every admitted message targets a compatible, live or explicitly draining generation; every acknowledged durable message has a recoverable disposition.
- No graph edge is admitted without a satisfied contract or a qualified adapter; no stale graph update overwrites a newer routing epoch.
- A code artifact cannot be reclaimed while reachable execution, callbacks or destruction paths still reference it.
- Rollback is allowed only to an artifact compatible with the current state, effects and dependency graph.
- The candidate cannot escalate capabilities or bypass supervisor authority by changing its implementation.

Liveness requires additional assumptions: bounded work, fair scheduling, available storage, eventually responsive control plane and a defined timeout/escalation path. Specify those assumptions rather than equating safety with progress. Model-check interleavings of cancellation, mailbox admission, migration, late callbacks, supervisor crash, concurrent deployments, partial routing publication and rollback. Use executable refinement tests to connect the model to guest/runtime behavior; bounded proofs are not universal proof.

Compare identical workloads with ordinary process rolling deployment and actor-level deployment on each supported target. Measure PR-to-ready latency, activation and rollback latency, process PID/boot continuity, unrelated actor throughput and connection continuity, tail latency, memory/code duplication and resource use. Exercise old/new caller-supervisor-dependency matrices, additive and incompatible schema changes, deliberately broken semantic seams, irreversible effects, stale writes, loss of controller and restart from the ledger. Record exact source/tree, artifact digest, graph ID, toolchain, target, guest execution and observed outcomes. No benchmark or completed formal proof is presented in this paper.

## Conclusion

The deployment unit should match the application's meaningful isolation and ownership boundary whenever possible. Instead of replacing an entire process for a one-actor change, AttoLang aims to stage a versioned artifact, admit it against explicit contracts, route a small cohort to it, observe it and roll back only that change when safe. Mixed-version execution is a feature only when composition is explicit, verifiable and recoverable. The objective is faster, smaller releases with fewer unrelated disruptions, not unrestricted hot patching or a promise that processes never need to restart.

## Related papers and references

- [Paper 08 — Durable Actors, Supervision, and Hot Upgrades](08-durable-actors-and-hot-upgrades.html)
- [Paper 38 — Actor-Level Deployment, Scaling and Orchestration](38-actor-orchestration.html)
- [Paper 39 — In-Process Observability and Actor-Level Telemetry](39-actor-observability.html)
- [Paper 43 — Zero-Downtime Deployments and Rolling Actor Upgrades](43-rolling-upgrades.html)
- [Paper 48 — Incremental Compilation and Intelligent Build Systems](48-incremental-compilation.html)
- [AttoLang specification](https://github.com/atto-lang/atto-spec) and [platform conformance](https://github.com/atto-lang/atto-platform-conformance)
- [Editorial evidence policy](README.html) and [publication status](STATUS.html)
