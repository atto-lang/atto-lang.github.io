import test from 'node:test';
import assert from 'node:assert/strict';
import { deployedCommit } from './find-deployed-commit.mjs';

const older = 'a'.repeat(40), newer = 'b'.repeat(40), other = 'c'.repeat(40);
const run = (head_sha, updated_at, extra = {}) => ({
  head_sha, updated_at, status: 'completed', conclusion: 'success', event: 'push', head_branch: 'main',
  head_repository: { full_name: 'atto-lang/atto-lang.github.io' }, ...extra });
const first = run(older, '2027-01-01T19:21:46Z'), second = run(newer, '2027-01-01T19:42:18Z');
const unfinished = { status: 'in_progress', conclusion: null };

// Audit run 53187140746: started by c7adce16, got a runner after 8c6d3fb8 was live.
test('an audit that waited past a later deploy checks the later commit', () => {
  assert.equal(deployedCommit({ live: newer, runs: [second, first] }), newer);
  assert.equal(deployedCommit({ live: newer, runs: [first, second] }), newer, 'finish time decides, not list order');
});

test('a site that is behind the last good deploy is still compared with that deploy', () => {
  for (const live of [older, other, undefined, null, '', 'main'])
    assert.equal(deployedCommit({ live, runs: [second, first] }), newer, String(live));
});

test('a deploy that has published but is still checking itself is accepted', () => {
  const publishing = run(newer, '2027-01-01T19:41:00Z', unfinished);
  assert.equal(deployedCommit({ live: newer, runs: [publishing, first] }), newer);
  assert.equal(deployedCommit({ live: older, runs: [publishing, first] }), older, 'not published yet');
});

test('a commit without a good deploy of main never becomes the expected one', () => {
  for (const extra of [
    { conclusion: 'failure' }, { conclusion: 'cancelled' }, { status: 'queued', conclusion: null },
    { head_branch: 'feature' }, { event: 'pull_request' }, { head_repository: { full_name: 'someone/fork' } },
    { ...unfinished, head_branch: 'feature' }, { ...unfinished, head_repository: null }
  ]) assert.equal(deployedCommit({ live: newer, runs: [run(newer, '2027-01-01T19:42:18Z', extra), first] }), older, JSON.stringify(extra));
  assert.throws(() => deployedCommit({ live: newer, runs: [] }), /no successful deploy/);
});
