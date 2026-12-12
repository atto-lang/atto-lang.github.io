---
layout: whitepaper
title: "AttoLang and Ray: Distributed Computing and AI Workloads"
permalink: /whitepapers/68-vs-ray.html
description: "Ray provides distributed tasks, actors and resource scheduling for compute workloads. Atto targets actor-native ownership and typed portable execution."
---

# AttoLang and Ray: Distributed Computing and AI Workloads

**Technical Papers · Paper 68 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Ray provides distributed tasks, actors and resource scheduling for compute workloads. Atto targets actor-native ownership and typed portable execution.

## The AttoLang direction

Compare task granularity, object transfer, placement, resource management and integration with existing ML libraries. Do not equate language runtime with a complete ML platform.

<figure class="wp-figure">
  <img src="/whitepapers/assets/68-vs-ray.svg" alt="Distributed tasks and stateful computation: Ray tasks, actors and object references; AttoLang actor and ownership design; Shared distributed computation. Resource-aware scheduling and object store; Actor lifetimes and explicit transfer." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/68-vs-ray.svg" aria-label="Open full-size SVG diagram for paper 68">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Build a partitioned data-processing workload that reads fixed inputs, performs deterministic transformations and combines partial results. Compare an idiomatic Ray task-and-actor implementation with an available AttoLang distributed or local target. Make serialization, failure recovery, resource requirements and output verification part of the workload.

## Task abstraction

Ray tasks represent remote work scheduled by the runtime.

- **Design or comparison obligation:** Distinguish remote task submission from actor message admission and execution.
- **Failure mode:** The number of tasks is treated as the number of persistent actors.
- **Proposed evaluation:** Record task and actor lifetimes separately.


## Stateful actors

Ray actors represent stateful remote workers with configurable execution behavior.

- **Design or comparison obligation:** Pin actor concurrency and lifecycle settings for the baseline.
- **Failure mode:** A default scheduling assumption is generalized to all actor configurations.
- **Proposed evaluation:** Submit simultaneous calls and check state invariants.


## Object references

Ray uses object references and an object store to make distributed data dependencies accessible.

- **Design or comparison obligation:** Compare ownership, representation and transfer cost rather than equating reference types.
- **Failure mode:** An object reference is treated as proof of unique ownership.
- **Proposed evaluation:** Track object lifetime and actual data movement.


## Scheduling

Ray schedules work using declared resource requirements and runtime availability.

- **Design or comparison obligation:** Match CPU, memory and accelerator allocations for both implementations.
- **Failure mode:** More provisioned hardware is attributed to runtime efficiency.
- **Proposed evaluation:** Record allocated resources and actual utilization.


## Serialization

Distributed calls may require serialization or access to shared data representations.

- **Design or comparison obligation:** Use equivalent input sizes, formats and output requirements.
- **Failure mode:** One system sends only identifiers while the other transfers full payloads.
- **Proposed evaluation:** Measure local and remote bytes moved for each stage.


## Data locality

Placement relative to data affects communication and processing costs.

- **Design or comparison obligation:** Compare colocated and remote work under documented scheduling policies.
- **Failure mode:** A colocated result is generalized to every cluster topology.
- **Proposed evaluation:** Run a fixed multi-node placement experiment.


## Failure handling

Remote worker failure requires documented retry and state-recovery decisions.

- **Design or comparison obligation:** Match retry policy and application acknowledgement semantics.
- **Failure mode:** A repeated task produces a duplicate external effect.
- **Proposed evaluation:** Interrupt a worker and reconcile results and recorded effects.


## Backpressure

Large numbers of submitted tasks and retained objects can consume cluster resources.

- **Design or comparison obligation:** Bound outstanding work and measure memory and queue growth.
- **Failure mode:** Submission throughput is mistaken for completed computation.
- **Proposed evaluation:** Track offered, pending and completed work.


## Accelerators

Resource declarations and device-specific execution are distinct concerns.

- **Design or comparison obligation:** Compare only implemented accelerator paths using equivalent computation and precision.
- **Failure mode:** A planned GPU capability is treated as a measured result.
- **Proposed evaluation:** Run the same numerical workload and check output tolerance.


## Language integration

Ray's ecosystem commonly supports Python-based distributed applications.

- **Design or comparison obligation:** Account for language bindings, native kernels and integration requirements.
- **Failure mode:** A native kernel's speed is attributed entirely to task scheduling.
- **Proposed evaluation:** Measure kernel execution and orchestration overhead separately.


## Deployment

Cluster services, dependencies and operational tooling affect total cost.

- **Design or comparison obligation:** Record setup, artifact versions and fault-diagnosis procedure.
- **Failure mode:** A single-host run is presented as distributed scalability evidence.
- **Proposed evaluation:** Run actual multi-host scenarios where supported.


## Evidence

Distributed computation performance depends on workload structure, resources and implementation.

- **Design or comparison obligation:** Publish exact runtime versions, topology, input data and correctness receipts.
- **Failure mode:** A conceptual actor diagram establishes cluster or accelerator parity.
- **Proposed evaluation:** Report executed targets and explicitly mark unsupported scenarios.

## Distributed computation and explicit ownership at the data boundary

Ray's distributed tasks, actors and resource scheduling offer an established comparison for compute-intensive workloads. Atto's proposed ownership-aware actors may provide a different way to organize typed data flow and lifetime. A language runtime is not automatically a distributed accelerator platform; scheduling, object storage, device access and existing ML libraries require independent integration evidence.

Consider a pipeline that preprocesses input, runs an inference operation and aggregates results. A large intermediate buffer may be referenced, copied or transferred according to each implementation's storage and execution model. Possessing a distributed object reference does not establish that bytes are resident on the consuming machine or device. Measure transport and device transfers separately from computation, and distinguish read-only sharing from exclusive mutable ownership.

For an illustrative pipeline with 16 concurrent requests retaining 8 MiB of intermediate data each, the payload charge alone is 128 MiB before input, output and accelerator allocations. Increasing concurrency can improve utilization or exhaust memory; the appropriate policy depends on measured service rates and the actual resource envelope.

Compare equivalent models and input batches, numeric precision, accelerator kernels, device placement and failure behavior. Record preprocessing, serialization, queueing, data transfer and execution separately. Include worker loss, cancelled work with retained device resources, skewed batch sizes and admission exhaustion. Use actual supported adapters; an unsupported accelerator scenario is a coverage gap, not a zero-cost result.

See [Paper 24](24-data-oriented-layouts.html), [Paper 42](42-resource-accounting.html) and [Paper 46](46-polyglot-proxy-actors.html).

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Ray Core key concepts](https://docs.ray.io/en/latest/core/key-concepts.html)
- [Ray actors](https://docs.ray.io/en/latest/core/actors/index.html)

## What would establish the claim?

Test equivalent workloads, serialization, resource scheduling and recovery at measured scale.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
