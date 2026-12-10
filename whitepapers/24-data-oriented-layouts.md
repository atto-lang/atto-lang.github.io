---
layout: whitepaper
title: "Data-Oriented Programming: AoS, SoA and AoSoA"
permalink: /whitepapers/24-data-oriented-layouts.html
description: "Choose memory layout for access patterns. Array of structures favors whole-record operations; structure of arrays favors field-wise scans; tiled hybrids trade between them."
---

# Data-Oriented Programming: AoS, SoA and AoSoA

**Technical Papers · Paper 24 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Choose memory layout for access patterns. Array of structures favors whole-record operations; structure of arrays favors field-wise scans; tiled hybrids trade between them.

## The AttoLang direction

Define logical field semantics independently of physical layout; preserve alignment, initialization, owner lifetime and checked index arithmetic across layout changes.

<figure class="wp-figure">
  <img src="/whitepapers/assets/24-data-oriented-layouts.svg" alt="Logical fields to Layout choice to Access pattern: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/24-data-oriented-layouts.svg" aria-label="Open full-size SVG diagram for paper 24">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Compare scan and random access, vectorization, memory footprint and identical logical results.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
