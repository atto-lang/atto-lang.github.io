---
layout: whitepaper
title: "Correct by Construction: Engineering Methodologies for AttoLang"
permalink: /whitepapers/30-correct-by-construction.html
description: "Make invalid states unrepresentable, establish invariants before implementation, and verify the refinement from specification to executable code."
---

# Correct by Construction: Engineering Methodologies for AttoLang

**Technical Papers · Paper 30 · Version 0.2 · 9 December 2026**  
**Status:** Research methodology and proposed engineering discipline. This is not a claim that AttoLang or its compilers are fully verified.

## Abstract

The cheapest defect is the one the architecture cannot express. Correct by construction means designing a system so that specified properties follow from its representation and permitted operations, rather than relying on downstream testing to discover violations. It does not mean that a program automatically satisfies every user requirement.

<figure class="wp-figure">
  <img src="/whitepapers/assets/30-correct-by-construction.svg" alt="Specification and invariants lead to constrained construction, then verified refinement and executable evidence." width="1200" height="250" loading="lazy" decoding="async">
  <figcaption>Correctness is a chain of obligations, not a single test or solver result. <a href="/whitepapers/assets/30-correct-by-construction.svg" aria-label="Open full-size SVG diagram for paper 30">Open full-size diagram (SVG)</a></figcaption>
</figure>

## 1. Construct systems around invariants

Start with the properties that must survive every operation: memory ownership, isolation, resource conservation, error propagation, and valid lifecycle transitions. Use algebraic data types, opaque constructors, checked conversions, ownership and explicit effects to exclude invalid states where possible. Where static exclusion is insufficient, enforce checked transitions and fail closed.

| Methodology | AttoLang application |
|---|---|
| Type-driven design | Represent success, failure and absence explicitly; prohibit unsupported operations at compile time. |
| Design by contract | Specify preconditions, postconditions, invariants and failure atomicity before implementation. |
| Refinement and proof | Show that a concrete representation or lowering preserves the abstract contract. |
| State-machine construction | Restrict actor, task and resource transitions; distinguish logical completion from physical retirement. |
| Translation validation | Check that each admitted compiler transformation preserves observable semantics. |
| Property and differential testing | Challenge the implementation and its assumptions using generated cases, independent oracles and negative controls. |

Types can constrain construction, but a wrongly specified type can still encode the wrong business rule. Tests and independent review remain essential.

## 2. An example: cancellation is not reclamation

Model a resource-owning invocation with four states: Idle, Pending, Retiring and Retired. Admission creates a unique invocation identity and charges capacity. Cancellation or completion changes Pending to Retiring without refunding physical capacity. A matching physical acknowledgement retires it and releases the charge exactly once. Stale or duplicate acknowledgements change nothing.

The invariant is that charged capacity equals the outstanding physical obligations. Show that it holds initially and is preserved by every admitted transition, including rejection. A deliberately weakened model that refunds on cancellation should produce a counterexample. Then separately establish that the actual runtime's synchronization, identities and storage operations refine the model.

This is a methodology example, not a claim that every backend currently implements the protocol.

## 3. Proof-driven development, not proof-shaped documentation

1. Specify observable behavior, environmental assumptions and failure semantics.
2. Define valid states, transitions and invariants independently of implementation.
3. Establish initialization and inductive preservation; model liveness and fairness separately.
4. Construct the implementation from the admitted operations and isolate unavoidable unsafe or platform-specific code.
5. Validate refinement, machine arithmetic, memory ordering and compiler transformations where applicable.
6. Execute positive, negative, differential and real guest tests; retain exact-revision evidence and make unsupported behavior explicit.

SMT solvers can discharge arithmetic and bounded transition obligations; model checking can explore finite interleavings; interactive theorem proving can express stronger inductive properties. None automatically proves that a production implementation matches its model. SAT counterexamples expose possible violations; UNSAT excludes counterexamples only within the encoded assumptions. Unknown and timeout are not passes.

## 4. Correctness across the compiler pipeline

A checked source program is not enough if a lowering loses ownership, evaluation order or overflow semantics. AttoLang should carry explicit semantic contracts through typed source, SSA or other intermediate representations, optimization, backend lowering and executable guests. Compare independent backends against a canonical contract, reject unsupported constructs before emission, and use translation validation for selected transformations.

AttoIndex can help locate dependencies, call sites, effects and affected invariants. Its facts are not a proof system: incomplete coverage, uncertain edges and structural paths must remain explicit.

## 5. Evidence and release gates

For each claimed property publish the specification revision, model and assumptions, solver inputs and results, negative controls, exact compiler and runtime revisions, and relevant executed guest tests. Record the trusted computing base and unproved obligations. A zero-step workflow is not execution. A bounded proof is not an unbounded theorem; a host proof is not guest conformance; successful tests do not certify the absence of all defects.

The objective is not to stop testing. It is to make incorrect behavior harder to construct, easier to detect, and more expensive to introduce accidentally.

## References and research directions

- [AttoLang specification](https://github.com/atto-lang/atto-spec) — source and runtime contracts.
- [AttoIndex](https://github.com/atto-lang/atto-index.rs) — compiler-native semantic facts and explicit uncertainty.
- [Dijkstra, A Discipline of Programming](https://www.cs.utexas.edu/~EWD/) — reasoning from program properties.
- [Lamport, TLA+](https://lamport.azurewebsites.net/tla/tla.html) — specification of concurrent and distributed systems.
- [Z3](https://github.com/Z3Prover/z3) — satisfiability modulo theories.
- [Paper 31: Ownership verification](31-ownership-verification.html), [Paper 32: Verified scheduling](32-verified-scheduling.html), [Paper 35: Translation validation](35-translation-validation.html).

**Evidence boundary:** This paper defines a methodology and an illustrative invariant; it reports no new solver execution or production proof. See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
