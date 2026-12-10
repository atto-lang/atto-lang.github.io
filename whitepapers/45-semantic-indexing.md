---
layout: whitepaper
title: "Semantic Code Indexing and AI-Native Compiler Infrastructure"
permalink: /whitepapers/45-semantic-indexing.html
description: "Text search finds spellings; a semantic index can track resolved symbols, value flow and effects across renames."
---

# Semantic Code Indexing and AI-Native Compiler Infrastructure

**Technical Papers · Paper 45 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Text search finds spellings; a semantic index can track resolved symbols, value flow and effects across renames.

## The AttoLang direction

Emit versioned facts from the compiler, retain certainty and coverage metadata, and invalidate dependencies when inputs change. An index is a complement to source inspection and tests.

<figure class="wp-figure">
  <img src="/whitepapers/assets/45-semantic-indexing.svg" alt="Compiler facts to Semantic graph to Agent query: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/45-semantic-indexing.svg" aria-label="Open full-size SVG diagram for paper 45">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Compare incremental and clean builds, source-bound fact parity and context precision; incomplete producers must expose gaps.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
