---
layout: whitepaper
title: "The AttoLang Standard Library"
permalink: /whitepapers/12-standard-library.html
description: "Portable contracts should precede platform adapters. A canonical library can expose collections, I/O, time and synchronization with explicit effects, ownership and typed failures."
---

# The AttoLang Standard Library

**Technical Papers · Paper 12 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Portable contracts should precede platform adapters. A canonical library can expose collections, I/O, time and synchronization with explicit effects, ownership and typed failures.

## The AttoLang direction

Separate pure algorithms from host capabilities; require bounded resource semantics and identical observable results on supporting targets.

<figure class="wp-figure">
  <img src="/whitepapers/assets/12-standard-library.svg" alt="Portable library contracts and target capabilities: Portable core APIs; Explicit capability interfaces; Target adapters. Common semantics; Per-backend availability." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/12-standard-library.svg" aria-label="Open full-size SVG diagram for paper 12">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A portable application parses a configuration value, transforms a collection and sends the result to an actor. These operations should use documented portable core contracts. Reading a file, creating a socket or accessing browser storage instead depends on target capabilities. The proposed library should make the difference visible in types, error contracts and capability requirements.

## Core scope

A standard library establishes reusable contracts, not identical implementation machinery.

- **Design obligation:** Separate portable data types and algorithms from platform-specific adapters.
- **Failure mode:** A familiar API name may conceal different target semantics.
- **Proposed evaluation:** Run the same value-level fixtures on each backend.


## Collections

Arrays, lists, maps and sets have different ordering, mutability and performance properties.

- **Design obligation:** Specify indexing, equality, key semantics, iteration and ownership for each type.
- **Failure mode:** A map iteration order may be accidentally treated as guaranteed.
- **Proposed evaluation:** Test empty collections, duplicates, boundary indices and ordering.


## Option and result

Absence and recoverable failure should have explicit representations.

- **Design obligation:** Document constructors, transformations and error propagation with their exact contracts.
- **Failure mode:** Implicit null or exception conversions can erase meaningful outcomes.
- **Proposed evaluation:** Test mapping, chaining, early exit and invalid payload types.


## Text and bytes

Unicode text and arbitrary bytes are different domains.

- **Design obligation:** Specify encoding conversion, length units and invalid-input behavior.
- **Failure mode:** Treating bytes as characters can corrupt indexing or decoding.
- **Proposed evaluation:** Test multibyte sequences, invalid input and boundary lengths.


## Numeric operations

Arithmetic types need defined overflow, conversion and rounding behavior.

- **Design obligation:** Expose checked or other explicitly specified operations and avoid hidden widening assumptions.
- **Failure mode:** Different backends may inherit conflicting host overflow behavior.
- **Proposed evaluation:** Run boundary arithmetic and conversion fixtures independently.


## I/O contracts

File, console and network operations depend on platform facilities and permission policy.

- **Design obligation:** Distinguish synchronous and asynchronous APIs, cancellation and resource lifetime.
- **Failure mode:** A nominally asynchronous API can block a scheduler worker.
- **Proposed evaluation:** Exercise delayed I/O, cancellation, denial and cleanup.


## Time

Wall time, monotonic duration and timers have different meanings.

- **Design obligation:** Use monotonic clocks for elapsed time and specify timer behavior across suspension.
- **Failure mode:** Clock adjustments can produce invalid durations.
- **Proposed evaluation:** Inject wall-clock changes and compare monotonic timing.


## Concurrency

Channels, tasks and actors require precise admission and closure semantics.

- **Design obligation:** Specify ownership, bounded capacity, cancellation and terminal results.
- **Failure mode:** A library adapter may drop a rejected owned value.
- **Proposed evaluation:** Test send, close and cancellation interleavings.


## Capabilities

Platform-dependent services should require explicit authorization where applicable.

- **Design obligation:** Separate capability admission from service failure and document unsupported targets.
- **Failure mode:** An unavailable browser API could be mistaken for a successful no-op.
- **Proposed evaluation:** Run denied, unavailable and granted paths.


## Interoperability

Foreign libraries may impose different ABI and resource conventions.

- **Design obligation:** Use explicit adapters with validated types and ownership contracts.
- **Failure mode:** A host pointer or handle may outlive its valid domain.
- **Proposed evaluation:** Test invalid handles, lengths and callback lifetime.


## Versioning

Portable APIs need a compatibility and deprecation policy.

- **Design obligation:** Specify semantic changes, version constraints and migration guidance.
- **Failure mode:** A source-compatible change may alter ordering or error behavior.
- **Proposed evaluation:** Run historical fixtures against new library revisions.


## Conformance

A standard-library name is not evidence that every operation exists on every compiler.

- **Design obligation:** Maintain a per-target matrix with compile, guest-execution and negative-case receipts.
- **Failure mode:** Host-only tests may be incorrectly counted as language support.
- **Proposed evaluation:** Publish exact revisions, toolchains and observable outputs.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Compare output, errors, resource cleanup and unsupported-operation diagnostics across targets.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 01](01-language-design.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
