import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCompiler} from '../src/compiler.js';
import {tokenizeAtto} from '../src/syntax-highlight.js';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
test('conditional return example stays diagnostic-only until a qualified repin', async () => {
  const [source, html, app, profile, release] = await Promise.all([
    read('examples/preview/conditional-return.atto'), read('index.html'),
    read('src/app.js'), read('example-backend-profile.json').then(JSON.parse),
    read('../.github/scripts/package-playground.mjs')
  ]);
  assert.match(source, /^\/\/ SYNTAX PREVIEW — NOT browser-lowered/);
  assert.deepEqual(profile.preview.find(x => x.name === 'conditional-return'),
    {name:'conditional-return', expect:'preview-only'});
  assert.equal(html.split('value="preview/conditional-return"').length - 1, 1);
  assert.ok(html.split('Language previews — syntax only (compiler diagnostics)')[1]
    .split('</optgroup>')[0].includes('value="preview/conditional-return"'));
  assert.equal(app.split('"preview/conditional-return"').length - 1, 1);
  assert.equal(release.split("'examples/preview/conditional-return.atto'").length - 1, 1);
  const tokens = tokenizeAtto(source);
  assert.equal(tokens.map(t => t.text).join(''), source);
  for (const marker of ['^?', 'return?', '^?=', 'return?='])
    assert.ok(tokens.some(t => t.text === marker && t.kind === 'operator-accent'), marker);
});

test('longest marker recognition preserves source and does not split identifiers or literals', () => {
  const source = '^? x; return? x; ^?=0 x; return?=[1,42] x; return ? x; ^ ? x; myreturn? x; // ^?=\n"return?="';
  const tokens = tokenizeAtto(source);
  assert.equal(tokens.map(t => t.text).join(''), source);
  assert.deepEqual(tokens.filter(t => ['^?', 'return?', '^?=', 'return?='].includes(t.text))
    .map(t => t.text), ['^?', 'return?', '^?=', 'return?=']);
  assert.ok(tokens.some(t => t.text === 'myreturn'));
});

test('independent conditional-return spellings must not silently emit guest code under old pin', async () => {
  const bytes = await readFile(new URL('../public/atto_compiler.wasm', import.meta.url));
  const compiler = await createCompiler(bytes);
  for (const statement of ['^? 42;', 'return? 42;', '^?=42 42;', 'return?=[1,42] 42;']) {
    const compiled = compiler.compile('pub fnc main(): int { ' + statement + ' return -1; }');
    assert.equal(compiled.ok, false, statement + ': requires qualified profile promotion');
    assert.equal(Object.hasOwn(compiled, 'wasm'), false, statement);
    assert.ok(compiled.diagnostics?.[0]?.line >= 1 && compiled.diagnostics[0].column >= 1, statement);
  }
});
