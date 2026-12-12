---
layout: whitepaper
title: "AttoIndex: Compiler-Native Intelligence for Humans and AI"
permalink: /whitepapers/53-atto-index-rs.html
description: "Instead of reconstructing semantics with grep, AttoIndex consumes facts from compatible compilers and stores them in incremental SQLite. Queries include paths, callers, effects, actors, slices, impact and token-budgeted context."
---

# AttoIndex: Compiler-Native Intelligence for Humans and AI

**Technical Papers · Paper 53 · Version 0.3 · 11 December 2026**  
**Status:** Development tooling overview; source-reported historical evidence, not release qualification.

## The thesis

Instead of reconstructing semantics with grep, AttoIndex consumes facts from compatible compilers and stores them in incremental SQLite. Queries include paths, callers, effects, actors, slices, impact and token-budgeted context.

## The AttoLang direction

Facts carry explicit coverage gaps and EXACT/MAY/UNKNOWN edge certainty. Structural paths are not feasibility proofs. The Rust host exposes a typed stdio MCP interface; compiler producers, linked-package invalidation and full backend parity remain qualification work. Static facts and runtime evidence have separate stores and snapshots.

<figure class="wp-figure">
  <img src="/whitepapers/assets/53-atto-index-rs.svg" alt="From compiler facts to bounded queries: Compiler fact producer; Revisioned SQLite snapshot; Typed query consumer. Certainty and coverage are explicit; Runtime evidence remains separate." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/53-atto-index-rs.svg" aria-label="Open full-size SVG diagram for paper 53">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Imagine a developer investigating whether an actor handler can reach a blocking I/O operation. A query should return the relevant call edges, their certainty, the revision and any known coverage gaps. It should not claim a runtime path was executed simply because a static structural path exists.

## Producer contract

Compiler-emitted facts are more useful when their schema is versioned.

- **Design or comparison obligation:** Record producer identity, schema version, target and source revision for each ingest.
- **Failure mode:** Facts from incompatible schema versions are silently combined.
- **Proposed evaluation:** Use fixtures that exercise compatible and incompatible producers.


## Symbol identity

A display name is insufficient to distinguish overloads, packages and lexical scopes.

- **Design or comparison obligation:** Use stable symbol identities scoped to the documented source snapshot.
- **Failure mode:** Two unrelated symbols collapse into one graph vertex.
- **Proposed evaluation:** Index repeated names in distinct scopes and compare identities.


## Edge certainty

The described index distinguishes EXACT, MAY and UNKNOWN relationships.

- **Design or comparison obligation:** Expose the certainty and coverage gap in query output rather than converting every edge to a fact of execution.
- **Failure mode:** A MAY edge is presented as a guaranteed call.
- **Proposed evaluation:** Verify typed results retain uncertainty across graph traversals.


## Snapshot consistency

A query spanning several files should observe one coherent index revision.

- **Design or comparison obligation:** Use a transaction or equivalent snapshot boundary for an ingest and its readers.
- **Failure mode:** A query joins partially updated facts from different revisions.
- **Proposed evaluation:** Interleave a reader and an update and check snapshot identity.


## Incremental invalidation

Changing a declaration can affect consumers outside the changed file.

- **Design or comparison obligation:** Invalidate dependent facts using declared dependency information.
- **Failure mode:** An unchanged caller retains obsolete target information.
- **Proposed evaluation:** Edit an exported signature and compare incremental and clean results.


## Linked packages

Workspace packages can have dependencies outside an individual source directory.

- **Design or comparison obligation:** Track the resolved package identity and relevant dependency revisions.
- **Failure mode:** An index appears fresh although a linked package changed.
- **Proposed evaluation:** Exercise dependency-only edits and verify coverage reporting.


## Effects queries

A graph of potential effects is useful for code review but is not a proof of all execution paths.

- **Design or comparison obligation:** Represent direct and transitive effect evidence together with unknown edges.
- **Failure mode:** An absent edge is misread as proof of purity.
- **Proposed evaluation:** Test an opaque external call and an explicitly pure fixture.


## Actor queries

An actor graph may include message producers, handlers and protocol relationships.

- **Design or comparison obligation:** Distinguish declared relationships from possible and observed dispatch.
- **Failure mode:** A declared handler is mistaken for a runtime delivery receipt.
- **Proposed evaluation:** Compare static graph output with separately collected execution events.


## Slice and impact

A dependency slice is useful for determining candidate review scope.

- **Design or comparison obligation:** Document traversal direction, bounds and treatment of uncertain edges.
- **Failure mode:** A truncated traversal is presented as complete.
- **Proposed evaluation:** Construct a branching graph that exceeds the query limit.


## Context budgeting

A token-budgeted result should preserve the most relevant provenance and gaps.

- **Design or comparison obligation:** Return explicit truncation and stable continuation information when supported.
- **Failure mode:** A concise result loses the caveat needed to interpret it.
- **Proposed evaluation:** Query a large fixture under several budgets and inspect omissions.


## Typed interface

A structured stdio interface is useful to tools that can validate response schemas.

- **Design or comparison obligation:** Treat interface compatibility, input bounds and error reporting as release criteria.
- **Failure mode:** Malformed requests interrupt the host or produce ambiguous results.
- **Proposed evaluation:** Run protocol fixtures with invalid inputs and bounded output expectations.


## Qualification

Historical host tests are distinct from current producer and release evidence.

- **Design or comparison obligation:** Repeat locked tests, fresh compiler ingest, clean versus incremental equality and supported query fixtures.
- **Failure mode:** A historical receipt is treated as proof of current compiler integration.
- **Proposed evaluation:** Record exact revisions and actual execution, separately for every producer.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

The README records a November 29 baseline of 66 host tests on main cc8f790, not current-head CI or full guest parity. Reproduce with locked cargo tests and fixture ingest/parity; verify fresh producer output and clean-versus-incremental equality. See [AttoIndex source and status](https://github.com/atto-lang/atto-index.rs) and [release acceptance criteria](https://github.com/atto-lang/atto-index.rs/blob/main/docs/ACCEPTANCE.md). The [historical baseline revision](https://github.com/atto-lang/atto-index.rs/tree/cc8f790) is identified in the source README.

**Evidence boundary:** Historical host receipts do not certify current compiler integration, guest execution or release readiness.

Related foundation: [Paper 02](02-compiler-architecture.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
