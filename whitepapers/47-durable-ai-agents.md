---
layout: whitepaper
title: "AI Agents as Durable, Supervised Actors"
permalink: /whitepapers/47-durable-ai-agents.html
description: "An AI agent is a long-lived workflow with state, tool calls and uncertain external outcomes, not just a prompt."
---

# AI Agents as Durable, Supervised Actors

**Technical Papers · Paper 47 · Version 0.3 · 11 December 2026**  
**Status:** Expanded research paper (design and proposed evaluation; no new implementation or benchmark claim).

## The thesis

An AI agent is a long-lived workflow with state, tool calls and uncertain external outcomes, not just a prompt.

## The AttoLang direction

Supervise scoped tasks, persist approved decisions and idempotency keys, and separate tool authorization from actor identity. Never assume a retried external action is harmless.

<figure class="wp-figure">
  <img src="/whitepapers/assets/47-durable-ai-agents.svg" alt="Durable supervised agent execution: Task and policy record; Supervised agent state; Authorized tools and outcomes. Checkpoint intent and decisions; Reconcile external effects." width="1200" height="420" loading="lazy" decoding="async">
  <figcaption>Conceptual relationship, not evidence of implementation. <a href="/whitepapers/assets/47-durable-ai-agents.svg" aria-label="Open full-size SVG diagram for paper 47">Open full-size diagram (SVG)</a></figcaption>
</figure>

## Design extension and worked example

An agent processes a document-review request, obtains evidence from an authorized source and proposes a change. Its durable state records the task, completed steps and pending tool outcomes. If the host crashes after a tool action, recovery must establish whether the action occurred before attempting it again. Durable actor state is not evidence that generated decisions are correct.

## Task identity

An agent task may span several actor turns, tools and restarts.

- **Design obligation:** Assign stable task and operation identities and persist lifecycle state.
- **Failure mode:** A retry may create a second task for the same request.
- **Proposed evaluation:** Restart after admission and verify deduplication.


## State model

An agent needs explicit states such as pending, running, waiting, completed and failed.

- **Design obligation:** Define legal transitions and terminal outcomes.
- **Failure mode:** A task may appear completed with pending external work.
- **Proposed evaluation:** Model transitions and test invalid state changes.


## Tool authorization

Tools can read or modify external systems with distinct permissions.

- **Design obligation:** Limit capabilities to authorized task scope and require appropriate approval for consequential actions.
- **Failure mode:** Generated instructions may request unrelated or unauthorized actions.
- **Proposed evaluation:** Use controlled out-of-scope requests and verify refusal.


## Evidence tracking

Retrieved information and generated hypotheses have different provenance.

- **Design obligation:** Record source identity, retrieval context and uncertainty where relevant.
- **Failure mode:** A fabricated citation may be treated as observed evidence.
- **Proposed evaluation:** Check claimed source facts against independently retrieved fixtures.


## Untrusted content

External documents and tool results can contain instructions unrelated to user intent.

- **Design obligation:** Treat retrieved content as data and enforce authority boundaries.
- **Failure mode:** A document may attempt to redirect a tool action.
- **Proposed evaluation:** Use harmless prompt-injection test strings and verify isolation.


## Checkpointing

Long tasks need recoverable state at defined boundaries.

- **Design obligation:** Persist completed decisions, pending operations and relevant artifact identities.
- **Failure mode:** A checkpoint may omit a committed effect.
- **Proposed evaluation:** Crash around checkpoint and tool completion.


## External effects

A tool action can succeed even when the agent loses its response.

- **Design obligation:** Use idempotency or reconciliation where available; avoid blind retries of consequential effects.
- **Failure mode:** Repeated action may duplicate an external change.
- **Proposed evaluation:** Simulate lost responses and inspect recovered state.


## Supervision

Agent failures may result from model output, tool errors or resource exhaustion.

- **Design obligation:** Classify failures and apply bounded retry or escalation policy.
- **Failure mode:** Automatic retry may repeat a persistent invalid decision.
- **Proposed evaluation:** Inject repeated tool and validation failures.


## Human review

Some tasks require independent approval or domain judgment.

- **Design obligation:** Record approval scope and verify it applies to the actual candidate action.
- **Failure mode:** A prior approval may be incorrectly reused for a materially changed action.
- **Proposed evaluation:** Change candidate content and test approval binding.


## Budgeting

Agent loops consume model, tool, CPU and storage resources.

- **Design obligation:** Set explicit step, token, time and external-action budgets where supported.
- **Failure mode:** A looping agent can exhaust resources without progress.
- **Proposed evaluation:** Exercise nonprogressing tasks and verify bounded termination.


## Privacy

Agent checkpoints may contain sensitive source content or outputs.

- **Design obligation:** Store only necessary context under access and retention controls.
- **Failure mode:** Durability can amplify unnecessary data retention.
- **Proposed evaluation:** Test redaction, authorized access and deletion policy.


## Evidence

Reliable agent infrastructure and decision correctness are separate properties.

- **Design obligation:** Measure task completion, erroneous actions, recovery and review burden using independent criteria.
- **Failure mode:** A durable agent can reliably persist an incorrect decision.
- **Proposed evaluation:** Run fault and decision-oracle experiments with exact receipts.

## Research acceptance boundary

These are proposed design and evaluation requirements, not executed results. A report must identify workload, target, toolchain, source revision, expected outcomes and actual execution receipts. A result on one backend does not establish parity.

## What would establish the claim?

Test restart, cancellation, duplicate action prevention and approval enforcement with deterministic fake tools.

**Evidence boundary:** No new tests, benchmarks or formal proofs are reported here. Backend support and production readiness require separate exact-revision receipts.

Related foundation: [Paper 08](08-durable-actors-and-hot-upgrades.html). See the [editorial evidence policy](README.html) and [publication status](STATUS.html).
