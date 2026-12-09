---
layout: whitepaper
title: "Correct by Construction: Formal Methods in AttoLang"
permalink: /whitepapers/30-correct-by-construction.html
description: "Testing finds examples of defects; proof can establish a specific invariant under explicit assumptions."
---

# Correct by Construction: Formal Methods in AttoLang

**Technical Papers · Paper 30 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Testing finds examples of defects; proof can establish a specific invariant under explicit assumptions.

## The AttoLang direction

Use executable specifications, bounded models, SMT obligations and negative controls. Keep solver results, proof assumptions and implementation correspondence separate.

<figure class="wp-figure">
  <img src="/whitepapers/assets/30-correct-by-construction.svg" alt="Invariant to Proof obligation to Checked result: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/30-correct-by-construction.svg" aria-label="Open full-size SVG diagram for paper 30">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Publish solver inputs, exact revisions, counterexamples and implementation tests; bounded proofs are not universal proofs.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 06](06-type-system-and-static-guarantees.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
