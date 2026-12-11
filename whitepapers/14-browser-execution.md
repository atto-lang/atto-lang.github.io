---
layout: whitepaper
title: "AttoLang in the Browser"
permalink: /whitepapers/14-browser-execution.html
description: "The browser is a useful constrained target, not a proof of the entire language. WebAssembly and Web Workers offer distinct execution and communication boundaries."
---

# AttoLang in the Browser

**Technical Papers · Paper 14 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

The browser is a useful constrained target, not a proof of the entire language. WebAssembly and Web Workers offer distinct execution and communication boundaries.

## The AttoLang direction

Use a documented guest ABI, bounded message transport and explicit host capabilities. Workers are not an operating-system security sandbox.

<figure class="wp-figure">
  <img src="/whitepapers/assets/14-browser-execution.svg" alt="Browser compiler and isolated guest execution: Source editor; Browser-hosted compiler; Guest Wasm and capabilities. Compiler execution is distinct; Guest support is subset-specific." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/14-browser-execution.svg" aria-label="Open full-size SVG diagram for paper 14">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

In a browser playground, a user supplies source text to a browser-hosted compiler. The compiler may emit a separate WebAssembly guest module for supported programs. A successful compiler invocation is not itself guest execution; the emitted module must be instantiated and its observable output checked. Browser services such as fetch and storage require explicitly mediated capabilities.

## Execution layers

A browser-hosted compiler and its emitted guest module are different artifacts.

- **Design obligation:** Track compiler identity, guest identity and ABI separately.
- **Failure mode:** A compiler demo may display success without actually running the guest.
- **Proposed evaluation:** Instantiate emitted modules and compare return or stdout with an oracle.


## Language subset

A browser compiler may intentionally support only part of the language.

- **Design obligation:** Document accepted constructs and diagnostics for unsupported forms.
- **Failure mode:** A syntax preview can be mistaken for executable support.
- **Proposed evaluation:** Run explicit positive and negative source fixtures.


## Worker lifecycle

Browser workers can keep expensive compilation or execution off the UI thread.

- **Design obligation:** Define initialization, message protocol, cancellation and termination.
- **Failure mode:** An unresponsive worker can leave a stale job marked running.
- **Proposed evaluation:** Cancel and replace a worker during a bounded test.


## Memory model

WebAssembly memory has explicit bounds and target-specific growth behavior.

- **Design obligation:** Validate shared views and resource limits; distinguish allocation from reclamation.
- **Failure mode:** A growable memory view may become stale after growth.
- **Proposed evaluation:** Test memory growth, invalid ranges and exhaustion.


## Actor semantics

Worker-based actors are one possible target implementation.

- **Design obligation:** Specify message encoding, admission, completion and lifecycle for the supported subset.
- **Failure mode:** A worker-per-actor design does not imply native runtime parity.
- **Proposed evaluation:** Run multiple actors with positive and negative communication fixtures.


## Capabilities

Browser networking and storage are mediated by host APIs and origin policy.

- **Design obligation:** Expose only the approved capability contract to guests and handle denial explicitly.
- **Failure mode:** A guest may assume a native filesystem or unrestricted socket exists.
- **Proposed evaluation:** Test permitted, denied and unavailable browser services.


## Isolation boundary

WebAssembly and worker separation have defined limits.

- **Design obligation:** Do not treat a worker as an independent OS sandbox or complete tenant-security boundary.
- **Failure mode:** A host integration can expose excessive authority despite guest memory isolation.
- **Proposed evaluation:** Audit capability interfaces and run denial fixtures.


## Resource limits

Compilation and guest execution consume memory, time and browser resources.

- **Design obligation:** Bound input, output, workers and operation duration as appropriate.
- **Failure mode:** A long-running guest can degrade page responsiveness.
- **Proposed evaluation:** Exercise resource limits and confirm clean cancellation.


## I/O and async

Browser operations often complete asynchronously and can fail due to policy or connectivity.

- **Design obligation:** Model request lifetime, cancellation and terminal error distinctly.
- **Failure mode:** A cancelled operation may still produce a late callback.
- **Proposed evaluation:** Test delayed completion after cancellation.


## Portability

Browser, Node and native targets can have different available facilities.

- **Design obligation:** Keep portable language semantics distinct from target-specific adapters.
- **Failure mode:** An executable browser subset may be advertised as full language support.
- **Proposed evaluation:** Compare shared fixtures while recording unsupported capabilities.


## Artifact provenance

A public compiler binary is part of a release with specific source and toolchain identity.

- **Design obligation:** Record digest, ABI, supported subset and guest test results.
- **Failure mode:** A changed compiler artifact may invalidate earlier execution receipts.
- **Proposed evaluation:** Verify exact artifact identity before reproducing tests.


## Evidence

A browser release needs real guest execution and browser integration checks.

- **Design obligation:** Separate compilation, module validation, execution and UI behavior in reports.
- **Failure mode:** Simulated output or a host-only test cannot establish guest semantics.
- **Proposed evaluation:** Use exact-revision Node and real-browser guest receipts where applicable.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Run real browser guests against the published compiler contract; measure startup, memory and message costs.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
