---
layout: whitepaper
title: "AttoIndex: Compiler-Native Intelligence for Humans and AI"
permalink: /whitepapers/53-atto-index-rs.html
description: "Instead of reconstructing semantics with grep, AttoIndex consumes facts from compatible compilers and stores them in incremental SQLite. Queries include paths, callers, effects, actors, slices, impact and token-budgeted context."
---

# AttoIndex: Compiler-Native Intelligence for Humans and AI

**Technical Papers · Paper 53 · Version 0.1 · 9 December 2026**  
**Status:** Development tooling overview; source-reported historical evidence, not release qualification.

## The thesis

Instead of reconstructing semantics with grep, AttoIndex consumes facts from compatible compilers and stores them in incremental SQLite. Queries include paths, callers, effects, actors, slices, impact and token-budgeted context.

## The AttoLang direction

Facts carry explicit coverage gaps and EXACT/MAY/UNKNOWN edge certainty. Structural paths are not feasibility proofs. The Rust host exposes a typed stdio MCP interface; compiler producers, linked-package invalidation and full backend parity remain qualification work. Static facts and runtime evidence have separate stores and snapshots.

<figure class="wp-figure">
  <img src="/whitepapers/assets/53-atto-index-rs.svg" alt="Compiler facts to SQLite index to Typed MCP queries: conceptual design relationship." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/53-atto-index-rs.svg" aria-label="Open full-size SVG diagram for paper 53">Open full-size diagram (SVG)</a></figcaption>
</figure>

## What would establish the claim?

The README records a November 29 baseline of 66 host tests on main cc8f790, not current-head CI or full guest parity. Reproduce with locked cargo tests and fixture ingest/parity; verify fresh producer output and clean-versus-incremental equality. See [AttoIndex source and status](https://github.com/atto-lang/atto-index.rs) and [release acceptance criteria](https://github.com/atto-lang/atto-index.rs/blob/main/docs/ACCEPTANCE.md). The [historical baseline revision](https://github.com/atto-lang/atto-index.rs/tree/cc8f790) is identified in the source README.

**Evidence boundary:** Historical host receipts do not certify current compiler integration, guest execution or release readiness.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
