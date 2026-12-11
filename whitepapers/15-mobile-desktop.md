---
layout: whitepaper
title: "Mobile and Desktop Applications"
permalink: /whitepapers/15-mobile-desktop.html
description: "Application logic should be portable even when user interfaces and lifecycles are platform-specific."
---

# Mobile and Desktop Applications

**Technical Papers · Paper 15 · Version 0.1 · 9 December 2026**  
**Status:** Research brief (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Application logic should be portable even when user interfaces and lifecycles are platform-specific.

## The AttoLang direction

Keep actor-owned domain state separate from native UI adapters; model lifecycle cancellation, permissions, background limits and persistence explicitly.

<figure class="wp-figure">
  <img src="/whitepapers/assets/15-mobile-desktop.svg" alt="Domain actors to Platform adapter to Native UI: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/15-mobile-desktop.svg" aria-label="Open full-size SVG diagram for paper 15">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

Test lifecycle interruption, offline recovery, startup and device resource usage on actual devices.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 05](05-portable-aot-and-backends.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
