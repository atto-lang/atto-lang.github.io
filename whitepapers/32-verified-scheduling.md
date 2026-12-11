---
layout: whitepaper
title: "Formally Verified Actor Scheduling"
permalink: /whitepapers/32-verified-scheduling.html
description: "A scheduler must preserve actor turn semantics even when wakeups, cancellation and message admission race."
---

# Formally Verified Actor Scheduling

**Technical Papers · Paper 32 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A scheduler must preserve actor turn semantics even when wakeups, cancellation and message admission race.

## The AttoLang direction

Model task states, queue reservations and generations. Prove single activation and exactly-once internal terminal transitions under stated assumptions; fairness needs a distinct liveness model.

<figure class="wp-figure">
  <img src="/whitepapers/assets/32-verified-scheduling.svg" alt="Scheduler safety and progress: Ready actors; Scheduling ownership and workers; Execution and rescheduling. At most one active turn where required; Progress under explicit assumptions." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/32-verified-scheduling.svg" aria-label="Open full-size SVG diagram for paper 32">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Two workers observe a ready actor while another producer sends a message. The scheduler must select an execution owner without allowing two incompatible turns at once. If the actor becomes idle, a concurrent enqueue must not lose the wakeup. These are safety obligations; fairness and eventual service additionally depend on scheduler and workload assumptions.

## State model

An actor may be idle, ready, running, suspended or closing under a defined runtime contract.

- **Design obligation:** Specify permitted state changes and who performs them.
- **Failure mode:** An invalid state transition can make an actor unreachable or run twice.
- **Proposed evaluation:** Enumerate transitions and reject forbidden edges.


## Ready-queue membership

A scheduling token may represent eligibility to execute an actor.

- **Design obligation:** Define when tokens are created, consumed and invalidated.
- **Failure mode:** Duplicate tokens can cause concurrent execution if not checked.
- **Proposed evaluation:** Enqueue repeated wakeups and assert execution ownership.


## Exclusive execution

Some actor contracts require at most one active state-mutating turn.

- **Design obligation:** Acquire and release scheduling authority at a precise boundary.
- **Failure mode:** Two workers can both observe ready before either marks running.
- **Proposed evaluation:** Explore competing worker interleavings.


## Lost wakeups

Enqueue can race with a worker deciding that the mailbox is empty.

- **Design obligation:** Coordinate idle transition and notification so pending work remains discoverable.
- **Failure mode:** A message can remain queued indefinitely after a missed wakeup.
- **Proposed evaluation:** Model enqueue during the idle transition.


## Cooperative budgets

Bounded turns can provide scheduling opportunities to other actors.

- **Design obligation:** Define budget accounting and yield or suspension behavior.
- **Failure mode:** A long non-cooperative loop may monopolize a worker.
- **Proposed evaluation:** Run a long computation alongside short requests.


## Fairness

Progress properties depend on assumptions about enabled work and scheduling.

- **Design obligation:** State fairness class, resource constraints and workload conditions.
- **Failure mode:** Strict priority can starve a continually ready low-priority actor.
- **Proposed evaluation:** Generate sustained mixed-priority load.


## Work stealing

Moving ready work can improve utilization while changing ownership.

- **Design obligation:** Preserve token uniqueness and valid execution context.
- **Failure mode:** A stolen task can remain runnable in both queues.
- **Proposed evaluation:** Stress local and remote steal races.


## Cancellation

An actor or task may terminate while scheduled or suspended.

- **Design obligation:** Define terminal transitions and cleanup ownership.
- **Failure mode:** A stale ready token can revive a cancelled task.
- **Proposed evaluation:** Cancel before dispatch, during execution and while suspended.


## Mailbox closure

Closing admission and draining accepted work are separate transitions.

- **Design obligation:** Preserve accepted-work accounting and prevent invalid post-close acceptance.
- **Failure mode:** A close race may lose a wakeup needed for cleanup.
- **Proposed evaluation:** Explore send, close, dispatch and disposal interleavings.


## Model scope

A scheduler model abstracts memory ordering, queues and environmental events.

- **Design obligation:** Document bounds and fairness assumptions; include relevant concurrent transitions.
- **Failure mode:** A sequentially consistent abstraction may miss weak-memory behavior.
- **Proposed evaluation:** Review memory-order assumptions and run target stress tests.


## Performance

A safe scheduler may still perform poorly under contention or skew.

- **Design obligation:** Measure wait time, throughput, migrations, starvation and resource use.
- **Failure mode:** A safety-only model cannot establish latency bounds.
- **Proposed evaluation:** Run representative load and worst-observed delay experiments.


## Evidence

Verification requires a mapping from formal state to implementation and real tests.

- **Design obligation:** Publish model versions, property results and exact runtime guest receipts.
- **Failure mode:** Passing a bounded model does not prove the entire scheduler.
- **Proposed evaluation:** Use counterexample regression fixtures and disclose unverified cases.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Use exhaustive bounded interleavings plus real concurrency stress and separate fairness tests.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 07](07-execution-context-and-scheduling.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
