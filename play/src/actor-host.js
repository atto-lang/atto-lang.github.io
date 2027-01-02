/** Tenant-local actor scheduler for the atto.browser.guest.v2 contract.
 *
 * There is ONE execution worker per tenant (runner-worker.js in browsers,
 * node/tenant-worker.mjs in Node). Every actor in that worker receives its own
 * WebAssembly.Instance, private linear memory and globals. Neither actors nor
 * their mutable state cross the tenant boundary. This is cooperative scheduling
 * on one worker thread, not parallel execution within a tenant.
 *
 * The existing browser guest ABI only permits main to spawn/send. Messages
 * are drained after main returns. Rich actor-to-actor scheduling, supervisor
 * control lanes require a later guest ABI. A host-only Node session can keep
 * v2 actors alive across multiple externally admitted mailbox turns.
 */
import { appendCapped, describePanic, guestImports, mailKinds, pipeGuestAbi, stdoutAdmissionBudget, waitingReceives } from './guest.js';
import { taskGuest } from './ores-vm.js';

export const MAX_ACTORS = 16;
export const MAX_MAILBOX = 10_000;
/** Waiting messages of one ordinary actor. A serial actor has at most one. */
export const MAX_LIVE_RECEIVES = 32;
const I64_MIN = -(2n ** 63n), I64_MAX = 2n ** 63n - 1n;
const YIELD_EVERY = 32;
// Reclaim consumed FIFO entries *during* long drains, not only on return.
// Otherwise the pending-mail cap stays at 10k but processed entries retain
// arbitrarily more memory for the whole drain (including fanout pipelines).
const MAILBOX_COMPACT_BATCH = 512;
// ABI v2 class/string memory is fixed to 1 MiB. This is a post-call
// accounting guard, NOT a substitute for pre-instantiation memory admission.
export const MAX_ACTOR_LINEAR_BYTES = 1 << 20;
// Text and enums with fields travel as bytes (atto-source.rs docs/BYTE_MAIL_V1.md).
// The last page of the fixed 1 MiB memory is the inbox of an instance.
export const MAX_MAIL_BYTES = 1 << 16;
const INBOX = MAX_ACTOR_LINEAR_BYTES - MAX_MAIL_BYTES;
/** Bytes of mail that may wait for one actor, and for all actors of a program. */
export const MAX_MAILBOX_BYTES = 1 << 20;
export const MAX_WAITING_BYTES = 4 << 20;

