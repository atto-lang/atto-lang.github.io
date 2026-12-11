---
layout: whitepaper
title: "NUMA-Aware Scheduling and CPU Affinity"
permalink: /whitepapers/26-numa-affinity.html
description: "A remote NUMA access or repeated carrier migration can erase the benefit of parallel execution."
---

# NUMA-Aware Scheduling and CPU Affinity

**Technical Papers · Paper 26 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A remote NUMA access or repeated carrier migration can erase the benefit of parallel execution.

## The AttoLang direction

Prefer node-local allocation, affinity-aware queues and bounded migration; permit balancing when hotspots would otherwise starve. CPU pinning is not universally beneficial.

<figure class="wp-figure">
  <img src="/whitepapers/assets/26-numa-affinity.svg" alt="NUMA node to Local carrier to Actor placement: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/26-numa-affinity.svg" aria-label="Open full-size SVG diagram for paper 26">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Measure remote accesses, imbalance, migrations and p99 latency under changing load.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
