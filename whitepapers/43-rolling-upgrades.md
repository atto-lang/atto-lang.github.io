---
layout: whitepaper
title: "Zero-Downtime Deployments and Rolling Actor Upgrades"
permalink: /whitepapers/43-rolling-upgrades.html
description: "A rolling upgrade should preserve acknowledged work and prevent old code from writing after ownership moves."
---

# Zero-Downtime Deployments and Rolling Actor Upgrades

**Technical Papers · Paper 43 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A rolling upgrade should preserve acknowledged work and prevent old code from writing after ownership moves.

## The AttoLang direction

Fence old generations, drain or cancel owned work, checkpoint state, migrate schemas, activate new code and retain rollback criteria. Zero downtime is an objective, not an automatic guarantee.

<figure class="wp-figure">
  <img src="/whitepapers/assets/43-rolling-upgrades.svg" alt="Fence to Migrate to Activate: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/43-rolling-upgrades.svg" aria-label="Open full-size SVG diagram for paper 43">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Measure availability and data integrity during upgrades, failures and incompatible schema changes.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
