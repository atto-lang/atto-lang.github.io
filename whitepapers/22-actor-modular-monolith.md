---
layout: whitepaper
title: "The Actor-Based Modular Monolith"
permalink: /whitepapers/22-actor-modular-monolith.html
description: "Logical modularity does not require a network hop. Co-locate collaborating actors when their trust and deployment lifecycles agree."
---

# The Actor-Based Modular Monolith

**Technical Papers · Paper 22 · Version 0.2 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Logical modularity does not require a network hop. Co-locate collaborating actors when their trust and deployment lifecycles agree.

## The AttoLang direction

Keep typed boundaries, bounded queues and ownership even inside one process. Split deployments where independent scaling, security or failure isolation justifies the operational cost.

<figure class="wp-figure">
  <img src="/whitepapers/assets/22-actor-modular-monolith.svg" alt="Local actor modules and optional remote placement: Orders, Owns order state; Inventory, Owns stock state; Fulfillment, Remote process; One address space, Shared crash domain; bounded queues; Separate process, Independent scaling and failure domain" width="1200" height="440" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/22-actor-modular-monolith.svg" aria-label="Open full-size SVG diagram for paper 22">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Abstract and scope
A modular monolith places cohesive business modules in a single deployment unit while restricting communication to explicit interfaces.
An actor-oriented implementation turns a module boundary into an ownership and concurrency boundary rather than merely a directory convention.
The goal is to avoid paying distributed-system costs before a workload requires them.
Each domain has an authoritative state owner and commands cross typed, capacity-bounded mailboxes.
Sharing an address space must not grant a caller access to a receiver's mutable state.
This architecture preserves the option to relocate a module, without making local and remote failure semantics identical.
The design trades process-level fault containment for reduced transport and deployment overhead.

## Domain partition and protocol design
Start with bounded contexts such as orders, inventory, payment and fulfillment, not with one actor per method.
Define commands around intent, such as ReserveStock, instead of exposing generic mutable records.
An operation's result distinguishes admission, rejection and completion.
Its identifier is scoped to the operation and originating tenant or aggregate.
The inventory actor owns reservation decisions; the order actor owns order lifecycle transitions.
A query returns a snapshot, not an alias to the inventory actor's mutable table.
Version each public protocol independently of its implementation.
A dependency graph identifies permitted module calls; a shared database must not become a hidden interface.

## Worked example: reserving stock
Suppose an order requires three units of a product and the stock owner has five units available.
The order actor allocates an operation identifier and sends a ReserveStock command.
The inventory actor checks available quantity and deduplication state at its linearization point.
On success it records the reservation and returns its identity.
A duplicate command returns the previous outcome without deducting stock twice.
If a reply is lost, the caller queries the operation outcome instead of issuing an unrelated reservation.
If the order cannot complete, it submits ReleaseReservation as compensation.
This is a saga-like workflow, not a cross-actor atomic transaction; the reservation is an observable intermediate state.

### Illustrative protocol (language-neutral)

```text
ReserveStock(operation_id, sku, quantity, deadline)
  -> Reserved(reservation_id) | InsufficientStock | Overloaded
ReleaseReservation(operation_id, reservation_id)
  -> Released | AlreadyReleased | UnknownReservation
GetOutcome(operation_id)
  -> Pending | Completed(result) | Unknown
```

This sketch is not presented as accepted AttoLang syntax.
Deadline expiry does not prove that the receiver failed to commit.
A reconciliation operation is necessary when completion is ambiguous.

## Isolation and supervision
A supervisor can restart a failed actor after classifying failure and invalidating outstanding work.
Restart policies require bounded retry budgets and quarantine for repeated faults.
Actor-owned state reduces accidental sharing, but unsafe native extensions can compromise the process.
Out-of-memory termination, fatal runtime errors and process failure affect all co-located modules.
Sensitive tenants or untrusted code may require process or operating-system isolation.
A supervisor cannot promise recovery if required state was never durably stored.
Per-module resource accounting identifies the actor responsible for mailbox growth and allocation pressure.
Reserve enough control-plane capacity to process lifecycle events during user-traffic saturation.

