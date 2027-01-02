/** Host side of guest contract atto.browser.guest.v2 (see docs/COMPILER_CONTRACT.md). */
import { stateGuestProfile } from './state-guest-profile.js';
import { taskGuestExports } from './ores-vm.js';
export const STDOUT_LIMIT = 64 * 1024;
const PRINT = new Set(['print_i64', 'print_bool', 'print_str', 'print_newline', 'print_f64']);
const ACTOR = new Set(['actor_spawn', 'actor_send']);
const SEND_BYTES = 'actor_send_bytes';
const MAIL_BYTES = 'atto.mail_bytes.v1';
const PIPE_V3 = new Set(['actor_link', 'actor_emit']);
// Worker-local state lease ABI v1 (atto-source.rs docs/STATE_GUEST_LEASE_ABI_V1.md).
// Granted only to the tenant's main instance, never to actor instances.
const STATE = new Set(['state_register', 'state_enter', 'state_leave']);
const ALLOWED_EXPORTS = new Set(['main', 'panic_code', 'memory', 'actor_init', 'actor_receive']);
const WAITING_RECEIVE = 'atto_actor_receive';
// The compiler adds this function to short array programs so that its own tests
// can choose the index. The page runs `main` and never calls it.
const SEQUENCE_TEST_ENTRY = '__atto_sequence_run';
export const MAX_ACTOR_TYPES = 256;
const ACTOR_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/;

/** Format an f64 exactly like Java Double.toString (the reference backend and
 *  atto-source.rs tests/browser/worker.mjs), so stdout matches across hosts. */
export function javaDouble(x) {
  if (Number.isNaN(x)) return 'NaN';
  if (x === Infinity) return 'Infinity';
  if (x === -Infinity) return '-Infinity';
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
  const a = Math.abs(x);
  if (a >= 1e-3 && a < 1e7) { const s = String(x); return s.includes('.') ? s : s + '.0'; }
  const [m, e] = x.toExponential().split('e');
  return (m.includes('.') ? m : m + '.0') + 'E' + e.replace('+', '');
}

/** True when the guest imports the float print hook (signature enforced by
 *  validateGuestImportABI with allowFloat). */
export function usesFloatPrint(module) {
  return WebAssembly.Module.imports(module).some(imp => imp.module === 'atto' && imp.name === 'print_f64');
}

/** Append guest output, capping it at STDOUT_LIMIT UTF-16 units without
 *  ever leaving half of a surrogate pair at the cut. */
export function appendCapped(out, text) {
  if (out.truncated) return;
  const room = STDOUT_LIMIT - out.text.length;
  if (text.length <= room) { out.text += text; return; }
  let cut = Math.max(0, room);
  if (cut > 0 && /[\uD800-\uDBFF]/.test(text[cut - 1])) cut--;
  out.text += text.slice(0, cut);
  out.truncated = true;
}

/** Atomic, non-truncating stdout quota admission for guest imports. */
export function stdoutAdmissionBudget(out) {
  if (!out || typeof out.text !== 'string' || typeof out.truncated !== 'boolean') {
    throw new TypeError('stdout admission requires an output capture');
  }
  if (!out.stdoutAdmission) out.stdoutAdmission = { used: out.text.length };
  return out.stdoutAdmission;
}

export function appendAdmitted(out, text) {
  if (typeof text !== 'string') throw new TypeError('stdout message must be a string');
  if (out.closed) throw new Error('E_STDOUT_CLOSED: stdout channel is closed');
  const budget = stdoutAdmissionBudget(out);
  if (out.truncated || text.length > STDOUT_LIMIT - budget.used) {
    throw new Error('E_STDOUT_QUOTA: browser stdout capture budget exceeded');
  }
  // Synchronous admission, not OS/terminal readiness or a typed Result ABI.
  out.text += text;
  budget.used += text.length;
}

/** One byte per actor type from a custom section: vec(0..max), or null. */
function actorBytes(module, section, count, max) {
  const sections = WebAssembly.Module.customSections(module, section);
  if (!sections.length) return null;
  const bytes = new Uint8Array(sections[0]);
  const prefix = count < 128 ? [count] : [count & 127 | 128, count >> 7];
  if (sections.length !== 1 || bytes.length !== prefix.length + count || prefix.some((b, i) => bytes[i] !== b)) {
    throw new Error(`Guest section ${section} malformed`);
  }
  const values = [...bytes.subarray(prefix.length)];
  if (values.some(v => v > max)) throw new Error(`Guest section ${section} malformed`);
  return values;
}
const actorFlags = (module, section, count) => actorBytes(module, section, count, 1)?.map(f => f === 1) ?? null;

/** What the mail of each actor type is (atto-source.rs docs/BYTE_MAIL_V1.md):
 *  0 a number, 1 text, 2 an enum with fields. Null if all mail is numbers. */
