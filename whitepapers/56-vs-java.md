---
layout: whitepaper
title: "AttoLang and Java: AOT, Tasks and Memory"
permalink: /whitepapers/56-vs-java.html
description: "Java offers a mature VM ecosystem, virtual threads and managed memory. Atto's design emphasizes portable AOT, explicit ownership and actor boundaries."
---

# AttoLang and Java: AOT, Tasks and Memory

**Technical Papers · Paper 56 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Java offers a mature VM ecosystem, virtual threads and managed memory. Atto's design emphasizes portable AOT, explicit ownership and actor boundaries.

## The AttoLang direction

Compare managed and native configurations separately, including startup, throughput, warmup, interop and libraries. A Java backend does not itself establish zero host GC.

<figure class="wp-figure">
  <img src="/whitepapers/assets/56-vs-java.svg" alt="Managed and native deployment trade-offs: Java VM and virtual threads; AttoLang actor and AOT design; Equivalent application scenarios. Record JVM and collector settings; Separate guest from host allocation." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/56-vs-java.svg" aria-label="Open full-size SVG diagram for paper 56">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Compare a service that accepts concurrent requests, performs bounded CPU work and waits on an external dependency. Use a Java virtual-thread configuration, and where appropriate a separate native-image configuration, against a specified AttoLang target. Keep request deadlines and resource bounds equivalent.

## Task model

Java virtual threads make thread-per-task designs practical for many blocking workloads.

- **Design or comparison obligation:** Distinguish virtual threads, platform threads and actor execution contexts.
- **Failure mode:** A thread is treated as equivalent to a state-owning actor.
- **Proposed evaluation:** Record tasks, scheduler activity and completion semantics.


## Isolation

Java permits shared objects with synchronization and concurrency libraries.

- **Design or comparison obligation:** Compare a safe state-owning Java design rather than assuming unsynchronized sharing.
- **Failure mode:** One program benefits from removing a required coordination step.
- **Proposed evaluation:** Exercise concurrent state transitions and check invariants.


## Blocking operations

The behavior of blocking depends on the operation and runtime configuration.

- **Design or comparison obligation:** Identify I/O paths and measure worker occupancy instead of assuming no blocking.
- **Failure mode:** A long-running native or CPU-bound operation is hidden behind a task API.
- **Proposed evaluation:** Mix short I/O tasks with long operations.


## Managed heap

Java provides managed memory, with different collectors and configuration choices.

- **Design or comparison obligation:** Record heap, collector and allocation statistics for each managed execution.
- **Failure mode:** A guest ownership policy is confused with zero host garbage collection.
- **Proposed evaluation:** Inspect both runtime and guest memory measures.


## Native image

GraalVM Native Image compiles a closed-world application to a native executable with its own runtime characteristics.

- **Design or comparison obligation:** Evaluate JVM and native image separately with documented configuration.
- **Failure mode:** AOT is assumed to eliminate all managed allocation or collection.
- **Proposed evaluation:** Measure allocation and collection behavior in the actual executable.


## Startup

JIT warmup, initialization and native executable startup are distinct factors.

- **Design or comparison obligation:** Measure cold start, warmup and steady state with repeatable conditions.
- **Failure mode:** A cold JVM result is compared only with a warmed native process.
- **Proposed evaluation:** Report time to first successful request and steady-state measurements.


## Reflection and interop

Dynamic behavior and foreign interfaces can constrain native-image configuration.

- **Design or comparison obligation:** Document reflection metadata, native libraries and adapter obligations.
- **Failure mode:** One artifact omits an application feature to simplify deployment.
- **Proposed evaluation:** Run the same feature and boundary tests.


## Allocation elimination

Escape analysis and representation can reduce allocation in particular workloads.

- **Design or comparison obligation:** Compare generated artifacts or measured allocation rather than assuming an optimization occurred.
- **Failure mode:** A source-level allocation is counted as an unavoidable runtime allocation.
- **Proposed evaluation:** Profile temporary and retained objects.


## Errors and cancellation

Java exceptions and task cancellation mechanisms differ from proposed actor failure semantics.

- **Design or comparison obligation:** Map the application-level outcome and cleanup requirements explicitly.
- **Failure mode:** A caught exception is mistaken for completion of all owned work.
- **Proposed evaluation:** Inject task failure and cancellation and inspect terminal state.


## Libraries

Java's mature library ecosystem is relevant to delivery and maintenance.

- **Design or comparison obligation:** Include equivalent persistence, networking and observability dependencies.
- **Failure mode:** A minimal example omits costly integrations.
- **Proposed evaluation:** Measure implementation and integration effort.


## Footprint

Artifact size, heap, native memory and startup resources are different measures.

- **Design or comparison obligation:** Report each independently with the target and runtime configuration.
- **Failure mode:** Only packaged bytes are reported as total memory cost.
- **Proposed evaluation:** Measure a running service at idle and load.


## Evidence

A Java backend or AOT artifact does not establish identical semantics across targets.

- **Design or comparison obligation:** Pin compiler, runtime, collector, flags and guest tests.
- **Failure mode:** Host-runtime behavior is generalized to every Atto backend.
- **Proposed evaluation:** Publish per-target correctness and performance receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Java virtual threads](https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html)
- [GraalVM Native Image overview](https://docs.oracle.com/en/graalvm/jdk/24/docs/overview/)

## What would establish the claim?

Measure equivalent JVM and AOT configurations, report heap and collector settings and guest semantics.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 05](05-portable-aot-and-backends.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
