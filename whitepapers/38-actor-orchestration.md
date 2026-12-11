---
layout: whitepaper
title: "Actor-Level Deployment, Scaling and Orchestration"
permalink: /whitepapers/38-actor-orchestration.html
description: "A process is a coarse scheduling unit. Actor activations can be a finer unit for application-level capacity management."
---

# Actor-Level Deployment, Scaling and Orchestration

**Technical Papers · Paper 38 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A process is a coarse scheduling unit. Actor activations can be a finer unit for application-level capacity management.

## The AttoLang direction

Supervisors can admit, drain and relocate logical actors within process and cluster limits; use generations and explicit placement policies. Container orchestration remains useful for host isolation and capacity.

<figure class="wp-figure">
  <img src="/whitepapers/assets/38-actor-orchestration.svg" alt="Actor placement and lifecycle reconciliation: Desired actor cohort; Reconciler and authority store; Host activation. Observe actual state; Reconcile idempotently." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/38-actor-orchestration.svg" aria-label="Open full-size SVG diagram for paper 38">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A deployment specifies 32 keyed actor partitions with a maximum mailbox budget and two permissible host pools. The controller places partitions according to eligibility, then reconciles failed or overloaded placements. Scaling from 32 to 64 partitions is not merely doubling replicas: key ownership, state handover and routing must be specified.

## Desired state

A deployment record expresses desired count, version, resources and constraints.

- **Design obligation:** Use immutable artifact identity and versioned desired-state changes.
- **Failure mode:** Mutating an existing record without preconditions can overwrite another operator's intent.
- **Proposed evaluation:** Submit conflicting updates and verify consistent resolution.


## Observed state

Hosts report running actors, health, resources and generations.

- **Design obligation:** Treat reports as observations with freshness limits.
- **Failure mode:** A stale report can imply a retired actor is still active.
- **Proposed evaluation:** Delay reports and inspect reconciliation.


## Eligibility

Placement constraints include platform, trust, capabilities and resource availability.

- **Design obligation:** Filter candidates before scoring locality or utilization.
- **Failure mode:** A resource-rich but incompatible host can be selected by naive scoring.
- **Proposed evaluation:** Attempt forbidden and unavailable placements.


## Identity

Stateful partitions require stable logical IDs and exclusive write authority.

- **Design obligation:** Separate replica count from authoritative ownership.
- **Failure mode:** Multiple copies may all believe they own one key range.
- **Proposed evaluation:** Activate competing instances and verify fencing.


## Activation

Starting a process or actor is distinct from becoming ready to serve.

- **Design obligation:** Check state, protocol, dependencies and authority before routing.
- **Failure mode:** A newly started actor may accept work with incomplete state.
- **Proposed evaluation:** Delay restore and verify no premature admission.


## Scale out

Stateless replicas and stateful partition splits have different semantics.

- **Design obligation:** For stateful scale, define key-range movement and transition boundaries.
- **Failure mode:** Rehashing keys without state movement may lose data.
- **Proposed evaluation:** Split a populated range and verify every key remains accessible.


## Scale in

Removing capacity requires draining or migration of outstanding work.

- **Design obligation:** Reconcile admitted operations before retiring an owner.
- **Failure mode:** An actor with queued work can disappear during scale-in.
- **Proposed evaluation:** Shrink under traffic and inspect operation outcomes.


## Load signals

CPU alone may not identify a saturated mailbox or downstream dependency.

- **Design obligation:** Use queue delay, utilization, rejection and resource metrics together.
- **Failure mode:** Scaling CPU-bound capacity cannot repair a blocked database.
- **Proposed evaluation:** Exercise compute-bound and dependency-bound workloads.


## Reconciliation

Controller operations may be retried after partial failure.

- **Design obligation:** Make operations idempotent and protect authority changes with preconditions.
- **Failure mode:** A repeated create can produce duplicate actors.
- **Proposed evaluation:** Crash the controller after issuing an activation and replay.


## Failure recovery

A missing heartbeat does not prove a host has stopped acting.

- **Design obligation:** Fence the old generation before activating replacement authority.
- **Failure mode:** A partitioned host can continue writing.
- **Proposed evaluation:** Partition old owner and test delayed commits.


## Rollout

Version changes need compatibility windows and cohort controls.

- **Design obligation:** Pin artifacts and stop on correctness or availability violations.
- **Failure mode:** A rolling upgrade can mix incompatible protocols.
- **Proposed evaluation:** Run mixed versions with incompatible test inputs.


## Evidence

Orchestration needs real distributed guest and storage tests.

- **Design obligation:** Verify placement, ownership, scaling and rollback under faults.
- **Failure mode:** A controller unit test alone does not prove safe actor migration.
- **Proposed evaluation:** Retain topology, transition logs and exact executed receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test scale changes, drains, stale-work fencing, quota enforcement and node failure.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
