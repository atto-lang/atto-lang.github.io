---
layout: whitepaper
title: "The Actor-Based Modular Monolith"
permalink: /whitepapers/22-actor-modular-monolith.html
description: "Logical modularity does not require a network hop. Co-locate collaborating actors when their trust and deployment lifecycles agree."
---

# The Actor-Based Modular Monolith

**Technical Papers · Paper 22 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Logical modularity does not require a network hop. Co-locate collaborating actors when their trust and deployment lifecycles agree.

## The AttoLang direction

Keep typed boundaries, bounded queues and ownership even inside one process. Split deployments where independent scaling, security or failure isolation justifies the operational cost.

<figure class="wp-figure">
  <img src="/whitepapers/assets/22-actor-modular-monolith.svg" alt="Domain module to Local actors to Optional remote boundary: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/22-actor-modular-monolith.svg" aria-label="Open full-size SVG diagram for paper 22">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Compare a modular process with independently deployed services under equivalent load and fault isolation.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
