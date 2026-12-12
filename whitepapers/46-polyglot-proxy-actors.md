---
layout: whitepaper
title: "Cross-Language Proxy Actors and Polyglot Computing"
permalink: /whitepapers/46-polyglot-proxy-actors.html
description: "An actor boundary can be a stable integration contract across languages without requiring shared memory."
---

# Cross-Language Proxy Actors and Polyglot Computing

**Technical Papers · Paper 46 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

An actor boundary can be a stable integration contract across languages without requiring shared memory.

## The AttoLang direction

Use typed versioned messages, explicit encoding, capability checks, deadlines and bounded in-flight requests. External processes retain their own memory and failure domains.

<figure class="wp-figure">
  <img src="/whitepapers/assets/46-polyglot-proxy-actors.svg" alt="Explicit foreign-language actor boundaries: AttoLang protocol; Proxy and ABI adapter; Foreign runtime or service. Validate representations; Reconcile errors and lifetimes." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/46-polyglot-proxy-actors.svg" aria-label="Open full-size SVG diagram for paper 46">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An actor requests a calculation from a foreign-language library. A proxy converts the typed request into the library's accepted representation and maps the result back into the actor protocol. If the foreign library retains a callback, the proxy must keep its context alive until release. If the foreign call blocks, scheduling isolation may be necessary.

## Boundary definition

A proxy represents a foreign capability behind an actor protocol.

- **Design obligation:** Specify permitted operations, payload types and outcomes.
- **Failure mode:** A generic foreign handle may expose more authority than intended.
- **Proposed evaluation:** Test allowed and denied operations.


## Representation

Foreign types may differ in size, alignment, ownership and error conventions.

- **Design obligation:** Use a documented ABI or serialized protocol with validated conversions.
- **Failure mode:** Blind pointer or integer conversion can lose meaning or safety.
- **Proposed evaluation:** Round-trip boundary values and malformed inputs.


## Lifetime

Foreign code can retain memory or callbacks after the initiating call returns.

- **Design obligation:** Specify retention, release and ownership transfer explicitly.
- **Failure mode:** A proxy can free context while a callback remains live.
- **Proposed evaluation:** Exercise delayed callbacks and cancellation.


## Concurrency

Foreign runtimes and libraries may impose threading rules.

- **Design obligation:** Dispatch through the required execution context and serialize calls where necessary.
- **Failure mode:** Calling a thread-affine API from an arbitrary actor worker can fail.
- **Proposed evaluation:** Test parallel calls and required thread policy.


## Blocking work

A foreign call may block even if the proxy interface is asynchronous.

- **Design obligation:** Isolate blocking work or use supported nonblocking integration with bounded resources.
- **Failure mode:** A blocking call may monopolize the actor scheduler.
- **Proposed evaluation:** Run slow foreign work alongside unrelated actor requests.


## Error mapping

Foreign exceptions, status codes and failures need a precise mapping.

- **Design obligation:** Preserve meaningful errors and distinguish transport failure from business rejection.
- **Failure mode:** A generic success or failure can erase important outcomes.
- **Proposed evaluation:** Trigger representative foreign error paths.


## Cancellation

A caller may cancel before foreign work actually stops.

- **Design obligation:** Define whether cancellation is supported and reconcile late completion.
- **Failure mode:** Releasing resources immediately can race with continued foreign execution.
- **Proposed evaluation:** Cancel at initiation, execution and completion points.


## Process isolation

In-process FFI and external service proxies have different trust and failure domains.

- **Design obligation:** Use separate processes where stronger isolation is required.
- **Failure mode:** Native corruption can affect every co-located actor.
- **Proposed evaluation:** Compare process crash with recoverable foreign errors.


## Data transfer

Local adapters may move or copy buffers; remote adapters require portable encoding.

- **Design obligation:** Check domain compatibility, size and lifetime before claiming zero-copy.
- **Failure mode:** A process pointer is not valid in another address space.
- **Proposed evaluation:** Test large and small payload paths and inspect copied bytes.


## Versioning

Foreign libraries may change ABI, behavior and required capabilities.

- **Design obligation:** Pin compatible versions and verify adapter contracts on upgrade.
- **Failure mode:** An unchanged function name may conceal incompatible behavior.
- **Proposed evaluation:** Run historical contract cases with new library versions.


## Resource accounting

Foreign execution still consumes memory, CPU and external resources.

- **Design obligation:** Attribute usage and apply finite concurrency and queue limits.
- **Failure mode:** An unbounded proxy can overwhelm its foreign dependency.
- **Proposed evaluation:** Saturate calls and inspect resource and rejection outcomes.


## Evidence

Interop support requires actual foreign-runtime integration tests.

- **Design obligation:** Record foreign version, ABI, platform and executed positive and negative cases.
- **Failure mode:** A stub proxy test cannot demonstrate real FFI behavior.
- **Proposed evaluation:** Run end-to-end guest and foreign adapter tests for each target.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test schema evolution, malformed input rejection, cancellation and delivery behavior across independently built SDKs.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
