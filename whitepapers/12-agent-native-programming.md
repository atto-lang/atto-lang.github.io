---
layout: whitepaper
title: "AttoLang: Agent-Native Programming and Correctness by Construction"
permalink: /whitepapers/12-agent-native-programming.html
---

# AttoLang: Agent-Native Programming and Correctness by Construction

**Technical Papers · Paper 12 · Version 0.1 · 10 December 2026**  
**Status:** Landscape survey and positioning paper; observational, not a declaration that every described feature is implemented.

<figure class="wp-figure">
  <img src="/whitepapers/assets/12-agent-correctness.svg" alt="The agent-native design space: correctness obligations move from agent-written code into the language, compiler, standard library, and verification tooling, so agents specify intent and the toolchain proves the result." width="1200" height="490" loading="lazy" decoding="async">
  <figcaption>Agent-native languages converge on moving correctness obligations out of generated code and into the language and toolchain. <a href="/whitepapers/assets/12-agent-correctness.svg" aria-label="Open full-size SVG diagram for paper 12">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Abstract

2026 appears to be a breakout year for programming languages designed specifically for AI coding agents. Independent projects keep converging on the same handful of ideas: correctness by construction, mandatory contracts, solver-backed types, algebraic effect systems, machine-readable diagnostics, and agents editing structured program representations instead of text. This paper records that landscape as of December 2026 — seventeen languages worth investigating, the eight most interesting projects for AttoLang, the broader formal-verification moment, eight levels of correctness, four language generations, and AttoLang's competitive positioning — and connects each observation to the correct-by-construction initiative (CBC01–CBC20) tracked in `atto-spec`. The distinguishing claim is not that AttoLang makes AI-generated code easier to produce, but that it makes AI-generated code harder to get wrong.

## 1. The convergent design ideas

The surveyed languages independently converge on:

- Correctness by construction and making illegal states unrepresentable.
- Mandatory preconditions, postconditions and invariants.
- SMT solvers integrated directly into compilers.
- Algebraic effect systems and controlled side effects.
- Machine-readable compiler diagnostics.
- Agents editing ASTs or semantic graphs instead of text files.
- Programming through specifications rather than implementations.
- Reducing the number of ways to express the same operation.

A December 2026 research paper catalogued 72 machine-oriented or substantially agent-implemented programming languages, of which 57 emerged in 2026. That is one researcher's classification rather than an independently established industry census, but it demonstrates the scale of experimentation. A dedicated directory exists at [AgentLanguages.dev](https://agentlanguages.dev/).

## 2. Languages worth investigating

