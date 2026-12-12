---
layout: whitepaper
title: "Data-Oriented Programming: AoS, SoA and AoSoA"
permalink: /whitepapers/24-data-oriented-layouts.html
description: "Choose memory layout for access patterns. Array of structures favors whole-record operations; structure of arrays favors field-wise scans; tiled hybrids trade between them."
---

# Data-Oriented Programming: AoS, SoA and AoSoA

**Technical Papers · Paper 24 · Version 0.2 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Choose memory layout for access patterns. Array of structures favors whole-record operations; structure of arrays favors field-wise scans; tiled hybrids trade between them.

## The AttoLang direction

Define logical field semantics independently of physical layout; preserve alignment, initialization, owner lifetime and checked index arithmetic across layout changes.

<figure class="wp-figure">
  <img src="/whitepapers/assets/24-data-oriented-layouts.svg" alt="Choosing a data layout: AoS: records together; SoA: fields together; AoSoA: tiled fields. Whole-record access; Dense scans and vector lanes." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/24-data-oriented-layouts.svg" aria-label="Open full-size SVG diagram for paper 24">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Scope and worked example

Consider a particle system with position, velocity, mass and ID. A simulation step touches positions and velocities, but a lookup by ID retrieves an entire particle. These operations favor different layouts. A tile of sixteen particles is an illustrative option, not a universal optimum; the correct width depends on the target and measured workload.

## Access pattern

AoS groups the fields of a record; SoA groups one field across many records.

- **Design obligation:** Choose the layout for the dominant operation and retain a semantic row identity.
- **Failure mode:** Reading only one field can fetch unrelated bytes from AoS; reading all fields from SoA can require multiple streams.
- **Proposed evaluation:** Compare whole-record lookup and single-field scan with identical data.


## Tiled storage

AoSoA groups fixed-size tiles of records into field arrays.

- **Design obligation:** Choose tile width using target vector width and cache behavior; mask unused lanes.
- **Failure mode:** A final partial tile can accidentally expose nonexistent records.
- **Proposed evaluation:** Test every remainder size from zero through tile width minus one.


## Parallel arrays

A SoA row exists only when every participating field has its corresponding element.

- **Design obligation:** Append or remove all fields coherently; validate length and index correspondence.
- **Failure mode:** Allocation failure midway through append may corrupt correspondence.
- **Proposed evaluation:** Inject allocation failure at every field append and verify prior state.


## Stable identifiers

Compacting dense storage changes physical row indices.

- **Design obligation:** Maintain a stable logical key or explicitly invalidate physical indices.
- **Failure mode:** A cached index can silently refer to a different entity after removal.
- **Proposed evaluation:** Delete and compact rows while checking identity-based lookups.


## Borrowed views

Field and row views may alias the same storage.

- **Design obligation:** Require compatible borrows and prohibit resize while invalidating views remain live.
- **Failure mode:** A field view can survive relocation of the backing array.
- **Proposed evaluation:** Check stale views and overlapping mutable access as negative fixtures.


## Alignment

Vector loads may require or benefit from alignment on some targets.

- **Design obligation:** Use target-aware offsets and legal unaligned operations; never assume a universal cache line.
- **Failure mode:** Packed structures may cause misaligned accesses or extra instructions.
- **Proposed evaluation:** Inspect ABI layout and run aligned and misaligned test cases.


## Vectorization

Unit-stride fields can expose vectorization opportunities.

- **Design obligation:** Retain scalar tail handling and preserve numeric semantics including overflow and rounding.
- **Failure mode:** An aggressive reassociation may change floating-point results.
- **Proposed evaluation:** Compare vector and scalar outputs under the declared numeric mode.


## Partitioned work

An actor may own a range or tile of a collection.

- **Design obligation:** Disjoint mutable partitions must not overlap; combine reductions using a specified order.
- **Failure mode:** A miscomputed partition end can introduce a race or skipped record.
- **Proposed evaluation:** Exercise uneven partitions and compare with a serial reference.


## External representations

In-memory field placement is not a portable serialization format.

- **Design obligation:** Use versioned semantic encoding with checked offsets and lengths.
- **Failure mode:** Blindly serializing padding or pointers leaks data or produces invalid values.
- **Proposed evaluation:** Round-trip across target representations and reject malformed offsets.


## Sparse updates

Dense scans are not always the dominant workload.

- **Design obligation:** Compare tombstones, indexed rows and compaction for high-churn data.
- **Failure mode:** Tombstones can accumulate and make every scan expensive.
- **Proposed evaluation:** Measure scan cost and reclamation cost as deletion rate increases.


## Cost model

Layout conversion, allocation, alignment and fragmentation consume resources.

- **Design obligation:** Count useful bytes and total bytes moved; include conversion in end-to-end timing.
- **Failure mode:** A faster inner loop can lose overall after expensive conversion.
- **Proposed evaluation:** Sweep collection sizes and operation mixes including conversion.


## Verification

Layout lowering must preserve the language's ownership and field-access contract.

- **Design obligation:** Require positive and negative guest fixtures for each declared backend.
- **Failure mode:** A host-only vector benchmark does not demonstrate AttoLang lowering.
- **Proposed evaluation:** Compare scalar oracle, memory checks and target-specific ABI receipts.

## Research acceptance boundary

The experiments above are proposed rather than executed results. A report must identify workload, target, toolchain, source revision, expected observable outcomes and actual execution receipts. A successful experiment on one backend does not establish parity.

## What would establish the claim?

Compare scan and random access, vectorization, memory footprint and identical logical results.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
