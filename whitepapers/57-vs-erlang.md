---
layout: whitepaper
title: "AttoLang and Erlang: Fault Tolerance and Actors"
permalink: /whitepapers/57-vs-erlang.html
description: "Erlang/OTP demonstrates practical supervision and isolated process lifecycles. Atto draws on that design while targeting explicit ownership and AOT."
---

# AttoLang and Erlang: Fault Tolerance and Actors

**Technical Papers · Paper 57 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Erlang/OTP demonstrates practical supervision and isolated process lifecycles. Atto draws on that design while targeting explicit ownership and AOT.

## The AttoLang direction

Compare mailbox semantics, copying or sharing, supervision, upgrades, distribution and ecosystem maturity. Atto Theatre remains a qualification target.

<figure class="wp-figure">
  <img src="/whitepapers/assets/57-vs-erlang.svg" alt="Actor identity to Supervisor to Recovery: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/57-vs-erlang.svg" aria-label="Open full-size SVG diagram for paper 57">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test failure recovery, mailbox growth and message ordering on both runtimes.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
