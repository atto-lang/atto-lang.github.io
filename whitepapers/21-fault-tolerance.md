---
layout: whitepaper
title: "Fault-Tolerant Computing and Self-Healing Systems"
permalink: /whitepapers/21-fault-tolerance.html
description: "Failures are normal operating conditions. Supervision should make recovery a designed protocol rather than an emergency script."
---

# Fault-Tolerant Computing and Self-Healing Systems

**Technical Papers · Paper 21 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Failures are normal operating conditions. Supervision should make recovery a designed protocol rather than an emergency script.

## The AttoLang direction

Define failure domains, restart budgets, escalation, state restoration and generation fencing. Learn from OTP and fault-tolerant system designs without equating actor restart with hardware redundancy.

<figure class="wp-figure">
  <img src="/whitepapers/assets/21-fault-tolerance.svg" alt="Supervision and bounded recovery: Fault detected; Supervisor policy; Recover or quarantine. Preserve failure evidence; Stop when recovery is unsafe." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/21-fault-tolerance.svg" aria-label="Open full-size SVG diagram for paper 21">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A worker actor fails while handling an order. Its supervisor records the cause, checks whether the actor's state is recoverable, and selects restart, escalation or quarantine under a retry budget. The caller may have an ambiguous result if an effect committed before failure. Recovery requires reconciling that effect rather than simply repeating all work.

## Failure taxonomy

Application rejection, transient dependency failure, actor failure and process failure differ.

- **Design obligation:** Define categories and allowed recovery actions.
- **Failure mode:** Restarting every rejected business command may create unnecessary churn.
- **Proposed evaluation:** Inject each category and inspect decisions.


## Supervision

A supervisor monitors lifecycle and selects policy-driven recovery.

- **Design obligation:** Keep control signaling available under normal mailbox saturation.
- **Failure mode:** A failure notice can be blocked behind the work that caused overload.
- **Proposed evaluation:** Saturate data queues while exercising supervisor notifications.


## Restart budgets

Retries can recover transient failures but amplify persistent ones.

- **Design obligation:** Use bounded restart rates and backoff with explicit exhaustion.
- **Failure mode:** An immediate restart loop can consume all host capacity.
- **Proposed evaluation:** Cause deterministic startup failure and observe quarantine.


## State restoration

Restarting code does not restore volatile state automatically.

- **Design obligation:** Define durable checkpoints, replay and consistency expectations.
- **Failure mode:** An actor may resume from an incomplete checkpoint and lose acknowledged work.
- **Proposed evaluation:** Crash at persistence boundaries and recover.


## Operation reconciliation

A crash can occur after an effect but before reply delivery.

- **Design obligation:** Persist operation identity and query or reconcile ambiguous outcomes.
- **Failure mode:** Blind retry can duplicate a business effect.
- **Proposed evaluation:** Crash after a durable commit and before sending its reply.


## Isolation

Actors within a process share native runtime and some failure domains.

- **Design obligation:** Choose separate processes for failures or trust risks that require stronger containment.
- **Failure mode:** A fatal process error can terminate all supervised actors.
- **Proposed evaluation:** Compare recoverable actor faults with process termination.


## Shutdown

Termination may race with admission and outstanding tasks.

- **Design obligation:** Specify what happens to accepted, rejected and cancelled work.
- **Failure mode:** A queued owned payload can leak or be disposed twice.
- **Proposed evaluation:** Exercise send, close and cancellation interleavings.


## Dependency failure

An unavailable downstream service can stall many upstream actors.

- **Design obligation:** Apply deadlines, circuit-breaking policy and bounded outstanding work.
- **Failure mode:** Cascading queues can overwhelm unrelated modules.
- **Proposed evaluation:** Inject latency and failures at a shared dependency.


## Escalation

Some failures cannot be repaired safely with local restart.

- **Design obligation:** Record the failure and move to a safe state or higher-level supervisor.
- **Failure mode:** Automatic recovery can erase evidence or repeatedly damage state.
- **Proposed evaluation:** Test unrecoverable state corruption and verify stop behavior.


## Health and readiness

Liveness, readiness and successful business outcomes measure different properties.

- **Design obligation:** Report actor availability, error counts, restart rate and queue saturation.
- **Failure mode:** A restarted process can appear healthy while its actor cannot serve requests.
- **Proposed evaluation:** Compare health status with end-to-end probes.


## Chaos evaluation

Fault injection should target explicitly stated fault assumptions.

- **Design obligation:** Use reproducible schedules and bounded blast radius; verify state and completion outcomes.
- **Failure mode:** An uncontrolled experiment may not reveal which transition failed.
- **Proposed evaluation:** Run isolated crash, partition, resource exhaustion and retry scenarios.


## Evidence

Recovery properties depend on actual runtime and persistence integration.

- **Design obligation:** Model safety invariants and run guest failure tests separately.
- **Failure mode:** A supervisor design diagram is not a production availability certification.
- **Proposed evaluation:** Record failure point, recovery outcome, duration and exact source receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Inject process loss, poisoned state and restart storms; measure recovery time and acknowledged-data loss.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
