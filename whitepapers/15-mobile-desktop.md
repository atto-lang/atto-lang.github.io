---
layout: whitepaper
title: "Mobile and Desktop Applications"
permalink: /whitepapers/15-mobile-desktop.html
description: "Application logic should be portable even when user interfaces and lifecycles are platform-specific."
---

# Mobile and Desktop Applications

**Technical Papers · Paper 15 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Application logic should be portable even when user interfaces and lifecycles are platform-specific.

## The AttoLang direction

Keep actor-owned domain state separate from native UI adapters; model lifecycle cancellation, permissions, background limits and persistence explicitly.

<figure class="wp-figure">
  <img src="/whitepapers/assets/15-mobile-desktop.svg" alt="Portable application core and native host adapters: Portable actor application; Platform-specific adapter; OS UI and device services. Respect platform lifecycle; Test real target packaging." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/15-mobile-desktop.svg" aria-label="Open full-size SVG diagram for paper 15">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A desktop or mobile application uses a portable actor to maintain document state. The platform adapter receives user input, presents UI state and coordinates storage under the operating system's lifecycle rules. Rendering, file permissions, background execution and signing remain target concerns. The language should not imply that a shared application core makes every native integration portable.

## Application layers

Portable domain logic and platform UI integration have different dependencies.

- **Design obligation:** Keep domain actors behind explicit command and snapshot interfaces.
- **Failure mode:** Embedding OS-specific handles in portable state prevents migration.
- **Proposed evaluation:** Run the same domain fixtures with two target adapters.


## UI thread

Native UI toolkits often impose thread-affinity constraints.

- **Design obligation:** Dispatch UI work through the documented host adapter and keep expensive work off UI-critical paths.
- **Failure mode:** Updating UI state from an arbitrary worker can violate toolkit rules.
- **Proposed evaluation:** Exercise concurrent updates and verify thread policy.


## Lifecycle

Mobile and desktop hosts can suspend, resume or terminate applications.

- **Design obligation:** Define save, cancellation and restore behavior at lifecycle transitions.
- **Failure mode:** A background task may continue assuming resources remain available.
- **Proposed evaluation:** Suspend and resume during an in-flight operation.


## Storage

File paths, application containers and permission systems differ across OSes.

- **Design obligation:** Use target-specific storage adapters with explicit authorization and errors.
- **Failure mode:** A desktop path assumption can fail in a mobile sandbox.
- **Proposed evaluation:** Test granted, denied and unavailable storage.


## Networking

Connectivity, background transfer and platform policy vary by target.

- **Design obligation:** Expose cancellation, timeouts and retry contracts without assuming continuous connectivity.
- **Failure mode:** A suspended application may miss a network completion.
- **Proposed evaluation:** Test offline transitions and late replies.


## Resource usage

Battery, memory and thermal constraints matter on mobile devices.

- **Design obligation:** Measure idle activity, wakeups and bounded queue behavior.
- **Failure mode:** A busy polling loop may drain power or trigger throttling.
- **Proposed evaluation:** Compare idle, active and suspended workloads.


## Native interop

Foreign UI and device APIs may retain callbacks or handles.

- **Design obligation:** Specify ownership and lifetime across FFI boundaries.
- **Failure mode:** A callback can access released application state.
- **Proposed evaluation:** Test callback teardown and application closure.


## AOT and dynamic code

Platform packaging and code-loading policies constrain execution models.

- **Design obligation:** Document supported AOT or other deployment modes per target.
- **Failure mode:** A desktop hot-loading design may not be permitted on a mobile target.
- **Proposed evaluation:** Build and run under the actual target policy.


## Accessibility

Native UI integration needs platform accessibility semantics.

- **Design obligation:** Expose labels, focus and state changes through appropriate toolkit facilities.
- **Failure mode:** A custom visual component may be unusable with assistive technology.
- **Proposed evaluation:** Test keyboard, screen-reader and relevant mobile navigation.


## Distribution

Signing, package manifests and store review are distinct from language compilation.

- **Design obligation:** Keep target build and release receipts separate from core-library tests.
- **Failure mode:** A successful compiler run may not create an installable application.
- **Proposed evaluation:** Install and launch the packaged artifact on a supported device.


## Updates

Application upgrades may change durable state and protocol versions.

- **Design obligation:** Provide compatible migrations and recovery behavior.
- **Failure mode:** Replacing a binary may leave unreadable application state.
- **Proposed evaluation:** Upgrade from historical persisted fixtures.


## Evidence

Portability claims need actual target execution and packaging results.

- **Design obligation:** Record device, OS version, ABI, toolchain and supported capabilities.
- **Failure mode:** An emulator or host unit test alone does not certify all native devices.
- **Proposed evaluation:** Publish per-target positive and negative execution receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test lifecycle interruption, offline recovery, startup and device resource usage on actual devices.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 05](05-portable-aot-and-backends.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
