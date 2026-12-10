---
layout: whitepaper
title: "AttoLang and Pony: Reference Capabilities and Actor Safety"
permalink: /whitepapers/59-vs-pony.html
description: "Pony's reference capabilities encode safe aliasing and actor communication. Atto explores ownership, borrowing and explicit transfer as a different design route."
---

# AttoLang and Pony: Reference Capabilities and Actor Safety

**Technical Papers · Paper 59 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Pony's reference capabilities encode safe aliasing and actor communication. Atto explores ownership, borrowing and explicit transfer as a different design route.

## The AttoLang direction

Compare capability expressiveness, sendability, isolation and reclamation; avoid equating the type systems without a formal mapping.

<figure class="wp-figure">
  <img src="/whitepapers/assets/59-vs-pony.svg" alt="Reference rules to Message transfer to Safety check: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/59-vs-pony.svg" aria-label="Open full-size SVG diagram for paper 59">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Construct positive and negative ownership cases and measure identical actor workloads.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
