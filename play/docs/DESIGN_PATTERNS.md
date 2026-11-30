# Design patterns in the AttoLang playground

50 independent teaching programs, organized by paradigm. Use the **Design patterns** groups in the /play/ program picker. Select a program, read its intent, then compile or execute it manually with the pinned browser compiler.

**Unverified** means no browser or cross-backend qualification is claimed. The intended return/stdout are learning oracles, not execution receipts. The Node test probes every exact source; a structured compiler rejection remains NOT_ADMITTED. A successful Node guest does not alone qualify a program for the executable showcase. AOP examples use explicit wrappers and composition, not an assertion that native aspect weaving exists. Architectural examples are bounded local models, not production infrastructure.

## OOP — creational

- [Singleton](../examples/patterns/singleton.atto) — A composition root owns exactly one service instance and supplies the same instance to both clients. This is a scoped singleton, not a claim about process-global enforcement.
- [Factory Method](../examples/patterns/factory-method.atto) — Concrete creators choose their own product; the common operation consumes the product contract.
- [Abstract Factory](../examples/patterns/abstract-factory.atto) — Create coordinated members of a product family through one factory contract.
- [Builder](../examples/patterns/builder.atto) — Stage a product's configuration, then produce a complete immutable value.
- [Prototype](../examples/patterns/prototype.atto) — Copy an initialized product and customize the independent copy.

## OOP — structural

- [Adapter](../examples/patterns/adapter.atto) — Translate an incompatible interface into the units a client expects.
- [Bridge](../examples/patterns/bridge.atto) — Separate a shape abstraction from its interchangeable rendering implementation.
- [Composite](../examples/patterns/composite.atto) — A leaf and a group implement the same operation; nested groups are treated like leaves.
- [Decorator](../examples/patterns/decorator.atto) — A wrapper implements the same contract and adds behavior without subclassing the wrapped object.
- [Facade](../examples/patterns/facade.atto) — Expose a single operation over independent subsystem steps.
- [Flyweight](../examples/patterns/flyweight.atto) — Share immutable intrinsic data while passing extrinsic state separately.
- [Proxy](../examples/patterns/proxy.atto) — A stand-in enforces a policy before delegating to the real subject.

## OOP — behavioral

- [Chain of Responsibility](../examples/patterns/chain-of-responsibility.atto) — Each handler either resolves the request or forwards it to the next handler.
- [Command](../examples/patterns/command.atto) — A request is a first-class object; execute and undo are inverse operations over a receiver value.
- [Interpreter](../examples/patterns/interpreter.atto) — Interpret a small expression language using recursive evaluation of a tree.
- [Iterator](../examples/patterns/iterator.atto) — Traverse a sequence through its generator interface without exposing storage.
- [Mediator](../examples/patterns/mediator.atto) — Components send requests through a central coordinator instead of knowing one another.
- [Memento](../examples/patterns/memento.atto) — Save an independent value snapshot and restore it without exposing the originator's mutable fields.
- [Observer](../examples/patterns/observer.atto) — A publisher notifies two independently supplied observers through a shared contract; this bounded example uses constructor registration.
- [State](../examples/patterns/state.atto) — An object delegates its operation to a state value; a transition replaces the state.
- [Strategy](../examples/patterns/strategy.atto) — Choose an interchangeable algorithm through a common contract.
- [Template Method](../examples/patterns/template-method.atto) — Keep a fixed algorithm skeleton while varying one step through a hook contract; composition is used instead of inheritance.
- [Visitor](../examples/patterns/visitor.atto) — Elements accept a visitor and dispatch to their own visitor method; a second operation can be added without changing elements.

## FP — functional

