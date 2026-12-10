---
layout: whitepaper
title: "Serverless Computing with Long-Lived Actors"
permalink: /whitepapers/40-serverless-actors.html
description: "Repeated cold initialization can be expensive for workloads that naturally own long-lived state or connections."
---

# Serverless Computing with Long-Lived Actors

**Technical Papers · Paper 40 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Repeated cold initialization can be expensive for workloads that naturally own long-lived state or connections.

## The AttoLang direction

Use supervised queue consumers, explicit delivery leases, deadlines and idempotent completion; retain durable state outside volatile memory when needed. Scale-to-zero and long-lived workers are workload trade-offs.

<figure class="wp-figure">
  <img src="/whitepapers/assets/40-serverless-actors.svg" alt="Queue to Leased actor to Completion: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/40-serverless-actors.svg" aria-label="Open full-size SVG diagram for paper 40">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test duplicate deliveries, expired leases, restart recovery, idle cost and cold/warm latency.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
