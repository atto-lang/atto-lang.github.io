---
layout: whitepaper
title: "AttoLang and Vert.x: Reactive Applications"
permalink: /whitepapers/63-vs-vertx.html
description: "Vert.x uses event-driven execution and asynchronous APIs; Atto proposes actor-owned state and explicit suspension boundaries."
---

# AttoLang and Vert.x: Reactive Applications

**Technical Papers · Paper 63 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Vert.x uses event-driven execution and asynchronous APIs; Atto proposes actor-owned state and explicit suspension boundaries.

## The AttoLang direction

Compare event-loop blocking constraints, worker pools, backpressure, deployment, failure propagation and isolation. Both need sound external I/O handling.

<figure class="wp-figure">
  <img src="/whitepapers/assets/63-vs-vertx.svg" alt="Event-driven services and execution contexts: Vert.x event loops and worker contexts; AttoLang actor execution design; Equivalent asynchronous service. Context affinity and event-driven I/O; Ownership, mailboxes and bounded work." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/63-vs-vertx.svg" aria-label="Open full-size SVG diagram for paper 63">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Build an asynchronous HTTP service that validates requests, performs a short computation and waits for a slow dependency. Compare an idiomatic Vert.x implementation with an actually available AttoLang implementation. Use the same request deadlines, concurrency budget and error policy.

## Execution model

Vert.x uses event-driven execution with event-loop and worker contexts.

- **Design or comparison obligation:** Name the context and thread-affinity rules for every stage in each implementation.
- **Failure mode:** Blocking work stalls a context that is expected to remain responsive.
- **Proposed evaluation:** Introduce a controlled slow operation and measure unrelated request delay.


## Service organization

Verticles are useful deployment and organization units in Vert.x applications.

- **Design or comparison obligation:** Distinguish verticle lifecycle from the proposed state-owning actor lifecycle.
- **Failure mode:** A deployment unit is assumed to have the same state semantics as an actor.
- **Proposed evaluation:** Exercise startup, shutdown and multiple instances.


## Event bus

The Vert.x event bus supports messaging patterns including request-reply and publish-subscribe.

- **Design or comparison obligation:** Match the messaging pattern, addressing and delivery assumptions.
- **Failure mode:** A broadcast is compared with a single-recipient message.
- **Proposed evaluation:** Record actual recipients and request completion.


## Context affinity

Execution context affects how callbacks access local state.

- **Design or comparison obligation:** Document which callbacks may run concurrently and how state is protected.
- **Failure mode:** A callback mutates data outside the expected context.
- **Proposed evaluation:** Stress callback completion from different execution paths.


## Blocking work

Worker execution is relevant when a dependency does not offer nonblocking operations.

- **Design or comparison obligation:** Use equal worker budgets and explicit overload handling.
- **Failure mode:** An unbounded worker queue hides slow dependency pressure.
- **Proposed evaluation:** Saturate the worker budget and observe rejection and latency.


## Backpressure

Reactive streams and application-level admission can constrain outstanding work.

- **Design or comparison obligation:** Compare capacity in bytes and operations with documented pause or rejection behavior.
- **Failure mode:** A successful enqueue is mistaken for completed work.
- **Proposed evaluation:** Track offered, admitted and completed requests.


## Error propagation

Asynchronous failures need explicit translation into application responses.

- **Design or comparison obligation:** Match timeout, dependency error and invalid-input behavior.
- **Failure mode:** An exception disappears into an unobserved asynchronous result.
- **Proposed evaluation:** Inject each failure and inspect response and cleanup.


## Cancellation

Cancellation semantics depend on the actual operation and library.

- **Design or comparison obligation:** Specify whether upstream cancellation stops underlying work or only discards its result.
- **Failure mode:** A timed-out request continues to occupy resources.
- **Proposed evaluation:** Cancel during I/O and verify outstanding-operation counts.


## Data ownership

Framework context discipline and language ownership address different dimensions of safety.

- **Design or comparison obligation:** Compare safe payload sharing, mutation and copying under equivalent requirements.
- **Failure mode:** An unsafe shared buffer produces an apparent throughput advantage.
- **Proposed evaluation:** Check payload lifetime and independent request results.


## Network integration

Vert.x provides mature networking and protocol libraries.

- **Design or comparison obligation:** Compare concrete HTTP and client behavior with the named AttoLang implementation.
- **Failure mode:** An incomplete protocol implementation is compared with a production-ready stack.
- **Proposed evaluation:** Exercise headers, connection reuse and dependency errors.


## Observability

Event-loop delay, worker saturation and request latency describe different symptoms.

- **Design or comparison obligation:** Collect metrics at equivalent service boundaries.
- **Failure mode:** Only average request latency is reported despite stalled contexts.
- **Proposed evaluation:** Report queue depth and latency percentiles under burst and steady traffic.


## Evidence

A framework comparison needs actual versions, libraries and workload traces.

- **Design or comparison obligation:** Publish correctness and runtime evidence separately from architectural goals.
- **Failure mode:** A hypothetical actor scheduler is credited with measured performance.
- **Proposed evaluation:** Run each available target and mark unsupported scenarios.

## Event-loop responsiveness and ownership are separate properties

Vert.x offers an established reactive application architecture. An event loop can multiplex independent work efficiently, while Atto's proposed actor model adds explicit ownership and lifecycle contracts. A useful comparison examines whether application handlers preserve the required state and scheduling boundaries, not merely how many callbacks or actors can be created.

Consider an HTTP endpoint that validates a request, submits a database operation and produces a response. A slow blocking foreign call on an event-loop or shared carrier can delay unrelated requests. Both implementations need an appropriate bounded execution context for work that cannot be performed nonblockingly. Moving a call to another executor does not eliminate its queue, memory or cancellation obligations.

Suppose a dependency accepts at most 32 outstanding requests. Under an equivalent comparison, both implementations enforce that limit and specify what happens to the next arrival: bounded wait, rejection or another explicitly allowed outcome. An unbounded worker pool is not an equivalent alternative.

Evaluate event-bus or actor messages with matched payload size, ordering scope, validation and failure behavior. Include synchronous blocking, full queues, lost replies, delayed callbacks and shutdown during pending I/O. Measure per-class deadline attainment, event-loop or carrier delay, in-flight work, memory, copied bytes and completed operations. Test actual runtime behavior and independently check guest ownership disposition rather than assuming a successful reactive host fixture proves it.

See [Paper 07](07-execution-context-and-scheduling.html), [Paper 41](41-backpressure.html) and [Paper 46](46-polyglot-proxy-actors.html). No measured relative advantage is asserted.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Vert.x Core manual](https://vertx.io/docs/vertx-core/java/)

## What would establish the claim?

Compare equivalent HTTP and message workloads, queue delay and blocking isolation.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 11](11-async-programming-and-structured-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
