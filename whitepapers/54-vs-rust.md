---
layout: whitepaper
title: "AttoLang and Rust: Ownership and Concurrency"
permalink: /whitepapers/54-vs-rust.html
description: "Rust makes ownership and borrowing central to native systems programming. Atto aims to combine explicit ownership with actor-level isolation and portable compilation."
---

# AttoLang and Rust: Ownership and Concurrency

**Technical Papers · Paper 54 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Rust makes ownership and borrowing central to native systems programming. Atto aims to combine explicit ownership with actor-level isolation and portable compilation.

## The AttoLang direction

Compare lifetime expressiveness, ownership transfer, unsafe escape hatches, library maturity and actor orchestration. Rust's ecosystem and native tooling are a strong baseline.

<figure class="wp-figure">
  <img src="/whitepapers/assets/54-vs-rust.svg" alt="Ownership and concurrency: two design routes: Rust ownership and borrowing; AttoLang actor ownership design; Shared workload and rejection cases. Send and Sync contracts; Message transfer and actor lifetimes." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/54-vs-rust.svg" aria-label="Open full-size SVG diagram for paper 54">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Compare a producer that hands a buffer to a worker, which transforms it and returns a result. Implement equivalent safe ownership transfer and cancellation semantics in each system. Then add an invalid use-after-transfer example and compare the actual compiler outcomes, rather than presuming that the two type systems reject precisely the same programs.

## Ownership baseline

Rust makes ownership, moves and borrowing central to its language model.

- **Design or comparison obligation:** Describe the exact ownership rule used by each implementation.
- **Failure mode:** A superficial syntax match is treated as a proof of equivalent rules.
- **Proposed evaluation:** Compile positive and negative move examples.


## Borrow lifetimes

Rust references are constrained by lifetime rules and borrowing checks.

- **Design or comparison obligation:** Compare local borrows, returned references and borrows spanning suspension.
- **Failure mode:** A local example hides a difference in lifetime expressiveness.
- **Proposed evaluation:** Test reference lifetime boundaries and report diagnostics.


## Concurrency traits

Rust uses Send and Sync to express important cross-thread safety properties.

- **Design or comparison obligation:** Compare these contracts with the actual proposed AttoLang transfer and sharing rules.
- **Failure mode:** A type declared transferable in one model is assumed transferable in the other.
- **Proposed evaluation:** Try owned, shared and nontransferable payloads.


## Actor abstraction

Rust applications can use libraries to build actor-like messaging and supervision.

- **Design or comparison obligation:** Compare a named Rust actor or task library with a named AttoLang target.
- **Failure mode:** A language-level feature is compared with an unspecified library straw man.
- **Proposed evaluation:** Pin library versions and implement the same topology.


## Shared state

Rust supports safe shared state through types and synchronization primitives.

- **Design or comparison obligation:** Compare immutable sharing, exclusive ownership and synchronized mutation under equal semantics.
- **Failure mode:** One implementation gains performance by removing required synchronization.
- **Proposed evaluation:** Verify equivalent output under simultaneous requests.


## Allocation

Both native allocation strategy and data layout influence runtime behavior.

- **Design or comparison obligation:** Measure the same payload lifetime and ownership policy.
- **Failure mode:** A comparison attributes allocator differences to borrowing alone.
- **Proposed evaluation:** Record allocation counts, peak bytes and release behavior.


## Async and cancellation

Rust async execution depends on the executor and the cancellation behavior of futures.

- **Design or comparison obligation:** State the executor, cancellation points and resource cleanup rules for both.
- **Failure mode:** Dropping a future is assumed to have the same semantics as actor cancellation.
- **Proposed evaluation:** Cancel pending work and verify resource accounting.


## Unsafe boundaries

Rust permits explicit unsafe operations with programmer obligations.

- **Design or comparison obligation:** Identify foreign calls and unsafe escape hatches in both implementations.
- **Failure mode:** An unsafe optimization invalidates an otherwise safe comparison.
- **Proposed evaluation:** Review the trusted boundary and use targeted boundary tests.


## Diagnostics

A rejected program is evidence only for the compiler and revision tested.

- **Design or comparison obligation:** Collect source, diagnostic class and location for equivalent misuse cases.
- **Failure mode:** One compiler rejects parsing while the other checks ownership, yet both are counted as equivalent.
- **Proposed evaluation:** Separate parsing, typing and lifetime diagnostic cases.


## Deployment

Native Rust toolchains and target support are a mature baseline.

- **Design or comparison obligation:** Compare deployment artifact, dependencies and actual supported target.
- **Failure mode:** A planned AttoLang backend is credited as an executed result.
- **Proposed evaluation:** Run both binaries on the named target.


## Ecosystem

Libraries, tooling and documentation affect engineering effort independently of language design.

- **Design or comparison obligation:** Evaluate debugging, package resolution and integration for the chosen scenario.
- **Failure mode:** A toy program conceals integration work.
- **Proposed evaluation:** Record dependencies and implementation effort.


## Evidence

The systems have related motivations but no automatic formal correspondence.

- **Design or comparison obligation:** Report safe implementations, exact toolchains and repeatable workload traces.
- **Failure mode:** A performance advantage is generalized beyond the tested scenario.
- **Proposed evaluation:** Publish separate correctness, memory and throughput results.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [The Rust Book: ownership](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html)
- [The Rust Book: Send and Sync](https://doc.rust-lang.org/stable/book/ch16-04-extensible-concurrency-sync-and-send.html)

## What would establish the claim?

Use equivalent safe implementations, measure allocations and throughput, and compare compiler rejection cases.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
