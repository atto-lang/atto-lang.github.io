---
layout: whitepaper
title: "Predictable Tail Latency and Low-Latency Computing"
permalink: /whitepapers/28-tail-latency.html
description: "Average throughput hides pauses, contention and queue buildup. Predictability requires bounded work, not simply a fast allocator."
---

# Predictable Tail Latency and Low-Latency Computing

**Technical Papers · Paper 28 · Version 0.2 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Average throughput hides pauses, contention and queue buildup. Predictability requires bounded work, not simply a fast allocator.

## The AttoLang direction

Combine admission control, predictable reclamation, bounded queues and cooperative scheduling. OS pauses, page faults and host runtime behavior still matter.

<figure class="wp-figure">
  <img src="/whitepapers/assets/28-tail-latency.svg" alt="End-to-end request latency and overload: Admission and queue; Actor turn and dependency wait; Terminal outcome. Measure offered arrivals; Include rejected and late work." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/28-tail-latency.svg" aria-label="Open full-size SVG diagram for paper 28">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Scope and worked example

Consider a service with short lookups and occasional expensive reports. If both use one FIFO executor, a report can delay many otherwise fast lookups. Isolating report computation may help if snapshots or ownership transfer preserve correctness. A bounded report queue and explicit rejection policy are part of the experiment, not an afterthought.

## Tail definition

High percentiles describe slow portions of the observed latency distribution.

- **Design obligation:** Define offered-request completion objectives and report p50, p95, p99 and sample counts.
- **Failure mode:** A low mean can conceal severe outliers.
- **Proposed evaluation:** Compare full distributions over independent runs.


## Request path

Admission, queueing, execution, dependency waits and reply delivery all contribute.

- **Design obligation:** Use correlation IDs and monotonic elapsed times; report end-to-end duration.
- **Failure mode:** Adding individual stage percentiles is generally invalid.
- **Proposed evaluation:** Trace outliers and compare component distributions.


## Queue saturation

Waiting can rise sharply as offered load approaches capacity.

- **Design obligation:** Bound mailbox bytes and count; define wait, rejection or shedding policy.
- **Failure mode:** Measuring only completed requests hides overload.
- **Proposed evaluation:** Sweep load beyond saturation and record all outcomes.


## Execution budgets

Long actor turns can delay other runnable actors.

- **Design obligation:** Use cooperative work limits or separate execution contexts where semantics allow.
- **Failure mode:** An uncooperative operation can monopolize a worker.
- **Proposed evaluation:** Inject a long-running turn and inspect scheduling delay.


## Priority

Latency-sensitive work may benefit from distinct queues or budgets.

- **Design obligation:** Preserve fairness and bound low-priority resource consumption.
- **Failure mode:** Strict priority can indefinitely starve ordinary work.
- **Proposed evaluation:** Run mixed-priority streams and report per-class latency.


## Allocation

Page faults, allocator contention and reclamation contribute to spikes.

- **Design obligation:** Reserve bounded pools where appropriate and report exhaustion behavior.
- **Failure mode:** A pool may hide memory retention or fail under bursts.
- **Proposed evaluation:** Measure latency with allocation pressure and cold pages.


## Dependencies

A request can spend most of its lifetime waiting for another actor or service.

- **Design obligation:** Propagate deadlines and define cancellation and completion reconciliation.
- **Failure mode:** A timeout may occur after an external effect commits.
- **Proposed evaluation:** Inject slow replies and verify ambiguous-operation handling.


## Retries

Retries increase offered demand and can amplify saturation.

- **Design obligation:** Use bounded attempts, deadlines and a specified deduplication contract.
- **Failure mode:** Retry storms can delay recovery after the initial incident.
- **Proposed evaluation:** Measure backlog and successful work during induced failures.


## Coordinated omission

Closed-loop workloads may stop generating requests when a system stalls.

- **Design obligation:** Use scheduled open-loop arrivals or disclose and correct measurement limitations.
- **Failure mode:** A stall may disappear from a completed-request histogram.
- **Proposed evaluation:** Compare offered timestamps with actual terminal outcomes.


## Burst recovery

Steady-state capacity does not reveal recovery from overload.

- **Design obligation:** Specify a burst profile and measure time to return to bounded queue depth.
- **Failure mode:** A backlog can keep latency elevated long after arrivals normalize.
- **Proposed evaluation:** Run reproducible bursts and record recovery duration.


## Real-time boundary

Empirical percentiles are not worst-case execution-time proofs.

- **Design obligation:** Separate probabilistic objectives from hard deadline guarantees.
- **Failure mode:** A short favorable run may be mistaken for a hard real-time guarantee.
- **Proposed evaluation:** Report measurement duration, confidence and unsupported guarantees.


## Backend evaluation

Scheduler, target runtime and toolchain alter results.

- **Design obligation:** Hold semantics and workload constant while recording target-specific metrics.
- **Failure mode:** A fast host-side test may not exercise compiled actor work.
- **Proposed evaluation:** Publish guest execution and resource receipts for each backend.

## Research acceptance boundary

The experiments above are proposed rather than executed results. A report must identify workload, target, toolchain, source revision, expected observable outcomes and actual execution receipts. A successful experiment on one backend does not establish parity.

## What would establish the claim?

Report p50, p99 and p99.9 with open-loop offered load, queue time, memory and saturation behavior.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 10](10-performance-and-conformance.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
