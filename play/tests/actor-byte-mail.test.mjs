import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { runTenantWasm } from '../node/tenant-vm.mjs';
import { createActorHost, MAX_MAILBOX_BYTES, MAX_MAIL_BYTES, MAX_WAITING_BYTES } from '../src/actor-host.js';
import { validateGuestImportABI } from '../src/guest-import-abi.js';
import { actorNames, guestImports, mailKinds } from '../src/guest.js';
import { actorMailmanLane, createOresVM } from '../src/ores-vm.js';

// Text and enums with fields as actor mail, compiled by atto-source.rs
// (docs/BYTE_MAIL_V1.md there).
const dir = new URL('../fixtures/task-guests/', import.meta.url);
const provenance = JSON.parse(await readFile(new URL('BYTE-MAIL-PROVENANCE.json', dir), 'utf8'));
async function guest(name) {
  const [wasm, source] = await Promise.all([readFile(new URL(`${name}.wasm`, dir)), readFile(new URL(`${name}.atto`, dir))]);
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  assert.deepEqual({ source_sha256: sha(source), wasm_sha256: sha(wasm) }, provenance.guests[name]);
  return new Uint8Array(wasm);
}
const text = await guest('byte-mail-text');
const LOG = 0, NUMBERS = 1; // actor types of byte-mail-text, in source order
const WAITS = ['', 'fourth', 'go', 'second', 'the first and longest text', 'wait'];
const utf8 = value => new TextEncoder().encode(value);

async function open(wasm = text) {
  const module = await WebAssembly.compile(wasm);
  const out = { text: '', truncated: false };
  return { module, out, host: createActorHost({ module, names: actorNames(module), out }) };
}
// The same module after one change of the first place where `from` occurs.
function patched(from, to) {
  const at = Buffer.from(text).indexOf(from);
  assert.ok(at > 0 && from.length === to.length);
  const copy = text.slice();
  copy.set(to, at);
  return new WebAssembly.Module(copy);
}

test('text reaches an actor with its exact characters, next to an actor for numbers', async () => {
  const result = await runTenantWasm({ tenantId: 'mail-text', wasm: text, timeoutMs: 5000 });
  assert.equal(result.ok, true, result.message);
  assert.deepEqual(mailKinds(new WebAssembly.Module(text)), [1, 0]);
  assert.deepEqual(result.stdout.split('\n'), ['hi é😀', '7', '', 'end', '']);
});

test('an enum with and without fields reaches an actor', async () => {
  const result = await runTenantWasm({ tenantId: 'mail-enum', wasm: await guest('byte-mail-enum'), timeoutMs: 5000 });
  assert.equal(result.ok, true, result.message);
  assert.equal(result.stdout, 'two\n50.0\n\n-20.0\nwait\nInfinity\n');
});

test('messages that wait keep their own bytes, with both schedulers', async () => {
  const wasm = await guest('byte-mail-waits');
  const result = await runTenantWasm({ tenantId: 'mail-waits', wasm, timeoutMs: 5000 });
  assert.equal(result.ok, true, result.message);
  assert.deepEqual(result.stdout.slice(0, -1).split('\n').sort(), WAITS);

  const { module, out, host } = await open(wasm);
  const { imports, bind } = guestImports(module, out, host);
  const instance = await WebAssembly.instantiate(module, imports);
  bind(instance);
  const vm = createOresVM({ instance, lanes: [actorMailmanLane(host)], scheduler: 'event-loop' });
  assert.equal((await vm.run()).value, 0n);
  assert.equal(await host.drain(), null);
  host.close();
  assert.deepEqual(out.text.slice(0, -1).split('\n').sort(), WAITS);
});

test('the host takes a copy, and leaves nothing in the inbox', async () => {
  const { out, host } = await open();
  const log = host.spawn(LOG), bytes = utf8('first');
  host.sendBytes(log, bytes);
  bytes.fill(33);
  host.sendBytes(log, utf8('second'));
  const instantiate = WebAssembly.instantiate, made = [];
  WebAssembly.instantiate = async (...args) => { const instance = await instantiate(...args); made.push(instance); return instance; };
  try { assert.equal(await host.drain(), null); } finally { WebAssembly.instantiate = instantiate; }
  assert.equal(out.text, 'first\nsecond\n');
  assert.equal(made.length, 1);
  assert.ok(new Uint8Array(made[0].exports.memory.buffer, 15 * 65536).every(byte => byte === 0));
});

