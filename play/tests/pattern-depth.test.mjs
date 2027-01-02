import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCompiler } from '../src/compiler.js';
import { guestImports } from '../src/guest.js';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const entries = JSON.parse(await read('pattern-catalog.json')).groups.flatMap(group => group.patterns);

test('every pattern shows its work', () => {
  for (const entry of entries) {
    assert.ok(entry.stdout.trim().split('\n').length >= 2, entry.id + ' must print at least two lines');
    assert.notEqual(entry.exercise.expected, entry.expected, entry.id + ' exercise must change the result');
    assert.equal(typeof entry.exercise.stdout, 'string', entry.id + ' must record the edited output');
  }
});

// A structural floor alongside the two executed inputs in browser-labs.
// Ignore comments, printed labels and the entry point all programs share.
const constructs = [
  /\bdefine\s+(?:class|record|struct|enum)\b/,
  /\b(?:implements|extends)\b/,
  /\bfnc\s+(?!main\b)\w+\s*\(/,
  /\bfnc\s*\(|\|\w+\|\s*:/,
  /\bblock\s*\{/,
  /\b(?:copy|borrow)!/,
  /\b(?:if|guard)\b/,
  /\bmatch\b/,
  /\b(?:for|while|loop)\b/,
  /\bset\s+\w+\s*<-/,
];

test('patterns combine at least two constructs and use current syntax', async () => {
  for (const entry of entries) {
    const source = await read('examples/patterns/' + entry.id + '.atto');
    const code = source.replace(/"(?:[^"\\\n]|\\.)*"/g, '""').replace(/\/\/[^\n]*/g, '');
    assert.ok(constructs.filter(rule => rule.test(code)).length >= 2, entry.id);
    assert.doesNotMatch(code, /\bon\s+(?:Some|Err|Ok)\s*\(/, entry.id + ' must capture payloads explicitly');
    assert.doesNotMatch(code, /[=!]==?/, entry.id + ' must compare values with eq and neq');
  }
});

// Go beyond the edit shown to learners. These variants cover empty inputs,
// rejected work and state that must carry over across iterations.
const edges = [
  ['higher-order-function', 'retry(upload, 5)', 'retry(upload, 2)', 0,
    'attempt 1: busy\nattempt 2: busy\ngave up\n'],
  ['fold', 'fold(add, 0)', 'fold(add, 10)', 111, 'largest 45\ntotal 111\n'],
  ['memoization', 'val east = 4;', 'val east = 0;', 1,
    'calls without memory 1\nadditions with memory 0\n'],
  ['memoization', 'val south = 5;', 'val south = 2;', 15,
    'calls without memory 29\nadditions with memory 8\n'],
  ['cqrs', 'capacity(): int { return 20;', 'capacity(): int { return 30;', 83,
    'booking accepted\nseats available\nbooking accepted\nbooking accepted\nalmost full\n'],
  ['entity-component-system', 'val field = 20;', 'val field = 12;', 2,
    '0 at 11\n1 at 18 removed\n2 at 9\n'],
  ['producer-consumer', 'val room = 3;', 'val room = 0;', -1, ''],
  ['producer-consumer', 'queue.set(tail, produced);', 'queue.set(tail, produced + 1);', -2, ''],
  ['backpressure', 'val low = 2;', 'val low = 6;', -1, ''],
  ['circuit-breaker', 'val pause = 2;', 'val pause = 0;', -1, ''],
  ['circuit-breaker', 'return tick < 1 || tick > 5;', 'stdio.print(" called"); return false;', 6,
    '0 called error\n1 called error\n2 called error\n3 open: rejected\n4 called error\n5 open: rejected\n6 called error\n7 open: rejected\n8 called error\n'],
  ['circuit-breaker', 'val pause = 2;', 'val pause = 3;', 7,
    '0 ok\n1 error\n2 error\n3 error\n4 open: rejected\n5 open: rejected\n6 ok\n7 ok\n8 ok\n'],
];

test('pattern boundary cases execute in file and project modes', async t => {
  const compiler = await createCompiler(await readFile(new URL('public/atto_compiler.wasm', root)));
  for (const [id, from, to, expected, stdout] of edges) {
    await t.test(id + ' with ' + to, async () => {
      const source = (await read('examples/patterns/' + id + '.atto')).replace(/\/\/[^\n]*/g, '');
      assert.equal(source.split(from).length, 2);
      const edited = source.replace(from, to);
      for (const result of [compiler.compile(edited), compiler.compileProject([['main.atto', edited]], 0)]) {
        assert.ok(result.ok, JSON.stringify(result.diagnostics));
        const module = await WebAssembly.compile(result.wasm);
        const out = { text: '', truncated: false };
        const { imports, bind } = guestImports(module, out);
        const instance = await WebAssembly.instantiate(module, imports);
        bind(instance);
        assert.equal(instance.exports.main(), BigInt(expected));
        assert.equal(out.text, stdout);
        assert.equal(out.truncated, false);
      }
    });
  }
});
