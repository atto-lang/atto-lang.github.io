---
layout: whitepaper
title: "The AttoLang Standard Library"
permalink: /whitepapers/12-standard-library.html
description: "Portable contracts should precede platform adapters. A canonical library can expose collections, I/O, time and synchronization with explicit effects, ownership and typed failures."
---

# The AttoLang Standard Library

**Technical Papers · Paper 12 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Portable contracts should precede platform adapters. A canonical library can expose collections, I/O, time and synchronization with explicit effects, ownership and typed failures.

## The AttoLang direction

Separate pure algorithms from host capabilities; require bounded resource semantics and identical observable results on supporting targets.

<figure class="wp-figure">
  <img src="/whitepapers/assets/12-standard-library.svg" alt="Pure contracts to Host adapters to Guest tests: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/12-standard-library.svg" aria-label="Open full-size SVG diagram for paper 12">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Compare output, errors, resource cleanup and unsupported-operation diagnostics across targets.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 01](01-language-design.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
