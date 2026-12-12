---
layout: whitepaper
title: "Backpressure, Admission Control and Overload Protection"
permalink: /whitepapers/41-backpressure.html
description: "Unbounded queues convert temporary overload into memory growth and long latency."
---

# Backpressure, Admission Control and Overload Protection

**Technical Papers · Paper 41 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Unbounded queues convert temporary overload into memory growth and long latency.

## The AttoLang direction

Bound mailbox and downstream capacity; park or reject producers under documented policy, reserve capacity atomically and propagate deadlines. Avoid holding critical resources while waiting.

<figure class="wp-figure">
  <img src="/whitepapers/assets/41-backpressure.svg" alt="Bounded admission and overload behavior: Offered request; Capacity-aware admission; Actor and dependency. Accepted: account until terminal; Rejected: explicit outcome." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/41-backpressure.svg" aria-label="Open full-size SVG diagram for paper 41">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An actor processes 500 operations per second in a hypothetical steady-state workload while clients offer a burst of 1,000 per second. A finite mailbox fills unless demand is reduced or capacity increases. A queue limit bounds waiting work, not service latency by itself. The admission policy must return a clear outcome and preserve ownership on both accepted and rejected sends.

## Capacity units

Messages have different sizes and resource costs.

- **Design obligation:** Bound queue count and bytes, and optionally class-specific work budgets.
- **Failure mode:** A queue of few very large messages can exhaust memory.
- **Proposed evaluation:** Test both byte and count limits.


## Admission linearization

Concurrent producers and closure compete to decide acceptance.

- **Design obligation:** Define a single authoritative admission decision and ownership result.
- **Failure mode:** A sender may observe acceptance after the queue is closed without valid delivery.
- **Proposed evaluation:** Explore send-close interleavings.


## Accepted work

Admission does not necessarily imply completion or durable commit.

- **Design obligation:** Specify what accepted means and how callers learn terminal outcomes.
- **Failure mode:** A caller may assume enqueue is a business acknowledgement.
- **Proposed evaluation:** Inject worker failure after admission.


## Rejected work

A rejection must leave ownership and retry policy unambiguous.

- **Design obligation:** Return explicit queue-full, closed or deadline outcomes as specified.
- **Failure mode:** A rejected payload can leak or be freed by both sides.
- **Proposed evaluation:** Track owned payloads through rejection and retry.


## Bounded waiting

Waiting for capacity can avoid immediate rejection but consume caller resources.

- **Design obligation:** Use a deadline, bounded waiters and cancellation behavior.
- **Failure mode:** An unbounded waiter list defeats the mailbox limit.
- **Proposed evaluation:** Saturate queue and waiter capacity.


## Demand propagation

Downstream capacity should influence upstream admission.

- **Design obligation:** Propagate credits or explicit overload results through the dependency graph.
- **Failure mode:** A bounded final mailbox can coexist with unbounded intermediate queues.
- **Proposed evaluation:** Stress every stage and inspect total buffered work.


## Fairness

High-rate senders may dominate a shared admission queue.

- **Design obligation:** Use documented quotas, round robin or priority policy where needed.
- **Failure mode:** A low-rate sender can starve despite acceptable aggregate throughput.
- **Proposed evaluation:** Measure per-sender completion under skew.


## Load shedding

Not every traffic class has equal operational value.

- **Design obligation:** Define which work may be rejected or dropped and how loss is reported.
- **Failure mode:** Silent dropping can violate a durable command contract.
- **Proposed evaluation:** Test class-specific shedding and outcome accounting.


## Retry feedback

Retries create new offered demand.

- **Design obligation:** Bound retries by attempt and deadline; preserve operation identity.
- **Failure mode:** Retry storms can prolong overload.
- **Proposed evaluation:** Induce dependency failure and measure recovery with retry policy.


## Control path

Lifecycle and supervision may need progress during user overload.

- **Design obligation:** Reserve explicitly bounded control capacity and protect scheduling fairness.
- **Failure mode:** Data saturation can block shutdown or fault handling.
- **Proposed evaluation:** Fill data queues and exercise lifecycle signals.


## Metrics

Capacity must be observable to support tuning.

- **Design obligation:** Report occupancy, bytes, waiters, rejected outcomes and queue residence.
- **Failure mode:** A throughput-only graph conceals saturation.
- **Proposed evaluation:** Sweep offered load and correlate metrics with outcomes.


## Evidence

Backpressure needs concurrency, memory and guest-level tests.

- **Design obligation:** Check admission linearization, no lost ownership and bounded resources under overload.
- **Failure mode:** A single-threaded queue test cannot establish concurrent closure behavior.
- **Proposed evaluation:** Run stress, controlled interleavings and per-backend receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Drive above sustainable load; measure rejection, queue bounds, recovery and fairness.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