## Backpressure and scheduling
Assign a capacity in both messages and bytes to each admission queue.
Bound outstanding requests per caller so a downstream bottleneck cannot consume the entire heap.
Use a documented overload policy: rejection, bounded wait or shedding a designated class.
Avoid blocking a worker indefinitely while awaiting a module on the same executor.
Make cooperative execution budgets visible to the scheduler and record long-running turns.
Batch only when maximum work and waiting time fit the latency objective.
Test queue fairness separately from aggregate throughput; a healthy average may hide starvation.
Keep actor placement adjustable so a busy module can use a dedicated execution context.

## Choosing the physical deployment boundary
Start with one process when modules share a trust boundary, data locality and release cadence.
Consider extraction when a module needs a different scaling ratio, privileged resources or a stricter failure domain.
Estimate serialization, network queues, retries, discovery, monitoring and independent deployment costs.
A network request is not merely a slower local function call.
A remote call can lose its reply after commit, or remain partitioned indefinitely.
Relocation therefore needs explicit timeout, delivery and compatibility contracts.
Compare dedicated process placement with dedicated execution contexts before choosing remote deployment.
Retain the actor protocol across placements, but allow transport and error semantics to change.

| Failure | Local handling | Remote handling |
|---|---|---|
| Admission full | Reject or bounded wait | Reject or deadline |
| Reply lost | Reconcile operation | Reconcile operation |
| Owner process dies | Restore durable state | Reconnect and reconcile |
| Version mismatch | Refuse unsupported contract | Negotiate or refuse |
| Untrusted extension | Isolate or prohibit | Restrict process capabilities |

## Data consistency and persistence
Maintain one authoritative writer per aggregate or specify a separate replicated-state algorithm.
Local ownership alone does not make a multi-aggregate update atomic.
Use a durable journal or transaction when acknowledgement promises persistence.
Couple outgoing durable events with originating state using an outbox or equivalent transaction.
Specify whether ordering is per sender, aggregate, mailbox or stream.
Replaying an event must not repeat a payment or inventory deduction unintentionally.
Reads from projections may be stale; expose freshness when it matters.
Operations spanning actors need compensation, reconciliation and escalation paths.

## Observability and rollout
Attach correlation identifiers to requests and causation identifiers to resulting messages.
Record enqueue delay, execution time, mailbox depth, saturation and outcomes per module.
Propagate trace context across local and remote adapters without logging private payloads by default.
Use per-module readiness indicators rather than treating process health as proof of business availability.
Record ownership transitions and recovery attempts in an operational event stream.
Exercise failure of local and extracted modules independently.
Start a migration with a low-risk protocol and verify semantic equivalence under representative traffic.
Retain rollback and compatibility windows until outstanding work is completed or reconciled.

## Experimental design and falsification
Build local and separately deployed topologies with the same domain logic and workload.
Use identical persistence durability, request semantics and overload limits where applicable.
Vary concurrency, payload size, actor count, skew and failure rate independently.
Report completion throughput, p50/p95/p99 latency, memory, queue depth and CPU per successful operation.
Include retries and rejected requests rather than measuring only fast-path successes.
Inject actor crash, process crash and transport partition; record recovery and outstanding-operation outcomes.
Exercise duplicate reservation, lost reply, exhausted queue and unavailable persistence.
A local topology is not preferable if shared failure or scaling contention outweighs its latency benefit.

## Verification and implementation boundary
The compiler obligation is to prevent unauthorized aliases and invalid payloads where required by the language contract.
The runtime obligation is precise mailbox admission, shutdown and supervision.
The transport obligation is versioned serialization and explicit ambiguous delivery outcomes.
The persistence obligation is preservation of operation identities and state across promised failure classes.
A state-machine model should check that accepted reservations never reduce stock below zero.
Guest tests should demonstrate positive and negative cases on each named backend independently.
Host tests or an actor model cannot prove end-to-end production isolation.
No benchmark or complete modular-monolith runtime implementation is claimed.

Further reading: [Paper 16](16-distributed-actor-services.html), [Paper 18](18-distributed-state.html), [Paper 41](41-backpressure.html).

## What would establish the claim?

Compare a modular process with independently deployed services under equivalent load and fault isolation.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
