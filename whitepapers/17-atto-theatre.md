---
layout: whitepaper
title: "Atto Theatre: A Distributed Application Platform"
permalink: /whitepapers/17-atto-theatre.html
description: "Distributed applications need supervised lifecycles, not just remote calls. Theatre proposes a common vocabulary for stages, ensembles, directors and cluster placement."
---

# Atto Theatre: A Distributed Application Platform

**Technical Papers · Paper 17 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Distributed applications need supervised lifecycles, not just remote calls. Theatre proposes a common vocabulary for stages, ensembles, directors and cluster placement.

## The AttoLang direction

Separate logical actor identity from placement and activation generation; make membership, routing, persistence and resource budgets explicit. OTP, Akka Cluster and Orleans are useful reference architectures.

<figure class="wp-figure">
  <img src="/whitepapers/assets/17-atto-theatre.svg" alt="Actor identity to Placement to Supervision: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/17-atto-theatre.svg" aria-label="Open full-size SVG diagram for paper 17">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test partition recovery, duplicate activation fencing and rolling replacement; do not claim distributed availability from local actor tests.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
