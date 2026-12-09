---
layout: whitepaper
title: "Fault-Tolerant Computing and Self-Healing Systems"
permalink: /whitepapers/21-fault-tolerance.html
description: "Failures are normal operating conditions. Supervision should make recovery a designed protocol rather than an emergency script."
---

# Fault-Tolerant Computing and Self-Healing Systems

**Technical Papers · Paper 21 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Failures are normal operating conditions. Supervision should make recovery a designed protocol rather than an emergency script.

## The AttoLang direction

Define failure domains, restart budgets, escalation, state restoration and generation fencing. Learn from OTP and fault-tolerant system designs without equating actor restart with hardware redundancy.

<figure class="wp-figure">
  <img src="/whitepapers/assets/21-fault-tolerance.svg" alt="Failure to Supervisor to Recovery: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/21-fault-tolerance.svg" aria-label="Open full-size SVG diagram for paper 21">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Inject process loss, poisoned state and restart storms; measure recovery time and acknowledged-data loss.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
