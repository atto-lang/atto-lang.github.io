// Run from a checkout. The native compiler is explicit and cannot fall back
// to the browser compiler. Each guest gets the real Play worker and a deadline.
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

async function execute(wasm) {
  const worker = new Worker(new URL(import.meta.url), {workerData: wasm});
  let timer;
  try {
    return await new Promise((resolve, reject) => {
      worker.once('message', resolve);
      worker.once('error', reject);
      worker.once('exit', () => reject(new Error('guest worker exited without a result')));
      timer = setTimeout(() => reject(new Error('guest deadline exceeded')), 15000);
    });
  } finally {
    clearTimeout(timer);
    await worker.terminate();
  }
}

if (!isMainThread) {
  globalThis.self = {postMessage: result => parentPort.postMessage(result)};
  await import('../src/runner-worker.js');
  await self.onmessage({data: {wasm: workerData}});
} else {
  if (process.argv.length !== 3) throw new Error('Usage: node check-native.mjs /path/to/attoc');
  const compiler = resolve(process.argv[2]);
  const root = fileURLToPath(new URL('../', import.meta.url));
  const rows = JSON.parse(await readFile(join(root, 'src/check-cases.json'), 'utf8'));
  const temp = await mkdtemp(join(tmpdir(), 'atto-native-check-'));
  let passed = 0;
  try {
    for (const [name, value, stdout] of rows) {
      try {
        const output = join(temp, passed + '.wasm');
        await rm(output, {force: true});
        execFileSync(compiler, [join(root, 'examples', name + '.atto'), '-o', output],
          {timeout: 30000, stdio: 'pipe'});
        const result = await execute(await readFile(output));
        if (!result.ok) throw new Error(result.message);
        if (result.truncated || result.value !== value || result.stdout !== stdout)
          throw new Error('unexpected return value or console output');
        passed++;
      } catch (error) {
        if (error.code === 'ENOENT' || error.code === 'EACCES') throw error;
        console.error(name, error.message);
      }
    }
  } finally {
    await rm(temp, {recursive:true, force:true});
  }
  console.log(passed + '/' + rows.length + ' native guests matched Play output');
  if (!rows.length || passed !== rows.length) process.exitCode = 1;
}
