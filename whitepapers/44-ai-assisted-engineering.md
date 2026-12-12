---
layout: whitepaper
title: "A Programming Language for AI-Assisted Software Engineering"
permalink: /whitepapers/44-ai-assisted-engineering.html
description: "AI-generated code needs reliable verification more than persuasive explanations."
---

# A Programming Language for AI-Assisted Software Engineering

**Technical Papers · Paper 44 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

AI-generated code needs reliable verification more than persuasive explanations.

## The AttoLang direction

Explicit effects, ownership, stable diagnostics and compiler facts can make candidate changes easier to inspect mechanically. Agents should receive evidence and uncertainty, not broad permission to rewrite code.

<figure class="wp-figure">
  <img src="/whitepapers/assets/44-ai-assisted-engineering.svg" alt="Evidence-driven AI-assisted development: Specification and constraints; AI proposal and compiler feedback; Review and executed evidence. Static checks reduce some errors; Human intent and evidence remain essential." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/44-ai-assisted-engineering.svg" aria-label="Open full-size SVG diagram for paper 44">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An assistant proposes a change to an actor's reservation handler. The compiler checks types and ownership, but the generated code may still reserve the wrong quantity or mishandle a duplicate. The intended invariant, negative cases and an independent test oracle must be supplied separately. An assistant's confident explanation is not a verification receipt.

## Intent specification

Generated code needs a clear problem statement and acceptance criteria.

- **Design obligation:** Express domain invariants, allowed effects and failure outcomes before synthesis.
- **Failure mode:** A syntactically correct solution can satisfy the wrong requirement.
- **Proposed evaluation:** Use examples distinguishing the intended and plausible wrong behavior.


## Semantic feedback

Structured diagnostics expose compiler facts to tools and developers.

- **Design obligation:** Include location, relevant type or ownership state and stable diagnostic category.
- **Failure mode:** A vague error can lead an assistant to remove a necessary check.
- **Proposed evaluation:** Test diagnostics on intentionally invalid programs.


## Type-directed generation

Types can constrain admissible expressions and message payloads.

- **Design obligation:** Prefer generated candidates that satisfy explicit interfaces and effects.
- **Failure mode:** A valid type may not enforce a business invariant.
- **Proposed evaluation:** Require domain tests in addition to type checking.


## Ownership guidance

Move and borrow rules can constrain generated memory operations.

- **Design obligation:** Preserve ownership contracts instead of suppressing diagnostics.
- **Failure mode:** An assistant may introduce copying or unsafe conversion to silence errors.
- **Proposed evaluation:** Test invalid aliases and resource usage.


## Protocol design

Actor interactions involve legal message sequences and outcomes.

- **Design obligation:** Specify protocol states, admission and reconciliation requirements.
- **Failure mode:** Type-correct commands may still arrive in the wrong state.
- **Proposed evaluation:** Generate protocol traces with negative transitions.


## Code indexing

A semantic index can provide definitions, references and dependency relationships.

- **Design obligation:** Pin indexed source revision and distinguish resolved facts from suggestions.
- **Failure mode:** Stale index data may describe a different API.
- **Proposed evaluation:** Modify a declaration and verify index freshness.


## Tool permissions

AI-assisted tooling may interact with files, build systems and repositories.

- **Design obligation:** Limit actions to authorized scope and review sensitive changes.
- **Failure mode:** An untrusted repository instruction may attempt to redirect actions.
- **Proposed evaluation:** Use benign test inputs containing misleading instructions and check boundaries.


## Test generation

An assistant can propose tests but may share assumptions with its implementation.

- **Design obligation:** Use independently specified oracles and mutation-sensitive negative cases.
- **Failure mode:** Tests can merely restate the generated bug.
- **Proposed evaluation:** Introduce deliberate defects and verify tests fail.


## Formal methods

A tool can help formulate invariants or proof obligations.

- **Design obligation:** Run the actual verifier and inspect assumptions and unresolved goals.
- **Failure mode:** A generated proof-shaped explanation may not be valid.
- **Proposed evaluation:** Check proof artifacts with an independent tool.


## Review

Generated changes require semantic review proportional to risk.

- **Design obligation:** Review scope, concurrency, error paths and integration contracts.
- **Failure mode:** A small textual diff may change a critical invariant.
- **Proposed evaluation:** Compare before and after observable behavior and trace effects.


## Reproducibility

Build and test evidence must identify the evaluated source revision.

- **Design obligation:** Capture toolchain, fixture, environment and actual outputs.
- **Failure mode:** A test receipt from an older branch may not cover the current change.
- **Proposed evaluation:** Verify exact-head execution and stale-result rejection.


## Evidence

AI-assisted productivity and correctness are separate measurable outcomes.

- **Design obligation:** Evaluate time, defect rate, review burden and acceptance criteria under comparable tasks.
- **Failure mode:** A faster generated patch may create more downstream rework.
- **Proposed evaluation:** Run controlled comparisons and disclose uncertainty and limitations.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Evaluate fixed tasks on correctness, regressions, token use and human review effort; avoid claiming agent productivity without controlled trials.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 06](06-type-system-and-static-guarantees.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
