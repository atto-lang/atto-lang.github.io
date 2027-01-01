// The cross-browser suite only helps if every pull request runs it in full.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = path => readFile(new URL('../../' + path, import.meta.url), 'utf8');

test('every pull request runs the whole site suite in all three browsers', async () => {
  const flow = await read('.github/workflows/cross-browser-site.yml');
  const on = flow.match(/^on:\n([\s\S]*?)^permissions:/m)?.[1];
  assert.match(on, /^  pull_request:\s*$/m);
  assert.doesNotMatch(on, /paths/);
  assert.match(flow, /^permissions:\n  contents: read$/m);
  assert.match(flow, /playwright install --with-deps chromium firefox webkit/);
  assert.match(flow, /^        run: npm test$/m);
  assert.doesNotMatch(flow, /ATTO_E2E_BROWSERS|continue-on-error|: write/);
  const scripts = JSON.parse(await read('tests/e2e-playwright/package.json')).scripts;
  assert.match(scripts.test, /\*\.e2e\.mjs/);
  assert.match(await read('tests/e2e-playwright/harness.mjs'), /\?\? 'chromium,firefox,webkit'/);
});
