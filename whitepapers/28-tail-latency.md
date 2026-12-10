---
layout: whitepaper
title: "Predictable Tail Latency and Low-Latency Computing"
permalink: /whitepapers/28-tail-latency.html
description: "Average throughput hides pauses, contention and queue buildup. Predictability requires bounded work, not simply a fast allocator."
---

# Predictable Tail Latency and Low-Latency Computing

**Technical Papers · Paper 28 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Average throughput hides pauses, contention and queue buildup. Predictability requires bounded work, not simply a fast allocator.

## The AttoLang direction

Combine admission control, predictable reclamation, bounded queues and cooperative scheduling. OS pauses, page faults and host runtime behavior still matter.

<figure class="wp-figure">
  <img src="/whitepapers/assets/28-tail-latency.svg" alt="Admission to Bounded work to Latency distribution: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/28-tail-latency.svg" aria-label="Open full-size SVG diagram for paper 28">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Report p50, p99 and p99.9 with open-loop offered load, queue time, memory and saturation behavior.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 10](10-performance-and-conformance.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
