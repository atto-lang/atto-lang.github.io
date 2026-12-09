---
layout: whitepaper
title: "Distributed State, Consistency and Replication"
permalink: /whitepapers/18-distributed-state.html
description: "A local actor serializes its turns; that does not establish global consistency."
---

# Distributed State, Consistency and Replication

**Technical Papers · Paper 18 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A local actor serializes its turns; that does not establish global consistency.

## The AttoLang direction

Choose consistency per data domain. Strongly consistent writes require a qualified consensus or transactional store; weaker replication needs explicit conflict semantics. Fence old owners and distinguish committed from speculative state.

<figure class="wp-figure">
  <img src="/whitepapers/assets/18-distributed-state.svg" alt="Owner to Commit protocol to Replica: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/18-distributed-state.svg" aria-label="Open full-size SVG diagram for paper 18">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test lost acknowledgements, network partitions, divergent histories and stale writes.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
