---
layout: whitepaper
title: "Translation Validation Across Compiler Backends"
permalink: /whitepapers/35-translation-validation.html
description: "Independent implementations are valuable only if their observable semantics agree where they claim support."
---

# Translation Validation Across Compiler Backends

**Technical Papers · Paper 35 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Independent implementations are valuable only if their observable semantics agree where they claim support.

## The AttoLang direction

Compare a common typed corpus, normalized facts, diagnostics and guest outputs; validate transformations where a formal relation exists. Shared bugs remain possible.

<figure class="wp-figure">
  <img src="/whitepapers/assets/35-translation-validation.svg" alt="Semantic preservation between compiler stages: Reference semantics or IR; Candidate lowering / optimization; Observable equivalence check. Compare permitted outcomes; Reject or investigate counterexamples." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/35-translation-validation.svg" aria-label="Open full-size SVG diagram for paper 35">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Consider a checked arithmetic expression lowered to a backend-specific intermediate form. The source has a defined value or failure outcome. Translation validation compares the candidate with a reference under explicit assumptions, including the overflow case. This is narrower than proving the entire compiler and must disclose which transformations and inputs are covered.

## Validation scope

Translation validation checks a specific translation rather than necessarily proving every compiler execution.

- **Design obligation:** Name source and target representations, observables and supported subset.
- **Failure mode:** A broad correctness claim may exceed the validator's modeled language.
- **Proposed evaluation:** List included and excluded constructs with test cases.


## Reference semantics

A reference model defines expected behavior independently of optimization.

- **Design obligation:** Use a small documented semantics or reference implementation with its own tests.
- **Failure mode:** Using the same erroneous lowering as the oracle can mask bugs.
- **Proposed evaluation:** Seed deliberate semantic mutations and verify detection.


## Observable behavior

Values, errors, effects and termination may be observable under the language contract.

- **Design obligation:** Define equivalence or refinement for permitted nondeterminism.
- **Failure mode:** Comparing exit codes alone may miss incorrect stdout or resource effects.
- **Proposed evaluation:** Use fixtures with distinct observable effects.


## Numeric lowering

Backend arithmetic can differ in overflow, shifts and conversion.

- **Design obligation:** Encode the specified arithmetic contract in validation obligations.
- **Failure mode:** Target undefined behavior can invalidate an otherwise plausible proof.
- **Proposed evaluation:** Check boundary values and candidate preconditions.


## Control flow

Branches, loops and exception edges influence observable behavior.

- **Design obligation:** Preserve valid paths and defined failure transitions.
- **Failure mode:** An optimization may remove a reachable cleanup path.
- **Proposed evaluation:** Compare control-flow examples with normal and exceptional exits.


## Memory and ownership

Transforms can alter allocation, alias and destruction structure.

- **Design obligation:** Require preservation of lifetime and effect obligations in the modeled subset.
- **Failure mode:** Eliminating storage can accidentally eliminate required cleanup.
- **Proposed evaluation:** Test moves, borrows and observable destructors.


## Concurrency boundary

Actor scheduling and external I/O can introduce nondeterminism.

- **Design obligation:** State the trace or refinement contract and environmental assumptions.
- **Failure mode:** Sequential equivalence cannot establish concurrent actor correctness.
- **Proposed evaluation:** Validate bounded message traces separately where supported.


## Solver limits

SMT or bounded tools may return unknown, timeout or unsupported.

- **Design obligation:** Treat unresolved obligations as unverified rather than success.
- **Failure mode:** A timeout interpreted as pass creates false evidence.
- **Proposed evaluation:** Test unsupported theories and enforced timeout outcomes.


## Counterexamples

A failed validation can identify inputs or traces distinguishing translations.

- **Design obligation:** Preserve minimized examples and add regressions at the correct layer.
- **Failure mode:** Discarding an unexplained counterexample can hide a compiler defect.
- **Proposed evaluation:** Replay each counterexample against reference and candidate.


## Compiler integration

Validators can run on selected IR transitions or release candidates.

- **Design obligation:** Pin validator and compiler versions and protect against stale cached results.
- **Failure mode:** Validation receipts may refer to a different candidate revision.
- **Proposed evaluation:** Change a candidate transform and require a fresh result.


## Cross-backend comparison

Differential testing can compare outputs without a complete formal model.

- **Design obligation:** Use independent oracle cases and account for target-specific permitted behavior.
- **Failure mode:** Agreement among backends can still be collectively wrong.
- **Proposed evaluation:** Include external or reference-semantic oracles.


## Evidence

A successful validation result is scoped to modeled semantics, candidate and assumptions.

- **Design obligation:** Publish coverage, unresolved results, exact revisions and executed guest tests.
- **Failure mode:** A validated arithmetic pass does not establish whole-compiler correctness.
- **Proposed evaluation:** Keep separate evidence for formal validation, host tests and target execution.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Bind receipts to source and compiler revisions, report unsupported cases, and separate host from guest execution.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 10](10-performance-and-conformance.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
