---
layout: whitepaper
title: "Escape Analysis, Stack Allocation and Allocation Elimination"
permalink: /whitepapers/29-escape-analysis.html
description: "If a value cannot outlive its scope, allocating it on the heap may be unnecessary."
---

# Escape Analysis, Stack Allocation and Allocation Elimination

**Technical Papers · Paper 29 · Version 0.2 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

If a value cannot outlive its scope, allocating it on the heap may be unnecessary.

## The AttoLang direction

Track escape through returns, captures, calls, actor sends and suspension. Allocate on stack or in a region only with sound lifetime evidence; conservative fallback is valid.

<figure class="wp-figure">
  <img src="/whitepapers/assets/29-escape-analysis.svg" alt="Lifetime-aware allocation optimization: Source allocation; Escape and effect analysis; Safe representation decision. Proven local: optimize; Uncertain: retain original storage." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/29-escape-analysis.svg" aria-label="Open full-size SVG diagram for paper 29">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Scope and worked example

A function constructs a pair and immediately consumes both fields. Scalar replacement may retain only the fields when identity and destruction are not observable. Returning the pair, passing it to another actor, or capturing a field in an asynchronous callback changes its lifetime requirements. Allocation elimination must preserve initialization and cleanup effects.

## Escape boundaries

A value escapes when observable use extends beyond a selected lifetime or domain.

- **Design obligation:** Distinguish lexical scope, frame, suspended continuation and actor arena.
- **Failure mode:** A local variable can survive its apparent scope through capture.
- **Proposed evaluation:** Check examples that cross each relevant boundary.


## Returns

Returned values may outlive the original function frame.

- **Design obligation:** Use storage or transfer representation that remains valid for the caller.
- **Failure mode:** Returning a reference to expired stack storage is invalid.
- **Proposed evaluation:** Test returned owners and reject invalid borrowed returns.


## Known calls

Inlining and effect summaries can make argument lifetime more precise.

- **Design obligation:** Account for aliasing, callbacks, exceptional exits and retention.
- **Failure mode:** An incomplete summary may miss an escaping argument.
- **Proposed evaluation:** Compare calls with retaining and non-retaining implementations.


## Unknown calls

Indirect or foreign calls may retain supplied arguments.

- **Design obligation:** Conservatively retain safe storage unless a sound contract proves otherwise.
- **Failure mode:** Optimizing through an unknown callback may introduce use-after-free.
- **Proposed evaluation:** Use a test foreign function that retains an argument.


## Closures

Captured values may outlive the enclosing call.

- **Design obligation:** Track capture mode and closure lifetime; preserve ownership restrictions.
- **Failure mode:** A closure stored in a mailbox can refer to expired locals.
- **Proposed evaluation:** Execute escaping closures after the original frame ends.


## Suspension

A continuation may retain locals across await or task suspension.

- **Design obligation:** Place retained values in valid continuation storage and respect pinning.
- **Failure mode:** Reusing a stack slot before resume may corrupt the value.
- **Proposed evaluation:** Test suspended frames under scheduling and cancellation.


## Actor transfers

An accepted message transfers or copies payload rights according to its contract.

- **Design obligation:** Ensure representation survives until delivery or queue disposal.
- **Failure mode:** A receiver cannot safely read a sender's expired stack.
- **Proposed evaluation:** Test send acceptance, rejection and closure paths.


## Effects and cleanup

An allocation may be associated with observable initialization and destruction.

- **Design obligation:** Preserve required ordering, exceptions and resource release.
- **Failure mode:** Eliminating storage may incorrectly eliminate an external handle close.
- **Proposed evaluation:** Compare effect logs with optimization enabled and disabled.


## Scalar replacement

A local product may be represented as independent field values.

- **Design obligation:** Prove required field accesses, identity and alias behavior remain valid.
- **Failure mode:** An address-taking operation can invalidate the transformation.
- **Proposed evaluation:** Test positive products and negative identity-observing cases.


## Stack growth

Moving heap objects to a frame can increase stack use.

- **Design obligation:** Consider frame size, recursion depth and target stack limits.
- **Failure mode:** A faster non-recursive benchmark can hide stack exhaustion.
- **Proposed evaluation:** Measure recursive and large-product workloads.


## Intermediate representation

Escape facts must survive control-flow joins and interprocedural analysis.

- **Design obligation:** Represent alias and lifetime constraints explicitly; invalidate stale summaries.
- **Failure mode:** A branch that escapes can be ignored by an unsound merge.
- **Proposed evaluation:** Test joins, loops and changed callee summaries.


## Translation validation

Every optimization requires semantic preservation, not just lower allocation count.

- **Design obligation:** Compare optimized and unoptimized guest outputs and effect traces.
- **Failure mode:** A host compiler optimization does not establish source-language ownership validity.
- **Proposed evaluation:** Retain exact target receipts and report rejected candidates.

## Research acceptance boundary

The experiments above are proposed rather than executed results. A report must identify workload, target, toolchain, source revision, expected observable outcomes and actual execution receipts. A successful experiment on one backend does not establish parity.

## What would establish the claim?

Compare optimized and reference semantics, including escaping closures and cancellation; measure allocation reduction.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