test('the kind of mail must be that of the actor', async () => {
  const { host, out } = await open();
  const log = host.spawn(LOG), numbers = host.spawn(NUMBERS);
  assert.throws(() => host.send(log, 7n), /E_MAIL_ABI: wrong kind/);
  assert.throws(() => host.sendBytes(numbers, utf8('7')), /E_MAIL_ABI: wrong kind/);
  assert.throws(() => host.sendBytes(log, 'text'), /E_MAIL_ABI/);
  assert.throws(() => host.sendBytes(9, utf8('x')), /E_ACTOR: invalid actor reference/);
  assert.throws(() => host.sendBytes(log, new Uint8Array(MAX_MAIL_BYTES + 1)), /E_MAIL_ABI: a message has at most/);
  assert.equal(host.mailboxStorageEntries, 0, 'nothing that was refused is queued');
  host.sendBytes(log, utf8('after'));
  assert.equal(await host.drain(), null);
  assert.equal(out.text, 'after\n');
});

test('waiting bytes are limited per actor and per program, and are free again after delivery', async () => {
  const { host, out } = await open();
  const full = new Uint8Array(MAX_MAIL_BYTES); // text of 65,536 zero characters
  const each = MAX_MAILBOX_BYTES / MAX_MAIL_BYTES, actors = MAX_WAITING_BYTES / MAX_MAILBOX_BYTES;
  const logs = Array.from({ length: actors + 1 }, () => host.spawn(LOG));
  for (let i = 0; i < each; i++) host.sendBytes(logs[0], full);
  assert.throws(() => host.sendBytes(logs[0], utf8('x')), /E_MAILBOX_FULL: .* actor Log#0/);
  host.sendBytes(logs[0], new Uint8Array(0));
  for (const log of logs.slice(1, actors)) for (let i = 0; i < each; i++) host.sendBytes(log, full);
  assert.throws(() => host.sendBytes(logs[actors], utf8('x')), /E_MAILBOX_FULL: .* in this program/);
  assert.equal(host.mailboxStorageEntries, each * actors + 1);
  // One message of this size fills the output, so every actor stops at it or
  // at the next one. That frees all of its waiting bytes.
  assert.match(await host.drain(), /E_STDOUT_QUOTA/);
  assert.equal(host.mailboxStorageEntries, 0);
  assert.ok(out.text.length <= 65536);
  host.close();
});

test('a guest refuses bytes that are not text, and other actors go on', async () => {
  const { host, out } = await open();
  const bad = host.spawn(LOG), good = host.spawn(LOG);
  host.sendBytes(bad, Uint8Array.of(0xc3, 0x28));
  host.sendBytes(bad, utf8('never'));
  host.sendBytes(good, utf8('fine'));
  assert.match(await host.drain(), /in actor Log#0$/);
  assert.equal(out.text, 'fine\n');
});

test('bytes must lie in the memory of the sender', async () => {
  const { module, host, out } = await open();
  const { imports, bind } = guestImports(module, out, host);
  const send = (ref, offset, length) => imports.atto.actor_send_bytes(ref, BigInt.asIntN(64, BigInt(offset) << 32n | BigInt(length)));
  const log = host.spawn(LOG);
  assert.throws(() => send(log, 0, 0), /outside guest memory/, 'before the instance exists');
  bind(await WebAssembly.instantiate(module, imports));
  for (const [offset, length] of [[1 << 20, 1], [(1 << 20) - 1, 2], [0xffffffff, 1], [0, 0xffffffff]]) {
    assert.throws(() => send(log, offset, length), /outside guest memory/);
  }
  send(log, 1 << 20, 0);
  assert.equal(await host.drain(), null);
  assert.equal(out.text, '\n');
  assert.throws(() => send(log, 0, 0), /E_ACTOR: mailbox admission closed/);
});

test('a module with half of the profile is refused', () => {
  const name = utf8('atto.mail_bytes.v1');
  assert.throws(() => mailKinds(patched(name, utf8('atto.mail_bytes.v2'))), /E_MAIL_ABI/, 'the import without the section');
  const kinds = values => patched(Uint8Array.of(...name, 2, 1, 0), Uint8Array.of(...name, ...values));
  assert.throws(() => mailKinds(kinds([2, 0, 0])), /E_MAIL_ABI/, 'no actor for bytes');
  assert.throws(() => mailKinds(kinds([2, 3, 0])), /malformed/, 'an unknown kind');
  assert.throws(() => mailKinds(kinds([1, 1, 0])), /malformed/, 'another number of actors');
  const module = new WebAssembly.Module(text);
  assert.throws(() => validateGuestImportABI(text, module), /guest import not granted: atto.actor_send_bytes/);
  validateGuestImportABI(text, module, { allowByteMail: true });
});
