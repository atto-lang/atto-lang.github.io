---
layout: whitepaper
title: "Location-Transparent Actors and Distributed Messaging"
permalink: /whitepapers/20-location-transparent-actors.html
description: "A stable actor reference should not force callers to know a process address. It must not conceal the cost or failure modes of remote messaging."
---

# Location-Transparent Actors and Distributed Messaging

**Technical Papers · Paper 20 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A stable actor reference should not force callers to know a process address. It must not conceal the cost or failure modes of remote messaging.

## The AttoLang direction

Route by logical identity and activation epoch. Distinguish local moves, remote encoding, timeouts, retries and delivery acknowledgements; never promise exactly-once network delivery by default.

<figure class="wp-figure">
  <img src="/whitepapers/assets/20-location-transparent-actors.svg" alt="Logical reference to Route to Activation: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/20-location-transparent-actors.svg" aria-label="Open full-size SVG diagram for paper 20">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test stale routes, moving actors, ordering scope and message rejection under saturation.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
