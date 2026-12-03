import { createWorkerTask } from '../src/worker-task.js';
import { encodeProjectV1, projectDiagnosticOffset } from '../src/compiler.js';

// Project source never enters the single-file picker, storage, or network.
// Each build/run captures the entire current file map and uses fresh workers.
const editors = [...document.querySelectorAll('textarea[data-project-file]')];
const check = document.querySelector('#check-project');
const compile = document.querySelector('#compile-project');
const run = document.querySelector('#run-project');
const status = document.querySelector('#project-status');
const exportButton = document.querySelector('#export-project');
const exportStatus = document.querySelector('#export-status');
const output = document.querySelector('#project-output');
const locations = document.querySelector('#project-diagnostics');
const profile = document.querySelector('#project-profile');
const transitiveExample = document.querySelector('#load-transitive');
const transitiveSources = [
  'use namespace demo;\nimport * as math from "./math.atto";\nimport * as fee from "./fee.atto";\npub fnc main(): int { return math.double(20) + fee.amount(); }',
  'use namespace math;\nimport * as tax from "./tax.atto";\nfnc twice(int x): int { return x+x; }\npub fnc double(int x): int { return twice(x) + tax.amount(); }',
  'use namespace fee;\nimport * as tax from "./tax.atto";\nimport * as discount from "./discount.atto";\npub fnc amount(): int { return tax.amount()+discount.amount(); }',
  'use namespace tax;\npub fnc amount(): int { return 1; }',
  'use namespace discount;\npub fnc amount(): int { return 0; }'
];
const task = createWorkerTask();
const compilerURL = new URL('../src/compiler-worker.js', import.meta.url);
const runnerURL = new URL('../src/runner-worker.js', import.meta.url);
let supported = false, transitiveSupported = false, busy = false, generation = 0;
function controls() {
  const fenced = task.isFenced();
  check.disabled = busy || fenced;
  profile.disabled = busy || fenced || !supported;
  profile.options[1].disabled = !transitiveSupported;
  transitiveExample.disabled = busy || fenced || !transitiveSupported;
  compile.disabled = busy || fenced || !supported || (profile.value === 'transitive' && !transitiveSupported);
  run.disabled = compile.disabled;
}
function message(state, title, detail = '') {
  status.dataset.state = state;
  status.textContent = title;
  output.textContent = detail;
  locations.replaceChildren();
}
function snapshot() {
  return editors.map(e => [e.dataset.projectFile, e.value]);
}
function same(files) {
  return files.length === editors.length && files.every(([name, value],i) =>
    editors[i].dataset.projectFile === name && editors[i].value === value);
}
function diagnostic(result) {
  return result?.diagnostics?.map(d => String(d.message)).join('\n') || 'Unknown compiler error';
}
function showLocations(result, files, token) {
  for (const d of result?.diagnostics ?? []) {
    const i = d.fileIndex;
    if (!Number.isInteger(i) || i < 0 || i >= files.length ||
        !Number.isInteger(d.line) || d.line < 1 ||
        !Number.isInteger(d.column) || d.column < 1) continue;
    const [path, source] = files[i];
    const offset = projectDiagnosticOffset(source, d.line, d.column);
    if (offset === null) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = path + ':' + d.line + ':' + d.column;
    button.addEventListener('click', () => {
      if (token !== generation || !same(files)) return;
      editors[i].focus();
      editors[i].setSelectionRange(offset, offset);
    });
    locations.append(button);
  }
}
async function act(kind) {
  if (busy || task.isFenced() || (kind !== 'check' && (!supported || (profile.value === 'transitive' && !transitiveSupported)))) return;
  const token = ++generation;
  busy = true;
  controls();
  const current = () => token === generation;
  let files;
  try {
    if (kind === 'check') {
      supported = false;
      transitiveSupported = false;
      message('checking', 'Checking verified compiler capability…');
      const result = await task.request(compilerURL, {kind:'project-capability-v1'}, 10000, 'Compiler check');
      if (!current()) return;
      if (!result?.ok) throw new Error(diagnostic(result));
      supported = result.supportsProjectV1 === true;
      transitiveSupported = supported && result.supportsProjectTransitiveV1 === true;
      if (!transitiveSupported) profile.value = 'direct';
      message(supported ? 'ready' : 'unsupported', supported ? 'Project compiler ready.' : 'Pinned compiler has no project-file-map ABI. Syntax preview only.');
      return;
    }
    files = snapshot();
    encodeProjectV1(files, 0); // bounded validation before structured clone
    message('compiling', 'Compiling project…');
    const compiled = await task.request(compilerURL,{kind:profile.value === 'transitive' ? 'project-transitive-v1' : 'project-v1',files,entry:0},10000,'Project compilation');
    if (!current() || !same(files)) return;
    if (!compiled?.ok) {
      message('error','Project compilation rejected.',diagnostic(compiled));
      showLocations(compiled, files, token);
      return;
    }
    if (!(compiled.wasm instanceof Uint8Array) || !WebAssembly.validate(compiled.wasm))
      throw new Error('Invalid compiled artifact');
    if (kind === 'compile') {
      message('compiled','Project compiled.',String(compiled.wasm.byteLength)+' bytes of Wasm');
      return;
    }
    message('running','Executing project…');
    const result = await task.request(runnerURL,{wasm:compiled.wasm},3000,'Project execution');
    if (!current() || !same(files)) return;
    if (!result?.ok) {
      message('error','Project execution rejected.',String(result?.message ?? 'Unknown execution error'));
      return;
    }
    const printed = String(result.stdout ?? '') + (result.truncated ? '\n[output truncated]\n' : '');
    message('success','Project executed.',printed+'main() → '+String(result.value));
  } catch (error) {
    if (current()) message('error','Project operation failed.',String(error?.message ?? error));
  } finally {
    if (current()) {
      if (files && !same(files)) message('changed','Project changed; build again.');
      busy = false;
      controls();
    }
  }
}
function invalidateProject() {
  ++generation;
  task.cancel();
  busy = false;
  message('changed','Project changed; build again.');
  controls();
}
for (const editor of editors) editor.addEventListener('input', invalidateProject);
profile.addEventListener('change', invalidateProject);
transitiveExample.addEventListener('click', () => {
  if (busy || task.isFenced() || !transitiveSupported) return;
  profile.value = 'transitive';
  editors.forEach((editor,i) => { editor.value = transitiveSources[i]; });
  invalidateProject();
});
// Export does not require a compiler, and is separate from compilation state.
exportButton.addEventListener('click', () => {
  let url;
  try {
    const files = snapshot();
    encodeProjectV1(files, 0); // same path, UTF-8 and total input budget as build
    const json = JSON.stringify({format:'atto.project.v1',entry:files[0][0],
      files:files.map(([path,source])=>({path,source}))},null,2);
    url = URL.createObjectURL(new Blob([json],{type:'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'demo.atto-project.json';
    link.click();
    exportStatus.textContent = 'Project export requested. No source was sent to a server.';
  } catch (error) {
    exportStatus.textContent = 'Export rejected: ' + String(error?.message ?? error);
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL(url),60000);
  }
});
exportButton.disabled = false;
check.addEventListener('click', () => act('check'));
compile.addEventListener('click', () => act('compile'));
run.addEventListener('click', () => act('run'));
controls();
