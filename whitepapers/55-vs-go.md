---
layout: whitepaper
title: "AttoLang and Go: Scheduling and Memory"
permalink: /whitepapers/55-vs-go.html
description: "Go combines goroutines, channels and a managed runtime. Atto targets explicit actor ownership and zero-GC-capable subsets."
---

# AttoLang and Go: Scheduling and Memory

**Technical Papers · Paper 55 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Go combines goroutines, channels and a managed runtime. Atto targets explicit actor ownership and zero-GC-capable subsets.

## The AttoLang direction

Compare communication semantics, cancellation, scheduling fairness, deployment and memory footprint; distinguish guest allocation from host/runtime allocation.

<figure class="wp-figure">
  <img src="/whitepapers/assets/55-vs-go.svg" alt="Goroutines or actors to Scheduler to Memory policy: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/55-vs-go.svg" aria-label="Open full-size SVG diagram for paper 55">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Benchmark equal workloads with actual Go GC settings and named Atto target; no universal superiority claim.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
