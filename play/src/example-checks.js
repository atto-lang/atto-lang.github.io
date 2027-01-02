import { createWorkerTask } from './worker-task.js';
import { COMPILER_SHA256 } from './compiler-pin.js';

export async function checkExample(task, source, [name, expected, stdout], project) {
  const input = project ? {kind: 'project-v1', files: [['main.atto', source]], entry: 0} : {source};
  const built = await task.request(new URL('./compiler-worker.js', import.meta.url), input, 10000, 'Compilation');
  if (!built.ok) return built.diagnostics?.[0]?.message || 'Compilation failed';
  const run = await task.request(new URL('./runner-worker.js', import.meta.url), {wasm: built.wasm}, 10000, 'Execution');
  if (!run.ok) return run.message || 'Execution failed';
  if (String(run.value) !== expected) return 'Expected ' + expected + ', got ' + run.value;
  if (run.truncated || run.stdout !== stdout) return 'Unexpected console output';
  return 'Pass';
}

export function installChecks(loadSample) {
  const panel = document.querySelector('#example-checks');
  const start = panel.querySelector('button');
  const filter = panel.querySelector('select');
  const report = panel.querySelector('output');
  const body = panel.querySelector('tbody');
  const task = createWorkerTask();
  let running = false, stopped = false;
  panel.querySelector('code').textContent = COMPILER_SHA256.slice(0, 12);
  start.addEventListener('click', async () => {
    if (running) {
      stopped = true;
      start.disabled = true;
      task.cancel();
      return;
    }
    running = true;
    stopped = false;
    start.textContent = 'Stop';
    filter.disabled = true;
    body.replaceChildren();
    report.textContent = 'Loading examples…';
    let passed = 0, checked = 0;
    try {
      const response = await fetch(new URL('./check-cases.json', import.meta.url));
      if (!response.ok) throw new Error('Cannot load expected results');
      const cases = (await response.json()).filter(([id]) => id.startsWith(filter.value));
      for (const item of cases) {
        if (stopped) break;
        const row = body.insertRow();
        const name = item[0];
        const link = document.createElement('a');
        link.href = new URL('../examples/' + name + '.atto', import.meta.url);
        link.textContent = name;
        row.insertCell().append(link);
        const library = row.insertCell();
        const results = [row.insertCell(), row.insertCell()];
        for (const cell of results) cell.textContent = 'Waiting';
        try {
          const source = await loadSample(name);
          const layers = new Set([...source.matchAll(/(?:from |stdlib\/|atto\.)(core|alloc|std)[./]/g)].map(m => m[1]));
          library.textContent = [...layers].join(', ') || '—';
          for (const [index, cell] of results.entries()) {
            if (stopped) break;
            cell.textContent = 'Running…';
            cell.textContent = await checkExample(task, source, item, index === 1);
            cell.dataset.pass = String(cell.textContent === 'Pass');
          }
        } catch (error) {
          if (task.isFenced()) throw new Error('Worker did not stop. Reload before checking again.');
          for (const cell of results) if (!cell.dataset.pass) cell.textContent = stopped ? 'Stopped' : error.message;
        }
        if (stopped) break;
        checked++;
        if (results.every(cell => cell.dataset.pass === 'true')) passed++;
        report.textContent = checked + ' of ' + cases.length + ' checked · ' + passed + ' passed both · ' + (checked - passed) + ' failed';
      }
      if (stopped) report.textContent = 'Stopped after ' + checked + ' examples';
    } catch (error) {
      report.textContent = error.message;
    } finally {
      running = false;
      start.disabled = task.isFenced();
      start.textContent = 'Run checks';
      filter.disabled = false;
    }
  });
}
