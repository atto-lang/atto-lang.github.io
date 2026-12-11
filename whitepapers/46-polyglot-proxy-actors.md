---
layout: whitepaper
title: "Cross-Language Proxy Actors and Polyglot Computing"
permalink: /whitepapers/46-polyglot-proxy-actors.html
description: "An actor boundary can be a stable integration contract across languages without requiring shared memory."
---

# Cross-Language Proxy Actors and Polyglot Computing

**Technical Papers · Paper 46 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

An actor boundary can be a stable integration contract across languages without requiring shared memory.

## The AttoLang direction

Use typed versioned messages, explicit encoding, capability checks, deadlines and bounded in-flight requests. External processes retain their own memory and failure domains.

<figure class="wp-figure">
  <img src="/whitepapers/assets/46-polyglot-proxy-actors.svg" alt="External SDK to Wire contract to Proxy actor: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/46-polyglot-proxy-actors.svg" aria-label="Open full-size SVG diagram for paper 46">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test schema evolution, malformed input rejection, cancellation and delivery behavior across independently built SDKs.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
