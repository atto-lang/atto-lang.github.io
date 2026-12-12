---
layout: whitepaper
title: "In-Process Observability and Actor-Level Telemetry"
permalink: /whitepapers/39-actor-observability.html
description: "A process metric cannot explain which actor is consuming memory, queue capacity or CPU."
---

# In-Process Observability and Actor-Level Telemetry

**Technical Papers · Paper 39 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A process metric cannot explain which actor is consuming memory, queue capacity or CPU.

## The AttoLang direction

Expose bounded per-actor and aggregate metrics, logical trace identity and lifecycle events; limit cardinality, avoid payload logging and account for telemetry overhead.

<figure class="wp-figure">
  <img src="/whitepapers/assets/39-actor-observability.svg" alt="Actor telemetry across message boundaries: Message / trace context; Actor runtime events; Metrics logs and traces. Bound cardinality and cost; Correlate without exposing payloads." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/39-actor-observability.svg" aria-label="Open full-size SVG diagram for paper 39">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An order request crosses an order actor, inventory actor and a remote fulfillment adapter. A trace should show admission, queue residence, execution and downstream wait for the same operation. Metrics aggregate outcomes by stable dimensions, while trace events retain finer identities under a sampling and retention policy. Payload fields are not automatically safe to log.

## Identity vocabulary

An actor's logical identity, instance and generation answer different questions.

- **Design obligation:** Attach stable deployment and operation context to lifecycle events.
- **Failure mode:** A recycled instance ID can conflate unrelated histories.
- **Proposed evaluation:** Restart actors and verify traces distinguish generations.


## Correlation

One operation may generate several messages and asynchronous tasks.

- **Design obligation:** Propagate correlation and causation IDs across accepted boundaries.
- **Failure mode:** A new trace per hop can hide the origin of a failure.
- **Proposed evaluation:** Trace a request through local and remote messaging.


## Queue timing

Mailbox wait differs from execution and dependency wait.

- **Design obligation:** Record admission and dispatch using monotonic clocks where possible.
- **Failure mode:** A slow request may be attributed to compute when it waited in a queue.
- **Proposed evaluation:** Induce backlog and compare timing components.


## Outcome metrics

Successful operations, rejections, cancellations and timeouts are distinct.

- **Design obligation:** Count offered work and terminal outcomes without double counting retries.
- **Failure mode:** Recording only completed requests hides overload.
- **Proposed evaluation:** Saturate admission and reconcile request counters.


## Cardinality

Per-actor IDs and operation IDs can create unbounded metric series.

- **Design obligation:** Aggregate on controlled labels; retain high-cardinality detail in sampled traces.
- **Failure mode:** Telemetry memory may grow with tenant or actor count.
- **Proposed evaluation:** Generate high-cardinality traffic and inspect resource limits.


## Privacy

Message payloads can contain secrets or personal information.

- **Design obligation:** Use allowlisted structured attributes, redaction and retention controls.
- **Failure mode:** Default payload logging may disclose sensitive state.
- **Proposed evaluation:** Run synthetic sensitive values through telemetry paths and check absence.


## Sampling

Sampling reduces cost but may hide rare failures.

- **Design obligation:** Specify baseline, error and tail-sampling policy with bounded buffers.
- **Failure mode:** An unsampled incident may lack sufficient diagnostic context.
- **Proposed evaluation:** Inject rare failures and measure capture rate.


## Backpressure

Telemetry exporters have finite capacity and dependencies.

- **Design obligation:** Bound queues and expose dropped or delayed telemetry without blocking critical work.
- **Failure mode:** A failed exporter can stall the actor service.
- **Proposed evaluation:** Disable export destination and verify service continues under policy.


## Supervision events

Restarts, escalation and quarantine explain lifecycle changes.

- **Design obligation:** Record cause classification, generation and recovery outcome.
- **Failure mode:** A restart counter alone cannot show repeated failed recovery.
- **Proposed evaluation:** Induce persistent failure and inspect event sequence.


## Deployment events

Version and configuration changes can explain performance shifts.

- **Design obligation:** Correlate artifact identity and rollout cohort with request outcomes.
- **Failure mode:** Comparing mixed-version traffic without labels obscures regressions.
- **Proposed evaluation:** Run a canary with an induced latency regression.


## Clock boundaries

Wall clocks across machines may disagree.

- **Design obligation:** Use local durations and document clock uncertainty for cross-host ordering.
- **Failure mode:** Negative apparent duration may result from clock skew.
- **Proposed evaluation:** Offset test clocks and inspect trace interpretation.


## Evidence

Instrumentation cost and coverage must be measured on actual targets.

- **Design obligation:** Record overhead, export loss, privacy checks and guest execution.
- **Failure mode:** A host-only telemetry demo does not prove every actor path is instrumented.
- **Proposed evaluation:** Compare enabled and disabled instrumentation with the same workload.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Verify accounting accuracy, dropped metrics, cardinality limits and observer overhead under load.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
