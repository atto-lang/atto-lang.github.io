---
layout: whitepaper
title: "Incremental Compilation and Intelligent Build Systems"
permalink: /whitepapers/48-incremental-compilation.html
description: "Recompiling everything wastes work; reusing stale semantic state is worse."
---

# Incremental Compilation and Intelligent Build Systems

**Technical Papers · Paper 48 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Recompiling everything wastes work; reusing stale semantic state is worse.

## The AttoLang direction

Fingerprint source, configuration, interfaces and analysis dependencies; invalidate reverse dependents and reanalyze to a fixed point. Keep cache keys versioned and publish updates atomically.

<figure class="wp-figure">
  <img src="/whitepapers/assets/48-incremental-compilation.svg" alt="Dependency-aware compilation and reproducible caching: Source and configuration; Dependency graph / cache; Validated build artifacts. Invalidate semantic changes; Compare clean and incremental results." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/48-incremental-compilation.svg" aria-label="Open full-size SVG diagram for paper 48">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A module changes the default type argument of a public generic declaration. Its callers may require recompilation even though their source files are unchanged. An incremental compiler must detect semantic dependencies rather than relying only on timestamps. The resulting artifacts and diagnostics should match a clean build under the same documented inputs.

## Build graph

Compilation consists of stages and dependencies with different invalidation scopes.

- **Design obligation:** Represent source, imports, compiler configuration and relevant generated artifacts.
- **Failure mode:** A missing edge may reuse a stale result.
- **Proposed evaluation:** Modify each input category and inspect affected stages.


## Content identity

Timestamps alone do not uniquely identify inputs.

- **Design obligation:** Use content identity and relevant semantic configuration in cache keys.
- **Failure mode:** A changed file with preserved timestamp may evade invalidation.
- **Proposed evaluation:** Change bytes while retaining timestamps in a fixture.


## Module interfaces

Public semantic changes can affect downstream modules without textual changes there.

- **Design obligation:** Track exported interface and dependency identity separately from implementation details.
- **Failure mode:** Changing a generic default may leave downstream specialization stale.
- **Proposed evaluation:** Change a public default and compare clean builds.


## Type checking

Semantic facts depend on declarations and resolved imports.

- **Design obligation:** Invalidate dependent queries when their inputs change.
- **Failure mode:** A cached type may survive a changed declaration.
- **Proposed evaluation:** Change type constraints and verify refreshed diagnostics.


## Code generation

Backend artifacts depend on target, optimization and toolchain settings.

- **Design obligation:** Include target features and compiler identity in cache keys.
- **Failure mode:** A binary built for one target may be reused incorrectly on another.
- **Proposed evaluation:** Vary target flags and inspect artifact selection.


## Compile-time evaluation

Generated outputs can depend on approved compile-time inputs.

- **Design obligation:** Track those dependencies and enforce deterministic input policy.
- **Failure mode:** An ambient environment change can produce inconsistent cached results.
- **Proposed evaluation:** Repeat builds with controlled environment differences.


## Parallelism

Independent build tasks may run concurrently.

- **Design obligation:** Publish results atomically and use dependency-aware scheduling.
- **Failure mode:** A reader may consume partially written cache data.
- **Proposed evaluation:** Interrupt writers and test concurrent cache reads.


## Remote caching

Shared cache artifacts cross trust and machine boundaries.

- **Design obligation:** Validate artifact identity, configuration and authorization before use.
- **Failure mode:** A stale or incompatible cache entry can contaminate a build.
- **Proposed evaluation:** Attempt to load incorrect target and digest entries in tests.


## Diagnostics

Incremental builds must preserve useful and correct diagnostics.

- **Design obligation:** Invalidate stale errors and retain source mapping.
- **Failure mode:** A fixed error may remain displayed or a new error may be hidden.
- **Proposed evaluation:** Edit invalid code into valid code and reverse the change.


## Reproducibility

Determinism depends on declared inputs and build contract.

- **Design obligation:** Compare semantic outputs and reproducible bytes where required.
- **Failure mode:** An undocumented timestamp may defeat byte reproducibility.
- **Proposed evaluation:** Run independent clean builds and explain permitted differences.


## Performance

Incremental compilation trades cache size and invalidation precision against latency.

- **Design obligation:** Measure clean build, no-change build, local edit and interface change separately.
- **Failure mode:** A fast no-change build says little about realistic edits.
- **Proposed evaluation:** Use a representative edit distribution and record memory and cache size.


## Evidence

A build cache needs correctness tests as well as timing results.

- **Design obligation:** Compare clean and incremental diagnostics, artifacts and executed guest behavior.
- **Failure mode:** A cache hit rate does not demonstrate correctness.
- **Proposed evaluation:** Publish input revisions, toolchains and independent result comparisons.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Compare incremental results with clean builds after edits, deletions, cycles and configuration changes.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
