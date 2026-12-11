---
layout: whitepaper
title: "Generics, Macros and Compile-Time Programming"
permalink: /whitepapers/13-compile-time-programming.html
description: "AOT does not mean giving up abstraction. Specialization and explicit macro expansion can produce static code without runtime compilation."
---

# Generics, Macros and Compile-Time Programming

**Technical Papers · Paper 13 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

AOT does not mean giving up abstraction. Specialization and explicit macro expansion can produce static code without runtime compilation.

## The AttoLang direction

Specify hygiene, expansion limits, stable diagnostics and deterministic specialization; reject unsupported dynamic operations rather than silently adding a JIT.

<figure class="wp-figure">
  <img src="/whitepapers/assets/13-compile-time-programming.svg" alt="Bounded compile-time computation: Parsed generic or expansion; Typed compile-time evaluation; Validated generated representation. Deterministic inputs and budgets; Normal type and ownership checking." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/13-compile-time-programming.svg" aria-label="Open full-size SVG diagram for paper 13">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Consider a generic fixed-size buffer whose element type and capacity are compile-time arguments. The compiler validates both before specializing a representation. A generated expression must still pass the ordinary type and ownership checker. A compile-time program that attempts unbounded recursion or unavailable I/O should fail with a diagnostic rather than silently extending compiler authority.

## Generic parameters

Generics abstract over types or other explicitly supported parameters.

- **Design obligation:** Validate kinds, constraints and argument arity before specialization.
- **Failure mode:** An invalid substitution can defer an error until backend lowering.
- **Proposed evaluation:** Test valid and invalid instantiations with source diagnostics.


## Defaults

Default generic arguments can depend on preceding arguments if specified.

- **Design obligation:** Resolve dependencies in a deterministic order and reject cycles.
- **Failure mode:** A default may refer to an unavailable or recursively defined parameter.
- **Proposed evaluation:** Test explicit overrides, dependencies and cyclic defaults.


## Monomorphization

Specializing generics may produce distinct machine-level instances.

- **Design obligation:** Define instance identity and cache keys from semantic arguments.
- **Failure mode:** Duplicate specialization may inflate code or produce inconsistent symbols.
- **Proposed evaluation:** Measure code size and verify equivalent instantiations are reused where legal.


## Compile-time evaluation

Some expressions may be evaluated before guest execution.

- **Design obligation:** Restrict inputs and effects according to a documented compile-time contract.
- **Failure mode:** Using host time or ambient environment can make builds non-reproducible.
- **Proposed evaluation:** Repeat builds with varied unrelated host state.


## Resource budgets

Compile-time computation consumes compiler time and memory.

- **Design obligation:** Bound recursion, steps, allocations and generated output with diagnostics.
- **Failure mode:** A small source can otherwise trigger excessive expansion.
- **Proposed evaluation:** Test limits and deterministic failure behavior.


## Macros

Syntactic generation is distinct from typed compile-time computation.

- **Design obligation:** Specify expansion order, accepted inputs and generated source mapping before claiming support.
- **Failure mode:** Unrestricted textual substitution may capture unintended names.
- **Proposed evaluation:** Use nested scopes and deliberate name collisions in tests.


## Hygiene

Generated bindings should have well-defined name-resolution behavior.

- **Design obligation:** Track generated identities or explicit capture where the macro contract allows it.
- **Failure mode:** An expansion may accidentally change the meaning of a user variable.
- **Proposed evaluation:** Check equivalent programs with renamed local identifiers.


## Diagnostics

Errors in generated code need useful source provenance.

- **Design obligation:** Maintain expansion traces and distinguish original and generated locations.
- **Failure mode:** A diagnostic can point only to inaccessible generated text.
- **Proposed evaluation:** Trigger type and ownership errors inside expansions.


## Ownership

Generated code must obey the same ownership rules as handwritten code.

- **Design obligation:** Run semantic checks after substitution and expansion.
- **Failure mode:** Compile-time generation must not bypass move or borrow restrictions.
- **Proposed evaluation:** Generate both valid transfers and invalid alias cases.


## Arithmetic

Constant folding must match the specified target-independent numeric contract.

- **Design obligation:** Use checked evaluation and defined conversions where required.
- **Failure mode:** Host integer overflow may disagree with guest behavior.
- **Proposed evaluation:** Compare compile-time and runtime boundary results.


## Caching

A reusable compile-time result depends on source, arguments and approved inputs.

- **Design obligation:** Include semantic dependency identity in cache keys and invalidate on changes.
- **Failure mode:** Stale cached expansion can conceal changed constraints.
- **Proposed evaluation:** Modify a transitive dependency and compare clean and incremental builds.


## Evidence

Generic, macro and evaluator support can differ by backend.

- **Design obligation:** Require source diagnostics and executed specialization fixtures separately.
- **Failure mode:** Parsing an expansion does not prove correct generated guest behavior.
- **Proposed evaluation:** Publish exact compiler receipts and unsupported cases.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test expansion reproducibility, type soundness, code size and compile-time budgets.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 05](05-portable-aot-and-backends.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
