---
layout: whitepaper
title: "A Programming Language for AI-Assisted Software Engineering"
permalink: /whitepapers/44-ai-assisted-engineering.html
description: "AI-generated code needs reliable verification more than persuasive explanations."
---

# A Programming Language for AI-Assisted Software Engineering

**Technical Papers · Paper 44 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

AI-generated code needs reliable verification more than persuasive explanations.

## The AttoLang direction

Explicit effects, ownership, stable diagnostics and compiler facts can make candidate changes easier to inspect mechanically. Agents should receive evidence and uncertainty, not broad permission to rewrite code.

<figure class="wp-figure">
  <img src="/whitepapers/assets/44-ai-assisted-engineering.svg" alt="Agent proposal to Compiler checks to Evidence review: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/44-ai-assisted-engineering.svg" aria-label="Open full-size SVG diagram for paper 44">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Evaluate fixed tasks on correctness, regressions, token use and human review effort; avoid claiming agent productivity without controlled trials.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 06](06-type-system-and-static-guarantees.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
