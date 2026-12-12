---
layout: whitepaper
title: "AttoLang and Kubernetes: Complementary Orchestration"
permalink: /whitepapers/65-vs-kubernetes.html
description: "Kubernetes manages containerized workloads and infrastructure; actor orchestration can manage application-level activations within those workloads."
---

# AttoLang and Kubernetes: Complementary Orchestration

**Technical Papers · Paper 65 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Kubernetes manages containerized workloads and infrastructure; actor orchestration can manage application-level activations within those workloads.

## The AttoLang direction

The two operate at different boundaries. Use containers for process isolation, rollout and node capacity; use supervisors for actor admission, state and placement where supported.

<figure class="wp-figure">
  <img src="/whitepapers/assets/65-vs-kubernetes.svg" alt="Complementary orchestration boundaries: Kubernetes workload orchestration; AttoLang in-process actor management; Layered deployment and recovery. Pods, controllers and desired state; Actor supervision and message processing." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/65-vs-kubernetes.svg" aria-label="Open full-size SVG diagram for paper 65">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Deploy an application containing several cooperating actors as a containerized service. Kubernetes can manage the application's workload replicas and container lifecycle, while an actor runtime may manage individual actors inside each process. Test pod replacement separately from an actor restart, and make durable state recovery explicit.

## Layer distinction

Kubernetes orchestrates workloads and infrastructure-facing objects rather than individual language-level method calls.

- **Design or comparison obligation:** Draw the process, container and actor boundaries explicitly.
- **Failure mode:** Actors are counted as interchangeable with pods.
- **Proposed evaluation:** Inventory runtime objects at each layer.


## Desired state

Kubernetes controllers reconcile observed workload state toward a desired configuration.

- **Design or comparison obligation:** Distinguish declarative workload reconciliation from actor protocol state transitions.
- **Failure mode:** A controller reconciliation is treated as an actor transaction.
- **Proposed evaluation:** Observe a replica change independently of application messages.


## Scheduling

Kubernetes schedules pods subject to resource and placement constraints.

- **Design or comparison obligation:** Separate pod placement from scheduling actors on application workers.
- **Failure mode:** Pod resource requests are mistaken for per-actor CPU reservations.
- **Proposed evaluation:** Measure both allocated pod resources and actual actor workload.


## Supervision

A container restart and an actor restart occur at different failure boundaries.

- **Design or comparison obligation:** Assign each recovery policy to the layer that observes the relevant failure.
- **Failure mode:** Both layers repeatedly restart one another without resolving the underlying fault.
- **Proposed evaluation:** Inject a handler failure and then a process exit.


## Health

Container probes and application-level health checks represent different signals.

- **Design or comparison obligation:** Define readiness in terms of ability to serve requests and liveness in terms of documented recovery policy.
- **Failure mode:** Temporary dependency slowdown triggers unnecessary replacement.
- **Proposed evaluation:** Exercise dependency degradation and record probe decisions.


## Scaling

Replica scaling changes the number of application instances.

- **Design or comparison obligation:** Specify how actor identities, routing and ownership adapt to replicas.
- **Failure mode:** Increasing replicas accidentally creates competing writers for the same state.
- **Proposed evaluation:** Scale replicas and verify ownership and routing invariants.


## Rolling updates

Deployment rollouts can replace pods gradually.

- **Design or comparison obligation:** Coordinate pod readiness with message admission, draining and application compatibility.
- **Failure mode:** An infrastructure rollout is mistaken for safe migration of actor state.
- **Proposed evaluation:** Deploy a new version under load and track pending requests.


## Persistence

Workload replacement does not automatically preserve process memory.

- **Design or comparison obligation:** Use an explicit durable-storage and recovery design for state that must survive.
- **Failure mode:** A recreated pod starts with empty state despite earlier acknowledged writes.
- **Proposed evaluation:** Terminate a pod and verify recovered committed data.


## Networking

Services and network policy address connectivity at the cluster layer.

- **Design or comparison obligation:** Keep application message routing and authentication explicit.
- **Failure mode:** Network reachability is mistaken for protocol authorization.
- **Proposed evaluation:** Check permitted and denied application requests.


## Resource limits

Container resource settings constrain processes rather than every logical actor individually.

- **Design or comparison obligation:** Combine workload limits with application-level admission and memory accounting.
- **Failure mode:** One overloaded actor consumes the entire shared process budget.
- **Proposed evaluation:** Drive a single hot actor and inspect unrelated request progress.


## Observability

Cluster events and application traces are complementary sources of evidence.

- **Design or comparison obligation:** Correlate deployment revision, pod identity and actor or request identity.
- **Failure mode:** An aggregate pod metric conceals actor-specific backlog.
- **Proposed evaluation:** Trace an overloaded request across both layers.


## Evidence

The two technologies solve different problems and may be used together.

- **Design or comparison obligation:** Evaluate deployment availability and actor correctness independently.
- **Failure mode:** A successful rollout is treated as proof of lossless actor migration.
- **Proposed evaluation:** Record actual workload, storage, failure and completion evidence.

## Nested reconciliation and capacity ownership

Kubernetes workload orchestration and application-level actor placement address different resources. A host controller can manage process replicas and infrastructure placement while an actor controller assigns logical identities within those processes. A viable combined design has explicit ownership of desired-state decisions and avoids two controllers repeatedly undoing one another's work.

Consider a hypothetical deployment with four eligible host processes and 64 keyed actor partitions. The actor controller wants to move a hot partition away from a saturated worker. The host controller may independently replace a process or reduce capacity. A placement plan must reserve resources against the actual eligible host budget, and a host becoming unavailable must invalidate the corresponding reservation or move attempt. Actor count is not a substitute for process-level CPU and memory limits.

| Boundary | Responsible contract |
|---|---|
| Host placement and replacement | Infrastructure controller and resource policy |
| Actor activation and key ownership | Application authority and fenced placement |
| Queue pressure and execution | Actor runtime admission and scheduler |
| Durable state | Qualified storage and recovery protocol |
| Service readiness | Actual domain capability and current authority |

Test a controller restart, process eviction during migration, resource pressure, stale host observations and incompatible artifact rollout. Assert that no key range gains competing write authority, reservations reconcile, and failed readiness prevents unsafe admission. Measure convergence, successful request outcomes, resource use and operational work. Actor-level orchestration should not be credited with replacing infrastructure isolation or storage guarantees it does not implement.

See [Paper 37](37-platform-engineering.html), [Paper 38](38-actor-orchestration.html) and [Paper 42](42-resource-accounting.html).

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Kubernetes workloads](https://kubernetes.io/docs/concepts/workloads/)
- [Kubernetes Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)

## What would establish the claim?

Compare operational cost, scaling granularity and recovery while preserving equivalent isolation and availability.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
