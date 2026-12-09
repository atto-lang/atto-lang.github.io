---
layout: whitepaper
title: "CPU Cache Locality and Actor-Aware Memory Allocation"
permalink: /whitepapers/23-cpu-cache-locality.html
description: "Performance depends on where data lives, not only how many instructions execute. Actor-owned working sets create an opportunity to reduce shared mutable traffic."
---

# CPU Cache Locality and Actor-Aware Memory Allocation

**Technical Papers · Paper 23 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Performance depends on where data lives, not only how many instructions execute. Actor-owned working sets create an opportunity to reduce shared mutable traffic.

## The AttoLang direction

Prefer local allocation and affinity where useful, group hot fields and avoid unnecessary migrations. Large actor working sets, shared queues and skewed load can still defeat locality.

<figure class="wp-figure">
  <img src="/whitepapers/assets/23-cpu-cache-locality.svg" alt="Actor state to Local allocation to Cache reuse: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/23-cpu-cache-locality.svg" aria-label="Open full-size SVG diagram for paper 23">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Measure L1/LLC misses, cycles per message, migrations, throughput and tail latency against a work-stealing baseline.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
