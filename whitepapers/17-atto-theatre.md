---
layout: whitepaper
title: "Atto Theatre: A Distributed Application Platform"
permalink: /whitepapers/17-atto-theatre.html
description: "Distributed applications need supervised lifecycles, not just remote calls. Theatre proposes a common vocabulary for stages, ensembles, directors and cluster placement."
---

# Atto Theatre: A Distributed Application Platform

**Technical Papers · Paper 17 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Distributed applications need supervised lifecycles, not just remote calls. Theatre proposes a common vocabulary for stages, ensembles, directors and cluster placement.

## The AttoLang direction

Separate logical actor identity from placement and activation generation; make membership, routing, persistence and resource budgets explicit. OTP, Akka Cluster and Orleans are useful reference architectures.

<figure class="wp-figure">
  <img src="/whitepapers/assets/17-atto-theatre.svg" alt="Actor identity to Placement to Supervision: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/17-atto-theatre.svg" aria-label="Open full-size SVG diagram for paper 17">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Theatre versus Erlang/OTP

Erlang/OTP is a mature application architecture built around process isolation, behaviours, supervision and recovery. Theatre is analogous in role, not an assertion of identical semantics or production maturity. Its design adds ownership-aware execution, bounded resource contracts and portable AOT targets. The canonical architecture uses the historical name Atto Theater and the namespace `std.theatre`.

| Concern | Erlang/OTP | Atto Theatre design target |
| --- | --- | --- |
| Application lifecycle | OTP applications and supervisor trees | Director and typed application specifications |
| Stateful servers | gen_server and gen_statem behaviours | Typed server and state-machine contracts |
| Restart policy | one_for_one, one_for_all, rest_for_one, restart intensity | Corresponding policies with bounded cleanup and generation fencing |
| Memory | Process-local heaps and garbage collection | Ownership and regions; independently qualified zero-GC-capable profiles |
| Overload | Application-managed admission and flow control | Bounded DATA admission with explicit backpressure and separately authenticated CONTROL |
| Groups and routing | Process groups, registries and ecosystem libraries | Ensemble, explicit subscriptions, typed topics and scoped routing |
| Distribution | Distributed Erlang and application-level protocols | Optional cluster transport, placement epochs and explicit partition semantics |
| Deployment | BEAM execution, including supported JIT targets | Multiple AOT profiles with explicit unsupported capabilities |

## Fault tolerance and correctness by construction

Prevent statically detectable errors; isolate remaining runtime failures; recover under explicit supervisor policy. A child panic is supervisor-directed in the target contract. Restarting a child must not revive old activation authority. Joining an actor group must not imply subscribing to a topic. A bounded mailbox must never gain capacity merely because a producer timed out or a task was logically cancelled.

These constraints do not imply exactly-once network delivery, guaranteed availability during partitions, or bounded end-to-end latency. Physical retirement, durable state and externally visible effects need distinct accounting. In particular, a durable external effect requires an explicit idempotency or reconciliation contract; replay alone is insufficient.

## Qualification matrix

A common portable corpus should test each supervisor strategy, restart-window boundaries, shutdown order, stale generation rejection, full-mailbox outcomes, group membership without subscription, revoked subscriptions and unsupported transport profiles. Execute positive and negative guests on Java, Rust, LLVM, Cranelift, .NET, Wasm, JavaScript and Forge where supported. Record source SHA/tree, compiler and runtime identities, actual guest outputs and executed job steps. A host model, parser acceptance or zero-step workflow is not guest qualification.

For formal methods, express mailbox bounds and epoch fencing as inductive invariants, enumerate bounded failure and cancellation interleavings, and require counterexamples from intentionally weakened models. Prove implementation refinement separately; neither a bounded model nor a successful solver query establishes distributed liveness. Compare OTP and Theatre only on equivalent workloads, resource limits, hardware, and delivery guarantees, reporting throughput, p99 latency, memory and recovery time. No comparative measurements are claimed here.

## References

- [Canonical Atto Theatre architecture](https://github.com/atto-lang/atto-spec/blob/main/architecture/atto-theater-v1.md)
- [OTP design principles](https://www.erlang.org/doc/system/design_principles.html)
- [OTP supervisor behaviour](https://www.erlang.org/doc/system/sup_princ.html)
- [Erlang garbage collector](https://www.erlang.org/doc/apps/erts/garbagecollection.html)

## What would establish the claim?

Test partition recovery, duplicate activation fencing and rolling replacement; do not claim distributed availability from local actor tests.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
