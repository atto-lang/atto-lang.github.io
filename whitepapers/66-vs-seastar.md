---
layout: whitepaper
title: "AttoLang and Seastar: Shard-per-Core Execution"
permalink: /whitepapers/66-vs-seastar.html
description: "Seastar emphasizes shard-per-core asynchronous design. Actor-local state and affinity offer a related locality hypothesis for Atto."
---

# AttoLang and Seastar: Shard-per-Core Execution

**Technical Papers · Paper 66 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Seastar emphasizes shard-per-core asynchronous design. Actor-local state and affinity offer a related locality hypothesis for Atto.

## The AttoLang direction

Compare explicit cross-shard communication, scheduling, allocator locality, load skew and portability. Dynamic balancing can be worth lost locality.

<figure class="wp-figure">
  <img src="/whitepapers/assets/66-vs-seastar.svg" alt="Shard or carrier to Local state to Cross-shard messages: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/66-vs-seastar.svg" aria-label="Open full-size SVG diagram for paper 66">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Measure cache misses, cross-core transfers, latency and throughput on the same hardware.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
