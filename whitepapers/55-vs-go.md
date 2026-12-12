---
layout: whitepaper
title: "AttoLang and Go: Scheduling and Memory"
permalink: /whitepapers/55-vs-go.html
description: "Go combines goroutines, channels and a managed runtime. Atto targets explicit actor ownership and zero-GC-capable subsets."
---

# AttoLang and Go: Scheduling and Memory

**Technical Papers · Paper 55 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Go combines goroutines, channels and a managed runtime. Atto targets explicit actor ownership and zero-GC-capable subsets.

## The AttoLang direction

Compare communication semantics, cancellation, scheduling fairness, deployment and memory footprint; distinguish guest allocation from host/runtime allocation.

<figure class="wp-figure">
  <img src="/whitepapers/assets/55-vs-go.svg" alt="Scheduling and memory: Go and AttoLang: Go goroutines and channels; AttoLang actors and explicit ownership; Shared service workload. Managed heap and GC settings; Actor lifetime and target runtime." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/55-vs-go.svg" aria-label="Open full-size SVG diagram for paper 55">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Build a bounded request processor that accepts work, applies a deterministic computation and returns a response. Compare a Go implementation using goroutines and channels with an AttoLang design using actors and bounded admission. Ensure both reject excess work and cancel outstanding requests under the same conditions.

## Concurrency unit

Go goroutines are lightweight concurrent execution units scheduled by the runtime.

- **Design or comparison obligation:** Compare task and actor lifetimes, not merely the number of concurrent units.
- **Failure mode:** A goroutine and an actor are counted as identical abstractions.
- **Proposed evaluation:** Measure live tasks, actor instances and resident memory.


## Communication

Go channels support synchronization and message passing.

- **Design or comparison obligation:** Match buffering, close semantics and ownership assumptions explicitly.
- **Failure mode:** One implementation uses an unbounded queue while the other applies backpressure.
- **Proposed evaluation:** Fill queues and verify rejection, blocking and completion policy.


## Shared memory

Go programs may share memory with synchronization; channels are not the sole concurrency mechanism.

- **Design or comparison obligation:** Choose a safe shared-state baseline and document its synchronization.
- **Failure mode:** The comparison rewards one system for omitting synchronization.
- **Proposed evaluation:** Stress simultaneous requests and verify invariants.


## Scheduler

Go's runtime scheduler multiplexes goroutines; details depend on runtime configuration.

- **Design or comparison obligation:** Pin runtime version and CPU limits and measure actual service fairness.
- **Failure mode:** A different core count is mistaken for a scheduler advantage.
- **Proposed evaluation:** Replay a mixed-duration workload with identical CPU allocation.


## Memory management

Go provides garbage collection for its managed heap.

- **Design or comparison obligation:** Record GC configuration, live heap and collection activity; distinguish Atto guest and host allocations.
- **Failure mode:** An Atto target with a managed host is described as universally GC-free.
- **Proposed evaluation:** Report managed and native memory separately where observable.


## Allocation patterns

Allocation rates can differ because of representation and escape decisions.

- **Design or comparison obligation:** Use equivalent payload sizes, lifetimes and copying policy.
- **Failure mode:** An optimized implementation does less required work.
- **Proposed evaluation:** Verify equivalent output and instrument allocation counts.


## Cancellation

Go applications commonly propagate cancellation through context and explicit cooperation.

- **Design or comparison obligation:** Compare cancellation acknowledgement and cleanup rather than simply returning early.
- **Failure mode:** A timed-out request continues consuming resources unnoticed.
- **Proposed evaluation:** Cancel in-flight work and check termination and cleanup.


## Tail latency

Scheduling, queueing and allocation pressure all influence latency.

- **Design or comparison obligation:** Measure end-to-end percentiles at fixed offered load.
- **Failure mode:** Only average latency is reported despite long pauses.
- **Proposed evaluation:** Include burst, steady and overload phases.


## Error handling

Go's conventional explicit error returns offer a useful baseline.

- **Design or comparison obligation:** Compare the chosen result or error semantics without equating syntax.
- **Failure mode:** One implementation ignores recoverable errors.
- **Proposed evaluation:** Inject failures at equivalent boundaries.


## Deployment

Go offers a native toolchain and familiar deployment workflows.

- **Design or comparison obligation:** Compare actual artifact size, startup and dependencies for specified targets.
- **Failure mode:** Planned support is treated as shipped support.
- **Proposed evaluation:** Build and execute each named target.


## Operational tooling

Profiling, traces and debugging are part of the production experience.

- **Design or comparison obligation:** Record the available tools and the effort to identify a bottleneck.
- **Failure mode:** A microbenchmark omits diagnosis and operational cost.
- **Proposed evaluation:** Investigate a controlled latency regression in both.


## Evidence

A fair comparison is specific to implementation, workload and hardware.

- **Design or comparison obligation:** Publish Go version, GC settings and exact Atto target and revision.
- **Failure mode:** A single GC setting is generalized to all Go applications.
- **Proposed evaluation:** Repeat under several documented resource budgets.

## Scheduling and admission as distinct comparison axes

Go's goroutines and channels offer an established managed-runtime approach to concurrency. The Atto design places additional emphasis on actor authority, explicit suspension and lifetime-accounted admission. An equivalent experiment should not compare an unbounded goroutine-per-request implementation with a bounded actor system and attribute all differences to the languages. Both implementations need an explicit workload and resource policy.

Consider a service with a hypothetical sustained capacity of 800 requests per second receiving 1,000 per second for two seconds. If it starts empty and accepts everything, approximately 400 requests accumulate in the simplified fluid model. A bounded queue will instead require a specified wait, rejection or shedding policy. Count unsuccessful and late operations as well as successful throughput. Neither a goroutine nor an actor automatically eliminates overload.

| Axis | Comparison control |
|---|---|
| Concurrency | Equivalent outstanding-work limits |
| Communication | Same payload ownership and closure outcomes |
| Cancellation | Same logical versus physical settlement contract |
| Memory | Live, retained and host-runtime allocations separately |
| Scheduling | Same worker eligibility and offered traffic |

Use idiomatic Go code with documented channel and cancellation behavior, and a qualified Atto target implementing the same contract. Record Go GC settings and resource ceilings rather than generalizing one configuration to all workloads. If the Atto backend uses a managed host, include its collector and runtime footprint as well. Test slow consumers, lost readiness notifications, late completion and cancellation. See [Paper 41](41-backpressure.html), [Paper 28](28-tail-latency.html) and [Paper 07](07-execution-context-and-scheduling.html).

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Go garbage collection guide](https://go.dev/doc/gc-guide)
- [Effective Go: concurrency](https://go.dev/doc/effective_go)

## What would establish the claim?

Benchmark equal workloads with actual Go GC settings and named Atto target; no universal superiority claim.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
