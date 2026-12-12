---
layout: whitepaper
title: "AttoLang and Temporal: Durable Execution"
permalink: /whitepapers/67-vs-temporal.html
description: "Temporal provides durable workflow execution and replay. Durable actors represent a potentially complementary stateful computation abstraction."
---

# AttoLang and Temporal: Durable Execution

**Technical Papers · Paper 67 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Temporal provides durable workflow execution and replay. Durable actors represent a potentially complementary stateful computation abstraction.

## The AttoLang direction

Compare replay determinism, timers, retries, versioning, persistence and external action idempotency. An actor restart is not equivalent to durable workflow execution.

<figure class="wp-figure">
  <img src="/whitepapers/assets/67-vs-temporal.svg" alt="Durable workflows and actor state: Temporal durable workflow execution; AttoLang supervised actor design; Shared long-running business process. Workflow history and activity retries; Actor lifecycle, state and explicit effects." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/67-vs-temporal.svg" aria-label="Open full-size SVG diagram for paper 67">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Consider an order workflow that reserves inventory, requests payment and records shipment. It can pause for an external response and resume after a worker failure. Compare Temporal's documented workflow and activity model with an AttoLang implementation that explicitly defines durable state and recovery. Verify external effects, not just final workflow status.

## Abstraction

Temporal provides durable workflow execution for long-running application processes.

- **Design or comparison obligation:** Distinguish workflow execution from a general-purpose actor and its mailbox.
- **Failure mode:** A workflow is assumed to provide all actor concurrency semantics.
- **Proposed evaluation:** Describe the state and communication boundaries of each program.


## History

Temporal workflow execution uses recorded history to support replay.

- **Design or comparison obligation:** Identify what the actor implementation records and what must be reconstructed.
- **Failure mode:** Volatile actor memory is treated as equivalent to durable history.
- **Proposed evaluation:** Restart workers after a recorded transition and inspect recovery.


## Determinism

Workflow code must satisfy relevant replay and determinism constraints.

- **Design or comparison obligation:** Separate deterministic state transitions from external effects in both designs.
- **Failure mode:** An external operation is repeated during reconstruction.
- **Proposed evaluation:** Replay a transition with a counted external-effect fixture.


## Activities

Temporal activities represent work outside workflow execution and may be retried according to policy.

- **Design or comparison obligation:** Compare retry configuration, timeout and idempotency requirements.
- **Failure mode:** Activity retry is described as exactly-once external execution.
- **Proposed evaluation:** Inject lost responses and verify effect deduplication.


## Timers

Durable workflows can wait on timers and external events.

- **Design or comparison obligation:** Define whether actor timers survive process failure and how they recover.
- **Failure mode:** An in-memory timer is credited with durable behavior.
- **Proposed evaluation:** Stop a worker while a timer is pending and observe restoration.


## Signals and interaction

Workflow interaction and actor messages have different lifecycle and delivery contracts.

- **Design or comparison obligation:** Match application-level event acceptance and ordering requirements.
- **Failure mode:** One acknowledged event disappears during restart.
- **Proposed evaluation:** Send events before and after interruption and reconcile history.


## State evolution

Long-running processes can span multiple application versions.

- **Design or comparison obligation:** Specify replay compatibility, state schema and deployment constraints.
- **Failure mode:** Replacing code breaks reconstruction of an existing execution.
- **Proposed evaluation:** Resume an old execution after a compatible version change.


## Cancellation

Business cancellation can require compensation and cleanup.

- **Design or comparison obligation:** Distinguish cancellation of waiting work from reversal of a committed external effect.
- **Failure mode:** A cancellation acknowledgement is treated as proof that payment was reversed.
- **Proposed evaluation:** Cancel before and after a recorded effect and inspect outcomes.


## Persistence

Durable workflow infrastructure stores execution state or history under its configured guarantees.

- **Design or comparison obligation:** Use equivalent durable storage assumptions for the actor design.
- **Failure mode:** An in-memory actor baseline is presented as equivalent durable execution.
- **Proposed evaluation:** Test recovery around committed state transitions.


## Operational boundary

Temporal includes service and worker components with specific operational responsibilities.

- **Design or comparison obligation:** Include actual deployment dependencies and actor storage or supervision components.
- **Failure mode:** Infrastructure cost is omitted from one implementation.
- **Proposed evaluation:** Record idle footprint, load footprint and recovery procedure.


## Applicability

A durable business workflow and a low-latency in-process actor can serve different needs.

- **Design or comparison obligation:** Evaluate orchestration, message processing and latency separately.
- **Failure mode:** A single throughput number implies interchangeability.
- **Proposed evaluation:** Run both a long-wait workflow and a short request-processing workload.


## Evidence

Durable execution claims require fault testing and explicit acknowledgement semantics.

- **Design or comparison obligation:** Publish version, storage settings, retry policies and observed effects.
- **Failure mode:** An architectural design is presented as proof of recovery or exactly-once effects.
- **Proposed evaluation:** Record actual recovery receipts and unsupported actor features.

## Workflow replay and durable actor state are complementary abstractions

Temporal's durable workflow model is a useful reference for separating replayable decisions from external activities. Atto's proposed durable actor model emphasizes persistent identity and supervised state. Restarting a stateful actor is not equivalent to reconstructing a workflow's execution history, and replaying a workflow cannot independently guarantee exactly-once effects at an arbitrary external service.

Consider an order workflow that reserves inventory, waits for an external confirmation and later completes fulfillment. A crash occurs after the external system accepts a request but before the worker records the response. A durable workflow or actor protocol must preserve the operation identity and determine whether retry is safe. The external effect's settlement contract remains necessary even when local history is recoverable.

Compare a workflow history, actor snapshot-plus-journal and a combined design using the same application requirements. Distinguish deterministic reconstruction, durable timers, operation retry policy, state schema evolution and external reconciliation. A timer occurrence needs a durable identity if it must survive host loss. A new code version must preserve historical decision semantics or provide a qualified versioning/migration strategy.

Propose crash tests around intent commit, external acceptance, response recording and timer delivery. Assert that replay reconstructs the expected state without unintended external effects, and that uncertain operations remain represented until resolved. Mutate the deduplication or replay-effect boundary. Record actual workflow and guest execution, history growth, recovery time and unresolved outcomes. See [Paper 19](19-event-sourcing-cqrs.html), [Paper 40](40-serverless-actors.html) and [Paper 47](47-durable-ai-agents.html).

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Temporal durable execution](https://docs.temporal.io/durable-execution)
- [Temporal Workflows](https://docs.temporal.io/workflows)

## What would establish the claim?

Test replay, worker loss, duplicate side effects and version migration.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