export function mailKinds(module) {
  const sends = WebAssembly.Module.imports(module).some(imp => imp.module === 'atto' && imp.name === SEND_BYTES);
  if (!sends && !WebAssembly.Module.customSections(module, MAIL_BYTES).length) return null;
  const kinds = actorBytes(module, MAIL_BYTES, actorNames(module).length, 2);
  // An emitted value is always a number, so a pipeline cannot carry bytes.
  if (!kinds?.some(k => k !== 0) || pipeGuestAbi(module)) throw new Error('E_MAIL_ABI: incomplete byte mail profile');
  return kinds;
}

/** Which actor types handle mail as tasks that can wait (atto-source.rs
 *  docs/TASK_ABI_V1.md, "Receives that wait"), or null if none do. */
export function waitingReceives(module) {
  const exported = WebAssembly.Module.exports(module).find(e => e.name === WAITING_RECEIVE);
  const present = WebAssembly.Module.customSections(module, 'atto.actor_suspends.v1').length > 0;
  if (!exported && !present) return null;
  const names = actorNames(module);
  const waits = actorFlags(module, 'atto.actor_suspends.v1', names.length);
  const serial = actorFlags(module, 'atto.actor_modes', names.length);
  if (exported?.kind !== 'function' || !waits?.includes(true) || !serial || !taskGuestExports(module) || pipeGuestAbi(module)) {
    throw new Error('E_TASK_ABI: incomplete waiting receive profile');
  }
  return waits.map((w, type) => ({ waits: w, serial: serial[type] }));
}

/** Actor type names from the `atto.actors` custom section (vec(name)), or
 *  [] for a program without actors. Malformed tables are rejected. */
export function actorNames(module) {
  const sections = WebAssembly.Module.customSections(module, 'atto.actors');
  const exports = WebAssembly.Module.exports(module);
  const hasActorExports = exports.some(e => e.name === 'actor_init' || e.name === 'actor_receive');
  if (!sections.length) {
    if (hasActorExports) throw new Error('Guest actor table missing');
    return [];
  }
  if (sections.length !== 1) throw new Error('Guest actor table duplicated');
  const bytes = new Uint8Array(sections[0]);
  let pos = 0;
  const leb = () => {
    let value = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      if (pos >= bytes.length) throw new Error('Guest actor table truncated');
      const b = bytes[pos++];
      value += (b & 127) * 2 ** shift;
      if (!(b & 128)) return value;
    }
    throw new Error('Guest actor table malformed');
  };
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const count = leb();
  if (count < 1 || count > MAX_ACTOR_TYPES) throw new Error('Guest actor table size invalid');
  const names = [];
  for (let i = 0; i < count; i++) {
    const length = leb();
    if (pos + length > bytes.length) throw new Error('Guest actor table truncated');
    const name = decoder.decode(bytes.subarray(pos, pos + length));
    if (!ACTOR_NAME.test(name)) throw new Error('Guest actor name invalid');
    names.push(name);
    pos += length;
  }
  if (pos !== bytes.length) throw new Error('Guest actor table has trailing bytes');
  const fn = name => exports.find(e => e.name === name)?.kind === 'function';
  if (!fn('actor_init') || !fn('actor_receive')) throw new Error('Guest actor exports missing');
  return names;
}

/** Strict opt-in for proposed actor-forwarding guest ABI v3.
 * No v2 module gains a new import from this function. The marker is not
 * authentication of a compiler or source semantics: the host still validates
 * every actor reference and mailbox operation.
 */
export function pipeGuestAbi(module) {
  const entries = WebAssembly.Module.customSections(module, 'atto.pipeline.v1');
  if (!entries.length) return false;
  if (entries.length !== 1 || entries[0].byteLength !== 1 || new Uint8Array(entries[0])[0] !== 1) {
    throw new Error('E_PIPE_ABI: invalid actor pipeline guest ABI marker');
  }
  return true;
}

/** True when the guest imports any Worker-local state lease hook. */
export function usesStateLeases(module) {
  return WebAssembly.Module.imports(module).some(imp => imp.module === 'atto' && STATE.has(imp.name));
}

/** Validate a guest module's interface and build its import object.
 *  `out` collects stdout as `{ text, truncated }`. `actors` supplies the
 *  `spawn(type)` / `send(ref, value)` capabilities; without it a guest that
 *  calls them traps. Call `bind(instance)` after instantiation so string
 *  printing can read guest memory. `state` is a runtime from
 *  createStateRuntime(); only a module given one may import state_*. */
