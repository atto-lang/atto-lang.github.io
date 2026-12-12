---
layout: whitepaper
title: "Safety-Critical Software Development with AttoLang"
permalink: /whitepapers/36-safety-critical.html
description: "Safety-critical engineering needs traceable requirements, restricted semantics and evidence, not a language marketing label."
---

# Safety-Critical Software Development with AttoLang

**Technical Papers · Paper 36 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Safety-critical engineering needs traceable requirements, restricted semantics and evidence, not a language marketing label.

## The AttoLang direction

Use explicit resource limits, typed errors and independently checked invariants within a documented subset. Maintain tool qualification, hazard analysis and change control appropriate to the domain.

<figure class="wp-figure">
  <img src="/whitepapers/assets/36-safety-critical.svg" alt="Assurance from hazards to target evidence: Hazards and requirements; Verified design and implementation; Target assurance case. Bound claims to assumptions; Independent evidence and review." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/36-safety-critical.svg" aria-label="Open full-size SVG diagram for paper 36">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Consider a controller that receives sensor readings, checks their validity and decides whether to command an actuator. Its safety requirements must name unacceptable outcomes, environmental assumptions and response deadlines. Ownership and checked arithmetic may reduce certain implementation hazards, but the complete controller still requires timing, hardware, integration and safety-case evidence.

## Hazard analysis

Safety-critical engineering begins with hazards and their consequences, not language selection.

- **Design obligation:** Identify hazardous states, credible fault scenarios and required mitigations.
- **Failure mode:** A type-safe implementation may still make an unsafe control decision.
- **Proposed evaluation:** Trace each identified hazard to a verifiable requirement.


## Requirements

Safety requirements need precise conditions and acceptable responses.

- **Design obligation:** Define invariants, timing limits and safe fallback behavior.
- **Failure mode:** A vague requirement may admit incompatible interpretations.
- **Proposed evaluation:** Use boundary and fault examples to validate requirement meaning.


## Ownership

Static lifetime and alias rules can reduce specific memory hazards.

- **Design obligation:** Identify the guarantees actually provided by the selected language subset and target.
- **Failure mode:** Unsafe foreign code can violate assumptions outside the checker.
- **Proposed evaluation:** Run negative ownership cases and review unsafe boundaries.


## Arithmetic

Control decisions can depend on bounded numeric values and unit conversions.

- **Design obligation:** Specify checked overflow, ranges, rounding and sensor validation.
- **Failure mode:** A valid integer type may still represent a physically invalid reading.
- **Proposed evaluation:** Test range, conversion and arithmetic boundaries.


## Scheduling

A deadline requires analysis of execution, blocking and interference.

- **Design obligation:** Define task priorities, resource bounds and timing assumptions for the target.
- **Failure mode:** Good sampled p99 latency is not a worst-case timing guarantee.
- **Proposed evaluation:** Measure representative paths and obtain separate timing analysis where required.


## Failure behavior

A safety response may require controlled degradation or a defined safe state.

- **Design obligation:** Specify behavior for missing, stale or invalid inputs and dependency failures.
- **Failure mode:** Automatic restart may be unsafe for an actuator with unknown state.
- **Proposed evaluation:** Inject sensor faults and verify defined safe responses.


## Redundancy

Multiple channels can improve fault tolerance under specific assumptions.

- **Design obligation:** Analyze independence, common-cause failures and decision logic.
- **Failure mode:** Redundant software may share the same design error.
- **Proposed evaluation:** Exercise correlated and independent faults separately.


## Compiler assurance

Compiler defects can invalidate properties established at source level.

- **Design obligation:** Use appropriate validation, qualified processes or other required assurance evidence.
- **Failure mode:** A verified source model may diverge from compiled machine behavior.
- **Proposed evaluation:** Execute boundary and fault fixtures on the actual target.


## Configuration

Toolchain, hardware, build flags and runtime settings form part of the assurance baseline.

- **Design obligation:** Pin and review changes with traceable evidence.
- **Failure mode:** A configuration change can invalidate earlier timing or safety conclusions.
- **Proposed evaluation:** Reproduce builds and compare configuration manifests.


## Verification independence

Independent review and diverse verification methods can reveal shared assumptions.

- **Design obligation:** Record who checked requirements, models and execution evidence under applicable process.
- **Failure mode:** Self-confirming tests may reuse an erroneous oracle.
- **Proposed evaluation:** Use independent reference cases and review counterexamples.


## Standards boundary

Applicable safety standards depend on domain and product context.

- **Design obligation:** Determine required processes, certification and qualified tools with responsible experts.
- **Failure mode:** A language feature or benchmark is not a certificate of compliance.
- **Proposed evaluation:** Map actual assurance artifacts to applicable requirements.


## Evidence

A safety case connects scoped claims to evidence and acknowledged residual risk.

- **Design obligation:** Preserve exact revisions, assumptions, fault coverage and unresolved gaps.
- **Failure mode:** A successful demonstration cannot certify an entire safety-critical product.
- **Proposed evaluation:** Require target-specific review, testing and applicable independent assessment.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Trace requirements to tests and proofs; obtain independent assessment before any certification claim.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 06](06-type-system-and-static-guarantees.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
