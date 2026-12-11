---
layout: whitepaper
title: "Formally Verified Actor Scheduling"
permalink: /whitepapers/32-verified-scheduling.html
description: "A scheduler must preserve actor turn semantics even when wakeups, cancellation and message admission race."
---

# Formally Verified Actor Scheduling

**Technical Papers · Paper 32 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A scheduler must preserve actor turn semantics even when wakeups, cancellation and message admission race.

## The AttoLang direction

Model task states, queue reservations and generations. Prove single activation and exactly-once internal terminal transitions under stated assumptions; fairness needs a distinct liveness model.

<figure class="wp-figure">
  <img src="/whitepapers/assets/32-verified-scheduling.svg" alt="Ready queue to State transition to Terminal outcome: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/32-verified-scheduling.svg" aria-label="Open full-size SVG diagram for paper 32">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Use exhaustive bounded interleavings plus real concurrency stress and separate fairness tests.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
