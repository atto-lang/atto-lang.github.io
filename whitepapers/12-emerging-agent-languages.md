---
layout: whitepaper
title: "Emerging Agent Languages and AttoLang's Correct-by-Construction Roadmap"
permalink: /whitepapers/12-emerging-agent-languages.html
description: "A technical comparison of agent-native programming languages and AttoLang's research roadmap for verified, portable, production-grade agent-generated software."
---

# Emerging Agent Languages: Toward Correct-by-Construction Agentic Software

**Technical Papers · Paper 12 · Version 0.1 · 10 December 2026**  
**Status:** Research position paper and engineering roadmap. Comparative descriptions cite primary project documentation; AttoLang proposals are not claims of completed implementation, benchmark leadership, or cross-backend conformance.

<figure class="wp-figure">
  <img src="/whitepapers/assets/12-agent-verification-pipeline.svg" alt="Pipeline from reviewed requirements through typed agent edits, independent verification, portable AOT targets and executed evidence." width="1200" height="430" loading="lazy" decoding="async">
  <figcaption>Proposed agent-native assurance pipeline; architecture is aspirational rather than a claim of end-to-end implementation. <a href="/whitepapers/assets/12-agent-verification-pipeline.svg">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Abstract

Software-writing agents alter the economics of programming: source code becomes cheap to produce, but requirements, review, security, verification, maintenance, and deployment remain expensive. A language optimized solely for concise generation cannot solve these downstream problems. This paper argues that the stronger target is *evidence-carrying software*: programs whose permitted effects, resource use, ownership, contracts, and compiled semantics can be independently inspected and tested.

AttoLang aims to unify an agent-friendly authoring surface with an explicit ownership and actor model, ahead-of-time compilation, typed semantic edits, incremental proof obligations, and executable cross-backend conformance. This is a **research and engineering ambition**, not an assertion that AttoLang already outperforms competing languages. We outline a falsifiable evaluation program and identify the engineering work required.

## 1. What makes a language agent-native?

A useful agent-native language should optimize the entire change cycle, not merely the initial generation:

1. **Unambiguous structure:** stable, machine-readable syntax trees and deterministic formatting.
2. **Precise feedback:** stable diagnostics, source spans, counterexamples, and actionable repair locations.
3. **Explicit authority:** effects, capabilities, actor boundaries, and resource budgets are reviewable.
4. **Mechanical assurance:** checkable contracts and certificates distinguish proved, disproved, unknown, and unexecuted results.
5. **Safe evolution:** semantic patches and dependency-aware invalidation prevent stale proof reuse.
6. **Deployment semantics:** native and WebAssembly targets agree on the specified language subset.
7. **Evidence provenance:** every claim names a compiler revision, target, fixture, executed steps, and outcome.

These requirements can conflict. A tiny syntax may save tokens while increasing ambiguity; aggressive proof checking may increase build time; broad portability may constrain backend-specific optimization. The objective is an experimentally measured Pareto frontier, not a universal winner declared in advance.

## 2. Emerging approaches and what AttoLang can learn

