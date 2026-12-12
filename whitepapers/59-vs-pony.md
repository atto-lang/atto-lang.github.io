---
layout: whitepaper
title: "AttoLang and Pony: Reference Capabilities and Actor Safety"
permalink: /whitepapers/59-vs-pony.html
description: "Pony's reference capabilities encode safe aliasing and actor communication. Atto explores ownership, borrowing and explicit transfer as a different design route."
---

# AttoLang and Pony: Reference Capabilities and Actor Safety

**Technical Papers · Paper 59 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Pony's reference capabilities encode safe aliasing and actor communication. Atto explores ownership, borrowing and explicit transfer as a different design route.

## The AttoLang direction

Compare capability expressiveness, sendability, isolation and reclamation; avoid equating the type systems without a formal mapping.

<figure class="wp-figure">
  <img src="/whitepapers/assets/59-vs-pony.svg" alt="Reference capabilities and actor ownership: Pony reference capabilities; AttoLang ownership and borrowing design; Shared safe-transfer cases. Capability-qualified references; Explicit transfer and lifetime obligations." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/59-vs-pony.svg" aria-label="Open full-size SVG diagram for paper 59">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A producer fills a buffer and passes it to another actor. Compare an isolated transferable value, an immutable shared value and an invalid mutable alias retained by the producer. The comparison should use each language's own safety rules rather than assuming a one-to-one correspondence between capability annotations and ownership keywords.

## Capability model

Pony's reference capabilities encode permitted aliasing and operations through references.

- **Design or comparison obligation:** Compare concrete capability use cases with documented AttoLang ownership rules.
- **Failure mode:** A capability is mapped to an ownership keyword without a semantic argument.
- **Proposed evaluation:** Create a matrix of accepted operations for each tested type.


## Isolation

Isolated mutable data can enable safe transfer when aliases are constrained.

- **Design or comparison obligation:** State the conditions under which an object graph is transferable.
- **Failure mode:** A reference to an internal subobject survives transfer.
- **Proposed evaluation:** Attempt a transfer with an outstanding internal alias.


## Immutable sharing

Immutable objects can be shared under appropriate type-system guarantees.

- **Design or comparison obligation:** Check the exact deep or transitive immutability contract used.
- **Failure mode:** A superficially immutable outer object contains mutable reachable data.
- **Proposed evaluation:** Test nested references and mutation attempts.


## Borrowing

Borrowing and reference capabilities are different mechanisms for constraining access.

- **Design or comparison obligation:** Compare temporary access and restoration of exclusive rights.
- **Failure mode:** A temporary alias is permitted beyond its valid scope.
- **Proposed evaluation:** Use positive and negative scope fixtures.


## Message passing

Actor messages must obey the relevant sendability rules.

- **Design or comparison obligation:** Compare payload construction, transfer and subsequent use.
- **Failure mode:** One implementation copies a value while the other transfers it, altering cost.
- **Proposed evaluation:** Check post-send access and measure copies.


## Actor state

The ability to mutate state must be evaluated through the actor's actual execution contract.

- **Design or comparison obligation:** Compare access from handlers and external references.
- **Failure mode:** Actor ownership is assumed to enforce every protocol property.
- **Proposed evaluation:** Test invalid external access separately from protocol sequencing.


## Reclamation

Aliasing and reclamation are related but not identical design problems.

- **Design or comparison obligation:** Document each runtime's actual memory-management behavior in the tested configuration.
- **Failure mode:** Reference safety is confused with a universal allocation strategy.
- **Proposed evaluation:** Measure lifetime and cleanup with representative graphs.


## Foreign calls

Foreign interfaces can introduce trusted obligations outside ordinary safe code.

- **Design or comparison obligation:** Identify raw references and external lifetime requirements.
- **Failure mode:** A native call retains an otherwise isolated object unexpectedly.
- **Proposed evaluation:** Exercise documented foreign boundary cases.


## Expressiveness

Different type systems may represent a safe program in different ways.

- **Design or comparison obligation:** Compare equivalent programs, including those requiring redesign.
- **Failure mode:** Only easy examples are chosen to imply complete expressiveness.
- **Proposed evaluation:** Include nested structures, callbacks and mutable sharing.


## Diagnostics

Safety rejection depends on the compiler version and semantic stage.

- **Design or comparison obligation:** Record the actual reason for rejection and accepted alternative.
- **Failure mode:** A parsing error is reported as a capability guarantee.
- **Proposed evaluation:** Compile minimal misuse and valid repair fixtures.


## Runtime workload

Actor safety does not by itself establish performance or fairness.

- **Design or comparison obligation:** Use equal message payloads, admission and work distribution.
- **Failure mode:** One system silently drops work to achieve higher throughput.
- **Proposed evaluation:** Count offered, admitted and completed operations.


## Evidence

A formal correspondence would require a semantics and preservation argument.

- **Design or comparison obligation:** Keep this paper at the level of scoped comparisons and proposed tests.
- **Failure mode:** Terminological similarity is offered as a formal proof.
- **Proposed evaluation:** Publish exact compiler and workload results when executed.

## Reference capabilities and transfer as a formal relation

Pony's capability discipline is an especially relevant comparison for actor-oriented alias safety. Atto's proposed ownership, borrowing and transfer rules need their own formal interpretation. A relation between the two systems must specify accessible referents, mutation rights, alias sets and lifetime, rather than equate capability names with Atto keywords.

Consider a mutable graph with two internal nodes referring to each other. Transferring one outer reference is safe only if the receiving domain gains the required authority and no incompatible sender alias survives. A shallow wrapper move does not necessarily transfer the complete reachable graph. Immutable sharing and temporary borrowing present different obligations; a formal comparison should preserve those distinctions.

Construct a small corpus of unique mutable transfer, immutable sharing, temporary aliasing, conflicting mutation, captured references and foreign retained access. For each case, define the intended abstract rights and test the idiomatic formulation in both languages. A rejection in one language and acceptance in another is not automatically a bug: the accepted program might rely on a different, sound representation or a documented trusted boundary.

Propose a relation that maps each admissible operation to a state transition over owners, loans and permissions. Check preservation of the abstract no-conflicting-access property, then separately validate actual runtime reclamation. Mutate a transfer rule to retain sender mutation rights and require a counterexample. Measure copied bytes, allocated and retained memory, diagnostics and actual actor throughput under equivalent workload constraints.

See [Paper 31](31-ownership-verification.html) and [Paper 70](70-par-inspired-actor-protocols.html). Neither the proposed relation nor the example claims an existing formal equivalence or measured advantage.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Pony tutorial: reference capabilities](https://tutorial.ponylang.io/reference-capabilities/reference-capabilities.html)

## What would establish the claim?

Construct positive and negative ownership cases and measure identical actor workloads.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 03](03-memory-ownership-and-zero-gc.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
