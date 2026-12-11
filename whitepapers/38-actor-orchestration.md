---
layout: whitepaper
title: "Actor-Level Deployment, Scaling and Orchestration"
permalink: /whitepapers/38-actor-orchestration.html
description: "A process is a coarse scheduling unit. Actor activations can be a finer unit for application-level capacity management."
---

# Actor-Level Deployment, Scaling and Orchestration

**Technical Papers · Paper 38 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A process is a coarse scheduling unit. Actor activations can be a finer unit for application-level capacity management.

## The AttoLang direction

Supervisors can admit, drain and relocate logical actors within process and cluster limits; use generations and explicit placement policies. Container orchestration remains useful for host isolation and capacity.

<figure class="wp-figure">
  <img src="/whitepapers/assets/38-actor-orchestration.svg" alt="Demand to Supervisor to Activation pool: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/38-actor-orchestration.svg" aria-label="Open full-size SVG diagram for paper 38">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test scale changes, drains, stale-work fencing, quota enforcement and node failure.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
