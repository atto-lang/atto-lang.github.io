---
layout: whitepaper
title: "Avoiding CPU Cache Thrashing in Actor Systems"
permalink: /whitepapers/51-avoid-cpu-cache-thrashing.html
description: "Adding cores does not help when they repeatedly invalidate cache lines or evict each other's hot data. False sharing is a coherence problem; capacity and conflict misses are separate phenomena."
---

# Avoiding CPU Cache Thrashing in Actor Systems

**Technical Papers · Paper 51 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Adding cores does not help when they repeatedly invalidate cache lines or evict each other's hot data. False sharing is a coherence problem; capacity and conflict misses are separate phenomena.

## The AttoLang direction

Separate frequently written per-carrier counters and queue indices where measurement warrants it; use actor-local hot data, batching, cache-aware placement and bounded migration. Avoid blanket padding or pinning: both can increase footprint or imbalance.

<figure class="wp-figure">
  <img src="/whitepapers/assets/51-avoid-cpu-cache-thrashing.svg" alt="Hot fields to Local execution to Measured cache behavior: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/51-avoid-cpu-cache-thrashing.svg" aria-label="Open full-size SVG diagram for paper 51">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Measure coherence traffic or cache-to-cache transfers where available, LLC misses, migrations, working-set size, throughput and p99 under equal workloads. Compare padded/unpadded, local/shared and affinity/stealing variants; report CPU topology and counter availability.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
