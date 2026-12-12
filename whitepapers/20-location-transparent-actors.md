---
layout: whitepaper
title: "Location-Transparent Actors and Distributed Messaging"
permalink: /whitepapers/20-location-transparent-actors.html
description: "A stable actor reference should not force callers to know a process address. It must not conceal the cost or failure modes of remote messaging."
---

# Location-Transparent Actors and Distributed Messaging

**Technical Papers · Paper 20 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

A stable actor reference should not force callers to know a process address. It must not conceal the cost or failure modes of remote messaging.

## The AttoLang direction

Route by logical identity and activation epoch. Distinguish local moves, remote encoding, timeouts, retries and delivery acknowledgements; never promise exactly-once network delivery by default.

<figure class="wp-figure">
  <img src="/whitepapers/assets/20-location-transparent-actors.svg" alt="Logical addressing and explicit delivery semantics: Logical actor reference; Local or remote router; Current generation. Same domain protocol; Different transport failures." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/20-location-transparent-actors.svg" aria-label="Open full-size SVG diagram for paper 20">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

A client sends a reservation command to an actor by logical identity. It might be colocated today and moved to another host tomorrow. The client can retain the command contract, but local mailbox acceptance and remote delivery are not interchangeable promises. A delayed reply after a relocation must be associated with the original operation identity.

## Identity

A logical reference names an actor independently of its current location.

- **Design obligation:** Distinguish identity, route, generation and capability.
- **Failure mode:** Using a process-local pointer as a globally meaningful ID can misroute messages.
- **Proposed evaluation:** Resolve the same identity before and after relocation.


## Local delivery

A local mailbox may transfer ownership of a compatible payload.

- **Design obligation:** Define admission, ordering, closure and ownership on rejection.
- **Failure mode:** A caller may assume admission means completion.
- **Proposed evaluation:** Fill and close a local mailbox while checking payload ownership.


## Remote delivery

A remote path introduces serialization, transport buffers and network failures.

- **Design obligation:** Define a portable payload and separate delivery acknowledgement from business outcome.
- **Failure mode:** A network timeout can occur after a committed command.
- **Proposed evaluation:** Lose replies and reconcile operation outcomes.


## Routing cache

Cached locations can reduce lookup cost but become stale.

- **Design obligation:** Validate generation or return an explicit stale-route result.
- **Failure mode:** A retired actor may accept requests after relocation if fencing is missing.
- **Proposed evaluation:** Send to an old cached route after activation elsewhere.


## Ordering scope

Ordering may be per sender, channel, actor mailbox or durable stream.

- **Design obligation:** Specify the scope; do not promise total order merely from actor identity.
- **Failure mode:** Multiple producers or reconnects may reorder messages.
- **Proposed evaluation:** Use controlled interleavings and reconnects to test ordering.


## Retry

A transport can retry an operation when delivery is uncertain.

- **Design obligation:** Bound attempts and deadlines and use a stable idempotency identity when appropriate.
- **Failure mode:** Retrying an effect with a fresh ID can execute it twice.
- **Proposed evaluation:** Drop acknowledgement and repeat the original identity.


## Serialization

A remote payload must survive independent address spaces and schema versions.

- **Design obligation:** Validate tags, lengths, fields and resource limits before admitting work.
- **Failure mode:** A local object reference may have no valid remote representation.
- **Proposed evaluation:** Reject nonserializable payloads and malformed encodings.


## Backpressure

Local and remote queues can saturate independently.

- **Design obligation:** Propagate capacity signals or explicit rejection rather than unbounded buffering.
- **Failure mode:** A transport retry queue can defeat bounded actor admission.
- **Proposed evaluation:** Saturate receivers and inspect every intermediate queue.


## Capabilities

A route identifies a destination but should not implicitly grant permissions.

- **Design obligation:** Authorize the operation and scope reference use to its trust context.
- **Failure mode:** A leaked reference could otherwise allow unauthorized operations.
- **Proposed evaluation:** Test denied capability and cross-tenant calls.


## Failure domains

Remote hosts can fail or partition independently; colocated actors share some crash risks.

- **Design obligation:** Expose failure classes and avoid treating all errors as ordinary local exceptions.
- **Failure mode:** Transparent retries may hide prolonged unavailability.
- **Proposed evaluation:** Inject local crash, host crash and network partition separately.


## Migration

Relocation preserves logical identity only if authority and state handover are defined.

- **Design obligation:** Fence stale writers and reconcile acknowledged in-flight work.
- **Failure mode:** Two instances may receive traffic during route propagation.
- **Proposed evaluation:** Test old and new generations with delayed delivery.


## Conformance

Location transparency is a contract at the domain interface, not identical performance.

- **Design obligation:** Compare local and remote semantic outcomes under their stated failure models.
- **Failure mode:** A successful local guest does not establish remote messaging.
- **Proposed evaluation:** Record target, transport, schema and failure-history receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test stale routes, moving actors, ordering scope and message rejection under saturation.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 04](04-actor-runtime-and-concurrency.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
