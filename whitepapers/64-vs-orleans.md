---
layout: whitepaper
title: "AttoLang and Orleans: Virtual Actors"
permalink: /whitepapers/64-vs-orleans.html
description: "Orleans offers virtual actor activation and distributed application abstractions. Atto Theatre proposes a related logical identity and lifecycle direction."
---

# AttoLang and Orleans: Virtual Actors

**Technical Papers · Paper 64 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Orleans offers virtual actor activation and distributed application abstractions. Atto Theatre proposes a related logical identity and lifecycle direction.

## The AttoLang direction

Compare placement, activation uniqueness, state stores, reentrancy, reminders and failure semantics; no claim of complete Theatre equivalence.

<figure class="wp-figure">
  <img src="/whitepapers/assets/64-vs-orleans.svg" alt="Logical identity to Activation to State store: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/64-vs-orleans.svg" aria-label="Open full-size SVG diagram for paper 64">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test duplicate activation, failover, persistence and hot-key behavior under identical constraints.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
