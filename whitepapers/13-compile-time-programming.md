---
layout: whitepaper
title: "Generics, Macros and Compile-Time Programming"
permalink: /whitepapers/13-compile-time-programming.html
description: "AOT does not mean giving up abstraction. Specialization and explicit macro expansion can produce static code without runtime compilation."
---

# Generics, Macros and Compile-Time Programming

**Technical Papers · Paper 13 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

AOT does not mean giving up abstraction. Specialization and explicit macro expansion can produce static code without runtime compilation.

## The AttoLang direction

Specify hygiene, expansion limits, stable diagnostics and deterministic specialization; reject unsupported dynamic operations rather than silently adding a JIT.

<figure class="wp-figure">
  <img src="/whitepapers/assets/13-compile-time-programming.svg" alt="Typed source to Bounded expansion to Static artifact: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/13-compile-time-programming.svg" aria-label="Open full-size SVG diagram for paper 13">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test expansion reproducibility, type soundness, code size and compile-time budgets.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 05](05-portable-aot-and-backends.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
