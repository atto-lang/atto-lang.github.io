---
layout: whitepaper
title: "Escape Analysis, Stack Allocation and Allocation Elimination"
permalink: /whitepapers/29-escape-analysis.html
description: "If a value cannot outlive its scope, allocating it on the heap may be unnecessary."
---

# Escape Analysis, Stack Allocation and Allocation Elimination

**Technical Papers · Paper 29 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

If a value cannot outlive its scope, allocating it on the heap may be unnecessary.

## The AttoLang direction

Track escape through returns, captures, calls, actor sends and suspension. Allocate on stack or in a region only with sound lifetime evidence; conservative fallback is valid.

<figure class="wp-figure">
  <img src="/whitepapers/assets/29-escape-analysis.svg" alt="Allocation site to Escape analysis to Storage decision: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/29-escape-analysis.svg" aria-label="Open full-size SVG diagram for paper 29">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Compare optimized and reference semantics, including escaping closures and cancellation; measure allocation reduction.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
