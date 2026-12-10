---
layout: whitepaper
title: "Event Sourcing and CQRS with Durable Actors"
permalink: /whitepapers/19-event-sourcing-cqrs.html
description: "An actor can own the decision logic while an append-only event stream records durable facts."
---

# Event Sourcing and CQRS with Durable Actors

**Technical Papers · Paper 19 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

An actor can own the decision logic while an append-only event stream records durable facts.

## The AttoLang direction

Use versioned events, expected sequence numbers, idempotency keys and a transactional outbox; projections may lag and must be rebuildable. Snapshots are accelerators, not a replacement for event history.

<figure class="wp-figure">
  <img src="/whitepapers/assets/19-event-sourcing-cqrs.svg" alt="Command to Event log to Projection: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/19-event-sourcing-cqrs.svg" aria-label="Open full-size SVG diagram for paper 19">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test replay equivalence, duplicate delivery, schema evolution and crash boundaries.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
