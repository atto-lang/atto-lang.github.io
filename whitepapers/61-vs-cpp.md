---
layout: whitepaper
title: "AttoLang and C++: Performance and Static Safety"
permalink: /whitepapers/61-vs-cpp.html
description: "C++ provides mature native control, deterministic destruction and extensive libraries. Atto's goal is to make more ownership and concurrency restrictions explicit."
---

# AttoLang and C++: Performance and Static Safety

**Technical Papers · Paper 61 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

C++ provides mature native control, deterministic destruction and extensive libraries. Atto's goal is to make more ownership and concurrency restrictions explicit.

## The AttoLang direction

Compare RAII, borrowing, aliasing, unsafe operations, optimization and interoperability. Native performance depends on concrete generated code and workload.

<figure class="wp-figure">
  <img src="/whitepapers/assets/61-vs-cpp.svg" alt="Systems performance and ownership contracts: C++ RAII and explicit resource management; AttoLang static ownership and actors; Shared native workload. Smart pointers and value semantics; Move, borrow and actor state boundaries." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/61-vs-cpp.svg" aria-label="Open full-size SVG diagram for paper 61">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Compare a pipeline that constructs a resource-owning buffer, moves it into a work queue and releases it after processing. Use an idiomatic modern C++ implementation with appropriate RAII and smart pointers, alongside the proposed AttoLang equivalent. Compare correct programs before examining deliberate misuse cases.

## Resource management

C++ RAII ties resource lifetime to object lifetime and scope through constructors and destructors.

- **Design or comparison obligation:** Compare automatic cleanup and the obligations of transferred resources.
- **Failure mode:** Manual new and delete are chosen as a straw-man baseline.
- **Proposed evaluation:** Use appropriate RAII types and verify release paths.


## Move semantics

C++ move operations have type-specific post-move contracts.

- **Design or comparison obligation:** Compare valid moved-from behavior with AttoLang's actual move restrictions.
- **Failure mode:** A valid moved-from C++ operation is called a use-after-free.
- **Proposed evaluation:** Test post-move operations according to each contract.


## Borrowing

References, views and pointers in C++ express access with varied lifetime obligations.

- **Design or comparison obligation:** Identify which invalid lifetimes are diagnosed and which require review or tooling.
- **Failure mode:** All C++ reference use is described as unsafe without qualification.
- **Proposed evaluation:** Test valid and invalid view lifetimes using appropriate diagnostics.


## Smart pointers

Unique and shared ownership types encode useful resource policies.

- **Design or comparison obligation:** Match unique transfer or reference-counted sharing when comparing costs.
- **Failure mode:** Shared pointer overhead is compared with unique ownership despite different semantics.
- **Proposed evaluation:** Measure equivalent ownership patterns separately.


## Data layout

C++ provides substantial control over object layout and allocation.

- **Design or comparison obligation:** Compare equal representation, alignment and cache access patterns.
- **Failure mode:** An optimized layout is compared with a deliberately inefficient one.
- **Proposed evaluation:** Inspect sizes, strides and access traces.


## Concurrency

C++ supports synchronization primitives and library-based concurrent designs.

- **Design or comparison obligation:** Choose a named actor or queue implementation when comparing actors.
- **Failure mode:** An unsynchronized queue is used as the baseline.
- **Proposed evaluation:** Verify equivalent ordering and thread-safety properties.


## Undefined behavior

C++ has language rules whose violation can cause undefined behavior.

- **Design or comparison obligation:** Separate valid programs, diagnosed violations and sanitizer findings.
- **Failure mode:** A successful run is treated as proof that a program has no undefined behavior.
- **Proposed evaluation:** Run deliberate boundary cases under documented tooling.


## Error semantics

Exceptions and explicit error-return styles both occur in C++ applications.

- **Design or comparison obligation:** Match failure propagation and cleanup contract across systems.
- **Failure mode:** One implementation omits failure paths.
- **Proposed evaluation:** Inject equivalent errors during initialization and processing.


## Compilation

Templates, optimization and link-time configuration affect build and code size.

- **Design or comparison obligation:** Pin compiler, standard version and flags.
- **Failure mode:** Different optimization levels determine the outcome.
- **Proposed evaluation:** Record debug and optimized builds separately.


## Foreign integration

C and C++ ABI compatibility and native library support matter in systems work.

- **Design or comparison obligation:** Document ABI and lifetime constraints on both sides.
- **Failure mode:** A native target is assumed to support every foreign interface.
- **Proposed evaluation:** Compile and execute a minimal interoperability fixture.


## Ecosystem

C++ has extensive existing libraries and toolchains for native software.

- **Design or comparison obligation:** Include migration and integration cost as an independent dimension.
- **Failure mode:** A toy microbenchmark is treated as a replacement decision.
- **Proposed evaluation:** Evaluate a representative existing component.


## Evidence

Static restrictions, runtime cost and practical engineering effort require distinct evidence.

- **Design or comparison obligation:** Publish safe source, flags, hardware and executed checks.
- **Failure mode:** A performance result establishes memory safety or portability.
- **Proposed evaluation:** Report correctness, diagnostics and performance independently.

## Compare safety contracts without removing native control

C++ offers mature native abstractions, deterministic destruction mechanisms and broad interoperability. The Atto research question is which additional lifetime, aliasing and actor protocol restrictions can be checked mechanically while preserving suitable low-level control. An equivalent experiment should use well-engineered C++ with appropriate RAII and ownership abstractions, not raw-pointer code chosen to create an artificial disadvantage.

Consider a native resource wrapper moved into an asynchronous work queue. A successful move must transfer the disposal obligation; rejection must follow the API's documented disposition. A reference captured by an external callback cannot outlive its backing resource. A destructor can request cancellation without establishing that the external operation has stopped. Both implementations require a correct lifetime contract at this boundary.

| Comparative obligation | Candidate test |
|---|---|
| Resource acquisition and failure | Partial initialization and cleanup |
| Move and borrow validity | Use after transfer and incompatible aliases |
| Async callback lifetime | Cancellation followed by delayed completion |
| Numeric behavior | Checked boundary and conversion outcomes |
| Native interoperability | Calling convention, alignment and deallocation |

Use compile-time negative fixtures where a language contract requires static rejection, and sanitizer or race-tool fixtures for dynamically checked boundaries where applicable. Dynamic tools do not prove absence of all invalid behavior, and a restricted static checker does not automatically qualify foreign code. Run an equivalent data-oriented kernel with the same memory layout freedoms, compiler optimization settings and error semantics. Report actual instructions or allocation effects only from executed measurements.

See [Paper 27](27-flattened-value-types.html), [Paper 34](34-safe-arithmetic.html) and [Paper 46](46-polyglot-proxy-actors.html).

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [C++ Core Guidelines](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines)

## What would establish the claim?

Run equivalent workloads with sanitizers and document accepted or rejected unsafe patterns.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
