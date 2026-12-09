---
layout: whitepaper
title: "Translation Validation Across Compiler Backends"
permalink: /whitepapers/35-translation-validation.html
description: "Independent implementations are valuable only if their observable semantics agree where they claim support."
---

# Translation Validation Across Compiler Backends

**Technical Papers · Paper 35 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Independent implementations are valuable only if their observable semantics agree where they claim support.

## The AttoLang direction

Compare a common typed corpus, normalized facts, diagnostics and guest outputs; validate transformations where a formal relation exists. Shared bugs remain possible.

<figure class="wp-figure">
  <img src="/whitepapers/assets/35-translation-validation.svg" alt="Canonical contract to Independent lowering to Differential evidence: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/35-translation-validation.svg" aria-label="Open full-size SVG diagram for paper 35">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Bind receipts to source and compiler revisions, report unsupported cases, and separate host from guest execution.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 10](10-performance-and-conformance.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