export function createActorHost({ module, names, out, persistent = false }) {
  if (!(module instanceof WebAssembly.Module)) throw new TypeError('actor host needs a compiled guest module');
  if (!Array.isArray(names) || !names.length) throw new Error('actor host needs an actor table');
  if (!out || typeof out.text !== 'string' || typeof out.truncated !== 'boolean') throw new TypeError('actor host needs an output sink');
  const pipeV3 = pipeGuestAbi(module);
  const profiles = waitingReceives(module);
  const kinds = mailKinds(module);
  let tasks = null; // the OresVM scheduler, which runs receives that can wait
  const actors = [];
  let waitingBytes = 0;
  let closed = false, draining = false, initialized = false, admissionClosed = false;
  // OresVM Mailman turns deliver mail while main's tasks are suspended.
  let pumping = false, firstFault = null;
  let activeTurn = null; // one source-bound actor emission buffer, never shared across instances

  const label = a => `${a.name}#${a.ref}`;
  function checkActorMemory(a) {
    const memory = a.instance?.exports.memory;
    // Legacy scalar-only v2 modules may not declare linear memory at all.
    if (memory === undefined) return;
    if (!(memory instanceof WebAssembly.Memory) || memory.buffer.byteLength > MAX_ACTOR_LINEAR_BYTES) {
      throw new Error(`E_ACTOR_MEMORY: actor memory exceeds ${MAX_ACTOR_LINEAR_BYTES} bytes`);
    }
  }
  function assertOpen() {
    if (closed) throw new Error('E_ACTOR: actor host closed');
    if (draining || admissionClosed) throw new Error('E_ACTOR: mailbox admission closed after main returned');
  }

  function spawn(type) {
    assertOpen();
    if (!Number.isInteger(type) || type < 0 || type >= names.length) throw new Error('E_ACTOR: unknown actor type');
    if (actors.length >= MAX_ACTORS) throw new Error(`E_ACTOR_LIMIT: at most ${MAX_ACTORS} actors per run`);
    const ref = actors.length;
    actors.push({
      ref, type, name: names[type], mailbox: [], cursor: 0, acknowledged: 0, sent: 0, waitingBytes: 0,
      instance: null, failed: false, previous: null, next: null,
      // Messages that run as tasks, and how many of them may be live at once.
      live: 0, owner: null,
      maxLive: !profiles?.[type].waits ? 0 : profiles[type].serial ? 1 : MAX_LIVE_RECEIVES,
      output: { text: '', truncated: false, stdoutAdmission: stdoutAdmissionBudget(out) }
    });
    return ref;
  }

  function admit(ref, value) {
    const a = Number.isInteger(ref) ? actors[ref] : undefined;
    if (!a) throw new Error('E_ACTOR: invalid actor reference');
    if (a.failed) throw new Error('E_ACTOR_DEAD: target actor terminated');
    const bytes = value instanceof Uint8Array ? value.length : 0;
    if (!(value instanceof Uint8Array) && (typeof value !== 'bigint' || value < I64_MIN || value > I64_MAX)) throw new Error('E_ACTOR: mail must be a signed 64-bit value');
    // A number would otherwise reach the guest as an offset and a length.
    if ((kinds !== null && kinds[a.type] !== 0) !== value instanceof Uint8Array) throw new Error(`E_MAIL_ABI: wrong kind of mail for actor ${label(a)}`);
    if (bytes > MAX_MAIL_BYTES) throw new Error(`E_MAIL_ABI: a message has at most ${MAX_MAIL_BYTES} bytes`);
    if (a.mailbox.length - a.cursor >= MAX_MAILBOX) {
      throw new Error(`E_MAILBOX_FULL: actor ${label(a)} already has ${MAX_MAILBOX} messages`);
    }
    if (a.waitingBytes + bytes > MAX_MAILBOX_BYTES) {
      throw new Error(`E_MAILBOX_FULL: more than ${MAX_MAILBOX_BYTES} bytes wait for actor ${label(a)}`);
    }
    if (waitingBytes + bytes > MAX_WAITING_BYTES) {
      throw new Error(`E_MAILBOX_FULL: more than ${MAX_WAITING_BYTES} bytes of mail wait in this program`);
    }
    if (!Number.isSafeInteger(a.sent + 1)) throw new Error('E_ACTOR_LIMIT: mailbox sequence exhausted');
    // The sender reuses its memory after this call, so the queue needs a copy.
    a.mailbox.push({ sequence: a.sent++, value: value instanceof Uint8Array ? value.slice() : value });
    a.waitingBytes += bytes;
    waitingBytes += bytes;
  }

  function releaseBytes(a, bytes) {
    a.waitingBytes -= bytes;
    waitingBytes -= bytes;
  }

  function send(ref, value) {
    assertOpen();
    admit(ref, value);
  }

  function sendBytes(ref, bytes) {
    assertOpen();
    if (!(bytes instanceof Uint8Array)) throw new Error('E_MAIL_ABI: bytes required');
    admit(ref, bytes);
  }

  // Proposed v3 guest ABI only. Topology is constructed by main before
  // draining; each actor has at most one predecessor/successor in this first
  // linear-pipeline contract. Cross-tenant refs are impossible to resolve.
  function link(source, target) {
    assertOpen();
    if (!pipeV3) throw new Error('E_PIPE_ABI: actor linking requires guest ABI v3');
    if (!Number.isInteger(source) || !Number.isInteger(target) ||
        source === target || !actors[source] || !actors[target]) {
      throw new Error('E_PIPE_LINK: invalid actor link');
    }
    const from = actors[source], to = actors[target];
    if (from.next !== null || to.previous !== null) {
      throw new Error('E_PIPE_LINK: pipeline stage already linked');
    }
    // A cycle could keep queues running forever. Reject before mutation.
    for (let node = target; node !== null; node = actors[node].next) {
      if (node === source) throw new Error('E_PIPE_LINK: cyclic actor pipeline');
    }
    from.next = target;
    to.previous = source;
  }

  // Only a closure bound to one actor instance can invoke this during its
  // current receive turn. Staged emissions are committed after the guest
  // returns successfully, never partially on panic or mailbox overflow.
  function emitFrom(source, value) {
    if (!pipeV3 || !(draining || pumping) || closed || activeTurn?.source !== source) {
      throw new Error('E_PIPE_AUTH: actor emit outside its own receive turn');
    }
    if (actors[source].next === null) throw new Error('E_PIPE_SINK: no downstream actor');
    if (typeof value !== 'bigint' || value < I64_MIN || value > I64_MAX) {
      throw new Error('E_PIPE_TYPE: emit requires a signed 64-bit payload');
    }
    if (activeTurn.values.length >= MAX_MAILBOX) {
      throw new Error('E_MAILBOX_FULL: actor emitted more than mailbox capacity in one turn');
    }
    activeTurn.values.push(value);
  }

  function commitTurn(a) {
    const buffered = activeTurn;
    if (buffered?.source !== a.ref) throw new Error('E_PIPE_AUTH: wrong emitting actor');
    if (buffered.values.length === 0) return;
    const target = actors[a.next];
    if (!target || target.failed) throw new Error('E_ACTOR_DEAD: downstream actor unavailable');
    const amount = buffered.values.length;
    if (target.mailbox.length - target.cursor + amount > MAX_MAILBOX) {
      throw new Error(`E_MAILBOX_FULL: downstream ${label(target)} cannot admit ${amount} emitted messages`);
    }
    if (!Number.isSafeInteger(target.sent + amount)) {
      throw new Error('E_ACTOR_LIMIT: downstream mailbox sequence exhausted');
    }
    // Single-threaded tenant admission: all checks happen before the first
    // mailbox mutation. FIFO sequence assignment is contiguous per target.
    for (const value of buffered.values) admit(target.ref, value);
  }

  // Trusted tenant host only: guest actor code never receives this capability.
  // It can address only actors already instantiated by this tenant's main().
  function sendExternal(ref, value) {
    if (!persistent || !initialized || closed) throw new Error('E_ACTOR: persistent tenant not ready');
    if (draining) throw new Error('E_ACTOR: concurrent mailbox admission');
    admit(ref, value);
  }

  // No nested Worker is launched. Instantiation is delayed until main has
  // completed and cannot mutate the actor registry further.
  const recordFault = (a, message) => {
      a.failed = true;
      a.live = 0;
      if (a.owner) tasks.dropOwner(a.owner); // its other waiting messages
      // Keep output the actor printed before failing, then reset its buffer.
      appendCapped(out, a.output.text);
      if (a.output.truncated) out.truncated = true;
      a.output.text = '';
      a.output.truncated = false;
      // A dead actor cannot resume. Release its private Wasm instance now,
      // rather than retaining its linear memory for the tenant's lifetime.
      // The caller formats panic_code/output before invoking recordFault.
      a.instance = null;
      // Failure is terminal. Retire every undeliverable pending message now,
      // even in a one-shot tenant whose healthy siblings may continue for a
      // long time. Preserve the monotonic sequence watermark across lifetime.
      a.mailbox.length = 0;
      releaseBytes(a, a.waitingBytes);
      a.acknowledged = a.sent;
      a.cursor = 0;
      if (firstFault === null) firstFault = `${message} in actor ${label(a)}`;
  };

  // Instantiate every spawned actor once. Each instance is private.
  const actorImports = a => guestImports(
    module, a.output, null, pipeV3 ? value => emitFrom(a.ref, value) : null
  );
  function adopt(a, instance, bind) {
    a.instance = instance;
    bind(instance);
    if (typeof a.instance.exports.actor_init !== 'function' ||
        typeof a.instance.exports.actor_receive !== 'function') {
      throw new Error('E_ACTOR_PROTOCOL: guest actor exports missing');
    }
    checkActorMemory(a);
    if (kinds !== null && a.instance.exports.memory?.buffer.byteLength !== MAX_ACTOR_LINEAR_BYTES) {
      throw new Error('E_MAIL_ABI: byte mail needs a memory of 16 pages');
    }
    a.instance.exports.actor_init(a.type);
    checkActorMemory(a);
  }

  async function initialize() {
    for (const a of actors) {
      if (closed || a.instance || a.failed) continue;
      try {
        const { imports, bind } = actorImports(a);
        // Instantiation is asynchronous. close() may retire the tenant while
        // Wasm is being created; never adopt a new instance after that fence.
        const instance = await WebAssembly.instantiate(module, imports);
        if (closed) break;
        adopt(a, instance, bind);
      } catch (error) {
        recordFault(a, a.instance ? describePanic(a.instance, error) : `E_RUNTIME: ${error.message}`);
      }
    }
    initialized = true;
  }

  // Carrier path: the module is already compiled, so instantiation can be
  // synchronous inside a Worker; the carrier never awaits a promise.
  function initializeSync() {
    for (const a of actors) {
      if (closed || a.instance || a.failed) continue;
      try {
        const { imports, bind } = actorImports(a);
        adopt(a, new WebAssembly.Instance(module, imports), bind);
      } catch (error) {
        recordFault(a, a.instance ? describePanic(a.instance, error) : `E_RUNTIME: ${error.message}`);
      }
    }
    initialized = true;
  }

  const canStart = a => a.maxLive === 0 || a.live < a.maxLive;

  function flush(a) {
    appendCapped(out, a.output.text);
    if (a.output.truncated) out.truncated = true;
    a.output.text = '';
    a.output.truncated = false;
  }

  /** Start one message as a task. Its turns run on the OresVM scheduler. */
  function startReceive(a, value, sequence) {
    if (!tasks) throw new Error('E_ACTOR: a receive that waits needs the OresVM');
    a.owner ??= {
      guest: taskGuest(a.instance),
      done: () => { a.live--; },
      turned: () => { if (closed) return; checkActorMemory(a); flush(a); },
      fault: error => { if (!closed && !a.failed) recordFault(a, describePanic(a.instance, error)); },
    };
    const handle = a.instance.exports.atto_actor_receive(a.type, value, BigInt(sequence));
    tasks.startReceive(a.owner.guest, handle, a.owner);
    a.live++;
  }

  function receive(a, value, sequence) {
    if (a.maxLive) startReceive(a, value, sequence);
    else a.instance.exports.actor_receive(a.type, value, BigInt(sequence));
  }

  /** The guest copies the message out of its inbox before the call returns,
   *  also when the receive waits, so the next one can use the inbox at once.
   *  After a trap the whole instance is dropped. */
  function receiveBytes(a, bytes, sequence) {
    const inbox = new Uint8Array(a.instance.exports.memory.buffer, INBOX, bytes.length);
    inbox.set(bytes);
    receive(a, BigInt(INBOX) << 32n | BigInt(bytes.length), sequence);
    inbox.fill(0);
  }

  // One Mailman round: at most one mail per actor, so one busy actor cannot
  // starve another. Returns whether any mail was delivered. Synchronous:
  // `counter.yields` collects how many event-loop yields an async caller owes.
  function deliverRound(counter) {
      let progress = false;
      for (const a of actors) {
        if (closed) break;
        if (a.failed || a.cursor >= a.mailbox.length || !canStart(a)) continue;
        progress = true;
        const { sequence, value } = a.mailbox[a.cursor];
        if (sequence !== a.acknowledged + a.cursor) {
          recordFault(a, 'E_ACTOR_PROTOCOL: mailbox sequence mismatch');
          continue;
        }
        a.output.text = '';
        a.output.truncated = false;
        try {
          if (activeTurn !== null) throw new Error('E_PIPE_AUTH: nested actor turn');
          activeTurn = { source: a.ref, values: [] };
          if (value instanceof Uint8Array) {
            a.mailbox[a.cursor].value = null; // delivered entries stay queued for a while, their bytes do not
            releaseBytes(a, value.length);
            receiveBytes(a, value, sequence);
          } else receive(a, value, sequence);
          checkActorMemory(a);
          if (pipeV3) commitTurn(a);
        } catch (error) {
          recordFault(a, describePanic(a.instance, error));
        } finally {
          activeTurn = null; // discard any uncommitted outgoing mail
        }
        appendCapped(out, a.output.text);
        if (a.output.truncated) out.truncated = true;
        // recordFault has already retired the actor's entire mailbox.
        // Never advance its cursor past an empty queue on this path.
        if (a.failed) continue;
        a.cursor++;
        if (a.cursor >= MAILBOX_COMPACT_BATCH) {
          // Single-writer scheduler: no concurrent read of these indices.
          // Preserve the global FIFO sequence after resetting the cursor.
          const delivered = a.cursor;
          a.mailbox.splice(0, delivered);
          a.acknowledged += delivered;
          a.cursor = 0;
        }
        if (a.failed) continue;
        if (++counter.steps % YIELD_EVERY === 0) counter.yields++;
      }
      return progress;
  }

  /** OresVM Mailman lane: one round while main's tasks are still running.
   *  Admission stays open: main may keep sending between rounds. */
  function pump() {
    if (closed || draining) return false;
    pumping = true;
    try {
      // Instantiate actors spawned since the previous round.
      if (actors.some(a => !a.instance && !a.failed)) initializeSync();
      return deliverRound({ steps: 0, yields: 0 });
    } finally {
      pumping = false;
    }
  }

  // No nested Worker is launched. After main has completed, admission is
  // closed and every remaining mail is delivered.
  async function drain() {
    if (closed) throw new Error('E_ACTOR: actor host closed');
    if (draining) throw new Error('E_ACTOR: drain already running');
    draining = true;
    admissionClosed = true;
    try {
    if (!initialized || actors.some(a => !a.instance && !a.failed)) await initialize();
    const counter = { steps: 0, yields: 0 };
    // The tenant worker itself remains terminable by its parent on
    // timeout/cancel (even if guest Wasm has a non-yielding loop).
    // Yield the event loop every YIELD_EVERY deliveries (drain is async).
    for (;;) {
      if (closed) break;
      const progress = deliverRound(counter);
      while (counter.yields > 0) { counter.yields--; await new Promise(resolve => setTimeout(resolve, 0)); }
      if (!progress) break;
    }
    // Report faults from this drain and from Mailman rounds before it, once.
    const fault = firstFault;
    firstFault = null;
    return closed ? 'E_ACTOR: tenant closed during drain' : fault;
    } finally {
      if (persistent) {
        // Drop delivered messages; retain strictly increasing sequence numbers
        // and each actor's private Wasm instance for the next mailbox turn.
        for (const a of actors) {
          // A dead actor's queued mail is rejected rather than retried later.
          if (a.failed) a.cursor = a.mailbox.length;
          if (a.cursor) {
            a.mailbox.splice(0, a.cursor);
            a.acknowledged += a.cursor;
            a.cursor = 0;
          }
        }
        draining = false;
      }
    }
  }

  function close() {
    closed = true;
    activeTurn = null;
    for (const a of actors) {
      a.instance = null;
      a.mailbox.length = 0;
      a.waitingBytes = 0;
    }
    waitingBytes = 0;
  }

  return { spawn, send, sendBytes, link, sendExternal, drain, pump, close, attach: scheduler => { tasks = scheduler; },
    get hasMail() { return !closed && !draining && actors.some(a => !a.failed && (a.instance === null || (a.cursor < a.mailbox.length && canStart(a)))); },
    get count() { return actors.length; },
    get memoryBytes() {
      return actors.reduce((sum, a) => sum + (a.instance?.exports.memory?.buffer.byteLength ?? 0), 0);
    },
    // Host-only resource diagnostic, counts retained entries (including
    // already delivered messages not yet compacted), not just pending mail.
    get mailboxStorageEntries() {
      return actors.reduce((sum, a) => sum + a.mailbox.length, 0);
    }
  };
}
