---
layout: whitepaper
title: "Embedded Databases and Actor-Owned Persistent State"
permalink: /whitepapers/50-embedded-state.html
description: "Local databases can avoid a remote round trip for state that belongs to a single owner."
---

# Embedded Databases and Actor-Owned Persistent State

**Technical Papers · Paper 50 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Local databases can avoid a remote round trip for state that belongs to a single owner.

## The AttoLang direction

A SQLite-backed actor can use transactions and snapshots; in-memory state is not durable until a defined persistence boundary. Synchronization needs conflict handling and recovery rules.

<figure class="wp-figure">
  <img src="/whitepapers/assets/50-embedded-state.svg" alt="Actor-owned durable state and embedded storage: Actor command; Local transaction / journal; Recovered state and result. Commit before durable acknowledgement; Replay and reconcile by operation ID." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/50-embedded-state.svg" aria-label="Open full-size SVG diagram for paper 50">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An embedded database stores the state of a durable inventory actor and an operation ledger. The actor serializes conflicting commands, but storage can still fail between writes. If the actor acknowledges a reservation as durable, its state and deduplication outcome must survive the specified failure model. An embedded database is an integration choice, not proof of actor-level transaction semantics.

## Storage ownership

An actor can own a logical state partition while a database manages physical pages.

- **Design obligation:** Define permitted access and transaction boundaries explicitly.
- **Failure mode:** Multiple actors may bypass ownership by writing the same table directly.
- **Proposed evaluation:** Test conflicting access through approved interfaces.


## Transactions

An atomic transaction groups specified state changes.

- **Design obligation:** Commit state and operation ledger together when durability requires it.
- **Failure mode:** Separate commits can leave a result without corresponding state.
- **Proposed evaluation:** Inject failure between intended updates.


## Durability

Storage acknowledgement depends on journal and synchronization configuration.

- **Design obligation:** Define the failure classes a durable acknowledgement covers.
- **Failure mode:** A successful API return may not survive power loss under weaker settings.
- **Proposed evaluation:** Run supported crash and recovery tests with documented configuration.


## Concurrency

Embedded engines may support different reader and writer concurrency patterns.

- **Design obligation:** Choose actor placement and connection policy consistent with the engine.
- **Failure mode:** A blocking writer can stall unrelated actors.
- **Proposed evaluation:** Measure concurrent read/write workload and queue delay.


## Schema evolution

Persistent state can outlive the version of code that wrote it.

- **Design obligation:** Version schemas and validate migrations before authority activation.
- **Failure mode:** A new actor may fail to interpret existing state.
- **Proposed evaluation:** Restore historical fixtures and test failed migrations.


## Snapshots

Snapshots can reduce recovery or support consistent reads.

- **Design obligation:** Record snapshot identity, transaction position and retention requirements.
- **Failure mode:** A snapshot taken during a partial update may be inconsistent.
- **Proposed evaluation:** Compare restored snapshot plus replay with committed history.


## Deduplication

Retries may occur after process restart or lost response.

- **Design obligation:** Persist operation IDs and prior outcomes with required effects.
- **Failure mode:** Volatile deduplication can permit duplicate reservations.
- **Proposed evaluation:** Crash after commit and replay original operation identity.


## I/O scheduling

Storage calls may block or complete asynchronously depending on adapter.

- **Design obligation:** Keep blocking work within an appropriate execution context and resource budget.
- **Failure mode:** A long database operation may monopolize a worker.
- **Proposed evaluation:** Inject slow storage and observe unrelated actor latency.


## Resource limits

Storage size, write amplification and cache memory require budgets.

- **Design obligation:** Bound pending writes and define behavior on disk or memory exhaustion.
- **Failure mode:** An unbounded queue can grow while the device is full.
- **Proposed evaluation:** Exhaust storage in a controlled fixture and inspect rejection.


## Recovery

Crash recovery may require journal replay and reconciliation of pending effects.

- **Design obligation:** Verify database state before reopening actor admission.
- **Failure mode:** A partially restored actor may accept conflicting commands.
- **Proposed evaluation:** Interrupt restore and verify no premature readiness.


## Operational portability

Database engines and filesystems differ in capabilities and failure behavior.

- **Design obligation:** Separate portable state contracts from target adapter guarantees.
- **Failure mode:** An in-memory test may conceal filesystem durability gaps.
- **Proposed evaluation:** Run actual storage integration on supported targets.


## Evidence

Actor state persistence needs guest, storage and fault-model receipts.

- **Design obligation:** Record engine version, configuration, exact revisions and observed histories.
- **Failure mode:** A successful host database unit test does not prove durable AttoLang behavior.
- **Proposed evaluation:** Test commit, crash, restart, replay and invalid state on each claimed target.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test crashes, busy handling, replay, schema migration and conflicting replicas; do not claim automatic sync already exists.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
