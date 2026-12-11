---
layout: whitepaper
title: "Correct by Construction: Engineering Methodologies for AttoLang"
permalink: /whitepapers/30-correct-by-construction.html
description: "Make invalid states unrepresentable, establish invariants before implementation, and verify the refinement from specification to executable code."
---

# Correct by Construction: Engineering Methodologies for AttoLang

**Technical Papers · Paper 30 · Version 0.3 · 11 December 2026**  
**Status:** Research methodology and proposed engineering discipline. This is not a claim that AttoLang or its compilers are fully verified.

## Abstract

The cheapest defect is the one the architecture cannot express. Correct by construction means designing a system so that specified properties follow from its representation and permitted operations, rather than relying on downstream testing to discover violations. It does not mean that a program automatically satisfies every user requirement.

<figure class="wp-figure">
  <img src="/whitepapers/assets/30-correct-by-construction.svg" alt="Contracts from specification to executed evidence: Domain invariants; Typed and verified transformations; Guest and deployment evidence. Prevent invalid states; Validate assumptions and limitations." width="1200" height="420" loading="lazy" decoding="async">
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

## Design extension and worked example

An inventory service is designed so an accepted reservation cannot make available stock negative. A typed command, ownership boundary and checked arithmetic can restrict invalid transitions. A state-machine model explores reserve, release and retry interactions. Guest-level and persistence tests then check whether the implementation matches those assumptions; no single layer proves the complete system.

## Invariants

Correctness begins with a property stated over observable state and operations.

- **Design obligation:** Define initial conditions, allowed transitions and prohibited states.
- **Failure mode:** A broad statement that code is safe may be impossible to falsify.
- **Proposed evaluation:** Give positive and negative examples for each invariant.


## Types

A type can exclude certain invalid representations or operations.

- **Design obligation:** Choose types that express the domain contract without hiding runtime preconditions.
- **Failure mode:** A valid type may still contain a business-invalid value.
- **Proposed evaluation:** Test construction and boundary validation.


## Ownership

Ownership and borrowing restrict aliasing and lifetime misuse.

- **Design obligation:** Specify transfer, borrow and destruction rules and their exceptions.
- **Failure mode:** A source-level discipline may be weakened by an unsafe foreign boundary.
- **Proposed evaluation:** Use compile-fail fixtures and targeted FFI tests.


## Effects

A function's state changes, failure and external actions affect reasoning.

- **Design obligation:** Describe effects where the language contract permits and separate pure computation.
- **Failure mode:** A seemingly pure transformation may perform hidden I/O.
- **Proposed evaluation:** Compare effects and observable outputs.


## Protocols

Actor interaction has legal sequences as well as payload types.

- **Design obligation:** Specify message outcomes, ordering scope, admission and terminal conditions.
- **Failure mode:** Type-correct messages can still arrive in an invalid protocol state.
- **Proposed evaluation:** Model accepted and rejected transitions.


## Arithmetic

Numeric operations may overflow or require defined conversion.

- **Design obligation:** Choose checked operations or another explicit arithmetic contract.
- **Failure mode:** Host-language overflow can produce backend divergence.
- **Proposed evaluation:** Run exact boundary arithmetic fixtures.


## Model checking

Finite models can explore controlled interleavings and transitions.

- **Design obligation:** State bounds, fairness assumptions and abstractions explicitly.
- **Failure mode:** A bounded result may be mistaken for an unbounded proof.
- **Proposed evaluation:** Publish model configuration and counterexample traces.


## Proof obligations

A proof is only as strong as its assumptions and abstraction relation.

- **Design obligation:** Connect verified rules to actual implementation structures.
- **Failure mode:** An omitted cancellation or native effect may invalidate the argument.
- **Proposed evaluation:** Review assumptions against real execution paths.


## Compiler validation

Lowering and optimization must preserve source semantics.

- **Design obligation:** Check observable outcomes or translation obligations at each selected boundary.
- **Failure mode:** A verified source type checker does not prove optimizer correctness.
- **Proposed evaluation:** Compare optimized and reference guest execution.


## Testing

Tests complement static reasoning by exercising real integrations and assumptions.

- **Design obligation:** Include failure paths, concurrency races and resource limits.
- **Failure mode:** A happy-path suite may never exercise the safety property.
- **Proposed evaluation:** Use mutation tests or deliberate violations to show oracle sensitivity.


## Operational assurance

Deployment conditions can invalidate assumptions about storage or resource availability.

- **Design obligation:** Record target capabilities, configuration and recovery procedures.
- **Failure mode:** A correct model may assume durability that is disabled in deployment.
- **Proposed evaluation:** Inject failures under representative deployed configuration.


## Evidence governance

Design, proof, host test, guest execution and production evidence are distinct.

- **Design obligation:** Publish exact revisions, assumptions, coverage and unresolved limitations.
- **Failure mode:** Combining unrelated receipts can create a false parity claim.
- **Proposed evaluation:** Require an independently checkable evidence ledger.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

