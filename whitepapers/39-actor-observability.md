---
layout: whitepaper
title: "In-Process Observability and Actor-Level Telemetry"
permalink: /whitepapers/39-actor-observability.html
description: "A process metric cannot explain which actor is consuming memory, queue capacity or CPU."
---

# In-Process Observability and Actor-Level Telemetry

**Technical Papers · Paper 39 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A process metric cannot explain which actor is consuming memory, queue capacity or CPU.

## The AttoLang direction

Expose bounded per-actor and aggregate metrics, logical trace identity and lifecycle events; limit cardinality, avoid payload logging and account for telemetry overhead.

<figure class="wp-figure">
  <img src="/whitepapers/assets/39-actor-observability.svg" alt="Actor event to Aggregation to Telemetry export: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/39-actor-observability.svg" aria-label="Open full-size SVG diagram for paper 39">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Verify accounting accuracy, dropped metrics, cardinality limits and observer overhead under load.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
