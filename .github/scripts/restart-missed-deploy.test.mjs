import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { decide } from './restart-missed-deploy.mjs';

const main = 'a'.repeat(40), live = 'b'.repeat(40);
const run = (conclusion, jobs, head_sha = main, status = 'completed') => ({ head_sha, status, conclusion, jobs });
const start = (runs, at = live) => decide({ main, live: at, runs }).start;

test('restarts a deploy that GitHub rejected or never created', () => {
  assert.equal(start([run('failure', 0)]), true);
  assert.equal(start([run('failure', 0), run('failure', 1)]), true, 'the newest run decides');
  assert.equal(start([]), true);
  assert.equal(start([run('success', undefined, live)]), true, 'only an older commit was deployed');
});

test('leaves everything else alone', () => {
  assert.equal(start([run('failure', 0)], main), false, 'site is current');
  assert.equal(start([run('failure', 1)]), false, 'tests failed');
  assert.equal(start([run('failure', 1), run('failure', 0)]), false, 'the restarted deploy ran and failed');
  for (const ended of ['cancelled', 'success', 'timed_out', 'startup_failure'])
    assert.equal(start([run(ended, 0)]), false, ended);
  for (const status of ['queued', 'pending', 'in_progress', 'waiting'])
    for (const commit of [main, live]) assert.equal(start([run('failure', 0), run(null, 0, commit, status)]), false, status);
});

test('refuses to guess when a commit is unknown', () => {
  for (const bad of [undefined, null, '', 'main']) {
    assert.throws(() => decide({ main, live: bad, runs: [] }));
    assert.throws(() => decide({ main: bad, live, runs: [] }));
  }
});

test('the workflow runs only on main, on a schedule, and can only read code and start runs', async () => {
  const flow = await readFile(new URL('../workflows/restart-missed-deploy.yml', import.meta.url), 'utf8');
  assert.doesNotMatch(flow.match(/^on:\n([\s\S]*?)^permissions:/m)[1], /pull_request|push|workflow_run/);
  assert.deepEqual(flow.match(/^ +[a-z-]+: (?:read|write)\b/gm).map(line => line.trim()), ['contents: read', 'actions: write']);
  assert.ok(flow.includes("if: github.ref == 'refs/heads/main' && github.repository == 'atto-lang/atto-lang.github.io'"));
});