export function guestImports(module, out, actors = null, actorEmit = null, { state = null } = {}) {
  const pipeV3 = pipeGuestAbi(module);
  const byteMail = mailKinds(module) !== null;
  if (state) {
    // Defense in depth: direct host callers must not bypass the Worker's
    // complete, actor-free lifecycle admission. Grant exactly three named
    // hooks, never arbitrary properties from a host-provided imports object.
    if (!stateGuestProfile(module, { actorTypes: actorNames(module).length, pipeline: pipeV3 }) ||
        actors !== null || actorEmit !== null) {
      throw new Error('E_STATE_ABI: state authority requires an actor-free complete state guest');
    }
    const hooks = state.imports;
    if (!hooks || Object.keys(hooks).length !== STATE.size ||
        Object.keys(hooks).some(name => !STATE.has(name)) ||
        [...STATE].some(name => typeof hooks[name] !== 'function')) {
      throw new Error('E_STATE_ABI: exact state runtime hook set required');
    }
  }
  for (const imp of WebAssembly.Module.imports(module)) {
    if (imp.module !== 'atto' || imp.kind !== 'function' ||
        !(PRINT.has(imp.name) || ACTOR.has(imp.name) || (pipeV3 && PIPE_V3.has(imp.name)) ||
          (byteMail && imp.name === SEND_BYTES) || (state && STATE.has(imp.name)))) {
      throw new Error(`Guest import not granted: ${imp.module}.${imp.name}`);
    }
  }
  const exports = WebAssembly.Module.exports(module);
  const main = exports.find(e => e.name === 'main');
  const taskAbi = taskGuestExports(module);
  const waits = waitingReceives(module) !== null;
  const allowed = name => ALLOWED_EXPORTS.has(name) || taskAbi?.includes(name) || (waits && name === WAITING_RECEIVE);
  const inert = e => e.name === SEQUENCE_TEST_ENTRY && e.kind === 'function' && !taskAbi;
  const entry = taskAbi ? exports.find(e => e.name === 'atto_task_main') : main;
  if (!entry || entry.kind !== 'function' || (taskAbi && main) || exports.some(e => !allowed(e.name) && !inert(e))) {
    throw new Error('Guest export contract mismatch');
  }
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let memory = null;
  const write = text => appendAdmitted(out, text);
  const denied = () => { throw new Error('E_ACTOR: actors cannot spawn or send in this context'); };

  const atto = {
    print_i64: value => write(String(value)),
    print_bool: value => write(value ? 'true' : 'false'),
    print_str: (ptr, len) => {
      if (!memory || ptr < 0 || len < 0 || ptr + len > memory.buffer.byteLength) throw new Error('print_str out of bounds');
      write(decoder.decode(new Uint8Array(memory.buffer, ptr, len)));
    },
    print_newline: () => write('\n'),
    print_f64: value => write(javaDouble(value)),
    actor_spawn: actors ? type => actors.spawn(type) : denied,
    actor_send: actors ? (ref, value) => actors.send(ref, value) : denied,
    // `packed` is offset << 32 | length in this instance's memory. The host
    // copies the bytes before this call returns.
    [SEND_BYTES]: actors ? (ref, packed) => {
      const word = BigInt.asUintN(64, packed), offset = Number(word >> 32n), length = Number(word & 0xffffffffn);
      if (!memory || offset + length > memory.buffer.byteLength) throw new Error('E_MAIL_ABI: mail outside guest memory');
      actors.sendBytes(ref, new Uint8Array(memory.buffer, offset, length));
    } : denied,
    // main may create topology before actor mail is drained; actor instances
    // never receive linking authority. The emit closure is bound to the
    // currently executing actor and cannot designate another actor source.
    actor_link: pipeV3 && actors ? (source, target) => actors.link(source, target) : denied,
    actor_emit: pipeV3 && actorEmit ? value => actorEmit(value) : denied,
  };
  if (state) for (const name of STATE) atto[name] = state.imports[name];
  return { imports: { atto }, bind: instance => {
    // Bind guest-owned memory before any state import can use a pointer.
    // Host-only state-model tests explicitly omit this production requirement.
    state?.bind(instance);
    memory = instance.exports.memory ?? null;
  } };
}

/** Map a guest trap to a language-level message using the exported panic_code. */
export function describePanic(instance, error) {
  // A host error (an actor limit) carries its own code. A running task also
  // has panic_code set to 7, so the host error comes first.
  if (typeof error?.message === 'string' && /^E_[A-Z_]+: /.test(error.message)) return error.message;
  const code = instance.exports.panic_code?.value ?? 0;
  if (code === 1) return 'E_PANIC: integer overflow';
  if (code === 2) return 'E_PANIC: division by zero';
  if (code === 3) return 'E_PANIC: object heap exhausted';
  if (code === 4) return 'E_PANIC: invalid generator handle/state';
  if (code === 5) return 'E_PANIC: generator dispatch budget exhausted';
  if (code === 6) return 'E_PANIC: stack exhausted (recursion too deep)';
  if (code === 7) return 'E_PANIC: invalid task handle/state';
  if (code === 8) return 'E_PANIC: shift distance outside 0 to 63';
  if (code === 9) return 'E_PANIC: an expected value was missing';
  if (code === 10) return 'E_PANIC: array index out of range';
  // A thrown Error arrives without a message: its tag is private to the guest.
  if (typeof WebAssembly.Exception === 'function' && error instanceof WebAssembly.Exception) {
    return 'E_UNCAUGHT: an error was thrown and nothing caught it';
  }
  if (error instanceof RangeError) return 'E_PANIC: stack exhausted (recursion too deep)';
  return `E_RUNTIME: ${error.message}`;
}
