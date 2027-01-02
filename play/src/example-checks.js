import { createWorkerTask } from './worker-task.js';
import { COMPILER_SHA256 } from './compiler-pin.js';

async function runCase(task, source, [, expected, stdout], project) {
  const input = project ? {kind: 'project-v1', files: [['main.atto', source]], entry: 0} : {source};
  let category = 'compiler';
  try {
    const built = await task.request(new URL('./compiler-worker.js', import.meta.url), input, 10000, 'Compilation');
    if (!built.ok) return [category, built.diagnostics?.[0]?.message || 'Compilation failed'];
    category = 'runtime';
    const run = await task.request(new URL('./runner-worker.js', import.meta.url), {wasm: built.wasm}, 10000, 'Execution');
    if (!run.ok) return [category, run.message || 'Execution failed'];
    if (String(run.value) !== expected) return ['output', 'Expected ' + expected + ', got ' + run.value];
    if (run.truncated || run.stdout !== stdout) return ['output', 'Unexpected console output'];
    return ['pass', 'Pass'];
  } catch (error) {
    if (task.isFenced()) throw error;
    return [category, error.message];
  }
}

export async function checkExample(...args) {
  return (await runCase(...args))[1];
}

export function matchesResult({title, layers, results}, {query, layer, result, diagnostic}) {
  if (!title.toLowerCase().includes(query.trim().toLowerCase())) return false;
  if (layer && (layer === 'none' ? layers.length !== 0 : !layers.includes(layer))) return false;
  if (diagnostic && !results.includes(diagnostic)) return false;
  const failed = status => status !== 'pass' && status !== 'pending';
  switch (result) {
    case 'pass': return results.every(status => status === 'pass');
    case 'failed': return results.some(failed);
    case 'play': return failed(results[0]);
    case 'create': return failed(results[1]);
    case 'pending': return results.includes('pending');
    default: return true;
  }
}

export function installChecks(loadSample) {
  const panel = document.querySelector('#example-checks');
  const start = panel.querySelector('button');
  const group = panel.querySelector('select');
  const report = panel.querySelector('output');
  const body = panel.querySelector('tbody');
  const count = panel.querySelector('.check-count');
  const search = panel.querySelector('input');
  const layer = panel.querySelector('[name=layer]');
  const result = panel.querySelector('[name=result]');
  const diagnostic = panel.querySelector('[name=diagnostic]');
  const task = createWorkerTask();
  const entries = [];
  let running = false, stopped = false, visible = 0;
  function update(entry) {
    const show = matchesResult(entry, {
      query: search.value, layer: layer.value, result: result.value, diagnostic: diagnostic.value
    });
    if (show === entry.row.hidden) visible += show ? 1 : -1;
    entry.row.hidden = !show;
  }
  function showCount() {
    count.textContent = entries.length ? 'Showing ' + visible + ' of ' + entries.length + ' results' : '';
  }
  function filterRows() {
    entries.forEach(update);
    showCount();
  }
  search.addEventListener('input', filterRows);
  for (const dropdown of [layer, result, diagnostic]) dropdown.addEventListener('change', filterRows);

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
    group.disabled = true;
    body.replaceChildren();
    entries.length = visible = 0;
    showCount();
    report.textContent = 'Loading examples…';
    let passed = 0, checked = 0;
    try {
      const response = await fetch(new URL('./check-cases.json', import.meta.url));
      if (!response.ok) throw new Error('Cannot load expected results');
      const cases = (await response.json()).filter(([id]) => id.startsWith(group.value));
      const titles = new Map(Array.from(document.querySelector('#example').options, option => [option.value, option.text]));
      for (const item of cases) {
        if (stopped) break;
        const name = item[0];
        const row = body.insertRow();
        const link = document.createElement('a');
        link.href = new URL('../examples/' + name + '.atto', import.meta.url);
        link.textContent = titles.get(name) || name;
        row.insertCell().append(link);
        const library = row.insertCell();
        const cells = [row.insertCell(), row.insertCell()];
        const entry = {row, title: name + ' ' + link.textContent, layers: [], results: ['pending', 'pending']};
        entries.push(entry);
        visible++;
        for (const cell of cells) cell.textContent = 'Waiting';
        filterCurrent();
        function filterCurrent() { update(entry); showCount(); }
        try {
          const source = await loadSample(name);
          entry.layers = [...new Set([...source.matchAll(/(?:from |stdlib\/|atto\.)(core|alloc|std)[./]/g)].map(m => m[1]))];
          library.textContent = entry.layers.join(', ') || '—';
          filterCurrent();
          for (const [index, cell] of cells.entries()) {
            if (stopped) break;
            cell.textContent = 'Running…';
            const [status, message] = await runCase(task, source, item, index === 1);
            if (stopped) break;
            entry.results[index] = status;
            cell.textContent = message;
            cell.dataset.pass = String(status === 'pass');
            filterCurrent();
          }
        } catch (error) {
          if (task.isFenced()) throw new Error('Worker did not stop. Reload before checking again.');
          entry.results.fill('load');
          for (const cell of cells) {
            cell.textContent = error.message;
            cell.dataset.pass = 'false';
          }
          filterCurrent();
        }
        if (stopped) {
          for (const cell of cells) if (!cell.dataset.pass) cell.textContent = 'Stopped';
          break;
        }
        checked++;
        if (entry.results.every(status => status === 'pass')) passed++;
        report.textContent = checked + ' of ' + cases.length + ' checked · ' + passed + ' passed both · ' + (checked - passed) + ' failed';
      }
      if (stopped) report.textContent = 'Stopped after ' + checked + ' examples';
    } catch (error) {
      report.textContent = error.message;
    } finally {
      running = false;
      start.disabled = task.isFenced();
      start.textContent = 'Run checks';
      group.disabled = false;
    }
  });
}
