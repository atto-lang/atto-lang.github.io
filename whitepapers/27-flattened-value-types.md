---
layout: whitepaper
title: "Flattened Value Types and Zero-Copy Data Structures"
permalink: /whitepapers/27-flattened-value-types.html
description: "Indirection and boxing can make small values expensive. Flat storage can reduce allocations and pointer chasing."
---

# Flattened Value Types and Zero-Copy Data Structures

**Technical Papers · Paper 27 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Indirection and boxing can make small values expensive. Flat storage can reduce allocations and pointer chasing.

## The AttoLang direction

Define target-specific alignment, padding, layout and ABI; permit inline storage only where ownership and representation constraints hold. Zero-copy transfer requires compatible lifetimes and representations.

<figure class="wp-figure">
  <img src="/whitepapers/assets/27-flattened-value-types.svg" alt="Value type to Flat layout to Direct access: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/27-flattened-value-types.svg" aria-label="Open full-size SVG diagram for paper 27">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Check size, alignment, aliasing, moves and native loads/stores across qualified targets.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
