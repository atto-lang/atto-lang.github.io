---
layout: whitepaper
title: "Semantic Code Indexing and AI-Native Compiler Infrastructure"
permalink: /whitepapers/45-semantic-indexing.html
description: "Text search finds spellings; a semantic index can track resolved symbols, value flow and effects across renames."
---

# Semantic Code Indexing and AI-Native Compiler Infrastructure

**Technical Papers · Paper 45 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Text search finds spellings; a semantic index can track resolved symbols, value flow and effects across renames.

## The AttoLang direction

Emit versioned facts from the compiler, retain certainty and coverage metadata, and invalidate dependencies when inputs change. An index is a complement to source inspection and tests.

<figure class="wp-figure">
  <img src="/whitepapers/assets/45-semantic-indexing.svg" alt="Semantic index and compiler-backed tooling: Source and dependency graph; Resolved semantic facts; Queries with revision identity. Stable definitions and references; Invalidate changed dependencies." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/45-semantic-indexing.svg" aria-label="Open full-size SVG diagram for paper 45">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A developer renames a function used by several modules. A text search finds spelling matches, but a semantic index distinguishes references bound to that function from unrelated symbols with the same spelling. The index must identify its source revision and resolution completeness. If a dependency changes, affected entries must be invalidated or marked stale before a refactoring tool relies on them.

## Lexical versus semantic

Text matches and resolved symbol references answer different questions.

- **Design obligation:** Index declaration identity, scope, reference kind and source range where resolution succeeds.
- **Failure mode:** Identical names in distinct scopes may be conflated.
- **Proposed evaluation:** Use shadowed and overloaded names in fixtures.


## Symbol identity

Stable identity must survive unrelated edits without conflating distinct definitions.

- **Design obligation:** Specify the identity scheme and its limits across renames and revisions.
- **Failure mode:** Line-number-only identities can change on harmless edits.
- **Proposed evaluation:** Insert lines and compare identities and references.


## Types

Resolved types add context to definitions, calls and expressions.

- **Design obligation:** Represent type parameters and unresolved or erroneous expressions explicitly.
- **Failure mode:** A guessed type may be presented as compiler fact.
- **Proposed evaluation:** Index both valid and invalid generic examples.


## Ownership facts

An index may expose compiler-derived move or borrow information where available.

- **Design obligation:** Separate verified semantic facts from heuristic annotations.
- **Failure mode:** A stale ownership result may misguide a refactoring.
- **Proposed evaluation:** Change a move path and compare updated facts.


## Dependency graph

Modules and packages have semantic dependencies beyond file names.

- **Design obligation:** Record resolved imports and relevant compiler configuration.
- **Failure mode:** A transitive dependency change may leave cached facts stale.
- **Proposed evaluation:** Modify an imported declaration and inspect invalidation.


## Incremental updates

An index should update affected regions while preserving unaffected information.

- **Design obligation:** Use revisioned snapshots and dependency-aware invalidation.
- **Failure mode:** Partial updates may combine facts from incompatible revisions.
- **Proposed evaluation:** Compare incremental and clean index results.


## Error recovery

Editors often contain incomplete or invalid source.

- **Design obligation:** Represent parse and resolution uncertainty instead of inventing missing definitions.
- **Failure mode:** A tool may rename an unresolved token as if it were bound.
- **Proposed evaluation:** Index incomplete expressions and inspect uncertainty.


## Queries

Tools need definitions, references, call relationships and possibly type or effect facts.

- **Design obligation:** Specify query result shape, ordering and completeness status.
- **Failure mode:** A partial result may be mistaken for all usages.
- **Proposed evaluation:** Check query results against independently enumerated fixtures.


## Refactoring

Safe refactoring needs semantic identity and collision checks.

- **Design obligation:** Validate candidate edits against the current source and compiler.
- **Failure mode:** A rename can capture a name in another scope.
- **Proposed evaluation:** Run rename collision and shadowing cases.


## Privacy

Source indexes may contain private code and paths.

- **Design obligation:** Scope storage, export and access to authorized repositories.
- **Failure mode:** A shared index may disclose symbols from a private dependency.
- **Proposed evaluation:** Test access isolation and approved export behavior.


## Performance

Indexing trades latency, memory and completeness.

- **Design obligation:** Measure cold indexing, incremental update and query latency separately.
- **Failure mode:** A fast query may hide expensive full rebuilds.
- **Proposed evaluation:** Benchmark small edits, broad changes and large dependency graphs.


## Evidence

An index is useful only within its resolved and tested scope.

- **Design obligation:** Record producer version, schema, input revision and query conformance.
- **Failure mode:** A source-level implementation does not prove released tooling works.
- **Proposed evaluation:** Run end-to-end query and refactoring tests with exact receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Compare incremental and clean builds, source-bound fact parity and context precision; incomplete producers must expose gaps.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
