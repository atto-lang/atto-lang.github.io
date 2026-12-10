---
layout: whitepaper
title: "AttoLang and Kubernetes: Complementary Orchestration"
permalink: /whitepapers/65-vs-kubernetes.html
description: "Kubernetes manages containerized workloads and infrastructure; actor orchestration can manage application-level activations within those workloads."
---

# AttoLang and Kubernetes: Complementary Orchestration

**Technical Papers · Paper 65 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Kubernetes manages containerized workloads and infrastructure; actor orchestration can manage application-level activations within those workloads.

## The AttoLang direction

The two operate at different boundaries. Use containers for process isolation, rollout and node capacity; use supervisors for actor admission, state and placement where supported.

<figure class="wp-figure">
  <img src="/whitepapers/assets/65-vs-kubernetes.svg" alt="Node capacity to Container to Actor supervisor: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/65-vs-kubernetes.svg" aria-label="Open full-size SVG diagram for paper 65">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Compare operational cost, scaling granularity and recovery while preserving equivalent isolation and availability.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
