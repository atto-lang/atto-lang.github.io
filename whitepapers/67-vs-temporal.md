---
layout: whitepaper
title: "AttoLang and Temporal: Durable Execution"
permalink: /whitepapers/67-vs-temporal.html
description: "Temporal provides durable workflow execution and replay. Durable actors represent a potentially complementary stateful computation abstraction."
---

# AttoLang and Temporal: Durable Execution

**Technical Papers · Paper 67 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Temporal provides durable workflow execution and replay. Durable actors represent a potentially complementary stateful computation abstraction.

## The AttoLang direction

Compare replay determinism, timers, retries, versioning, persistence and external action idempotency. An actor restart is not equivalent to durable workflow execution.

<figure class="wp-figure">
  <img src="/whitepapers/assets/67-vs-temporal.svg" alt="Workflow or actor to Durable history to Recovery: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/67-vs-temporal.svg" aria-label="Open full-size SVG diagram for paper 67">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test replay, worker loss, duplicate side effects and version migration.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
