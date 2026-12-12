---
layout: whitepaper
title: "Deterministic Memory Reclamation Without Garbage Collection"
permalink: /whitepapers/25-deterministic-reclamation.html
description: "Avoiding a tracing collector is useful only when object lifetimes remain safe and memory is reclaimed reliably."
---

# Deterministic Memory Reclamation Without Garbage Collection

**Technical Papers · Paper 25 · Version 0.2 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Avoiding a tracing collector is useful only when object lifetimes remain safe and memory is reclaimed reliably.

## The AttoLang direction

Combine ownership transfer, lexical destruction and bounded regions; delay reclamation until outstanding borrows, tasks and I/O are quiescent. Shared cyclic structures require an explicit policy.

<figure class="wp-figure">
  <img src="/whitepapers/assets/25-deterministic-reclamation.svg" alt="Ownership and resource reclamation: Allocate under owner; Transfer or borrow; Release at lifetime boundary. Normal exit: destroy once; Cancellation: reconcile ownership." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/25-deterministic-reclamation.svg" aria-label="Open full-size SVG diagram for paper 25">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Scope and worked example

A request opens a file, allocates a buffer and starts an asynchronous read. If cancellation races with completion, the buffer must remain alive until the I/O system ends its access. If the result is transferred to a receiver, the sender may close its own file but must not free the receiver's buffer. Deterministic eligibility for release is not a promise of a fixed release duration.

## Ownership domains

Storage can be frame-local, actor-local, queue-owned or explicitly shared.

- **Design obligation:** Associate destruction authority with one current owner or a specified shared lifetime policy.
- **Failure mode:** A moved value may be destroyed by its former owner.
- **Proposed evaluation:** Track allocation identity and owner changes through moves.


## Borrowing

A borrowed reference does not grant authority to destroy storage.

- **Design obligation:** The source lifetime must encompass every valid borrow.
- **Failure mode:** A reference may remain usable after its arena is reset.
- **Proposed evaluation:** Reject a borrow escaping a shorter-lived region.


## Partial initialization

Construction can fail after only some resources initialize.

- **Design obligation:** Record which fields are initialized and release those fields exactly once.
- **Failure mode:** Uninitialized memory may be passed to a destructor.
- **Proposed evaluation:** Inject failure after every initialization step.


## Destruction order

Resources can depend on other resources being alive.

- **Design obligation:** Close dependent handles before their backing storage is released.
- **Failure mode:** Freeing a buffer before a stream closes causes invalid access.
- **Proposed evaluation:** Record and assert dependency-aware cleanup order.


## Arena lifetimes

An arena can reclaim groups of allocations with a common lifetime.

- **Design obligation:** Reset only after all surviving values are promoted or separately owned.
- **Failure mode:** An outgoing message may retain an arena pointer.
- **Proposed evaluation:** Test transfer across reset and reject escaping references.


## Shared references

Reference accounting handles acyclic shared ownership when correctly implemented.

- **Design obligation:** Specify weak references or cycle handling rather than promising automatic reclamation.
- **Failure mode:** A cycle can retain every object indefinitely.
- **Proposed evaluation:** Construct cyclic and acyclic graphs and report supported behavior.


## Mailbox disposal

The queue may own accepted payloads until delivery or disposal.

- **Design obligation:** Define ownership on rejection, delivery and closure; release every dropped payload once.
- **Failure mode:** A shutdown race may lose or double-release a queued item.
- **Proposed evaluation:** Exercise concurrent send and close with allocation identity logs.


## Async cancellation

External callbacks may retain access after logical cancellation.

- **Design obligation:** Delay release until the callback or I/O subsystem relinquishes access.
- **Failure mode:** Cancellation can free memory still used by native I/O.
- **Proposed evaluation:** Control completion and cancellation interleavings.


## Failure handling

Actor termination can trigger cleanup of its remaining owned resources.

- **Design obligation:** Separate recoverable actor failures from process termination that bypasses cleanup.
- **Failure mode:** A supervisor may report cleanup despite abrupt process death.
- **Proposed evaluation:** Inject both actor and process failures; inspect promised outcomes.


## Bounded cleanup

Releasing a large graph may take many operations even without tracing GC.

- **Design obligation:** Budget iterative or deferred cleanup with a finite queue and exhaustion policy.
- **Failure mode:** Recursive destruction can overflow the stack or delay unrelated actors.
- **Proposed evaluation:** Measure maximum graph depth and cleanup backlog.


## Allocator overhead

Arenas and pools may retain reserved capacity after logical release.

- **Design obligation:** Track live, committed and reserved bytes separately.
- **Failure mode:** An apparently low allocation count may hide high resident memory.
- **Proposed evaluation:** Measure high-water memory and idle retention.


## Verification

An ownership model specifies allowed state transitions; target execution must enforce them.

- **Design obligation:** Check exact-once release, surviving owners and invalid accesses in each backend.
- **Failure mode:** A bounded state-space model cannot prove arbitrary runtime executions.
- **Proposed evaluation:** Run sanitizers where available and retain exact guest receipts.

## Research acceptance boundary

The experiments above are proposed rather than executed results. A report must identify workload, target, toolchain, source revision, expected observable outcomes and actual execution receipts. A successful experiment on one backend does not establish parity.

## What would establish the claim?

Test leaks, double destruction, cancellation and escaped references; report host GC separately from guest GC.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
