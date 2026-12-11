---
layout: whitepaper
title: "Custom Heap Allocations: Actor-Owned Arenas, Slabs and Pools"
permalink: /whitepapers/52-custom-heap-allocations.html
description: "A general-purpose allocator cannot know every domain lifetime. Actor ownership can supply useful boundaries for allocation and bulk reclamation."
---

# Custom Heap Allocations: Actor-Owned Arenas, Slabs and Pools

**Technical Papers · Paper 52 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A general-purpose allocator cannot know every domain lifetime. Actor ownership can supply useful boundaries for allocation and bulk reclamation.

## The AttoLang direction

Use per-actor arenas for phase lifetimes, slabs for fixed-size objects, pools for reuse and a bounded fallback for large allocations. Track alignment, checked size arithmetic, provenance, generation and outstanding borrows; transfers must move ownership or copy safely. Reset only after quiescence, including cancelled I/O.

<figure class="wp-figure">
  <img src="/whitepapers/assets/52-custom-heap-allocations.svg" alt="Allocation policy to Owner lifetime to Safe reclamation: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/52-custom-heap-allocations.svg" aria-label="Open full-size SVG diagram for paper 52">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Measure allocation rate, fragmentation, high-water RSS, cross-thread frees, cache misses and p99. Stress exhaustion, stale handles, double free and actor termination. No universal zero-GC or custom allocator implementation claim.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
