import test from 'node:test';
import assert from 'node:assert/strict';
import { projectZip } from '../create/project-zip.js';
import { waitForProjectZip } from './project-zip-download.mjs';

test('wait for the complete ZIP when the download appears empty or partially written', async () => {
  const zip = Buffer.from(await projectZip([['main.atto', '// café']]).arrayBuffer());
  const snapshots = [undefined, Buffer.alloc(0), zip.subarray(0, 30), zip.subarray(0, -1), zip];
  const result = await waitForProjectZip(async () => {
    const bytes = snapshots.shift();
    if (!bytes) throw Object.assign(new Error('missing file'), {code: 'ENOENT'});
    return bytes;
  }, snapshots.length);
  assert.equal(result, zip);
});

test('fail on incomplete downloads or unexpected read errors', async () => {
  await assert.rejects(waitForProjectZip(async () => Buffer.alloc(0), 1), /did not complete/);
  const denied = Object.assign(new Error('read denied'), {code: 'EACCES'});
  await assert.rejects(waitForProjectZip(async () => { throw denied; }), denied);
});
