import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { runTenantWasm } from '../node/tenant-vm.mjs';
import { createActorHost } from '../src/actor-host.js';
import { actorNames, guestImports, waitingReceives } from '../src/guest.js';
import { createVirtualClock } from '../src/ores-reactor.js';
import { actorMailmanLane, createOresVM } from '../src/ores-vm.js';

// Actors whose `susp receive` awaits, compiled by atto-source.rs
// (docs/TASK_ABI_V1.md there, "Receives that wait").
const dir = new URL('../fixtures/task-guests/', import.meta.url);
const provenance = JSON.parse(await readFile(new URL('WAITING-RECEIVES-PROVENANCE.json', dir), 'utf8'));
async function guest(name) {
  const [wasm, source] = await Promise.all([readFile(new URL(`${name}.wasm`, dir)), readFile(new URL(`${name}.atto`, dir))]);
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  assert.deepEqual({ source_sha256: sha(source), wasm_sha256: sha(wasm) }, provenance.guests[name]);
  return new Uint8Array(wasm);
}
const wasm = await guest('waiting-receives');
const OVERLAP = ['queue <aa><bb>', 'pool <a<bb>a> 6'];

test('a serial actor finishes a waiting message first, an ordinary one does not', async () => {
  const result = await runTenantWasm({ tenantId: 'waiting', wasm, timeoutMs: 5000 });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.value, '7');
  assert.deepEqual(result.stdout.trim().split('\n').sort(), [...OVERLAP].sort());
  assert.equal(result.scheduler, 'carrier');
});

test('the event-loop driver runs waiting messages too', async () => {
  const module = await WebAssembly.compile(wasm);
  const out = { text: '', truncated: false };
  const host = createActorHost({ module, names: actorNames(module), out });
  const { imports, bind } = guestImports(module, out, host);
  const instance = await WebAssembly.instantiate(module, imports);
  bind(instance);
  const vm = createOresVM({ instance, lanes: [actorMailmanLane(host)], scheduler: 'event-loop' });
  assert.equal((await vm.run()).value, 7n);
  assert.equal(await host.drain(), null);
  host.close();
  assert.deepEqual(out.text.trim().split('\n').sort(), [...OVERLAP].sort());
});

test('the tenant reports the actor fault and drains its serial sibling', async () => {
  const result = await runTenantWasm({ tenantId: 'waiting-fails', wasm: await guest('waiting-receive-fails'), timeoutMs: 5000 });
  assert.equal(result.ok, false);
  assert.equal(result.message, 'E_PANIC: integer overflow in actor Bad#0');
  // The worker can be descheduled between arming the first and second
  // timers. A completed message may print before the panic, never after.
  assert.match(result.stdout, /^(?:never printed\n)?bad stops\n3\n7\n$/);
});

async function checkFailure(coalesced) {
  const module = await WebAssembly.compile(await guest('waiting-receive-fails'));
  const out = { text: '', truncated: false };
  const host = createActorHost({ module, names: actorNames(module), out });
  const { imports, bind } = guestImports(module, out, host);
  const instance = await WebAssembly.instantiate(module, imports);
  bind(instance);
  const clock = createVirtualClock();
  const vm = createOresVM({ instance, clock, lanes: [actorMailmanLane(host)] });
  try {
    vm.scheduler.start();
    assert.equal(vm.scheduler.runSlice(), 'idle');
    // Both Bad receives (40, 5 ms) and Good's first one (80 ms) are armed.
    assert.equal(vm.reactor.pendingCount, 3);
    if (!coalesced) {
      clock.advanceTo(5);
      assert.equal(vm.scheduler.runSlice(), 'idle');
      assert.equal(out.text, 'bad stops\n');
      // Bad's 40 ms timer must already be cancelled. Only Good survives.
      assert.equal(vm.reactor.pendingCount, 1);
      assert.equal(vm.reactor.nextDeadline(), 80);
    }
    // A delayed carrier can collect all three timers in a single poll.
    clock.advanceTo(80);
    assert.equal(vm.scheduler.runSlice(), 'idle');
    assert.equal(out.text, 'bad stops\n3\n');
    // Good is serial. Its second timer starts after the first message.
    clock.advanceTo(160);
    assert.equal(vm.scheduler.runSlice(), 'done');
    assert.equal(vm.scheduler.liveTasks, 0);
    assert.equal(vm.reactor.pendingCount, 0);
    assert.equal(await host.drain(), 'E_PANIC: integer overflow in actor Bad#0');
    assert.equal(out.text, 'bad stops\n3\n7\n');
  } finally {
    vm.close();
    host.close();
  }
}

test('a failing message cancels the pending timer of its own actor only', () => checkFailure(false));
test('a failed actor cannot strand a sibling when all receive timers fire in one poll', () => checkFailure(true));

// Custom section 0 with this name, replaced by `content` or left out.
function withSection(name, content) {
  const leb = n => (n < 128 ? [n] : [n & 127 | 128, n >> 7]);
  const label = new TextEncoder().encode(name);
  const parts = [wasm.subarray(0, 8)];
  let pos = 8, found = 0;
  while (pos < wasm.length) {
    const start = pos, id = wasm[pos++];
    let size = 0;
    for (let shift = 0; ; shift += 7) { const b = wasm[pos++]; size += (b & 127) * 2 ** shift; if (b < 128) break; }
    const body = wasm.subarray(pos, pos + size);
    pos += size;
    if (id === 0 && body[0] === label.length && label.every((b, i) => body[i + 1] === b)) { found++; continue; }
    parts.push(wasm.subarray(start, pos));
  }
  assert.equal(found, 1, name);
  for (const bytes of content) {
    const body = [label.length, ...label, ...bytes];
    parts.push(new Uint8Array([0, ...leb(body.length), ...body]));
  }
  return new WebAssembly.Module(Buffer.concat(parts));
}

test('incomplete or malformed waiting receive metadata is refused', () => {
  const suspends = (...content) => withSection('atto.actor_suspends.v1', content);
  assert.deepEqual(waitingReceives(suspends([2, 1, 0])), [{ waits: true, serial: true }, { waits: false, serial: false }]);
  for (const module of [
    suspends(),                      // the export without the section
    suspends([2, 0, 0]),             // no actor waits
    suspends([1, 1]), suspends([3, 1, 1, 1]), suspends([2, 1]), suspends([2, 1, 1, 0]),
    suspends([2, 1, 2]), suspends([2, 1, 1], [2, 1, 1]),
    withSection('atto.actor_modes', []), withSection('atto.actor_modes', [[2, 1, 3]]),
  ]) assert.throws(() => waitingReceives(module), /E_TASK_ABI|malformed/);
  assert.throws(() => waitingReceives(withSection('atto.task.v1', [])), /E_TASK_ABI/);
});
