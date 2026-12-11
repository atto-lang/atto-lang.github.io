---
layout: whitepaper
title: "Avoiding CPU Cache Thrashing in Actor Systems"
permalink: /whitepapers/51-avoid-cpu-cache-thrashing.html
description: "Adding cores does not help when they repeatedly invalidate cache lines or evict each other's hot data. False sharing is a coherence problem; capacity and conflict misses are separate phenomena."
---

# Avoiding CPU Cache Thrashing in Actor Systems

**Technical Papers · Paper 51 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Adding cores does not help when they repeatedly invalidate cache lines or evict each other's hot data. False sharing is a coherence problem; capacity and conflict misses are separate phenomena.

## The AttoLang direction

Separate frequently written per-carrier counters and queue indices where measurement warrants it; use actor-local hot data, batching, cache-aware placement and bounded migration. Avoid blanket padding or pinning: both can increase footprint or imbalance.

<figure class="wp-figure">
  <img src="/whitepapers/assets/51-avoid-cpu-cache-thrashing.svg" alt="Cache contention and actor scheduling: Actor working sets; Scheduler and shared cache; Observed misses / latency. Reduce competing hot data; Balance locality and fairness." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/51-avoid-cpu-cache-thrashing.svg" aria-label="Open full-size SVG diagram for paper 51">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Suppose a worker alternates rapidly between actors with large active working sets, each of which displaces much of the previous actor's cache footprint. Running more consecutive turns of a hot actor can improve reuse, but may increase waiting for other actors. The improvement must be assessed with cache counters, completed operations and tail latency under balanced and skewed loads.

## Thrashing mechanism

Cache thrashing occurs when repeated displacement prevents useful reuse.

- **Design obligation:** Identify the active working sets and cache-sharing topology.
- **Failure mode:** High miss rates may instead be compulsory or streaming misses.
- **Proposed evaluation:** Compare repeated working-set access with streaming access.


## Capacity pressure

Several actors and runtime metadata may compete for effective cache capacity.

- **Design obligation:** Estimate active bytes and profile access rather than total object size alone.
- **Failure mode:** A large cold state can be mistaken for a large hot working set.
- **Proposed evaluation:** Compare hot/cold workloads with similar total allocation.


## Conflict pressure

Addresses can compete for cache sets despite adequate aggregate capacity.

- **Design obligation:** Investigate layout and alignment using target-aware measurements.
- **Failure mode:** A simplistic capacity calculation may miss conflict misses.
- **Proposed evaluation:** Vary layout and alignment while preserving semantics.


## False sharing

Independent writes to the same coherence line can create repeated invalidations.

- **Design obligation:** Separate measured hot counters where justified.
- **Failure mode:** Actor state isolation does not eliminate shared queue metadata contention.
- **Proposed evaluation:** Compare padded and original counter placement.


## Worker affinity

Repeated turns on one worker can preserve private-cache residency.

- **Design obligation:** Use soft affinity with load-aware fallback.
- **Failure mode:** Strict pinning may strand work and raise tail latency.
- **Proposed evaluation:** Compare neutral, sticky and adaptive scheduling.


## Batching

A bounded batch may amortize scheduling and improve reuse.

- **Design obligation:** Limit work per batch and protect fairness.
- **Failure mode:** A large batch can delay latency-sensitive actors.
- **Proposed evaluation:** Sweep batch sizes and report per-class waiting time.


## Allocation locality

Actor-local or worker-local pools can group frequently accessed values.

- **Design obligation:** Choose lifetimes and size classes without retaining excessive capacity.
- **Failure mode:** A pool may increase resident memory or TLB pressure.
- **Proposed evaluation:** Measure fragmentation and cache behavior together.


## Shared immutable data

Immutable sharing can reduce copies but consume cache and bandwidth.

- **Design obligation:** Evaluate access frequency, placement and representation.
- **Failure mode:** A frequently read shared object may still dominate cache capacity.
- **Proposed evaluation:** Compare shared and local representations under equal work.


## NUMA interaction

Cross-node memory placement can increase data movement independently of cache eviction.

- **Design obligation:** Record page placement, remote traffic and migration behavior.
- **Failure mode:** A cache-only metric may misidentify remote access cost.
- **Proposed evaluation:** Compare node-local and cross-node configurations.


## Counter interpretation

Hardware counter names and accuracy differ by processor and environment.

- **Design obligation:** Document events, multiplexing and normalization per completed operation.
- **Failure mode:** Comparing incompatible counter definitions can mislead.
- **Proposed evaluation:** Repeat on fixed hardware and disclose unavailable counters.


## Workload balance

An optimization for one hot actor can degrade a mixed workload.

- **Design obligation:** Evaluate skew, burstiness and background interference.
- **Failure mode:** Improved miss rate may coincide with worse service outcomes.
- **Proposed evaluation:** Record throughput, p99 latency and fairness across workloads.


## Evidence

Cache optimization requires measured target-specific results and preserved correctness.

- **Design obligation:** Run actual guest workloads and compare to a neutral baseline.
- **Failure mode:** A conceptual cache diagram cannot prove reduced thrashing.
- **Proposed evaluation:** Publish target, scheduler, layout, counter and execution receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Measure coherence traffic or cache-to-cache transfers where available, LLC misses, migrations, working-set size, throughput and p99 under equal workloads. Compare padded/unpadded, local/shared and affinity/stealing variants; report CPU topology and counter availability.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
