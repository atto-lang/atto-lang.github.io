---
layout: whitepaper
title: "AttoLang in the Browser"
permalink: /whitepapers/14-browser-execution.html
description: "The browser is a useful constrained target, not a proof of the entire language. WebAssembly and Web Workers offer distinct execution and communication boundaries."
---

# AttoLang in the Browser

**Technical Papers · Paper 14 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

The browser is a useful constrained target, not a proof of the entire language. WebAssembly and Web Workers offer distinct execution and communication boundaries.

## The AttoLang direction

Use a documented guest ABI, bounded message transport and explicit host capabilities. Workers are not an operating-system security sandbox.

<figure class="wp-figure">
  <img src="/whitepapers/assets/14-browser-execution.svg" alt="Wasm guest to Worker boundary to Host adapter: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/14-browser-execution.svg" aria-label="Open full-size SVG diagram for paper 14">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Run real browser guests against the published compiler contract; measure startup, memory and message costs.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