Prioritized: projects announced in 2026, plus older projects that introduced significant new capabilities during 2026. Initiative IDs refer to the coordinating RFC in `atto-spec` (PR #631).

| Language | Emergence / milestone | Main innovation | AttoLang relevance |
|---|---|---|---|
| [Truss](https://github.com/finiteloop/truss) | Dec 2026 | Proof-carrying packages and implementations | CBC09, CBC19 |
| [Djinnlang](https://arxiv.org/abs/2609.23954) | Sep 2026 | Specifications as executable programs | CBC08 |
| [Zero](https://github.com/vercel-labs/zerolang) | May 2026 | Semantic graph programming for agents | CBC11, CBC12, CBC15 |
| [Vera](https://veralang.dev/) | 2026 | Mandatory contracts, Z3, typed effects | CBC02, CBC03, CBC14 |
| [Vow](https://vow-lang.com/) | 2026 | Bounded model checking and contract verification | CBC06, CBC07 |
| [Sigil](https://news.ycombinator.com/item?id=47652386) | 2026 | Refinement types and canonical syntax | CBC01, CBC13 |
| [Edict](https://github.com/Sowiedu/Edict) | 2026 | Direct AST programming through MCP | CBC12 |
| [LLMLL](https://github.com/machunter/llmll) | 2026 | Agents fill formally constrained implementation holes | CBC08 |
| [NanoLang](https://news.ycombinator.com/item?id=46684958) | Jan 2026 | Mandatory tests and minimal syntax | CBC20 |
| [B-IR](https://news.ycombinator.com/item?id=46583581) | Jan 2026 | LLM-optimized intermediate language | CBC13 |
| [ilo](https://ilo-lang.ai/) | 2026 wave | Token-efficient programming | CBC20 |
| [Zena](https://zena-lang.dev/) | 2026 wave | Familiar syntax with stronger correctness guarantees | CBC01, CBC02 |
| [Thermite](https://ilo-lang.ai/docs/ecosystem/languages-for-agents/) | 2026 | Verus, Lean and Z3 verification | CBC06 |
| [Aver](https://ilo-lang.ai/docs/ecosystem/languages-for-agents/) | 2026 | Explicit intent, effects and verification blocks | CBC03 |
| [AILANG](https://ailang.sunholo.com/) | 2025–26 | Algebraic effects and functional programming | CBC03 |
| [X07](https://ilo-lang.ai/docs/ecosystem/languages-for-agents/) | 2026 wave | Canonical JSON ASTs and structured patches | CBC12, CBC13 |
| [MoonBit](https://www.moonbitlang.com/) | Apr 2026 milestone (0.9) | First-class formal verification integrated into an existing language | CBC06, CBC19 |

Many of these are experimental. Inclusion does not mean their verification systems are complete or independently validated.

## 3. The eight most interesting projects for AttoLang

1. **Truss** (prototype, created by Bret Taylor). Separates contracts, implementations and proofs. A package can have multiple interchangeable implementations, each with machine-checkable evidence that it satisfies its contract; downstream packages reuse that evidence instead of reconstructing proofs. *Lesson:* proof-carrying standard-library packages, reusable proof certificates, verified interfaces and interchangeable backend implementations (CBC09, CBC19).
2. **Djinnlang** (academic research prototype). The programmer writes only a formal specification; an LLM generates the executable implementation and accompanying proofs; Dafny verifies the result. It also requires a proof that the specification determines an unambiguous output. *Lesson:* specification-only functions, synthesis plus formal verification (CBC08).
3. **Zero — Vercel Labs** (experimental systems language). A semantic graph, not text files, is the authoritative program representation. Agents query functions, types and dependencies and submit structured modifications; compiler diagnostics include stable identifiers and repair information. *Lesson:* turn AttoIndex into a semantic programming interface, not merely a code-search index; structural merging of changes from multiple agents (CBC11, CBC12, CBC15).
4. **Vera** (agent-first verified language). Mandatory function contracts, Z3 verification, algebraic effects, WebAssembly compilation, agent-readable diagnostics. Most interesting feature: an LSP that lets an agent inspect the effect of a proposed edit on existing proofs before committing. Some obligations fall back to runtime checks. *Lesson:* proof-aware LSP operations and speculative verification of edits (CBC02, CBC03, CBC14).
5. **Vow** (v0.3.0). Addresses a flaw in AI-generated verification: agents can write contracts that technically pass but prove almost nothing. Uses bounded model checking, rejects certain vacuous contracts, and fails the build on unresolved verification obligations. *Lesson:* verify the quality of specifications themselves, not merely whether an implementation satisfies them (CBC06, CBC07).
6. **Edict** (structured programming through MCP). Removes conventional source syntax; the AI produces a JSON AST that passes schema validation, name resolution, type checking, effect checking and Z3 verification before compilation to WebAssembly. Compiler operations are exposed through MCP. *Lesson:* a typed AST authoring API alongside normal source code (CBC12).
7. **Sigil**. Eliminates unnecessary decisions: canonical representations, ordering and naming conventions, solver-backed refinement types, contracts and explicit effects. *Lesson:* multiple human-friendly syntax forms, but a single canonical representation for agents to generate (CBC01, CBC13).
8. **MoonBit** (v0.9). Predates this wave but has a mature toolchain pursuing this direction: integrated formal verification using Why3 and SMT solvers, multiple compilation targets, testing, debugging, coverage and AI-oriented tooling. Verification remains experimental per its documentation. *Lesson:* make formal verification a normal part of everyday development rather than a separate academic workflow (CBC06, CBC19).

Of the new projects, study **Truss, Djinnlang, Zero, Vera and Vow** first. Each addresses a different part of the AttoLang vision; combining their strongest ideas into one coherent language and runtime is the opportunity.

## 4. Industry context: formal verification going mainstream

| Date | Article or development |
|---|---|
| Dec 2025 | [Martin Kleppmann: AI will make formal verification go mainstream](https://martin.kleppmann.com/2025/12/08/ai-formal-verification.html) |
| Feb 2026 | [Armin Ronacher: A Language for Agents](https://lucumr.pocoo.org/2026/2/9/a-language-for-agents/) |
| 2026 | [Formal methods and the future of programming — HN](https://news.ycombinator.com/item?id=48526633) |
| Oct 2026 | [Anthropic: LLMs are making formal software verification feasible at a much larger scale](https://www.anthropic.com/research/formal-verification) |
| Dec 2026 | [Formally verifying Erlang/Elixir programs with embedded Lean proofs](https://news.ycombinator.com/item?id=50761432) |
| Dec 2026 | [Anneal — Formal verification for Rust programs in Lean 4](https://news.ycombinator.com/item?id=50818064) |

This is no longer only a niche programming-language discussion; it is becoming a discussion about the future architecture of software engineering.

## 5. Why higher-level languages should be better for AI agents

In a conventional language, a distributed application leaves the coding agent responsible for memory management, thread scheduling, lock management, cancellation, serialization, retries, state transitions, resource cleanup, business logic and correctness proofs. In an ideal high-level language, the verified compiler, standard library and runtime absorb most of those responsibilities, leaving the agent with domain specifications and business logic.

Every responsibility moved into a verified compiler, standard library or runtime is one fewer responsibility an agent must reason about repeatedly. This is why the combination of actors, ownership, structured concurrency, refinement types, effect systems and verified standard-library abstractions (CBC01–CBC05, CBC16–CBC18) is particularly compelling for AttoLang. High-level does not have to mean slow, dynamically typed or garbage collected.

## 6. Levels of correctness

Most mainstream languages only address the earlier levels:

1. **Syntactic correctness** — the program parses.
2. **Type correctness** — values and operations have compatible types.
3. **Memory and resource safety** — ownership, lifetimes, linear resources.
4. **Concurrency safety** — isolation, race freedom, structured cancellation.
5. **Domain correctness** — refinement types, state machines, invariants.
6. **Behavioral correctness** — implementations satisfy formal specifications.
7. **Compositional correctness** — verified components remain correct together.
8. **End-to-end correctness** — compiler, linking, runtime and deployment preserve guarantees.

Rust makes important progress on levels 2–4. Dafny, Lean and F\* provide powerful machinery for levels 5–7. New projects such as Truss attempt to push these ideas into packaging and compilation. Nobody has solved all eight for arbitrary real-world software.

An ICLR 2026 study, DafnyCOMP, illustrates the remaining difficulty: on chain-structured multi-function verification tasks, even the strongest evaluated model achieved only 2% verified success with eight attempts, despite performing substantially better on previous single-function tasks. Compositional correctness (level 7), rather than simply writing more proofs, is therefore one of the most important unsolved problems — and the motivation for CBC09 (proof-carrying packages) and CBC15 (semantic integration).

## 7. Language generations

- **First generation — assembly:** describe machine instructions.
- **Second generation — C, Java, Python:** describe algorithms and implementations.
- **Third generation — Rust, Haskell, Pony:** describe implementations with stronger constraints.
- **Emerging generation — Truss, Djinnlang, Vera, Zero:** describe intent, constraints and mechanically verifiable behavior.

The winning programming languages of the AI era will likely not be those with the fewest tokens or simplest syntax, but those that minimize: unnecessary implementation decisions; invalid states and illegal operations; ambiguity about intended behavior; opportunities to accidentally weaken guarantees; the cost of proving and re-verifying correctness; and the amount of code humans must manually review.

## 8. Competitive positioning

AttoLang can position itself at the intersection of seven established approaches:

| Inspiration | What AttoLang incorporates |
|---|---|
| Rust | Ownership and resource safety |
| Pony | Actor isolation and reference capabilities |
| Erlang/OTP | Fault tolerance and supervision |
| Dafny / F\* | Specification-driven verification |
| Lean | Machine-checkable proofs |
| SQL | Declarative programming |
| Emerging agent-native languages | Semantic editing and implementation synthesis |

The larger opportunity is not merely building another systems programming language, but building a language where developers and agents can express business requirements at an increasingly high level while the compiler handles increasingly more correctness obligations — without sacrificing native performance, deterministic execution or zero-GC capabilities. **Make correctness the default, implementation details optional where feasible, and verification evidence a first-class artifact of software development.**

## Provenance and limits

This is a curated landscape survey as of December 10, 2026, captured from an external research conversation rather than an exhaustive census or an independently executed benchmark of the languages. Dates, version numbers and the 72/57 language counts are survey claims, not independently verified facts. Follow-on work is tracked in the [`atto-spec`](https://github.com/atto-lang/atto-spec) repository: the [coordinating RFC](https://github.com/atto-lang/atto-spec/blob/main/proposals/correct-by-construction-agent-native-v1.md) (pull request #631) and its research captures — [language landscape](https://github.com/atto-lang/atto-spec/blob/main/research/agent-native-language-landscape-20261210.md), [toolchain surface](https://github.com/atto-lang/atto-spec/blob/main/research/agent-native-toolchain-20261210.md), [verified stdlib and semantic editing](https://github.com/atto-lang/atto-spec/blob/main/research/verified-stdlib-semantic-editing-20261210.md), and [repository map](https://github.com/atto-lang/atto-spec/blob/main/research/repository-map-20261210.md). Existing implementation coverage must be audited before any of the proposed commands or repositories become implementation claims.