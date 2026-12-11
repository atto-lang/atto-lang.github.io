---
layout: whitepaper
title: "Formal Verification of Ownership and Borrowing"
permalink: /whitepapers/31-ownership-verification.html
description: "Memory safety requires rules that survive control-flow joins, loops, suspension and transfer, not just straightforward examples."
---

# Formal Verification of Ownership and Borrowing

**Technical Papers · Paper 31 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Memory safety requires rules that survive control-flow joins, loops, suspension and transfer, not just straightforward examples.

## The AttoLang direction

Track owner identity, generation, borrow exclusivity and outlives constraints; reject uncertain cases or use a documented safe representation.

<figure class="wp-figure">
  <img src="/whitepapers/assets/31-ownership-verification.svg" alt="Owner to Borrow facts to Lifetime check: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/31-ownership-verification.svg" aria-label="Open full-size SVG diagram for paper 31">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Exercise cyclic control flow, stale handles, overlapping writes and negative controls; prove only the modeled property.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
