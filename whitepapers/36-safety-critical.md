---
layout: whitepaper
title: "Safety-Critical Software Development with AttoLang"
permalink: /whitepapers/36-safety-critical.html
description: "Safety-critical engineering needs traceable requirements, restricted semantics and evidence, not a language marketing label."
---

# Safety-Critical Software Development with AttoLang

**Technical Papers · Paper 36 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Safety-critical engineering needs traceable requirements, restricted semantics and evidence, not a language marketing label.

## The AttoLang direction

Use explicit resource limits, typed errors and independently checked invariants within a documented subset. Maintain tool qualification, hazard analysis and change control appropriate to the domain.

<figure class="wp-figure">
  <img src="/whitepapers/assets/36-safety-critical.svg" alt="Requirement to Verified subset to Assurance case: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/36-safety-critical.svg" aria-label="Open full-size SVG diagram for paper 36">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Trace requirements to tests and proofs; obtain independent assessment before any certification claim.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 06](06-type-system-and-static-guarantees.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
