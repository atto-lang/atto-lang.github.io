---
layout: whitepaper
title: "NUMA-Aware Scheduling and CPU Affinity"
permalink: /whitepapers/26-numa-affinity.html
description: "A remote NUMA access or repeated carrier migration can erase the benefit of parallel execution."
---

# NUMA-Aware Scheduling and CPU Affinity

**Technical Papers · Paper 26 · Version 0.2 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A remote NUMA access or repeated carrier migration can erase the benefit of parallel execution.

## The AttoLang direction

Prefer node-local allocation, affinity-aware queues and bounded migration; permit balancing when hotspots would otherwise starve. CPU pinning is not universally beneficial.

<figure class="wp-figure">
  <img src="/whitepapers/assets/26-numa-affinity.svg" alt="NUMA-aware actor placement: Node A: workers and pages; Fabric and remote traffic; Node B: workers and pages. Prefer measured local access; Migrate only when justified." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/26-numa-affinity.svg" aria-label="Open full-size SVG diagram for paper 26">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Scope and worked example

Partition a sensor stream by key and initialize each actor's hot window on its intended node. A dominant sensor can saturate one node while other workers idle. Rebalancing must account for migration of scheduling ownership and the actual location of memory pages. Moving a worker does not necessarily move the pages it accesses.

## Topology discovery

CPU numbering alone does not reveal cache or NUMA relationships.

- **Design obligation:** Discover eligible CPU sets, physical cores and nodes using supported platform interfaces.
- **Failure mode:** A placement plan may select CPUs excluded by a container.
- **Proposed evaluation:** Compare requested affinity with effective operating-system affinity.


## Memory locality

Memory access cost varies with node topology and contention.

- **Design obligation:** Record actual page policy and locality; initialize actor state near intended workers where supported.
- **Failure mode:** An allocator call may not determine the node that ultimately backs a page.
- **Proposed evaluation:** Compare first-touch initialization paths and inspect page placement.


## Affinity types

Hard affinity constrains execution; soft affinity expresses preference.

- **Design obligation:** Respect eligibility, ownership, and service objectives when choosing placement.
- **Failure mode:** Hard pinning may leave a congested queue beside idle cores.
- **Proposed evaluation:** Compare hard and soft affinity under skew.


## Scheduling transfer

Migration moves responsibility for scheduling a ready actor.

- **Design obligation:** Ensure one execution owner at a time and respect pinned frames.
- **Failure mode:** A race can schedule the same actor on two workers.
- **Proposed evaluation:** Model ready-queue handoff and test concurrent enqueue.


## Message placement

An owned buffer can originate on a different node from its consumer.

- **Design obligation:** Choose copying or handle transfer based on measured access patterns and lifetime rights.
- **Failure mode:** Zero-copy can increase repeated remote reads.
- **Proposed evaluation:** Sweep payload sizes and consumption intensity.


## Local stealing

Idle workers may prefer work on their own node.

- **Design obligation:** Allow remote stealing when queue delay and fairness justify it.
- **Failure mode:** A local-only policy can starve a remote queue.
- **Proposed evaluation:** Force imbalance and observe completion delay.


## Hysteresis

Short bursts may not justify a placement change.

- **Design obligation:** Use a measurement window, minimum expected gain and cooldown.
- **Failure mode:** Frequent migration can create oscillation and cold caches.
- **Proposed evaluation:** Measure migration count and queue latency under alternating bursts.


## State movement

Moving logical ownership and migrating memory pages are separate operations.

- **Design obligation:** Account for active working-set size and page migration overhead.
- **Failure mode:** Large migrations can saturate the memory interconnect.
- **Proposed evaluation:** Measure migration cost separately from steady-state performance.


## Bandwidth saturation

A node may exhaust memory bandwidth before CPU utilization reaches its limit.

- **Design obligation:** Include bandwidth and remote access metrics in placement decisions.
- **Failure mode:** CPU-only balancing may move work toward a saturated memory node.
- **Proposed evaluation:** Run memory-bound workloads with competing background traffic.


## Dynamic restrictions

CPU quotas, affinity masks and memory policy can change.

- **Design obligation:** Revalidate topology and use a portable fallback when placement fails.
- **Failure mode:** Stale configuration can create unavailable workers or unstable latency.
- **Proposed evaluation:** Change CPU eligibility in a controlled test and inspect recovery.


## Benchmark controls

Hardware topology, kernel and allocator affect measurements.

- **Design obligation:** Keep worker count and workload constant and record topology and policies.
- **Failure mode:** Comparing machines with different capacities confounds the result.
- **Proposed evaluation:** Run neutral, pinned and adaptive schedulers on the same machine.


## Evidence

A native NUMA policy may not be available on browser or embedded targets.

- **Design obligation:** Report unsupported counters and controls instead of claiming equivalent optimization.
- **Failure mode:** A single-node test says little about cross-node migration.
- **Proposed evaluation:** Collect per-target receipts and compare latency, throughput and remote traffic.

## Research acceptance boundary

The experiments above are proposed rather than executed results. A report must identify workload, target, toolchain, source revision, expected observable outcomes and actual execution receipts. A successful experiment on one backend does not establish parity.

## What would establish the claim?

Measure remote accesses, imbalance, migrations and p99 latency under changing load.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
