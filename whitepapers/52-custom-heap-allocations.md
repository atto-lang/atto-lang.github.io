---
layout: whitepaper
title: "Custom Heap Allocations: Actor-Owned Arenas, Slabs and Pools"
permalink: /whitepapers/52-custom-heap-allocations.html
description: "A general-purpose allocator cannot know every domain lifetime. Actor ownership can supply useful boundaries for allocation and bulk reclamation."
---

# Custom Heap Allocations: Actor-Owned Arenas, Slabs and Pools

**Technical Papers · Paper 52 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A general-purpose allocator cannot know every domain lifetime. Actor ownership can supply useful boundaries for allocation and bulk reclamation.

## The AttoLang direction

Use per-actor arenas for phase lifetimes, slabs for fixed-size objects, pools for reuse and a bounded fallback for large allocations. Track alignment, checked size arithmetic, provenance, generation and outstanding borrows; transfers must move ownership or copy safely. Reset only after quiescence, including cancelled I/O.

<figure class="wp-figure">
  <img src="/whitepapers/assets/52-custom-heap-allocations.svg" alt="Allocation policy follows ownership: Actor-owned allocation; Lifetime and provenance checks; Reclaim or transfer. Arena: phase lifetimes; Slab and pool: bounded reuse." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/52-custom-heap-allocations.svg" aria-label="Open full-size SVG diagram for paper 52">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Consider an order-processing actor that parses a request into temporary arena storage, allocates a fixed-size order record from a slab, and transfers an immutable response buffer to an outbound mailbox. The arena cannot reset until the parser and any outstanding I/O stop referring to its storage; the record and response have separate lifetimes.

## Allocation domains

An actor's temporary storage, persistent state and transferred messages serve different lifetimes.

- **Design or comparison obligation:** Choose a domain explicitly at allocation time and carry its provenance through destruction.
- **Failure mode:** A temporary pointer escapes into a persistent record.
- **Proposed evaluation:** Exercise phase completion with references that remain live.


## Arena checkpoints

A bump arena can reclaim a region collectively instead of individually freeing every object.

- **Design or comparison obligation:** Require proof or runtime confirmation that the checkpoint's descendants are dead.
- **Failure mode:** Resetting while a continuation is suspended invalidates the continuation.
- **Proposed evaluation:** Suspend a task across an attempted reset and check rejection.


## Fixed-size slabs

Slabs organize equal-sized slots and can simplify locality and free-list operations.

- **Design or comparison obligation:** Choose size classes from measured object distributions and maintain correct alignment.
- **Failure mode:** Internal fragmentation grows when a size class is poorly matched.
- **Proposed evaluation:** Report useful bytes, slot bytes and resident pages.


## Object pools

Reusable objects can avoid repeated allocation and initialization.

- **Design or comparison obligation:** Define a complete reset operation and distinguish initialized from free slots.
- **Failure mode:** Stale fields or capabilities leak into a new object.
- **Proposed evaluation:** Exercise reuse with distinct payloads and check initialization.


## Large allocations

Oversized objects may not fit a bounded slab or arena.

- **Design or comparison obligation:** Use an explicit fallback policy with accounting and allocation failure semantics.
- **Failure mode:** An unbounded fallback defeats the actor memory budget.
- **Proposed evaluation:** Test exhaustion and oversize requests at budget boundaries.


## Checked sizing

Size and alignment calculations precede memory access.

- **Design or comparison obligation:** Check multiplication, rounding and capacity arithmetic before requesting storage.
- **Failure mode:** Overflow produces an undersized allocation.
- **Proposed evaluation:** Test near-limit counts and alignments with a small reference oracle.


## Ownership transfer

An allocation may move from an actor to a channel or another actor.

- **Design or comparison obligation:** Transfer only when domains support the same deallocation contract, otherwise copy.
- **Failure mode:** The receiver frees memory through the wrong allocator.
- **Proposed evaluation:** Check transfer and destruction across configured domains.


## Cross-worker frees

Execution context and allocation owner need not be the same worker.

- **Design or comparison obligation:** Use a documented owner-return mechanism or a thread-safe allocator contract.
- **Failure mode:** Concurrent free-list changes corrupt allocator state.
- **Proposed evaluation:** Run mixed transfer and reclamation workloads.


## Destruction

Reclaiming raw storage is not equivalent to releasing all resources.

- **Design or comparison obligation:** Run required destructors before reclaiming a region, exactly once per live resource.
- **Failure mode:** Reset leaks external handles or invokes a destructor twice.
- **Proposed evaluation:** Count open and close operations across normal and exceptional exits.


## Generation tracking

A reused address does not identify the same logical allocation.

- **Design or comparison obligation:** Associate valid handles with generation or other lifetime evidence where required.
- **Failure mode:** An old handle accesses a newly occupied slot.
- **Proposed evaluation:** Reuse a slot and attempt access through its retired handle.


## Pressure and residency

Reserved virtual memory, committed pages and live payload bytes are different quantities.

- **Design or comparison obligation:** Measure each separately and define backpressure when a budget is reached.
- **Failure mode:** A small live heap retains a large resident footprint.
- **Proposed evaluation:** Replay burst and idle phases and record peak and post-idle memory.


## Comparative evidence

Allocator benefits depend on workload, target and lifetime distribution.

- **Design or comparison obligation:** Compare equivalent implementations with the same allocation trace and safety checks.
- **Failure mode:** A synthetic allocation loop hides message and destruction costs.
- **Proposed evaluation:** Include throughput, tail latency, fragmentation and cleanup in the same report.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Measure allocation rate, fragmentation, high-water RSS, cross-thread frees, cache misses and p99. Stress exhaustion, stale handles, double free and actor termination. No universal zero-GC or custom allocator implementation claim.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
