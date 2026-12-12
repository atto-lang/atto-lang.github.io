---
layout: whitepaper
title: "Distributed State, Consistency and Replication"
permalink: /whitepapers/18-distributed-state.html
description: "A local actor serializes its turns; that does not establish global consistency."
---

# Distributed State, Consistency and Replication

**Technical Papers · Paper 18 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A local actor serializes its turns; that does not establish global consistency.

## The AttoLang direction

Choose consistency per data domain. Strongly consistent writes require a qualified consensus or transactional store; weaker replication needs explicit conflict semantics. Fence old owners and distinguish committed from speculative state.

<figure class="wp-figure">
  <img src="/whitepapers/assets/18-distributed-state.svg" alt="Fenced writers and replicated state: Client command; Authoritative writer; Replica / journal. Write authority is explicit; Replica freshness is observable." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/18-distributed-state.svg" aria-label="Open full-size SVG diagram for paper 18">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An account actor owns a balance and an operation ledger. A request debits an amount under a unique operation ID. A follower may serve a stale read under an explicit contract, but it must not independently accept another debit unless a replication or authority protocol permits it. A lost acknowledgement is reconciled against the ledger.

## Consistency model

Linearizability, causal consistency and eventual convergence describe different observable histories.

- **Design obligation:** Choose the contract per operation and document freshness and failure behavior.
- **Failure mode:** Calling a system strongly consistent without defining the read and write model is ambiguous.
- **Proposed evaluation:** Record histories and check them against the stated model.


## Single-writer state

Exclusive actor execution alone does not establish exclusive authority across hosts.

- **Design obligation:** Associate each logical identity with a fenced writer generation.
- **Failure mode:** A partitioned old actor can continue writing if storage ignores the epoch.
- **Proposed evaluation:** Reject late writes after authority transfer at the resource boundary.


## Replication

Replicas maintain copies of durable state or journal entries.

- **Design obligation:** Define commit rules, acknowledgement criteria and replica membership.
- **Failure mode:** Acknowledging before required durability may lose accepted operations on crash.
- **Proposed evaluation:** Crash replicas at each point relative to acknowledgement.


## Consensus and quorums

Some replication contracts require agreement on ordered entries and membership.

- **Design obligation:** Use a specified, tested protocol rather than treating a majority of arbitrary responses as consensus.
- **Failure mode:** Membership changes can violate quorum intersection if coordinated incorrectly.
- **Proposed evaluation:** Exercise joint membership and delayed old-member messages.


## Read semantics

A follower may not have applied the latest committed entry.

- **Design obligation:** Expose read freshness or route reads through an appropriate authority protocol.
- **Failure mode:** A stale read may be used as a precondition for an invalid write.
- **Proposed evaluation:** Test read-after-write behavior under replica lag.


## Idempotency

A client may retry after the response was lost.

- **Design obligation:** Persist deduplication identity with the committed effect and define retention.
- **Failure mode:** A retry after failover may repeat a debit if dedup state was volatile.
- **Proposed evaluation:** Lose replies and restart the owner before retrying.


## Conflict resolution

Some data types permit convergent merges while others require serialized decisions.

- **Design obligation:** Specify merge laws and domain invariants; do not use last-write-wins indiscriminately.
- **Failure mode:** Concurrent decrements can violate a nonnegative balance invariant.
- **Proposed evaluation:** Generate concurrent updates and test invariant preservation.


## Snapshots

Logs can be compacted using consistent snapshots and a known replay position.

- **Design obligation:** Retain enough metadata to recover committed state and operation outcomes.
- **Failure mode:** Compaction may discard required deduplication or unapplied entries.
- **Proposed evaluation:** Restore snapshots with partial, duplicate and reordered replay.


## Partitions

Availability and consistency depend on operation semantics under network separation.

- **Design obligation:** Define which side can accept writes and which outcomes are refused or uncertain.
- **Failure mode:** A stale lease can be mistaken for continuing authority.
- **Proposed evaluation:** Partition clients, writers and replicas independently.


## Transactions

Actor ownership does not make operations across distinct aggregates atomic.

- **Design obligation:** Use an explicit transaction or compensation protocol where required.
- **Failure mode:** Two successful local commits may produce an inconsistent cross-aggregate state.
- **Proposed evaluation:** Inject failure between related commits and reconcile.


## Operational telemetry

Replication health is more than process health.

- **Design obligation:** Report applied index, commit index, lag, authority epoch and pending operations.
- **Failure mode:** A healthy-looking replica can serve outdated information.
- **Proposed evaluation:** Compare alerts with controlled lag and failover events.


## Evidence

Formal state-machine properties and real storage behavior need separate verification.

- **Design obligation:** Test histories, persistence configuration, crash recovery and guest integration.
- **Failure mode:** A model that assumes atomic storage writes cannot prove a particular database adapter.
- **Proposed evaluation:** Publish assumptions, exact revisions, fault schedule and observed histories.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test lost acknowledgements, network partitions, divergent histories and stale writes.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
