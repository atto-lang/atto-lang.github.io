---
layout: whitepaper
title: "AttoLang and Orleans: Virtual Actors"
permalink: /whitepapers/64-vs-orleans.html
description: "Orleans offers virtual actor activation and distributed application abstractions. Atto Theatre proposes a related logical identity and lifecycle direction."
---

# AttoLang and Orleans: Virtual Actors

**Technical Papers · Paper 64 · Version 0.4 · 12 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

Orleans offers virtual actor activation and distributed application abstractions. Atto Theatre proposes a related logical identity and lifecycle direction.

## The AttoLang direction

Compare placement, activation uniqueness, state stores, reentrancy, reminders and failure semantics; no claim of complete Theatre equivalence.

<figure class="wp-figure">
  <img src="/whitepapers/assets/64-vs-orleans.svg" alt="Virtual actors and durable entity lifecycle: Orleans virtual actors and grains; AttoLang explicit actor lifecycle design; Shared entity-service workload. Grain addressing and activation; Ownership, supervision and migration." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/64-vs-orleans.svg" aria-label="Open full-size SVG diagram for paper 64">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

Implement a stateful shopping-cart service addressed by cart identifier. Compare activation after an idle period, concurrent requests, storage failure and worker restart. Use a documented Orleans grain configuration and a named AttoLang runtime capability, with the same durability and response requirements.

## Virtual identity

Orleans grains are virtual actors addressed through logical identities.

- **Design or comparison obligation:** Distinguish an entity's logical identity from an activation's process address.
- **Failure mode:** A stopped activation is confused with deletion of the entity.
- **Proposed evaluation:** Address the same entity before and after an activation change.


## Activation

Orleans manages activation and deactivation through its runtime lifecycle.

- **Design or comparison obligation:** Compare the explicit conditions for availability and state initialization.
- **Failure mode:** A request reaches a handler before necessary state has been restored.
- **Proposed evaluation:** Exercise first access and reactivation with persisted state.


## Scheduling

Grain execution and reentrancy have documented concurrency rules.

- **Design or comparison obligation:** Pin scheduling and reentrancy settings for the Orleans baseline.
- **Failure mode:** Default concurrency behavior is assumed to cover all configurations.
- **Proposed evaluation:** Submit simultaneous requests and verify state invariants.


## State ownership

Logical entity ownership and memory aliasing are distinct concerns.

- **Design or comparison obligation:** Compare persistent state, mutable working state and message payload contracts.
- **Failure mode:** A single logical identity is presented as proof of static alias safety.
- **Proposed evaluation:** Review payload transfer and test concurrent mutation.


## Persistence

Orleans can integrate storage providers for grain state.

- **Design or comparison obligation:** Select storage with equivalent durability and failure behavior.
- **Failure mode:** An in-memory comparison is presented as durable processing.
- **Proposed evaluation:** Interrupt operations before and after a durable write.


## Deactivation

Idle entity cleanup affects memory and request latency.

- **Design or comparison obligation:** Match idle policy and state recovery obligations where possible.
- **Failure mode:** A short-lived activation silently discards an unfinished request.
- **Proposed evaluation:** Measure reactivation and observe in-flight work.


## Placement

Runtime placement decisions can move work among available hosts.

- **Design or comparison obligation:** Document topology, placement policy and resource constraints.
- **Failure mode:** Different CPU or memory budgets are attributed to language design.
- **Proposed evaluation:** Run equivalent multi-host configurations.


## Failure recovery

Host failure requires application-visible decisions about retries and state.

- **Design or comparison obligation:** Specify which requests may be retried and how duplicate effects are detected.
- **Failure mode:** A restarted activation is assumed to complete all earlier requests.
- **Proposed evaluation:** Interrupt a request and reconcile recorded effects.


## Communication

Remote calls differ from ordinary local method execution in latency and failures.

- **Design or comparison obligation:** Match serialization, timeout and response semantics.
- **Failure mode:** A local invocation is compared directly with a network round trip.
- **Proposed evaluation:** Record both local and remote paths separately.


## Resource pressure

Large entity populations require accounting for resident activations and queues.

- **Design or comparison obligation:** Use the same number of active entities and workload distribution.
- **Failure mode:** Dormant identities are counted as fully resident actors.
- **Proposed evaluation:** Report identities, activations, resident bytes and active work.


## Operational ecosystem

Orleans integrates with the .NET ecosystem and its tooling.

- **Design or comparison obligation:** Compare storage, diagnostics, deployment and dependency integration.
- **Failure mode:** A minimal demonstration omits essential production integration effort.
- **Proposed evaluation:** Diagnose an induced storage slowdown in both implementations.


## Evidence

Virtual-actor semantics, static ownership and operational readiness are separate dimensions.

- **Design or comparison obligation:** State the exact runtime version, persistence provider and available Atto features.
- **Failure mode:** A proposed actor migration mechanism is described as shipped support.
- **Proposed evaluation:** Publish execution receipts and mark incomplete scenarios.

## Virtual identity, activation and state authority

Orleans provides a useful architectural reference for virtual actors whose logical identities need not match their current physical residency. Atto's proposed durable actor design investigates a related separation of identity, activation, ownership and execution profile. The useful comparison is the exact lifecycle contract, including the allowed degree of interleaving and the persistence behavior, not the superficial similarity of actor names.

Consider a keyed inventory entity accessed by two simultaneous requests when it is not resident. An activation manager may combine those requests into one bounded startup attempt. The entity cannot safely accept authoritative writes before its required state is restored and its authority is established. Passivation racing with a newly admitted command needs explicit settlement or durable transfer; an idle timer alone cannot establish that no obligation remains.

Evaluate default and explicitly selected concurrency policies of the compared implementations. Do not assume every virtual actor permits or forbids the same interleaving. A request awaiting an external response can create different state-access hazards depending on the contract. Persistence adapters must be qualified independently, including ambiguous writes and recovery after host loss.

Propose a corpus covering concurrent first access, idle eviction, restart, duplicate commands, incompatible state versions and a late callback. Measure activation latency, resident and staged memory, successful offered operations and recovery outcomes. Match storage semantics and actor residency policies. The Atto comparison requires actual guest and host integration rather than a conceptual virtual-actor model alone.

See [Paper 40](40-serverless-actors.html), [Paper 43](43-rolling-upgrades.html) and [Paper 50](50-embedded-state.html).

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## Reference documentation

- [Orleans overview](https://learn.microsoft.com/en-us/dotnet/orleans/overview)
- [Orleans grain lifecycle](https://learn.microsoft.com/en-us/dotnet/orleans/grains/grain-lifecycle)

## What would establish the claim?

Test duplicate activation, failover, persistence and hot-key behavior under identical constraints.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
