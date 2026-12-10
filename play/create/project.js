import { createWorkerTask } from '../src/worker-task.js';
import { encodeProjectPackageV1, encodeProjectV1, projectDiagnosticOffset } from '../src/compiler.js';
import { MAX_BACKUP_BYTES } from '../src/saved-programs.js';

// Project source never enters the single-file picker, storage, or network.
// Each build/run captures the entire current file map and uses fresh workers.
const editors = [...document.querySelectorAll('textarea[data-project-file]')];
const manifest = document.querySelector('#package-manifest');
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
const packageExample = document.querySelector('#load-package');
const transitiveSources = [
  'use namespace demo;\nimport * as math from "./math.atto";\nimport * as fee from "./fee.atto";\nimport * as bonus from "./bonus.atto";\npub fnc main(): int { return math.double(20) + fee.amount() + bonus.amount(); }',
  'use namespace math;\nimport * as tax from "./tax.atto";\nfnc twice(int x): int { return x+x; }\npub fnc double(int x): int { return twice(x) + tax.amount(); }',
  'use namespace fee;\nimport * as tax from "./tax.atto";\nimport * as discount from "./discount.atto";\npub fnc amount(): int { return tax.amount()+discount.amount(); }',
  'use namespace tax;\npub fnc amount(): int { return 1; }',
  'use namespace discount;\npub fnc amount(): int { return 0; }',
  editors[5].defaultValue
];
const packageSources = editors.map(editor => editor.defaultValue);
packageSources[0] = packageSources[0].replace('import * as bonus from "./bonus.atto";',
  "import namespace bonus from pkg 'playground-demo';");
packageSources[1] = 'use namespace math;\n\npub fnc double(int x): int {\n  return x + x;\n}';
const task = createWorkerTask();
const compilerURL = new URL('../src/compiler-worker.js', import.meta.url);
const runnerURL = new URL('../src/runner-worker.js', import.meta.url);
const profiles = {
  direct: 'project-v1',
  transitive: 'project-transitive-v1',
  package: 'project-package-v1'
};
const supported = new Set();
let busy = false, generation = 0;
function controls() {
  const fenced = task.isFenced();
  check.disabled = busy || fenced;
  profile.disabled = busy || fenced || !supported.size;
  for (const option of profile.options) option.disabled = !supported.has(option.value);
  transitiveExample.disabled = busy || fenced || !supported.has('transitive');
  packageExample.disabled = busy || fenced || !supported.has('package');
  compile.disabled = busy || fenced || !supported.has(profile.value);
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
  const selectedProfile = profile.value;
  if (busy || task.isFenced() || (kind !== 'check' && !supported.has(selectedProfile))) return;
  const token = ++generation;
  busy = true;
  controls();
  const current = () => token === generation;
  let files;
  try {
    if (kind === 'check') {
      supported.clear();
      message('checking', 'Checking verified compiler capability…');
      const result = await task.request(compilerURL, {kind:'project-capability-v1'}, 10000, 'Compiler check');
      if (!current()) return;
      if (!result?.ok) throw new Error(diagnostic(result));
      if (result.supportsProjectV1 === true) supported.add('direct');
      if (result.supportsProjectTransitiveV1 === true) supported.add('transitive');
      if (result.supportsProjectPackageV1 === true) supported.add('package');
      if (!supported.has(selectedProfile)) profile.value = supported.values().next().value ?? 'direct';
      if (supported.size) {
        message('ready', supported.has('package') ? 'Project compiler ready.' :
          'Project compiler ready for file imports. Manifest editing and export are available. Package compilation requires a newer compiler.');
      } else {
        message('unsupported', 'Pinned compiler has no project-file-map ABI. Syntax preview only.');
      }
      return;
    }
    files = snapshot();
    const request = {kind: profiles[selectedProfile], files, entry: 0};
    if (selectedProfile === 'package') {
      request.manifest = manifest.value;
      encodeProjectPackageV1(files, 0, request.manifest);
    } else {
      encodeProjectV1(files, 0);
    }
    message('compiling', 'Compiling project…');
    const compiled = await task.request(compilerURL, request, 10000, 'Project compilation');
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
manifest.addEventListener('input', invalidateProject);
profile.addEventListener('change', invalidateProject);
transitiveExample.addEventListener('click', () => {
  if (transitiveExample.disabled || !window.confirm('Replace the source files with the transitive example?')) return;
  profile.value = 'transitive';
  editors.forEach((editor,i) => { editor.value = transitiveSources[i]; });
  invalidateProject();
});
packageExample.addEventListener('click', () => {
  if (packageExample.disabled || !window.confirm('Replace the source files and manifest with the package example?')) return;
  profile.value = 'package';
  editors.forEach((editor, i) => { editor.value = packageSources[i]; });
  manifest.value = manifest.defaultValue;
  invalidateProject();
});
// Export does not require a compiler, and is separate from compilation state.
exportButton.addEventListener('click', () => {
  let url;
  try {
    const files = snapshot();
    files.push(['.atto.pkg.toml', manifest.value]);
    const limitMessage = 'Project backup exceeds 512 KiB';
    const textLength = files.reduce((total, [path, source]) => total + path.length + source.length, 0);
    if (textLength > MAX_BACKUP_BYTES) throw new Error(limitMessage);
    const json = JSON.stringify({format:'atto.project.v1',entry:files[0][0],
      files:files.map(([path,source])=>({path,source}))},null,2);
    const backup = new Blob([json], {type:'application/json'});
    if (backup.size > MAX_BACKUP_BYTES) throw new Error(limitMessage);
    url = URL.createObjectURL(backup);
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
