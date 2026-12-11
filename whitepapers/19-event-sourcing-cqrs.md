---
layout: whitepaper
title: "Event Sourcing and CQRS with Durable Actors"
permalink: /whitepapers/19-event-sourcing-cqrs.html
description: "An actor can own the decision logic while an append-only event stream records durable facts."
---

# Event Sourcing and CQRS with Durable Actors

**Technical Papers · Paper 19 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

An actor can own the decision logic while an append-only event stream records durable facts.

## The AttoLang direction

Use versioned events, expected sequence numbers, idempotency keys and a transactional outbox; projections may lag and must be rebuildable. Snapshots are accelerators, not a replacement for event history.

<figure class="wp-figure">
  <img src="/whitepapers/assets/19-event-sourcing-cqrs.svg" alt="Durable event streams and read models: Command handler; Durable event log; Projection and query. Authoritative event history; Projection may lag." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/19-event-sourcing-cqrs.svg" aria-label="Open full-size SVG diagram for paper 19">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An order actor accepts a placement command, records OrderPlaced, then publishes an event to a read projection. The command may complete before the projection has caught up. If a projection crashes halfway through processing, it resumes at a durable position and applies events idempotently. The read API must not promise freshness it cannot deliver.

## Command contract

A command describes an intended transition and can be rejected by domain rules.

- **Design obligation:** Assign stable operation identity and validate against current authoritative state.
- **Failure mode:** A duplicate request can append a second business event.
- **Proposed evaluation:** Replay command IDs before and after actor restart.


## Event semantics

An event records a fact that has already occurred rather than an instruction to occur.

- **Design obligation:** Version immutable event types and retain historical meaning.
- **Failure mode:** Changing the meaning of an existing event can corrupt replay.
- **Proposed evaluation:** Rebuild from old and mixed-version event histories.


## Commit point

Event sourcing depends on an authoritative durable append boundary.

- **Design obligation:** Specify expected stream version, append atomicity and acknowledgement durability.
- **Failure mode:** A reply may be sent before the event becomes durable.
- **Proposed evaluation:** Crash before and after append and acknowledgement.


## Ordering

An event stream can define order within an aggregate without imposing global order.

- **Design obligation:** Use sequence positions and document ordering scope.
- **Failure mode:** Cross-stream consumers may infer causal order that is not guaranteed.
- **Proposed evaluation:** Deliver events with cross-stream reordering and verify projections.


## CQRS separation

Command models enforce invariants; query models may optimize reads independently.

- **Design obligation:** Document projection freshness and support a read-your-write mechanism when required.
- **Failure mode:** A stale view may be presented as authoritative command state.
- **Proposed evaluation:** Delay the projector and check the query contract.


## Outbox

Publishing a committed event is a separate effect unless coupled transactionally.

- **Design obligation:** Use an outbox or equivalent durable publication record with retries.
- **Failure mode:** An event can commit but never reach subscribers after a crash.
- **Proposed evaluation:** Inject crashes around commit and publish.


## Deduplication

A subscriber may observe duplicate events after retry or checkpoint recovery.

- **Design obligation:** Persist the processed identity or design an idempotent update.
- **Failure mode:** Incrementing a projection twice changes its result.
- **Proposed evaluation:** Redeliver each event and compare with a clean replay.


## Snapshots

A snapshot reduces replay work without replacing the authoritative history contract.

- **Design obligation:** Record stream version, schema and relevant deduplication metadata.
- **Failure mode:** Restoring an incompatible snapshot may skip required events.
- **Proposed evaluation:** Restore then replay suffixes and compare with full replay.


## Schema evolution

Old event types may persist longer than application binaries.

- **Design obligation:** Use compatible readers, explicit upcasting or preserved versioned decoders.
- **Failure mode:** Removing a legacy decoder can make recovery impossible.
- **Proposed evaluation:** Rebuild with historical fixture streams after each schema change.


## Side effects

Replaying business history must not repeat external actions automatically.

- **Design obligation:** Separate deterministic state reconstruction from effect execution and reconciliation.
- **Failure mode:** Replaying an event could resend a notification or duplicate payment.
- **Proposed evaluation:** Verify replay emits no unintended external effects.


## Operational limits

Unbounded streams, large projections and slow consumers create resource pressure.

- **Design obligation:** Bound subscription buffers and define compaction, retention and recovery policies.
- **Failure mode:** A lagging subscriber can exhaust host memory.
- **Proposed evaluation:** Measure lag, rebuild duration and storage growth under load.


## Evidence

A deterministic replay test is necessary but insufficient for durable execution.

- **Design obligation:** Run storage crash tests, projection retries and guest behavior on each target.
- **Failure mode:** An in-memory event log does not establish durable acknowledgement.
- **Proposed evaluation:** Retain event histories, checkpoints, operation IDs and exact receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test replay equivalence, duplicate delivery, schema evolution and crash boundaries.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
