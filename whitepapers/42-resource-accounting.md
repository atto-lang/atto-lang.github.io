---
layout: whitepaper
title: "Actor-Level Resource Accounting and Cost Optimization"
permalink: /whitepapers/42-resource-accounting.html
description: "Actors can provide a useful unit of resource attribution even when infrastructure billing remains process-based."
---

# Actor-Level Resource Accounting and Cost Optimization

**Technical Papers · Paper 42 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Actors can provide a useful unit of resource attribution even when infrastructure billing remains process-based.

## The AttoLang direction

Track owned memory, queued bytes, execution time and external resources. Shared allocations need a documented attribution policy; logical quotas are not equivalent to OS enforcement.

<figure class="wp-figure">
  <img src="/whitepapers/assets/42-resource-accounting.svg" alt="Actor resource budgets and measured cost: Actor / tenant identity; Meter and enforce budgets; Usage and cost reports. CPU memory I/O and queues; Account shared overhead explicitly." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/42-resource-accounting.svg" aria-label="Open full-size SVG diagram for paper 42">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A host serves many tenant actors. One actor performs frequent CPU-intensive turns, another retains a large state, and a third creates substantial network traffic. Charging or throttling them by actor count alone would be misleading. Resource measurements need an attribution policy, explicit shared overhead and a distinction between limits, usage and actual provider cost.

## Accounting scope

Resources include CPU time, memory, queue occupancy, storage and external I/O.

- **Design obligation:** Define units and attribution boundaries for each metric.
- **Failure mode:** One aggregate resource number may obscure the constrained dimension.
- **Proposed evaluation:** Use controlled workloads stressing one resource at a time.


## Identity

An actor instance and logical actor can differ across restarts.

- **Design obligation:** Associate usage with stable tenant and actor identity plus generation.
- **Failure mode:** Restarting an instance may reset its apparent quota incorrectly.
- **Proposed evaluation:** Restart under load and reconcile cumulative usage.


## CPU accounting

Execution time and wall-clock wait represent different costs.

- **Design obligation:** Attribute scheduled execution and shared runtime overhead under a documented rule.
- **Failure mode:** Charging dependency wait as CPU may distort decisions.
- **Proposed evaluation:** Compare CPU-intensive and I/O-waiting actors.


## Memory accounting

Reserved, committed and live bytes differ.

- **Design obligation:** Track ownership of allocations and allocate shared-buffer cost by policy.
- **Failure mode:** Charging every reference the full buffer size may double count.
- **Proposed evaluation:** Share and release a buffer across actors and reconcile totals.


## Mailbox budgets

Queued messages consume memory and can represent future work.

- **Design obligation:** Count payload bytes, message count and waiting senders where applicable.
- **Failure mode:** A count-only limit may admit oversized payloads.
- **Proposed evaluation:** Sweep message sizes and inspect bounded admission.


## I/O accounting

Network, storage and external services may have separate quotas and billing units.

- **Design obligation:** Attribute operations and bytes to the originating context without exposing sensitive payloads.
- **Failure mode:** Retries may be omitted despite consuming resources.
- **Proposed evaluation:** Inject retries and compare observed I/O totals.


## Shared overhead

Schedulers, telemetry and allocators consume resources not uniquely owned by one actor.

- **Design obligation:** Keep an explicit unallocated or apportioned category and reconcile host totals.
- **Failure mode:** Arbitrary attribution can make totals inconsistent.
- **Proposed evaluation:** Measure idle baseline and shared overhead under load.


## Limits and enforcement

A budget is useful only with a specified admission or enforcement policy.

- **Design obligation:** Define soft warnings, hard limits and safe behavior on exhaustion.
- **Failure mode:** Abrupt termination may lose acknowledged work.
- **Proposed evaluation:** Exhaust each resource under a controlled workload.


## Isolation

Resource limits should prevent one tenant from degrading others beyond the stated contract.

- **Design obligation:** Reserve control capacity and test noisy-neighbor effects.
- **Failure mode:** A CPU quota alone may not prevent memory or I/O contention.
- **Proposed evaluation:** Run skewed multi-tenant workloads and inspect service outcomes.


## Cost modeling

Provider billing and internal resource measurements are not identical.

- **Design obligation:** Use actual price units, time windows and billing receipts for cost claims.
- **Failure mode:** Hypothetical savings may ignore storage or network charges.
- **Proposed evaluation:** Compare estimated and actual costs for representative deployments.


## Telemetry cost

Fine-grained accounting consumes CPU, memory and storage itself.

- **Design obligation:** Bound sampling, cardinality and retention; measure overhead.
- **Failure mode:** Metering can alter the behavior being measured.
- **Proposed evaluation:** Compare enabled and disabled accounting on equivalent traffic.


## Evidence

Attribution accuracy and enforcement require target-specific validation.

- **Design obligation:** Record platform counters, policy, measurement error and guest outcomes.
- **Failure mode:** Host-wide usage cannot prove precise per-actor attribution.
- **Proposed evaluation:** Reconcile actor totals, shared overhead and host measurements.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Reconcile totals against host metrics and test accounting after cancellation, transfer and restart.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 09](09-multi-tenant-isolation-and-security.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
