---
layout: whitepaper
title: "AttoLang and Ray: Distributed Computing and AI Workloads"
permalink: /whitepapers/68-vs-ray.html
description: "Ray provides distributed tasks, actors and resource scheduling for compute workloads. Atto targets actor-native ownership and typed portable execution."
---

# AttoLang and Ray: Distributed Computing and AI Workloads

**Technical Papers · Paper 68 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Ray provides distributed tasks, actors and resource scheduling for compute workloads. Atto targets actor-native ownership and typed portable execution.

## The AttoLang direction

Compare task granularity, object transfer, placement, resource management and integration with existing ML libraries. Do not equate language runtime with a complete ML platform.

<figure class="wp-figure">
  <img src="/whitepapers/assets/68-vs-ray.svg" alt="Task graph to Placement to Worker state: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/68-vs-ray.svg" aria-label="Open full-size SVG diagram for paper 68">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test equivalent workloads, serialization, resource scheduling and recovery at measured scale.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
