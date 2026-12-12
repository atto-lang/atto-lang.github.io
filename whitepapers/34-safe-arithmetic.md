---
layout: whitepaper
title: "Provably Safe Arithmetic and Compiler Optimizations"
permalink: /whitepapers/34-safe-arithmetic.html
description: "Optimization must preserve overflow and error behavior, not only mathematical results."
---

# Provably Safe Arithmetic and Compiler Optimizations

**Technical Papers · Paper 34 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Optimization must preserve overflow and error behavior, not only mathematical results.

## The AttoLang direction

Use widened or checked reasoning for bounds and prove transformation equivalence under exact integer semantics. Reject unsafe rewrites when preconditions cannot be established.

<figure class="wp-figure">
  <img src="/whitepapers/assets/34-safe-arithmetic.svg" alt="Defined numeric semantics across lowering: Typed operation; Checked arithmetic contract; Backend result or error. Preserve boundary behavior; Validate optimizations against oracle." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/34-safe-arithmetic.svg" aria-label="Open full-size SVG diagram for paper 34">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A signed integer addition near its maximum representable value must follow the language's specified arithmetic contract. A compiler may lower a checked addition to a target instruction and an overflow test, but it cannot silently replace it with wrapping or undefined host behavior. Both success and failure outcomes need the same interpretation in optimized and unoptimized guest code.

## Integer domains

A fixed-width signed or unsigned type has a finite range.

- **Design obligation:** Specify representation-level range and conversion semantics at the language boundary.
- **Failure mode:** A host integer may widen or wrap differently from the guest type.
- **Proposed evaluation:** Test minimum, maximum, zero and adjacent values.


## Overflow behavior

Checked, wrapping and saturating operations are different contracts.

- **Design obligation:** Use the explicitly specified operation and preserve its result or error.
- **Failure mode:** An optimizer can incorrectly remove an overflow check.
- **Proposed evaluation:** Compare boundary outcomes in every supported mode.


## Addition and subtraction

Overflow depends on operand values and result range.

- **Design obligation:** Compute a valid result or defined failure without relying on undefined host behavior.
- **Failure mode:** Evaluating an overflowing native signed expression can invalidate a check.
- **Proposed evaluation:** Use boundary pairs and independent wide-precision oracle.


## Multiplication

Intermediate products may exceed destination width even when inputs are valid.

- **Design obligation:** Check representability using a sound lowering strategy.
- **Failure mode:** A truncated product may be mistaken for an in-range result.
- **Proposed evaluation:** Test extreme operands, zero and mixed signs.


## Division

Division by zero and certain signed boundary cases require explicit handling.

- **Design obligation:** Follow the specified division, remainder and error contract.
- **Failure mode:** A native trap or host exception may differ from guest behavior.
- **Proposed evaluation:** Test zero divisors and minimum-value boundary combinations.


## Shifts

Shift counts and signed shifts have target-sensitive behavior.

- **Design obligation:** Validate count range and define logical versus arithmetic shift semantics.
- **Failure mode:** A target may mask an out-of-range count silently.
- **Proposed evaluation:** Test negative, width-sized and boundary counts.


## Conversions

Narrowing, signedness changes and float-to-int conversion need defined outcomes.

- **Design obligation:** Distinguish checked conversion from any explicitly permitted truncation.
- **Failure mode:** A host cast can silently discard high bits.
- **Proposed evaluation:** Compare conversions just inside and outside each range.


## Constant evaluation

Compile-time arithmetic must agree with runtime semantics.

- **Design obligation:** Evaluate constants using the same contract and diagnostics.
- **Failure mode:** A folded expression may avoid the required runtime failure outcome.
- **Proposed evaluation:** Compare constant and nonconstant forms.


## Optimization

Range analysis may prove some checks unnecessary.

- **Design obligation:** Record sound preconditions and preserve checks where proof is absent.
- **Failure mode:** A proof based on one control-flow branch may be applied to all branches.
- **Proposed evaluation:** Test joins, loops and adversarial boundary inputs.


## Floating point

Rounding, NaNs, signed zero and reassociation affect results.

- **Design obligation:** Specify permitted numeric modes and transformation assumptions.
- **Failure mode:** Fast-math transformations may violate required reproducibility.
- **Proposed evaluation:** Compare special values and allowed rounding behavior.


## Formal validation

Bit-vector models can express many fixed-width arithmetic properties.

- **Design obligation:** Prove or exhaustively check bounded operation identities under explicit assumptions.
- **Failure mode:** A model with mathematical integers may omit machine overflow.
- **Proposed evaluation:** Check counterexamples and relate bit-vector results to lowering.


## Evidence

Arithmetic parity requires executing the same boundary cases on each backend.

- **Design obligation:** Record compiler flags, target, oracle and exact guest outcomes.
- **Failure mode:** Compiling a checked operation does not prove its failure path.
- **Proposed evaluation:** Publish positive, negative and optimized/unoptimized receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test signed minima, maxima, division edge cases and error order; use solver counterexamples to validate proof obligations.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