- [Functor](../examples/patterns/functor.atto) — Map a pure function over an Option while preserving its structure.
- [Applicative Functor](../examples/patterns/applicative.atto) — Combine two independent optional inputs; absence in either propagates. This is a specialized lift2.
- [Monad](../examples/patterns/monad.atto) — Sequence dependent Option-producing computations using a specialized bind with short-circuiting.
- [Lens](../examples/patterns/lens.atto) — A getter and immutable replacement focus on a nested field; the original is retained.
- [Continuation / CPS](../examples/patterns/continuation-cps.atto) — Pass the remaining computation explicitly as a callable rather than return an intermediate result.
- [Fold](../examples/patterns/fold.atto) — Collapse a sequence into an accumulator; the sum is a specialized left fold.
- [Unfold](../examples/patterns/unfold.atto) — Generate a sequence by repeatedly advancing seed state until a stopping condition.

## DOP — data-oriented

- [Separate Data and Behavior](../examples/patterns/separate-data-behavior.atto) — A record represents facts while a standalone function interprets them.
- [Immutable Data + Pure Transformations](../examples/patterns/immutable-transform.atto) — Return new data instead of modifying the input; both versions remain available.
- [Schema as Data / Data Contracts](../examples/patterns/schema-data-contract.atto) — Represent a numeric field contract as data and validate input at the boundary.
- [Array of Structures (AoS)](../examples/patterns/array-of-structs.atto) — Choose a layout explicitly for fixed-size particle data. This teaches layout syntax, not a measured performance claim.
- [Structure of Arrays (SoA)](../examples/patterns/struct-of-arrays.atto) — Choose a layout explicitly for fixed-size particle data. This teaches layout syntax, not a measured performance claim.
- [Array of Structures of Arrays (AoSoA)](../examples/patterns/array-of-struct-of-arrays.atto) — Choose a layout explicitly for fixed-size particle data. This teaches layout syntax, not a measured performance claim.

## AOP — explicit cross-cutting composition

- [Spectator](../examples/patterns/spectator.atto) — Observe a result without changing it. Explicit function wrapping; not implicit aspect weaving.
- [Regulator](../examples/patterns/regulator.atto) — Enforce a precondition before invoking the core operation; rejected input never reaches it.
- [Patch](../examples/patterns/patch.atto) — Wrap a legacy function with an explicit compatibility correction, leaving the original untouched.
- [Extension](../examples/patterns/extension.atto) — Add a cross-cutting operation after a core function without editing that core.
- [Heterarchical Design](../examples/patterns/heterarchical-design.atto) — Compose independent concerns at the call boundary instead of creating a cross-cutting inheritance hierarchy.
- [Logging Aspect](../examples/patterns/logging-aspect.atto) — An explicit around-wrapper records before/after and preserves the return value.
- [Transaction Aspect](../examples/patterns/transaction-aspect.atto) — Stage a pure change, commit only on success and retain the original on failure; in-memory illustration, not a database transaction.
- [Authorization Aspect](../examples/patterns/security-aspect.atto) — An explicit authorization wrapper denies a request before delegating; a teaching policy, not production authentication.
- [Caching Aspect](../examples/patterns/caching-aspect.atto) — An explicit bounded memoization wrapper preserves results and stores the last input/output pair.

## Architecture — application

- [Repository](../examples/patterns/repository.atto) — Hide the storage representation behind a collection-like domain interface; this example uses bounded in-memory storage.
- [Unit of Work](../examples/patterns/unit-of-work.atto) — Stage multiple changes and apply them together at an explicit commit boundary; in-memory value model.
- [CQRS](../examples/patterns/cqrs.atto) — Use separate write-command and read-projection models over the same logical state.
- [Event Sourcing](../examples/patterns/event-sourcing.atto) — Reconstruct state by replaying immutable events; bounded in-memory journal, not durable persistence.
- [Saga / Process Manager](../examples/patterns/saga.atto) — Coordinate stages and compensate a completed step if a later stage fails; local model, not distributed guarantees.

## Qualification

Run `npm --prefix play test` and real Chromium E2E. Record exact source and compiler digests, guest return/stdout, negative tests, and independent backend evidence before any promotion. Keep unqualified examples out of the executable showcase and autorun allowlist. Deployment requires the repository's reviewed Pages release process.
