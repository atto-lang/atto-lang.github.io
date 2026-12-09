---
layout: whitepaper
title: "Deadlock Freedom and Concurrency Safety"
permalink: /whitepapers/33-deadlock-concurrency.html
description: "An actor model removes some shared-memory hazards but does not eliminate deadlock, cyclic requests or starvation."
---

# Deadlock Freedom and Concurrency Safety

**Technical Papers · Paper 33 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

An actor model removes some shared-memory hazards but does not eliminate deadlock, cyclic requests or starvation.

## The AttoLang direction

Track lock order, wait dependencies and suspension effects; specify timeouts and cancellation. Static rejection is possible for restricted dependency models, not arbitrary distributed programs.

<figure class="wp-figure">
  <img src="/whitepapers/assets/33-deadlock-concurrency.svg" alt="Wait relation to Cycle check to Release protocol: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/33-deadlock-concurrency.svg" aria-label="Open full-size SVG diagram for paper 33">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Model cycles and lock cancellation; distinguish absence of modeled cycles from system-wide liveness.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 11](11-async-programming-and-structured-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
