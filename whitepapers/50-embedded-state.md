---
layout: whitepaper
title: "Embedded Databases and Actor-Owned Persistent State"
permalink: /whitepapers/50-embedded-state.html
description: "Local databases can avoid a remote round trip for state that belongs to a single owner."
---

# Embedded Databases and Actor-Owned Persistent State

**Technical Papers · Paper 50 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Local databases can avoid a remote round trip for state that belongs to a single owner.

## The AttoLang direction

A SQLite-backed actor can use transactions and snapshots; in-memory state is not durable until a defined persistence boundary. Synchronization needs conflict handling and recovery rules.

<figure class="wp-figure">
  <img src="/whitepapers/assets/50-embedded-state.svg" alt="Actor state to SQLite transaction to Durable sync: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/50-embedded-state.svg" aria-label="Open full-size SVG diagram for paper 50">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test crashes, busy handling, replay, schema migration and conflicting replicas; do not claim automatic sync already exists.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
