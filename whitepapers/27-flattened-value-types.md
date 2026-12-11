---
layout: whitepaper
title: "Flattened Value Types and Zero-Copy Data Structures"
permalink: /whitepapers/27-flattened-value-types.html
description: "Indirection and boxing can make small values expensive. Flat storage can reduce allocations and pointer chasing."
---

# Flattened Value Types and Zero-Copy Data Structures

**Technical Papers · Paper 27 · Version 0.2 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Indirection and boxing can make small values expensive. Flat storage can reduce allocations and pointer chasing.

## The AttoLang direction

Define target-specific alignment, padding, layout and ABI; permit inline storage only where ownership and representation constraints hold. Zero-copy transfer requires compatible lifetimes and representations.

<figure class="wp-figure">
  <img src="/whitepapers/assets/27-flattened-value-types.svg" alt="Flattened products and portable transport: Nested fields; Inline or indirect representation; Validated owned buffer. Native layout is target-specific; Wire format is semantic." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/27-flattened-value-types.svg" aria-label="Open full-size SVG diagram for paper 27">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Scope and worked example

A telemetry record containing a timestamp, sensor ID and integer reading may be represented contiguously. A batch can move by transferring ownership of its buffer when the receiving domain permits it. Adding a variable-length label changes the layout problem: it needs a separate allocation, offset or validated representation. A native pointer is not a portable wire value.

## Value semantics

A value's meaning does not require one physical layout.

- **Design obligation:** Choose representation without changing field access, equality or observable effects.
- **Failure mode:** Changing storage can change observable identity or destruction behavior.
- **Proposed evaluation:** Compare legal representations against a semantic reference.


## Alignment and padding

Native offsets depend on target alignment and field sizes.

- **Design obligation:** Calculate offsets with checked arithmetic and avoid exposing padding.
- **Failure mode:** Uninitialized padding can leak unrelated bytes.
- **Proposed evaluation:** Test layouts and serialization independently.


## Tagged sums

A sum representation contains a discriminant and active payload.

- **Design obligation:** Interpret only the active variant and validate external tags.
- **Failure mode:** An invalid tag may expose a nonexistent field.
- **Proposed evaluation:** Generate every variant plus invalid discriminants.


## Recursive values

Inline recursion cannot have infinite representation size.

- **Design obligation:** Introduce legal indirection for recursive or dynamic portions.
- **Failure mode:** Blind flattening can produce impossible size calculations.
- **Proposed evaluation:** Compile recursive examples and test bounded representation.


## Nested ownership

A product can contain multiple resources with different lifetimes.

- **Design obligation:** A move transfers its owned fields and preserves borrowed-field restrictions.
- **Failure mode:** A partial move can leave an invalid destructor path.
- **Proposed evaluation:** Test field moves, partial initialization and cleanup.


## Views

A typed buffer view depends on range, alignment and lifetime.

- **Design obligation:** Check bounds and keep the backing buffer valid until all views expire.
- **Failure mode:** Resizing or freeing storage can invalidate a live view.
- **Proposed evaluation:** Exercise resize and release with outstanding borrows.


## Zero-copy conditions

Moving a buffer handle is distinct from moving bytes or eliminating validation.

- **Design obligation:** Require compatible storage domains, lifetime and mutation authority.
- **Failure mode:** A receiving actor may access freed or concurrently mutated data.
- **Proposed evaluation:** Test sender termination after transfer and reject conflicting aliases.


## Foreign ABI

Source-level type equality does not establish ABI equality.

- **Design obligation:** Validate calling convention, field layout, alignment and representation.
- **Failure mode:** Foreign code may interpret an offset incorrectly.
- **Proposed evaluation:** Use target-specific ABI fixtures with known values.


## Wire representation

A stable encoding describes semantic values rather than compiler padding.

- **Design obligation:** Version schemas and validate byte order, lengths and offsets.
- **Failure mode:** Process pointers and unchecked lengths are not portable.
- **Proposed evaluation:** Round-trip across targets and reject invalid encodings.


## Variable-length fields

A dynamic payload may require offsets or separately owned allocations.

- **Design obligation:** Validate every offset and total byte count before constructing a view.
- **Failure mode:** Integer overflow may bypass a naive bounds check.
- **Proposed evaluation:** Exercise maximum lengths and malformed offsets.


## Trade-offs

Inlining can increase copy cost, frame size and alignment overhead.

- **Design obligation:** Measure allocation count, bytes moved and cache behavior.
- **Failure mode:** Flattening a large rarely read value may reduce performance.
- **Proposed evaluation:** Compare small products, large products and shared immutable values.


## Evidence

A layout optimization needs semantic and target-level verification.

- **Design obligation:** Test every active variant, invalid input and ownership path on each backend.
- **Failure mode:** A byte-identical host example is not proof of cross-backend support.
- **Proposed evaluation:** Preserve guest results and ABI receipts for exact revisions.

## Research acceptance boundary

The experiments above are proposed rather than executed results. A report must identify workload, target, toolchain, source revision, expected observable outcomes and actual execution receipts. A successful experiment on one backend does not establish parity.

## What would establish the claim?

Check size, alignment, aliasing, moves and native loads/stores across qualified targets.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
