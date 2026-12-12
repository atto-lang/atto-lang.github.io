---
layout: whitepaper
title: "AttoLang and Seastar: Shard-per-Core Execution"
permalink: /whitepapers/66-vs-seastar.html
description: "Seastar emphasizes shard-per-core asynchronous design. Actor-local state and affinity offer a related locality hypothesis for Atto."
---

# AttoLang and Seastar: Shard-per-Core Execution

**Technical Papers · Paper 66 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Seastar emphasizes shard-per-core asynchronous design. Actor-local state and affinity offer a related locality hypothesis for Atto.

## The AttoLang direction

Compare explicit cross-shard communication, scheduling, allocator locality, load skew and portability. Dynamic balancing can be worth lost locality.

<figure class="wp-figure">
  <img src="/whitepapers/assets/66-vs-seastar.svg" alt="Shard-per-core execution and locality: Seastar shared-nothing architecture; AttoLang actor-local execution design; Shared locality-sensitive workload. Per-shard execution and messages; Actor ownership and scheduling policy." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/66-vs-seastar.svg" aria-label="Open full-size SVG diagram for paper 66">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Implement a partitioned key-value service with a deterministic hash mapping from keys to workers. Compare a documented Seastar shard-per-core implementation with an available AttoLang configuration. Measure local access separately from cross-worker requests, with equivalent data representation and durability.

## Shard model

Seastar emphasizes a shared-nothing architecture with per-core shards.

- **Design or comparison obligation:** Define how state is partitioned and which execution context owns each partition.
- **Failure mode:** A logical actor is assumed to correspond one-to-one with a physical core.
- **Proposed evaluation:** Record actor and shard placement throughout a run.


## Locality

Local state can avoid some cross-core communication and coherence costs.

- **Design or comparison obligation:** Match working-set size, access patterns and core placement.
- **Failure mode:** An implementation fits in cache only because it holds less data.
- **Proposed evaluation:** Sweep working-set sizes and measure actual accesses.


## Cross-shard communication

Shared-nothing designs use explicit communication for work owned elsewhere.

- **Design or comparison obligation:** Compare payload representation, batching and completion semantics.
- **Failure mode:** Cross-core work is silently excluded from one result.
- **Proposed evaluation:** Measure workloads with several cross-shard request ratios.


## Scheduling

Per-shard task scheduling and general actor scheduling can have different fairness and migration policies.

- **Design or comparison obligation:** Pin CPU assignment and state-placement policy for each target.
- **Failure mode:** Core count or pinning differences dominate the result.
- **Proposed evaluation:** Run with the same permitted CPUs and mixed task durations.


## Asynchronous I/O

Seastar provides an asynchronous programming model for I/O-intensive services.

- **Design or comparison obligation:** Match actual I/O interfaces, queue depth and completion behavior.
- **Failure mode:** One implementation uses a different storage or network path.
- **Proposed evaluation:** Measure equivalent dependency operations and errors.


## Memory allocation

Allocation and reclamation policies affect locality and resident memory.

- **Design or comparison obligation:** Compare per-worker, per-actor and transferred-buffer lifetimes.
- **Failure mode:** Cross-worker release cost is omitted from the benchmark.
- **Proposed evaluation:** Instrument allocation and deallocation on every owner.


## Ownership

Shared-nothing programming discipline and static ownership guarantees are not identical.

- **Design or comparison obligation:** Review the actual aliasing and transfer obligations of each implementation.
- **Failure mode:** A partitioning convention is treated as a formal borrow-checking proof.
- **Proposed evaluation:** Test positive transfer and invalid alias cases separately.


## Load skew

Hash partitioning can produce hotspots when keys have unequal popularity.

- **Design or comparison obligation:** Evaluate skew and document whether rebalancing is supported.
- **Failure mode:** Uniform traffic conceals a saturated worker.
- **Proposed evaluation:** Run uniform and skewed request distributions.


## Backpressure

A saturated shard or actor must constrain pending work.

- **Design or comparison obligation:** Use equivalent queue limits, rejection policy and offered load.
- **Failure mode:** Unbounded pending work inflates apparent throughput.
- **Proposed evaluation:** Measure admitted, completed and rejected requests.


## NUMA

Processor sockets and memory placement can affect locality-sensitive workloads.

- **Design or comparison obligation:** Record NUMA topology and memory placement where measurable.
- **Failure mode:** Cross-socket accesses are attributed solely to the language runtime.
- **Proposed evaluation:** Compare same-node and cross-node placement.


## Engineering cost

Seastar is a C++ framework with specific programming and deployment conventions.

- **Design or comparison obligation:** Include equivalent integration and operational requirements in the comparison.
- **Failure mode:** A tightly scoped microbenchmark is treated as an application replacement decision.
- **Proposed evaluation:** Implement a small representative service with errors and metrics.


## Evidence

A shard-per-core comparison is workload and hardware dependent.

- **Design or comparison obligation:** Publish exact versions, flags, affinity, allocation strategy and workload traces.
- **Failure mode:** A conceptual scheduling diagram is treated as benchmark evidence.
- **Proposed evaluation:** Repeat executed tests and report both throughput and tail latency.

## Locality versus elasticity under controlled load

Seastar's shard-per-core approach provides a relevant comparison for reducing shared mutable traffic and exploiting locality. Atto's actor-oriented design can investigate sticky placement, actor-local allocation and dynamic balancing. These mechanisms have different trade-offs: a fixed shard can preserve locality, while migration or stealing may relieve skew at the cost of cold state and cross-core communication.

Consider a hypothetical four-shard service with equal capacity of 1,000 operations per second per shard. An offered distribution of 1,400, 600, 600 and 600 operations per second totals 3,200, below aggregate capacity, yet overloads the first shard by 400 per second. Independent keyed work might be repartitioned, but a single serialized hot key cannot simply gain parallel write authority. The workload must distinguish these cases.

Compare static shard placement, local-preference scheduling and an adaptive policy on the same hardware and workload. Record actual CPU eligibility, page locality, queue residence, cross-core transfer, copied bytes and completed operations. Vary hot working-set size and skew while preserving ownership, numeric and delivery behavior. Include remote frees and pending I/O in the resource accounting.

A migration protocol must transfer scheduling authority without creating simultaneous incompatible turns. A bounded model can explore enqueue, steal, close and delayed completion; mutate the handoff to grant two owners and require a counterexample. Actual race and guest tests remain necessary. See [Paper 23](23-cpu-cache-locality.html), [Paper 26](26-numa-affinity.html) and [Paper 51](51-avoid-cpu-cache-thrashing.html). This is a proposed comparison, not a performance result.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Seastar shared-nothing architecture](https://seastar.io/shared-nothing/)

## What would establish the claim?

Measure cache misses, cross-core transfers, latency and throughput on the same hardware.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