| Project | Documented emphasis | Lesson for AttoLang |
|---|---|---|
| [AILANG](https://ailang.sunholo.com/) | Explicit effects, capabilities, deterministic replay and structured traces | Make authority and replay first-class agent feedback. |
| [Vera](https://github.com/aallan/vera) | Mandatory contracts, Z3-assisted verification, termination and WASM generation | Separate proof obligations from runtime fallback, and report solver limits. |
| [X07](https://x07lang.org/docs/0.2.12/language/overview/) | Canonical JSON AST, deterministic modules, typed IR and native output | Provide a lossless canonical AST and machine-applicable semantic edits. |
| [Dafny](https://dafny.org/) | Deductive verification against specifications | Make specifications and proof failures part of routine engineering. |
| [Lean 4](https://lean-lang.org/) | Small-kernel proof checking and metaprogramming | Keep trusted verification components small and auditable. |
| [F*](https://fstar-lang.org/) | Refinement types, effects and program proofs | Connect effect reasoning to functional correctness. |
| [Verus](https://github.com/verus-lang/verus) | Formal verification for Rust | Test ownership-sensitive verification against real systems code. |

This table describes approaches, not a scored ranking. Versions and feature coverage change; links should be revisited before publication updates. Other experimental projects (including Intent, Thermite, ilo, Jacquard, SEMAPRAX and Hale) warrant separately sourced technical profiles before claims about their implementations are added. BAML addresses typed model interfaces rather than being a direct general-purpose compiler competitor.

## 3. AttoLang's intended synthesis

AttoLang's goal is to make the following loop possible:

**Reviewed requirements → agent-authored typed program → contracts and effect checks → independently checked evidence → portable AOT artifact → executed conformance receipt → safe semantic revision.**

The proposed differentiation is *integration*: verification should not be an isolated academic mode, nor should agent ergonomics replace soundness. Ownership and actor isolation should reduce aliasing and concurrency ambiguity; effects should constrain authority; resource contracts should expose bounded execution; and portable compiler backends should be tested against the same guest programs.

No single compiler, host-side test, SMT query, or matching digest establishes the whole chain. In particular, a solver's `unsat` result is not equivalent to a compiler correctness proof; a proof certificate needs an explicitly defined trusted checker; and a passing Java host reference does not establish AttoLang guest parity.

## 4. Correct-by-construction research program: twenty initiatives

The coordinated [specification](https://github.com/atto-lang/atto-spec/pull/631), [conformance](https://github.com/atto-lang/atto-platform-conformance/pull/1826), [Java](https://github.com/atto-lang/atto-source.java/pull/3550), [Rust](https://github.com/atto-lang/atto-source.rs/pull/1880), and [LLVM](https://github.com/atto-lang/atto-source.llvm/pull/2120) draft PRs organize the proposed work:

| ID | Initiative | Required acceptance evidence |
|---|---|---|
| CBC01 | Refinement types | Valid/invalid implication fixtures and sound coercions |
| CBC02 | Design by contract | Pre/postcondition guest traps and static discharge |
| CBC03 | Effect and capability checking | Rejected unauthorized effects on each target |
| CBC04 | Affine ownership and typestate | No use-after-move or invalid state transition |
| CBC05 | Resource budgets | Enforced bounds, not merely annotations |
| CBC06 | Typed verification conditions | Independently checked certificates or explicit unknown |
| CBC07 | Contract quality | Nonvacuity and mutation controls |
| CBC08 | Spec-only synthesis | Reproducible generation from reviewed contracts |
| CBC09 | Proof-carrying packages | Artifact, dependency and proof binding |
| CBC10 | Counterexamples and repair | Stable, replayable counterexamples |
| CBC11 | Semantic program graph | Stable identities and dependency edges |
| CBC12 | Typed AST edits | Validated, minimal semantic patches |
| CBC13 | Canonical AST | Round-trip and canonical-byte guarantees |
| CBC14 | Incremental proof invalidation | No reuse after relevant semantic change |
| CBC15 | Proof-aware semantic merge | Both branches' obligations preserved or rechecked |
| CBC16 | Verified actor protocols | Mailbox and lifecycle state-machine checks |
| CBC17 | Distributed workflows | Fencing, retries, idempotency and failure semantics |
| CBC18 | Verified standard library | Portable contracts and reference fixtures |
| CBC19 | Cross-backend verification | Same guest inputs and outcomes across targets |
| CBC20 | Agent benchmark | Public tasks, reproducible baselines and costs |

**Maturity warning:** these entries are proposed acceptance targets. Draft documents, host-side reference tests and isolated solver results must not be relabeled as complete compiler implementations.

## 5. Example: a checked withdrawal

For signed 64-bit nonnegative balances, let `Money(x) := 0 ≤ x ≤ 2^63−1`. A withdrawal operation takes balance `b` and amount `a`, requiring `Money(b) ∧ Money(a) ∧ a ≤ b`. Its result `r = b − a` must satisfy `Money(r) ∧ r + a = b`.

This simple example illustrates three distinct assurance layers:

1. **Specification:** preconditions and postconditions are written precisely.
2. **Proof obligation:** integer arithmetic and machine arithmetic must be modeled separately, including overflow semantics.
3. **Execution:** generated code must reject invalid inputs and preserve the result contract on every claimed backend.

For two successive withdrawals, the second precondition is `c ≤ b − a`. Reasoning about `a + c ≤ b` using unchecked signed arithmetic is insufficient. A compiler must either prove an equivalent overflow-safe formulation or use checked arithmetic.

Existing draft conformance work explores affine certificates, proof identity, invalidation and bounded SQLite publication models. Those are research receipts, not a blanket claim of verified production compilation.

## 6. Evidence-carrying compilation and cache safety

A proof should be accepted only for the exact semantic context it addresses. Proposed proof identity includes a canonical verification condition, language semantics version, compiler and checker identity, target profile and dependency digests. Incremental rebuilds must invalidate reverse-dependent obligations when any relevant component changes.

A persistent cache additionally needs transactional publication: validate the certificate against the trusted obligation; reject stale generations; atomically publish the new snapshot; and preserve consistent readers. SQLite reference tests can exercise these properties, but host execution cannot establish crash consistency under all power failures, nor prove that compiler-produced obligations are complete.

A future proof-carrying artifact manifest should include source tree, semantic profile, target, proof checker, dependency closure, executed test receipts and explicit unsupported/unknown states. **No evidence** must never silently become **verified**.

## 7. Actors, concurrency and bounded effects

Agent-generated services often involve asynchronous tasks, queues and external APIs. AttoLang's actor direction is valuable only if actor-turn non-reentrancy, message ownership, cancellation, mailbox backpressure, resource exhaustion and supervision are specified and tested. Formal methods should model at least state transitions, stale-lease rejection, failure atomicity, and capability isolation. Distributed protocols also require network partition and retry models; a local actor proof does not prove distributed exactly-once delivery.

## 8. Portable AOT is an evidence problem

AttoLang targets multiple compiler families: Java, Rust, LLVM, .NET, Cranelift, WebAssembly, JavaScript, Forge and Wasmtime-oriented execution. Backend parity is **per feature and per tested revision**, not an all-or-nothing marketing label. The shared conformance registry should distinguish specified, implemented, host-tested, guest-executed, backend-conformant, unsupported and NOT_EXECUTED. Zero-step GitHub Actions jobs are NOT_EXECUTED.

A reference host implementation is useful for differential testing but cannot replace a real AttoLang compiler and guest runner. When private-source CI is unavailable, testing in another organization requires independently authorized destination-specific transfer and an actual stepful capacity receipt; private code must not be exported merely because a different repository has Actions minutes.

## 9. A falsifiable benchmark for leadership

AttoLang should be evaluated against established and emerging languages using blinded, version-pinned tasks. Publish the prompts, requirements, compiler versions, machine profile, tokens, elapsed time, proof obligations, counterexamples, generated artifacts and failing cases.

| Dimension | Suggested measure | Guard against misleading results |
|---|---|---|
| Agent productivity | Cost and tokens per *accepted* task | Include retries, review and tool calls |
| Functional correctness | Hidden-test and adversarial pass rate | Do not train on held-out cases |
| Formal assurance | Obligations independently discharged | Count unknown and timeout separately |
| Security | Unauthorized capability attempts rejected | Include negative controls |
| Repair | Time and edits to restore correctness | Test semantic regressions |
| Portability | Identical guest behavior by backend | Report unsupported targets |
| Performance | Latency, throughput, allocations and energy | Compare equivalent semantics |
| Maintenance | Semantic merges without regressions | Include conflicting edits |
| Reliability | Crash, cancellation and retry behavior | Run fault injection |

**Success criterion:** demonstrate statistically credible improvements on published tasks without sacrificing correctness, security or runtime efficiency. Until those results exist, "best" is a goal to test, not a fact.

## 10. Delivery roadmap and open research questions

**Phase A — trustworthy foundations:** canonical AST, stable diagnostics, typed effects, basic contracts, portable guest fixtures, and honest status reporting.

**Phase B — mechanical evidence:** refinement checking, independent affine certificate verification, proof identity, incremental invalidation, and transactional evidence storage.

**Phase C — concurrent systems:** actor protocol verification, resource budgets, cancellation, distributed workflow models and verified standard-library interfaces.

**Phase D — production and competition:** proof-carrying packages, semantic merges, multi-backend AOT qualification, security audits and independently reproducible agent benchmarks.

Open questions include solver trust boundaries, decidable contract subsets, proof-checking costs, how to avoid vacuous specifications, whether agent-centric canonicalization harms human readability, and how to retain soundness across FFI and heterogeneous backends.

## 11. Conclusion

The best language for agents will not necessarily be the language in which an agent writes the fewest tokens. It will be the language in which a human can specify intent, an agent can propose changes, a small trusted toolchain can reject unsound changes, and the resulting program can run efficiently with auditable evidence.

AttoLang aims to become that language by integrating formal methods, ownership, actor isolation, portable AOT and agent-oriented tooling. Achieving this requires measured results, independent verification, and transparent limitations—not merely a larger feature checklist.

## References and primary sources

- [AILANG documentation](https://ailang.sunholo.com/)
- [Vera reference implementation and project status](https://github.com/aallan/vera)
- [X07 language overview](https://x07lang.org/docs/0.2.12/language/overview/)
- [Dafny](https://dafny.org/)
- [Lean 4](https://lean-lang.org/)
- [F*](https://fstar-lang.org/)
- [Verus](https://github.com/verus-lang/verus)
- [AttoLang specification draft](https://github.com/atto-lang/atto-spec/pull/631)
- [AttoLang conformance draft](https://github.com/atto-lang/atto-platform-conformance/pull/1826)
- [AttoLang technical-paper editorial guide](README.html)
