---
layout: whitepaper
title: "AI Agents as Durable, Supervised Actors"
permalink: /whitepapers/47-durable-ai-agents.html
description: "An AI agent is a long-lived workflow with state, tool calls and uncertain external outcomes, not just a prompt."
---

# AI Agents as Durable, Supervised Actors

**Technical Papers · Paper 47 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

An AI agent is a long-lived workflow with state, tool calls and uncertain external outcomes, not just a prompt.

## The AttoLang direction

Supervise scoped tasks, persist approved decisions and idempotency keys, and separate tool authorization from actor identity. Never assume a retried external action is harmless.

<figure class="wp-figure">
  <img src="/whitepapers/assets/47-durable-ai-agents.svg" alt="Agent state to Authorized tool to Durable receipt: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/47-durable-ai-agents.svg" aria-label="Open full-size SVG diagram for paper 47">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test restart, cancellation, duplicate action prevention and approval enforcement with deterministic fake tools.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
