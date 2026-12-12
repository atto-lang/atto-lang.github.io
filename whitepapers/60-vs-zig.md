---
layout: whitepaper
title: "AttoLang and Zig: Explicit Allocation and Low-Level Control"
permalink: /whitepapers/60-vs-zig.html
description: "Zig exposes allocator choice and low-level control. Atto aims to integrate explicit memory ownership with actor lifecycles and higher-level static contracts."
---

# AttoLang and Zig: Explicit Allocation and Low-Level Control

**Technical Papers · Paper 60 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Zig exposes allocator choice and low-level control. Atto aims to integrate explicit memory ownership with actor lifecycles and higher-level static contracts.

## The AttoLang direction

Compare allocation APIs, error handling, ABI, build tooling and abstraction costs. Do not assume allocator policies translate directly between languages.

<figure class="wp-figure">
  <img src="/whitepapers/assets/60-vs-zig.svg" alt="Explicit allocation and systems control: Zig allocator-oriented design; AttoLang actor-owned allocation design; Shared resource budget. Explicit allocator and error paths; Ownership, transfer and reclamation." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/60-vs-zig.svg" aria-label="Open full-size SVG diagram for paper 60">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Implement a parser with a caller-supplied budget, temporary allocations and a returned result that outlives temporary storage. Compare idiomatic Zig allocation and cleanup with the documented AttoLang design. Use the same failure injection points and verify the same resource-lifetime outcomes.

## Allocator interfaces

Zig exposes allocator selection in many APIs and libraries.

- **Design or comparison obligation:** Compare the allocator chosen by each component and its lifetime contract.
- **Failure mode:** A hidden default allocator invalidates the memory-budget comparison.
- **Proposed evaluation:** Record all allocation and deallocation paths.


## Arena usage

Arena allocation is useful for work with a common reclamation boundary.

- **Design or comparison obligation:** Require equivalent cleanup and result lifetime in both programs.
- **Failure mode:** Returned data refers to a reclaimed arena.
- **Proposed evaluation:** Test temporary reset while the result remains valid.


## Error handling

Zig error unions and explicit error handling support recoverable failure paths.

- **Design or comparison obligation:** Map both implementations to the same application-level outcome.
- **Failure mode:** Allocation failure is ignored in one implementation.
- **Proposed evaluation:** Inject allocation failure at each step.


## Cleanup

Zig provides defer and errdefer for scope-based cleanup.

- **Design or comparison obligation:** Compare cleanup obligations on success, failure and cancellation.
- **Failure mode:** A resource is freed twice when ownership moves before failure.
- **Proposed evaluation:** Track allocation and handle identities through all exit paths.


## Ownership discipline

Explicit allocation does not alone guarantee a complete static aliasing model.

- **Design or comparison obligation:** Compare the actual compiler checks and programmer obligations without conflating them.
- **Failure mode:** An allocation API is equated with a borrow checker.
- **Proposed evaluation:** Compile and review equivalent misuse examples.


## Compile-time computation

Zig supports substantial compile-time computation.

- **Design or comparison obligation:** Separate code generation and compile-time specialization from runtime work.
- **Failure mode:** Compile-time work is omitted from a build-time comparison.
- **Proposed evaluation:** Record build time and emitted artifact behavior.


## Layout

Both low-level systems designs can make layout choices important.

- **Design or comparison obligation:** Use equivalent element sizes, alignment and representation.
- **Failure mode:** One representation does less work because it changes the data contract.
- **Proposed evaluation:** Validate layout and semantic equivalence.


## Foreign ABI

Zig's C interoperability provides a useful systems integration baseline.

- **Design or comparison obligation:** Compare the exact foreign ABI, ownership boundary and callback lifetime.
- **Failure mode:** Raw pointers are assumed to transfer ownership automatically.
- **Proposed evaluation:** Test a small foreign function and release path.


## Concurrency

Threading, task APIs and actors need separate semantic comparison.

- **Design or comparison obligation:** Name the actual libraries and versions used by the Zig program.
- **Failure mode:** A hypothetical Zig scheduler is treated as an existing equivalent.
- **Proposed evaluation:** Execute the selected concurrency implementation.


## Failure budget

Bounded systems need predictable behavior at resource exhaustion.

- **Design or comparison obligation:** Define whether requests fail, wait or shed work at each limit.
- **Failure mode:** A fallback allocation bypasses the configured budget.
- **Proposed evaluation:** Run a workload with a deliberately small budget.


## Build and deployment

Toolchain and target support influence integration and delivery.

- **Design or comparison obligation:** Pin Zig version and Atto compiler revision and test the same platform.
- **Failure mode:** Documentation for a development version is treated as a stable release contract.
- **Proposed evaluation:** Use version-specific compiler checks and receipts.


## Evidence

Low-level control and higher-level ownership guarantees are different evaluation dimensions.

- **Design or comparison obligation:** Report performance, safety obligations and engineering effort separately.
- **Failure mode:** One favorable allocator benchmark establishes a universal language ranking.
- **Proposed evaluation:** Publish workload, flags, budget and actual outcomes.

## Allocation failure and compile-time resource contracts

Zig's explicit allocator-oriented approach offers a useful reference for controlling systems resources. Atto's proposed actor-owned memory adds authority and lifecycle constraints that need qualification independently of allocator choice. Both approaches can be evaluated using a fixed budget and an explicit error/cleanup contract.

Consider constructing a collection of 100 owned records under a deliberately limited allocator. Allocation may fail while creating record 61. A correct partial-initialization protocol settles the first 60 records, retains or releases backing storage according to the operation's contract, and reports the expected error. If the operation updates an existing collection, it must preserve the promised logical state on failure. Simply returning an error does not establish cleanup.

Compare explicit allocation, arena allocation and local-pool implementations where legal. Record which allocations are guest payload, allocator capacity and external resources. A bulk arena reset is not valid while a transferred object or callback still needs the region. Evaluate generated artifact size and target ABI separately from memory management.

Compile-time programming offers another comparison axis. Use equivalent finite specialization or generation tasks, pin exact compiler versions and define authorized inputs and resource limits. Include an invalid generated program and an expansion that exceeds its declared budget. A successful compile-time evaluation does not justify bypassing normal semantic checks.

Run boundary allocation, partial initialization, cleanup and cross-domain transfer fixtures before timing. Use idiomatic Zig implementations and actual compiled Atto guests; avoid ranking allocator policies on incomparable workloads. See [Paper 13](13-compile-time-programming.html) and [Paper 52](52-custom-heap-allocations.html).

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Zig language reference (development documentation; pin a version for tests)](https://ziglang.org/documentation/master/)

## What would establish the claim?

Compare memory budgets, error cases and generated artifacts under equivalent constraints.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
