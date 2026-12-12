---
layout: whitepaper
title: "Formal Verification of Ownership and Borrowing"
permalink: /whitepapers/31-ownership-verification.html
description: "Memory safety requires rules that survive control-flow joins, loops, suspension and transfer, not just straightforward examples."
---

# Formal Verification of Ownership and Borrowing

**Technical Papers · Paper 31 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Memory safety requires rules that survive control-flow joins, loops, suspension and transfer, not just straightforward examples.

## The AttoLang direction

Track owner identity, generation, borrow exclusivity and outlives constraints; reject uncertain cases or use a documented safe representation.

<figure class="wp-figure">
  <img src="/whitepapers/assets/31-ownership-verification.svg" alt="Ownership transitions and proof obligations: Typed source and places; Ownership dataflow; Validated lifetime and transfer. Reject invalid aliases; Check lowering preserves rights." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/31-ownership-verification.svg" aria-label="Open full-size SVG diagram for paper 31">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Suppose a local buffer is moved into an actor mailbox. The sender must not subsequently read or destroy that buffer as owner. A rejected send needs a defined ownership outcome rather than silently losing the buffer. A borrow created before transfer must not remain usable if the transfer invalidates its rights. This example requires both static and runtime obligations.

## State vocabulary

Values and places can have initialization, ownership and borrow state.

- **Design obligation:** Define the abstract states and legal transitions precisely.
- **Failure mode:** An ambiguous moved state can permit later use or double destruction.
- **Proposed evaluation:** Check transition examples and compile-fail cases.


## Move semantics

A move transfers ownership and may invalidate the source place.

- **Design obligation:** Specify partial moves and reinitialization behavior.
- **Failure mode:** A field move may leave an enclosing destructor reading moved storage.
- **Proposed evaluation:** Test whole and partial moves through cleanup.


## Shared borrows

Multiple read-only borrows may coexist under the applicable contract.

- **Design obligation:** Prevent mutation or destruction that invalidates active read borrows.
- **Failure mode:** A mutable alias can violate the assumptions of a read borrow.
- **Proposed evaluation:** Test overlapping shared reads with forbidden writes.


## Mutable borrows

Exclusive mutation requires disjointness or another defined synchronization rule.

- **Design obligation:** Track borrowed places and access conflicts.
- **Failure mode:** Two aliases can write the same state concurrently.
- **Proposed evaluation:** Generate overlapping and disjoint place examples.


## Lifetime inference

A borrow must remain within the lifetime of its referent.

- **Design obligation:** Propagate lifetime constraints across calls, joins and captures.
- **Failure mode:** A reference may escape via a returned closure.
- **Proposed evaluation:** Test closure escape and function-result lifetimes.


## Control-flow joins

Branches can move or borrow values differently.

- **Design obligation:** Merge abstract facts conservatively and require valid state on each possible path.
- **Failure mode:** One branch may use a value moved by another possible path.
- **Proposed evaluation:** Generate conditional moves and loop backedges.


## Suspension

An asynchronous continuation may retain references beyond a lexical turn.

- **Design obligation:** Respect frame lifetime, pinning and cancellation obligations.
- **Failure mode:** A resumed task can access expired storage.
- **Proposed evaluation:** Test suspension, cancellation and actor handover.


## Mailbox ownership

Admission and rejection determine who owns a sent value.

- **Design obligation:** Define linearization and cleanup on every send outcome.
- **Failure mode:** Send-close races can create missing or duplicate owners.
- **Proposed evaluation:** Model admission interleavings and instrument guest ownership.


## Foreign boundary

Native calls may retain pointers or modify storage outside static reasoning.

- **Design obligation:** Require explicit contracts, validated adapters and lifetime restrictions.
- **Failure mode:** A foreign callback can escape the borrow checker.
- **Proposed evaluation:** Test retained callbacks and invalid adapter inputs.


## Compiler lowering

Intermediate representations must preserve ownership and lifetime facts.

- **Design obligation:** Validate transformations that change storage, alias or cleanup structure.
- **Failure mode:** An optimization can reintroduce an alias rejected at source level.
- **Proposed evaluation:** Compare intermediate obligations and guest behavior.


## Formal model

A finite transition system can check ownership invariants under bounded executions.

- **Design obligation:** State bounds, abstraction, initial conditions and environment assumptions.
- **Failure mode:** A proof about the model may omit relevant runtime behavior.
- **Proposed evaluation:** Publish checked properties and reproducible counterexamples.


## Conformance

Static diagnostics and runtime ownership behavior need separate receipts.

- **Design obligation:** Require positive, negative and cleanup fixtures per backend.
- **Failure mode:** One successful compile cannot establish absence of lifetime faults.
- **Proposed evaluation:** Record exact source, toolchain, guest outcome and sanitizer coverage where available.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Exercise cyclic control flow, stale handles, overlapping writes and negative controls; prove only the modeled property.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
